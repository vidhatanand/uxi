#!/usr/bin/env node
// Visual-system measure: what the rendered UI actually uses, against the product's own tokens.
// Usage: node styles.mjs <outDir> <url> [url ...] [--src=<dir>] [--viewport=1280x800] [--wait=400] [--storage=state.json]
//        [--tokens=<system.json>]  compare against that system's tokens instead of the page's CSS custom properties
//        [--changed=<git ref>]     with --src: scan only files changed since that ref (committed, staged, unstaged or new)
// Writes <outDir>/styles.json and styles.md: scales in use (type, color, spacing, radius, shadow), values off the
// product's tokens, style variants per component kind (button, field, link, h1-h3), and (--src) literals hard-coded in source.
// Measured facts; whether a variant or drift matters is a judgment (the critic's).
import { mkdirSync, writeFileSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, relative, extname } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { flatten } from './tokens.mjs';

const args = process.argv.slice(2);
const flag = (n, d) => { const a = args.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const [outArg, ...urls] = args.filter((a) => !a.startsWith('--'));
if (!outArg || !urls.length) { console.error('Usage: node styles.mjs <outDir> <url> [url ...] [--src=<dir>] [--viewport=1280x800]'); process.exit(2); }
const outDir = resolve(outArg); mkdirSync(outDir, { recursive: true });
const [vw, vh] = flag('viewport', '1280x800').split('x').map(Number);
const load = () => {
  for (const f of [() => createRequire(join(process.cwd(), 'noop.js'))('playwright'), () => createRequire(import.meta.url)('playwright'),
    () => createRequire(import.meta.url)(join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'playwright'))]) { try { return f(); } catch {} }
  console.error('styles: Playwright not found (npm i -D playwright && npx playwright install chromium)'); process.exit(2);
};
const { chromium } = load();

function measure() {
  // Tokens: custom properties on :root, resolved to computed colors and lengths.
  const names = new Set();
  for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; }
    const walk = (rs) => { for (const r of rs) { if (r.style) for (const p of r.style) if (p.startsWith('--')) names.add(p); if (r.cssRules) walk(r.cssRules); } };
    walk(rules); }
  const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;left:-9999px;color:rgb(1, 2, 3)';
  const probe = document.createElement('div'); probe.style.position = 'absolute'; wrap.append(probe); document.body.append(wrap);
  const tokens = { color: {}, length: {} };
  for (const n of names) {
    probe.style.color = `var(${n})`; const c = getComputedStyle(probe).color;
    if (c !== 'rgb(1, 2, 3)') (tokens.color[c] ||= []).push(n);
    probe.style.width = `var(${n})`; const w = getComputedStyle(probe).width;
    if (/px$/.test(w) && w !== '0px' && probe.style.width) (tokens.length[w] ||= []).push(n);
    probe.style.width = '';
  }
  wrap.remove();
  const seen = { size: {}, family: {}, weight: {}, text: {}, bg: {}, border: {}, space: {}, radius: {}, shadow: {} };
  const add = (k, v) => { if (v) seen[k][v] = (seen[k][v] || 0) + 1; };
  const kinds = {};
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const kindOf = (el) => {
    const t = el.tagName.toLowerCase(), type = (el.getAttribute('type') || '').toLowerCase();
    if (t === 'button' || el.getAttribute('role') === 'button' || (t === 'input' && ['submit', 'button', 'reset'].includes(type))) return 'button';
    if (t === 'select' || t === 'textarea' || (t === 'input' && !['checkbox', 'radio', 'hidden', 'submit', 'button', 'reset', 'range', 'file'].includes(type))) return 'field';
    if (t === 'a' && el.hasAttribute('href')) return 'link';
    if (/^h[1-3]$/.test(t)) return t;
    return null;
  };
  let n = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (n++ > 6000 || !visible(el)) continue;
    const s = getComputedStyle(el);
    const hasText = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    if (hasText) { add('size', s.fontSize); add('family', s.fontFamily.split(',')[0].replace(/["']/g, '').trim()); add('weight', s.fontWeight); add('text', s.color); }
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') add('bg', s.backgroundColor);
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      if (parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none') add('border', s[`border${side}Color`]);
      for (const p of ['padding', 'margin']) { const v = s[`${p}${side}`], x = parseFloat(v);
        // Fractional margins over 16px are auto-centering, not spacing choices.
        if (x > 0 && !(p === 'margin' && x > 16 && !Number.isInteger(x))) add('space', v); }
    }
    for (const g of [s.rowGap, s.columnGap]) if (g && g !== 'normal' && parseFloat(g) > 0) add('space', g);
    if (parseFloat(s.borderTopLeftRadius) > 0) add('radius', s.borderTopLeftRadius);
    if (s.boxShadow !== 'none') add('shadow', s.boxShadow);
    const k = kindOf(el);
    if (k) {
      const r = el.getBoundingClientRect();
      const sig = [s.backgroundColor, s.color, `${s.borderTopWidth} ${s.borderTopColor}`, s.borderTopLeftRadius, s.fontSize, s.fontWeight,
        k === 'button' || k === 'field' ? `h${Math.round(r.height)}` : '', k === 'button' ? `px${s.paddingLeft}` : ''].join(' · ');
      const label = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      ((kinds[k] ||= {})[sig] ||= { count: 0, example: label }).count++;
    }
  }
  return { tokens, seen, kinds };
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh }, ...(flag('storage', '') ? { storageState: resolve(flag('storage', '')) } : {}) });
const all = { tokens: { color: {}, length: {} }, seen: {}, kinds: {}, pages: [] };
for (const url of urls) {
  try { await page.goto(url, { waitUntil: 'load', timeout: 20000 }); } catch (e) { all.pages.push({ url, error: String(e.message).split('\n')[0] }); continue; }
  await page.waitForTimeout(Number(flag('wait', '400')));
  const m = await page.evaluate(measure);
  all.pages.push({ url });
  for (const t of ['color', 'length']) for (const [v, ns] of Object.entries(m.tokens[t])) all.tokens[t][v] = [...new Set([...(all.tokens[t][v] || []), ...ns])];
  for (const [k, vals] of Object.entries(m.seen)) for (const [v, c] of Object.entries(vals)) { (all.seen[k] ||= {})[v] ||= { count: 0, pages: 0 }; all.seen[k][v].count += c; all.seen[k][v].pages++; }
  for (const [k, sigs] of Object.entries(m.kinds)) for (const [sig, o] of Object.entries(sigs)) {
    const e = ((all.kinds[k] ||= {})[sig] ||= { count: 0, pages: [], example: o.example }); e.count += o.count; e.pages.push(url);
  }
}
await browser.close();

// --tokens: the system's own values (DTCG), as computed styles print them, replace the page's custom properties.
if (flag('tokens', '')) {
  const sys = JSON.parse(readFileSync(resolve(flag('tokens', '')), 'utf8'));
  const rgb = (hex) => { let h = hex.slice(1); if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); const a = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1;
    return a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Math.round(a * 1000) / 1000})`; };
  const px = (d) => { const m = /^(-?[\d.]+)(px|rem|em)$/.exec(String(d)); return m ? `${Math.round(parseFloat(m[1]) * (m[2] === 'px' ? 1 : 16) * 100) / 100}px` : null; };
  all.tokens = { color: {}, length: {} };
  for (const { name, token } of flatten(sys.tokens)) {
    const n = name.join('.'), v = token.$value;
    if (/^(breakpoint|container|zIndex|duration|easing|opacity)$/.test(name[0])) continue;
    if (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v)) (all.tokens.color[rgb(v)] ||= []).push(n);
    if (/^#[0-9a-f]{3,8}$/i.test(token.$extensions?.['org.uxi.dark'] || '')) (all.tokens.color[rgb(token.$extensions['org.uxi.dark'])] ||= []).push(`${n}@dark`);
    else if (token.$type === 'typography' && px(v.fontSize)) (all.tokens.length[px(v.fontSize)] ||= []).push(`${n}.fontSize`);
    else if (px(v)) (all.tokens.length[px(v)] ||= []).push(n);
  }
}

// Source literals: colors written as hex/rgb outside token definitions and var() fallbacks.
const src = flag('src', '');
const literals = { files: {}, examples: [], total: 0 };
if (src) {
  const style = new Set(['.css', '.scss', '.less']);
  const exts = new Set(['.css', '.scss', '.less', '.js', '.mjs', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.html', '.astro']);
  const skip = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'ux', 'coverage', 'vendor', 'generated', '.build']);
  const hex = /(?<![\w&#/])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|rgba?\(\s*\d/g;
  // --changed: the new code only, as git sees it against the ref.
  let changed = null;
  if (flag('changed', '')) {
    const git = (a) => execSync(`git -C "${resolve(src)}" ${a}`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().split('\n').filter(Boolean);
    try {
      const top = git('rev-parse --show-toplevel')[0];
      changed = new Set([...git(`diff --name-only ${flag('changed', '')}`), ...git('ls-files --others --exclude-standard --full-name')].map((f) => join(top, f)));
    } catch (e) { console.error(`styles: --changed: ${String(e.stderr || e.message).trim()}`); process.exit(2); }
  }
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) { if (!skip.has(f)) walk(p); continue; }
    if (changed && !changed.has(resolve(p))) continue;
    if (!exts.has(extname(f)) || st.size > 400000 || /\.min\./.test(f)) continue;
    readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
      if (/--[\w-]+\s*:/.test(line) || /var\(/.test(line)) return;
      // Outside stylesheets, only lines that set a visual property (skips ids like "Run #404").
      if (!style.has(extname(f)) && !/(color|background|border|fill|stroke|shadow|outline|gradient)\s*[:=(]/i.test(line)) return;
      const hits = line.match(hex); if (!hits) return;
      const rel = relative(resolve(src), p); literals.files[rel] = (literals.files[rel] || 0) + hits.length; literals.total += hits.length;
      if (literals.examples.length < 15) literals.examples.push(`${rel}:${i + 1}  ${line.trim().slice(0, 100)}`);
    }); } };
  walk(resolve(src));
}

// Report.
const tokColor = (v) => all.tokens.color[v];
// Length tokens by role, from their names: type sizes, radii, and the rest as spacing.
const role = (n) => (/font|text|type|fs\b|leading/i.test(n) ? 'size' : /radius|round/i.test(n) ? 'radius' : 'space');
const lenBy = {};
for (const [v, ns] of Object.entries(all.tokens.length)) for (const n of ns) ((lenBy[role(n)] ||= {})[v] ||= []).push(n);
const tokLen = (k) => (v) => lenBy[k]?.[v];
const hasTokens = Object.keys(all.tokens.color).length > 0;
const top = (k, n = 12) => Object.entries(all.seen[k] || {}).sort((a, b) => b[1].count - a[1].count).slice(0, n);
const offGrid = (v) => { const x = parseFloat(v); return x > 2 && Math.abs(x / 4 - Math.round(x / 4)) > 0.01; };
const lines = [`# Visual system · ${urls.length} page(s) at ${vw}px`, '', `Measured from computed styles${flag('tokens', '') ? `, against ${flag('tokens', '')}` : ''}. Facts, not verdicts.`, ''];
const counts = Object.fromEntries(Object.keys(all.seen).map((k) => [k, Object.keys(all.seen[k]).length]));
lines.push(`Tokens found: ${Object.keys(all.tokens.color).length} colors, ${Object.keys(all.tokens.length).length} lengths (${Object.entries(lenBy).map(([k, o]) => `${Object.keys(o).length} ${k}`).join(', ') || 'none by role'})${hasTokens ? '' : ' (none: drift is judged against taste.md defaults)'}.`, '');
lines.push('| Scale | Distinct values | Off token | Note |', '|---|---|---|---|');
const off = (k, f) => Object.keys(all.seen[k] || {}).filter((v) => !f(v));
const colorOff = (k) => (hasTokens ? off(k, tokColor) : []);
const lenOff = (k) => (lenBy[k] ? off(k, tokLen(k)).length : '—');
lines.push(`| Font size | ${counts.size || 0} | ${lenOff('size')} | quiet default: 5–6 sizes |`);
lines.push(`| Font family | ${counts.family || 0} | — | ${Object.keys(all.seen.family || {}).join(', ')} |`);
lines.push(`| Text color | ${counts.text || 0} | ${hasTokens ? colorOff('text').length : '—'} | |`);
lines.push(`| Background | ${counts.bg || 0} | ${hasTokens ? colorOff('bg').length : '—'} | |`);
lines.push(`| Border color | ${counts.border || 0} | ${hasTokens ? colorOff('border').length : '—'} | |`);
lines.push(`| Spacing | ${counts.space || 0} | ${lenOff('space')} | off 4px grid: ${Object.keys(all.seen.space || {}).filter(offGrid).join(', ') || 'none'} |`);
lines.push(`| Radius | ${counts.radius || 0} | ${lenOff('radius')} | quiet default: one scale of ~3 |`);
lines.push(`| Shadow | ${counts.shadow || 0} | — | quiet default: elevation only |`, '');
for (const [k, label] of [['size', 'Font sizes'], ['text', 'Text colors'], ['bg', 'Backgrounds'], ['space', 'Spacing'], ['radius', 'Radii']]) {
  const isColor = ['text', 'bg', 'border'].includes(k);
  lines.push(`**${label}** (value · uses · pages · token): ` + top(k).map(([v, o]) => `${v} · ${o.count} · ${o.pages} · ${(isColor ? tokColor(v) : tokLen(k)(v))?.[0] || ((isColor ? hasTokens : lenBy[k]) ? 'OFF' : '—')}`).join(' ‖ '), '');
}
lines.push('## Component variants', 'Distinct style signatures (background · color · border · radius · size · weight · height · padding).', '');
for (const k of ['button', 'field', 'link', 'h1', 'h2', 'h3']) {
  const v = Object.entries(all.kinds[k] || {}).sort((a, b) => b[1].count - a[1].count);
  if (!v.length) continue;
  lines.push(`**${k}**: ${v.length} variant(s)`);
  for (const [sig, o] of v.slice(0, 8)) lines.push(`- ${o.count}× on ${new Set(o.pages).size} page(s), e.g. "${o.example}": ${sig}`);
  lines.push('');
}
if (src) {
  lines.push(`## Hard-coded colors in source (${literals.total}, outside token definitions and var()${flag('changed', '') ? `; files changed since ${flag('changed', '')}` : ''})`, '');
  for (const [f, c] of Object.entries(literals.files).sort((a, b) => b[1] - a[1]).slice(0, 10)) lines.push(`- ${f}: ${c}`);
  if (literals.examples.length) lines.push('', '```', ...literals.examples, '```');
  lines.push('');
}
const failed = all.pages.filter((p) => p.error);
if (failed.length) lines.push('## Not measured', ...failed.map((p) => `- ${p.url}: ${p.error}`), '');
writeFileSync(join(outDir, 'styles.json'), JSON.stringify({ ...all, literals }, null, 1));
writeFileSync(join(outDir, 'styles.md'), lines.join('\n'));
console.log(`styles: ${urls.length - failed.length}/${urls.length} pages · ${counts.size || 0} font sizes · ${counts.text || 0} text colors · ${Object.keys(all.kinds.button || {}).length} button variants${src ? ` · ${literals.total} source literals` : ''} → ${join(outDir, 'styles.md')}`);

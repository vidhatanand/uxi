#!/usr/bin/env node
// Screenshots + structural checks for prototype states, at phone and desktop widths.
// Usage: node shoot.mjs <outDir> <url> [url ...] [--viewports=390x844,1280x800] [--wait=400] [--scale=1] [--device=phone]
// --storage=<state.json> reuses a signed-in Playwright storage state (pages behind sign-in).
// --device=phone adds a phone-true pass (390x844, touch, mobile emulation, 3x): the first screen as a phone shows it, @390p.png.
// Writes <outDir>/<NN-name>@<width>.png, .aria.yml, report.json, report.md.
// Checks are heuristics: they find likely problems, they don't certify accessibility.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (name, dflt) => (args.find((a) => a.startsWith(`--${name}=`)) || '').split('=')[1] || dflt;
const pos = args.filter((a) => !a.startsWith('--'));
const [outArg, ...urls] = pos;
if (!outArg || urls.length === 0) {
  console.error('Usage: node shoot.mjs <outDir> <url> [url ...] [--viewports=390x844,1280x800] [--wait=400] [--scale=1] [--device=phone] [--storage=state.json]');
  process.exit(2);
}
const outDir = resolve(outArg);
const viewports = flag('viewports', '390x844,1280x800').split(',').map((v) => v.split('x').map(Number));
const wait = Number(flag('wait', '400'));
const scale = Number(flag('scale', '1'));
const passes = viewports.map(([w, h]) => [w, h, false]);
if (flag('device', '') === 'phone') passes.push([390, 844, true]);

function loadPlaywright() {
  const attempts = [
    () => createRequire(join(process.cwd(), 'noop.js'))('playwright'),
    () => createRequire(import.meta.url)('playwright'),
    () => createRequire(import.meta.url)(join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'playwright')),
  ];
  for (const attempt of attempts) { try { return attempt(); } catch {} }
  console.error('shoot: Playwright not found. In your project run:\n  npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const nameFor = (url, i) => {
  let s = url;
  try { const u = new URL(url); s = `${u.pathname}${u.search}${u.hash}`; } catch {}
  s = s.replace(/index\.html/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'index';
  return `${String(i + 1).padStart(2, '0')}-${s.slice(0, 60)}`;
};

// Runs inside the page. Returns findings for one state at one viewport.
function audit({ touch }) {
  const W = window.innerWidth;
  const visible = (el) => {
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  };
  const describe = (el) => {
    let d = el.tagName.toLowerCase();
    if (el.id) d += `#${el.id}`;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
    if (cls.length) d += `.${cls.join('.')}`;
    const text = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const ux = el.closest('[data-ux]');
    return `${d}${text ? ` "${text}"` : ''}${ux ? ` [ux=${ux.dataset.ux}]` : ''}`;
  };
  const f = { overflow: null, unnamed: [], placeholderOnly: [], noAlt: [], smallTargets: [], contrast: [], clipped: [], semantics: [], unknownBackgrounds: 0 };

  // Horizontal overflow
  const sw = document.documentElement.scrollWidth;
  if (sw > W + 1) {
    const inScroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
    const wide = [...document.body.querySelectorAll('*')].filter((el) => visible(el) && el.getBoundingClientRect().right > W + 1 && !inScroller(el));
    const leaves = wide.filter((el) => !wide.some((o) => o !== el && el.contains(o)));
    f.overflow = { scrollWidth: sw, viewport: W, offenders: leaves.slice(0, 5).map(describe) };
  }

  // Accessible names (approximation of the accname algorithm)
  const nameOf = (el, allowPlaceholder) => {
    const by = el.getAttribute('aria-labelledby');
    if (by) { const t = by.split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim(); if (t) return t; }
    const al = (el.getAttribute('aria-label') || '').trim(); if (al) return al;
    if (el.labels && el.labels.length) { const t = [...el.labels].map((l) => l.textContent).join(' ').trim(); if (t) return t; }
    if (el.tagName === 'INPUT' && ['submit', 'button', 'reset'].includes(el.type) && el.value) return el.value;
    if (el.tagName === 'IMG') return (el.getAttribute('alt') || '').trim();
    if (!['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) {
      const t = (el.textContent || '').trim(); if (t) return t;
      const img = el.querySelector('img[alt]'); if (img && img.alt.trim()) return img.alt.trim();
      const st = el.querySelector('svg title'); if (st && st.textContent.trim()) return st.textContent.trim();
    }
    const title = (el.getAttribute('title') || '').trim(); if (title) return title;
    return allowPlaceholder ? (el.getAttribute('placeholder') || '').trim() : '';
  };
  const controls = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=option], [tabindex]:not([tabindex="-1"])')].filter(visible);
  for (const el of controls) {
    const role = el.getAttribute('role') || el.tagName.toLowerCase();
    if (!nameOf(el, true)) f.unnamed.push(`${describe(el)} <${role}>`);
    else if (!nameOf(el, false) && el.getAttribute('placeholder')) f.placeholderOnly.push(describe(el));
    const r = el.getBoundingClientRect();
    const inlineLink = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && (el.parentElement?.textContent || '').trim().length > (el.textContent || '').trim().length + 10;
    if (!inlineLink) {
      if (r.width < 24 || r.height < 24) f.smallTargets.push({ el: describe(el), size: `${Math.round(r.width)}x${Math.round(r.height)}`, level: 'friction' });
      else if (touch && (r.width < 44 || r.height < 44)) f.smallTargets.push({ el: describe(el), size: `${Math.round(r.width)}x${Math.round(r.height)}`, level: 'minor' });
    }
  }
  for (const img of document.querySelectorAll('img:not([alt])')) if (visible(img)) f.noAlt.push(describe(img));

  // Text contrast (computed colors normalized through a canvas so any CSS color format works)
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = 'rgba(0,0,0,0)'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (top, bottom) => [0, 1, 2].map((i) => top[3] * top[i] + (1 - top[3]) * bottom[i]);
  const lum = ([r, g, b]) => { const ch = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b); };
  const ratio = (a, b) => { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); };
  const backgroundOf = (el) => {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;
      const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c);
      if (c[3] >= 1) break;
    }
    return layers.reverse().reduce((acc, layer) => over(layer, acc), [255, 255, 255]);
  };
  const seen = new Map();
  for (const el of document.body.querySelectorAll('*')) {
    if (!visible(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG'].includes(el.tagName)) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (el.closest(':disabled, [aria-disabled="true"]')) continue;
    const s = getComputedStyle(el);
    const bg = backgroundOf(el);
    if (!bg) { f.unknownBackgrounds++; continue; }
    const fgRaw = rgba(s.color);
    const fg = over(fgRaw, bg);
    const size = parseFloat(s.fontSize); const weight = Number(s.fontWeight) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const r = ratio(fg, bg); const need = large ? 3 : 4.5;
    if (r < need) {
      const key = `${fg.map(Math.round)}|${bg.map(Math.round)}|${size}`;
      if (seen.has(key)) { seen.get(key).count++; continue; }
      const item = { el: describe(el), ratio: Math.round(r * 100) / 100, need, size: `${size}px/${weight}`, count: 1 };
      seen.set(key, item); f.contrast.push(item);
    }
  }

  // Clipped text (cut off without an ellipsis)
  for (const el of document.body.querySelectorAll('*')) {
    if (!visible(el) || !(el.textContent || '').trim()) continue;
    const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) continue; // visually-hidden (sr-only) text is clipped by design
    if ((s.overflowX === 'hidden' || s.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 1 && s.textOverflow !== 'ellipsis' && el.children.length === 0) f.clipped.push(describe(el));
    if (f.clipped.length >= 10) break;
  }

  // Page semantics that people, search engines, and agents rely on
  if (!document.querySelector('meta[name=viewport]')) f.semantics.push('Missing <meta name="viewport">: phones will show a zoomed-out desktop layout');
  if (!document.title.trim()) f.semantics.push('Missing <title>');
  if (!document.documentElement.getAttribute('lang')) f.semantics.push('Missing <html lang>');
  const h1 = [...document.querySelectorAll('h1')].filter(visible).length;
  if (h1 !== 1) f.semantics.push(`${h1} visible <h1> elements (expected 1)`);
  let last = 0;
  for (const h of [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible)) {
    const lvl = Number(h.tagName[1]);
    if (last && lvl > last + 1) { f.semantics.push(`Heading jumps h${last} → h${lvl}: ${describe(h)}`); break; }
    last = lvl;
  }
  if (!document.querySelector('main, [role=main]')) f.semantics.push('No <main> landmark');
  return f;
}

// Tab through the first focusable elements and flag ones with no visible focus style (heuristic).
async function focusCheck(page) {
  const issues = [];
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return { done: true };
      const s = getComputedStyle(el); const b = el.getBoundingClientRect();
      const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none');
      const text = (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
      return { ring, hidden: b.width === 0 || b.height === 0, label: `${el.tagName.toLowerCase()} "${text}"` };
    });
    if (r.done) break;
    if (r.hidden) issues.push(`Focus lands on an invisible element: ${r.label}`);
    else if (!r.ring) issues.push(`No visible focus indicator (outline/box-shadow): ${r.label}`);
  }
  return [...new Set(issues)].slice(0, 8);
}

const { chromium } = loadPlaywright();
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const results = [];
// Closing a chrome-error page can hang for ~45s; don't wait for it.
const quick = (p) => Promise.race([p.catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
// Watchdog: a page that never settles must not hang the run.
setTimeout(() => { console.error(`shoot: timed out after ${30 * urls.length * viewports.length}s`); process.exit(3); }, 30000 * urls.length * viewports.length).unref();

for (const [vi, [width, height, device]] of passes.entries()) {
  const touch = device || width <= 480;
  // isMobile stays off in the width passes: mobile emulation widens the layout to fit overflowing content and hides the bug.
  // The device pass turns it on, to see what a phone actually shows.
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: device ? 3 : scale, isMobile: device, hasTouch: touch, reducedMotion: 'reduce', ...(flag('storage', '') ? { storageState: resolve(flag('storage', '')) } : {}) });
  const tag = device ? `${width}p` : `${width}`;
  for (const [i, url] of urls.entries()) {
    const name = nameFor(url, i);
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
    page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 160)));
    const entry = { url, name, width, height, label: device ? `${width} phone` : `${width}` };
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 }).catch(() => page.goto(url, { waitUntil: 'load', timeout: 15000 }));
      await page.waitForTimeout(wait);
      const shot = `${name}@${tag}.png`;
      await page.screenshot({ path: join(outDir, shot), fullPage: !device });
      entry.shot = shot;
      try { writeFileSync(join(outDir, `${name}@${tag}.aria.yml`), await page.locator('body').ariaSnapshot()); entry.aria = `${name}@${tag}.aria.yml`; } catch {}
      entry.findings = await page.evaluate(audit, { touch });
      if (vi === viewports.length - 1) entry.findings.focus = await focusCheck(page);
    } catch (e) {
      entry.loadError = String(e.message || e).split('\n')[0];
    }
    entry.consoleErrors = errors.slice(0, 5);
    results.push(entry);
    await quick(page.close());
  }
  await quick(context.close());
}
await quick(browser.close());

// Severity: block = an agent or person can't proceed; friction = slows or excludes; minor = polish.
const cap = (list, n = 8) => (list.length > n ? [...list.slice(0, n), `… +${list.length - n} more`] : list);
let blocks = 0, friction = 0, minor = 0;
const lines = [`# Shoot report`, ``, `${new Date().toISOString()} · viewports ${passes.map(([w, h, d]) => `${w}×${h}${d ? ' phone' : ''}`).join(', ')} · heuristic checks, not a certification`, ``];
const summary = ['| State | Width | Block | Friction | Minor | Shot |', '|---|---|---|---|---|---|'];
const detail = [];
for (const r of results) {
  const b = [], fr = [], mi = [];
  if (r.loadError) b.push(`Page failed to load: ${r.loadError}`);
  const f = r.findings || { unnamed: [], placeholderOnly: [], noAlt: [], smallTargets: [], contrast: [], clipped: [], semantics: [] };
  if (f.overflow) b.push(`Horizontal overflow: page is ${f.overflow.scrollWidth}px wide at ${f.overflow.viewport}px. Culprits: ${f.overflow.offenders.join('; ')}`);
  for (const u of f.unnamed) b.push(`Control has no accessible name (people using assistive tech and agents can't use it): ${u}`);
  for (const c of f.contrast) fr.push(`Contrast ${c.ratio}:1 < ${c.need}:1 at ${c.size}: ${c.el}${c.count > 1 ? ` (+${c.count - 1} similar)` : ''}`);
  for (const t of f.smallTargets) (t.level === 'friction' ? fr : mi).push(`Target ${t.size}px ${t.level === 'friction' ? '< 24px' : '< 44px touch'}: ${t.el}`);
  for (const e of r.consoleErrors) fr.push(`Console error: ${e}`);
  for (const x of f.focus || []) fr.push(x);
  for (const p of f.placeholderOnly) mi.push(`Placeholder used as the only label: ${p}`);
  for (const a of f.noAlt) mi.push(`Image without alt: ${a}`);
  for (const c of f.clipped) mi.push(`Text clipped without ellipsis: ${c}`);
  for (const s of f.semantics) mi.push(s);
  if (f.unknownBackgrounds) mi.push(`${f.unknownBackgrounds} text elements over images/gradients: contrast not measured, check by eye`);
  blocks += b.length; friction += fr.length; minor += mi.length;
  r.severity = { block: b, friction: fr, minor: mi };
  summary.push(`| ${r.name} | ${r.label} | ${b.length} | ${fr.length} | ${mi.length} | ${r.shot ? `[png](${r.shot})` : '—'} |`);
  if (b.length + fr.length + mi.length) {
    detail.push(`## ${r.name} @ ${r.label}`, `${r.url}`, '');
    for (const [label, list] of [['block', b], ['friction', fr], ['minor', mi]]) for (const x of cap(list)) detail.push(`- **${label}** ${x}`);
    detail.push('');
  }
}
lines.push(`**${blocks} block · ${friction} friction · ${minor} minor**`, '', ...summary, '', ...detail);
writeFileSync(join(outDir, 'report.md'), lines.join('\n'));
writeFileSync(join(outDir, 'report.json'), JSON.stringify(results, null, 2));
console.log(`shoot: ${results.filter((r) => r.shot).length} shots · ${blocks} block · ${friction} friction · ${minor} minor → ${join(outDir, 'report.md')}`);

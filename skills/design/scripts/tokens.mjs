#!/usr/bin/env node
// Exports system.json's tokens (DTCG) to a product format.
// usage: node tokens.mjs <system.json> <css|scss|js|tailwind|dtcg|sheet> [--out=<file>]
// sheet: a self-contained HTML page of the system (swatches light and dark, type, space, radius, shadow, and every
// component card), to shoot and review; the components themselves are rendered by the builder's component sheet.
// Names: color.primary → --color-primary (css), $color-primary (scss), tokens.color.primary (js). Dark values
// ($extensions["org.uxi.dark"]) go to [data-theme="dark"] and prefers-color-scheme: dark. {a.b} references → var(--a-b).
// Any other format: the builder writes it from system.json by hand, and SHIP names it.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DARK = 'org.uxi.dark';
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** [{name: ['color','primary'], token}] in document order. */
export function flatten(tokens, path = []) {
  const out = [];
  for (const [k, v] of Object.entries(tokens || {})) {
    if (k.startsWith('$') || !v || typeof v !== 'object') continue;
    if ('$value' in v) out.push({ name: [...path, k], token: v }); else out.push(...flatten(v, [...path, k]));
  }
  return out;
}

const ref = (v, wrap) => (typeof v === 'string' ? v.replace(/\{([^}]+)\}/g, (_, n) => wrap(n.split('.'))) : v);

/** CSS values for one token: [[suffix, value]] (typography expands to one per property). */
export function cssValues(token, wrap = (n) => `var(--${n.map(kebab).join('-')})`) {
  const v = token.$value;
  switch (token.$type) {
    case 'typography': return Object.entries(v).map(([p, x]) => [kebab(p), String(ref(x, wrap))]);
    case 'fontFamily': return [['', [].concat(v).map((f) => (/\s/.test(f) && !/^["']/.test(f) ? `"${f}"` : f)).join(', ')]];
    case 'cubicBezier': return [['', `cubic-bezier(${v.join(', ')})`]];
    case 'shadow': return [['', [].concat(v).map((l) => `${l.inset ? 'inset ' : ''}${l.offsetX} ${l.offsetY} ${l.blur} ${l.spread} ${ref(l.color, wrap)}`).join(', ')]];
    default: return [['', String(ref(v, wrap))]];
  }
}

export function exportTokens(system, format) {
  const flat = flatten(system.tokens);
  const varName = (name, suffix) => [...name.map(kebab), ...(suffix ? [suffix] : [])].join('-');
  if (format === 'dtcg') return JSON.stringify(system.tokens, null, 2) + '\n';
  if (format === 'css') {
    const light = [], dark = [];
    for (const { name, token } of flat) {
      for (const [suf, val] of cssValues(token)) light.push(`  --${varName(name, suf)}: ${val};`);
      if (token.$extensions?.[DARK]) dark.push(`  --${varName(name, '')}: ${token.$extensions[DARK]};`);
    }
    let css = `/* ${system.name}: generated from system.json by uxi tokens.mjs */\n:root {\n${light.join('\n')}\n}\n`;
    if (dark.length) css += `[data-theme="dark"] {\n${dark.join('\n')}\n}\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${dark.map((l) => '  ' + l).join('\n')}\n  }\n}\n`;
    return css;
  }
  if (format === 'scss') {
    const wrap = (n) => `$${n.map(kebab).join('-')}`;
    return flat.flatMap(({ name, token }) => cssValues(token, wrap).map(([suf, val]) => `$${varName(name, suf)}: ${val};`)).join('\n') + '\n';
  }
  if (format === 'js' || format === 'tailwind') {
    const tree = {};
    for (const { name, token } of flat) {
      let node = tree;
      for (const k of name.slice(0, -1)) node = node[k] ||= {};
      const vals = cssValues(token);
      node[name.at(-1)] = format === 'tailwind' ? `var(--${varName(name, vals.length > 1 ? vals[0][0] : '')})` : vals.length > 1 ? Object.fromEntries(vals) : vals[0][1];
    }
    if (format === 'js') return `// ${system.name}: generated from system.json by uxi tokens.mjs\nexport const tokens = ${JSON.stringify(tree, null, 2)};\n`;
    const pick = (k) => tree[k] || {};
    const theme = { colors: { ...pick('palette'), ...pick('color') }, spacing: pick('space'), borderRadius: pick('radius'), boxShadow: pick('shadow'),
      fontFamily: pick('font').family || {}, screens: pick('breakpoint') };
    return `// ${system.name}: theme.extend for tailwind.config, reading the CSS variables from tokens.css\nmodule.exports = { theme: { extend: ${JSON.stringify(theme, null, 2)} } };\n`;
  }
  if (format === 'sheet') return sheet(system, flat, exportTokens(system, 'css'));
  throw new Error(`unknown format ${format} (css, scss, js, tailwind, dtcg, sheet)`);
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function sheet(system, flat, css) {
  const v = (name, suf = '') => `var(--${[...name.map(kebab), ...(suf ? [suf] : [])].join('-')})`;
  const of = (group) => flat.filter((t) => t.name[0] === group);
  const sec = (title, body) => (body ? `<section><h2>${esc(title)}</h2>${body}</section>` : '');
  const colors = [...of('color'), ...of('palette')].map(({ name, token }) =>
    `<figure class="sw"><div style="background:${v(name)}"></div><figcaption><b>${esc(name.join('.'))}</b><br>${esc(token.$value)}${token.$extensions?.[DARK] ? ` · dark ${esc(token.$extensions[DARK])}` : ''}</figcaption></figure>`).join('');
  const type = of('typography').map(({ name, token }) => `<p style="${Object.keys(token.$value).map((k) => `${kebab(k)}:${v(name, kebab(k))}`).join(';')}">${esc(name.join('.'))} · ${esc(token.$value.fontSize)} — The quick brown fox jumps</p>`).join('');
  const bars = (g, f) => of(g).map(({ name, token }) => f(name, token)).join('');
  const space = bars('space', (n, t) => `<div class="row"><code>${esc(n.join('.'))} ${esc(t.$value)}</code><span class="bar" style="width:${v(n)}"></span></div>`);
  const radius = bars('radius', (n, t) => `<figure class="box" style="border-radius:${v(n)}"><figcaption>${esc(n.join('.'))} ${esc(t.$value)}</figcaption></figure>`);
  const shadow = bars('shadow', (n) => `<figure class="box" style="box-shadow:${v(n)}"><figcaption>${esc(n.join('.'))}</figcaption></figure>`);
  const cards = (system.components || []).map((c) => `<article class="card"><h3>${esc(c.name)}</h3><p>${esc(c.purpose)}</p>
<p>${(c.variants || []).map((x) => `<span class="chip">${esc(x)}</span>`).join('')} ${(c.states || []).map((x) => `<span class="chip state">${esc(x)}</span>`).join('')}</p>
${c.api?.props?.length ? `<table><thead><tr><th>Prop</th><th>Type</th><th>Values</th><th>Default</th><th>Required</th><th>Notes</th></tr></thead><tbody>${c.api.props.map((p) =>
  `<tr><td><code>${esc(p.name)}</code></td><td>${esc(p.type)}</td><td>${esc((p.values || []).join(' · '))}</td><td>${esc(p.default)}</td><td>${p.required ? 'yes' : ''}</td><td>${esc(p.description)}</td></tr>`).join('')}</tbody></table>` : ''}
${c.api?.parts?.length ? `<p><b>Parts:</b> ${c.api.parts.map((p) => `${esc(p.name)} (${esc(p.description)})`).join(' · ')}</p>` : ''}
${c.usage ? `<p>${esc(c.usage)}</p>` : ''}${c.do ? `<p><b>Do:</b> ${c.do.map(esc).join(' · ')}</p>` : ''}${c.dont ? `<p><b>Don't:</b> ${c.dont.map(esc).join(' · ')}</p>` : ''}
${c.api?.example ? `<pre><code>${esc(c.api.example)}</code></pre>` : ''}</article>`).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(system.name)} · system</title>
<style>${css}
body{margin:0;padding:24px;font-family:system-ui,sans-serif;color:#1a1a1a;background:#fff} [data-theme="dark"] body{color:#f2f2f2;background:#111}
section{margin:0 0 32px} .grid,.sw{display:inline-block;vertical-align:top} .sw{width:140px;margin:0 12px 12px 0}.sw div{height:56px;border:1px solid #8884;border-radius:6px}
figcaption{font-size:12px;margin-top:4px}.row{display:flex;gap:12px;align-items:center;margin:4px 0}.bar{display:inline-block;height:12px;background:#8888}
.box{display:inline-block;width:120px;height:72px;margin:0 12px 12px 0;border:1px solid #8886;padding:8px;box-sizing:border-box}
.card{border:1px solid #8886;border-radius:8px;padding:16px;margin:0 0 16px}.chip{display:inline-block;font-size:12px;padding:2px 8px;margin:0 4px 4px 0;border-radius:999px;background:#8882}.state{background:#8884}
table{border-collapse:collapse;font-size:13px}td,th{border:1px solid #8886;padding:4px 8px;text-align:left}pre{background:#8882;padding:8px;overflow:auto}</style></head>
<body><main><h1>${esc(system.name)}</h1><p>${esc(system.source)} · ${esc(system.platform)}${system.summary ? ` — ${esc(system.summary)}` : ''}</p>
${sec('Colour', colors)}${sec('Type', type)}${sec('Space', space)}${sec('Radius', radius)}${sec('Shadow', shadow)}${sec('Components', cards)}
</main></body></html>
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const out = (args.find((a) => a.startsWith('--out=')) || '').slice(6);
  const [file, format] = args.filter((a) => !a.startsWith('--'));
  if (!file || !format) { console.error('usage: tokens.mjs <system.json> <css|scss|js|tailwind|dtcg|sheet> [--out=<file>]'); process.exit(2); }
  try {
    const text = exportTokens(JSON.parse(readFileSync(file, 'utf8')), format);
    if (out) { writeFileSync(out, text); console.log(`tokens: ${format} → ${out}`); } else process.stdout.write(text);
  } catch (e) { console.error(`tokens: ${e.message}`); process.exit(2); }
}

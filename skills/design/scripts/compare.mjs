#!/usr/bin/env node
// The real build against the approved prototype: screenshot pairs side by side, with a pixel mismatch per width.
// usage: node compare.mjs <outDir> <prototypeShotsDir> <buildShotsDir> [--threshold=0.05]
// Pairs shoot.mjs files by their number and width (`03-anything@390.png` ↔ `03-other@390.png`), so shoot both in the
// same state order. Writes <outDir>/<NN>@<width>.png (prototype | build | differences in red), compare.json, compare.md.
// Mismatch: the share of content pixels (those either image draws, unlike its top-left background) that differ by
// more than 32 on any channel, over the larger image (a size difference counts as mismatch). A measure, not a verdict: the critic judges what a difference means.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const args = process.argv.slice(2);
const threshold = Number((args.find((a) => a.startsWith('--threshold=')) || '=0.05').split('=')[1]);
const [outArg, protoArg, buildArg] = args.filter((a) => !a.startsWith('--'));
if (!outArg || !protoArg || !buildArg) { console.error('usage: compare.mjs <outDir> <prototypeShotsDir> <buildShotsDir> [--threshold=0.05]'); process.exit(2); }
const load = () => {
  for (const f of [() => createRequire(join(process.cwd(), 'noop.js'))('playwright'), () => createRequire(import.meta.url)('playwright'),
    () => createRequire(import.meta.url)(join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'playwright'))]) { try { return f(); } catch {} }
  console.error('compare: Playwright not found (npm i -D playwright && npx playwright install chromium)'); process.exit(2);
};
const key = (f) => { const m = /^(\d+)-.*@(\d+)\.png$/.exec(f); return m ? `${m[1]}@${m[2]}` : null; };
const index = (dir) => Object.fromEntries(readdirSync(resolve(dir)).filter(key).map((f) => [key(f), join(resolve(dir), f)]));
const proto = index(protoArg), build = index(buildArg);
const outDir = resolve(outArg); mkdirSync(outDir, { recursive: true });

function diff([a, b]) {
  const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  return Promise.all([img(a), img(b)]).then(([A, B]) => {
    const w = Math.max(A.width, B.width), h = Math.max(A.height, B.height);
    const pixels = (I) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(I, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const pa = pixels(A), pb = pixels(B);
    const out = document.createElement('canvas'); out.width = w * 3; out.height = h; const o = out.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, w * 3, h); o.drawImage(A, 0, 0); o.drawImage(B, w, 0);
    const d = o.createImageData(w, h); let n = 0, content = 0;
    const far = (q, p, bg) => Math.abs(q[p] - q[bg]) > 32 || Math.abs(q[p + 1] - q[bg + 1]) > 32 || Math.abs(q[p + 2] - q[bg + 2]) > 32;
    for (let p = 0; p < pa.length; p += 4) {
      const off = Math.abs(pa[p] - pb[p]) > 32 || Math.abs(pa[p + 1] - pb[p + 1]) > 32 || Math.abs(pa[p + 2] - pb[p + 2]) > 32;
      if (off) n++;
      if (off || far(pa, p, 0) || far(pb, p, 0)) content++;
      d.data[p] = off ? 220 : pa[p] / 4 + 190; d.data[p + 1] = off ? 30 : pa[p + 1] / 4 + 190; d.data[p + 2] = off ? 30 : pa[p + 2] / 4 + 190; d.data[p + 3] = 255;
    }
    o.putImageData(d, w * 2, 0);
    return { mismatch: n / Math.max(content, 1), sizes: [[A.width, A.height], [B.width, B.height]], png: out.toDataURL('image/png') };
  });
}

const { chromium } = load();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<!doctype html><body></body>');
const rows = [];
for (const k of [...new Set([...Object.keys(proto), ...Object.keys(build)])].sort()) {
  const [nn, width] = k.split('@');
  if (!proto[k] || !build[k]) { rows.push({ pair: k, screen: nn, width: Number(width), verdict: 'missing', missing: proto[k] ? 'build' : 'prototype' }); continue; }
  const url = (f) => `data:image/png;base64,${readFileSync(f).toString('base64')}`;
  const r = await page.evaluate(diff, [url(proto[k]), url(build[k])]);
  writeFileSync(join(outDir, `${k}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
  rows.push({ pair: k, screen: nn, width: Number(width), mismatch: Math.round(r.mismatch * 10000) / 10000, sizes: r.sizes,
    verdict: r.mismatch <= threshold ? 'ok' : 'differs', image: `${k}.png`, prototype: proto[k], build: build[k] });
}
await browser.close();
writeFileSync(join(outDir, 'compare.json'), JSON.stringify({ threshold, pairs: rows }, null, 1));
const lines = [`# Build vs prototype · threshold ${threshold * 100}%`, '', 'Measured pixel mismatch. Facts, not verdicts.', '',
  '| Pair | Width | Mismatch | Sizes (proto · build) | Verdict | Image |', '|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.pair} | ${r.width} | ${r.mismatch === undefined ? '—' : `${(r.mismatch * 100).toFixed(2)}%`} | ${r.sizes ? r.sizes.map((s) => s.join('×')).join(' · ') : `no ${r.missing} shot`} | ${r.verdict} | ${r.image || ''} |`)];
writeFileSync(join(outDir, 'compare.md'), lines.join('\n') + '\n');
const bad = rows.filter((r) => r.verdict !== 'ok').length;
console.log(`compare: ${rows.length} pair(s) · ${bad} differ or missing → ${join(outDir, 'compare.md')}`);

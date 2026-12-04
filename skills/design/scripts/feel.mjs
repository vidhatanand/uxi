#!/usr/bin/env node
// Feel check: taps one control on a phone-true page and measures how it responds.
// Usage: node feel.mjs <outDir> <url> --tap=<css selector | text=Label> [--name=jump] [--wait=400]
//        node feel.mjs <outDir> <url> --drag=x1,y1,x2,y2 [--tap=<start control, tapped first, not measured>] [--name=steer]
// Writes <outDir>/feel-<name>.png (filmstrip of the first ~600ms) and appends to <outDir>/feel.md.
// Measures: touch → first visible response (DOM change or animation start), dropped frames and long tasks in the next second.
// A drag is a real touch gesture (start, 20 moves over ~320ms, end), for steering, swipes and sheets the MCP browser can't perform;
// its response is timed from the first move.
// Heuristics: a page that responds through canvas only reports the first frame that differs from before the tap.
import { mkdirSync, appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (n, d) => { const a = args.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const [outArg, url] = args.filter((a) => !a.startsWith('--'));
const tap = flag('tap', '');
const drag = flag('drag', '').split(',').map(Number);
const dragging = drag.length === 4 && drag.every(Number.isFinite);
if (!outArg || !url || (!tap && !dragging)) { console.error('Usage: node feel.mjs <outDir> <url> --tap=<css | text=Label> | --drag=x1,y1,x2,y2 [--tap=start] [--name=x] [--wait=400]'); process.exit(2); }
const outDir = resolve(outArg); mkdirSync(outDir, { recursive: true });
const name = (flag('name', dragging ? 'drag' : tap).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'tap').slice(0, 40);
const load = () => {
  for (const f of [() => createRequire(join(process.cwd(), 'noop.js'))('playwright'), () => createRequire(import.meta.url)('playwright'),
    () => createRequire(import.meta.url)(join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), 'playwright'))]) { try { return f(); } catch {} }
  console.error('feel: Playwright not found (npm i -D playwright && npx playwright install chromium)'); process.exit(2);
};
const { chromium } = load();
setTimeout(() => { console.error('feel: timed out'); process.exit(3); }, 60000).unref();

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'load', timeout: 15000 });
await page.waitForTimeout(Number(flag('wait', '400')));
const instrument = () => page.evaluate((drag) => {
  const m = (window.__feel = { t0: null, first: null, frames: [], long: [], move: null, end: performance.now() + 4000 });
  const mark = () => { if ((drag ? m.move : m.t0) !== null && m.first === null) m.first = performance.now(); };
  addEventListener('pointerdown', (e) => { if (m.t0 === null) m.t0 = e.timeStamp; }, true);
  addEventListener('touchstart', (e) => { if (m.t0 === null) m.t0 = e.timeStamp; }, true);
  addEventListener('touchmove', (e) => { if (m.move === null) m.move = e.timeStamp; }, true);
  new MutationObserver(mark).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  for (const ev of ['transitionstart', 'animationstart']) addEventListener(ev, mark, true);
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => m.long.push(e.duration))).observe({ type: 'longtask' }); } catch {}
  const tick = (t) => { m.frames.push(t); if (t < m.end) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}, dragging);
const target = () => (tap.startsWith('text=') ? page.getByText(tap.slice(5), { exact: false }).first() : page.locator(tap).first());
const cdp = dragging ? await ctx.newCDPSession(page) : null;
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const gesture = async () => { const [x1, y1, x2, y2] = drag; await touch('touchStart', x1, y1);
  for (let i = 1; i <= 20; i++) { await page.waitForTimeout(16); await touch('touchMove', x1 + ((x2 - x1) * i) / 20, y1 + ((y2 - y1) * i) / 20); }
  await touch('touchEnd'); };
// With --drag, --tap is setup (e.g. Start): done first, then the measurement resets.
const act = async (reset) => { if (!dragging) return target().tap({ timeout: 5000 });
  if (tap) { await target().tap({ timeout: 5000 }); await page.waitForTimeout(300); }
  if (reset) await page.evaluate(() => Object.assign(window.__feel, { t0: null, move: null, first: null, long: [] }));
  await gesture(); };
// Pass 1 measures (no screenshots: capturing stalls rendering and fakes dropped frames).
await instrument();
await act(true);
await page.waitForTimeout(1100);
const m = await page.evaluate((drag) => {
  const f = window.__feel; const t0 = (drag ? f.move : f.t0) ?? 0;
  const after = f.frames.filter((x) => x >= t0 && x <= t0 + 1000);
  const gaps = after.slice(1).map((x, i) => x - after[i]);
  return { feedback: f.first === null ? null : Math.round(f.first - t0), frames: after.length, dropped: gaps.filter((g) => g > 34).length,
    worst: Math.round(Math.max(0, ...gaps)), long: f.long.length, longMs: Math.round(f.long.reduce((a, b) => a + b, 0)) };
}, dragging);
// Pass 2 films the same tap from a fresh load.
await page.goto(url, { waitUntil: 'load', timeout: 15000 });
await page.waitForTimeout(Number(flag('wait', '400')));
const before = await page.screenshot({ type: 'jpeg', quality: 60 });
if (dragging && tap) { await target().tap({ timeout: 5000 }); await page.waitForTimeout(300); }
const before2 = dragging && tap ? await page.screenshot({ type: 'jpeg', quality: 60 }) : before;
const shots = [];
const t = Date.now();
const grab = (async () => { while (Date.now() - t < (dragging ? 900 : 650)) { const img = await page.screenshot({ type: 'jpeg', quality: 60 }); shots.push({ ms: Date.now() - t, img }); } })();
await (dragging ? gesture() : target().tap({ timeout: 5000 }));
await grab;
// Canvas-only responses: fall back to the first captured frame that differs from before the tap.
let visual = null;
for (const s of shots) if (Buffer.compare(s.img, before2) !== 0) { visual = s.ms; break; }
const fb = m.feedback ?? visual;
const verdict = fb === null ? 'block: no visible response' : fb <= 100 ? 'ok' : fb <= 200 ? 'friction: response over 100ms' : 'block: response over 200ms';
// A full-screen canvas draws without touching the DOM: the DOM timing may be a HUD tick, so the strip is the evidence.
const canvas = await page.evaluate(() => [...document.querySelectorAll('canvas')].some((c) => { const r = c.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight / 2; }));
const note = canvas ? ' (canvas: confirm in strip)' : '';
const strip = shots.filter((_, i) => i % Math.max(1, Math.ceil(shots.length / 8)) === 0).slice(0, 8);
const html = `<body style="margin:0;display:flex;gap:8px;padding:8px;background:#111;font:12px system-ui;color:#eee">${strip.map((s) =>
  `<figure style="margin:0"><img style="width:195px;display:block" src="data:image/jpeg;base64,${s.img.toString('base64')}"><figcaption>+${s.ms}ms</figcaption></figure>`).join('')}</body>`;
const sp = await ctx.newPage(); await sp.setViewportSize({ width: 8 + strip.length * 203, height: 470 });
await sp.setContent(html); await sp.screenshot({ path: join(outDir, `feel-${name}.png`) });
await browser.close();
const rep = join(outDir, 'feel.md');
if (!existsSync(rep)) writeFileSync(rep, '# Feel report\n\nPhone-true (390×844, touch). Heuristics, not a certification.\n\n| Gesture | Response | Verdict | Dropped frames (1s) | Long tasks | Strip |\n|---|---|---|---|---|---|\n');
appendFileSync(rep, `| ${name} | ${fb === null ? '—' : `${fb}ms`}${m.feedback === null && visual !== null ? ' (visual)' : ''} | ${verdict}${note} | ${m.dropped} of ${m.frames}, worst ${m.worst}ms | ${m.long} (${m.longMs}ms) | [png](feel-${name}.png) |\n`);
console.log(`feel: ${name} · response ${fb === null ? 'none' : fb + 'ms'} · ${verdict}${note} · dropped ${m.dropped} → ${rep}`);

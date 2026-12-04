#!/usr/bin/env node
// Runs one blind review headless, in its own isolated browser, so several can run in parallel.
// usage: node review.mjs <blind|agent> <out.md> "<who they are · what they want · entry URL>" [--device="iPhone 15"]
//        [--runner=process|agents] [--dry-run]
// The host file (host.mjs) picks the browser and the runner. Runner `agents`: no process is started; it prints the
// Agent call for the director to make in its own session (one the host can count and sandbox) and exits 0.
// Copy installs (no plugin prefix): UXI_AGENT_PREFIX= node review.mjs ...
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { loadHost, browserTools, PLAYWRIGHT_MCP } from './host.mjs';

const argv = process.argv.slice(2);
const flag = (n) => (argv.find((a) => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
const device = flag('device');
const dry = argv.includes('--dry-run');
const [kind, out, prompt] = argv.filter((a) => !a.startsWith('--'));
if (!['blind', 'agent'].includes(kind) || !out || !prompt) {
  console.error('usage: review.mjs <blind|agent> <out.md> "<who, what they want, entry URL>" [--runner=process|agents] [--dry-run]');
  process.exit(2);
}
let host;
try { host = loadHost(); } catch (e) { console.error(`review: ${e.message}`); process.exit(2); }
const runner = flag('runner') || host.review.runner;
if (!['process', 'agents'].includes(runner)) { console.error(`review: runner ${runner} is not process or agents`); process.exit(2); }
const agent = (process.env.UXI_AGENT_PREFIX ?? 'uxi:') + (kind === 'agent' ? 'ux-agent-tester' : 'ux-blind-reviewer');
const target = resolve(out);
// Playwright in its own process takes the device as a flag; otherwise the reviewer is told and resizes.
const ownPlaywright = runner === 'process' && host.browser.kind === 'playwright';
const brief = device && !ownPlaywright ? `${prompt}\nDevice: ${device}` : prompt;

if (runner === 'agents') {
  console.log(JSON.stringify({ runner, subagent_type: agent, description: `${kind} review`, prompt: brief, out: target, run_in_background: false }));
  process.exit(0);
}

const dir = mkdtempSync(join(tmpdir(), 'uxi-review-'));
const cfg = join(dir, 'mcp.json');
// The host's own browser server, or Playwright MCP pinned to an exact version.
const servers = host.browser.kind === 'host'
  ? JSON.parse(readFileSync(resolve(host.browser.mcp_config), 'utf8')).mcpServers
  : { playwright: { command: 'npx', args: ['-y', PLAYWRIGHT_MCP, '--headless', '--isolated', '--output-dir', join(dir, 'pw'), ...(device ? ['--device', device] : [])] } };
writeFileSync(cfg, JSON.stringify({ mcpServers: servers }));
// --mcp-config is variadic: use the = form so the prompt (sent on stdin) isn't swallowed.
const args = ['-p', '--agent', agent, '--strict-mcp-config', `--mcp-config=${cfg}`,
  '--allowedTools', browserTools(host, kind).join(','), '--output-format', 'text'];
if (dry) { console.log(JSON.stringify({ runner, command: 'claude', args, mcpServers: servers, prompt: brief })); process.exit(0); }
mkdirSync(dirname(target), { recursive: true });
const child = spawn('claude', args, { cwd: dir, stdio: ['pipe', 'pipe', 'inherit'] });
let text = '';
child.stdout.on('data', (d) => (text += d));
child.stdin.end(brief);
const watchdog = setTimeout(() => child.kill('SIGTERM'), 30 * 60 * 1000);
child.on('close', (code) => {
  clearTimeout(watchdog);
  writeFileSync(target, text);
  console.log(`review: ${kind} exit ${code} → ${target}`);
  process.exit(code ?? 1);
});

#!/usr/bin/env node
// The host file: which browser, question channel, prototype target and design-system format a run uses.
// Found at $UXI_HOST, else ux/uxi-host.json in the working directory. No file → today's defaults.
// usage: node host.mjs            prints the resolved seams as JSON (exit 2 if the file is invalid)
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, schemaFor } from './check.mjs';

export const PLAYWRIGHT_MCP = '@playwright/mcp@0.0.84';
export const PLAYWRIGHT_TOOLS = ['mcp__playwright__browser_navigate', 'mcp__playwright__browser_click', 'mcp__playwright__browser_type',
  'mcp__playwright__browser_snapshot', 'mcp__playwright__browser_take_screenshot'];

// Host browser servers the reviewer and agent-tester files list tools for (a new host adds its names there first).
export const BROWSER_SERVERS = ['playwright', 'host_browser'];

export const DEFAULTS = {
  v: 1,
  name: 'standalone',
  browser: { kind: 'playwright', server: 'playwright', mcp_config: null, allow_origins: [], capture: 'local', sessions: 'isolated' },
  ask: { kind: 'ask_user_question', tool: null },
  prototypes: { kind: 'proto', dir: null, commands: {} },
  design_system: { kind: 'product', name: null, rules: null, lint: null, review: null, propose: null, submit: null },
  implementation: { kind: 'uxi', note: null },
  review: { runner: 'process', rereview: false },
  code_dir: null,
  blind: [],
  budget_usd: null,
};

export function hostPath(cwd = process.cwd()) {
  return process.env.UXI_HOST ? resolve(process.env.UXI_HOST) : join(cwd, 'ux', 'uxi-host.json');
}

/** The resolved seams, or throws with every problem found. */
export function loadHost(cwd = process.cwd()) {
  const file = hostPath(cwd);
  if (!existsSync(file)) return { ...structuredClone(DEFAULTS), file: null };
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const out = structuredClone(DEFAULTS);
  const errors = validate(schemaFor('host'), raw);
  for (const [k, v] of Object.entries(raw)) {
    if (out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = { ...out[k], ...v };
    else if (k in out) out[k] = v;
  }
  // mcp_config is for review.mjs's own processes; in-session (agents) reviews use the session's server.
  if (out.browser.kind === 'host' && out.review.runner === 'process' && !out.browser.mcp_config) errors.push('browser: a host browser reviewed by processes needs mcp_config');
  if (!BROWSER_SERVERS.includes(out.browser.server)) errors.push(`browser: server ${out.browser.server} is not one the reviewer agents list (${BROWSER_SERVERS.join(', ')})`);
  if (out.ask.kind === 'tool' && !out.ask.tool) errors.push('ask: kind tool needs tool');
  if (out.prototypes.kind === 'canvas' && !out.prototypes.commands?.push) errors.push('prototypes: canvas needs commands.push');
  if (out.design_system.kind === 'strict' && !out.design_system.name && !out.design_system.rules) errors.push('design_system: kind strict needs name or rules');
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  return { ...out, file };
}

/** The browser tools a reviewer may call. Playwright: all (the agent files disallow the rest). A host browser: the
 * five Playwright-named tools, the agent tester without the screenshot. */
export function browserTools(host, kind) {
  if (host.browser.kind === 'playwright') return ['mcp__playwright__*'];
  const names = PLAYWRIGHT_TOOLS.map((t) => t.replace('mcp__playwright__', `mcp__${host.browser.server}__`));
  return kind === 'agent' ? names.filter((t) => !t.endsWith('take_screenshot')) : names;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(loadHost(), null, 1)); } catch (e) { console.error(`host: ${e.message}`); process.exit(2); }
}

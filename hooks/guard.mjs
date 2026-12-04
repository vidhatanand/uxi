#!/usr/bin/env node
// PreToolUse guard: keeps ux blind reviewers blind and ux explorers independent.
// Reads the hook payload on stdin. Allows everything except a few paths for ux-* agents.
// Blind paths (the current UI an owner wants designs blind to): the host file's `blind` list and `Blind:` lines in
// ux/*/BRIEF.md, denied to explorers and builders. Host file: $UXI_HOST, else ux/uxi-host.json (see host.mjs).
// UXI_GUARD_LOG=<file> appends every payload it receives (for verifying hook fields).
import { appendFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
let raw = '';
process.stdin.on('data', (d) => (raw += d));
process.stdin.on('end', () => {
  if (process.env.UXI_GUARD_LOG) { try { appendFileSync(process.env.UXI_GUARD_LOG, raw + '\n'); } catch {} }
  let input = {};
  try { input = JSON.parse(raw || '{}'); } catch { process.exit(0); }

  const agent = String(input.agent_type || '');
  const tool = String(input.tool_name || '');
  const ti = input.tool_input || {};
  const cwd = String(input.cwd || process.cwd());
  const deny = (reason) => {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
    }));
    process.exit(0);
  };

  const blind = /ux-(blind-reviewer|agent-tester)/.test(agent);
  const explorer = /ux-explorer/.test(agent);
  const builder = /ux-builder/.test(agent);
  if (!blind && !explorer && !builder) process.exit(0);

  let host = {};
  try { const f = process.env.UXI_HOST ? resolve(process.env.UXI_HOST) : join(cwd, 'ux', 'uxi-host.json'); if (existsSync(f)) host = JSON.parse(readFileSync(f, 'utf8')); } catch {}

  if (blind) {
    if (/^(Read|Grep|Glob|Bash|Edit|Write|NotebookEdit)$/.test(tool)) {
      deny('Blind review: you only get what a participant sees in the browser.');
    }
    if (/browser_navigate$/.test(tool)) {
      const url = String(ti.url || '');
      if (/^(file|view-source|chrome|about|data|javascript):/i.test(url)) {
        deny('Blind review: open the prototype URL you were given, not local files or browser internals.');
      }
      let path = '', origin = '';
      try { const u = new URL(url); path = u.pathname; origin = u.origin; } catch { path = url; }
      if (/(^|\/)ux\//i.test(path) || /\.(md|map)$/i.test(path) || /(^|\/)canvas\.json$/i.test(path) || /(^|\/)(src|node_modules|@fs|@vite|@id)\//.test(path)) {
        deny('Blind review: design notes and source files are off-limits. Stay on the participant-facing pages.');
      }
      const origins = host.browser?.allow_origins || [];
      if (origins.length && !origins.includes(origin)) deny(`Blind review: only ${origins.join(', ')} may be opened.`);
    }
  }

  if (explorer && /^(Read|Grep|Glob)$/.test(tool)) {
    const target = [ti.file_path, ti.path, ti.pattern, ti.glob].filter(Boolean).join(' ');
    if (/(^|[\/\s])ux\/[^\s]*\/(concepts|reviews|shots|proto)(\/|\s|$)|(^|[\/\s])ux\/[^\s]*(LOG|SHIP)\.md/.test(target)) {
      deny('Independent exploration: other concepts, reviews, and prototypes are off-limits. Use the brief and the code.');
    }
  }

  if (explorer || builder) {
    const paths = [...(Array.isArray(host.blind) ? host.blind : [])];
    try { for (const d of readdirSync(join(cwd, 'ux'))) { const b = join(cwd, 'ux', d, 'BRIEF.md');
      if (existsSync(b)) for (const m of readFileSync(b, 'utf8').matchAll(/^Blind:\s*(.+)$/gm)) paths.push(...m[1].split(/[,·]/)); } } catch {}
    const blinded = paths.map((p) => String(p).trim().replace(/^\.\//, '').replace(/\/+$/, '')).filter((p) => p && p !== 'none');
    if (blinded.length) {
      // Each entry is a project-relative path or glob; it covers the path itself and everything under it.
      const res = blinded.map((p) => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\0').replace(/\*/g, '[^/]*').replace(/\0/g, '.*') + '(/|$)'));
      const inside = (p) => { const s = String(p).split(/[*?{[]/)[0].replace(/\/+$/, ''); if (!s) return false;
        const rel = relative(cwd, isAbsolute(s) ? s : resolve(cwd, s)); return !rel.startsWith('..') && res.some((r) => r.test(rel)); };
      const hit = tool === 'Bash'
        ? blinded.some((p) => { const s = p.split('*')[0]; return s && String(ti.command || '').includes(s); })
        : [ti.file_path, ti.notebook_path, ti.path, tool === 'Glob' && ti.pattern ? join(ti.path || '', ti.pattern) : ''].filter(Boolean).some(inside);
      if (hit) deny(`Blind to the current UI: ${blinded.join(', ')} is off-limits for this run. Design from the brief and the rest of the code.`);
    }
  }
  process.exit(0);
});

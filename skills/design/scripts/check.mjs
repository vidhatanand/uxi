#!/usr/bin/env node
// Validates UXI's machine-readable outputs against schemas/ (a small JSON Schema subset, no dependencies).
// usage: node check.mjs <file.json> [...] [--schema=findings|system|ship|host]
// The schema comes from the file's `schema` field (uxi.findings/1 → findings), or --schema. Cross-checks: finding ids are
// unique; a ship's screen tokens and components exist in the system.json it names. Exit 1 on any error.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMAS = join(dirname(fileURLToPath(import.meta.url)), '..', 'schemas');
export const schemaFor = (name) => JSON.parse(readFileSync(join(SCHEMAS, `${name}.schema.json`), 'utf8'));

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const typeOk = (t, v) => (t === 'number' ? typeof v === 'number' : t === 'integer' ? Number.isInteger(v) : typeOf(v) === t);

/** Errors as "path: message"; empty when valid. */
export function validate(schema, data, root = schema, at = '$') {
  const errs = [];
  if (schema.$ref) return validate(schema.$ref.slice(2).split('/').reduce((o, k) => o[k], root), data, root, at);
  if (schema.type && ![].concat(schema.type).some((t) => typeOk(t, data))) return [`${at}: expected ${[].concat(schema.type).join('|')}, got ${typeOf(data)}`];
  if ('const' in schema && data !== schema.const) errs.push(`${at}: must be ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(data)) errs.push(`${at}: ${JSON.stringify(data)} is not one of ${schema.enum.join(', ')}`);
  if (schema.not && !validate(schema.not, data, root, at).length) errs.push(`${at}: ${JSON.stringify(data)} is not allowed`);
  if (schema.anyOf) { const all = schema.anyOf.map((s) => validate(s, data, root, at)); if (all.every((e) => e.length)) errs.push(...all.sort((a, b) => a.length - b.length)[0]); }
  if (typeof data === 'string') {
    if (schema.minLength !== undefined && data.length < schema.minLength) errs.push(`${at}: shorter than ${schema.minLength}`);
    if (schema.maxLength !== undefined && data.length > schema.maxLength) errs.push(`${at}: longer than ${schema.maxLength}`);
    if (schema.pattern && !new RegExp(schema.pattern, 'u').test(data)) errs.push(`${at}: ${JSON.stringify(data)} does not match ${schema.pattern}`);
  }
  if (typeof data === 'number' && schema.minimum !== undefined && data < schema.minimum) errs.push(`${at}: below ${schema.minimum}`);
  if (Array.isArray(data)) {
    if (schema.minItems !== undefined && data.length < schema.minItems) errs.push(`${at}: fewer than ${schema.minItems} items`);
    if (schema.maxItems !== undefined && data.length > schema.maxItems) errs.push(`${at}: more than ${schema.maxItems} items`);
    if (schema.items) data.forEach((v, i) => errs.push(...validate(schema.items, v, root, `${at}[${i}]`)));
  }
  if (typeOf(data) === 'object') {
    for (const k of schema.required || []) if (!(k in data)) errs.push(`${at}: missing ${k}`);
    for (const [k, v] of Object.entries(data)) {
      const p = `${at}.${k}`;
      if (schema.propertyNames) errs.push(...validate(schema.propertyNames, k, root, `${p} (name)`));
      if (schema.properties?.[k]) errs.push(...validate(schema.properties[k], v, root, p));
      else if (schema.additionalProperties === false) errs.push(`${p}: not allowed`);
      else if (typeof schema.additionalProperties === 'object') errs.push(...validate(schema.additionalProperties, v, root, p));
    }
  }
  return errs;
}

/** Every dotted token name in a DTCG tokens object. */
export function tokenNames(tokens, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(tokens || {})) {
    if (k.startsWith('$') || !v || typeof v !== 'object') continue;
    const name = prefix ? `${prefix}.${k}` : k;
    if ('$value' in v) out.push(name); else out.push(...tokenNames(v, name));
  }
  return out;
}

export function check(file, name) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  name ||= /^uxi\.(\w+)\/1$/.exec(data.schema || '')?.[1];
  if (!name) return [`${file}: no schema field; pass --schema=`];
  const errs = validate(schemaFor(name), data);
  if (name === 'findings') {
    const ids = (data.findings || []).map((f) => f.id);
    for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) errs.push(`$.findings: duplicate id ${id}`);
  }
  const impl = name === 'ship' && data.implementation;
  if (impl && impl.status === 'complete') {
    const why = [...(impl.gaps || []).map((g) => `gap: ${g}`),
      ...[...(impl.tests || []), ...(impl.lint || [])].filter((c) => c.result !== 'pass').map((c) => `${c.command}: ${c.result}`),
      ...(impl.tests || []).length ? [] : ['no product tests ran'],
      ...(impl.compare || []).filter((c) => !['ok', 'accepted'].includes(c.verdict)).map((c) => `screen ${c.screen}@${c.width}: ${c.verdict}`),
      ...(impl.compare || []).length ? [] : ['no screens compared'],
      ...impl.off_token_new > 0 ? [`${impl.off_token_new} off-token values in the new code`] : [],
      ...impl.review?.blind !== 'completed' ? [`blind review ${impl.review?.blind}`] : [],
      ...!['completed', 'n/a'].includes(impl.review?.agent) ? [`agent tester ${impl.review?.agent}`] : []];
    for (const w of why) errs.push(`$.implementation: complete, but ${w}`);
  }
  if (name === 'ship' && data.system) {
    const sys = resolve(dirname(file), data.system);
    if (!existsSync(sys)) errs.push(`$.system: ${data.system} not found`);
    else {
      const s = JSON.parse(readFileSync(sys, 'utf8'));
      const toks = new Set(tokenNames(s.tokens)), comps = new Set((s.components || []).map((c) => c.name));
      (data.screens || []).forEach((sc, i) => {
        for (const t of sc.tokens || []) if (!toks.has(t)) errs.push(`$.screens[${i}].tokens: ${t} is not in ${data.system}`);
        for (const c of sc.components || []) if (!comps.has(c)) errs.push(`$.screens[${i}].components: ${c} has no card in ${data.system}`);
      });
    }
  }
  return errs.map((e) => `${file}: ${e}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const forced = (args.find((a) => a.startsWith('--schema=')) || '').slice(9);
  const files = args.filter((a) => !a.startsWith('--'));
  if (!files.length) { console.error('usage: check.mjs <file.json> [...] [--schema=findings|system|ship|host]'); process.exit(2); }
  let bad = 0;
  for (const f of files) { let errs; try { errs = check(f, forced); } catch (e) { errs = [`${f}: ${e.message}`]; }
    if (errs.length) { bad++; console.log(errs.join('\n')); } else console.log(`ok ${f}`); }
  process.exit(bad ? 1 : 0);
}

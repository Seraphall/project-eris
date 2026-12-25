import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { EFFECTS } from '../src/sfx.js';
import { byId } from '../src/entries.js';
import { HELPERS, TREATS } from '../src/station/rules.js';

const src = new URL('../src/', import.meta.url), files = readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js')).map(f => [f, readFileSync(new URL(f, src), 'utf8')]);

test('everything ERIS can pick and every animal has a sound', () => {
  for (const id of [...TREATS, ...Object.keys(HELPERS), ...Object.values(byId).filter(e => e.kind === 'Animal').map(e => e.id)]) assert.equal(typeof EFFECTS[id], 'function', id);
});
test('every sound that is played by name exists', () => {
  let n = 0; for (const [f, text] of files) for (const [, name] of text.matchAll(/sound\.play\('(\w+)'/g)) { n++; assert.equal(typeof EFFECTS[name], 'function', `${name} in ${f}`); }
  assert.ok(n > 100, `only ${n} found`);
});

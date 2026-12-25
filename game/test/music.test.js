import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCORES } from '../src/music/scores.js';
import { barOf, chord, pitch, range, read, voicing, weight } from '../src/music/notes.js';
import { VOICES } from '../src/music/voices.js';

const versions = Object.entries(SCORES).flatMap(([id, s]) => ['hurt', 'well'].filter(k => s[k]).map(k => ({ id, k, s, v: s[k], name: `${id}, ${k}` })));
const pcs = c => new Set([...c.tones, c.bass]);

test('every bar of every tune is full, and every tune is as long as its chords', () => {
  for (const { s, v, name } of versions) {
    const { chords, lines } = read(v);
    for (const [k, bars] of Object.entries(lines)) { assert.equal(bars.length, chords.length, `${name}, ${k}`); bars.forEach((b, i) => assert.equal(b.reduce((n, e) => n + e.len, 0), s.beats, `${name}, ${k}, bar ${i + 1}`)); }
  }
});
test('every part names an instrument and a tune that exist', () => {
  for (const { v, name } of versions) for (const p of v.parts) { assert.ok(VOICES[p.on], `${name}: ${p.on}`); if (p.play === 'line') assert.ok(v.lines[p.line], `${name}: ${p.line}`); if (p.play === 'pad') assert.ok(VOICES[p.on].held, name); }
});
test('notes stay where a phone can play them and ears can take them', () => {
  for (const { s, v, name } of versions) for (const [on, set] of Object.entries(range(v, s.beats))) for (const m of set) assert.ok(m >= 33 && m <= 93, `${name}: ${on} plays ${m}`);
});
test('long notes of a tune belong to their chord, or lean on it by a whole step (the lamps of the forest are meant to grate)', () => {
  for (const { v, name } of versions) {
    const { chords, lines } = read(v);
    for (const [k, bars] of Object.entries(lines)) if (k !== 'glare') bars.forEach((b, i) => { for (const e of b) { if (e.midi === null || e.len < 2) continue; const c = pcs(chords[i][e.at >= 2 && chords[i][1] ? 1 : 0]), n = e.midi % 12, half = [1, 11].some(d => c.has((n + d) % 12)); assert.ok(c.has(n) || !half, `${name}, ${k}, bar ${i + 1}: ${n} against ${chords[i][0].name}`); } });
  }
});
test('a held chord moves little and never has two neighbouring keys in it', () => {
  for (const { v, name } of versions) for (const p of v.parts.filter(q => q.play === 'pad')) for (const c of read(v).chords.flat()) { const n = voicing(c, p.at); for (let i = 1; i < n.length; i++) assert.ok(n[i] - n[i - 1] > 1, `${name}: ${c.name}`); }
});
test('a hurt world never answers the three notes, and a well one does', () => {
  const opening = v => Object.values(read(v).lines).some(bars => bars.some((b, i) => { const n = b.filter(e => e.midi !== null).map(e => e.midi), next = bars[i + 1]?.find(e => e.midi !== null)?.midi ?? null; return n[1] - n[0] === 5 && n[2] - n[1] === 2 && [...n.slice(3), next].some(m => m - n[0] === 12); }));
  for (const { id, k, v } of versions) if (k === 'hurt') assert.equal(opening(v), false, id); else if (id === 'question') assert.equal(opening(v), false); else assert.equal(opening(v), true, id);
});
test('Stillsound has no tune while its horns still call', () => { assert.deepEqual(SCORES.coast.hurt.parts.filter(p => p.play === 'line'), []); });
test('the ending stops on an open fifth, neither major nor minor', () => { const { chords } = read(SCORES.ending.well); assert.deepEqual(chords.at(-1)[0].tones, [2, 9]); assert.equal(SCORES.ending.once, true); });
test('parts come in as a world heals and change after dark', () => {
  const arp = SCORES.meadow.hurt.parts.find(p => p.play === 'arp'); assert.equal(weight(arp, 0), 0); assert.ok(weight(arp, .5) > .3);
  const glare = SCORES.forest.hurt.parts.find(p => p.on === 'glass'); assert.ok(weight(glare, 0) > weight(glare, .66)); assert.equal(weight(glare, 1), 0);
  for (const id of ['meadow', 'coast', 'ice', 'sky']) for (const night of [0, 1]) assert.ok(SCORES[id].well.parts.some(p => p.play === 'line' && weight(p, 1, night) > .15), `${id} has a tune at ${night ? 'night' : 'day'}`);
});
test('reading notes and chords', () => { assert.equal(pitch('C4'), 60); assert.equal(pitch('A#5'), 82); assert.deepEqual(chord('F#/E').tones, [6, 10, 1]); assert.equal(chord('F#/E').bass, 4); assert.throws(() => chord('Hm')); assert.equal(barOf(SCORES.meadow.well, SCORES.meadow.well.parts[2], 3, 0, 0).length, 6); });

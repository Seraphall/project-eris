// Turns a score into notes to play, one bar at a time. No audio, so the tests can use it. Pitches are MIDI numbers: 60 is middle C.
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const KINDS = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], add9: [0, 4, 7, 14], m9: [0, 3, 7, 10, 14], sus2: [0, 2, 7], sus4: [0, 5, 7] };
const pc = s => (STEP[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12) % 12, mod = n => (n % 12 + 12) % 12;

export function pitch(name) { const m = /^([A-G][#b]?)(\d)$/.exec(name); if (!m) throw new Error(`Not a note: ${name}`); return STEP[m[1][0]] + (m[1][1] === '#' ? 1 : m[1][1] === 'b' ? -1 : 0) + 12 * (+m[2] + 1); }
export function chord(name) {
  const m = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/.exec(name), kind = m && KINDS[m[2]]; if (!kind) throw new Error(`Not a chord: ${name}`);
  const root = pc(m[1]); return { name, root, bass: m[3] ? pc(m[3]) : root, tones: kind.map(k => mod(root + k)) };
}
const bars = text => text.split('|').map(b => b.trim());
export const readChords = text => bars(text).map(b => b.split(/\s+/).map(chord));
export const readLine = text => bars(text).map(b => { let at = 0; return b.split(/\s+/).map(w => { const [n, len] = w.split(':'), e = { at, len: +len, midi: n === 'r' ? null : pitch(n) }; at += +len; return e; }); });

// A held chord: every tone as close to `center` as it goes, so the voices barely move from one chord to the next
export function voicing({ tones }, center) {
  const v = [...new Set(tones)].map(t => { let n = center - 6 + mod(t - center + 6); return n; }).sort((a, b) => a - b);
  for (let i = v.length - 1; i > 0; i--) if (v[i] - v[i - 1] === 1) v[i - 1] += 12;       // two neighbours rub, so the lower one goes up an octave
  return v.sort((a, b) => a - b);
}
// The i-th tone of a chord, counting upward from `low`
export function rung({ tones }, low, i) { const v = [...new Set(tones)].map(t => low + mod(t - low)).sort((a, b) => a - b); return v[i % v.length] + 12 * Math.floor(i / v.length); }

const cache = new Map();
export function read(version) {
  if (!cache.has(version)) cache.set(version, { chords: readChords(version.chords), lines: Object.fromEntries(Object.entries(version.lines).map(([k, t]) => [k, readLine(t)])), steps: new Map(version.parts.map(p => [p, p.steps?.split(' ').map(Number)])) });
  return cache.get(version);
}
// What one part plays in one bar: [{ at, len, midi, vel }], times in beats. For a pad, `midi` is the list of notes that sound from then on.
export function barOf(version, part, beats, pass, bar) {
  const { chords, lines, steps } = read(version), now = chords[bar], share = beats / now.length, at = b => now[Math.min(now.length - 1, Math.floor(b / share + 1e-6))];
  if (part.pass && !part.pass.includes(pass) || part.bars && (bar < part.bars[0] || bar >= part.bars[1])) return part.play === 'pad' ? [{ at: 0, midi: [] }] : [];
  if (part.play === 'pad') return now.map((c, i) => ({ at: i * share, midi: voicing(c, part.at) }));
  if (part.play === 'bass') return now.map((c, i) => ({ at: i * share, len: share * .95, midi: 33 + mod(c.bass - 33), vel: i ? .85 : 1 }));       // from A1 up
  if (part.play === 'line') return lines[part.line][bar].filter(n => n.midi !== null).map(n => ({ ...n, midi: n.midi + (part.up || 0), vel: n.at ? .88 : 1 }));
  const list = steps.get(part), out = []; for (let b = 0, i = 0; b < beats - 1e-6; b += part.every, i++) out.push({ at: b, len: part.every, midi: rung(at(b), part.at, list[i % list.length]), vel: i ? i % 2 ? .72 : .84 : 1 });
  return out;
}
// Every pitch a version can ask of each instrument, so the band can get its samples ready
export function range(version, beats) {
  const need = {}, { chords } = read(version), rounds = Math.min(version.passes, 4);
  for (const part of version.parts) for (let p = 0; p < rounds; p++) for (let b = 0; b < chords.length; b++) for (const e of barOf(version, part, beats, p, b)) for (const m of [e.midi].flat()) (need[part.on] ??= new Set()).add(m);
  return need;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How loud a part is for how well the world is (0 to 1) and how dark it is (0 to 1)
export function weight(part, health = 1, night = 0) {
  const up = part.from ? smooth(part.from - .06, part.from + .06, health) : 1, down = part.till ? 1 - smooth(part.till - .5, part.till, health) : 1, { day = 1, night: dark = 1 } = part;
  return part.gain * up * down * (day + (dark - day) * night);
}

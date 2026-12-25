// The band's instruments, worked out as short samples before the music starts, so that playing a note costs a phone almost nothing.
// Held instruments (pad, choir, glass, flute, reed) are loops without a seam: every overtone is smeared a little and turned into sound
// with one inverse Fourier transform. Struck ones (harp, piano, bell, mallet, deep) are overtones that ring out at their own speeds.
// Everything here is a generator that stops for breath often, so the work can be spread over many frames.
const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12), bump = (f, at, wide) => Math.exp(-(((f - at) / wide) ** 2));

// tone(n, f): strength of overtone n at f Hz. smear: how far it spreads, in cents. attack and release in seconds. near: semitones one sample covers
export const VOICES = {
  warm: { held: true, near: 6, smear: 38, attack: 1.3, release: 1.1, wet: .25, tone: (n, f) => n ** -1.25 / (1 + (f / 1250) ** 3) },
  choir: { held: true, near: 6, smear: 46, attack: 1.5, release: 1.3, wet: .3, tone: (n, f) => n ** -.7 * (.12 + bump(f, 420, 260) + .75 * bump(f, 830, 220) + .16 * bump(f, 2500, 400)) / (1 + (f / 3200) ** 4) },
  glass: { held: true, near: 6, smear: 16, attack: 1.8, release: 1.6, wet: .4, tone: n => ({ 1: 1, 2: .3, 3: .16, 5: .07, 8: .025 })[n] || 0 },
  flute: { held: true, near: 5, smear: 9, attack: .11, release: .16, wet: .4, sway: .0035, tone: (n, f) => ([0, 1, .32, .14, .05, .025, .01][n] || 0) / (1 + (f / 3500) ** 2) },
  reed: { held: true, near: 5, smear: 8, attack: .09, release: .15, wet: .35, sway: .0025, tone: (n, f) => ([0, 1, .06, .5, .06, .26, .04, .13, .03, .06][n] || 0) / (1 + (f / 2200) ** 2) },
  harp: { near: 4, last: 3, wet: .3, rings: f => [...Array(12)].map((_, i) => [i + 1, Math.abs(Math.sin((i + 1) * .62)) / (i + 1) ** 1.25, 1.15 * (260 / f) ** .45 / (1 + i * .42)]) },
  piano: { near: 4, last: 4.5, release: .4, wet: .3, thud: .05, rings: f => [...Array(9)].flatMap((_, i) => { const n = i + 1, a = Math.exp(-i * (.55 + f / 1400)), k = n * Math.sqrt(1 + .0004 * n * n), t = 1.7 * (260 / f) ** .5 / (1 + i * .35); return [[k * .9996, a * .55, t], [k * 1.0005, a * .45, t * .7]]; }) },
  bell: { near: 4, last: 3.6, wet: .45, rings: f => [[1, 1, 1.3 * (600 / f) ** .4], [2.001, .16, .8], [4.02, .2, .35], [6.7, .05, .16]] },
  mallet: { near: 4, last: 1.8, wet: .3, thud: .08, rings: f => [[1, 1, .5 * (260 / f) ** .5], [3.93, .2, .12], [9.4, .05, .04]] },
  deep: { near: 4, last: 4, release: .22, soft: .018, wet: .05, rings: f => [[1, 1, 1.7], [2, .42, 1.2], [3, .2, .8], [4, .09, .55], [5, .04, .4]] },
};
const RATE = 32000, LOOPED = 24000, SIZE = 2 ** 17;
// The sample that plays a pitch: the closest one on a coarse grid
export const cell = (name, midi) => Math.round(midi / VOICES[name].near) * VOICES[name].near;
export const keyOf = (name, midi) => `${name}:${cell(name, midi)}`;

// Inverse Fourier transform in place, in slices
function* turn(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } yield;
  const cos = new Float32Array(n / 2), sin = new Float32Array(n / 2); for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(TAU * i / n); sin[i] = Math.sin(TAU * i / n); } yield;
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, hop = n / len;
    for (let i = 0; i < n; i += len) for (let j = 0, k = 0; j < half; j++, k += hop) { const a = i + j, b = a + half, x = re[b] * cos[k] - im[b] * sin[k], y = re[b] * sin[k] + im[b] * cos[k]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; }
    yield;
  }
}
// One transform gives two sounds at once, in its real and imaginary halves, and those become left and right
function* held(v, f) {
  const re = new Float32Array(SIZE), im = new Float32Array(SIZE), bin = LOOPED / SIZE;
  for (let n = 1; n <= 40 && n * f < LOOPED * .42; n++) {
    const a = v.tone(n, n * f); if (a < .0008) continue; const mid = n * f / bin, wide = Math.max(.7, mid * (2 ** (v.smear / 1200) - 1) * .6), lo = Math.max(1, Math.floor(mid - wide * 3)), hi = Math.ceil(mid + wide * 3);
    for (let k = lo; k <= hi; k++) { const g = a * Math.exp(-(((k - mid) / wide) ** 2)) / Math.sqrt(wide), p = Math.random() * TAU, q = Math.random() * TAU; re[k] += g * Math.cos(p); im[k] += g * Math.sin(p); re[SIZE - k] += g * Math.cos(q); im[SIZE - k] += g * Math.sin(q); }
    if (n % 6 === 0) yield;
  }
  yield; yield* turn(re, im); let sum = 0; for (let i = 0; i < SIZE; i++) sum += re[i] * re[i] + im[i] * im[i]; const g = .16 / Math.sqrt(sum / SIZE / 2); yield; for (let i = 0; i < SIZE; i++) { re[i] *= g; im[i] *= g; }
  return { rate: LOOPED, sides: [re, im] };
}
function* struck(v, f) {
  const n = Math.round(RATE * v.last), out = new Float32Array(n);
  for (const [k, a, fall] of v.rings(f)) {
    if (k * f > RATE * .44 || a < .001) continue; const w = TAU * k * f / RATE, r = Math.exp(-1 / (fall * RATE)), c = 2 * r * Math.cos(w), d = r * r, end = Math.min(n, Math.ceil(fall * RATE * 7)); let y1 = 0, y2 = -a * Math.sin(w) / r;
    for (let i = 0; i < end; i++) { const y = c * y1 - d * y2; out[i] += y; y2 = y1; y1 = y; } yield;
  }
  if (v.thud) { let low = 0; for (let i = 0; i < RATE * .03; i++) { low += (Math.random() * 2 - 1 - low) * .12; out[i] += low * v.thud * 3 * (1 - i / (RATE * .03)) ** 2; } }
  const soft = (v.soft || .002) * RATE, fade = RATE * .25; let top = 0; for (let i = 0; i < soft; i++) out[i] *= i / soft; for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(out[i])); for (let i = 0; i < n; i++) out[i] *= .6 / top;
  return { rate: RATE, sides: [out] };
}
export function* sample(name, midi) { const v = VOICES[name], f = hz(cell(name, midi)); return yield* (v.held ? held : struck)(v, f); }

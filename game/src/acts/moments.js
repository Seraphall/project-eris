// What an animal that never becomes a friend does when ERIS greets it or calls it over: one small moment that suits it, and then it goes back to its own life.
// Written like the scenes (see cue.js), seen from the animal, which faces ERIS. s.e is where ERIS is: { f, s, up }, and up is the height of its chest.
//   gap: metres from ERIS at which it stops. air: it stays in the air. text: what ERIS notes the first time.
//   at, keep, fixed: for those that stay in their own place. s.lead is how far those on a trunk or around a pool can come closer: { arc, high, w, sec }
// Every animal needs one of these or a place in PET of pals.js; test/acts.test.js looks for that. First drafts for Koji to change.
const PI = Math.PI;
// Once or more round ERIS through the air, from where it is and back
function around(s, a, { r, turns = 1, from, to, up = 0, dir = 1 }) {
  const k = s.at(from, to), out = s.at(from, from + .8) * (1 - s.at(to - .8, to)), w = PI + dir * k * turns * 2 * PI, d = s.lerp(s.e.f, r, out); a.f = s.e.f + Math.cos(w) * d; a.s = s.e.s + Math.sin(w) * d; a.up += up * out;
  a.turn = s.near(w + dir * PI / 2) * out + (1 - out) * (k > .5 ? w + PI - dir * turns * 2 * PI - 2 * PI : 0); return out;
}
export const MOMENTS = {
  // Sedgemere
  hopper: { gap: .8, sec: 7.5, text: 'It looked ERIS up and down, puffed out its throat and croaked. Then it jumped on the spot, as if that settled it.', play(t, s, a) {
    a.still = true; a.st.sing = Math.max(s.pulse(1, 1.1), s.pulse(2.6, 1.3)); a.pitch = -.15 * s.on(.2, 4.2); s.say(1, a); s.say(2.6, a, .85); const k = (t - 4.8) / .6; if (k > 0 && k < 1) a.st.hop = k; a.turn = 2 * PI * s.at(4.8, 5.4); s.dust(5.4, 0, 0, 3, .4); } },
  heron: { gap: 1.6, sec: 8.5, text: 'It bowed. ERIS bowed back. It bowed a little lower, to be sure of winning.', play(t, s, a) {
    a.still = true; a.st.leg = 0; a.st.stab = s.pulse(.9, 1.5) * .3 + s.pulse(4, 2) * .5; a.hr = s.on(2.6, 3.8) * .35; s.say(1, a, 1.1); s.say(6.2, a, .95); } },
  cupsnail: { gap: .7, sec: 8, keep: true, text: 'It tipped its shell toward ERIS and let a little water run out. It seems to be an offer.', play(t, s, a) {
    const z = s.on(1, 6.8, .9); a.still = true; a.pitch = z * .5; a.up = z * .06; for (let i = 0; i < 5; i++) { const u = ((t - 2) * .9 + i / 5) % 1; if (t > 2 && t < 6) s.put('drop', i, s.mix(s.O(a, .1, 0, .28), s.G(.42, 0, .02), u, .06), { size: 1.6 }); } s.snd(2.1, 'trickle', { at: a, gain: .4 }); } },
  wellnewt: { sec: 11, at: 'pool', text: 'It walked round the pool to ERIS and held up its face. It has no eyes, and still seemed to be looking.', play(t, s, a) {
    const r = s.radius, { w: far = 0, sec = 1 } = s.lead, k = s.at(.3, .3 + sec), w = s.start + far * k, go = Math.sign(far) || 1; a.f = Math.cos(w) * r; a.s = Math.sin(w) * r; const here = s.at(.3 + sec, .9 + sec); a.turn = w + go * PI / 2 * (1 - here); a.pitch = -.4 * here * (1 - s.at(10, 10.8)); a.hr = .3 * here * s.wave(.3); s.say(1.2 + sec, a, 1.1); } },
  wren: { gap: 1, sec: 8, air: true, text: 'It flew once round ERIS\'s head, sprinkling as it went, and sang right into the microphone.', play(t, s, a) {
    a.st.fly = 1; a.up = .05 * s.wave(.8); around(s, a, { r: .85, from: .6, to: 4.4, up: .35 }); for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i / 4) % 1; if (t < 4.6) s.put('drop', i, s.O(a, -.1 - i * .03, 0, -u * .6), { size: 1.2 * (1 - u) }); } if (t > 4.6) a.f = Math.max(a.f, s.on(4.7, 7.4, .6) * (s.e.f - .62)); s.say(5, a, 1.15); s.say(6.1, a, 1.3); } },
  // Gloamwold
  hushowl: { gap: 1.3, sec: 9, text: 'It landed without a sound, closed one eye, and opened it again. From an owl, that is a long conversation.', play(t, s, a) {
    a.still = true; a.st.air = 0; a.st.wink = s.on(2.2, 5.4, .3); a.hr = .5 * s.on(1, 3.4) - .5 * s.on(4.8, 7.2); a.up = .03 * s.pulse(6.6, .5); s.say(7.2, a, 1, { gain: .7 }); } },
  emberfly: { gap: .9, sec: 9, air: true, text: 'The swarm went round ERIS once and lit up in time with its visor.', play(t, s, a) {
    const out = around(s, a, { r: .8, from: .5, to: 7.6, up: .2 }); a.up += .05 * s.wave(.5); const beat = Math.max(0, s.wave(.8)) ** 3; if (out > .2) s.put('ember', 0, s.O(a, 0, 0, .05), { size: .6 + beat * 1.6 }); } },
  veilswift: { gap: 1.8, sec: 8, air: true, text: 'It took two turns round ERIS, close enough to feel the air move, and never beat its wings.', play(t, s, a) {
    a.st.fly = 1; const out = around(s, a, { r: 1.25, turns: 2, from: .3, to: 7.2, up: .25 }); a.roll = -.45 * out; s.say(1.2, a); s.say(5, a, 1.15); } },
  mistback: { gap: .95, sec: 9, text: 'It turned the wet side of its shell to ERIS and waited. Nobody in this forest goes thirsty beside a mistback.', play(t, s, a) {
    const z = s.on(1, 7.8, .9); a.still = true; a.turn = PI / 2 * z; a.roll = z * .28; for (let i = 0; i < 5; i++) { const u = ((t - 2.2) * .7 + i / 5) % 1; if (t > 2.2 && t < 7.4) s.put('drop', i, s.mix(s.O(a, (i % 3 - 1) * .08, -.14, .27 * a.size), s.O(a, (i % 3 - 1) * .1, -.3, .02), u), { size: 1.4 }); } s.say(2, a, 1.1); } },
  barkling: { sec: 12, at: 'trunk', text: 'It ran down the bark until it was level with ERIS, looked at it upside down, and wagged its light.', play(t, s, a) {
    const { arc = 0, high = 0, sec = 1 } = s.lead, k = s.at(.3, .3 + sec), to = .3 + sec; a.arc = arc * k; a.high = high * k; a.go = t > .3 && t < to; a.dir = Math.atan2(arc, high || -.01) * s.at(.1, .5) * (1 - s.at(to, to + .5)) + PI * s.at(to, to + .5); if (t > to + .8) a.swing = .3 * s.on(to + .8, 11, .5) * s.wave(1.4); s.say(to + .9, a, 1.1); s.say(to + 2.2, a, 1.3); } },
  // Stillsound
  tidestilt: { gap: 1.7, sec: 8.5, text: 'It lifted one long leg and held it out. After a while it became clear that it was waiting for ERIS to do the same.', play(t, s, a) {
    a.still = true; a.st.down = a.st.alert = false; a.st.lift = s.on(1, 6.8, .8); a.hr = .3 * s.on(2.8, 5.6); s.say(1.6, a); s.say(7, a, 1.1); } },
  silverskip: { sec: 8, fixed: true, text: 'Three jumps in a row, all of them on ERIS\'s side of the water.', play(t, s, a) {
    const i = Math.floor(Math.max(0, t - .6) / 2.2), k = s.at(0, 1) * (1 - s.at(7, 8)); a.f = k * Math.min(1, s.e.f * .3); a.turn = PI / 2 * k; a.st.same = 1; a.st.beat = t < .6 || i > 2 ? -1 : (t - .6 - i * 2.2) / 1.5; for (const n of [0, 1, 2]) { s.ring(.7 + n * 2.2, s.G(a.f, 0, .02), .6); s.snd(2 + n * 2.2, 'splash', { at: a, gain: .4 }); } } },
  foamgull: { gap: 1, sec: 8.5, text: 'It put a shell down in front of ERIS, looked at it, looked at ERIS, and took it back.', play(t, s, a) {
    a.st.fly = 0; a.st.down = false; a.still = true; const put = s.at(1.4, 1.9), took = s.at(5.6, 6.1), on = put - took; a.hp = .9 * (s.pulse(1.1, 1.2) + s.pulse(5.2, 1.2)); a.hr = .4 * s.on(2.8, 4.8); s.put('shell', 0, s.mix(s.M(a, .1), s.G(.5, 0, .02), on), { size: 1.2 * s.at(.1, .5) * (1 - s.at(8, 8.4)) }); s.say(2.4, a); s.say(6.6, a, 1.15); } },
  sailback: { gap: 1, sec: 7.5, text: 'It raced once round ERIS\'s feet, put up its sail, and looked to see if that had been noticed.', play(t, s, a) {
    const r = .85, k = s.at(.4, 3.6), w = PI + k * 2 * PI, out = s.on(.4, 3.6, .5), d = s.lerp(s.e.f, r, out); a.f = s.e.f + Math.cos(w) * d; a.s = s.e.s + Math.sin(w) * d; a.turn = t > .4 && t < 3.6 ? s.near(w + PI / 2) * out : 0; a.st.sail = .2 + .8 * s.at(4, 4.6); a.still = t < .4 || t > 3.7; a.hr = .3 * s.on(5, 6.8); s.say(4.4, a, 1.1); } },
  tipplover: { gap: .8, sec: 8, text: 'It fell over in front of ERIS, got up, and fell over again. The second time looked like it was on purpose.', play(t, s, a) {
    a.still = true; a.st.tip = Math.max(s.at(1, 1.3) * (1 - s.at(2.8, 3.4)), s.at(4.4, 4.7) * (1 - s.at(6.2, 6.9))); a.hr = .4 * s.on(3.5, 4.3, .2); for (const x of [1.3, 4.7]) s.dust(x, .35, 0, 3, .5); s.say(1.4, a); s.say(4.8, a, 1.25); } },
  // Hoarfell
  bellyskid: { gap: 1, sec: 8, text: 'It slid the last bit, bumped into ERIS\'s leg, and stood up as if it had meant to.', play(t, s, a) {
    const back = s.at(.3, 1.3) * -.5, slide = s.at(1.6, 2.3), hit = s.at(2.3, 2.8); a.f = back + slide * (.5 + Math.max(0, s.e.f - .62)) - hit * .2; a.st.slide = s.on(1.5, 3, .25); a.still = t > 1.4; a.hp = -.3 * s.on(3.2, 6.6); a.roll = .25 * s.pulse(2.3, .9) * s.wave(1.6); s.say(2.35, a, 1.2); s.say(4.4, a); s.dust(2.3, a.f + .3, 0, 3, .5); } },
  slumberback: { gap: 2.9, sec: 11, text: 'It breathed out, long and warm, until ERIS\'s visor fogged over. Then it blinked, which took a while.', play(t, s, a) {
    a.still = true; a.st.down = false; a.hp = .25 * s.on(1, 9.6, 1.2); a.sy = 1 + .03 * s.wave(.2); for (const [i, at] of [1.8, 5.4].entries()) { const u = (t - at) / 2.8; if (u > 0 && u < 1) for (let n = 0; n < 5; n++) s.put('breath', i * 5 + n, s.mix(s.M(a, .1), s.G(s.e.f, (n - 2) * .15, s.e.up + .2), Math.min(1, u * (.8 + n * .08))), { size: 2.6 * Math.sin(u * PI) }); } s.say(1.7, a, .8, { gain: .7 }); } },
  flurrykin: { gap: .9, sec: 8.5, text: 'It dived into the ground on one side of ERIS and came up on the other, very pleased with itself.', play(t, s, a) {
    const under = s.at(1.5, 1.8) * (1 - s.at(3.6, 4)), k = s.at(1.8, 3.6); a.still = true; const h = (t - .9) / .8; a.st.hop = h > 0 && h < 1 ? h : 0; a.up = -.42 * under; a.f = .2 * s.at(.9, 1.7) + k * (s.e.f * 2 - .2); a.s = Math.sin(k * PI) * .5; a.turn = PI * k; a.hr = .35 * s.on(4.6, 7.4); for (const x of [1.6, 3.7]) s.dust(x, x > 2 ? s.e.f * 2 : .2, 0, 7, 1.1); s.say(4.3, a, 1.3); s.say(5.6, a, 1.5); } },
  thawgoose: { gap: 1.2, sec: 8.5, text: 'It stretched its neck to see who is taller. It was close, and the goose seemed happy with the result.', play(t, s, a) {
    a.st.fly = 0; a.st.down = false; a.still = true; const tall = s.on(1, 4.4, .8); a.hp = -.35 * tall; a.sy = 1 + .1 * tall; a.hr = .3 * s.on(2.4, 3.8); a.hp += .6 * s.pulse(5, .8) + .6 * s.pulse(6, .8); s.say(5.1, a); s.say(6.1, a, 1.15); } },
  glassfin: { sec: 8, fixed: true, text: 'It jumped out of the water to look at ERIS, and once more, because the first look was short.', play(t, s, a) {
    const near = s.at(.2, 1.2) * (1 - s.at(7, 7.9)); a.f = near * s.clamp(s.e.f - 1.6, 0, .5); for (const at of [1.6, 4.4]) { const u = s.pulse(at, 1.1), k = s.clamp((t - at) / 1.1); a.up = Math.max(a.up, u * 1.1); if (u > 0) a.pitch = -Math.cos(k * PI) * .9; s.ring(at, s.G(a.f, 0, .42), .5); s.ring(at + 1.05, s.G(a.f, 0, .42), .7); s.snd(at, 'glassfin', { at: a }); } } },
  // Driftholm
  cloudwhale: { sec: 13, keep: true, fixed: true, text: 'It rolled over a little, until one eye was on ERIS, and hummed. The whole island hummed along.', play(t, s, a) {
    const z = s.on(1, 11.6, 2); a.roll = (s.e.s < 0 ? -1 : 1) * z * .32; a.up = -z * .4; a.hy = 0; s.say(2.4, a, .8); s.say(7.2, a, 1.1); for (const x of [2.6, 3.4, 7.4, 8.2]) s.ring(x, s.G(3, 0, 0), 2.6, 'tone', { turn: 0, sec: 2 }); } },
  dripnewt: { gap: .95, sec: 9, air: true, text: 'It steered its drop against ERIS\'s visor and stuck there for a moment, looking in.', play(t, s, a) {
    const k = s.on(1, 7, 1.2), wob = s.pulse(2.2, .8) * .15; a.f = k * (s.e.f - .78); a.up = k * .12 + .03 * s.wave(.4); a.hy = 0; a.slow = 1 - k * .5; s.put('bubble', 0, s.O(a, 0, 0, .06), { size: .9, sy: 1 + wob + .04 * s.wave(.6) }); s.snd(2.2, 'drip', { at: a }); s.say(4, a, 1.2); } },
  kitefinch: { gap: 1, sec: 7.5, air: true, text: 'It flew a loop, right in front of ERIS, and then another one, because the first was good.', play(t, s, a) {
    a.st.fly = 1; const k = s.at(.8, 2.4) + s.at(3.4, 5), w = (k % 1) * 2 * PI, on = k > 0 && k < 2 && k !== 1; if (on) { a.up = (1 - Math.cos(w)) * .4; a.f = Math.sin(w) * .24; a.pitch = -w; } a.up += .04 * s.wave(1); s.say(.9, a, 1.1); s.say(3.5, a, 1.25); s.say(5.8, a, 1.4); } },
  drizzlebell: { gap: 1, sec: 9, air: true, text: 'It floated over ERIS\'s head, rang three times, and let one single drop fall.', play(t, s, a) {
    const k = s.on(.4, 8.4, 1.4); a.f = k * s.e.f; a.up = k * 1.05 + .03 * s.wave(.3); [2.2, 3.4, 4.6].forEach((at, i) => { s.say(at, a, 1 + i * .15); s.ring(at, s.O(a, 0, 0, .05), .6, 'ring', { sec: 1.3 }); a.sy = Math.max(a.sy, 1 + s.pulse(at, .6) * .18); }); const u = (t - 5.8) / .5; if (u > 0 && u < 1) s.put('drop', 0, s.G(a.f, 0, a.up - .15 - u * u * .7), { size: 3 }); s.snd(6.3, 'drip', { at: a }); } },
  hoopray: { gap: 1.9, sec: 8.5, air: true, text: 'It drew one clean ring around ERIS in the air, and glided back along it.', play(t, s, a) {
    a.st.glide = .8; const first = t < 4.2, out = first ? around(s, a, { r: 1.4, from: .2, to: 4.2, up: .2 }) : around(s, a, { r: 1.4, from: 4.2, to: 8.2, up: .2, dir: -1 }); a.roll = (first ? .35 : -.35) * out; if (out > .3) s.put('hoop', 0, s.G(s.e.f, s.e.s, a.up), { size: 1.45 * out, pitch: PI / 2 }); s.say(1.4, a); s.say(5.4, a, 1.15); } },
  // Fathomstead
  threadfin: { sec: 8.5, fixed: true, text: 'Fifteen fish turned to look at ERIS at the same moment, and then all of them turned away again.', play(t, s, a) {
    const z = s.on(.6, 5.8, .5); a.f = z * s.clamp(s.e.f - 1.8, 0, .6); a.still = true; a.slow = 1 - z * .7; a.st.open = .4 * s.on(1.6, 4.8); a.st.one = 1; a.turn = PI * s.at(5.8, 6.2); a.st.scare = t > 5.8 && t < 6.6 ? 1 : 0; } },
  rooftern: { gap: 1, sec: 8, text: 'It took two steps to the left and two to the right, and waited for ERIS to do the next part.', play(t, s, a) {
    a.st.fly = 0; a.st.down = false; a.still = true; const step = s.on(.8, 2, .3) - s.on(2.2, 3.4, .3) + s.on(3.6, 4.8, .3) - s.on(5, 6.2, .3); a.s = step * .28; a.up = Math.abs(s.wave(1.4)) * .04 * s.on(.8, 6.2); a.roll = -step * .12; a.hr = .4 * s.on(6.4, 7.6, .25); s.say(1, a); s.say(6.5, a, 1.2); } },
  gutterfrog: { gap: .8, sec: 8, text: 'It croaked as deeply as it could, which was not very deep, and seemed to ask for an honest opinion.', play(t, s, a) {
    a.still = true; a.st.sing = Math.max(s.pulse(1, 1), s.pulse(3, 1.8)); a.pitch = -.12 * s.on(.4, 5.2); a.hy = 0; s.say(1, a, 1); s.say(3, a, .6); s.ring(3.1, s.O(a, .12, 0, .15), .5, 'tone', { turn: a.turn }); const h = (t - 5.8) / .55; a.st.hop = h > 0 && h < 1 ? h : 0; a.f = .2 * s.at(5.8, 6.35); } },
  drifteel: { gap: 1.7, sec: 9.5, air: true, text: 'It wound itself around ERIS once without touching, and left the water a little warmer.', play(t, s, a) {
    const out = around(s, a, { r: 1.15, from: .4, to: 8.6, up: .3 }); a.pitch = .1 * out * s.wave(.2); a.st.gape = .5 * s.on(3.4, 5); s.say(1.6, a); s.say(6, a, 1.15); } },
};
for (const id in MOMENTS) MOMENTS[id].moment = true;

// Keeps the phone cool: how often the game is drawn, and lamps that cost nothing where they don't reach. No page needed, so it can be tested.
import { ShaderChunk } from 'three';

// --- Lamps. Three.js works out every lamp for every pixel, also those that are off or too far away to add anything. The picture stays the same without that.
export const LAMPS = [
  ['lights_pars_begin', 'vec3 lVector = pointLight.position - geometryPosition;', `$&
    light.direction = vec3( 0.0, 1.0, 0.0 ); light.color = vec3( 0.0 ); light.visible = false;
    if ( pointLight.color == vec3( 0.0 ) || ( pointLight.distance > 0.0 && dot( lVector, lVector ) >= pointLight.distance * pointLight.distance ) ) return;`],
  ['lights_fragment_begin', /(getPointLightInfo\([\s\S]*?)(RE_Direct\([^;]*;)/, '$1if ( directLight.visible ) { $2 }'],
];
export function thriftyLamps(chunks = ShaderChunk) { for (const [name, from, to] of LAMPS) chunks[name] = chunks[name].replace(from, to); }

// --- Frames. Many phones redraw the screen 90 or 120 times a second, and drawing the game that often is twice the work.
// The choice "Drawing" in the settings: frames a second to aim for, how many while nothing much happens (ERIS stands still or a menu is open), and the
// most pixels drawn for each point of the page.
export const MODES = { cool: { rate: 30, calm: 30, sharp: 1.5 }, balanced: { rate: 60, calm: 30, sharp: 2 }, smooth: { rate: Infinity, calm: Infinity, sharp: 2 } };
export const speed = { mode: 'balanced', shown: 0, screen: 0 };       // shown: frames drawn in the last second that was not calm. screen: how many the screen could show.
export const rateOf = calm => MODES[speed.mode][calm ? 'calm' : 'rate'];
// What was chosen on this device, also with the switch "Extra smooth" that came before. Phones start on balanced, and a PC uses all its screen can do.
export const chosen = (store, phone) => { const m = store.get('eris.drawing'), old = store.get('eris.smooth'); return Object.hasOwn(MODES, m) ? m : old ? old === 'on' ? 'smooth' : 'balanced' : phone ? 'balanced' : 'smooth'; };
// Says which of the screen's own frames to draw. It always leaves out the same number between two, because uneven steps look like stutter:
// aiming for 60 is 60 on a screen that does 60, 120 or 240, 72 on one that does 144, and 45 on one that does 90.
export function makeFrames() {
  const gaps = []; let seen = 0, drawn = 0, tick = 1000 / 60, count = 0, from = 0;
  return {
    every: 1,                                   // draws one in this many
    get wanted() { return this.every * tick / 1000; },       // seconds between two drawn frames when nothing is late
    // ms: the time of this frame. Returns whether to draw it.
    next(ms, rate = 60) {
      const gap = ms - seen; seen = ms; if (ms - from >= 1000) { if (rate === rateOf(false)) speed.shown = Math.round(count * 1000 / (ms - from)); speed.screen = Math.round(1000 / tick); count = 0; from = ms; }
      if (gap > 2 && gap < 100) { gaps.push(gap); if (gaps.length > 40) gaps.shift(); tick = [...gaps].sort((a, b) => a - b)[gaps.length >> 2]; }       // a late frame makes a gap longer, so the shorter ones tell what the screen does
      this.every = Math.max(1, Math.ceil(790 / rate / tick));
      if (this.every > 1 && ms - drawn < (this.every - .5) * tick) return false; drawn = ms; count++; return true;
    },
  };
}
// Shadows are drawn again about 30 times a second, however fast the screen is. That is every second frame at 60, which is hard to see. slow: half as often,
// for when little moves, and always on Cool.
export function makeShadowClock() { let since = 1; return (dt, slow) => { since += dt; if (since < (slow ? .06 : .03)) return false; since = 0; return true; }; }

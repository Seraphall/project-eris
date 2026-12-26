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
// speed.full draws every one of them: the switch "Extra smooth" in the settings. Without it the game aims for 60.
export const speed = { full: false };
// Says which of the screen's own frames to draw. It always leaves out the same number between two, because uneven steps look like stutter:
// aiming for 60 is 60 on a screen that does 60, 120 or 240, 72 on one that does 144, and 45 on one that does 90.
export function makeFrames() {
  const gaps = []; let seen = 0, drawn = 0, tick = 1000 / 60;
  return {
    every: 1,                                   // draws one in this many
    get wanted() { return this.every * tick / 1000; },       // seconds between two drawn frames when nothing is late
    // ms: the time of this frame. Returns whether to draw it.
    next(ms, rate = speed.full ? Infinity : 60) {
      const gap = ms - seen; seen = ms;
      if (gap > 2 && gap < 100) { gaps.push(gap); if (gaps.length > 40) gaps.shift(); tick = [...gaps].sort((a, b) => a - b)[gaps.length >> 2]; }       // a late frame makes a gap longer, so the shorter ones tell what the screen does
      this.every = Math.max(1, Math.ceil(790 / rate / tick));
      if (this.every > 1 && ms - drawn < (this.every - .5) * tick) return false; drawn = ms; return true;
    },
  };
}
// Shadows are drawn again about 30 times a second, however fast the screen is. That is every second frame at 60, which is hard to see.
export function makeShadowClock() { let since = 1; return dt => { since += dt; if (since < .03) return false; since = 0; return true; }; }

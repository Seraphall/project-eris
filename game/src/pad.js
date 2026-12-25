// A controller, read once per frame. While a menu is open it steers the menu (menus.js), and otherwise it plays the game: input.js takes what it moved and looked, and hears the buttons.
import { binds } from './binds.js';
import { device, menuButton } from './device.js';
import { clamp } from './level.js';

const DEAD = .16, YAW = 2.9, PITCH = 1.9, ZOOM = 5;       // how much of the stick's way counts as rest, radians a second at full tilt, and zoom steps a second
const WAIT = .38, AGAIN = .13;                            // a direction held in a menu goes on after WAIT seconds, and then every AGAIN
// A stick rests in a round zone, and is finer near the middle when `soft`
export function tilt(x = 0, y = 0, soft = false) { const d = Math.hypot(x, y); if (d < DEAD) return [0, 0]; const k = clamp((d - DEAD) / (.96 - DEAD)); return [x / d * (soft ? k * k : k), y / d * (soft ? k * k : k)]; }

// read() gives the browser's list of controllers. context() is the menu that is open, or null while playing: see menus.js.
export function makePad({ read = () => navigator.getGamepads?.() || [], context = () => null } = {}) {
  const down = new Set(), was = new Map(), hear = [], game = { move: [0, 0], look: [0, 0], zoom: 0 }, p = { context, capture: null, get connected() { return !!current; } }; let current = null, dir = '', held = 0;
  const value = (b, n) => typeof b === 'number' ? b : b ? Math.max(b.value || 0, b.pressed ? .5 : 0) : 0;
  const still = () => { game.move = [0, 0]; game.look = [0, 0]; game.zoom = 0; };
  // The controller that was touched last is the one in use
  function choose() {
    let best = null; for (const g of read()) if (g?.connected !== false && g?.buttons?.length >= 4) { const busy = g.buttons.some(b => value(b) > .4) || Math.hypot(g.axes[0] || 0, g.axes[1] || 0) > .5 || Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > .5; if (!best || g.index === current?.index && !best.busy || busy && !best.busy) best = { g, index: g.index, busy }; }
    return best;
  }
  // Once per frame. Returns whether a controller is there.
  p.poll = dt => {
    const found = choose(), g = found?.g; if (!g) { if (current) { current = null; down.clear(); was.clear(); dir = ''; still(); device.drop(); p.onGone?.(); } return false; }
    if (current && current.index !== found.index) { down.clear(); was.clear(); } current = found; if (found.busy) device.held(g.id);
    const fresh = []; g.buttons.forEach((b, n) => { const v = value(b), on = v > (was.get(n) ? .25 : .4); if (on && !was.get(n)) fresh.push(n); was.set(n, on); if (on) down.add(n); else down.delete(n); });
    const { feel } = binds, a = tilt(g.axes[0], g.axes[1]), b = tilt(g.axes[2], g.axes[3], true), c = tilt(g.axes[2], g.axes[3]), d = tilt(g.axes[0], g.axes[1], true), move = feel.swap ? c : a, look = feel.swap ? d : b;
    if (fresh.length) p.onAny?.(); if (p.capture) { still(); if (fresh.length) p.capture(fresh[0]); return true; }
    const menu = p.context(); if (menu) { still(); steer(menu, fresh, move, look, n => value(g.buttons[n]), dt); return true; }
    dir = ''; const zoom = n => { const v = n === undefined ? 0 : value(g.buttons[n]); return v > .1 ? v : 0; };
    game.move = [move[0], 0 - move[1]]; game.look[0] += look[0] * YAW * dt; game.look[1] += look[1] * PITCH * dt; game.zoom += (zoom(binds.of('pad', 'further')[0]) - zoom(binds.of('pad', 'closer')[0])) * ZOOM * dt;
    for (const n of fresh) p.press(binds.actionOf('pad', n)); return true;
  };
  p.press = a => { if (a) for (const f of hear) f(a); }; p.onPress = f => { hear.push(f); };
  p.held = a => !p.capture && binds.of('pad', a).some(n => down.has(n));
  p.take = () => { const { move, look, zoom } = game; game.look = [0, 0]; game.zoom = 0; return { move, look, zoom }; };
  function steer(menu, fresh, move, look, value, dt) {
    const [x, y] = move, way = down.has(12) ? 'up' : down.has(13) ? 'down' : down.has(14) ? 'left' : down.has(15) ? 'right' : Math.hypot(x, y) < .5 ? '' : Math.abs(x) > Math.abs(y) ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up';
    if (way !== dir) { dir = way; held = 0; if (way) menu.move?.(way); } else if (way && (held += dt) > WAIT) { held -= AGAIN; menu.move?.(way, true); }
    if (look[0] || look[1]) menu.look?.(look[0] * dt, look[1] * dt); const zoom = (value(7) - value(6)) * dt; if (Math.abs(zoom) > dt * .1) menu.zoom?.(zoom);
    for (const n of fresh) { if (n === menuButton('pick')) return menu.pick?.(); if (n === menuButton('back')) return menu.back?.(); if (n === 4 || n === 5) return menu.turn?.(n === 5 ? 1 : -1); const a = binds.actionOf('pad', n); if (a === 'menu' || a === 'log') return menu.leave?.(); }       // one press does one thing, because it may have closed the menu
  }
  return p;
}

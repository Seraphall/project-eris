// Which key or controller button does what. No rendering, so the tests can use it. The Controls page (controls.js) changes it, and input.js and pad.js ask it.
// Keys are named by where they are on the keyboard (KeyboardEvent.code), so WASD stays in one place on every layout. Mouse buttons join them as Mouse1 (middle), Mouse2 (right), Mouse3 and Mouse4.
// Controller buttons are numbers in the browser's standard order: 0 is the lowest of the four face buttons, whatever is printed on it.

// spare: may be left without a key or button. keys: up to two each. pad: one button, null for none, or left out where the stick does it.
export const ACTIONS = {
  up: { name: 'Forward', keys: ['KeyW', 'ArrowUp'] }, down: { name: 'Back', keys: ['KeyS', 'ArrowDown'] }, left: { name: 'Left', keys: ['KeyA', 'ArrowLeft'] }, right: { name: 'Right', keys: ['KeyD', 'ArrowRight'] },
  walk: { name: 'Walk or run', keys: ['ShiftLeft', 'ShiftRight'] }, jump: { name: 'Jump', keys: ['Space'], pad: 0 }, use: { name: 'Interact', keys: ['KeyE'], pad: 2 }, scan: { name: 'Scan', keys: ['KeyF'], pad: 3 },
  next: { name: 'Next target', keys: ['KeyR'], pad: 5 }, prev: { name: 'Previous target', keys: [], pad: 4 }, auto: { name: 'Auto-target on or off', keys: ['KeyT'], pad: 13 }, point: { name: 'Point the way', keys: ['KeyQ'], pad: 12 },
  closer: { name: 'Zoom in', keys: ['Equal', 'NumpadAdd'], pad: 7 }, further: { name: 'Zoom out', keys: ['Minus', 'NumpadSubtract'], pad: 6 },
  menu: { name: 'ERIS\'s menu', keys: ['KeyC'], pad: 9 }, log: { name: 'Collection log', keys: ['KeyL'], pad: 8 }, close: { name: 'Close a message', keys: [], pad: 1, fixed: 'Escape' },
  mute: { name: 'Sound on or off', keys: ['KeyM'], pad: null }, full: { name: 'Fullscreen', keys: ['KeyG'], pad: null }, eyes: { name: 'Through ERIS\'s eyes', keys: ['KeyV'], pad: 11, spare: true },
  mouse: { name: 'Lock or free the mouse', keys: ['KeyX', 'Mouse2'], spare: true }, target: { name: 'Keep what the circle is on as the target', keys: [], pad: 10, spare: true },
};
export const SLOTS = 2, FEEL = { speed: 1, invert: false, swap: false };       // speed: how fast looking around goes. invert: up and down. swap: the sticks
const KEY = 'eris.controls', TAKEN = /^(Escape|Tab|Control|Alt|Meta|OS|ContextMenu|F\d|Lang|Convert|NonConvert|Unidentified|Audio|Media|Volume|Browser|Power|Sleep|WakeUp|PrintScreen)|^$/;       // these belong to the browser, the system or the menus
const ids = Object.keys(ACTIONS), fresh = { keys: () => Object.fromEntries(ids.map(a => [a, [...ACTIONS[a].keys]])), pad: () => Object.fromEntries(ids.filter(a => 'pad' in ACTIONS[a]).map(a => [a, ACTIONS[a].pad])) };
const optional = { keys: a => ACTIONS[a].spare || !ACTIONS[a].keys.length, pad: a => ACTIONS[a].spare || ACTIONS[a].pad === null };       // may be left without

export function makeBinds() {
  let store = null; const watch = [], b = { keys: fresh.keys(), pad: fresh.pad(), feel: { ...FEEL } };
  const allowed = { keys: k => typeof k === 'string' && k.length < 24 && !TAKEN.test(k), pad: n => Number.isInteger(n) && n >= 0 && n < 32 && n !== 16 };       // 16 is the logo button, which opens the system's own menu
  const list = (kind, a) => kind === 'keys' ? b.keys[a] : b.pad[a] === null ? [] : [b.pad[a]];
  const owner = (kind, v) => Object.keys(b[kind]).find(a => list(kind, a).includes(v));
  const write = (kind, a, slot, v) => { if (kind === 'pad') b.pad[a] = v ?? null; else { const l = b.keys[a]; if (v === undefined) l.splice(slot, 1); else l[Math.min(slot, l.length)] = v; } };
  function changed() { store?.set(KEY, JSON.stringify(b)); for (const f of watch) f(); }
  // What was kept may be from an older version, or damaged: take what makes sense, each key and button once, and leave nothing out that is needed
  function read(o) {
    if (o?.keys?.run && !o.keys.walk) o.keys.walk = o.keys.run;       // from before running was the default: the key to hold for running now switches to walking
    for (const kind of ['keys', 'pad']) {
      const now = fresh[kind](), seen = new Set(); let ok = true;
      for (const a in now) { const v = o?.[kind]?.[a]; if (v === undefined) { if (ACTIONS[a].spare && [now[a]].flat().some(x => seen.has(x))) now[a] = kind === 'keys' ? [] : null;       // newer than what was kept, and its key is taken
          ok &&= [now[a]].flat().filter(x => x !== null).every(x => !seen.has(x) && seen.add(x)); continue; } const l = kind === 'keys' ? v : v === null ? [] : [v]; if (!Array.isArray(l) || l.length > SLOTS || !l.length && !optional[kind](a) || l.some(x => !allowed[kind](x) || seen.has(x) || !seen.add(x))) ok = false; else now[a] = kind === 'keys' ? [...l] : v; }
      b[kind] = ok ? now : fresh[kind]();
    }
    const f = o?.feel || {}; b.feel = { speed: f.speed >= .2 && f.speed <= 3 ? f.speed : 1, invert: f.invert === true, swap: f.swap === true };
  }
  return {
    load(saves) { store = saves; try { read(JSON.parse(saves.get(KEY) || 'null')); } catch { read(null); } for (const f of watch) f(); }, onChange(f) { watch.push(f); },
    get feel() { return b.feel; }, setFeel(o) { Object.assign(b.feel, o); changed(); },
    of: list, actionOf: owner, is: (code, a) => b.keys[a].includes(code), allowed: (kind, v) => allowed[kind](v),
    held(keys, a) { return b.keys[a].some(k => keys.has(k)); },
    // Gives an action a key or button. If something else has it, the two swap. Returns { ok, other: the action that had it, swapped }.
    set(kind, a, slot, v) {
      if (!allowed[kind](v)) return { ok: false }; const other = owner(kind, v), old = list(kind, a)[slot]; if (other === a) { if (old !== v && old !== undefined) { const l = b.keys[a]; l.reverse(); changed(); } return { ok: true }; }
      if (other && old === undefined && list(kind, other).length < 2 && !optional[kind](other)) return { ok: false, other };       // nothing to give back, and the other would be left with none
      if (other) write(kind, other, list(kind, other).indexOf(v), old); write(kind, a, slot, v); changed(); return { ok: true, other, swapped: !!other && old !== undefined };
    },
    reset(kind) { b[kind] = fresh[kind](); changed(); },
  };
}
export const binds = makeBinds();

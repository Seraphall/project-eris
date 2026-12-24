// The autosave and three manual saves, kept in the browser. No rendering, so the tests can use it.
// Play always runs on the autosave. Saving copies it into a slot, and loading copies a slot back over it.
// A save is { made, last, played, skin, meadow: { water, log, deployed, x, z, ... } }; `meadow` stays empty until ERIS has landed.
export const SLOTS = [1, 2, 3], AUTO = 'auto';
export const nameOf = n => n === AUTO ? 'Autosave' : `Save ${n}`;
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

export function makeSaves(disk, now = Date.now) {
  const memory = {};        // private browsing can refuse storage; the game then lasts as long as the page
  const get = k => { try { return disk.getItem(k) ?? memory[k] ?? null; } catch { return memory[k] ?? null; } };
  const set = (k, v) => { memory[k] = v; try { disk.setItem(k, v); return true; } catch { return false; } };
  const drop = k => { delete memory[k]; try { disk.removeItem(k); } catch { /* nothing to remove */ } };
  const json = k => { try { const o = JSON.parse(get(k)); return plain(o) ? o : null; } catch { return null; } };
  const key = n => `eris.slot.${n}`;
  const s = {
    get, set,
    read(n) { const o = json(key(n)); return o && { made: +o.made || 0, last: +o.last || 0, played: +o.played || 0, skin: typeof o.skin === 'string' ? o.skin : 'silver', meadow: plain(o.meadow) ? o.meadow : {} }; },
    write(n, o) { return set(key(n), JSON.stringify({ ...o, last: now() })); },
    create(n) { s.write(n, { made: now(), played: 0, skin: 'silver', meadow: {} }); return n; },
    remove(n) { drop(key(n)); },
    copy(from, to) { const o = s.read(from); return !!o && s.write(to, o); },
    // True when the autosave holds a game that no manual save has, give or take half a minute
    unsaved() { const a = s.read(AUTO); return landed(a) && !SLOTS.some(n => { const o = s.read(n); return landed(o) && o.made === a.made && Math.abs(a.played - o.played) < 30; }); },
    all: () => [AUTO, ...SLOTS].map(n => ({ n, save: s.read(n) })),
    empty: () => SLOTS.find(n => !s.read(n)),
    latest: () => s.all().filter(o => o.save).sort((a, b) => b.save.last - a.save.last)[0]?.n,
    // Where to go after the page reloads, read once
    next(v) { if (v) return set('eris.next', JSON.stringify(v)); const o = json('eris.next'); drop('eris.next'); return o; },
  };
  // Progress from before there were slots moves into the first one
  const old = json('eris.meadow');
  if (old) { if (!Object.keys(old).length || s.empty() && s.write(s.empty(), { made: now(), played: 0, skin: get('eris.skin') || 'silver', meadow: old })) drop('eris.meadow'); }
  return s;
}
export const landed = save => Number.isFinite(save?.meadow?.x) && Number.isFinite(save?.meadow?.z);
// How far the meadow has recovered, 0 to 1. The planet is drawn with this much green.
export function health(save) { const w = save?.meadow?.water; if (!w) return 0; if (w.healed) return 1; const p = Object.values(plain(w.ponds) ? w.ponds : {}); return p.length ? p.reduce((a, b) => a + (+b || 0), 0) / p.length * .75 : 0; }

// The autosave and three manual saves, kept in the browser. No rendering, so the tests can use it.
// Play always runs on the autosave. Saving copies it into a slot, and loading copies a slot back over it.
// A save is { made, last, played, skin, at, aboard, ship: { log, x, z, ... }, meadow: { water, log, deployed, x, z, ... }, forest: { light, log, ... }, coast: { calls, log, ... }, ice: { heat, log, ... }, city: { tide, well, log, ... } }. A planet's part stays
// empty until ERIS has landed there, and `at` is the planet visited last. `aboard` says that ERIS is on the ship and not down there.
// `kit` is what ERIS carries to every planet: { bag, upgrades }. `news` is what the player has not read yet, see news.js; a save from before it has none.
// `notes` is the guide and the messages that can be read again, see notes.js.
import { heldIn } from './sky/ballast.js';
import { cleanBag } from './station/rules.js';
export const SLOTS = [1, 2, 3], AUTO = 'auto';
const PLANETS = ['meadow', 'forest', 'coast', 'ice', 'sky', 'city'];
export const nameOf = n => n === AUTO ? 'Autosave' : `Save ${n}`;
// Saves from before the field station had a bag on each planet; those are added up
const oldKit = o => ({ bag: PLANETS.reduce((all, p) => { const b = cleanBag(o[p]?.bag); for (const k in b) all[k] = Math.min(99, (all[k] || 0) + b[k]); return all; }, {}) });
const MARK = 'ERIS1.';
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

// The saves inside a copy made by pack, or null if the text is not one or part of it is missing. Chat apps may add spaces and line breaks.
export function readCopy(text) {
  const t = String(text).replace(/\s+/g, ''); if (!t.startsWith(MARK)) return null; let o; try { o = JSON.parse(atob(t.slice(MARK.length))); } catch { return null; }
  const found = plain(o) ? [AUTO, ...SLOTS].filter(n => plain(o[n])) : []; return found.length ? Object.fromEntries(found.map(n => [n, o[n]])) : null;
}

export function makeSaves(disk, now = Date.now) {
  const memory = {};        // private browsing can refuse storage; the game then lasts as long as the page
  const get = k => { try { return disk.getItem(k) ?? memory[k] ?? null; } catch { return memory[k] ?? null; } };
  const set = (k, v) => { memory[k] = v; try { disk.setItem(k, v); return true; } catch { return false; } };
  const drop = k => { delete memory[k]; try { disk.removeItem(k); } catch { /* nothing to remove */ } };
  const json = k => { try { const o = JSON.parse(get(k)); return plain(o) ? o : null; } catch { return null; } };
  const key = n => `eris.slot.${n}`;
  const s = {
    get, set,
    read(n) { const o = json(key(n)); return o && { made: +o.made || 0, last: +o.last || 0, played: +o.played || 0, skin: typeof o.skin === 'string' ? o.skin : 'silver', at: PLANETS.includes(o.at) ? o.at : 'meadow', aboard: !!o.aboard, ship: plain(o.ship) ? o.ship : {}, kit: plain(o.kit) ? o.kit : oldKit(o), ...(plain(o.news) && { news: o.news }), ...(plain(o.notes) && { notes: o.notes }), ...Object.fromEntries(PLANETS.map(p => [p, plain(o[p]) ? o[p] : {}])) }; },
    write(n, o) { return set(key(n), JSON.stringify({ ...o, last: now() })); },
    create(n) { s.write(n, { made: now(), played: 0, skin: 'silver', aboard: true, news: {}, notes: {}, meadow: {} }); return n; },
    remove(n) { drop(key(n)); },
    copy(from, to) { const o = s.read(from); return !!o && s.write(to, o); },
    // True when the autosave holds a game that no manual save has, give or take half a minute
    unsaved() { const a = s.read(AUTO); return landed(a) && !SLOTS.some(n => { const o = s.read(n); return landed(o) && o.made === a.made && Math.abs(a.played - o.played) < 30; }); },
    all: () => [AUTO, ...SLOTS].map(n => ({ n, save: s.read(n) })),
    empty: () => SLOTS.find(n => !s.read(n)),
    // The save written last. A new game that never left orbit only counts when there is nothing else.
    latest: () => s.all().filter(o => o.save).sort((a, b) => landed(b.save) - landed(a.save) || b.save.last - a.save.last)[0]?.n,
    // Every save as one line of text, to keep somewhere else or carry to another device
    pack: () => MARK + btoa(JSON.stringify(Object.fromEntries(s.all().filter(o => o.save).map(o => [o.n, o.save]))).replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))),
    // Puts such a copy back in place of every save here. All of them change, or none do.
    unpack(text) {
      const copy = readCopy(text); if (!copy) return false; const all = [AUTO, ...SLOTS], before = all.map(n => get(key(n))), put = (n, v) => v == null ? (drop(key(n)), true) : set(key(n), v);
      if (all.map(n => put(n, copy[n] ? JSON.stringify(copy[n]) : null)).every(Boolean)) return true; all.forEach((n, i) => put(n, before[i])); return false;
    },
    // Where to go after the page reloads, read once
    next(v) { if (v) return set('eris.next', JSON.stringify(v)); const o = json('eris.next'); drop('eris.next'); return o; },
  };
  // Progress from before there were slots moves into the first one
  const old = json('eris.meadow');
  if (old) { if (!Object.keys(old).length || s.empty() && s.write(s.empty(), { made: now(), played: 0, skin: get('eris.skin') || 'silver', meadow: old })) drop('eris.meadow'); }
  return s;
}
// Has ERIS landed on a planet? Without an id: on any planet at all
export const landed = (save, id) => id ? Number.isFinite(save?.[id]?.x) && Number.isFinite(save?.[id]?.z) : PLANETS.some(p => landed(save, p));
// An ecodome begins with the base. Its log is what has been scanned there, or null while there is no dome yet.
export const domeLog = (save, id) => save?.[id]?.deployed ? Array.isArray(save[id].log) ? save[id].log : [] : null;
// How far a planet has recovered, 0 to 1, for the way it looks from orbit
export function health(save, id = 'meadow') {
  if (id === 'forest') { const l = save?.forest?.light; if (!l) return 0; if (l.healed) return 1; const g = Object.values(plain(l.lit) ? l.lit : {}); return g.length ? g.filter(k => +k <= .02).length / g.length * .75 : 0; }
  if (id === 'coast') { const c = save?.coast?.calls; if (!c) return 0; return c.healed ? 1 : Object.values(plain(c.quiet) ? c.quiet : {}).filter(q => q === true).length / 4; }
  if (id === 'sky') { const b = save?.sky?.ballast; if (!b) return 0; return b.healed ? 1 : heldIn(b) / 4; }
  if (id === 'city') { const t = save?.city?.tide; if (!t) return 0; return t.healed ? 1 : Object.values(plain(t.open) ? t.open : {}).filter(o => o === true).length / 4; }
  if (id === 'ice') { const h = save?.ice?.heat; if (!h) return 0; return h.sun === 'set' ? 1 : Object.values(plain(h.lit) ? h.lit : {}).filter(l => l === true).length / 4; }
  if (id !== 'meadow') return 0;
  const w = save?.meadow?.water; if (!w) return 0; if (w.healed) return 1; const p = Object.values(plain(w.ponds) ? w.ponds : {}); return p.length ? p.reduce((a, b) => a + (+b || 0), 0) / p.length * .75 : 0; }

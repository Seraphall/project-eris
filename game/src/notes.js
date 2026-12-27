// What the player can read again: the pages of the guide that were learned, and the messages that showed up. No rendering, so the tests can use it.
// Kept in the save as `notes`: { pages: [ids learned], fresh: [ids not opened yet], once: [ids of tips that were shown], said: { place: [{ t: title, x: text, k: kind }] } }. The newest message comes last.
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o), ids = a => Array.isArray(a) ? a.filter(id => typeof id === 'string') : [], word = v => typeof v === 'string' ? v : '';
export const MOST = 120;       // messages kept for each place

// tipped(id): was this tip shown on this device before the save had notes? Only asked for a save that has none.
export function makeNotes(save, tipped = () => false) {
  const old = !plain(save?.notes), kept = old ? {} : save.notes, pages = new Set(ids(kept.pages)), fresh = new Set(ids(kept.fresh).filter(id => pages.has(id))), once = new Set(ids(kept.once));
  const said = Object.fromEntries(Object.entries(plain(kept.said) ? kept.said : {}).filter(([, a]) => Array.isArray(a)).map(([p, a]) => [p, a.filter(plain).map(m => ({ t: word(m.t), x: word(m.x), ...(word(m.k) && { k: m.k }) })).filter(m => m.t || m.x).slice(-MOST)]));
  return {
    old,       // the save is from before there were notes
    has: id => pages.has(id), get pages() { return [...pages]; }, isNew: id => fresh.has(id), get fresh() { return fresh.size; },
    // True when the page was not there yet. quiet: it doesn't count as new
    learn(id, quiet) { if (pages.has(id)) return false; pages.add(id); if (!quiet) fresh.add(id); return true; },
    open: id => fresh.delete(id), clear() { fresh.clear(); },
    // True the first time a tip is asked for
    tip(id) { if (once.has(id)) return false; once.add(id); return !(old && tipped(id)); },
    seen: id => once.has(id) || old && tipped(id),
    // Keeps a message. The same words again only move it to the top, under the newest title.
    keep(place, title, text, kind) {
      const m = { t: title, x: text || '', ...(kind && { k: kind }) }, list = said[place] ||= [], i = list.findIndex(o => m.x ? o.x === m.x : !o.x && o.t === m.t); if (i >= 0) list.splice(i, 1); list.push(m); if (list.length > MOST) list.shift();
    },
    said: place => [...(said[place] || [])].reverse(), forget(place) { delete said[place]; },
    save: () => ({ pages: [...pages], fresh: [...fresh], once: [...once], said: Object.fromEntries(Object.entries(said).map(([p, a]) => [p, a.map(m => ({ ...m }))])) }),
  };
}

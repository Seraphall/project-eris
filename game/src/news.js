// What the player has not read yet: log entries nobody has opened since the scan, and the archive's records. No rendering, so the tests can use it.
// Kept in the save as `news`: { entries: { planet: [ids not opened yet] }, read: [ids of records that were read] }.
import { found } from './ship/records.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o), ids = a => Array.isArray(a) ? a.filter(id => typeof id === 'string') : [];
export function makeNews(save) {
  // A save from before the tags counts everything it already has as read
  const kept = plain(save?.news) ? save.news : null, read = new Set(kept ? ids(kept.read) : found(save).map(r => r.id));
  const entries = Object.fromEntries(Object.entries(plain(kept?.entries) ? kept.entries : {}).map(([p, a]) => [p, new Set(ids(a))]));
  return {
    add(place, id) { (entries[place] ||= new Set()).add(id); },
    has: (place, id) => !!entries[place]?.has(id),
    open: (place, id) => !!entries[place]?.delete(id),        // true when it was new
    forget(place) { delete entries[place]; },
    // Everything there is counts as read
    clear(now) { for (const p in entries) delete entries[p]; for (const r of found(now)) read.add(r.id); },
    records: now => found(now).filter(r => !read.has(r.id)),        // the ones not read yet
    read(id) { const fresh = !read.has(id); read.add(id); return fresh; },
    save: () => ({ entries: Object.fromEntries(Object.entries(entries).filter(([, s]) => s.size).map(([p, s]) => [p, [...s]])), read: [...read] }),
  };
}

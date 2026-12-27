// The line under the goal that follows the tool a world has the parts for: which part can be had right now, and where. No rendering.
import { CROPS, HELPERS, ITEMS, UPGRADES } from './rules.js';

const OWN = { meadow: 'grips', coast: 'emitter', ice: 'heat', sky: 'glider', city: 'dive' };
// The tool to follow here, or '' . The light scanner has its parts on two worlds, and its lens takes the grips to reach.
export function toolFor(here, kit) { const own = OWN[here]; if (own && !kit.has(own)) return own; return ['meadow', 'forest'].includes(here) && !kit.has('light') && kit.has('grips') ? 'light' : ''; }

// where: { grow(crop): places, or null while it can't be grown here. friend(id): places, picked(item): places of plants that give it, loose(item): places of parts that can be taken, pod() }
// Returns { tool, text, places() } or null. Nothing shows until ERIS holds one of the parts, so that a tool isn't given away.
export function nextPart(here, kit, station, where) {
  const tool = toolFor(here, kit); if (!tool) return null; const { needs, name } = UPGRADES[tool], short = Object.keys(needs).filter(k => kit.bag[k] < needs[k]), line = (k, places) => ({ tool, text: `${name}: ${ITEMS[k].name.toLowerCase()}, ${kit.bag[k]} of ${needs[k]}`, places: () => places });
  if (short.length === Object.keys(needs).length && !short.some(k => kit.bag[k] > 0 && k !== 'spores')) return null;
  if (!short.length) return { tool, text: `${name}: everything is here. Make it at the workbench on the ship.`, places: where.pod };
  const found = [];       // [how good it is to do now, the part, where]
  for (const k of short) {
    const loose = where.loose(k); if (loose.length) { found.push([0, k, loose]); continue; }
    const crop = Object.keys(CROPS).find(c => CROPS[c].gives === k && station.crops.includes(c)), picked = where.picked(k); if (picked.length) { found.push([1, k, picked]); continue; }
    if (crop) { const beds = station.beds.map((b, i) => b?.crop === crop ? station.grown(i) : -1), best = Math.max(...beds), places = where.grow(crop, best); if (places.length) { found.push([best >= 1 ? .5 : best >= 0 ? 3 : 1, k, places]); continue; } }
    const pal = Object.keys(HELPERS).find(h => HELPERS[h].gives === k && where.friend(h)?.length); if (pal) { const away = station.away(pal); found.push([away === null ? 2 : away >= 1 ? .5 : 3, k, where.friend(pal)]); }
  }
  const best = found.sort((a, b) => a[0] - b[0])[0]; return best ? line(best[1], best[2]) : null;
}

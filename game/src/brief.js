// What the pod's screen says about a planet while the pod is on its way. No rendering, so the tests can use it.
import { PLANETS } from './entries.js';
import { health, landed } from './save.js';
import { WORLDS } from './nature/worlds.js';

// way: 'down' or 'up'. first: ERIS has never been there.
export function brief(save, id, way) {
  const p = PLANETS.find(q => q.id === id), s = save?.[id] || {}, first = !landed(save, id), log = Array.isArray(s.log) ? s.log : [], [what, n, all] = p.repaired(s), sky = WORLDS[id]?.weather[s.nature?.weather?.kind];
  return {
    title: p.name, over: way === 'up' ? 'Leaving' : first ? 'First landing on' : 'Landing on', first, health: health(save, id),
    facts: [[what, `${n} of ${all}`], ['Scanned', `${p.entries.filter(e => log.includes(e.id)).length} of ${p.entries.length}`], ['Weather', first ? 'Unknown' : sky ? sky.name : 'Clear']],
  };
}

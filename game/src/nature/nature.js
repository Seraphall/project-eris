// Weather, wildlife and replanting on a planet, on top of what its own files do. Data in worlds.js, one file for each part next to this one.
// None of it is needed to heal a planet, and it only adds to a save, so older saves carry on.
import { land } from '../land.js';
import { clamp, smooth } from '../level.js';
import { sound } from '../sound.js';
import { HYBRIDS, RARES } from '../station/climate.js';
import { GROWN_PLACES } from '../station/entries.js';
import { CROPS } from '../station/rules.js';
import { plantOf } from '../station/tend.js';
import { nest } from '../danger/beasts.js';
import { HAZARDS } from '../danger/hazards.js';
import { buildHazards, stingbell } from '../danger/hazards-view.js';
import { air } from './air.js';
import { BEASTS, beastOf } from './beasts.js';
import { buildPlots } from './plotview.js';
import { GROW, NEED, makePlots, seedling } from './plots.js';
import { buildWeather } from './weatherview.js';
import { makeWeather } from './weather.js';
import { makeWild } from './wild.js';
import { WORLDS } from './worlds.js';

// A planet with its new animals, and what only grows in its greenhouse: how far the scanner reaches them, their tap areas, their places in the ecodome and their models
export const enliven = p => { const w = WORLDS[p.id]; if (!w) return p; return { ...p, reach: { ...p.reach, ...w.reach }, size: { ...p.size, ...w.size }, dome: { ...p.dome, places: { ...p.dome.places, ...Object.fromEntries(Object.entries(w.dome).map(([id, [a, r, k, move]]) => [id, [a, r, k, ...(move ? [move] : [])]])), ...GROWN_PLACES[p.id] } }, modelOf: id => BEASTS[id] ? beastOf(id) : id === 'stingbell' ? { g: stingbell() } : HYBRIDS[id] || RARES[id] ? { g: plantOf(id) } : p.modelOf(id) }; };
// The danger of each world: what it says the first time, how near that is, and its sounds
const DANGER = {
  forest: { id: 'stings', name: 'Stingbells', text: 'They felt ERIS running. The ones it walks past stay shut.', near: 4, sign: 'stingsign', goes: 'stinglash', far: 16 },
  coast: { id: 'waves', name: 'The sea draws back', text: 'A big wave is coming. A tall rock would break it, for anything that stands behind it.', near: 16, sign: 'waveback', goes: 'waveroll', far: 46 },
  ice: { id: 'vents', name: 'A steam vent', text: 'It is warm beside it, even in a draft. When it hisses, it is about to blow.', near: 6, sign: 'venthiss', goes: 'ventblow', far: 20 },
  sky: { id: 'bolts', name: 'The ground is glowing', text: 'Lightning is about to strike there. Move away, or stand right beside the old rod.', near: 5, sign: 'boltsign', goes: 'boltfall', far: 40 },
  city: { id: 'cables', name: 'A torn cable', text: 'It sparks, stops, and sparks again. The water around it is only safe while it is dark.', near: 6, sign: 'cablesign', goes: 'cablelive', far: 18 },
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, WET = { rain: 1, shower: 1, squall: 1 };

// at: what the planet's build() returned. at.nature: { alive(x, z), share(layer, x, z) }: how far a spot has recovered, 0 to 1, and how much of a layer falls there.
// at.nature.falls(kind, k), if there is one, hears what the weather is doing, and how strongly.
// shut(x, z): a place where no visiting animal belongs. grows(id): a plant's shapes and materials, for a planet whose plants need more than their model. at.hold(): true while a scene plays, which clears the weather.
export function buildNature(planet, at, { scene, saved, kit, played, few }) {
  const cfg = WORLDS[planet.id], old = saved && typeof saved === 'object' ? saved : {}, { heightAt: height, solids } = land, surface = (x, z) => at.waterAt(x, z), met = new Set((Array.isArray(old.met) ? old.met : []).filter(k => Object.hasOwn(cfg.weather, k)));
  const weather = makeWeather(cfg.weather, old.weather), plots = makePlots(cfg.plots, played, old.plots), sky = buildWeather(scene, cfg.weather, few || cfg.light), beds = buildPlots(scene, cfg, { height, grows: at.nature.grows || (id => planet.modelOf(id).g.children.filter(m => m.isMesh).map(m => [m.geometry, m.material])), planet: planet.id });
  const wild = makeWild(scene, { beasts: cfg.beasts, height, surface, solids, edge: planet.id === 'sky' ? 70 : planet.id === 'city' ? 47 : 43, plots: cfg.plots, grown: i => plots.k[i] >= 1, taken: (x, z) => at.shut?.(x, z) || Math.hypot(x - land.dome.x, z - land.dome.z) < land.dome.r + .4 || Math.hypot(x - land.base.x, z - land.base.z) < 2.4 });
  const hazard = HAZARDS[planet.id]?.(), sight = hazard && buildHazards(planet.id, scene, hazard, { height, sea: surface });
  for (const [x, z] of cfg.beasts.galewarden?.homes || []) { const g = nest(); g.position.set(x, height(x, z), z); g.name = 'nest'; scene.add(g); }
  for (const t of beds.found) t.on = false; let close = false, still = 1, bow = 0, bolt = 9, flash = 0, bells = 1, tell = null; const hears = Object.keys(cfg.beasts).filter(id => cfg.beasts[id].kind), loops = [...new Set(Object.values(cfg.weather).flatMap(w => Object.keys(w.loops || {})))];
  const dry = i => surface(cfg.plots[i][0], cfg.plots[i][1]) < height(cfg.plots[i][0], cfg.plots[i][1]), alive = i => at.nature.alive(cfg.plots[i][0], cfg.plots[i][1]) > .5, name = id => CROPS[id].name.toLowerCase(), now = () => { const s = at.world.daylight?.state; return { health: at.health(), night: s ? s.night : 1, gold: s ? s.gold : 0 }; };
  Object.assign(at.nature, { weather, animals: wild.all }); beds.update(plots.k);
  return {
    get hush() { return weather.kind === 'squall' ? weather.k * .35 : 0; },       // the music steps back from a squall
    get wind() { return (cfg.weather[weather.kind]?.loops?.bluster || 0) * 1.5 * weather.k; },
    weather, plots, wild, beds, air, hazard, targets: [...wild.found, ...beds.found, ...(sight?.targets || [])], animals: wild.all, save: () => ({ weather: weather.save(), plots: plots.save(), met: [...met] }),
    // The line under the goal once a planet is well: about the patches only while that is something ERIS could be doing
    goal(ui, body) { if (at.health() < .999 || plots.whole) return ''; close = cfg.plots.some(([x, z], i) => plots.k[i] < 1 && Math.hypot(x - body.x, z - body.z) < (close ? 16 : 9)); return close || ui.log.size >= planet.entries.length - 4 || cfg.plots.some((_, i) => plots.ready(i, kit)) ? [`Replant the cut ground: ${plots.grown} of ${cfg.plots.length} grown over.`, () => { const bare = cfg.plots.map(([x, z], i) => ({ x, z, i })).filter(p => plots.k[p.i] < 0), now = bare.filter(p => plots.ready(p.i, kit)); return now.length ? now : bare; }] : ''; },
    uses: ({ me, ui, feel, store }) => cfg.plots.map(([x, z, crop], i) => ({
      get text() { return plots.ready(i, kit) && alive(i) ? `Plant ${name(crop)} seedlings` : 'Look at the ground'; }, only: 'plot' + i, at: { x, y: height(x, z) + .25, z }, r: cfg.wide + .6, on: () => !!me.deployed && plots.k[i] < 0,
      run() {
        if (plots.ready(i, kit) && alive(i)) { plots.plant(i, kit); sound.play('dig'); sound.play('sprout', { wait: .35 }); feel('happy', 3, .5); ui.tell('Planted', `Three ${name(crop)} seedlings. They will take about ${Math.round(GROW / 60 * 2) / 2} minutes to cover the patch, less if it ${planet.id === 'ice' ? 'snows in the sun' : 'rains'}.`, { keep: false, sec: 7 }); store(); return; }
        const have = kit.bag[seedling(crop)]; ui.tell('Cut ground', `${cfg.cut} ${!alive(i) ? cfg.sick : `${CROPS[crop].name} would hold this soil together. It takes ${NEED} seedlings${have ? `, and ERIS has ${have}` : ''}: grow some in the greenhouse, and lift them instead of harvesting.`}`, { learn: 'replant', sec: 11 }); feel(alive(i) ? 'neutral' : 'speechless', 2.2, .3);
      },
    })),
    // game: what play.js gives a planet to work with
    update(dt, { ui, me, body, clock, view, film, feel, store, harm, taught }) {
      const onThreat = a => { if (taught('fierce')) return; feel('surprised', 2.2, .1); ui.tell('It stands its ground', 'This one doesn\'t run. Step back, and it will calm down. A treat may change its mind about ERIS.', { sec: 8, learn: 'fierce' }); store(); };
      const push = (costs, x, z, shove, up) => { harm(costs, { hard: true }); me.act = null; Object.assign(body, { vx: x * shove, vz: z * shove, vy: up, grounded: false }); }, onHit = (a, kind, x, z) => push(kind.costs, x, z, kind.shove, 3.2), safe = film || !!at.hold?.() || !me.deployed || !!me.down || !!body.carry || !!body.grip;
      if (hazard) {
        const say = DANGER[planet.id]; for (const e of film ? [] : hazard.step(dt, { x: body.x, y: body.y, z: body.z, vx: body.vx, vz: body.vz, safe, height, sea: surface })) {
          if (e.hit) { push(e.hit.costs, e.hit.x, e.hit.z, e.hit.shove, e.hit.up); continue; } const near = Math.hypot(e.at.x - body.x, e.at.z - body.z); if (e.go !== undefined) sound.play(say.goes, { at: e.at, reach: say.far }); if (e.sign === undefined) continue; sound.play(say.sign, { at: e.at, reach: say.far });
          if (near < say.near && !ui.telling && !taught(say.id)) { feel('surprised', 2, .1); ui.tell(say.name, say.text, { sec: 8, learn: say.id }); store(); }
        } sight.update(dt, clock, body);
      }
      const n = now(), eager = kind => hears.some(id => cfg.beasts[id].kind === kind && !ui.log.has(id)), held = !!at.hold?.(), turned = film || held || !me.deployed ? null : weather.step(dt, n, eager), w = cfg.weather[weather.kind], k = smooth(0, 1, weather.k) * (still = clamp(still + (held ? -dt : dt))), under = view.cam.position.y < surface(view.cam.position.x, view.cam.position.z), share = id => at.nature.share?.(id, body.x, body.z) ?? 1; if (film) { sound.loop('shower', 0); sound.loop('bluster', 0); }
      if (turned?.start) tell = met.has(turned.start) ? null : turned.start; if (turned?.end && cfg.weather[turned.end].bow && n.night < .3) bow = 45;
      if (tell && k > .3 && !under && !me.act && !ui.telling && !ui.state.open) { met.add(tell); ui.tell(cfg.weather[tell].name, cfg.weather[tell].text, { sec: 8 }); feel('surprised', 2.2, .2); tell = null; store(); }
      at.nature.falls?.(weather.kind, k);
      // The light
      air.cloud = (w?.cloud || 0) * k; air.fog = (w?.fog || 0) * k; if (w) { air.far = w.far ?? 60; air.tone.set(w.tone); }
      flash = Math.max(0, flash - dt * 2.6); if (w?.flash && k > .8 && !calm && (bolt -= dt) < 0) { bolt = 14 + Math.random() * 22; if (Math.random() < w.flash * 1.6) { flash = 1; sound.play('thunder', { wait: 1.2 + Math.random() * 1.6 }); } } air.flash = flash * flash;
      bow = Math.max(0, bow - dt); const s = at.world.daylight?.state, sun = s ? s.dir : [0, 1, 0];
      if (!film) for (const id of loops) sound.loop(id, (w?.loops?.[id] || 0) * k * (id === 'shower' ? .35 + .65 * share('rain') : 1));
      if (planet.id === 'meadow' && weather.kind === 'rain' && k > .5 && (bells -= dt) < 0) { bells = .5 + Math.random() * 1.6; const a = Math.random() * 6.283; sound.play('treebell', { at: { x: body.x + Math.sin(a) * 9, z: body.z + Math.cos(a) * 9 }, reach: 24, pitch: [1, 1.125, 1.25, 1.5, 1.667][Math.floor(Math.random() * 5)] }); }
      sky.update(dt, { kind: weather.kind, k, body, camera: view.cam, height, surface, share, sun, bow: s ? smooth(0, 5, bow) * smooth(.05, .25, s.up) * smooth(.95, .5, s.up) : 0, tone: air.tone, brightness: clamp(1 - n.night * (s ? .78 : .35) - (n.gold || 0) * .1) });
      for (const i of plots.step(dt, weather.kind in WET ? k : 0)) {
        sound.play('goal'); if (plots.whole) { ui.tell('The ground has closed over', `All ${cfg.plots.length} patches have grown over. From above, there is nothing left to see but the pegs.`, { sec: 10 }); feel('love', 5, .6); sound.play('friend', { wait: .4 }); } else { const beast = Object.keys(cfg.beasts).find(id => cfg.beasts[id].way === 'nest'); ui.tell('A patch has grown over', wild.all.some(a => a.id === beast && a.home) || ui.log.has(beast) || !dry(i) ? `${plots.grown} of ${cfg.plots.length} patches are green again.` : `The ${name(cfg.plots[i][2])} has taken hold, and something small has already moved in.`, { sec: 7 }); feel('happy', 3, .5); } store();
      }
      beds.update(plots.k); wild.update(dt, { kind: weather.kind, k, health: n.health, night: n.night, body, t: clock, safe, onThreat, onHit });
    },
  };
}

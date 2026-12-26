// The screens at the field station: what grows, who is out looking, and what the workshop can make.
import { byId } from '../entries.js';
import { sound } from '../sound.js';
import { RESTS, SKILL, SKILLS } from '../bay/rules.js';
import { DIALS, signs } from './climate.js';
import { FINDS, HELPERS, ITEMS, LIFTED, MATERIALS, SEEDLINGS, TREATS, UPGRADES, grows } from './rules.js';
import { carried as items, dot } from './satchel.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const said = k => { const { name } = ITEMS[k]; return k.startsWith('remedy_') ? name : name[0].toLowerCase() + name.slice(1); };       // an item's name inside a sentence
const cost = r => r.uses ? `${r.n ?? 1} ${said(r.uses)}` : '';
const NAMES = { greenhouse: 'Greenhouse', bay: 'Wildlife bay', workshop: 'Workshop' };

// station and friends are left out on the ship, which only has the workshop. friends(): ids of the kinds befriended on this planet. seen(id): is it in the log? onCraft(upgrade) runs once something is made, onCross(pair) once two beds are crossed, and onTake(plant) when a grown bed is emptied. bay: its own rules, see ../bay/rules.js. onFree(patient) runs once a patient is let go.
export function makePanel(box, { kit, station, bay, friends, seen, portrait, store, onCraft, onCross, onTake, onFree }) {
  let kind = '', drawn = '', bars = [];
  const body = box.querySelector('.body'), title = box.querySelector('h1');
  const button = (text, act, off = false, label) => { const b = el('button', { textContent: text, disabled: off }); if (label) b.setAttribute('aria-label', label); b.onclick = () => { act(); store(); draw(true); }; return b; };
  const bar = share => { const b = el('div', { className: 'bar' }, el('i')); bars.push([b.firstChild, share]); return b; };
  const row = (picture, name, text, ...rest) => el('li', {}, ...(picture ? [picture] : []), el('div', {}, el('b', { textContent: name }), ...(text ? [el('p', { textContent: text })] : []), ...rest));
  const took = r => { sound.play({ seeds: 'seeds', juice: 'juice', spores: 'spores', nectar: 'nectar', berries: 'berries', syrup: 'juice', fluff: 'fluff', plums: 'berries', kernels: 'kernels', sugar: 'sugar', brine: 'berries', pearls: 'pearls' }[r.gives] || (r.gives.startsWith('start_') ? 'dig' : '') || 'pop'); };
  const carried = keys => [el('h2', { textContent: 'Satchel' }), items(kit.bag, keys)];
  const offered = () => [...station.crops.filter(k => seen(k) || kit.bag[grows(k).uses]), ...(station.rare && kit.bag[grows(station.rare).uses] ? [station.rare] : [])];       // what a bed can be planted with
  // The animal on the care table, if there is one
  function patient() {
    if (!bay.aboard) return []; const p = bay.patient, face = portrait(p.id, true), name = p.name.toLowerCase(), remedy = said(bay.remedy), head = (text, ...rest) => [el('ul', { className: 'rows' }, row(face, p.name, text, ...rest))];
    if (bay.stage === 'table') return head(`${p.clue}${bay.wrong ? ` That didn't help. ${p.hint}` : ''}`, el('p', { textContent: 'How should it rest?' }), el('div', { className: 'picks' }, ...Object.entries(RESTS).map(([k, text]) => button(text, () => { sound.play(bay.rest(k) ? 'heart' : 'cancel'); }))));
    if (bay.stage === 'resting') return head(`${p.better} Now it needs a remedy, which comes from a plant that thrives in the greenhouse.`, button(kit.bag[bay.remedy] > 0 ? `Give the ${remedy}` : `Needs a ${remedy}`, () => { bay.give(); sound.play('friend'); }, !bay.canGive()));
    return bay.well() ? head(`The ${name} is well again. It keeps looking outside.`, button('Let it go', () => { bay.release(); sound.play('complete'); onFree?.(p); })) : head('Getting better. It keeps healing while ERIS is away.', bar(bay.mending));
  }
  const VIEWS = {
    greenhouse() {
      const names = i => grows(station.beds[i].crop).name.toLowerCase(), take = (i, how) => () => { const { crop } = station.beds[i]; how(); onTake?.(crop); };
      const climate = i => el('div', { className: 'dials' }, ...Object.entries(DIALS).map(([d, steps]) => {
        const v = station.dials[i][d], b = button('', () => { station.set(i, d, (v + 1) % 3); sound.play('tap'); }, false, `Bed ${i + 1}, ${d}: ${steps[v].toLowerCase()}. Change it to ${steps[(v + 1) % 3].toLowerCase()}`); b.append(el('small', { textContent: d[0].toUpperCase() + d.slice(1) }), el('span', { textContent: steps[v] }), el('i', { className: `pips ${d}` }, ...[0, 1, 2].map(k => el('i', { className: k <= v ? 'on' : '' })))); return b;
      }));
      const beds = station.beds.map((b, i) => {
        if (!b) return el('li', {}, el('div', {}, el('b', { textContent: `Bed ${i + 1}` }), climate(i), el('div', { className: 'picks' }, ...offered().map(k => { const c = grows(k), p = button('', () => { station.plant(i, k); sound.play('seeds'); }, !station.canPlant(k), `Plant ${c.name}, takes ${cost(c)}`); p.append(el('span', { textContent: c.name }), el('small', {}, dot(c.uses), cost(c))); return p; }))));
        const c = grows(b.crop), ripe = station.grown(i) >= 1, w = station.worth(i), wrong = c.hybrid ? [] : signs(b.crop, station.dials[i]), li = row(null, c.name, !ripe ? `${station.growth(i).name}.${station.growth(i).rate ? ' It goes on while ERIS is away.' : ' It needs a better climate first.'}` : w ? `Ready: ${w.yields} ${said(w.gives)}${w.remedy ? ` and 1 ${said(`remedy_${station.planet}`)}` : ''}` : `Ready to lift. ${c.name} seedlings have a job to do outside.`,
          el('p', { className: wrong.length > 2 ? 'sign bad' : wrong.length ? 'sign' : 'sign well', textContent: c.hybrid ? 'It grows the same in any climate.' : wrong.length ? wrong.join(' ') : ripe ? 'It is thriving. This is the climate it likes best.' : 'This is the climate it likes best.' }), climate(i),
          ...(ripe ? [el('div', { className: 'pair' }, ...(w ? [button('Harvest', take(i, () => took(station.pick(i))))] : []), ...(c.rare ? [] : [button(`Lift ${LIFTED} seedlings`, take(i, () => { station.lift(i); sound.play('dig'); }))]))] : [bar(() => station.grown(i))])); return li;
      });
      const p = station.pair, cross = p ? [button(`Cross the ${names(p.a)} and the ${names(p.b)}`, () => { if (station.cross()) onCross?.(p); }, !p.free), ...(p.free ? [] : [el('p', { className: 'note', textContent: `Bed ${p.room + 1} has to be empty for what grows from it.` })])] : []; if (p) cross[0].className = 'main';
      return [el('p', { className: 'note', textContent: !offered().length ? 'Collect seeds, juice, berries and the like from the plants on this planet, and grow them here.' : `Every plant likes one climate best. The closer a bed is to it, the faster the plant grows, and in a climate that is all wrong it won\'t grow. A plant that thrives gives twice as much and a remedy, and two different ones that thrive side by side can be crossed. ${station.crops.includes('hushcap') ? 'Hushcaps and nightbells give back more than they take. ' : ''}A grown bed can also be lifted as seedlings, for ground that was cut bare.` }), ...cross, el('ul', { className: 'rows' }, ...beds), ...carried([...TREATS, 'fibre', 'resin', 'cane', 'salt', 'silk', 'strut', 'wax', 'lace', 'rubber', 'lacquer', ...SEEDLINGS, ...FINDS])];
    },
    bay() {
      const all = friends().filter(k => HELPERS[k]), sick = patient(), more = [...TREATS, bay.remedy, 'claw', 'spring', 'shell', 'tongue', 'down', 'lodestone', 'cinder', 'coil', 'glass', 'gasket', ...SEEDLINGS].filter(k => ITEMS[k]);
      if (!all.length) return [...sick, el('p', { className: 'note', textContent: 'No friends here yet. Animals that ERIS befriends on this planet rest in the bay. One of them can come along, and the others can go looking for materials.' }), ...carried(more)];
      return [...sick, el('p', { className: 'note', textContent: 'One friend can come along with ERIS. The others can go looking for things.' }), el('ul', { className: 'rows' }, ...all.map(k => {
        const h = HELPERS[k], a = station.away(k), what = `${h.yields} ${said(h.gives)}`, s = SKILLS[SKILL[k]], along = bay.partner === k, wise = bay.studied(k) ? ' Better at it since its study was finished.' : '';
        const text = along ? `Coming along. ${s.text} ${s.how}${wise}` : a === null ? `${s.name}. ${s.text}${wise}` : a < 1 ? 'Out looking.' : `Back with ${what}.`;
        const take = button(along ? 'Let it rest' : 'Take along', () => { bay.take(along ? '' : k); sound.play(k, { treat: true }); }); if (along) take.className = 'on';
        return row(byId[k] ? portrait(k, true) : null, h.name, text, along ? take : a === null ? el('div', { className: 'pair' }, take, button(h.uses ? `Send with ${cost(h)}` : 'Send out', () => { station.send(k); sound.play(k, { treat: true }); }, !station.canSend(k), `Send the ${h.name.toLowerCase()} for ${what}${h.uses ? `, takes ${cost(h)}` : ''}`)) : a < 1 ? bar(() => station.away(k)) : button('Take it', () => { took(station.welcome(k)); sound.play('heart'); }));
      })), ...carried(more)];
    },
    workshop() {
      const left = Object.entries(UPGRADES).filter(([u]) => !kit.has(u));       // what is fitted already is in ERIS's menu
      return [left.length ? el('ul', { className: 'rows' }, ...left.map(([u, up]) => {
        const needs = el('ul', { className: 'needs' }, ...Object.entries(up.needs).map(([k, n]) => { const ok = kit.bag[k] >= n, li = el('li', { className: ok ? 'ok' : '' }, el('span', {}, dot(k), ITEMS[k].name, el('b', { textContent: `${Math.min(kit.bag[k], n)} of ${n}` }))); if (!ok) li.append(el('small', { textContent: ITEMS[k].where })); return li; }));
        const make = button('Make and fit', () => { if (kit.craft(u)) onCraft(u); }, !kit.ready(u)); make.className = 'main'; return row(null, up.name, up.text, needs, make);
      })) : el('p', { className: 'note', textContent: 'ERIS has every upgrade there is. What they do is in its menu.' }), ...carried(MATERIALS)];
    },
  };
  // Drawn again only when something other than a progress bar changes, so buttons keep their focus
  const key = () => JSON.stringify([kind, kit.bag, [...kit.upgrades], ...(!station ? [] : [station.beds.map((b, i) => b && [b.crop, station.grown(i) >= 1]), station.dials, Object.keys(station.out).map(k => [k, station.away(k) >= 1]), friends(), bay.partner, bay.stage, bay.wrong, bay.well(), bay.studies])]);
  function draw(force) {
    const now = key(); if (force || now !== drawn) { drawn = now; const at = box.contains(document.activeElement) && document.activeElement !== box.querySelector('.done') ? [...body.querySelectorAll('button')].indexOf(document.activeElement) : -1, top = box.scrollTop; bars = []; body.replaceChildren(...VIEWS[kind]()); box.scrollTop = top; if (at >= 0) { const all = [...body.querySelectorAll('button:not(:disabled)')]; (all[Math.min(at, all.length - 1)] || box.querySelector('.done')).focus({ preventScroll: true }); } }
    for (const [i, share] of bars) i.style.width = `${(share() * 100).toFixed(1)}%`;
  }
  return { get kind() { return kind; }, show(k) { kind = k; title.textContent = NAMES[k]; box.setAttribute('aria-label', NAMES[k]); draw(true); box.scrollTop = 0; }, update() { if (kind) draw(false); } };
}

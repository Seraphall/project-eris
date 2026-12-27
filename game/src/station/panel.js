// The screens at the field station: what grows, who is out looking, and what the workshop can make.
import { byId } from '../entries.js';
import { sound } from '../sound.js';
import { RESTS, SKILL, SKILLS } from '../bay/rules.js';
import { PARTNERS, canMake, gearOf, makeGear, needsOf, short, showGear, titleOf } from '../bay/gear.js';
import { CELLS, addCell, canAdd } from '../battery.js';
import { DIALS, signs } from './climate.js';
import { FINDS, HELPERS, ITEMS, LIFTED, MATERIALS, SEEDLINGS, TREATS, UPGRADES, grows } from './rules.js';
import { carried as items, dot } from './satchel.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const said = k => { const { name } = ITEMS[k]; return k.startsWith('remedy_') ? name : name[0].toLowerCase() + name.slice(1); };       // an item's name inside a sentence
const cost = r => r.uses ? `${r.n ?? 1} ${said(r.uses)}` : '';
const NAMES = { greenhouse: 'Greenhouse', bay: 'Wildlife bay', workshop: 'Workshop', planter: 'Planter' };

// On the ship, station is the planter and there is no bay. friends(): ids of the kinds befriended on this planet, or on any of them for the workshop. onGear(id) runs once a partner's gear is made, and onCell() once the battery has another bar. seen(id): is it in the log? onCraft(upgrade) runs once something is made, onCross(pair) once two beds are crossed, and onTake(plant) when a grown bed is emptied. bay: its own rules, see ../bay/rules.js. onFree(patient) runs once a patient is let go.
export function makePanel(box, { kit, station, bay, friends, seen, portrait, store, onCraft, onCross, onTake, onFree, onGear, onCell }) {
  let kind = '', drawn = '', bars = [];
  const body = box.querySelector('.body'), title = box.querySelector('h1');
  const button = (text, act, off = false, label) => { const b = el('button', { textContent: text, disabled: off }); if (label) b.setAttribute('aria-label', label); b.onclick = () => { act(); store(); draw(true); }; return b; };
  const bar = share => { const b = el('div', { className: 'bar' }, el('i')); bars.push([b.firstChild, share]); return b; };
  const row = (picture, name, text, ...rest) => el('li', {}, ...(picture ? [picture] : []), el('div', {}, el('b', { textContent: name }), ...(text ? [el('p', { textContent: text })] : []), ...rest));
  const took = r => { sound.play({ seeds: 'seeds', juice: 'juice', spores: 'spores', nectar: 'nectar', berries: 'berries', syrup: 'juice', fluff: 'fluff', plums: 'berries', kernels: 'kernels', sugar: 'sugar', brine: 'berries', pearls: 'pearls' }[r.gives] || (r.gives.startsWith('start_') ? 'dig' : '') || 'pop'); };
  const carried = keys => [el('h2', { textContent: 'Satchel' }), items(kit.bag, keys)];
  const offered = () => [...station.crops.filter(k => seen(k) || kit.bag[grows(k).uses]), ...station.rares.filter(k => kit.bag[grows(k).uses])];       // what a bed can be planted with
  // The animal on the care table, if there is one
  function patient() {
    if (!bay.aboard) return []; const p = bay.patient, face = portrait(p.id, true), name = p.name.toLowerCase(), remedy = said(bay.remedy), head = (text, ...rest) => [el('ul', { className: 'rows' }, row(face, p.name, text, ...rest))];
    if (bay.stage === 'table') return head(`${p.clue}${bay.wrong ? ` That didn't help. ${p.hint}` : ''}`, el('p', { textContent: 'How should it rest?' }), el('div', { className: 'picks' }, ...Object.entries(RESTS).map(([k, text]) => button(text, () => { sound.play(bay.rest(k) ? 'heart' : 'cancel'); }))));
    if (bay.stage === 'resting') return head(`${p.better} Now it needs a remedy, which comes from a plant that thrives in the greenhouse.`, button(kit.bag[bay.remedy] > 0 ? `Give the ${remedy}` : `Needs a ${remedy}`, () => { bay.give(); sound.play('friend'); }, !bay.canGive()));
    return bay.well() ? head(`The ${name} is well again. It keeps looking outside.`, button('Let it go', () => { bay.release(); sound.play('complete'); onFree?.(p); })) : head('Getting better. It keeps healing while ERIS is away.', bar(bay.mending));
  }
  // Gear can be out of sight and still do its work
  const look = k => button(kit.wears(k) ? 'Hide gear' : 'Show gear', () => { sound.play('tap'); showGear(kit, k, !kit.wears(k)); }, false, `${kit.wears(k) ? 'Hide' : 'Show'} the ${titleOf(k)[0].toLowerCase()}${titleOf(k).slice(1)}`);
  // One more bar for the battery, as long as there are more to make
  function cell() {
    const { battery } = kit, need = battery.next(), head = el('h2', {}, 'Battery', el('span', { textContent: `${battery.bars} bars` })); if (!need) return [head, el('p', { className: 'note', textContent: 'There is no room for another bar.' })];
    const needs = el('ul', { className: 'needs' }, ...Object.entries(need).map(([i, n]) => { const have = Math.min(kit.spare(i), n), why = short(kit, i, n), li = el('li', { className: have >= n ? 'ok' : '' }, el('span', {}, dot(i), ITEMS[i].name, el('b', { textContent: `${have} of ${n}` }))); if (why) li.append(el('small', { textContent: why })); return li; }));
    return [head, el('ul', { className: 'rows' }, row(null, 'One more bar', `Made from ancient parts that no tool needs any more. ERIS can take more knocks, and stay longer where it is dangerous. ${CELLS.length - battery.cells} more can be made.`, needs, button('Make and fit', () => { if (addCell(kit)) { sound.play('complete'); onCell?.(); } }, !canAdd(kit), 'Make and fit one more battery bar')))];
  }
  // Gear for the partners ERIS has made friends with, one piece each
  function gear() {
    const all = friends(), left = all.filter(k => !kit.gear.has(k)).sort((a, b) => canMake(kit, b) - canMake(kit, a)), head = el('h2', {}, 'Gear for partners', el('span', { textContent: `${kit.gear.size} of ${PARTNERS.length}` }));
    return [head, el('p', { className: 'note', textContent: !all.length ? 'Animals that can come along from the wildlife bay each have a piece of gear, once ERIS has made friends with them.' : left.length ? 'One piece for each partner. Nothing here uses up what an upgrade still needs.' : 'Every partner that ERIS has met has its gear.' }), ...(left.length ? [el('ul', { className: 'rows' }, ...left.map(k => {
      const needs = el('ul', { className: 'needs' }, ...Object.entries(needsOf(k)).map(([i, n]) => { const have = Math.min(kit.spare(i), n), why = short(kit, i, n), li = el('li', { className: have >= n ? 'ok' : '' }, el('span', {}, dot(i), ITEMS[i].name, el('b', { textContent: `${have} of ${n}` }))); if (why) li.append(el('small', { textContent: why })); return li; }));
      return row(portrait(k, true), titleOf(k), gearOf(k).text, needs, button('Make it', () => { if (makeGear(kit, k)) { sound.play('complete'); onGear?.(k); } }, !canMake(kit, k), `Make the ${titleOf(k)[0].toLowerCase()}${titleOf(k).slice(1)}`));
    }))] : []), ...worn()];
  }
  // What has been made, and whether it can be seen
  function worn() {
    const all = [...kit.gear], seen = all.some(kit.wears); if (!all.length) return [];
    return [el('p', { className: 'note', textContent: 'Gear that is hidden still does its work.' }), ...(all.length > 1 ? [el('div', { className: 'pair' }, button(seen ? 'Hide all gear' : 'Show all gear', () => { sound.play('tap'); for (const k of all) showGear(kit, k, !seen); }))] : []),
      el('ul', { className: 'rows' }, ...all.map(k => row(portrait(k, true), titleOf(k), kit.wears(k) ? 'Made, and worn.' : 'Made. It is hidden, and still works.', look(k))))];
  }
  const VIEWS = {
    greenhouse() {
      const one = station.beds.length === 1, names = i => grows(station.beds[i].crop).name.toLowerCase(), take = (i, how) => () => { const { crop } = station.beds[i]; how(); onTake?.(crop); };
      const climate = i => el('div', { className: 'dials' }, ...Object.entries(DIALS).map(([d, steps]) => {
        const v = station.dials[i][d], b = button('', () => { station.set(i, d, (v + 1) % 3); sound.play('tap'); }, false, `Bed ${i + 1}, ${d}: ${steps[v].toLowerCase()}. Change it to ${steps[(v + 1) % 3].toLowerCase()}`); b.append(el('small', { textContent: d[0].toUpperCase() + d.slice(1) }), el('span', { textContent: steps[v] }), el('i', { className: `pips ${d}` }, ...[0, 1, 2].map(k => el('i', { className: k <= v ? 'on' : '' })))); return b;
      }));
      const beds = station.beds.map((b, i) => {
        if (!b) return el('li', {}, el('div', {}, el('b', { textContent: one ? 'Nothing planted' : `Bed ${i + 1}` }), climate(i), el('div', { className: 'picks' }, ...offered().map(k => { const c = grows(k), p = button('', () => { station.plant(i, k); sound.play('seeds'); }, !station.canPlant(k), `Plant ${c.name}, takes ${cost(c)}`); p.append(el('span', { textContent: c.name }), el('small', {}, dot(c.uses), cost(c))); return p; }))));
        const c = grows(b.crop), ripe = station.grown(i) >= 1, w = station.worth(i), wrong = c.hybrid ? [] : signs(b.crop, station.dials[i]), li = row(null, c.name, !ripe ? `${station.growth(i).name}.${station.growth(i).rate ? ' It goes on while ERIS is away.' : ' It needs a better climate first.'}` : w ? `Ready: ${w.yields} ${said(w.gives)}${w.remedy ? ` and 1 ${said(`remedy_${w.home}`)}` : ''}` : `Ready to lift. ${c.name} seedlings have a job to do outside.`,
          el('p', { className: wrong.length > 2 ? 'sign bad' : wrong.length ? 'sign' : 'sign well', textContent: c.hybrid ? 'It grows the same in any climate.' : wrong.length ? wrong.join(' ') : ripe ? 'It is thriving. This is the climate it likes best.' : 'This is the climate it likes best.' }), climate(i),
          ...(ripe ? [el('div', { className: 'pair' }, ...(w ? [button('Harvest', take(i, () => took(station.pick(i))))] : []), ...(c.rare ? [] : [button(`Lift ${LIFTED} seedlings`, take(i, () => { station.lift(i); sound.play('dig'); }))]))] : [bar(() => station.grown(i))])); return li;
      });
      const p = station.pair, cross = p ? [button(`Cross the ${names(p.a)} and the ${names(p.b)}`, () => { if (station.cross()) onCross?.(p); }, !p.free), ...(p.free ? [] : [el('p', { className: 'note', textContent: `Bed ${p.room + 1} has to be empty for what grows from it.` })])] : []; if (p) cross[0].className = 'main';
      return [el('p', { className: 'note', textContent: one ? offered().length ? 'One bed, for a plant from any world. It likes the same climate here as in its own greenhouse.' : 'One bed, for a plant from any world. It takes the seeds, juice, berries and the like that ERIS collects from plants.' : !offered().length ? 'Collect seeds, juice, berries and the like from the plants on this planet, and grow them here.' : `Every plant likes one climate best. The closer a bed is to it, the faster the plant grows, and in a climate that is all wrong it won\'t grow. A plant that thrives gives twice as much and a remedy, and two different ones that thrive side by side can be crossed. ${station.crops.includes('hushcap') ? 'Hushcaps and nightbells give back more than they take. ' : ''}A grown bed can also be lifted as seedlings, for ground that was cut bare.` }), ...cross, el('ul', { className: 'rows' }, ...beds), ...carried([...TREATS, 'fibre', 'resin', 'cane', 'salt', 'silk', 'strut', 'wax', 'lace', 'rubber', 'lacquer', ...SEEDLINGS, ...FINDS])];
    },
    bay() {
      const all = friends().filter(k => HELPERS[k]), sick = patient(), more = [...TREATS, bay.remedy, 'claw', 'spring', 'shell', 'tongue', 'down', 'lodestone', 'cinder', 'coil', 'glass', 'gasket', ...SEEDLINGS].filter(k => ITEMS[k]);
      if (!all.length) return [...sick, el('p', { className: 'note', textContent: 'No friends here yet. Animals that ERIS befriends on this planet rest in the bay. One of them can come along, and the others can go looking for materials.' }), ...carried(more)];
      return [...sick, el('p', { className: 'note', textContent: 'One friend can come along with ERIS. The others can go looking for things.' }), el('ul', { className: 'rows' }, ...all.map(k => {
        const h = HELPERS[k], a = station.away(k), what = `${h.yields} ${said(h.gives)}`, s = SKILLS[SKILL[k]], along = bay.partner === k, wise = bay.studied(k) ? ' Better at it since its study was finished.' : '', geared = kit.gear.has(k) ? kit.wears(k) ? ` It wears its ${gearOf(k).name.toLowerCase()}.` : ` Its ${gearOf(k).name.toLowerCase()} is hidden, and still works.` : '';
        const text = along ? `Coming along. ${s.text} ${s.how}${wise}${geared}` : a === null ? `${s.name}. ${s.text}${wise}${geared}` : a < 1 ? 'Out looking.' : `Back with ${what}.`;
        const take = button(along ? 'Let it rest' : 'Take along', () => { bay.take(along ? '' : k); sound.play(k, { treat: true }); }); if (along) take.className = 'on';
        return row(byId[k] ? portrait(k, true) : null, h.name, text, along ? take : a === null ? el('div', { className: 'pair' }, take, button(h.uses ? `Send with ${cost(h)}` : 'Send out', () => { station.send(k); sound.play(k, { treat: true }); }, !station.canSend(k), `Send the ${h.name.toLowerCase()} for ${what}${h.uses ? `, takes ${cost(h)}` : ''}`)) : a < 1 ? bar(() => station.away(k)) : button('Take it', () => { took(station.welcome(k)); sound.play('heart'); }), ...(kit.gear.has(k) ? [look(k)] : []));
      })), ...carried(more)];
    },
    workshop() {
      const left = Object.entries(UPGRADES).filter(([u]) => !kit.has(u));       // what is fitted already is in ERIS's menu
      return [left.length ? el('ul', { className: 'rows' }, ...left.map(([u, up]) => {
        const needs = el('ul', { className: 'needs' }, ...Object.entries(up.needs).map(([k, n]) => { const ok = kit.bag[k] >= n, li = el('li', { className: ok ? 'ok' : '' }, el('span', {}, dot(k), ITEMS[k].name, el('b', { textContent: `${Math.min(kit.bag[k], n)} of ${n}` }))); if (!ok) li.append(el('small', { textContent: ITEMS[k].where })); return li; }));
        const make = button('Make and fit', () => { if (kit.craft(u)) onCraft(u); }, !kit.ready(u)); make.className = 'main'; return row(null, up.name, up.text, needs, make);
      })) : el('p', { className: 'note', textContent: 'ERIS has every upgrade there is. What they do is in its menu.' }), ...cell(), ...gear(), ...carried(MATERIALS)];
    },
  };
  VIEWS.planter = VIEWS.greenhouse;
  // Drawn again only when something other than a progress bar changes, so buttons keep their focus
  const key = () => JSON.stringify([kind, kit.bag, [...kit.upgrades], [...kit.gear], [...kit.plain], kit.battery.cells, ...(!station ? [] : [station.beds.map((b, i) => b && [b.crop, station.grown(i) >= 1]), station.dials, Object.keys(station.out).map(k => [k, station.away(k) >= 1]), friends(), ...(!bay ? [] : [bay.partner, bay.stage, bay.wrong, bay.well(), bay.studies])])]);
  function draw(force) {
    const now = key(); if (force || now !== drawn) { drawn = now; const at = box.contains(document.activeElement) && document.activeElement !== box.querySelector('.done') ? [...body.querySelectorAll('button')].indexOf(document.activeElement) : -1, top = box.scrollTop; bars = []; body.replaceChildren(...VIEWS[kind]()); box.scrollTop = top; if (at >= 0) { const all = [...body.querySelectorAll('button:not(:disabled)')]; (all[Math.min(at, all.length - 1)] || box.querySelector('.done')).focus({ preventScroll: true }); } }
    for (const [i, share] of bars) i.style.width = `${(share() * 100).toFixed(1)}%`;
  }
  return { get kind() { return kind; }, close() { kind = ''; }, show(k) { kind = k; title.textContent = NAMES[k]; box.setAttribute('aria-label', NAMES[k]); draw(true); box.scrollTop = 0; }, update() { if (kind) draw(false); } };
}

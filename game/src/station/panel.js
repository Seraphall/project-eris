// The screens at the field station: what grows, who is out looking, and what the workbench can make.
import { PLANETS, byId } from '../entries.js';
import { sound } from '../sound.js';
import { SKILL, SKILLS } from '../bay/rules.js';
import { HOMES, PARTNERS, canMake, gearOf, makeGear, needsOf, short, showGear, titleOf } from '../bay/gear.js';
import { CELLS, addCell, canAdd } from '../battery.js';
import { DIALS, signs } from './climate.js';
import { FINDS, HELPERS, ITEMS, LIFTED, MATERIALS, SEEDLINGS, TREATS, UPGRADES, grows } from './rules.js';
import { carried as items, dot, stock } from './satchel.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const said = k => { const { name } = ITEMS[k]; return /^remedy_(meadow|forest|coast|ice|sky|city)$/.test(k) ? name : name[0].toLowerCase() + name.slice(1); };       // an item's name inside a sentence
const an = text => `${/^[aeiou]/i.test(text) ? 'an' : 'a'} ${text}`;
const cost = r => r.uses ? `${r.n ?? 1} ${said(r.uses)}` : '';
const NAMES = { greenhouse: 'Greenhouse', bay: 'Wildlife bay', workshop: 'Workbench', planter: 'Planter' };
export const BENCH = ['tools', 'battery', 'gear', 'materials'];       // the workbench's tabs

// On the ship, station is the planter and there is no bay. friends(): ids of the kinds befriended on this planet, or on any of them for the workbench. onGear(id) runs once a partner's gear is made, and onCell() once the battery has another bar. seen(id): is it in the log? onCraft(upgrade) runs once something is made, onCross(pair) once two beds are crossed, and onTake(plant) when a grown bed is emptied. bay: its own rules, see ../bay/rules.js. onCare() starts to treat the patient by hand, and onFree(patient, case) runs once it is let go.
export function makePanel(box, { kit, station, bay, friends, seen, portrait, store, onCraft, onCross, onTake, onFree, onCare, onGear, onCell }) {
  const ask = box.querySelector('#ask-guide');       // opens the page of the guide about this screen. Other screens that borrow the box go without it
  let taught = '';       // the line of a lesson, on top of the screen
  let tab = 'tools';       // the workbench's open tab
  const unfolded = new Set();       // the worlds whose gear is showing
  let kind = '', drawn = '', bars = [];
  const body = box.querySelector('.body'), title = box.querySelector('h1'), tabs = box.querySelector('.tabs'), worlds = box.querySelector('#worlds'), tabOf = id => tabs.querySelector(`#tab-${id}`);
  const button = (text, act, off = false, label) => { const b = el('button', { textContent: text, disabled: off }); if (label) b.setAttribute('aria-label', label); b.onclick = () => { act(); store(); draw(true); }; return b; };
  const bar = share => { const b = el('div', { className: 'bar' }, el('i')); bars.push([b.firstChild, share]); return b; };
  // What a timer was running for is there now: the button is filled and glows for a moment, and the line it is on gets an edge
  const ripened = b => { b.classList.add('ready'); return b; };
  const row = (picture, name, text, ...rest) => el('li', {}, ...(picture ? [picture] : []), el('div', {}, el('b', { textContent: name }), ...(text ? [el('p', { textContent: text })] : []), ...rest));
  const took = r => { sound.play({ seeds: 'seeds', juice: 'juice', spores: 'spores', nectar: 'nectar', berries: 'berries', syrup: 'juice', fluff: 'fluff', plums: 'berries', kernels: 'kernels', sugar: 'sugar', brine: 'berries', pearls: 'pearls' }[r.gives] || (r.gives.startsWith('start_') ? 'dig' : '') || 'pop'); };
  const carried = keys => [el('h2', { textContent: 'Satchel' }), items(kit.bag, keys)];
  const offered = () => [...station.crops.filter(k => seen(k) || kit.bag[grows(k).uses]), ...station.rares.filter(k => kit.bag[grows(k).uses])];       // what a bed can be planted with
  // The animal on the care table, if there is one
  function patient() {
    if (!bay.aboard) return []; const p = bay.patient, face = portrait(p.id, true), name = p.name.toLowerCase(), grown = grows(p.plant).name.toLowerCase(), head = (text, ...rest) => [el('ul', { className: 'rows' }, row(face, p.name, text, ...rest))];
    if (bay.stage === 'table') { const b = button(`Look after the ${name}`, () => { onCare?.(); }); b.className = 'main'; return head(p.look, b); }
    if (bay.stage === 'resting') return head(`${p.better} Now it needs a remedy, which comes from ${an(grown)} that thrives in the greenhouse.`, button(bay.cure ? `Give the ${said(bay.cure)}` : `Needs ${an(said(bay.remedy))}`, () => { bay.give(); sound.play('friend'); }, !bay.canGive()));
    return bay.well() ? head(`The ${name} is well again. It keeps looking outside.`, ripened(button('Let it go', () => { const c = bay.release(); sound.play('complete'); onFree?.(p, c); }))) : head('Getting better. It keeps healing while ERIS is away.', bar(bay.mending));
  }
  // Gear can be out of sight and still do its work
  const look = k => button(kit.wears(k) ? 'Hide gear' : 'Show gear', () => { sound.play('tap'); showGear(kit, k, !kit.wears(k)); }, false, `${kit.wears(k) ? 'Hide' : 'Show'} the ${titleOf(k)[0].toLowerCase()}${titleOf(k).slice(1)}`);
  const needing = (needs, left, why) => el('ul', { className: 'needs' }, ...Object.entries(needs).map(([i, n]) => { const have = Math.min(left(i), n), more = why(i, n), li = el('li', { className: have >= n ? 'ok' : '' }, el('span', {}, dot(i), ITEMS[i].name, el('b', { textContent: `${have} of ${n}` }))); if (more) li.append(el('small', { textContent: more })); return li; }));
  // What only takes parts that no tool needs any more
  const spares = needs => needing(needs, kit.spare, (i, n) => short(kit, i, n));
  // One more bar for the battery, as long as there are more to make
  function cell() {
    const { battery } = kit, need = battery.next(), head = el('h2', {}, 'Battery', el('span', { textContent: `${battery.bars} bars` })); if (!need) return [head, el('p', { className: 'note', textContent: 'There is no room for another bar.' })];
    return [head, el('ul', { className: 'rows' }, row(null, 'One more bar', `Made from ancient parts that no tool needs any more. ERIS can take more knocks, and stay longer where it is dangerous. ${CELLS.length - battery.cells} more can be made.`, spares(need), button('Make and fit', () => { if (addCell(kit)) { sound.play('complete'); onCell?.(); } }, !canAdd(kit), 'Make and fit one more battery bar')))];
  }
  // Gear for the partners ERIS has made friends with, one piece each. There are 24, so they are folded up by the world they live on.
  function gear() {
    const met = PARTNERS.filter(k => friends().includes(k) || kit.gear.has(k)), done = [...kit.gear], seen = done.some(kit.wears), worlds = PLANETS.map(p => ({ ...p, all: met.filter(k => HOMES[p.id].of.includes(k)) })).filter(p => p.all.length);
    const head = el('h2', {}, 'Gear for partners', el('span', { textContent: `${done.length} of ${PARTNERS.length}` })), note = textContent => el('p', { className: 'note', textContent });
    if (!met.length) return [head, note('Animals that can come along from the wildlife bay each have a piece of gear, once ERIS has made friends with them.')];
    return [head, note(`One piece for each partner. Nothing here uses up what an upgrade still needs.${done.length ? ' Gear that is hidden still does its work.' : ''}`),
      ...(done.length > 1 ? [el('div', { className: 'pair' }, button(seen ? 'Hide all gear' : 'Show all gear', () => { sound.play('tap'); for (const k of done) showGear(kit, k, !seen); }))] : []),
      ...worlds.map(({ id, name, all }) => {
        const open = worlds.length === 1 || unfolded.has(id), can = all.some(k => canMake(kit, k)), b = el('button', { className: can ? 'new' : '' }, el('span', { textContent: name }), el('small', { textContent: `${all.filter(k => kit.gear.has(k)).length} of ${all.length} made` })); b.setAttribute('aria-expanded', open); if (can) b.setAttribute('aria-label', `${name}, ${b.lastChild.textContent}, something can be made`);
        b.onclick = () => { unfolded[open ? 'delete' : 'add'](id); draw(true); }; return el('div', { className: 'leaf' }, b, ...(open ? [el('ul', { className: 'rows' }, ...all.map(piece))] : []));
      })];
  }
  function piece(k) {
    const title = titleOf(k), face = portrait(k, true); if (kit.gear.has(k)) return row(face, title, kit.wears(k) ? 'Made, and worn.' : 'Made. It is hidden, and still works.', look(k));
    return row(face, title, gearOf(k).text, spares(needsOf(k)), button('Make it', () => { if (makeGear(kit, k)) { sound.play('complete'); onGear?.(k); } }, !canMake(kit, k), `Make the ${title[0].toLowerCase()}${title.slice(1)}`));
  }
  // The tools that aren't made yet, with those that can be made now on top. What is fitted already is in ERIS's menu.
  function tools() {
    const left = Object.entries(UPGRADES).filter(([u]) => !kit.has(u)).sort(([a], [b]) => kit.ready(b) - kit.ready(a)); if (!left.length) return [el('p', { className: 'note', textContent: 'ERIS has every upgrade there is. What they do is in its menu.' })];
    return [el('ul', { className: 'rows' }, ...left.map(([u, up]) => { const make = button('Make and fit', () => { if (kit.craft(u)) onCraft(u); }, !kit.ready(u)); make.className = 'main'; return row(null, up.name, up.text, needing(up.needs, k => kit.bag[k], (k, n) => kit.bag[k] >= n ? '' : ITEMS[k].where), make); }))];
  }
  const materials = () => { const have = MATERIALS.filter(k => kit.bag[k]); return [el('h2', { textContent: 'Satchel' }), have.length ? stock(kit.bag, have) : items(kit.bag, have)]; };
  const PAGES = { tools, battery: cell, gear, materials }, ready = { tools: () => kit.able().length > 0, battery: () => canAdd(kit), gear: () => friends().some(k => canMake(kit, k)), materials: () => false };
  const VIEWS = {
    greenhouse() {
      const one = station.beds.length === 1, names = i => grows(station.beds[i].crop).name.toLowerCase(), take = (i, how) => () => { const { crop } = station.beds[i]; how(); onTake?.(crop); };
      const climate = i => el('div', { className: 'dials' }, ...Object.entries(DIALS).map(([d, steps]) => {
        const v = station.dials[i][d], b = button('', () => { station.set(i, d, (v + 1) % 3); sound.play('tap'); }, false, `Bed ${i + 1}, ${d}: ${steps[v].toLowerCase()}. Change it to ${steps[(v + 1) % 3].toLowerCase()}`); b.append(el('small', { textContent: d[0].toUpperCase() + d.slice(1) }), el('span', { textContent: steps[v] }), el('i', { className: `pips ${d}` }, ...[0, 1, 2].map(k => el('i', { className: k <= v ? 'on' : '' })))); return b;
      }));
      const beds = station.beds.map((b, i) => {
        if (!b) return el('li', {}, el('div', {}, el('b', { textContent: one ? 'Nothing planted' : `Bed ${i + 1}` }), climate(i), el('div', { className: 'picks' }, ...offered().map(k => { const c = grows(k), p = button('', () => { station.plant(i, k); sound.play('seeds'); }, !station.canPlant(k), `Plant ${c.name}, takes ${cost(c)}`); p.append(el('span', { textContent: c.name }), el('small', {}, dot(c.uses), cost(c))); return p; }))));
        const c = grows(b.crop), ripe = station.grown(i) >= 1, w = station.worth(i), wrong = c.hybrid ? [] : signs(b.crop, station.dials[i]), li = row(null, c.name, !ripe ? `${station.growth(i).name}.${station.growth(i).rate ? ' It goes on while ERIS is away.' : ' It needs a better climate first.'}` : w ? `Ready: ${w.yields} ${said(w.gives)}${w.remedy ? ` and 1 ${said(w.remedy)}` : ''}` : `Ready to lift. ${c.name} seedlings have a job to do outside.`,
          el('p', { className: wrong.length > 2 ? 'sign bad' : wrong.length ? 'sign' : 'sign well', textContent: c.hybrid ? 'It grows the same in any climate.' : wrong.length ? wrong.join(' ') : ripe ? 'It is thriving. This is the climate it likes best.' : 'This is the climate it likes best.' }), climate(i),
          ...(ripe ? [el('div', { className: 'pair' }, ...(w ? [ripened(button('Harvest', take(i, () => took(station.pick(i)))))] : []), ...(c.rare ? [] : [(w ? b => b : ripened)(button(`Lift ${LIFTED} seedlings`, take(i, () => { station.lift(i); sound.play('dig'); })))]))] : [bar(() => station.grown(i))])); return li;
      });
      const p = station.pair, cross = p ? [button(`Cross the ${names(p.a)} and the ${names(p.b)}`, () => { if (station.cross()) onCross?.(p); }, !p.free), el('p', { className: 'note', textContent: `This uses up both plants.${p.free ? '' : ` Bed ${p.room + 1} has to be empty for what grows from them.`}` })] : []; if (p) cross[0].className = 'main';
      return [...(one || !offered().length ? [el('p', { className: 'note', textContent: one ? 'One bed, for a plant from any world.' : 'Nothing to plant yet. Plants outside have seeds and juice.' })] : []), ...cross, el('ul', { className: 'rows' }, ...beds), ...carried([...TREATS, 'fibre', 'resin', 'cane', 'salt', 'silk', 'strut', 'wax', 'lace', 'rubber', 'lacquer', 'powder', 'gum', ...SEEDLINGS, ...FINDS])];
    },
    bay() {
      const all = friends().filter(k => HELPERS[k]), sick = patient(), more = [...TREATS, ...station.crops.map(k => `remedy_${k}`), `remedy_${bay.here}`, 'claw', 'spring', 'shell', 'tongue', 'down', 'lodestone', 'cinder', 'coil', 'glass', 'gasket', 'iris', ...SEEDLINGS].filter(k => ITEMS[k]);
      if (!all.length) return [...sick, el('p', { className: 'note', textContent: 'No friends here yet.' }), ...carried(more)];
      return [...sick, el('ul', { className: 'rows' }, ...all.map(k => {
        const h = HELPERS[k], a = station.away(k), what = `${h.yields} ${said(h.gives)}`, s = SKILLS[SKILL[k]], along = bay.partner === k, wise = bay.studied(k) ? ' Better at it since its study was finished.' : '', geared = kit.gear.has(k) ? kit.wears(k) ? ` It wears its ${gearOf(k).name.toLowerCase()}.` : ` Its ${gearOf(k).name.toLowerCase()} is hidden, and still works.` : '';
        const text = along ? `Coming along. ${s.text} ${s.how}${wise}${geared}` : a === null ? `${s.name}. ${s.text}${wise}${geared}` : a < 1 ? 'Out looking.' : `Back with ${what}.`;
        const take = button(along ? 'Let it rest' : 'Take along', () => { bay.take(along ? '' : k); sound.play(k, { treat: true }); }); if (along) take.className = 'on';
        return row(byId[k] ? portrait(k, true) : null, h.name, text, along ? take : a === null ? el('div', { className: 'pair' }, take, button(h.uses ? `Send with ${cost(h)}` : 'Send out', () => { station.send(k); sound.play(k, { treat: true }); }, !station.canSend(k), `Send the ${h.name.toLowerCase()} for ${what}${h.uses ? `, takes ${cost(h)}` : ''}`)) : a < 1 ? bar(() => station.away(k)) : ripened(button('Take it', () => { took(station.welcome(k)); sound.play('heart'); })), ...(kit.gear.has(k) ? [look(k)] : []));
      })), ...carried(more)];
    },
    workshop: () => PAGES[tab](),
  };
  VIEWS.planter = VIEWS.greenhouse;
  // The workbench's title and tabs stay where they are, so its page scrolls. On the other screens everything does.
  const scroller = () => kind === 'workshop' || getComputedStyle(body).overflowY === 'auto' ? body : box;       // on a big screen every page has a place of its own to scroll in
  // worlds: the archive's tabs, which borrow the same box
  function bench(on) {
    worlds.hidden = true; tabs.hidden = !on; box.classList.toggle('tabbed', on); body.classList.toggle('page', on); if (on) { body.setAttribute('role', 'tabpanel'); body.setAttribute('aria-labelledby', `tab-${tab}`); } else { body.removeAttribute('role'); body.removeAttribute('aria-labelledby'); }
  }
  function turnTo(id) { tab = id; bench(true); draw(true); body.scrollTop = 0; }
  // A dot marks a tab where something can be made now
  function mark() { for (const id of BENCH) { const on = id === tab, b = tabOf(id), dot = ready[id](); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; b.classList.toggle('new', dot); if (dot) b.setAttribute('aria-label', `${b.textContent}, something can be made`); else b.removeAttribute('aria-label'); } }
  for (const id of BENCH) tabOf(id).onclick = () => turnTo(id);
  tabs.onkeydown = e => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (!step) return; e.preventDefault(); e.stopPropagation(); turnTo(BENCH[(BENCH.indexOf(tab) + step + BENCH.length) % BENCH.length]); tabOf(tab).focus(); };
  // Drawn again only when something other than a progress bar changes, so buttons keep their focus
  const key = () => JSON.stringify([kind, taught, kit.bag, [...kit.upgrades], [...kit.gear], [...kit.plain], kit.battery.cells, ...(!station ? [] : [station.beds.map((b, i) => b && [b.crop, station.grown(i) >= 1]), station.dials, Object.keys(station.out).map(k => [k, station.away(k) >= 1]), friends(), ...(!bay ? [] : [bay.partner, bay.patient.id, bay.stage, bay.well(), bay.studies])])]);
  function draw(force) {
    const now = key(); if (force || now !== drawn) { drawn = now; if (kind === 'workshop') mark(); const at = body.contains(document.activeElement) ? [...body.querySelectorAll('button')].indexOf(document.activeElement) : -1, from = scroller(), top = from.scrollTop; bars = []; body.replaceChildren(...(taught ? [el('p', { className: 'lesson', textContent: taught })] : []), ...VIEWS[kind]()); from.scrollTop = top; if (at >= 0) { const all = [...body.querySelectorAll('button:not(:disabled)')]; (all[Math.min(at, all.length - 1)] || box.querySelector('.done')).focus({ preventScroll: true }); } }
    for (const [i, share] of bars) i.style.width = `${(share() * 100).toFixed(1)}%`;
  }
  return { get kind() { return kind; }, teach(line) { taught = line; }, close() { kind = ''; ask.hidden = true; bench(false); }, show(k) { kind = box.dataset.kind = k; if (kit.able().length) tab = 'tools'; bench(k === 'workshop'); ask.hidden = false; title.textContent = NAMES[k]; box.setAttribute('aria-label', NAMES[k]); draw(true); scroller().scrollTop = 0; }, update() { if (kind) draw(false); } };
}

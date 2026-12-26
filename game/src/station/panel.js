// The screens at the field station: what grows, who is out looking, and what the workshop can make.
import { byId } from '../entries.js';
import { sound } from '../sound.js';
import { CROPS, HELPERS, ITEMS, LIFTED, MATERIALS, SEEDLINGS, TREATS, UPGRADES } from './rules.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const dot = k => { const i = el('i', { className: 'dot-item' }); i.style.background = ITEMS[k].colour; return i; };
const cost = r => r.uses ? `${r.n ?? 1} ${ITEMS[r.uses].name.toLowerCase()}` : '';
const NAMES = { greenhouse: 'Greenhouse', bay: 'Wildlife bay', workshop: 'Workshop' };

// station and friends are left out on the ship, which only has the workshop. friends(): ids of the kinds befriended on this planet. seen(id): is it in the log? onCraft(upgrade) runs once something is made.
export function makePanel(box, { kit, station, friends, seen, portrait, store, onCraft }) {
  let kind = '', drawn = '', bars = [];
  const body = box.querySelector('.body'), title = box.querySelector('h1');
  const button = (text, act, off = false, label) => { const b = el('button', { textContent: text, disabled: off }); if (label) b.setAttribute('aria-label', label); b.onclick = () => { act(); store(); draw(true); }; return b; };
  const bar = share => { const b = el('div', { className: 'bar' }, el('i')); bars.push([b.firstChild, share]); return b; };
  const row = (picture, name, text, ...rest) => el('li', {}, ...(picture ? [picture] : []), el('div', {}, el('b', { textContent: name }), ...(text ? [el('p', { textContent: text })] : []), ...rest));
  const took = r => { sound.play({ seeds: 'seeds', juice: 'juice', spores: 'spores', nectar: 'nectar', berries: 'berries', syrup: 'juice', fluff: 'fluff', plums: 'berries', kernels: 'kernels', sugar: 'sugar', brine: 'berries', pearls: 'pearls' }[r.gives] || (r.gives.startsWith('start_') ? 'dig' : '') || 'pop'); };
  function carried(keys) { const have = keys.filter(k => kit.bag[k]); return [el('h2', { textContent: 'Satchel' }), have.length ? el('p', { className: 'items' }, ...have.map(k => el('span', {}, dot(k), `${ITEMS[k].name} `, el('b', { textContent: kit.bag[k] })))) : el('p', { className: 'note', textContent: 'Nothing here yet.' })]; }
  const offered = () => station.crops.filter(k => seen(k) || kit.bag[CROPS[k].uses]);       // what a bed can be planted with
  const VIEWS = {
    greenhouse() {
      const beds = station.beds.map((b, i) => {
        if (!b) return el('li', {}, el('div', {}, el('b', { textContent: `Bed ${i + 1}` }), el('div', { className: 'picks' }, ...offered().map(k => { const c = CROPS[k], p = button('', () => { station.plant(i, k); sound.play('seeds'); }, !station.canPlant(k), `Plant ${c.name}, takes ${cost(c)}`); p.append(el('span', { textContent: c.name }), el('small', {}, dot(c.uses), cost(c))); return p; }))));
        const c = CROPS[b.crop], ripe = station.grown(i) >= 1; return row(null, c.name, ripe ? `Ready: ${c.yields} ${ITEMS[c.gives].name.toLowerCase()}` : 'Growing. It keeps growing while ERIS is away.', ...(ripe ? [el('div', { className: 'pair' }, button('Harvest', () => took(station.pick(i))), button(`Lift ${LIFTED} seedlings`, () => { station.lift(i); sound.play('dig'); }))] : [bar(() => station.grown(i))]));
      });
      return [el('p', { className: 'note', textContent: !offered().length ? 'Collect seeds, juice, berries and the like from the plants on this planet, and grow them here.' : `Only plants from this planet grow here. ${station.crops.includes('hushcap') ? 'Hushcaps and nightbells give back more than they take. ' : ''}A grown bed can also be lifted as seedlings, for ground that was cut bare.` }), el('ul', { className: 'rows' }, ...beds), ...carried([...TREATS, 'fibre', 'resin', 'cane', 'salt', 'silk', 'strut', 'wax', 'lace', 'rubber', 'lacquer', ...SEEDLINGS])];
    },
    bay() {
      const all = friends().filter(k => HELPERS[k]); if (!all.length) return [el('p', { className: 'note', textContent: 'No visitors yet. Animals that become friends with ERIS on this planet stop by to rest, and can go looking for things ERIS can\'t reach.' }), ...carried(TREATS)];
      return [el('p', { className: 'note', textContent: 'Friends can go looking for things ERIS can\'t reach.' }), el('ul', { className: 'rows' }, ...all.map(k => {
        const h = HELPERS[k], a = station.away(k), what = `${h.yields} ${ITEMS[h.gives].name.toLowerCase()}`;
        return row(byId[k] ? portrait(k, true) : null, h.name, a === null ? h.text : a < 1 ? 'Out looking.' : `Back with ${what}.`, a === null ? button(h.uses ? `Send with ${cost(h)}` : 'Send out', () => { station.send(k); sound.play(k, { treat: true }); }, !station.canSend(k)) : a < 1 ? bar(() => station.away(k)) : button('Take it', () => { took(station.welcome(k)); sound.play('heart'); }));
      })), ...carried([...TREATS, 'claw', 'spring', 'shell', 'tongue', 'down', 'lodestone', 'cinder', 'coil', 'glass', 'gasket', ...SEEDLINGS])];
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
  const key = () => JSON.stringify([kind, kit.bag, [...kit.upgrades], ...(!station ? [] : [station.beds.map((b, i) => b && [b.crop, station.grown(i) >= 1]), Object.keys(station.out).map(k => [k, station.away(k) >= 1]), friends()])]);
  function draw(force) {
    const now = key(); if (force || now !== drawn) { drawn = now; const at = box.contains(document.activeElement) && document.activeElement !== box.querySelector('.done') ? [...body.querySelectorAll('button')].indexOf(document.activeElement) : -1, top = box.scrollTop; bars = []; body.replaceChildren(...VIEWS[kind]()); box.scrollTop = top; if (at >= 0) { const all = [...body.querySelectorAll('button:not(:disabled)')]; (all[Math.min(at, all.length - 1)] || box.querySelector('.done')).focus({ preventScroll: true }); } }
    for (const [i, share] of bars) i.style.width = `${(share() * 100).toFixed(1)}%`;
  }
  return { show(k) { kind = k; title.textContent = NAMES[k]; box.setAttribute('aria-label', NAMES[k]); draw(true); box.scrollTop = 0; }, update() { if (kind) draw(false); } };
}

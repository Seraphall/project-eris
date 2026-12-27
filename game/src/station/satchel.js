// What is in ERIS's satchel, as rows for a page: by kind in ERIS's menu, and as one short line at the station.
import { FINDS, ITEMS, MATERIALS, PLANTING, SEEDLINGS, TREATS } from './rules.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const KINDS = [['Treats', TREATS], ['Materials', MATERIALS], ['Seedlings', SEEDLINGS], ['For planting', PLANTING], ['Remedies and rare seeds', FINDS]], EMPTY = 'Nothing here yet.';
export const dot = k => { const i = el('i', { className: 'dot-item' }); i.style.background = ITEMS[k].colour; return i; };
const none = () => el('p', { className: 'note', textContent: EMPTY });

// A list with how many there are of each. name(k): what to call one
export const stock = (bag, keys, name = k => ITEMS[k].name) => el('ul', { className: 'stock' }, ...keys.map(k => el('li', {}, dot(k), el('span', { textContent: name(k) }), el('b', { textContent: bag[k] }))));
// Only the given items
export function carried(bag, keys) { const have = keys.filter(k => bag[k]); return have.length ? el('p', { className: 'items' }, ...have.map(k => el('span', {}, dot(k), `${ITEMS[k].name} `, el('b', { textContent: bag[k] })))) : none(); }
// Everything there is. The heading already says that they are seedlings.
export function satchel(bag) {
  const all = KINDS.map(([kind, keys]) => [kind, keys.filter(k => bag[k])]).filter(([, have]) => have.length); if (!all.length) return [none()];
  return all.flatMap(([kind, have]) => [el('h3', { textContent: kind }), stock(bag, have, k => kind === 'Seedlings' ? ITEMS[k].name.replace(/ seedlings$/, '') : ITEMS[k].name), ...(kind === 'For planting' ? have.map(k => el('p', { className: 'note', textContent: ITEMS[k].where })) : [])]);
}

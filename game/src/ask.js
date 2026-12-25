// Things that are said over the whole screen: a question with answers to pick from, the bars of a filmed moment, and the title at the very end.
import { label } from './device.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
let open = null;
const clear = () => { open?.remove(); open = null; document.body.classList.remove('asking', 'filmed'); };
function show(name, ...kids) { clear(); open = el('div', { id: 'ask', className: name }, ...kids); open.addEventListener('keydown', e => { if (e.code !== 'Escape') e.stopPropagation(); }); const b = open.querySelector('.later'); if (b) { const k = el('kbd', { hidden: true }); k.dataset.pad = 'back'; b.prepend(k); label(open); } document.body.append(open); document.body.classList.add('asking'); void open.offsetWidth; open.classList.add('on'); return open; }
const focus = () => document.querySelector('#view').focus({ preventScroll: true });

// options: [[words, value], ...]. pick(value) gets the answer, or '' when the question is left alone.
export function ask(question, options, pick) {
  let over = false; const done = v => { if (over) return; over = true; clear(); focus(); pick(v); };
  const box = show('question', el('div', { role: 'dialog', ariaLabel: question }, el('p', { textContent: question }), ...options.map(([words, v]) => el('button', { textContent: words, onclick: () => done(v) })), el('button', { className: 'later', textContent: 'Step back', onclick: () => done('') })));
  box.addEventListener('keydown', e => { if (e.code === 'Escape') { e.stopPropagation(); done(''); } }); setTimeout(() => box.querySelector('button')?.focus({ preventScroll: true }), 60);
}
// Hides everything but the picture. skip() is called when the player has seen enough. Returns { dark(k): how black the screen is, end() }
export function filmed(skip) { const box = show('film', el('i'), el('button', { className: 'later', textContent: 'Skip', onclick: skip })); document.body.classList.add('filmed'); const veil = box.firstElementChild; return { dark(k) { veil.style.opacity = k; }, end() { if (open === box) clear(); focus(); } }; }
export function title(big, small, next) { const box = show('title', el('div', { role: 'dialog', ariaLabel: big }, el('h1', { textContent: big }), el('p', { textContent: small }), el('button', { textContent: 'Keep exploring', onclick: () => { clear(); focus(); next?.(); } }))); box.querySelector('button').focus({ preventScroll: true }); }
export const asking = () => !!open;

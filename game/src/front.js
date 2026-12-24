// The screens before the landing: title, saves and planet select. The 3D behind them is space.js.
import ERIS from './eris.js';
import { PLANETS } from './entries.js';
import { AUTO, landed, nameOf } from './save.js';
import { sound } from './sound.js';

const $ = s => document.querySelector(s), { draw, W, H } = ERIS.faces;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const scanned = (s, p) => `${Array.isArray(s[p.id].log) ? p.entries.filter(e => s[p.id].log.includes(e.id)).length : 0} of ${p.entries.length}`;
const lastAt = s => Math.max(0, PLANETS.findIndex(p => p.id === s?.at)), where = s => { const p = PLANETS[lastAt(s)]; return `${p.name}, ${scanned(s, p)} scanned`; };       // the planet visited last
const skinOf = s => ERIS.skins[Object.hasOwn(ERIS.skins, s?.skin) ? s.skin : 'silver'];
function length(sec) { const m = Math.round(sec / 60); return m < 1 ? 'Just started' : m < 60 ? `${m} min played` : `${Math.floor(m / 60)} h ${m % 60} min played`; }
const day = ms => { const d = new Date(ms), now = new Date(), gap = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5); return gap <= 0 ? 'today' : gap === 1 ? 'yesterday' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }); };

// Buttons that erase something ask for a second press
export function twice(b, ask, run) { let sure = 0; b.onclick = () => { if (Date.now() - sure < 4000) return run(); sure = Date.now(); const back = ask(); setTimeout(() => { if (b.isConnected) back(); }, 4000); }; }
// One line in a list of saves
export function saveRow({ n, save: s }) {
  const face = el('canvas', { width: 96, height: 128 }), title = el('b', { textContent: nameOf(n) }), info = el('span', { textContent: s ? landed(s) ? where(s) : 'Waiting in orbit' : 'Empty' }), b = el('button', {}, face, el('span', {}, title, info));
  if (s) { const v = skinOf(s), tmp = el('canvas', { width: W, height: H }); draw(tmp.getContext('2d'), 'neutral', { eyes: v.Eyes, t: .1 }); face.getContext('2d').drawImage(tmp, 0, 0, 96, 128); face.style.setProperty('--shell', v.Shell); info.after(el('span', { textContent: `${length(s.played)}, ${day(s.last)}` })); }
  return { b, title, row: el('li', {}, b) };
}
// The three manual saves, as places to save into. A used one asks first.
export function saveInto(list, saves, run, off) {
  list.replaceChildren(...saves.all().filter(o => o.n !== AUTO).map(o => {
    const { b, title, row } = saveRow(o); b.disabled = o.n === off; if (!o.save) b.onclick = () => run(o.n);
    else twice(b, () => { title.textContent = `Press again to replace save ${o.n}`; b.classList.add('sure'); return () => { title.textContent = nameOf(o.n); b.classList.remove('sure'); }; }, () => run(o.n));
    return row;
  }));
}

// onScreen(name) and onPick(index) move the camera, onSlot(n) shows a save's colour and planet, onGo(planet) starts the trip down
export function makeFront({ saves, onScreen, onPick, onSlot, onGo }) {
  const home = $('#home'), slots = $('#slots'), planets = $('#planets'), all = { home, slots, planets }; let now = '', pick = 0, after = null;      // after: what to do once the last game is kept or let go

  function show(name, keep) {
    now = name; for (const n in all) all[n].hidden = n !== name;
    if (name === 'home') {
      const n = saves.latest(), s = n && saves.read(n); $('#resume').hidden = !s; $('#load').hidden = !s; $('#fresh').classList.toggle('main', !s);
      if (s) { $('#resume small').textContent = landed(s) ? `${nameOf(n)}, ${where(s)}` : `${nameOf(n)}, waiting in orbit`; } onSlot(n || 0);
    }
    if (name === 'slots') list(); if (name === 'planets') planet();
    if (name) { onScreen(name); if (!keep) (name === 'home' ? $(s0()) : name === 'planets' ? $('#launch') : slots.querySelector('li button:enabled') || slots.querySelector('.back')).focus({ preventScroll: true }); }
  }
  const s0 = () => $('#resume').hidden ? '#fresh' : '#resume';
  function list() {
    const say = (h, p) => { slots.querySelector('h2').textContent = h; const e = slots.querySelector('p'); e.textContent = p; e.hidden = !p; }, ul = slots.querySelector('ul'); $('#drop').hidden = !after;
    if (after) { say('Keep your last game?', 'It is only in the autosave, which is about to be replaced. Pick a save to keep it in, or go on without it.'); return saveInto(ul, saves, n => { saves.copy(AUTO, n); after(); }, after.from); }
    say('Load game', '');
    ul.replaceChildren(...saves.all().map(o => {
      const { b, row } = saveRow(o), n = o.n; b.disabled = !o.save; b.onclick = () => load(n);
      if (o.save) { const x = el('button', { className: 'erase', textContent: 'Delete' }); x.setAttribute('aria-label', `Delete ${nameOf(n)}`); twice(x, () => { x.textContent = 'Sure?'; x.classList.add('sure'); return () => { x.textContent = 'Delete'; x.classList.remove('sure'); }; }, () => { saves.remove(n); show(saves.latest() ? 'slots' : 'home'); }); row.append(x); }
      return row;
    }));
  }
  // The autosave is about to be replaced. If it holds the only copy of a game, offer to keep it first.
  function keep(run, from) { if (!saves.unsaved()) return run(); after = run; after.from = from; show('slots'); }
  function open() { pick = lastAt(saves.read(AUTO)); after = null; onSlot(AUTO); show('planets'); }
  function load(n, straight) {
    const run = () => { if (n !== AUTO) saves.copy(n, AUTO); const s = saves.read(AUTO), p = PLANETS[lastAt(s)]; if (straight && landed(s, p.id)) { pick = lastAt(s); onPick(pick); onGo(p); } else open(); };
    if (n === AUTO) run(); else keep(run, n);
  }

  function planet() {
    const p = PLANETS[pick], s = saves.read(AUTO) || saves.read(saves.create(AUTO)), down = p.open && landed(s, p.id), b = $('#launch'); onPick(pick);
    planets.querySelector('h2').textContent = p.name; planets.querySelector('p').textContent = p.open && p.healed(s[p.id]) ? p.done : p.text;
    const facts = []; if (p.open) facts.push(['Scanned', scanned(s, p)]); if (down) { const [what, n, all] = p.repaired(s[p.id]); facts.push([what, `${n} of ${all}`]); }
    planets.querySelector('dl').replaceChildren(...facts.flatMap(([a, c]) => [el('dt', { textContent: a }), el('dd', { textContent: c })]));
    b.textContent = !p.open ? 'Out of reach' : down ? 'Return to ERIS' : 'Launch ERIS'; b.disabled = !p.open;
    $('#prev').disabled = pick === 0; $('#next').disabled = pick === PLANETS.length - 1; [...$('#dots').children].forEach((d, i) => d.setAttribute('aria-current', i === pick));
  }
  function move(i) { i = Math.max(0, Math.min(PLANETS.length - 1, i)); if (now !== 'planets' || i === pick) return; sound.play('swoosh', { pitch: i > pick ? 1.08 : .92 }); pick = i; planet(); }
  $('#dots').append(...PLANETS.map((p, i) => { const b = el('button', { onclick: () => move(i) }, el('i')); b.setAttribute('aria-label', `Planet ${i + 1}, ${p.name}`); return b; }));

  $('#resume').onclick = () => load(saves.latest(), true);
  $('#fresh').onclick = () => keep(() => { saves.create(AUTO); open(); });
  $('#load').onclick = () => { after = null; show('slots'); };
  $('#drop').onclick = () => after();
  for (const b of document.querySelectorAll('.back')) b.onclick = () => show('home');
  $('#prev').onclick = () => move(pick - 1); $('#next').onclick = () => move(pick + 1); $('#launch').onclick = () => onGo(PLANETS[pick]);

  function key(e) {
    if (!now || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' && now !== 'home') return show('home');
    const side = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code], down = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code];
    if (now === 'planets') { if (side) { e.preventDefault(); move(pick + side); } return; }
    if (down) { e.preventDefault(); const b = [...all[now].querySelectorAll('button:enabled')].filter(x => x.offsetParent), i = b.indexOf(document.activeElement); b[i < 0 ? 0 : (i + down + b.length) % b.length]?.focus(); }
  }
  addEventListener('keydown', key);
  return { show, open, load, move, get screen() { return now; }, get pick() { return pick; }, stop: () => removeEventListener('keydown', key) };
}

// The screens before the landing: title, saves and planet select. The 3D behind them is space.js.
import ERIS from './eris.js';
import { ENTRIES, PLANETS } from './entries.js';
import { PONDS } from './level.js';
import { landed } from './save.js';

const $ = s => document.querySelector(s), { draw, W, H } = ERIS.faces;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const scanned = s => Array.isArray(s.meadow.log) ? s.meadow.log.filter(id => ENTRIES.some(e => e.id === id)).length : 0;
const skinOf = s => ERIS.skins[Object.hasOwn(ERIS.skins, s?.skin) ? s.skin : 'silver'];
function length(sec) { const m = Math.round(sec / 60); return m < 1 ? 'Just started' : m < 60 ? `${m} min played` : `${Math.floor(m / 60)} h ${m % 60} min played`; }
const day = ms => { const d = new Date(ms), now = new Date(), gap = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5); return gap <= 0 ? 'today' : gap === 1 ? 'yesterday' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }); };

// onScreen(name) and onPick(index) move the camera, onSlot(n) loads a save's colour and planet, onGo() starts the trip down
export function makeFront({ saves, onScreen, onPick, onSlot, onGo }) {
  const home = $('#home'), slots = $('#slots'), planets = $('#planets'), all = { home, slots, planets }; let now = '', slot = 0, pick = 0, mode = 'load';
  const usable = () => saves.all().filter(o => o.save);

  function show(name, keep) {
    now = name; for (const n in all) all[n].hidden = n !== name;
    if (name === 'home') {
      const n = saves.latest(), s = n && saves.read(n); $('#resume').hidden = !s; $('#load').hidden = !s; $('#fresh').classList.toggle('main', !s);
      if (s) { $('#resume small').textContent = landed(s) ? `${PLANETS[0].name}, ${scanned(s)} of ${ENTRIES.length} scanned` : 'Waiting in orbit'; } onSlot(n || 0);
    }
    if (name === 'slots') list(); if (name === 'planets') planet();
    if (name) { onScreen(name); if (!keep) (name === 'home' ? $(s0()) : name === 'planets' ? $('#launch') : slots.querySelector('li button:enabled') || slots.querySelector('.back')).focus({ preventScroll: true }); }
  }
  const s0 = () => $('#resume').hidden ? '#fresh' : '#resume';
  // Buttons that erase something ask for a second press
  function twice(b, ask, run) { let sure = 0; b.onclick = () => { if (Date.now() - sure < 4000) return run(); sure = Date.now(); const back = ask(); setTimeout(() => { if (b.isConnected) back(); }, 4000); }; }

  function list() {
    slots.querySelector('h2').textContent = mode === 'load' ? 'Load game' : 'New game'; const note = slots.querySelector('p'); note.textContent = 'All three saves are in use. Pick one to replace.'; note.hidden = mode === 'load';
    slots.querySelector('ul').replaceChildren(...saves.all().map(({ n, save: s }) => {
      const face = el('canvas', { width: 96, height: 128 }), title = el('b', { textContent: `Save ${n}` }), info = el('span', { textContent: s ? landed(s) ? `${PLANETS[0].name}, ${scanned(s)} of ${ENTRIES.length} scanned` : 'Waiting in orbit' : 'Empty' }), row = el('li', {}), b = el('button', { disabled: !s }, face, el('span', {}, title, info));
      if (s) { const v = skinOf(s), tmp = el('canvas', { width: W, height: H }); draw(tmp.getContext('2d'), 'neutral', { eyes: v.Eyes, t: .1 }); face.getContext('2d').drawImage(tmp, 0, 0, 96, 128); face.style.setProperty('--shell', v.Shell); info.after(el('span', { textContent: `${length(s.played)}, ${day(s.last)}` })); }
      row.append(b);
      if (mode === 'load') {
        b.onclick = () => open(n);
        if (s) { const x = el('button', { className: 'erase', textContent: 'Delete' }); x.setAttribute('aria-label', `Delete save ${n}`); twice(x, () => { x.textContent = 'Sure?'; x.classList.add('sure'); return () => { x.textContent = 'Delete'; x.classList.remove('sure'); }; }, () => { saves.remove(n); if (usable().length) show('slots'); else show('home'); }); row.append(x); }
      } else twice(b, () => { title.textContent = `Press again to erase save ${n}`; b.classList.add('sure'); return () => { title.textContent = `Save ${n}`; b.classList.remove('sure'); }; }, () => open(saves.create(n)));
      return row;
    }));
  }
  function open(n) { slot = n; pick = 0; onSlot(n); show('planets'); }

  function planet() {
    const p = PLANETS[pick], s = saves.read(slot) || saves.read(saves.create(slot)), down = landed(s), w = s.meadow.water, b = $('#launch'); onPick(pick);
    planets.querySelector('h2').textContent = p.name; planets.querySelector('p').textContent = w?.healed && p.done || p.text;
    const facts = p.open ? [['Scanned', `${scanned(s)} of ${ENTRIES.length}`], ...(down ? [['Ponds full', `${w?.healed ? PONDS.length : Object.values(w?.ponds || {}).filter(k => k >= 1).length} of ${PONDS.length}`]] : [])] : [];
    planets.querySelector('dl').replaceChildren(...facts.flatMap(([a, c]) => [el('dt', { textContent: a }), el('dd', { textContent: c })]));
    b.textContent = !p.open ? 'Out of reach' : down ? 'Return to ERIS' : 'Launch ERIS'; b.disabled = !p.open;
    $('#prev').disabled = pick === 0; $('#next').disabled = pick === PLANETS.length - 1; [...$('#dots').children].forEach((d, i) => d.setAttribute('aria-current', i === pick));
  }
  function move(i) { i = Math.max(0, Math.min(PLANETS.length - 1, i)); if (now !== 'planets' || i === pick) return; pick = i; planet(); }
  $('#dots').append(...PLANETS.map((p, i) => { const b = el('button', { onclick: () => move(i) }, el('i')); b.setAttribute('aria-label', `Planet ${i + 1}, ${p.name}`); return b; }));

  $('#resume').onclick = () => { slot = saves.latest(); pick = 0; if (landed(saves.read(slot))) onGo(); else open(slot); };
  $('#fresh').onclick = () => { const n = saves.empty(); if (n) return open(saves.create(n)); mode = 'new'; show('slots'); };
  $('#load').onclick = () => { mode = 'load'; show('slots'); };
  for (const b of document.querySelectorAll('.back')) b.onclick = () => show('home');
  $('#prev').onclick = () => move(pick - 1); $('#next').onclick = () => move(pick + 1); $('#launch').onclick = () => onGo();

  function key(e) {
    if (!now || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' && now !== 'home') return show('home');
    const side = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code], down = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code];
    if (now === 'planets') { if (side) { e.preventDefault(); move(pick + side); } return; }
    if (down) { e.preventDefault(); const b = [...all[now].querySelectorAll('button:enabled')].filter(x => x.offsetParent), i = b.indexOf(document.activeElement); b[i < 0 ? 0 : (i + down + b.length) % b.length]?.focus(); }
  }
  addEventListener('keydown', key);
  return { show, open, move, get slot() { return slot; }, get screen() { return now; }, get pick() { return pick; }, stop: () => removeEventListener('keydown', key) };
}

// The screens around the game: title, saves, planet select and the observatory. The 3D behind them is space.js.
import ERIS from './eris.js';
import { PLANETS } from './entries.js';
import { AUTO, domeLog, landed, nameOf } from './save.js';
import { sound } from './sound.js';

const $ = s => document.querySelector(s), { draw, W, H } = ERIS.faces;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const scanned = (s, p) => `${Array.isArray(s[p.id].log) ? p.entries.filter(e => s[p.id].log.includes(e.id)).length : 0} of ${p.entries.length}`;
const lastAt = s => Math.max(0, PLANETS.findIndex(p => p.id === s?.at)), where = s => { const p = PLANETS[lastAt(s)]; return `${p.name}, ${scanned(s, p)} scanned`; };       // the planet visited last
const total = s => PLANETS.filter(p => p.open).reduce((n, p) => n + (Array.isArray(s[p.id].log) ? p.entries.filter(e => s[p.id].log.includes(e.id)).length : 0), 0);       // on every planet together
const skinOf = s => ERIS.skins[Object.hasOwn(ERIS.skins, s?.skin) ? s.skin : 'silver'];
function length(sec) { const m = Math.round(sec / 60); return m < 1 ? 'Just started' : m < 60 ? `${m} min played` : `${Math.floor(m / 60)} h ${m % 60} min played`; }
const day = ms => { const d = new Date(ms), now = new Date(), gap = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5); return gap <= 0 ? 'today' : gap === 1 ? 'yesterday' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }); };

// Buttons that erase something ask for a second press
export function twice(b, ask, run) { let sure = 0; b.onclick = () => { if (Date.now() - sure < 4000) return run(); sure = Date.now(); const back = ask(); setTimeout(() => { if (b.isConnected) back(); }, 4000); }; }
// One line in a list of saves
export function saveRow({ n, save: s }) {
  const face = el('canvas', { width: 96, height: 128 }), title = el('b', { textContent: nameOf(n) }), info = el('span', { textContent: s ? landed(s) ? s.aboard ? `On the ship, ${total(s)} scanned` : where(s) : 'Waiting in orbit' : 'Empty' }), b = el('button', {}, face, el('span', {}, title, info));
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

// onScreen(name) and onPick(index) move the camera, onSlot(n) shows a save's colour and planet, onGo(planet) starts the trip down,
// onDomes(logs) fills the ecodomes and onLook(id) turns to something in one. onBoard(how) puts ERIS on the ship: 'wake' for the first time, 'pod' otherwise.
export function makeFront({ saves, onScreen, onPick, onSlot, onGo, onDomes, onLook, onBoard }) {
  const home = $('#home'), slots = $('#slots'), planets = $('#planets'), dome = $('#dome'), all = { home, slots, planets, dome }; let seen = '';      // seen: what is being looked at in the ecodome
  let now = '', pick = 0, after = null, direct = false;      // after: what to do once the last game is kept or let go

  function show(name, keep) {
    now = name; for (const n in all) all[n].hidden = n !== name;
    if (name === 'home') {
      const n = saves.latest(), s = n && saves.read(n); $('#resume').hidden = !s; $('#load').hidden = !s; $('#fresh').classList.toggle('main', !s); $('#visit').hidden = !s;
      if (s) { $('#resume small').textContent = landed(s) ? `${nameOf(n)}, ${s.aboard ? 'on the ship' : where(s)}` : `${nameOf(n)}, waiting in orbit`; } onSlot(n || 0);
    }
    if (name === 'slots') list(); if (name === 'planets') planet(); if (name === 'dome') { const s = saves.read(AUTO); onDomes(PLANETS.map(p => domeLog(s, p.id))); seen = ''; plaque(); }
    if (name) { onScreen(name); if (!keep) (name === 'home' ? $(s0()) : name === 'planets' ? $('#launch') : name === 'dome' ? dome.querySelector('.back') : slots.querySelector('li button:enabled') || slots.querySelector('.back')).focus({ preventScroll: true }); }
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
  // Back to the ship. direct: the ecodome was opened from the room it stands in, so that is where its back button leads.
  function board() { const s = saves.read(AUTO); onSlot(AUTO); onDomes(PLANETS.map(p => domeLog(s, p.id))); onBoard(s?.ship?.freed || landed(s) ? 'pod' : 'wake'); }
  function visit(i) { pick = i; seen = ''; direct = true; show('dome'); dome.querySelector('.back').lastChild.data = 'Ship'; }
  const leaveDome = () => { if (direct) return board(); show('planets'); };
  function open() { direct = false; dome.querySelector('.back').lastChild.data = 'Star map'; pick = lastAt(saves.read(AUTO)); after = null; onSlot(AUTO); show('planets'); }
  function load(n, straight, visit) {
    const run = () => { if (n !== AUTO) saves.copy(n, AUTO); const s = saves.read(AUTO), p = PLANETS[lastAt(s)]; if (s.aboard && !visit || !landed(s) && !visit) board(); else if (straight && landed(s, p.id)) { pick = lastAt(s); onPick(pick); onGo(p); } else { open(); if (visit) show('dome'); } };
    if (n === AUTO) run(); else keep(run, n);
  }

  function planet() {
    const p = PLANETS[pick], s = saves.read(AUTO) || saves.read(saves.create(AUTO)), down = p.open && landed(s, p.id), b = $('#launch'); onPick(pick);
    planets.querySelector('h2').textContent = p.name; planets.querySelector('p').textContent = p.open && p.healed(s[p.id]) ? p.done : p.text;
    const facts = []; if (p.open) facts.push(['Scanned', scanned(s, p)]); if (down) { const [what, n, all] = p.repaired(s[p.id]); facts.push([what, `${n} of ${all}`]); }
    planets.querySelector('dl').replaceChildren(...facts.flatMap(([a, c]) => [el('dt', { textContent: a }), el('dd', { textContent: c })]));
    b.textContent = !p.open ? 'Out of reach' : down && !s.aboard ? 'Return to ERIS' : 'Launch ERIS'; b.disabled = !p.open;
    paged(planets);
  }
  const paged = box => { box.querySelector('.prev').disabled = pick === 0; box.querySelector('.next').disabled = pick === PLANETS.length - 1; [...box.querySelector('.dots').children].forEach((d, i) => d.setAttribute('aria-current', i === pick)); };

  // The words next to an ecodome: about the whole of it, or about one thing that was tapped
  function plaque() {
    const p = PLANETS[pick], log = domeLog(saves.read(AUTO), p.id), known = log ? p.entries.filter(e => log.includes(e.id)) : [], e = known.find(k => k.id === seen), whole = !!log && known.length === p.entries.length; onPick(pick); paged(dome);
    dome.querySelector('h2').textContent = e ? e.name : p.name; dome.classList.toggle('whole', whole && !e); $('#unlook').hidden = !e;
    dome.querySelector('.kind').textContent = e ? e.kind : ''; dome.querySelector('.about').textContent = e ? e.text : !p.open ? 'ERIS cannot land here yet, so this ecodome is still packed in its pod.' : !log ? 'Still packed in its drop pod. Set up a base on this planet to open its ecodome.' : whole ? 'Complete. Everything that ERIS can scan here has a place in the dome.' : known.length ? `${known.length} of ${p.entries.length} scanned so far.` : 'Only soil so far. Everything ERIS scans here will move in.';
    dome.querySelector('dl').replaceChildren(...(log && !e ? [...new Set(p.entries.map(k => k.kind))].flatMap(k => { const of = l => l.filter(x => x.kind === k).length; return [el('dt', { textContent: k + 's' }), el('dd', { textContent: `${of(known)} of ${of(p.entries)}` })]; }) : []));
    dome.querySelector('small').textContent = !e && known.length ? `${matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click'} anything in the dome to read about it.` : '';
  }
  function look(id = '') { if (now !== 'dome' || id === seen) return; if (!id) sound.play('close'); seen = id; onLook(id); plaque(); }
  function move(i) { i = Math.max(0, Math.min(PLANETS.length - 1, i)); if (now !== 'planets' && now !== 'dome' || i === pick) return; sound.play('swoosh', { pitch: i > pick ? 1.08 : .92 }); pick = i; if (now === 'planets') return planet(); if (seen) onLook(seen = ''); plaque(); }
  for (const [box, what] of [[planets, 'Planet'], [dome, 'Ecodome']]) {
    box.querySelector('.dots').append(...PLANETS.map((p, i) => { const b = el('button', { onclick: () => move(i) }, el('i')); b.setAttribute('aria-label', `${what} ${i + 1}, ${p.name}`); return b; }));
    box.querySelector('.prev').onclick = () => move(pick - 1); box.querySelector('.next').onclick = () => move(pick + 1);
  }

  $('#resume').onclick = () => load(saves.latest(), true);
  $('#fresh').onclick = () => keep(() => { saves.create(AUTO); board(); });
  $('#load').onclick = () => { after = null; show('slots'); };
  $('#drop').onclick = () => after();
  for (const b of document.querySelectorAll('.back')) b.onclick = () => show('home');
  planets.querySelector('.back').onclick = board; $('#domes').onclick = () => show('dome'); dome.querySelector('.back').onclick = leaveDome; $('#unlook').onclick = () => look(); $('#visit').onclick = () => load(saves.latest(), false, true);
  $('#launch').onclick = () => onGo(PLANETS[pick]);

  function key(e) {
    if (!now || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' && now === 'dome') return seen ? look() : leaveDome(); if (e.code === 'Escape' && now === 'planets') return board(); if (e.code === 'Escape' && now !== 'home') return show('home');
    const side = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code], down = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code];
    if (now === 'planets') { if (side) { e.preventDefault(); move(pick + side); } return; }
    if (now === 'dome') { if (side) { e.preventDefault(); move(pick + side); } if (down) { e.preventDefault(); const p = PLANETS[pick], log = domeLog(saves.read(AUTO), p.id) || [], list = (p.entries || []).filter(k => log.includes(k.id)).map(k => k.id), i = list.indexOf(seen); if (list.length) look(list[i < 0 ? down > 0 ? 0 : list.length - 1 : (i + down + list.length) % list.length]); } return; }
    if (down) { e.preventDefault(); const b = [...all[now].querySelectorAll('button:enabled')].filter(x => x.offsetParent), i = b.indexOf(document.activeElement); b[i < 0 ? 0 : (i + down + b.length) % b.length]?.focus(); }
  }
  addEventListener('keydown', key);
  return { show, open, visit, board, load, move, look, get screen() { return now; }, get pick() { return pick; }, stop: () => removeEventListener('keydown', key) };
}

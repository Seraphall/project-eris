// The screens around the game: title, saves and planet select, and the words beside an ecodome. The 3D behind them is space.js.
import ERIS from './eris.js';
import { PLANETS } from './entries.js';
import { percent, progressOf, shipOf } from './complete.js';
import { MENDS } from './mend/rules.js';
import { AUTO, domeLog, landed, nameOf } from './save.js';
import { sound } from './sound.js';
import { makeBackup } from './backup.js';
import { binds } from './binds.js';
import { device } from './device.js';

const $ = s => document.querySelector(s), { draw, W, H } = ERIS.faces;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const scanned = (s, p) => `${Array.isArray(s[p.id].log) ? p.entries.filter(e => s[p.id].log.includes(e.id)).length : 0} of ${p.entries.length}`;
const lastAt = s => Math.max(0, PLANETS.findIndex(p => p.id === s?.at));       // the planet visited last
const soFar = s => `${total(s)} scanned, last on ${PLANETS[lastAt(s)].name}`, total = s => PLANETS.filter(p => p.open).reduce((n, p) => n + (Array.isArray(s[p.id].log) ? p.entries.filter(e => s[p.id].log.includes(e.id)).length : 0), 0);       // on every planet together
const skinOf = s => ERIS.skins[Object.hasOwn(ERIS.skins, s?.skin) ? s.skin : 'silver'];
function length(sec) { const m = Math.round(sec / 60); return m < 1 ? 'Just started' : m < 60 ? `${m} min played` : `${Math.floor(m / 60)} h ${m % 60} min played`; }
const day = ms => { const d = new Date(ms), now = new Date(), gap = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5); return gap <= 0 ? 'today' : gap === 1 ? 'yesterday' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }); };

// Buttons that erase something ask for a second press
export function twice(b, ask, run) { let sure = 0; b.onclick = () => { if (Date.now() - sure < 4000) return run(); sure = Date.now(); const back = ask(); setTimeout(() => { if (b.isConnected) back(); }, 4000); }; }
// One line in a list of saves
export function saveRow({ n, save: s }) {
  const face = el('canvas', { width: 96, height: 128 }), title = el('b', { textContent: nameOf(n) }), info = el('span', { textContent: s ? landed(s) ? soFar(s) : 'Waiting in orbit' : 'Empty' }), b = el('button', {}, face, el('span', {}, title, info));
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
// onDomes(logs) fills the ecodomes and onLook(id) turns to something in one. onBoard(how) puts ERIS on the ship: 'new' for a new game, which has a film first, 'wake' on the charging cradle when a game is taken up again, 'pod' after a planet.
export function makeFront({ saves, onScreen, onPick, onSlot, onGo, onDomes, onLook, onBoard }) {
  const home = $('#home'), slots = $('#slots'), planets = $('#planets'), dome = $('#dome'), backup = $('#backup'), getting = $('#getting'), all = { home, slots, planets, dome, backup, getting }; let seen = '';      // seen: what is being looked at in the ecodome
  let now = '', pick = 0, after = null;      // after: what to do once the last game is kept or let go

  function show(name, keep) {
    now = name; for (const n in all) all[n].hidden = n !== name;
    if (name === 'home') {
      const n = saves.latest(), s = n && saves.read(n); $('#resume').hidden = !s; $('#load').hidden = !s; $('#fresh').classList.toggle('main', !s);
      if (s) { $('#resume small').textContent = `${nameOf(n)}, ${landed(s) ? `${total(s)} scanned` : 'waiting in orbit'}`; } onSlot(n || 0);
    }
    if (name === 'slots') list(); if (name === 'backup') copies.open(); if (name === 'planets') planet(); if (name === 'dome') { const s = saves.read(AUTO); onDomes(PLANETS.map(p => domeLog(s, p.id))); seen = ''; plaque(); }
    if (name) { onScreen(name); if (!keep) (name === 'home' ? $(s0()) : name === 'planets' ? $('#launch') : name !== 'slots' ? all[name].querySelector('.back') : slots.querySelector('li button:enabled') || slots.querySelector('.back')).focus({ preventScroll: true }); }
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
  // Back to walking around the ship
  function board(how = 'pod') { const s = saves.read(AUTO); onSlot(AUTO); onDomes(PLANETS.map(p => domeLog(s, p.id))); onBoard(how); }
  // ERIS leans in to the ecodome it stands at
  function lean(i) { pick = i; onPick(i); show('dome'); }
  // The star map, on planet i or on the one visited last
  function open(i = lastAt(saves.read(AUTO))) { pick = i; after = null; onSlot(AUTO); show('planets'); }
  // Every game that is taken up again starts on the ship, with ERIS waking up on the charging cradle. Planets keep their progress.
  function load(n) { const run = () => { if (n !== AUTO) saves.copy(n, AUTO); board('wake'); }; if (n === AUTO) run(); else keep(run, n); }

  // lap: 1 when the list went on from the last planet to the first, -1 the other way
  function planet(lap = 0) {
    const p = PLANETS[pick], s = saves.read(AUTO) || saves.read(saves.create(AUTO)), down = p.open && landed(s, p.id), b = $('#launch'); onPick(pick, lap);
    planets.querySelector('h2').textContent = p.name; planets.querySelector('p').textContent = p.open && p.healed(s[p.id]) ? p.done : p.text;
    const facts = []; if (p.open) facts.push(['Scanned', scanned(s, p)]); if (down) { const [what, n, all] = p.repaired(s[p.id]); const far = progressOf(s, p.id); facts.push([what, `${n} of ${all}`], ['Animal friends', far.friends.join(' of ')], ['Old machine', far.mended ? 'Mended' : (s[p.id].log || []).includes(MENDS[p.id].id) ? 'Broken' : 'Not found yet'], ['Complete', percent(far.share)]); }
    planets.querySelector('dl').replaceChildren(...facts.flatMap(([a, c]) => [el('dt', { textContent: a }), el('dd', { textContent: c })]));
    b.textContent = !p.open ? 'Out of reach' : 'Launch ERIS'; b.disabled = !p.open;
    planets.querySelector('.back .far').textContent = percent(shipOf(s).share); planets.querySelector('.back').setAttribute('aria-label', `Back to the ship, ${percent(shipOf(s).share)} complete`); paged();
  }
  const paged = () => { [...planets.querySelector('.dots').children].forEach((d, i) => d.setAttribute('aria-current', i === pick)); };

  // The words next to an ecodome: about the whole of it, or about one thing that was tapped
  function plaque() {
    const p = PLANETS[pick], log = domeLog(saves.read(AUTO), p.id), known = log ? p.entries.filter(e => log.includes(e.id)) : [], e = known.find(k => k.id === seen), whole = !!log && known.length === p.entries.length;
    dome.querySelector('h2').textContent = e ? e.name : p.name; dome.classList.toggle('whole', whole && !e); $('#unlook').hidden = !e;
    dome.querySelector('.kind').textContent = e ? e.kind : ''; dome.querySelector('.about').textContent = e ? e.text : !p.open ? 'ERIS cannot land here yet, so this ecodome is still packed in its pod.' : !log ? 'Still packed in its drop pod. Set up a base on this planet to open its ecodome.' : whole ? 'Complete. Everything that ERIS can scan here has a place in the dome.' : known.length ? `${known.length} of ${p.entries.length} scanned so far.` : 'Only soil so far. Everything ERIS scans here will move in.';
    dome.querySelector('dl').replaceChildren(...(log && !e ? [...new Set(p.entries.map(k => k.kind))].flatMap(k => { const of = l => l.filter(x => x.kind === k).length; return [el('dt', { textContent: k + 's' }), el('dd', { textContent: `${of(known)} of ${of(p.entries)}` })]; }) : []));
    dome.querySelector('small').textContent = !e && known.length ? device.kind === 'pad' ? 'Left and right go through what is in the dome.' : `${device.kind === 'touch' ? 'Tap' : 'Click'} anything in the dome to read about it.` : '';
  }
  function look(id = '') { if (now !== 'dome' || id === seen) return; if (!id) sound.play('close'); seen = id; onLook(id); plaque(); }
  // The planets go round: one past the last is the first, and one before the first is the last
  function move(i) { if (now !== 'planets' || i === pick) return; const lap = Math.floor(i / PLANETS.length); sound.play('swoosh', { pitch: i > pick ? 1.08 : .92 }); pick = i - lap * PLANETS.length; planet(lap); }
  planets.querySelector('.dots').append(...PLANETS.map((p, i) => { const b = el('button', { onclick: () => move(i) }, el('i')); b.setAttribute('aria-label', `Planet ${i + 1}, ${p.name}`); return b; }));
  planets.querySelector('.prev').onclick = () => move(pick - 1); planets.querySelector('.next').onclick = () => move(pick + 1);

  $('#resume').onclick = () => load(saves.latest());
  $('#fresh').onclick = () => keep(() => { saves.create(AUTO); board('new'); });
  $('#load').onclick = () => { after = null; show('slots'); };
  $('#drop').onclick = () => after(); $('#copies').onclick = () => show('backup');
  const copies = makeBackup({ saves, twice, onDone: () => { after = null; show('slots'); } });
  for (const b of document.querySelectorAll('.back')) b.onclick = () => show('home');
  planets.querySelector('.back').onclick = dome.querySelector('.back').onclick = () => board(); $('#unlook').onclick = () => look();
  $('#launch').onclick = () => onGo(PLANETS[pick]);

  // Escape, or the back button of a controller: one screen back
  function back() { if (now === 'dome') return seen ? look() : board(); if (now === 'planets') return board(); if (now && now !== 'home') show('home'); }
  // A direction on the star map or at an ecodome: the next planet, or the next thing in the dome. The other screens move the highlight, see menus.js.
  function steer(way) {
    const by = way === 'left' || way === 'up' ? -1 : 1; if (now === 'planets') { if (way === 'left' || way === 'right') move(pick + by); return; } if (now !== 'dome') return;
    const p = PLANETS[pick], log = domeLog(saves.read(AUTO), p.id) || [], list = (p.entries || []).filter(k => log.includes(k.id)).map(k => k.id), i = list.indexOf(seen); if (list.length) look(list[i < 0 ? by > 0 ? 0 : list.length - 1 : (i + by + list.length) % list.length]);
  }
  function key(e) {
    if (!now || e.repeat || document.body.classList.contains('menu') || e.ctrlKey || e.metaKey || e.altKey) return; const out = e.code === 'Escape', use = now === 'dome' && binds.is(e.code, 'use');
    if (out && now !== 'home' || use) { e.stopImmediatePropagation(); if (use) board(); else back(); }       // or the ship, which takes the controls over at once, would hear it too
  }
  device.onChange(() => { if (now === 'dome') plaque(); });
  addEventListener('keydown', key);
  return { show, open, lean, board, load, move, look, steer, back, get screen() { return now; }, get pick() { return pick; }, stop: () => removeEventListener('keydown', key) };
}

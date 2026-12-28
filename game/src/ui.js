// Everything on top of the 3D view: the goal, prompts, the scan marker, the collection log and ERIS's menu.
import ERIS from './eris.js';
import { PLANETS, byId } from './entries.js';
import { BAG } from './pals.js';
import { saveInto } from './front.js';
import { percent, progressOf, shipOf } from './complete.js';
import { nursedAll } from './bay/hurts.js';
import { MENDS } from './mend/rules.js';
import { calls } from './hearing.js';
import { landed, nameOf } from './save.js';
import { device, rich } from './device.js';
import { makeFold } from './guide.js';
import { makeHold } from './tap.js';
import { makeSettings } from './settings.js';
import { sound } from './sound.js';
import { UPGRADES } from './station/rules.js';
import { GROUPS, LESSONS, pageOf as wordsOf } from './lessons.js';
import { CELL } from './battery.js';
import { makeCompass } from './compass.js';
import { satchel } from './station/satchel.js';
import { dress } from './cursor.js';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// On touch screens the interact button is round, with an icon and one word, chosen by the first word of what it does.
// The full words are still read out, and shown on wider buttons.
const PALM = 'M7.5 12V6.2a1.4 1.4 0 0 1 2.8 0V11M10.3 10.5V4.4a1.4 1.4 0 0 1 2.8 0V10.5M13.1 10.8V5.4a1.4 1.4 0 0 1 2.8 0V12M15.9 12V8a1.4 1.4 0 0 1 2.8 0V14.5A6.5 6.5 0 0 1 12.2 21C9.5 21 8 19.8 6.8 17.8L4.3 13.6a1.450 1.450 0 0 1 2.4-1.6L7.5 13';
const HEART = 'M12 20C6.5 16 3.5 12.8 3.5 9.2A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 20.5 9.2C20.5 12.8 17.5 16 12 20Z', GIFT = 'M3.5 14.5c2.5-1.3 4.5-1 6.5.5h3.5a1.5 1.5 0 0 1 0 3H10M13.5 18l5.2-2.6a1.5 1.5 0 0 1 1.5 2.6L13 21.5 3.5 20M12 11.5a3.2 3.2 0 0 0 3.2-3.2C15.2 6 12 3 12 3S8.8 6 8.8 8.3A3.2 3.2 0 0 0 12 11.5Z';
const FLAME = 'M12.6 2.5C13.4 7 19.8 9.8 19.8 17A7.8 8 0 0 1 4.2 17C4.2 13.4 6 11.8 7 9.2 8.4 10.2 8.9 11.3 9 12.6 11.4 10.3 12.8 6.7 12.6 2.5Z';
const DEEDS = {
  Set: ['Set up', 'M3.5 11.5 12 4.5l8.5 7M6 10v9.5h12V10M10 19.5v-5h4v5'], Collect: ['Collect', 'M12 3.5v9M8.3 9 12 12.7 15.7 9M4 13.5v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4'],
  Recharge: ['Charge', 'M13 3 6 13.500h5L10.500 21 18 10.500h-5.500Z'],
  Return: ['Return', 'M12 3c3 2.500 4 5.500 4 9v3H8v-3c0-3.500 1-6.500 4-9ZM8 11.500 5 15v3l3-1.500M16 11.500l3 3.500v3l-3-1.500M12 18v3'], Turn: ['Turn', 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4v5h-5'], Push: ['Push', 'M3 12h9.5M9 8l4 4-4 4M17 4.5h3.5v15H17Z'], Open: ['Open', 'M12 9.5V3M9 5.8 12 2.9l3 2.9M12 14.5V21M9 18.2l3 2.9 3-2.9M4 12h16'],
  Tune: ['Tune', 'M4 7h16M4 12h16M4 17h16M8 4.500v5M15 9.500v5M10 14.500v5'], Answer: ['Answer', 'M4 5h16v11h-9l-4.500 4v-4H4ZM8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01'], Call: ['Call', 'M4 10v4h3.500L13 18V6L7.500 10ZM16 9.500a3.500 3.500 0 0 1 0 5M18.500 7a7 7 0 0 1 0 10'], Play: ['Play', 'M4 10v4h3.500L13 18V6L7.500 10ZM16 9.500a3.500 3.500 0 0 1 0 5M18.500 7a7 7 0 0 1 0 10'], Sound: ['Play', 'M4 10v4h3.500L13 18V6L7.500 10ZM16 9.500a3.500 3.500 0 0 1 0 5M18.500 7a7 7 0 0 1 0 10'], Knock: ['Knock', PALM],
  Ring: ['Ring', 'M12 3.500v2M6.500 16.500c1.500-1.500 1.500-3.500 1.500-6a4 4 0 0 1 8 0c0 2.500 0 4.500 1.500 6ZM10.500 19.500h3'], Fit: ['Fit', 'M12 4 20 18.5H4ZM12 4v14.5'], Stand: ['Lift', 'M12 16V4.5M7.5 9 12 4.5 16.5 9M5 20h14'], Offer: ['Offer', GIFT], Pet: ['Pet', HEART], Wave: ['Wave', PALM], Say: ['Greet', PALM], Hold: ['Reach', PALM],
  Try: ['Try', 'M6 20.5v-17h12v17M3.500 20.500h17M14.500 11.500v2'], Climb: ['Board', 'M5 20.500h14M7 17V11a5 5 0 0 1 10 0v6ZM12 8.500v5M9.800 11.500 12 13.700l2.200-2.200'], Lean: ['Lean in', 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'], Read: ['Read', 'M12 6.500C10 5 7 4.500 3.500 4.700v13.600c3.500-.2 6.500.3 8.500 1.800 2-1.500 5-2 8.500-1.800V4.700C17 4.500 14 5 12 6.500Zm0 0v13.600'],
  Tend: ['Tend', 'M12 20.5V11M12 13C12 8.500 8.8 6.500 4 6.500 4 11 7 13 12 13ZM12 11c0-4.500 3-7 8-7 0 4.500-3 7-8 7ZM6.500 20.500h11'], Visit: ['Visit', 'M12 12.500c-2.600 0-4.800 2.300-4.800 4.600 0 1.800 1.300 2.700 2.700 2.400a10 10 0 0 1 4.200 0c1.400.3 2.700-.6 2.700-2.400 0-2.300-2.200-4.600-4.800-4.600ZM5 9.500v1.500M9.500 5v2M14.500 5v2M19 9.500v1.500'],
  Gather: ['Gather', 'M12 3.5v9M8.3 9 12 12.7 15.7 9M4 13.5v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4'], Plant: ['Plant', 'M12 20.5V11M12 13C12 8.500 8.8 6.500 4 6.500 4 11 7 13 12 13ZM12 11c0-4.500 3-7 8-7 0 4.500-3 7-8 7ZM6.500 20.500h11'],
  'Use the star map': ['Map', 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM3.500 12h17M12 3.500c-5 5-5 12 0 17M12 3.500c5 5 5 12 0 17'],
  Close: ['Close', 'M12 3v6.500M9 7l3 2.900L15 7M12 21v-6.500M9 17l3-2.900 3 2.900M4 12h16'], Wake: ['Wake', 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM9 11h.01M15 11h.01'], Listen: ['Listen', 'M4 10v4h3.500L13 18V6L7.500 10ZM16 9.500a3.500 3.500 0 0 1 0 5M18.500 7a7 7 0 0 1 0 10'],
  Look: ['Look', 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'], Light: ['Light', FLAME], Melt: ['Melt', FLAME], Warm: ['Warm', FLAME], Place: ['Place', 'M12 3.5v9M8.3 9 12 12.7 15.7 9M4 14.5c1 4 4 6 8 6s7-2 8-6Z'], 'Take its hand': ['Hold', PALM],
  Ask: ['Search', 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15.500 15.500 20.500 20.500'], Let: ['Dig', 'M12 3v10M8.500 9.500 12 13l3.500-3.500M3.500 18c3-3 5-3.500 8.500-3.500s5.500.5 8.500 3.500Z'], Send: ['Fetch', 'M12 16V4.500M7.500 9 12 4.500 16.500 9M5 20h14'], Pick: ['Pick up', 'M12 16V4.500M7.500 9 12 4.500 16.500 9M5 20h14'], Lay: ['Lay down', 'M12 3.500v9M8.300 9 12 12.700 15.700 9M4 16h16M6 16v4M18 16v4'],
  Use: ['Build', 'M14.500 6.500a4 4 0 0 0-5.400 4.900L3.500 17 7 20.500l5.600-5.600a4 4 0 0 0 4.900-5.400L15 12l-3-3Z'], Take: ['Take', 'M12 3.500v9M8.300 9 12 12.700 15.700 9M4 13.500v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4'],
};

let heard = false, deed = null;       // the goal box is the same one for every place, so it is only listened to once

// treats: what the satchel shows on this planet. entries: this planet's collection log. gauges: the row of meters under the goal. One that meters() leaves out is hidden. { names: { id: label }, path, colour }.
// portrait(id, known) returns a canvas picture of a log entry. isNew(id) says whether an entry has never been opened, and onOpen(id) hears when it is. onClear() hears that all of them count as opened.
// onPoint() hears that the player asks for the way, on the goal box.
// mask is ERIS's face, which the menu button copies. here is this planet's id, kit holds the upgrades, and progress() returns the game so far, shaped like a save.
// onMap(i) opens the star map, on planet i if given. It only exists aboard the ship. onLeave() goes back to the ship, or from the ship to the title.
// notes: the guide and the messages that can be read again, see notes.js. onWave() hears that a lesson was waved away, and onPart() a tap on the line that follows a tool.
export function makeUI({ notes, onWave, onPart, entries: ENTRIES, treats, gauges, store, saves, skin, onSave, onSkin, onToggle, onReset, onLeave, onMap, here, kit, progress, portrait, isNew, onOpen, onClear, onPoint, mask, zoom, onZoom, onEyes }) {
  const panels = { menu: $('#menu'), log: $('#log'), saves: $('#saves'), station: $('#station') }, state = { open: '', side: 0, bottom: 0, skin: 'silver', touch: false, auto: true }, log = new Set();
  const icon = $('#open').firstElementChild.getContext('2d'); icon.imageSmoothingQuality = 'high'; let shown = null;
  // The menu button wears the same face as ERIS, blinks included. It is only copied when the face was redrawn.
  function wear() { if (mask.drawn === shown) return; shown = mask.drawn; icon.drawImage(mask.canvas, 0, 0, icon.canvas.width, icon.canvas.height); }
  const mark = (sel, key, v) => document.querySelectorAll(sel).forEach(e => e.setAttribute('aria-pressed', e.dataset[key] === v));

  // --- ERIS's menu
  function setSkin(n) {
    if (!Object.hasOwn(ERIS.skins, n)) n = 'silver'; const v = ERIS.skins[n]; state.skin = n; onSkin(n);
    $('#skin').textContent = v.label; mark('[data-skin]', 'skin', n); dress(v);
  }
  $('#skins').replaceChildren(...Object.entries(ERIS.skins).map(([n, v]) => { const e = el('button', { className: 'dot' }); e.dataset.skin = n; e.title = v.label; e.setAttribute('aria-label', v.label); e.style.background = `radial-gradient(circle, ${v.Eyes} 0 17%, #1b1c1f 19% 44%, transparent 46%), linear-gradient(${v.Shell} 0 72%, ${v.Accent} 72%)`; e.onclick = () => setSkin(n); return e; }));
  setSkin(skin);
  // Three tabs: ERIS, the trip (the star map, when aboard the ship) and settings. The menu opens on the one used last.
  const world = PLANETS.find(p => p.id === here), TABS = { eris: 'ERIS', trip: onMap ? 'Star map' : 'Trip', settings: 'Settings' }, ids = Object.keys(TABS), tabOf = id => $(`#tab-${id}`), pageOf = id => $(`#page-${id}`); let tab = 'eris';
  function turnTo(id) {
    tab = id; if (id === 'eris') { carry(); tools(); } if (id === 'trip') trip(); panels.menu.querySelector('h1').textContent = id === 'trip' && world ? world.name : TABS[id];
    for (const t of ids) { const on = t === id; tabOf(t).setAttribute('aria-selected', on); tabOf(t).tabIndex = on ? 0 : -1; pageOf(t).hidden = !on; } pageOf(id).scrollTop = 0;
  }
  for (const id of ids) { tabOf(id).textContent = TABS[id]; tabOf(id).onclick = () => turnTo(id); }
  panels.menu.querySelector('.tabs').onkeydown = e => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (!step) return; e.preventDefault(); e.stopPropagation(); turnTo(ids[(ids.indexOf(tab) + step + ids.length) % ids.length]); tabOf(tab).focus(); };

  // Everything ERIS carries. Drawn again when that changes while the page is open.
  let held = '';
  function carry() { held = JSON.stringify(kit.bag); $('#satchel').replaceChildren(...satchel(kit.bag)); }
  function tools() {
    const row = (name, text) => el('li', {}, el('div', {}, el('b', { textContent: name }), el('p', { textContent: text }))), all = Object.keys(UPGRADES), left = all.filter(u => !kit.has(u)).length;
    $('#tools').replaceChildren(row('Scanner', 'Reads plants, animals and machines into the collection log.'), row('Battery', `${kit.battery.bars} bars. Hard landings, water above the knees, and too much cold or heat take from it. The pod at a base fills it up, and so does the cradle on the ship.`), ...all.filter(kit.has).map(u => row(UPGRADES[u].name, UPGRADES[u].made)));
    if (left) $('#tools').append(el('li', { className: 'more', textContent: `${left}${left < all.length ? ' more' : ''} ${left === 1 ? 'upgrade' : 'upgrades'} can be made at the workbench on the ship.` }));
  }
  // How far a planet has come: a bar, and with it what is repaired, scanned and befriended
  const healing = (p, s) => gauge(progressOf(s, p.id));
  function gauge({ healed, done, share }) {
    const fill = el('i'); fill.style.width = percent(share); return [el('span', { className: 'share', textContent: done ? '100% complete' : `${healed ? 'Healed, ' : ''}${percent(share)} complete` }), el('div', { className: `bar${done ? ' whole' : ''}` }, fill)];
  }
  function trip() {
    const s = progress() || {}, box = $('#world');
    if (world) {
      const [what, n, all] = world.repaired(s[here]), facts = [[what, `${n} of ${all}`], ['Scanned', `${log.size} of ${ENTRIES.length}`], ['Animal friends', progressOf(s, here).friends.join(' of ')], ...(nursedAll(s[here]) ? [['Nursed back to health', `${nursedAll(s[here])}`]] : []), ['Old machine', progressOf(s, here).mended ? 'Mended' : log.has(MENDS[here].id) ? 'Broken' : 'Not found yet']];
      return box.replaceChildren(el('p', { textContent: world.healed(s[here]) ? world.done : world.text }), ...healing(world, s), el('dl', {}, ...facts.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })])));
    }
    box.replaceChildren(...PLANETS.map((p, i) => { const b = el('button', { className: 'to' }, el('b', { textContent: p.name }), ...(landed(s, p.id) ? healing(p, s) : [el('span', { className: 'share', textContent: p.open ? 'Not visited yet' : 'Out of reach' })])); b.onclick = () => chart(i); return b; }), aboard(s));
  }
  // The ship comes after the planets, and leads to its own log
  function aboard(s) { const far = shipOf(s), b = el('button', { className: 'to' }, el('b', { textContent: 'The ship' }), ...gauge(far), el('span', { className: 'of', textContent: `Scanned ${far.scanned.join(' of ')}, mended ${far.mended.join(' of ')}` })); b.onclick = () => toggle('log', true); return b; }
  const chart = i => { toggle('', false); onMap(i); };
  $('#map').hidden = !onMap; $('#map').onclick = () => chart(); $('#leave').textContent = onMap ? 'Back to the title' : 'Return to ship'; $('#leave').className = onMap ? '' : 'main'; $('#keep')[onMap ? 'after' : 'before']($('#leave'));
  $('#leave').onclick = onLeave; $('#keep').onclick = () => toggle('saves', true);

  // Aboard the ship there is nothing to start over
  const reset = $('#reset'), ask = `Erase progress on ${world?.name}`; let sure = 0; $('#again').hidden = !world; reset.textContent = ask; reset.classList.remove('sure');
  $('#again p').textContent = `Everything done and scanned on ${world?.name} is erased from the autosave. Other planets, ERIS's upgrades and your own saves stay.`;
  reset.onclick = () => { if (Date.now() - sure < 4000) return onReset(); sure = Date.now(); reset.textContent = 'Press again to erase it'; reset.classList.add('sure'); setTimeout(() => { reset.textContent = ask; reset.classList.remove('sure'); }, 4000); };
  function save(n) { const ok = onSave(n); toggle('', false); if (ok) sound.play('saved'); if (ok) tell('Game saved', `Kept in ${nameOf(n).toLowerCase()}.`, { sec: 3, keep: false }); else tell('Not saved', 'This browser is not letting the game store anything.', { keep: false }); }

  // The controls on the Settings page are shared with the title
  const { setAuto, showZoom, showEyes } = makeSettings({ store, zoom, onZoom, onEyes, onAuto: on => { state.auto = on; } });

  // --- Panels. The world keeps running behind them.
  function measure() { const p = panels[state.open]; if (!p) return; const stage = getComputedStyle(p).getPropertyValue('--stage'); if (stage) { state.side = +stage ? p.offsetWidth * (1 - stage) : 0; state.bottom = 0; return; }       // a window in the middle of a big screen. --stage is the share of it on the left that is kept free, so ERIS stands in there
    const r = p.getBoundingClientRect(), wide = r.width >= innerWidth - 1; state.side = wide ? 0 : r.width; state.bottom = wide ? r.height : 0; }
  function toggle(name, on = state.open !== name) {
    const want = on ? name : ''; if (want === state.open) return; sound.play(want ? 'open' : 'close'); state.open = want; measure();
    for (const n in panels) { panels[n].inert = n !== want; panels[n].classList.toggle('on', n === want); }
    document.body.classList.toggle('menu', !!want); $('#open').setAttribute('aria-expanded', want === 'menu'); $('#book').setAttribute('aria-expanded', want === 'log');
    if (want === 'menu') turnTo(tab); if (want === 'log') { $('#book').classList.remove('new'); leaf('collection'); } if (want === 'saves') saveInto(panels.saves.querySelector('ul'), saves, save); onToggle(want);
    (want ? panels[want].querySelector('.done') : $('#view')).focus({ preventScroll: true });
  }
  $('#open').onclick = () => toggle('menu', true); $('#book').onclick = () => toggle('log', true); addEventListener('resize', measure);
  document.querySelectorAll('.done').forEach(b => { b.onclick = () => toggle('', false); });

  // --- Collection log
  let studies = () => null;       // studies(id) returns [topic, what was seen or ''] three times, for an animal that can be studied
  let friends = () => null;       // friends(id) returns [how many are friends, how many there are]
  const heart = on => { const s = el('i', { className: on ? 'heart on' : 'heart' }); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg>`; return s; };
  // One heart for each animal of a kind: filled for a friend, and only an outline while it is wild
  function bonds([n, all]) { const p = el('p', { className: 'friends' }, ...Array.from({ length: all }, (_, i) => heart(i < n)), el('span', { textContent: n === all ? all === 1 ? 'A friend' : `All ${all} are friends` : `${n} ${n === 1 ? 'friend' : 'friends'}, ${all - n} still wild` })); return p; }
  // Does ERIS know the call of this animal? Only said once it has the sound emitter.
  const callOf = e => !kit.has('emitter') || e.kind !== 'Animal' ? '' : !calls(e) ? 'It has no call.' : kit.knows(e.id) ? 'ERIS knows its call.' : 'ERIS hasn\'t learned its call yet. Stand close and listen.';
  function show(id) {
    const e = byId[id], known = log.has(id), box = $('#entry'); box.hidden = false;
    box.replaceChildren(portrait(id, known), el('h3', { textContent: known ? e.name : 'Not scanned yet' }), el('p', { className: 'kind', textContent: e.kind }), el('p', { textContent: known ? e.text : e.where })); const f = known && friends(id); if (f) box.append(bonds(f)); else if (known && e.kind === 'Animal') box.append(el('p', { className: 'note', textContent: 'It stays wild. Scanning it is enough.' }));
    if (known && callOf(e)) box.append(el('p', { className: 'note', textContent: callOf(e) }));
    const s = known && studies(id); if (s) box.append(el('dl', { className: 'study' }, ...s.flatMap(([topic, seen]) => [el('dt', { textContent: topic }), el('dd', { className: seen ? '' : 'none', textContent: seen || 'Not seen yet. Stand still nearby and watch it happen.' })])));
    if (getComputedStyle(box).position !== 'sticky') panels.log.scrollTo({ top: 0, behavior: 'smooth' });       // on a big screen it stays beside the list
  }
  function fill() {
    $('#entry').hidden = true; const kinds = [...new Set(ENTRIES.map(e => e.kind))], plural = k => k + 's';
    const wipe = el('button', { className: 'wipe', textContent: 'Clear all "New" tags', hidden: !ENTRIES.some(e => log.has(e.id) && isNew(e.id)) }); wipe.onclick = () => { onClear(); sound.play('tap'); wipe.hidden = true; $('#entries').querySelectorAll('.tag').forEach(t => t.remove()); panels.log.querySelector('.done').focus({ preventScroll: true }); };
    $('#entries').replaceChildren(wipe, ...kinds.flatMap(k => { const list = ENTRIES.filter(e => e.kind === k); return [
      el('h2', {}, plural(k), el('span', { textContent: `${list.filter(e => log.has(e.id)).length} of ${list.length}` })),
      el('div', { className: 'grid' }, ...list.map(e => { const known = log.has(e.id), b = el('button', { className: known ? '' : 'unknown' }, portrait(e.id, known), known ? e.name : 'Unknown'), f = known && friends(e.id); if (f) b.append(el('span', { className: f[0] === f[1] ? 'bond all' : 'bond' }, heart(f[0] > 0), `${f[0]} of ${f[1]}`)); if (known && isNew(e.id)) b.append(el('span', { className: 'tag', textContent: 'New' })); b.onclick = () => { b.querySelector('.tag')?.remove(); wipe.hidden = !$('#entries .tag'); if (known) onOpen(e.id); show(e.id); }; return b; }))]; }));
  }
  // --- The other two pages of the log: the guide, and the messages that showed up. The log always opens on the collection.
  const LEAVES = ['collection', 'guide', 'messages'], leafTab = id => $(`#tab-${id}`);
  const dot = () => leafTab('guide').classList.toggle('new', notes.fresh > 0);
  function leaf(id) {
    for (const l of LEAVES) { const on = l === id; leafTab(l).setAttribute('aria-selected', on); leafTab(l).tabIndex = on ? 0 : -1; $(`#page-${l}`).hidden = !on; }
    panels.log.scrollTop = 0; dot(); if (id === 'collection') fill(); if (id === 'guide') pages(); if (id === 'messages') messages();
  }
  function pages(open = '') {
    const rows = GROUPS.flatMap(g => { const list = LESSONS.filter(l => l.group === g && notes.has(l.id)); return !list.length ? [] : [el('h2', { textContent: g }), ...list.map(l => {
      const box = el('div', { className: 'words', hidden: l.id !== open }, ...wordsOf(l.id, device.kind).map(t => el('p', {}, rich(t)))), tag = notes.isNew(l.id) && l.id !== open ? [el('span', { className: 'tag', textContent: 'New' })] : [], b = el('button', {}, el('span', { textContent: l.title }), ...tag); b.setAttribute('aria-expanded', l.id === open); b.dataset.page = l.id;
      b.onclick = () => { box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); if (notes.open(l.id)) { b.querySelector('.tag')?.remove(); dot(); } }; return el('div', { className: 'leaf' }, b, box); })]; });
    $('#page-guide').replaceChildren(...rows, el('p', { className: 'note', textContent: rows.length ? 'More pages turn up as ERIS gets to know things.' : 'Pages turn up here as ERIS gets to know things.' })); if (open) { notes.open(open); dot(); }
  }
  // This place first, and then the others
  function messages() {
    const places = [{ id: 'ship', name: 'The ship' }, ...PLANETS].sort((a, b) => (b.id === here) - (a.id === here)), all = places.flatMap(p => { const list = notes.said(p.id); return !list.length ? [] : [el('h2', { textContent: p.name }), ...list.map(m => el('div', { className: 'said' }, el('h3', { textContent: m.t }), ...(m.k ? [el('p', { className: 'kind', textContent: m.k })] : []), ...(m.x ? [el('p', {}, rich(m.x))] : [])))]; });
    $('#page-messages').replaceChildren(...(all.length ? all : [el('p', { className: 'note', textContent: 'Messages can be read again here.' })]));
  }
  $('#ask-guide').onclick = () => consult({ greenhouse: 'grow', planter: 'grow', bay: 'bay', workshop: 'bench' }[panels.station.dataset.kind] || 'base');
  // Straight to one page of the guide. Asking for it is a way to learn it.
  function consult(id) { notes.learn(id, true); toggle('log', true); leaf('guide'); pages(id); const b = $(`#page-guide [data-page="${id}"]`); b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); }
  for (const l of LEAVES) leafTab(l).onclick = () => leaf(l);
  panels.log.querySelector('.tabs').onkeydown = e => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (!step) return; e.preventDefault(); e.stopPropagation(); const i = LEAVES.findIndex(l => !$(`#page-${l}`).hidden), to = LEAVES[(i + step + 3) % 3]; leaf(to); leafTab(to).focus(); };
  $('#book').classList.remove('new'); const count = () => { $('#book b').textContent = `${log.size}/${ENTRIES.length}`; };
  function learn(id, quiet) { const fresh = !log.has(id); log.add(id); count(); if (fresh && !quiet) $('#book').classList.add('new'); return fresh; }
  count();

  // --- The battery: a row of bars under the face, and below it how cold or hot ERIS is, while that is anything but fine
  const cells = $('#power'), row = cells.querySelector('span'), heat = cells.querySelector('b'); cells.hidden = !world; let lit = '', stung = 0;
  function power(battery, temper) {
    if (!world) cells.hidden = battery.full && !document.body.classList.contains('charging');       // aboard it only shows while there is something to fill up
    const now = `${battery.bars} ${Math.ceil(battery.left * 2)} ${Math.round(temper * 40)}`; if (now === lit) return; lit = now;
    if (row.childElementCount !== battery.bars) row.replaceChildren(...Array.from({ length: battery.bars }, () => el('i')));
    [...row.children].forEach((c, i) => c.style.setProperty('--k', Math.min(1, Math.max(0, battery.left / CELL - i)).toFixed(2))); cells.classList.toggle('low', battery.stage > 2); cells.setAttribute('aria-valuenow', Math.round(battery.share * 100));
    heat.hidden = Math.abs(temper) < .04; heat.className = temper < 0 ? 'cold' : 'hot'; heat.classList.toggle('much', Math.abs(temper) >= 1); heat.style.setProperty('--k', Math.abs(temper).toFixed(2));
  }
  // It shakes for a blow, and only blinks for a slow drain
  function sting(hard) { if (!hard && performance.now() - stung < 600) return; stung = performance.now(); cells.classList.remove('hit', 'drip'); void cells.offsetWidth; cells.classList.add(hard ? 'hit' : 'drip'); }

  // --- The compass. The ship has no north.
  const rose = $('#compass'), face = makeCompass(rose, gauges); rose.hidden = !world;

  // --- Messages
  const card = $('#card'), shut = $('#hint button').cloneNode(true); let timer = 0; shut.setAttribute('aria-label', 'Dismiss message');
  function dismiss() { if (!card.classList.contains('on')) return; clearTimeout(timer); card.classList.remove('on'); sound.play('close'); $('#view').focus({ preventScroll: true }); }
  shut.onclick = dismiss; const quiet = () => { clearTimeout(timer); card.classList.remove('on'); hint.classList.add('gone'); };
  // keep: false for what isn't worth reading again, or is kept somewhere else already. learn: the page of the guide that comes with it.
  function tell(title, text, { kind, id, sec = 7, keep = true, learn: page } = {}) {
    if (keep) notes.keep(here, title, text, kind); if (page && notes.learn(page)) $('#book').classList.add('new');
    const words = el('div', {}, el('h3', { textContent: title })); if (kind) words.append(el('p', { className: 'kind', textContent: kind })); if (text) words.append(el('p', {}, rich(text)));
    card.replaceChildren(...(id ? [portrait(id, true)] : []), words, shut); card.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => card.classList.remove('on'), sec * 1000);
  }
  let tagWide = 0, doing = '';
  // --- The guide for new players: a marker over the next objective, a glow on the button it takes, and a tick in the goal box when it is done
  const box = $('#goal'), beacon = $('#beacon'), label = beacon.querySelector('span'), arrow = beacon.querySelector('div'), press = { use: $('#use'), scan: $('#scan'), jump: $('#jump') }, free = { x0: 0, x1: 0, y0: 0, y1: 0 }; let since = 0, led = false, asked = null, tick = 0;
  box.classList.remove('lead', 'done', 'fresh'); beacon.hidden = true; for (const k in press) press[k].classList.remove('glow'); box.onanimationend = () => box.classList.remove('fresh');
  // The part of the screen that no button, card or tip covers
  function room() {
    if (since-- > 0) return free; since = 10; const w = innerWidth, h = innerHeight, side = state.touch && h < 480, up = [box, card.classList.contains('on') ? card : null, $('#book'), $('#power'), $('#compass')].map(e => e ? e.getBoundingClientRect().bottom : 0), tip = hint.classList.contains('gone') || card.classList.contains('on') ? h : hint.getBoundingClientRect().top;
    free.x0 = side ? 200 : 34; free.x1 = w - (side ? 240 : 34); free.y0 = Math.max(...up) + 30; free.y1 = Math.max(free.y0 + 20, Math.min(tip, h - (side ? 0 : state.touch ? 246 : 90)) - 44); return free;
  }
  function guide(lead, goalText, clock) {
    // A finished goal is ticked off for a moment before the next one takes its place
    if (asked === null || !led && (!lead || lead.lesson)) { text(goal, goalText); asked = goalText; } else if (goalText !== asked) { asked = goalText; tick = clock + 1.3; box.classList.add('done'); sound.play('goal'); }
    const waiting = clock < tick; if (!waiting && goal.textContent !== asked) text(goal, asked); if (!waiting && box.classList.contains('done')) { box.classList.remove('done', 'fresh'); void box.offsetWidth; box.classList.add('fresh'); }
    if (!led && lead && !lead.lesson) box.classList.add('fresh'); led = !!lead && !lead.lesson || waiting; box.classList.toggle('lead', led);
    for (const k in press) press[k].classList.toggle('glow', lead?.press === k);
    beacon.hidden = !lead || waiting || lead.busy || lead.press === 'scan' || lead.press === 'use'; if (beacon.hidden) return; const { x, y, edge, turn } = lead.spot;
    beacon.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; beacon.classList.toggle('edge', edge); arrow.style.rotate = `${turn.toFixed(2)}rad`; if (lead.press === 'jump' && !state.touch) { if (!label.firstElementChild) label.replaceChildren(rich('{jump}')); } else text(label, lead.far > 8 ? `${Math.round(lead.far)} m` : '');
  }
  const bit = $('#part'); bit.onclick = () => { onPart(); $('#view').focus({ preventScroll: true }); };
  // Folding only shows on phones, see style.css. The meters count in tenths, so that a slow trickle doesn't keep the box open.
  const fold = makeFold(); box.classList.remove('folded');
  function folding(clock, part, meters, bag) {
    const says = JSON.stringify([asked, part, meters && Object.entries(meters).map(([k, v]) => [k, Math.round(v * 10)]), Object.keys(items).map(k => bag[k] || 0)]);
    const on = fold.step(says, clock, led || box.classList.contains('fresh'), asked); if (on === box.classList.contains('folded')) return; box.classList.toggle('folded', on); since = 0;
    // The arrow only shows when there is more to see, and points up while that is open
    if (on) box.classList.toggle('more', !drops.hidden || !bagEl.hidden || !bit.hidden || goal.scrollHeight > goal.clientHeight + 1);
  }
  // A tap folds and unfolds the box, and holding it makes ERIS point. On big screens the box never folds, so there a tap points too.
  const folds = matchMedia('(max-width: 640px) and (orientation: portrait), (max-height: 480px)'), point = () => { onPoint(); $('#view').focus({ preventScroll: true }); };
  if (!heard) makeHold($('#point'), { onTap: () => deed.tap(), onHold: () => deed.hold(), onDown: on => box.classList.toggle('held', on) }); heard = true;
  deed = { tap() { if (!folds.matches) return point(); fold.turn(); $('#view').focus({ preventScroll: true }); }, hold() { navigator.vibrate?.(12); point(); } };
  const text = (node, v) => { if (node.textContent !== v) node.textContent = v; };
  const goal = $('#goal p'), drops = $('#drops'), { names: NAMES, path: DROP, colour } = gauges;
  drops.innerHTML = Object.keys(NAMES).map(p => `<span><svg viewBox="0 0 24 28" aria-hidden="true"><clipPath id="c-${p}"><rect x="0" y="28" width="24" height="28"/></clipPath><path d="${DROP}" fill="rgba(255,255,255,.16)"/><path d="${DROP}" fill="${colour}" clip-path="url(#c-${p})"/></svg>${NAMES[p]}</span>`).join('');
  const rects = Object.fromEntries(Object.keys(NAMES).map(p => [p, document.querySelector(`#c-${p} rect`)])), use = $('#use'), scan = $('#scan'), aim = $('#mark'), ring = aim.querySelector('circle'), tag = aim.querySelector('span');

  const bagEl = $('#bag'); bagEl.innerHTML = Object.entries(BAG).filter(([k]) => treats.includes(k)).map(([k, [label, c]]) => `<span data-item="${k}"><i style="background:${c}"></i>${label} <b></b></span>`).join('');
  const items = Object.fromEntries([...bagEl.children].map(e => [e.dataset.item, e]));

  const hint = $('#hint');
  let tipping = false, taught = '', noted = 0; hint.classList.remove('lesson', 'noted');
  const say = () => { hint.firstElementChild.replaceChildren(rich({ touch: 'The joystick moves ERIS. Drag anywhere else to look around, and pinch to zoom.', keys: '{up}{left}{down}{right} to move, {run} to run, {jump} to jump. Drag to look around, scroll to zoom.', pad: '{L} to move, {R} to look around, {jump} to jump, {scan} to scan, {use} to interact.' }[device.kind])); };
  // Fingers get the joystick and round buttons. Keys and controllers get labels with what to press.
  function hands() { state.touch = device.kind === 'touch'; $('#touch').hidden = !state.touch; since = 0; if (!taught && !noted) say(); } device.onChange(hands); hands(); const touch = () => device.set('touch');
  // The same place shows the line of a lesson, and for a moment that a page was added to the guide. The first tip goes before both.
  const hideHint = () => { if (tipping || !taught && !noted) hint.classList.add('gone'); tipping = false; };
  function added(title) { $('#book').classList.add('new'); if (tipping) return; taught = ''; noted = 3.5; hint.classList.remove('lesson', 'gone'); hint.classList.add('noted'); hint.firstElementChild.replaceChildren(`New in the guide: ${title.toLowerCase()}`); sound.play('goal'); }
  let ticked = 0;
  function lessonLine(line, clock) {
    const dt = Math.min(.1, Math.max(0, clock - ticked)); ticked = clock; if (tipping) return; if (noted > 0) { if ((noted -= dt) > 0) return; noted = 0; hint.classList.remove('noted'); hint.classList.add('gone'); }
    if (line === taught) return; taught = line; hint.classList.toggle('lesson', !!line); hint.classList.toggle('gone', !line); if (line) hint.firstElementChild.replaceChildren(rich(line)); since = 0;
  }
  hint.lastElementChild.onclick = () => { if (taught && !tipping) onWave(); taught = ''; noted = 0; hint.classList.remove('lesson', 'noted'); hint.classList.add('gone'); tipping = false; $('#view').focus({ preventScroll: true }); };
  return {
    get telling() { return card.classList.contains('on'); }, state, log, setFriends: f => { friends = f; }, setStudies: f => { studies = f; }, setAuto, learn, tell, power, sting, face, toggle, touch, setSkin, hideHint, dismiss, quiet,
    // How to move and look: shown once, on the first landing on this device
    showZoom, showEyes,
    firstHint() { if (!notes.tip('tip')) return; say(); tipping = true; hint.classList.remove('gone'); }, get hinting() { return tipping || noted > 0; }, added, consult,
    // Once per frame
    room, refresh({ clock, lesson, part, lead, goalText, meters, bag, useText, target, ready, barred, locked, busy, name, at }) {
      wear(); if (state.open === 'menu' && tab === 'eris' && JSON.stringify(kit.bag) !== held) carry(); guide(lead, goalText, clock); lessonLine(lesson, clock); if (bit.hidden !== !part) bit.hidden = !part; text(bit.firstElementChild, part); drops.hidden = !meters; if (meters) for (const p in NAMES) { const none = !(p in meters), box = rects[p].closest('span'); if (box.hidden !== none) box.hidden = none; if (none) continue; const y = (26 - meters[p] * 24).toFixed(1); if (rects[p].getAttribute('y') !== y) rects[p].setAttribute('y', y); }
      bagEl.hidden = !Object.keys(items).some(k => bag[k]); for (const k in items) { items[k].hidden = !bag[k]; text(items[k].lastElementChild, String(bag[k])); }
      folding(clock, part, meters, bag);
      use.hidden = !useText; if (useText && useText !== doing) { doing = useText; const first = useText.split(' ')[0], [word, icon] = DEEDS[useText] || DEEDS[first] || [first, PALM]; use.setAttribute('aria-label', useText); use.lastElementChild.textContent = useText; use.querySelector('small').textContent = word; use.querySelector(':scope > svg path').setAttribute('d', icon); } scan.hidden = !target || !ready; scan.classList.toggle('barred', !!barred);
      aim.hidden = !target || !at; if (!aim.hidden) { aim.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px)`; aim.classList.toggle('busy', busy > 0); aim.classList.toggle('locked', locked); aim.classList.toggle('pop', locked); aim.classList.toggle('known', !!name && !busy); ring.style.strokeDasharray = `${(busy * 100).toFixed(1)} 100`; 
        if (tag.textContent !== (name || '')) { tag.textContent = name || ''; tagWide = tag.offsetWidth / 2 + 10; }
        tag.style.translate = `calc(-50% + ${(Math.max(Math.min(at[0], innerWidth - tagWide), tagWide) - at[0]).toFixed(1)}px) 4px`;       // keep the words on screen
        // The words give way when they would run under the interact button
        const u = useText && state.touch && name ? use.getBoundingClientRect() : null, mid = Math.max(Math.min(at[0], innerWidth - tagWide), tagWide);
        tag.style.opacity = u && at[1] + 64 > u.top && at[1] + 38 < u.bottom && mid + tagWide > u.left && mid - tagWide < u.right ? 0 : 1;
      }
    },
  };
}

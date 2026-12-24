// Everything on top of the 3D view: the goal, prompts, the scan marker, the collection log and ERIS's menu.
import ERIS from './eris.js';
import { ENTRIES, byId } from './entries.js';
import { BAG } from './pals.js';
import { saveInto } from './front.js';
import { nameOf } from './save.js';

const $ = s => document.querySelector(s), { FACES, draw, W, H } = ERIS.faces;
const POSES = { '': 'Auto', proud: 'Proud', point: 'Point', reach: 'Reach out', sit: 'Sit' };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// portrait(id, known) returns a canvas picture of a log entry
export function makeUI({ store, saves, skin, onSave, onSkin, onToggle, onReset, onLeave, portrait }) {
  const panels = { menu: $('#menu'), log: $('#log'), saves: $('#saves') }, state = { open: '', side: 0, bottom: 0, face: '', pose: '', skin: 'silver', touch: false, auto: store.get('eris.auto') !== 'off' }, log = new Set();
  const icon = $('#open').firstElementChild.getContext('2d'), tmp = Object.assign(document.createElement('canvas'), { width: W, height: H }), tc = tmp.getContext('2d');
  const mark = (sel, key, v) => document.querySelectorAll(sel).forEach(e => e.setAttribute('aria-pressed', e.dataset[key] === v));
  const make = (key, v, label) => { const e = el('button'); e.dataset[key] = v; if (label) e.append(label); return e; };

  // --- ERIS's menu
  function setFace(f) { state.face = f; mark('[data-face]', 'face', f); }
  function setPose(p) { if (state.pose === p) return; state.pose = p; mark('[data-pose]', 'pose', p); }
  function setSkin(n) {
    if (!Object.hasOwn(ERIS.skins, n)) n = 'silver'; const v = ERIS.skins[n]; state.skin = n; onSkin(n);
    $('#skin').textContent = v.label; mark('[data-skin]', 'skin', n); document.documentElement.style.setProperty('--eye', v.Eyes);
    document.querySelectorAll('[data-face] canvas').forEach(c => { draw(tc, c.parentNode.dataset.face || 'neutral', { t: .1, eyes: v.Eyes, alert: v.Alert }); c.getContext('2d').drawImage(tmp, 0, 0, c.width, c.height); });
    draw(tc, 'neutral', { eyes: v.Eyes }); icon.drawImage(tmp, 0, 0, 128, 170);
  }
  $('#faces').append(...['', ...Object.keys(FACES)].map(f => { const c = el('canvas', { width: 80, height: 106 }), e = make('face', f); if (f) e.append(c); e.append(f ? FACES[f].label : 'Auto'); e.onclick = () => setFace(f); return e; }));
  $('#poses').append(...Object.entries(POSES).map(([p, label]) => { const e = make('pose', p, label); e.onclick = () => setPose(p); return e; }));
  $('#skins').append(...Object.entries(ERIS.skins).map(([n, v]) => { const e = make('skin', n); e.className = 'dot'; e.title = v.label; e.setAttribute('aria-label', v.label); e.style.background = `radial-gradient(circle, ${v.Eyes} 0 17%, #1b1c1f 19% 44%, transparent 46%), linear-gradient(${v.Shell} 0 72%, ${v.Accent} 72%)`; e.onclick = () => setSkin(n); return e; }));
  setFace(''); mark('[data-pose]', 'pose', ''); setSkin(skin);
  const reset = $('#reset'); let sure = 0;
  reset.onclick = () => { if (Date.now() - sure < 4000) return onReset(); sure = Date.now(); reset.textContent = 'Tap again to erase this planet'; setTimeout(() => { reset.textContent = 'Start over'; }, 4000); };

  $('#leave').onclick = onLeave; $('#keep').onclick = () => toggle('saves', true);
  function save(n) { const ok = onSave(n); toggle('', false); if (ok) tell('Game saved', `Kept in ${nameOf(n).toLowerCase()}.`, { sec: 3 }); else tell('Not saved', 'This browser is not letting the game store anything.'); }

  const auto = $('#auto'), setAuto = on => { state.auto = on; auto.setAttribute('aria-checked', on); store.set('eris.auto', on ? 'on' : 'off'); };
  auto.onclick = () => setAuto(!state.auto); setAuto(state.auto);

  // --- Panels. The world keeps running behind them.
  function measure() { const p = panels[state.open]; if (!p) return; const r = p.getBoundingClientRect(), wide = r.width >= innerWidth - 1; state.side = wide ? 0 : r.width; state.bottom = wide ? r.height : 0; }
  function toggle(name, on = state.open !== name) {
    const want = on ? name : ''; if (want === state.open) return; state.open = want; measure();
    for (const n in panels) { panels[n].inert = n !== want; panels[n].classList.toggle('on', n === want); }
    document.body.classList.toggle('menu', !!want); $('#open').setAttribute('aria-expanded', want === 'menu'); $('#book').setAttribute('aria-expanded', want === 'log');
    if (want === 'log') { $('#book').classList.remove('new'); fill(); } if (want === 'saves') saveInto(panels.saves.querySelector('ul'), saves, save); onToggle(want);
    (want ? panels[want].querySelector('.done') : $('#view')).focus({ preventScroll: true });
  }
  $('#open').onclick = () => toggle('menu', true); $('#book').onclick = () => toggle('log', true); addEventListener('resize', measure);
  document.querySelectorAll('.done').forEach(b => { b.onclick = () => toggle('', false); });

  // --- Collection log
  let friends = () => null;       // friends(id) returns [how many are friends, how many there are]
  function show(id) {
    const e = byId[id], known = log.has(id), box = $('#entry'); box.hidden = false;
    box.replaceChildren(portrait(id, known), el('h3', { textContent: known ? e.name : 'Not scanned yet' }), el('p', { className: 'kind', textContent: e.kind }), el('p', { textContent: known ? e.text : e.where })); const f = known && friends(id); if (f) box.append(el('p', { className: 'friends', textContent: `Friends with ERIS: ${f[0]} of ${f[1]}` }));
    panels.log.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function fill() {
    $('#entry').hidden = true; const kinds = [...new Set(ENTRIES.map(e => e.kind))], plural = k => k + 's';
    $('#entries').replaceChildren(...kinds.flatMap(k => { const list = ENTRIES.filter(e => e.kind === k); return [
      el('h2', {}, plural(k), el('span', { textContent: `${list.filter(e => log.has(e.id)).length} of ${list.length}` })),
      el('div', { className: 'grid' }, ...list.map(e => { const known = log.has(e.id), b = el('button', { className: known ? '' : 'unknown' }, portrait(e.id, known), known ? e.name : 'Unknown'); b.onclick = () => show(e.id); return b; }))]; }));
  }
  const count = () => { $('#book b').textContent = `${log.size}/${ENTRIES.length}`; };
  function learn(id, quiet) { const fresh = !log.has(id); log.add(id); count(); if (fresh && !quiet) $('#book').classList.add('new'); return fresh; }
  count();

  // --- Messages
  const card = $('#card'); let timer = 0;
  function tell(title, text, { kind, id, sec = 7 } = {}) {
    const words = el('div', {}, el('h3', { textContent: title })); if (kind) words.append(el('p', { className: 'kind', textContent: kind })); words.append(el('p', { textContent: text }));
    card.replaceChildren(...(id ? [portrait(id, true)] : []), words); card.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => card.classList.remove('on'), sec * 1000);
  }
  let tagWide = 0;
  const text = (node, v) => { if (node.textContent !== v) node.textContent = v; };
  const goal = $('#goal p'), drops = $('#drops'), NAMES = { east: 'East', west: 'West', south: 'South' }, DROP = 'M12 2C8 8 4 12.5 4 18a8 8 0 0 0 16 0C20 12.5 16 8 12 2Z';
  drops.innerHTML = Object.keys(NAMES).map(p => `<span><svg viewBox="0 0 24 28" aria-hidden="true"><clipPath id="c-${p}"><rect x="0" y="28" width="24" height="28"/></clipPath><path d="${DROP}" fill="rgba(255,255,255,.16)"/><path d="${DROP}" fill="#6fd8e0" clip-path="url(#c-${p})"/></svg>${NAMES[p]}</span>`).join('');
  const rects = Object.fromEntries(Object.keys(NAMES).map(p => [p, document.querySelector(`#c-${p} rect`)])), use = $('#use'), scan = $('#scan'), aim = $('#mark'), ring = aim.querySelector('circle'), tag = aim.querySelector('span');

  const bagEl = $('#bag'); bagEl.innerHTML = Object.entries(BAG).map(([k, [label, c]]) => `<span data-item="${k}"><i style="background:${c}"></i>${label} <b></b></span>`).join('');
  const items = Object.fromEntries([...bagEl.children].map(e => [e.dataset.item, e]));

  const hint = $('#hint');
  const say = () => { hint.firstElementChild.textContent = state.touch ? 'The joystick moves ERIS. Drag anywhere else to look around.' : 'WASD to move, Shift to run, Space to jump. Drag to look around.'; };
  function touch() { if (state.touch) return; state.touch = true; document.body.classList.add('touch'); $('#touch').hidden = false; say(); }
  if (matchMedia('(pointer: coarse)').matches) touch(); else say();
  const hideHint = () => hint.classList.add('gone');
  hint.lastElementChild.onclick = () => { hideHint(); $('#view').focus({ preventScroll: true }); };
  return {
    state, log, setFriends: f => { friends = f; }, setAuto, learn, tell, toggle, touch, setPose, setFace, setSkin, hideHint,
    // How to move and look: shown once, on the first landing on this device
    firstHint() { if (store.get('eris.tip')) return; store.set('eris.tip', 'seen'); hint.classList.remove('gone'); },
    // Once per frame
    refresh({ goalText, ponds, bag, useText, target, ready, locked, busy, name, at }) {
      text(goal, goalText); drops.hidden = !ponds; if (ponds) for (const p in ponds) { const y = (26 - ponds[p] * 24).toFixed(1); if (rects[p].getAttribute('y') !== y) rects[p].setAttribute('y', y); }
      bagEl.hidden = !Object.values(bag).some(Boolean); for (const k in items) { items[k].hidden = !bag[k]; text(items[k].lastElementChild, String(bag[k])); }
      use.hidden = !useText; if (useText) text(use.lastElementChild, useText); scan.hidden = !target || !ready;
      aim.hidden = !target || !at; if (!aim.hidden) { aim.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px)`; aim.classList.toggle('busy', busy > 0); aim.classList.toggle('locked', locked); aim.classList.toggle('pop', locked); aim.classList.toggle('known', !!name && !busy); ring.style.strokeDasharray = `${(busy * 100).toFixed(1)} 100`; 
        if (tag.textContent !== (name || '')) { tag.textContent = name || ''; tagWide = tag.offsetWidth / 2 + 10; }
        tag.style.translate = `calc(-50% + ${(Math.max(Math.min(at[0], innerWidth - tagWide), tagWide) - at[0]).toFixed(1)}px) 4px`;       // keep the words on screen
        // The big interact button says the same thing, so the words give way when they would run under it
        const u = useText && state.touch && name ? use.getBoundingClientRect() : null, mid = Math.max(Math.min(at[0], innerWidth - tagWide), tagWide);
        tag.style.opacity = u && at[1] + 64 > u.top && at[1] + 38 < u.bottom && mid + tagWide > u.left && mid - tagWide < u.right ? 0 : 1;
      }
    },
  };
}

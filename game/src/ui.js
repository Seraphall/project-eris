// The menu for ERIS's expression, pose and colour, and the on-screen hint.
import ERIS from './eris.js';

const $ = s => document.querySelector(s), { FACES, draw, W, H } = ERIS.faces;
const POSES = { '': 'Auto', proud: 'Proud', point: 'Point', reach: 'Reach out', sit: 'Sit' };
const save = { get() { try { return localStorage.getItem('eris.skin'); } catch { return null; } }, set(v) { try { localStorage.setItem('eris.skin', v); } catch { /* private mode */ } } };

export function makeUI({ onSkin, onToggle }) {
  const menu = $('#menu'), open = $('#open'), state = { open: false, side: 0, bottom: 0, face: '', pose: '', skin: 'silver', touch: false };
  const icon = open.firstElementChild.getContext('2d'), tmp = Object.assign(document.createElement('canvas'), { width: W, height: H }), tc = tmp.getContext('2d');
  const mark = (sel, key, v) => document.querySelectorAll(sel).forEach(e => e.setAttribute('aria-pressed', e.dataset[key] === v));
  const make = (key, v, label) => { const e = document.createElement('button'); e.dataset[key] = v; if (label) e.append(label); return e; };

  function setFace(f) { state.face = f; mark('[data-face]', 'face', f); }
  function setPose(p) { if (state.pose === p) return; state.pose = p; mark('[data-pose]', 'pose', p); }
  function setSkin(n) {
    if (!Object.hasOwn(ERIS.skins, n)) n = 'silver'; const v = ERIS.skins[n]; state.skin = n; onSkin(n); save.set(n);
    $('#skin').textContent = v.label; mark('[data-skin]', 'skin', n); document.documentElement.style.setProperty('--eye', v.Eyes);
    document.querySelectorAll('[data-face] canvas').forEach(c => { draw(tc, c.parentNode.dataset.face || 'neutral', { t: .1, eyes: v.Eyes, alert: v.Alert }); c.getContext('2d').drawImage(tmp, 0, 0, c.width, c.height); });
    draw(tc, 'neutral', { eyes: v.Eyes }); icon.drawImage(tmp, 0, 0, 128, 170);
  }
  function measure() { const r = menu.getBoundingClientRect(), wide = r.width >= innerWidth - 1; state.side = wide ? 0 : r.width; state.bottom = wide ? r.height : 0; }
  function toggle(on = !state.open) {
    if (on === state.open) return; state.open = on; measure(); menu.inert = !on; menu.classList.toggle('on', on); document.body.classList.toggle('menu', on); open.setAttribute('aria-expanded', on); onToggle(on);
    if (on) $('#close').focus({ preventScroll: true }); else $('#view').focus({ preventScroll: true });
  }
  $('#faces').append(...['', ...Object.keys(FACES)].map(f => { const c = Object.assign(document.createElement('canvas'), { width: 80, height: 106 }), e = make('face', f); if (f) e.append(c); e.append(f ? FACES[f].label : 'Auto'); e.onclick = () => setFace(f); return e; }));
  $('#poses').append(...Object.entries(POSES).map(([p, label]) => { const e = make('pose', p, label); e.onclick = () => setPose(p); return e; }));
  $('#skins').append(...Object.entries(ERIS.skins).map(([n, v]) => { const e = make('skin', n); e.className = 'dot'; e.title = v.label; e.setAttribute('aria-label', v.label); e.style.background = `radial-gradient(circle, ${v.Eyes} 0 17%, #1b1c1f 19% 44%, transparent 46%), linear-gradient(${v.Shell} 0 72%, ${v.Accent} 72%)`; e.onclick = () => setSkin(n); return e; }));
  open.onclick = () => toggle(true); $('#close').onclick = () => toggle(false); addEventListener('resize', measure);
  setFace(''); mark('[data-pose]', 'pose', ''); setSkin(save.get() || 'silver');

  const hint = $('#hint');
  const say = () => { hint.textContent = state.touch ? 'Left thumb moves ERIS. Drag on the right to look around.' : 'WASD to move, Shift to run, Space to jump. Drag to look around.'; };
  function touch() { if (state.touch) return; state.touch = true; document.body.classList.add('touch'); $('#touch').hidden = false; say(); }
  if (matchMedia('(pointer: coarse)').matches) touch(); else say();
  return { state, toggle, touch, setPose, setFace, setSkin, hideHint: () => hint.classList.add('gone') };
}

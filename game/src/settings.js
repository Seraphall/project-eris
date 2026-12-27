// The Settings page of ERIS's menu. It is the same page everywhere: a tab while playing, and a panel of its own on the title.
import { sound } from './sound.js';
import { chosen, speed } from './thrift.js';

const $ = s => document.querySelector(s);
const AXIS = /^(Arrow|Page|Home|End)/, quiet = e => { if (AXIS.test(e.code)) e.stopPropagation(); };       // those keys move the slider, not ERIS or the title's buttons

const NOTES = { cool: 'Fewer frames and a slightly softer picture. The phone stays coolest and its battery lasts longest.', balanced: 'Smooth while you move, and calmer while you stand still or read.', smooth: 'As many frames as the screen can show. This makes a phone warmest.' };
let watch = 0;

// Connects the controls to what is kept on the device. zoom is 0 to 1. The title calls this first, and then every place that is played, which takes the controls over.
export function makeSettings({ store, zoom, onAuto = () => {}, onZoom = () => {}, onEyes = () => {} }) {
  const auto = $('#auto'), s = { auto: true, setAuto(on) { s.auto = on; auto.setAttribute('aria-checked', on); store.set('eris.auto', on ? 'on' : 'off'); onAuto(on); }, showZoom, showEyes };
  auto.onclick = () => s.setAuto(!s.auto); s.setAuto(store.get('eris.auto') !== 'off');

  const learn = $('#lessons'), teach = on => { learn.setAttribute('aria-checked', on); store.set('eris.lessons', on ? 'on' : 'off'); }; learn.onclick = () => teach(learn.getAttribute('aria-checked') !== 'true'); teach(store.get('eris.lessons') !== 'off');

  // How the picture is drawn: see MODES in thrift.js. The line under it says what the screen can do and what it last got, so a phone that can't keep up shows.
  const draws = [...document.querySelectorAll('#drawing button')], line = $('#frames'), pick = m => { speed.mode = m; speed.shown = 0; line.textContent = ''; for (const b of draws) b.setAttribute('aria-pressed', b.value === m); $('#drawing-note').textContent = NOTES[m]; };
  for (const b of draws) b.onclick = () => { pick(b.value); store.set('eris.drawing', b.value); }; pick(chosen(store, matchMedia('(pointer: coarse)').matches));
  clearInterval(watch); watch = setInterval(() => { if (line.offsetParent) line.textContent = speed.screen ? `This screen can show ${speed.screen} frames a second.${speed.shown ? ` The game last drew ${speed.shown} while playing.` : ''}` : ''; }, 1000);

  const levels = { effects: $('#volume'), music: $('#music') }; levels.effects.onchange = () => sound.chirp('happy');
  for (const k in levels) { const e = levels[k]; e.oninput = () => sound.setVolume(k, e.value / 100); e.onkeydown = quiet; }
  sound.onVolume(v => { for (const k in levels) { const e = levels[k]; if (Math.round(v[k] * 100) !== +e.value) e.value = Math.round(v[k] * 100); e.style.setProperty('--full', `${v[k] * 100}%`); } });

  // Zoom is kept once it has been still for a moment, because a pinch changes it many times a second
  const lens = $('#zoom'), drawZoom = k => { lens.value = Math.round(k * 100); lens.style.setProperty('--full', `${k * 100}%`); }; let keepZoom = 0;
  function showZoom(k) { drawZoom(k); clearTimeout(keepZoom); keepZoom = setTimeout(() => store.set('eris.zoom', k.toFixed(3)), 300); }
  lens.oninput = () => { const k = lens.value / 100; onZoom(k); showZoom(k); }; lens.onkeydown = quiet; drawZoom(zoom);
  // Looking through ERIS's eyes. showEyes() only shows and keeps it, for when zooming did it.
  const eyes = $('#eyes'); function showEyes(on) { eyes.setAttribute('aria-checked', on); store.set('eris.eyes', on ? 'on' : 'off'); } eyes.onclick = () => { const on = eyes.getAttribute('aria-checked') !== 'true'; showEyes(on); onEyes(on); }; showEyes(store.get('eris.eyes') === 'on');
  return s;
}

// Settings on the title: the menu's panel without its tabs. ui.js takes the panel over once ERIS is on the ship.
export function makeTitleSettings({ button, store, zoom }) {
  const panel = $('#menu'), front = $('#front'), done = panel.querySelector('.done'), name = panel.getAttribute('aria-label'); let on = false; makeSettings({ store, zoom });
  function toggle(want) {
    if (want === on) return; on = want; sound.play(on ? 'open' : 'close'); button.setAttribute('aria-expanded', on); document.body.classList.toggle('menu', on); panel.classList.toggle('on', on); panel.inert = !on; front.inert = on;
    if (on) {
      panel.setAttribute('aria-label', 'Settings'); panel.querySelector('h1').textContent = 'Settings'; for (const p of panel.querySelectorAll('.page')) p.hidden = p.id !== 'page-settings'; $('#page-settings').scrollTop = 0; $('#again').hidden = true;
    } else panel.setAttribute('aria-label', name);
    (on ? done : button).focus({ preventScroll: true });
  }
  button.onclick = () => toggle(true); done.onclick = () => toggle(false);
  addEventListener('keydown', e => { if (on && e.code === 'Escape') { e.stopImmediatePropagation(); toggle(false); } }, true);
}

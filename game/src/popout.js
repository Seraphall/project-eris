// One entry of the collection log or the archive, in a window of its own over the panel it was picked in. The panel waits underneath, and stays where it was scrolled to.
import { sound } from './sound.js';

const $ = s => document.querySelector(s);
let from = null, under = null, wired = false;       // from: the button that had the focus. under: the panel below
export const popped = () => !$('#pop').hidden;

export function popOut(name, ...kids) {
  const pop = $('#pop'), box = $('#entry'), shut = box.querySelector('button');
  if (!wired) {
    wired = true; shut.onclick = () => popIn(); pop.onclick = e => { if (e.target === pop) popIn(); };
    addEventListener('keydown', e => { if (e.code !== 'Escape' || !popped()) return; e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) popIn(); }, true);       // before Escape closes the panel
  }
  from = document.activeElement; under = $('.panel.on'); if (under) under.inert = true;
  $('#entry-name').textContent = name; box.lastElementChild.replaceChildren(...kids); pop.hidden = false; box.scrollTop = 0; sound.play('open'); shut.focus({ preventScroll: true });
}
// gone: the panel below closes as well, and sees to the focus and the sound by itself
export function popIn(gone = false) {
  if (!popped()) return; $('#pop').hidden = true; if (under && !gone) under.inert = false; under = null;
  if (!gone) { sound.play('close'); if (from?.isConnected) from.focus({ preventScroll: true }); } from = null;
}

// The Controls page, inside Settings: which key and which controller button does what, and how looking around feels. The rules for changing them are in binds.js.
import { ACTIONS, SLOTS, binds } from './binds.js';
import { device } from './device.js';
import { dpadGlyph, keyGlyph, keyName, padGlyph, padName, stickGlyph } from './glyphs.js';
import { sound } from './sound.js';

const $ = s => document.querySelector(s), WAIT = 5;       // seconds to press something before it is called off
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// pad is the controller from pad.js. Call this before anything else that listens for keys, because a key that is being picked should do nothing else.
export function makeControls({ pad }) {
  const panel = $('#menu'), page = $('#page-controls'), list = $('#binds'), say = $('#binds-say'), tabs = { keys: $('#tab-keys'), pad: $('#tab-pad') }, c = { shown: false, enter, close, leave }; let kind = 'keys', wait = null, eaten = '';
  const shown = v => kind === 'pad' ? padGlyph(v, device.family) : keyGlyph(v), named = v => kind === 'pad' ? padName(v, device.family) : keyName(v), tell = (t = '') => { say.textContent = t; };
  function cap(v) { const k = el('kbd'), art = v !== undefined && shown(v); if (art) { k.className = 'art'; k.innerHTML = art; } else k.textContent = v === undefined ? '' : named(v); return k; }
  function draw() {
    if (!c.shown) return; const at = document.activeElement?.dataset?.bind;
    for (const k in tabs) { tabs[k].setAttribute('aria-selected', k === kind); tabs[k].tabIndex = k === kind ? 0 : -1; }
    $('#binds-about').textContent = kind === 'keys' ? `Drag to look around, or click empty ground to lock the mouse.${binds.of('keys', 'mouse').length ? ` ${binds.of('keys', 'mouse').map(keyName).join(' or ')} frees it again.` : ' Escape frees it again.'} Click something to target it. Escape closes messages and opens the menu, and that stays so.` : pad.connected ? 'Put the circle in the middle on something to scan or use it. In menus, the D-pad and the two buttons for picking and going back stay as they are.' : 'Connect a controller and press any button on it.';
    const fixed = (name, art, words) => el('li', {}, el('span', { textContent: name }), el('span', { className: 'how', innerHTML: `<kbd class="art">${art}</kbd>${words}` })), [l, r] = binds.feel.swap ? 'RL' : 'LR';
    list.replaceChildren(...(kind === 'pad' ? [fixed('Move', stickGlyph(l), 'further to run'), fixed('Look', stickGlyph(r), ''), fixed('Menus', dpadGlyph(), 'or the stick')] : []), ...Object.entries(ACTIONS).filter(([, a]) => kind === 'keys' ? !a.fixed : 'pad' in a).map(([a, { name }]) => {
      const have = binds.of(kind, a), n = kind === 'pad' ? 1 : SLOTS;
      return el('li', {}, el('span', { textContent: name }), el('span', { className: 'slots' }, ...Array.from({ length: n }, (_, i) => {
        const v = have[i], b = el('button', { className: v === undefined ? 'slot none' : 'slot' }, v === undefined ? '' : cap(v)); b.dataset.bind = `${a} ${i}`; b.setAttribute('aria-label', `${name}: ${v === undefined ? 'nothing yet' : named(v)}. Change`); b.onclick = () => listen(a, i, b); return b;
      })));
    }));
    if (at) list.querySelector(`[data-bind="${at}"]`)?.focus({ preventScroll: true });
    $('#look').value = binds.feel.speed * 100; $('#look').style.setProperty('--full', `${(binds.feel.speed - .4) / 1.6 * 100}%`); $('#invert').setAttribute('aria-checked', binds.feel.invert); $('#swap').setAttribute('aria-checked', binds.feel.swap); $('#swap').hidden = kind !== 'pad';
  }
  function turn(k) { stop(); kind = k; tell(); draw(); }

  // --- Picking a new key or button
  function listen(a, slot, b) { stop(); tell(kind === 'keys' ? 'Press a key or a mouse button. Escape leaves it as it is.' : 'Press a button on the controller, or wait to leave it as it is.'); b.classList.add('wait'); b.textContent = 'Press'; wait = { a, slot, timer: setTimeout(() => { stop(); tell('Nothing changed.'); }, WAIT * 1000) }; if (kind === 'pad') pad.capture = got; }
  function stop() { if (!wait) return; clearTimeout(wait.timer); wait = null; pad.capture = null; draw(); }
  function got(v) {
    const { a, slot } = wait, r = binds.set(kind, a, slot, v), other = ACTIONS[r.other]?.name; stop();
    tell(!r.ok ? other ? `${named(v)} is all that ${other} has. Give that something else first.` : `${named(v)} can't be used.` : r.other ? r.swapped ? `${named(v)} was ${other}. The two have swapped.` : `${named(v)} was ${other}, and is now ${ACTIONS[a].name}.` : `${ACTIONS[a].name} is now ${named(v)}.`); sound.play(r.ok ? 'confirm' : 'cancel');
  }
  const halt = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  addEventListener('keydown', e => {
    if (wait) { halt(e); if (e.repeat) return; eaten = e.code; if (e.code === 'Escape') { stop(); tell('Nothing changed.'); } else if (kind === 'keys') got(e.code); return; }
    if (c.shown && e.code === 'Escape') { halt(e); close(); }
  }, true);
  addEventListener('keyup', e => { if (e.code === eaten) { eaten = ''; halt(e); } }, true);       // or the browser would press the button that has the focus
  addEventListener('mousedown', e => { if (!wait) return; if (e.button && kind === 'keys') { halt(e); got(`Mouse${e.button}`); } else if (!e.button && !e.target.closest?.('.slot')) { stop(); tell('Nothing changed.'); } }, true);
  for (const n of ['mouseup', 'auxclick', 'contextmenu']) addEventListener(n, e => { if (c.shown && (e.button || n === 'contextmenu')) e.preventDefault(); }, true);

  // --- The page
  function enter() { c.shown = true; kind = device.kind === 'keys' ? 'keys' : 'pad'; $('#page-settings').hidden = true; page.hidden = false; panel.classList.add('deep'); panel.querySelector('h1').textContent = 'Controls'; tell(); draw(); page.scrollTop = panel.scrollTop = 0; tabs[kind].focus({ preventScroll: true }); }
  function leave() { stop(); c.shown = false; page.hidden = true; panel.classList.remove('deep'); }
  function close() { if (!c.shown) return; leave(); panel.querySelector('h1').textContent = 'Settings'; $('#page-settings').hidden = false; $('#controls').focus({ preventScroll: true }); $('#controls').scrollIntoView({ block: 'nearest' }); }
  $('#controls').onclick = enter; $('#uncontrols').onclick = close; for (const k in tabs) tabs[k].onclick = () => turn(k);
  const look = $('#look'); look.oninput = () => binds.setFeel({ speed: look.value / 100 }); $('#invert').onclick = () => binds.setFeel({ invert: !binds.feel.invert }); $('#swap').onclick = () => binds.setFeel({ swap: !binds.feel.swap });
  $('#unbind').onclick = () => { stop(); binds.reset(kind); tell(kind === 'keys' ? 'The keys are back to how they came.' : 'The buttons are back to how they came.'); };
  // Whatever closes the panel or turns to another tab leaves this page too
  new MutationObserver(() => { if (!c.shown) return; if (!panel.classList.contains('on')) { leave(); $('#page-settings').hidden = false; } else if (!$('#page-settings').hidden) leave(); }).observe(panel, { attributes: true, attributeFilter: ['class', 'hidden'], subtree: true });
  binds.onChange(draw); device.onChange(draw); return c;
}

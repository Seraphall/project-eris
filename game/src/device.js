// What the player is holding right now: 'touch', 'keys' (keyboard and mouse) or 'pad' (a controller). The labels on screen follow it, and the touch controls are only there for fingers.
import { binds } from './binds.js';
import { familyOf, keyGlyph, keyName, learnLayout, padGlyph, padName, stickGlyph } from './glyphs.js';

const coarse = () => !!globalThis.matchMedia?.('(pointer: coarse)').matches, watch = [];
export const device = {
  kind: coarse() ? 'touch' : 'keys', family: 'xbox', touched: coarse(),       // touched: goes back to touch, not keys, when the controller is put down
  set(kind) { if (kind === 'touch') device.touched = true; if (kind === device.kind) return; device.kind = kind; show(); },
  held(id) { const f = familyOf(id), other = f !== device.family; device.family = f; if (device.kind !== 'pad') device.set('pad'); else if (other) show(); },
  drop() { if (device.kind === 'pad') device.set(device.touched ? 'touch' : 'keys'); },       // the controller was put down
  onChange(f) { watch.push(f); },
};
// Every <kbd data-act="jump"> shows what does that now, and <kbd data-pad="1"> is a fixed controller button, which other players don't see
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
function fill(k) {
  const pad = device.kind === 'pad', a = k.dataset.act, v = a ? binds.of(pad ? 'pad' : 'keys', a)[0] : pad ? menuButton(k.dataset.pad) : undefined, art = v === undefined ? '' : pad ? padGlyph(v, device.family) : keyGlyph(v);
  k.hidden = v === undefined; k.classList.toggle('art', !!art); if (art) k.innerHTML = art; else k.textContent = v === undefined ? '' : keyName(v);
}
// In menus, the button that picks is the one its maker says "yes" with: the lowest one, but the right one on Nintendo's
export const menuButton = name => name === 'pick' ? device.family === 'switch' ? 1 : 0 : name === 'back' ? device.family === 'switch' ? 0 : 1 : +name;
export function label(root = document) { for (const k of root.querySelectorAll('kbd[data-act], kbd[data-pad]')) fill(k); }
export const nameOf = a => { const pad = device.kind === 'pad', v = binds.of(pad ? 'pad' : 'keys', a)[0]; return pad ? padName(v, device.family) : keyName(v); };
// Text in which {jump} becomes the key or button for it, and {L} and {R} the sticks
export function rich(text) {
  const out = document.createDocumentFragment();
  for (const part of text.split(/(\{\w+\})/)) {
    const a = /^\{(\w+)\}$/.exec(part)?.[1]; if (!a) { out.append(part); continue; } if (a === 'L' || a === 'R') { const k = el('kbd', { className: 'art', innerHTML: stickGlyph(a) }); k.setAttribute('role', 'img'); k.setAttribute('aria-label', a === 'L' ? 'Left stick' : 'Right stick'); out.append(k); continue; }
    const k = el('kbd'); k.dataset.act = a; fill(k); if (k.classList.contains('art')) { k.setAttribute('role', 'img'); k.setAttribute('aria-label', nameOf(a)); } out.append(k);
  }
  return out;
}
function show() { const { classList: c } = document.body; c.toggle('touch', device.kind === 'touch'); c.toggle('pad', device.kind === 'pad'); label(); for (const f of watch) f(device.kind); }

export function startDevice() {
  show(); binds.onChange(show); learnLayout(show); const typing = e => e.target.closest?.('input:not([type=range]), textarea');
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') device.set('touch'); else device.drop(); }, true);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) device.drop(); }, true); addEventListener('wheel', () => device.drop(), { capture: true, passive: true });
  addEventListener('keydown', e => { if (!typing(e)) device.drop(); }, true);
}

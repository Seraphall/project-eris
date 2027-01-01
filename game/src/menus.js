// Getting around menus without a mouse: arrows, the keys for walking, or a controller. The highlight is the browser's own focus, so Enter, Tab and screen readers go on working.
import { binds } from './binds.js';
import { popIn, popped } from './popout.js';

const $ = s => document.querySelector(s), WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, ARROW = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const wayOf = code => ARROW[code] || Object.keys(WAYS).find(a => binds.is(code, a)), typing = e => e?.matches?.('input:not([type=range]):not([type=file]), textarea');
// Which box to go to from `from`: the closest one that way, where being out of line counts double. Boxes: { left, right, top, bottom }. Returns its index, or -1.
export function toward(from, boxes, way) {
  const [dx, dy] = WAYS[way]; let best = -1, low = Infinity; const gap = (a0, a1, b0, b1) => Math.max(0, b0 - a1, a0 - b1), mid = b => [(b.left + b.right) / 2, (b.top + b.bottom) / 2], [mx, my] = mid(from);
  boxes.forEach((b, i) => {
    const [x, y] = mid(b), ahead = (x - mx) * dx + (y - my) * dy, past = dx > 0 ? b.left >= from.right - 4 : dx < 0 ? b.right <= from.left + 4 : dy > 0 ? b.top >= from.bottom - 4 : b.bottom <= from.top + 4; if (ahead < 1 || !past) return;
    const along = dx ? gap(from.left, from.right, b.left, b.right) : gap(from.top, from.bottom, b.top, b.bottom), across = dx ? gap(from.top, from.bottom, b.top, b.bottom) : gap(from.left, from.right, b.left, b.right), off = dx ? Math.abs(y - my) : Math.abs(x - mx), score = along + across * 2 + off * .1;
    if (score < low) { low = score; best = i; }
  });
  return best;
}

const all = root => [...root.querySelectorAll('button:enabled, input:not([type=file]):enabled, textarea')].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden');
const land = e => { e.focus({ preventScroll: true, focusVisible: true }); e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
function slide(e, by) { const v = e.value; if (by > 0) e.stepUp(); else e.stepDown(); if (e.value !== v) { e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } }
function tab(from, by) { const row = [...from.parentElement.children], t = row[(row.indexOf(from) + by + row.length) % row.length]; t.click(); land(t); }
// Moves the highlight inside root. scroll is what scrolls when there is nothing further that way.
export function go(root, way, scroll = root) {
  const list = all(root), at = document.activeElement, [dx, dy] = WAYS[way]; if (!list.length) return; if (!list.includes(at)) return land(list.find(e => e.matches('.main')) || list[0]);
  if (dx && at.matches('[type=range]')) return slide(at, dx); if (dx && at.matches('[role=tab]')) return tab(at, dx);
  const rest = list.filter(e => e !== at), i = toward(at.getBoundingClientRect(), rest.map(e => e.getBoundingClientRect()), way), e = rest[i];
  if (e) return land(e.matches('[role=tab]') && dy ? e.parentElement.querySelector('[aria-selected=true]') || e : e); if (dy) scroll?.scrollBy({ top: dy * 160, behavior: 'smooth' });
}

// front: the title's screens. controls: the Controls page. playing() is false while nothing can be steered, such as in a loading screen without a Skip button.
// Returns context(): the menu that is open now, with what each kind of press does in it, or null while playing.
export function makeMenus({ front, controls, playing }) {
  const skip = $('#skip');
  const box = (root, back, more, scroll = root) => ({ root, move: way => go(root, way, scroll), pick() { const e = document.activeElement; if (root.contains(e) && all(root).includes(e)) { if (!typing(e)) e.click(); } else go(root, 'down'); }, back, look: (x, y) => scroll.scrollBy({ top: y * 1400 }), ...more });
  function context() {
    const ask = $('#ask'), panel = $('.panel.on'), { screen } = front, title = !!screen && $(`#${screen}`);
    if (ask) return box(ask, () => (ask.querySelector('.later') || ask.querySelector('button'))?.click());
    if (popped()) return box($('#entry'), () => popIn(), { leave: () => panel?.querySelector('.done').click() });       // it lies over the panel
    if (panel) return box(panel, () => { if (controls.shown) controls.close(); else panel.querySelector('.done').click(); }, { leave: () => panel.querySelector('.done').click(), turn(by) { const t = [...panel.querySelectorAll('[role=tab][aria-selected=true]')].find(e => e.offsetParent); if (t) tab(t, by); } }, panel.querySelector('.page:not([hidden])') || [...panel.querySelectorAll('.body')].find(e => getComputedStyle(e).overflowY === 'auto') || panel);
    if (!skip.hidden) return { root: null, back: () => skip.click() };       // only its own button skips, so that nobody does it by accident
    if (screen === 'planets' || screen === 'dome') return { root: title, fixed: true, move: (way, more) => front.steer(way, more), pick: () => { if (screen === 'planets') $('#launch').click(); }, back: () => front.back(), look: (x, y) => front.look3d?.(x, y), zoom: k => front.zoom3d?.(k) };
    // Picking on the title before anything has the highlight presses the main button, which stands out by itself
    if (title) { const news = $('#renew'), begin = () => { const main = screen === 'home' && title.querySelector('nav .main:not([hidden])'); if (main) main.click(); else go(title, 'down'); }, m = box(title, () => front.back()); return { ...m, move: way => go(news.hidden ? title : document.body, way, title), pick() { const e = document.activeElement; if (title.contains(e) || news.contains(e)) e.click(); else begin(); } }; }
    return playing() ? null : { root: null };
  }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return; const way = wayOf(e.code); if (!way) return; const m = context(); if (!m?.move) return;
    if (/^Arrow(Left|Right)/.test(e.code) && e.target.matches?.('[type=range]')) return;       // the browser moves the slider
    e.preventDefault(); e.stopImmediatePropagation(); m.move(way, e.repeat);
  }, true);
  return context;
}

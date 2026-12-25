// Buttons that work while another finger is down. Browsers only make a click out of a finger that is alone on the screen, so with a thumb on the joystick a tap on a button does nothing by itself.
export function makeTaps(root = window, at = (x, y) => document.elementFromPoint(x, y)) {
  const down = new Set(), taps = new Map(); let made = null;       // down: the fingers on the screen. taps: the button each one went down on. made: the button that was just clicked from here
  const buttonOf = node => node?.closest?.('button:enabled');
  root.addEventListener('pointerdown', e => {
    made = null; if (e.pointerType !== 'touch') return; if (e.isPrimary) { down.clear(); taps.clear(); }
    down.add(e.pointerId); const button = buttonOf(e.target); if (button) taps.set(e.pointerId, { button, shared: false });
    if (down.size > 1) for (const t of taps.values()) t.shared = true;
  }, true);
  root.addEventListener('pointerup', e => {
    const tap = taps.get(e.pointerId); down.delete(e.pointerId); taps.delete(e.pointerId);
    if (!tap?.shared || buttonOf(at(e.clientX, e.clientY)) !== tap.button) return;
    // detail 1 marks it as a finger's click. Jump takes 0 to be a keyboard's, and has already answered the finger.
    tap.button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: e.clientX, clientY: e.clientY })); made = tap.button;
  }, true);
  root.addEventListener('pointercancel', e => { down.delete(e.pointerId); taps.delete(e.pointerId); }, true);
  // Should the browser make a click of the same tap after all, it must not count twice
  root.addEventListener('click', e => { if (e.isTrusted && e.detail && made && buttonOf(e.target) === made) { made = null; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

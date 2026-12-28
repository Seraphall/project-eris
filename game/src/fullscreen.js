// Fullscreen: the button on the title, the switch in ERIS's menu, and a key (G) or controller button.
import { binds } from './binds.js';
import { outer } from './turn.js';

const KEY = 'eris.fullscreen';

export function makeFullscreen({ button, toggle, pad }) {
  const root = outer.documentElement, note = toggle.querySelector('small'), is = () => !!outer.fullscreenElement;
  const filled = !is() && matchMedia('(display-mode: fullscreen)').matches;       // installed on a phone, where the game has the whole screen from the start
  let refused = filled || !outer.fullscreenEnabled || !root.requestFullscreen, wanted = take() && !is();

  // Going back to the ship keeps fullscreen, see turn.js. A plain reload ends it, and browsers only start it again from a tap or a key press, so the next one does.
  function take() { try { const v = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); return !!v; } catch { return false; } }
  addEventListener('pagehide', () => { if (is() || wanted) try { sessionStorage.setItem(KEY, 'on'); } catch { /* it just has to be turned on again */ } });
  const again = e => { if (!wanted || refused || e.code === 'Escape' || binds.is(e.code, 'full') || e.target.closest?.('#full, #wide')) return; enter(); };
  addEventListener('pointerup', again, true); addEventListener('keydown', again, true);

  function show() {
    const on = is(); button.hidden = refused; button.classList.toggle('on', on); button.setAttribute('aria-label', on ? 'Leave fullscreen' : 'Fullscreen');
    toggle.disabled = refused; toggle.setAttribute('aria-checked', on); note.textContent = filled ? 'The installed game already fills the screen.' : refused ? 'This browser or app does not allow it.' : 'Hides everything around the game.';
  }
  async function enter() { wanted = false; try { await root.requestFullscreen({ navigationUI: 'hide' }); } catch { refused = !is(); show(); } }
  function flip() { wanted = false; if (refused) return; if (is()) outer.exitFullscreen().catch(() => {}); else if (navigator.userActivation && !navigator.userActivation.isActive) wanted = true; else enter(); }       // some browsers don't take a controller's press for one, so the next tap or key does it

  button.onclick = toggle.onclick = flip; outer.addEventListener('fullscreenchange', show); addEventListener('pagehide', () => outer.removeEventListener('fullscreenchange', show)); show();
  addEventListener('keydown', e => { if (binds.is(e.code, 'full') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) flip(); }); pad?.onPress(a => { if (a === 'full') flip(); });
}

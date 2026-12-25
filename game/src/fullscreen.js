// Fullscreen: the button on the title, the switch in ERIS's menu, and the G key.
const KEY = 'eris.fullscreen';

export function makeFullscreen({ button, toggle }) {
  const root = document.documentElement, note = toggle.querySelector('small'), is = () => !!document.fullscreenElement;
  const filled = !is() && matchMedia('(display-mode: fullscreen)').matches;       // installed on a phone, where the game has the whole screen from the start
  let refused = filled || !document.fullscreenEnabled || !root.requestFullscreen, wanted = take();

  // Going back to the ship reloads the page, which ends fullscreen. Browsers only start it again from a tap or a key press, so the next one does.
  function take() { try { const v = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); return !!v; } catch { return false; } }
  addEventListener('pagehide', () => { if (is() || wanted) try { sessionStorage.setItem(KEY, 'on'); } catch { /* it just has to be turned on again */ } });
  const again = e => { if (!wanted || refused || e.code === 'Escape' || e.code === 'KeyG' || e.target.closest?.('#full, #wide')) return; enter(); };
  addEventListener('pointerup', again, true); addEventListener('keydown', again, true);

  function show() {
    const on = is(); button.hidden = refused; button.classList.toggle('on', on); button.setAttribute('aria-label', on ? 'Leave fullscreen' : 'Fullscreen');
    toggle.disabled = refused; toggle.setAttribute('aria-checked', on); note.textContent = filled ? 'The installed game already fills the screen.' : refused ? 'This browser or app does not allow it.' : 'Hides everything around the game.';
  }
  async function enter() { wanted = false; try { await root.requestFullscreen({ navigationUI: 'hide' }); } catch { refused = !is(); show(); } }
  function flip() { wanted = false; if (refused) return; if (is()) document.exitFullscreen().catch(() => {}); else enter(); }

  button.onclick = toggle.onclick = flip; document.addEventListener('fullscreenchange', show); show();
  addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) flip(); });
}

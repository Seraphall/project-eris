// Installing the game, playing offline and picking up new versions. Only in the build for the web, `npm run build:pwa`.
// place() says where the player is: 'title', 'ship' or '' for anywhere a notice would be in the way. onReload() saves the game first.
export function makeInstall({ install, renew, onHelp, place, onReload }) {
  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  let ask = null;

  // Browsers that can install say so. On an iPhone it is done by hand, so the button explains how.
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; install.hidden = false; });
  addEventListener('appinstalled', () => { ask = null; install.hidden = true; });
  if (apple && !installed) install.hidden = false;
  install.onclick = async () => { if (!ask) return onHelp(); const e = ask; ask = null; install.hidden = true; await e.prompt(); };

  // Ask the browser not to clear the saves when space runs low
  if (installed) navigator.storage?.persist?.().catch(() => {});

  // A new version is fetched in the background and used from the next reload, which going back to the ship also is.
  // The notice only shows on the title and the ship, so it never interrupts a planet. Closing it hides it until there is another version.
  const workers = navigator.serviceWorker; if (!workers) return; const had = !!workers.controller, nav = install.parentElement; let look = 0;
  function show() { const at = place(); if (at === 'title') { if (renew.parentElement !== nav) nav.prepend(renew); } else if (renew.parentElement !== document.body) document.body.append(renew); renew.hidden = !at; }
  function ready() { show(); clearInterval(look); look = setInterval(show, 400); }
  renew.querySelector('.now').onclick = () => { onReload(); location.reload(); }; renew.querySelector('.shut').onclick = () => { clearInterval(look); renew.hidden = true; };
  workers.addEventListener('controllerchange', () => { if (had) ready(); });
  workers.register('./sw.js', { updateViaCache: 'none' }).then(r => {
    r.addEventListener('updatefound', () => { const w = r.installing; if (w && r.active) w.addEventListener('statechange', () => { if (w.state === 'activated') ready(); }); });       // the very first visit has no controller, and hears of it here
    const check = () => { if (!document.hidden) r.update().catch(() => {}); };       // fails without internet, which is fine
    if (r.active) check(); document.addEventListener('visibilitychange', check); setInterval(check, 5 * 60e3);       // an installed game can stay open for days
  }).catch(e => console.warn('No offline play:', e.message));
}

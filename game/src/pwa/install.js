// Installing the game, playing offline and picking up new versions. Only in the build for the web, `npm run build:pwa`.
export function makeInstall({ install, renew, onHelp }) {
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

  // A new version is fetched in the background and used from the next reload, which going back to the ship also is
  const workers = navigator.serviceWorker; if (!workers) return; const had = !!workers.controller;
  workers.addEventListener('controllerchange', () => { if (had) renew.hidden = false; }); renew.onclick = () => location.reload();
  workers.register('./sw.js', { updateViaCache: 'none' }).then(r => {
    let last = 0; const look = () => { if (document.hidden || Date.now() - last < 6e4) return; last = Date.now(); r.update().catch(() => {}); };       // fails without internet, which is fine
    if (had) look(); document.addEventListener('visibilitychange', look);       // an installed game can stay open for days
  }).catch(e => console.warn('No offline play:', e.message));
}

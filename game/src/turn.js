// Going on in a new page, which is how ERIS gets from a planet back to the ship: a planet can only be built once in each.
// A reload is enough for that, but browsers end fullscreen with it, and only a tap or a key can start it again. So in fullscreen the page stays,
// as a host that does nothing but hold the next one in a frame. From then on every new page is a new frame, and the host covers the change.
// The host may be older than the page it holds, when a new version has arrived in between. Keep turn(), started() and shown() working as they are.
const DARK = '<div id="ride" class="on" style="background:#04080a"></div>', LATE = 15000;       // LATE: how long a page may take to start, in milliseconds, before it is reloaded the plain way
function above() { try { return globalThis.parent !== globalThis && globalThis.parent?.erisHost || null; } catch { return null; } }       // a page of someone else around the game can't be looked into

// The host this page is in, if any, and the document that can be in fullscreen
export const host = above(), outer = host ? globalThis.parent.document : globalThis.document;

// quit() stops everything in this page. ride: the loading screen that is up, as { html, since }, or null. It carries on over the new page until that one shows its own.
export function nextPage(quit, ride) {
  if (host) return host.turn(ride); if (!document.fullscreenElement) return location.reload();
  quit(); globalThis.erisHost = makeHost(); globalThis.erisHost.turn(ride);
}

export function makeHost() {
  let frame = null, cover = null, late = 0; const plain = () => location.reload();
  return {
    turn(ride) {
      clearTimeout(late); const t = document.createElement('template'); t.innerHTML = ride?.html || DARK; cover = t.content.firstElementChild; if (ride) cover.style.setProperty('--gone', `${ride.since - Date.now()}ms`);
      const f = frame = document.createElement('iframe'); f.title = 'Project ERIS'; f.allow = 'fullscreen; autoplay; gamepad'; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0'; f.src = location.href.split('#')[0];
      f.onload = () => { try { if (f.contentDocument.querySelector('#view')) return; } catch { /* not allowed in */ } if (f === frame) plain(); };       // where pages can't be framed
      document.body.className = 'film'; document.body.replaceChildren(f, cover); late = setTimeout(plain, LATE);
    },
    started() { clearTimeout(late); frame.contentWindow.focus(); },       // or the keys would go to the host
    shown() { cover.remove(); },
  };
}

// For a page in a frame: called once it runs
export function arrived() {
  if (!host) return; host.started(); requestAnimationFrame(() => requestAnimationFrame(() => host.shown()));
  // Only the outermost page is told where the screen has notches and rounded corners
  const edges = () => { const from = getComputedStyle(outer.documentElement); for (const k of ['--t', '--r', '--b', '--l']) document.documentElement.style.setProperty(k, from.getPropertyValue(k)); }; edges(); addEventListener('resize', edges);
}

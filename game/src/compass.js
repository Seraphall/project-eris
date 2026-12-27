// The compass: a strip that slides along under a notch, and shows which way the view faces. It looks the same from behind ERIS and through its eyes.
// North is -z and east is +x on every world, and the names of places go by that. A new planet has to keep to it.
const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const TICK = 15, SPARE = 180;       // degrees between two marks, and how much of the circle is drawn again past either end, so that the strip never runs out

const whole = d => (d % 360 + 360) % 360;
// Degrees clockwise from north. yaw: the camera's, see camera.js
export const heading = yaw => whole(-yaw * 180 / Math.PI);
// The same for the way from one place to another
export const bearing = (from, to) => whole(Math.atan2(to.x - from.x, from.z - to.z) * 180 / Math.PI);
export const nameOf = deg => NAMES[Math.round(whole(deg) / 45) % 8];
// What stands on the strip: { deg, text }, where a mark without a letter has no text
export const marks = () => Array.from({ length: (360 + 2 * SPARE) / TICK + 1 }, (_, i) => { const deg = i * TICK - SPARE, d = whole(deg); return { deg, text: d % 45 ? '' : POINTS[d / 45] }; });
// How far the strip is pushed to the left, as a share of its length
export const along = deg => (deg + SPARE) / (360 + 2 * SPARE);

// How far a mark is from the middle, in degrees: less than 0 is to the left
export const aside = (deg, ahead) => whole(deg - ahead + 180) - 180;

// Moves marks that would cover each other to either side, as little as it takes. xs: where they belong. gap: how far apart they have to be.
export function spread(xs, gap) {
  const out = [...xs], order = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b] || a - b);
  for (let n = 0; n < 4; n++) for (let k = 1; k < order.length; k++) { const a = order[k - 1], b = order[k], short = gap - (out[b] - out[a]); if (short > .01) { out[a] -= short / 2; out[b] += short / 2; } }
  return out;
}

const HOUSE = 'M12 3 2.500 11.500H5.500V21H18.500V11.500H21.500Z', HEART = 'M12 21C6 16.500 2.500 13 2.500 8.900A5 5 0 0 1 12 6.800 5 5 0 0 1 21.500 8.900C21.500 13 18 16.500 12 21Z', GEM = 'M12 1.500 21.500 12 12 22.500 2.500 12Z', FACING = 7, FADES = 2;       // FACING: how close to the middle a mark has to be for its name to show, in degrees. FADES: seconds the goal takes to fade once it is no longer marked, as in style.css

// sign: { path, colour } of the planet's meters, which mark its places
export function makeCompass(box, sign) {
  const strip = box.querySelector('i'); let last = null, said = '';
  strip.replaceChildren(...marks().map(({ deg, text }) => { const e = document.createElement('b'); e.textContent = text; e.className = text === 'N' ? 'north' : text.length > 1 ? 'half' : text ? '' : 'tick'; e.style.left = `${along(deg) * 100}%`; return e; }));
  const row = box.querySelector('span'), label = box.querySelector('small'), pins = new Map(); let gone = 0, left = 0, size = '', px = 1, half = 0, wide = 12, read = '';
  const shift = (e, x) => { e.style.transform = `translateX(${x.toFixed(1)}px)`; };
  function pin(m) {
    const e = document.createElement('u'); e.className = m.kind; e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${{ base: HOUSE, hurt: HEART, goal: GEM, place: sign.path }[m.kind]}"/></svg>`; if (m.kind === 'place') e.style.color = sign.colour;
    (m.kind === 'goal' ? box : row).append(e); pins.set(m.id, e); return e;
  }
  // The goal waits at the end of the strip that is the shorter way round. The others leave it.
  function place(marks, ahead) {
    const now = `${innerWidth} ${innerHeight}`; if (now !== size) { size = now; px = strip.offsetWidth / (360 + 2 * SPARE); half = box.clientWidth / 2 - 9; wide = half < 80 ? 13 : 16; }
    for (const [id, e] of pins) {
      if (marks.some(m => m.id === id)) { if (id === 'goal') { e.classList.remove('gone'); gone = 0; } continue; }
      if (id === 'goal') { gone ||= performance.now(); if (performance.now() - gone < FADES * 1000) { e.classList.add('gone'); shift(e, Math.max(-half, Math.min(half, aside(left, ahead) * px))); continue; } gone = 0; }       // it keeps its direction while it fades
      e.remove(); pins.delete(id);
    }
    let facing = null, off = FACING; const rest = marks.filter(m => m.kind !== 'goal'), xs = spread(rest.map(m => aside(m.deg, ahead) * px), wide), moved = new Map(rest.map((m, i) => [m, xs[i]]));
    for (const m of marks) {
      const e = pins.get(m.id) || pin(m), d = aside(m.deg, ahead), x = moved.get(m) ?? d * px; if (m.kind === 'goal') left = m.deg; shift(e, m.kind === 'goal' ? Math.max(-half, Math.min(half, x)) : x); e.classList.toggle('full', !!m.done);
      if (m.kind === 'goal' ? Math.abs(d) < off : Math.abs(d) <= off) { off = Math.abs(d); facing = m; }
    }
    const text = facing ? `${facing.name}|${Math.round(facing.far)}` : ''; if (text === read) return; read = text; label.hidden = !facing; if (facing) { label.firstChild.data = facing.name; label.lastChild.textContent = `, ${Math.round(facing.far)} m`; }
  }
  return (yaw, marks) => {
    const deg = heading(yaw); place(marks, deg); if (last !== null && Math.abs(deg - last) < .05) return; last = deg; strip.style.transform = `translateX(${(-along(deg) * 100).toFixed(3)}%)`;
    const name = nameOf(deg); if (name !== said) { said = name; box.setAttribute('aria-label', `Compass, facing ${name}`); }
  };
}

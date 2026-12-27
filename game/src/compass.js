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

export function makeCompass(box) {
  const strip = box.querySelector('i'); let last = null, said = '';
  strip.replaceChildren(...marks().map(({ deg, text }) => { const e = document.createElement('b'); e.textContent = text; e.className = text === 'N' ? 'north' : text.length > 1 ? 'half' : text ? '' : 'tick'; e.style.left = `${along(deg) * 100}%`; return e; }));
  return yaw => {
    const deg = heading(yaw); if (last !== null && Math.abs(deg - last) < .05) return; last = deg; strip.style.transform = `translateX(${(-along(deg) * 100).toFixed(3)}%)`;
    const name = nameOf(deg); if (name !== said) { said = name; box.setAttribute('aria-label', `Compass, facing ${name}`); }
  };
}

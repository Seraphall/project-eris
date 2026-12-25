// The ground under ERIS. Each planet describes its own, and enter() makes it the one that physics, the camera, the landing
// and the ecodome use. A page only ever visits one planet, because leaving a planet reloads it. The ship can come before that.
//   { heightAt(x, z), solids, edge, base: { x, z, y }, dome, roofAt(x, z), room(x, z), keep(body) }  roofAt and room are only for indoors: how high the ceiling is, and the box
//   { lo, hi } of the room around a place, which the camera can see into from outside. Solids marked `shell` are the walls of such rooms. keep can steer a body
//   away from where it must not go, such as deep water. slick(body) is how well feet hold the ground there: 1 as usual, less on ice
//   What the sky islands add: fall, the height below which ERIS is caught and carried back; inside(x, y, z), rock that hangs in the air; rim(body), an edge to hold;
//   pull(x, z), how strong gravity is, 1 by default. rise(body) is how fast air rises there, in metres a second, for an open glider on any planet.
export const land = {};
export function enter(place) { for (const k in land) delete land[k]; return Object.assign(land, place); }
export const heightAt = (x, z) => land.heightAt(x, z);

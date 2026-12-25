// The ground under ERIS. Each planet describes its own, and enter() makes it the one that physics, the camera, the landing
// and the ecodome use. A page only ever visits one planet, because leaving a planet reloads it. The ship can come before that.
//   { heightAt(x, z), solids, edge, base: { x, z, y }, dome, roofAt(x, z), keep(body) }  roofAt is only for indoors, and keeps the camera under the ceiling. keep can steer a body
//   away from where it must not go, such as deep water. slick(body) is how well feet hold the ground there: 1 as usual, less on ice
export const land = {};
export function enter(place) { for (const k in land) delete land[k]; return Object.assign(land, place); }
export const heightAt = (x, z) => land.heightAt(x, z);

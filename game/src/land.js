// The ground under ERIS. Each planet describes its own, and enter() makes it the one that physics, the camera, the landing
// and the ecodome use. A page only ever visits one planet, because leaving a planet reloads it.
//   { heightAt(x, z), solids, edge, base: { x, z, y }, dome }
export const land = {};
export const enter = place => Object.assign(land, place);
export const heightAt = (x, z) => land.heightAt(x, z);

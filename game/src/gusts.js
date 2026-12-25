// Rising air, for the glider: a column at { x, y, z, r } that reaches `up` metres. Any planet can have some. No rendering; gustview.js draws it.
import { smooth } from './level.js';

export const GUST = 6.5;                                                 // metres a second at its strongest
export const rising = list => b => { for (const g of list) { const d = Math.hypot(g.x - b.x, g.z - b.z); if (d < g.r + .9 && b.y > g.y - 2 && b.y < g.y + g.up) return GUST * smooth(g.r + .9, g.r - .2, d) * smooth(g.y + g.up, g.y + g.up - 3, b.y) + .3; } return 0; };

// Pictures and names of keys, mouse buttons and controller buttons. Drawn here as SVG, so they stay sharp and need no files.
// family: whose controller it is: 'xbox', 'play' or 'switch'. Buttons are numbered as in binds.js.
const INK = '#14171b', LIGHT = '#f2f5f9', SOFT = '#aeb8c4';
const svg = (w, body) => `<svg class="glyph" viewBox="0 0 ${w} 32" style="--w:${w / 32}" aria-hidden="true">${body}</svg>`;
const words = (x, y, size, t, fill = LIGHT) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="600" text-anchor="middle" fill="${fill}">${t}</text>`;
const disc = body => svg(32, `<circle cx="16" cy="16" r="14.500" fill="${INK}" stroke="${SOFT}" stroke-width="1.500"/>${body}`), letter = (t, c) => disc(words(16, 22.500, 19, t, c));
const line = (d, c, w = 2.600) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// Bumpers are wide and low with one rounded corner, triggers are tall with a round top. side: 4 and 6 are on the left, 5 and 7 on the right
const shoulder = (n, t) => { const flip = n % 2 ? 'transform="translate(40 0) scale(-1 1)"' : ''; return svg(40, `<path ${flip} d="${n < 6 ? 'M13 6H35a3 3 0 0 1 3 3V23a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V17A11 11 0 0 1 13 6Z' : 'M17 2H27A8 8 0 0 1 35 10V27a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V14A12 12 0 0 1 17 2Z'}" fill="${INK}" stroke="${SOFT}" stroke-width="1.500"/>${words(20, n < 6 ? 21.500 : 23, 14.500, t)}`); };
const stick = (t, press) => disc(`<circle cx="16" cy="16" r="9.500" fill="none" stroke="${SOFT}" stroke-width="1.500"/>${words(16, 21, 13.500, t)}${press ? `<path d="M12.500 1.500h7L16 6Z" fill="${LIGHT}"/>` : ''}`);
const PLUS = 'M11.500 3.500a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v8h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-8v8a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-8h-8a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h8Z';
const cross = turn => svg(32, `<path d="${PLUS}" fill="${INK}" stroke="${SOFT}" stroke-width="1.500"/>${turn === null ? '' : `<path transform="rotate(${turn} 16 16)" d="M12.800 12V7.800L16 3.800l3.200 4V12Z" fill="${LIGHT}"/>`}`);
const pill = body => svg(32, `<rect x="1.500" y="7" width="29" height="18" rx="9" fill="${INK}" stroke="${SOFT}" stroke-width="1.500"/>${body}`);

const FACE = {
  xbox: [letter('A', '#7fd35b'), letter('B', '#ff6d62'), letter('X', '#62aefc'), letter('Y', '#ffcf4a')], switch: ['B', 'A', 'Y', 'X'].map(t => letter(t, LIGHT)),
  play: [disc(line('M10.500 10.500l11 11M21.500 10.500l-11 11', '#8fb4f5')), disc(`<circle cx="16" cy="16" r="6.500" fill="none" stroke="#ff7b7b" stroke-width="2.600"/>`), disc(line('M10.500 10.500h11v11h-11Z', '#ee9ad0')), disc(line('M16 8.500l7 12H9Z', '#5fd6b4'))],
};
const NAMES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'], play: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'], switch: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus', 'Left stick press', 'Right stick press'],
};
const SMALL = {       // the two little buttons in the middle
  xbox: [disc(`<g fill="none" stroke="${LIGHT}" stroke-width="2"><path d="M9 9.500h9.500V12M9 9.500V18h3.500"/><rect x="13" y="13" width="10" height="9"/></g>`), disc(line('M10 11.500h12M10 16h12M10 20.500h12', LIGHT, 2.200))],
  play: [pill(line('M16 11v4M10.500 12.500l2 3.500M21.500 12.500l-2 3.500M12 20h8', LIGHT, 1.900)), pill(line('M11.500 12.500h9M11.500 16h9M11.500 19.500h9', LIGHT, 1.900))], switch: [disc(line('M10.500 16h11', LIGHT, 3)), disc(line('M10.500 16h11M16 10.500v11', LIGHT, 3))],
};
const ARROWS = { 12: [0, 'D-pad up'], 13: [180, 'D-pad down'], 14: [270, 'D-pad left'], 15: [90, 'D-pad right'] };

export function padName(n, family = 'xbox') { return n === undefined || n === null ? 'Not set' : n in ARROWS ? ARROWS[n][1] : n === 17 && family === 'play' ? 'Touchpad' : NAMES[family][n] || `Button ${n + 1}`; }
export function padGlyph(n, family = 'xbox') {
  if (n < 4) return FACE[family][n]; if (n < 8) return shoulder(n, NAMES[family][n]); if (n < 10) return SMALL[family][n - 8]; if (n < 12) return stick(n === 10 ? 'L' : 'R', true); if (n in ARROWS) return cross(ARROWS[n][0]); return letter(n + 1, LIGHT);
}
export const stickGlyph = side => stick(side, false), dpadGlyph = () => cross(null);
// The controller's maker, from what the browser calls it. Unknown ones are drawn like an Xbox controller, which most copy.
export const familyOf = (id = '') => /xbox|xinput|045e/i.test(id) ? 'xbox' : /playstation|dualsense|dualshock|054c|^wireless controller/i.test(id) ? 'play' : /nintendo|switch|joy-?con|057e|^pro controller/i.test(id) ? 'switch' : 'xbox';

const KEYS = { Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', Equal: '+', Minus: '−', NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: '\'', Backquote: '`', Backslash: '\\', IntlBackslash: '<', Comma: ',', Period: '.', Slash: '/', CapsLock: 'Caps Lock', PageUp: 'Page Up', PageDown: 'Page Down', Mouse1: 'Middle mouse', Mouse2: 'Right mouse', Mouse3: 'Mouse back', Mouse4: 'Mouse forward' };
let layout = null;       // what is printed on the keys, where the browser can tell
export function learnLayout(then) { globalThis.navigator?.keyboard?.getLayoutMap?.().then(m => { layout = m; then(); }).catch(() => {}); }
export function keyName(code) {
  if (!code) return 'Not set'; if (KEYS[code] && !/^(Bracket|Semi|Quote|Back[qs]|Intl|Comma|Period|Slash)/.test(code)) return KEYS[code]; const printed = layout?.get(code); if (printed?.trim()) return printed.toUpperCase();
  return KEYS[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
}
const mouse = n => svg(24, `<path d="M4 11a8 8 0 0 1 16 0v10a8 8 0 0 1-16 0Z" fill="${INK}" stroke="${SOFT}" stroke-width="1.500"/>${n === 2 ? `<path d="M13 3.800A7.300 7.300 0 0 1 19.200 11v3H13Z" fill="${LIGHT}"/>` : n === 1 ? `<rect x="10.200" y="6" width="3.600" height="8" rx="1.800" fill="${LIGHT}"/>` : `<rect x="3" y="${n === 3 ? 16 : 10}" width="4" height="6" rx="1.500" fill="${LIGHT}"/>`}`);
export const keyGlyph = code => /^Mouse\d/.test(code) ? mouse(+code[5]) : null;

// The mouse pointer: an arrow with ERIS looking out from behind it, in ERIS's own colours. Over anything that can be clicked ERIS smiles. style.css says where which one shows.
const SIZE = 44, TIP = 3;       // pixels, and where in it the tip of the arrow is

export function drawPointer({ Shell, Eyes }, happy) {
  const eyes = happy ? `<path d="M22.500 27.500q2.300-4.200 4.600 0M30.900 27.500q2.300-4.200 4.600 0" fill="none" stroke="${Eyes}" stroke-width="2.200" stroke-linecap="round"/>` : `<g fill="${Eyes}"><ellipse cx="24.900" cy="26.400" rx="2" ry="3.100"/><ellipse cx="33.100" cy="26.400" rx="2" ry="3.100"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 44 44"><path d="M29 14.500c6.600 0 10.500 4.500 10.500 11.200C39.500 33 34.600 40.500 29 40.500S18.500 33 18.500 25.700C18.500 19 22.400 14.500 29 14.500Z" fill="#0c0e11" stroke="#0c0e11" stroke-width="5"/><path d="M29 14.500c6.600 0 10.500 4.500 10.500 11.200C39.500 33 34.600 40.500 29 40.500S18.500 33 18.500 25.700C18.500 19 22.400 14.500 29 14.500Z" fill="#0c0e11" stroke="${Shell}" stroke-width="2.600"/>${eyes}<path d="M3 3 7.600 21.500 11.700 15.900 18.400 14.600Z" fill="${Eyes}" stroke="#0c0e11" stroke-width="4" stroke-linejoin="round"/><path d="M3 3 7.600 21.500 11.700 15.900 18.400 14.600Z" fill="${Eyes}" stroke="#fff" stroke-width="1.400" stroke-linejoin="round"/></svg>`;
}
const rule = (skin, happy) => `url("data:image/svg+xml,${encodeURIComponent(drawPointer(skin, happy))}") ${TIP} ${TIP}, ${happy ? 'pointer' : 'auto'}`;
// The interface wears ERIS's colours: its eyes, its shell, and the pointer
export function dress(skin) { const { style } = document.documentElement; for (const [k, v] of [['--eye', skin.Eyes], ['--shell', skin.Shell], ['--pointer', rule(skin, false)], ['--pointer-on', rule(skin, true)]]) style.setProperty(k, v); }

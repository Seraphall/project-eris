// How many animals of each kind can be befriended on each planet. Only data, so saves and tests can use it. The planets take their
// numbers from here, and how each kind is won over is PET in pals.js. A friend is kept in the save as its kind and number, such as dewback0.
// Each planet has two more friends to make: its first two hurt animals, see bay/hurts.js.
// The other kinds (flocks, fish, what comes with the weather) stay wild.
export const HERDS = {
  meadow: { dewback: 5, skitter: 6, petalwing: 12, tuftling: 2, ridgeclaw: 2 },
  forest: { moonhart: 4, glintmole: 3, duskwing: 12, capling: 2, rootboar: 2 },
  coast: { lullseal: 3, knockshell: 5, thrumble: 12, dunepip: 2, galewarden: 2 },
  ice: { mufflox: 3, pipfox: 3, cinderwing: 10, mosshare: 2, rimehorn: 2 },
  sky: { anchorback: 3, puffkit: 6, ribbonray: 7, rootpup: 2, thunderhare: 2 },
  city: { rillotter: 4, tilecrab: 6, gardenback: 2, lamplet: 8, sillmarten: 3, gateclaw: 2 },
};

// All of the game's music, written down as notes. No audio here, so the tests can read it. band.js plays it.
//
// One tune runs through everything: three notes that climb and a fourth that answers them (5, 1, 2, then 5 again an octave up).
// On a damaged world only the first three are left, and nothing answers. Healing a world gives the tune its fourth note back.
// The four notes are neither major nor minor, and the ending stops on them, so the music does not settle what the story leaves open.
//
// A score has two versions, `hurt` and `well`, or only `well` for a place that needs no healing. In a version:
//   chords  one entry per bar, split by |. Two chords in a bar share it.
//   lines   tunes, as note:beats, bar by bar. r is a rest.
//   parts   who plays what. play: 'pad', 'bass', 'arp' or 'line'. on: the instrument in voices.js.
//           from, till   health at which the part fades in, or out
//           day, night   how loud it is by day and by night (1 and 1 if left out)
//           pass         which rounds of the chords it plays in, counted from 0; every round if left out
//   passes  rounds before the music rests, and rest: how many seconds it leaves to the world's own sounds
// `kin` marks scores in the same key and speed, which hand over to each other at the end of a phrase instead of fading.

// The main theme, for the title, the ship, the last world and the ending
const THEME = {
  a: 'A4:1 D5:1 E5:2 | A5:3 F#5:1 | E5:2 D5:1 B4:1 | E5:4 | A4:1 D5:1 E5:2 | A5:2 C#6:2 | B5:2 A5:1 F#5:1 | E5:4',
  b: 'F#5:2 D5:1 E5:1 | B4:3 D5:1 | A4:2 D5:2 | C#5:3 E5:1 | F#5:2 A5:2 | B5:2 A5:1 F#5:1 | G5:2 E5:1 D5:1 | E5:4',
};
const A = 'Dadd9 | Bm7 | Gmaj7 | Asus4 A | Dadd9 | F#m7 | Gmaj7 | Asus4', B = 'Bm7 | Gmaj7 | D/F# | A | Bm7 | Gmaj7 | Em7 | Asus4';
const REST = 'r:4', rests = (n, r = REST) => Array(n).fill(r).join(' | ');

export const SCORES = {
  title: {
    bpm: 69, beats: 4, kin: 'home', level: 1.05,
    well: {
      chords: `${A} | ${B}`, lines: { tune: `${THEME.a} | ${THEME.b}` }, passes: 3, rest: 10,
      parts: [
        { play: 'pad', on: 'warm', gain: .8, at: 57 },
        { play: 'bass', on: 'deep', gain: .7, pass: [1, 2] },
        { play: 'line', on: 'piano', line: 'tune', gain: .95, pass: [0, 1] },
        { play: 'line', on: 'flute', line: 'tune', gain: .6, pass: [2] },
        { play: 'arp', on: 'harp', gain: .42, at: 50, every: 1, steps: '0 2 4 5', pass: [1, 2], pan: .25 },
      ],
    },
  },
  // The film before a new game (intro.js), in time with it. The tune is whole while the first world is. Once the machines are on, only its three notes are left,
  // and the last of them wait for the ship's music, which starts as ERIS wakes up.
  intro: {
    bpm: 72, beats: 4, once: true, level: 1.05,
    well: {
      chords: 'Dadd9 | Gmaj7 | Bm7 | Em7 | Gmaj7 | Em7 | D5 | D5 | Asus4 | Asus4',
      lines: { whole: `A4:1 D5:1 E5:2 | A5:3 F#5:1 | ${rests(8)}`, three: `${rests(2)} | E4:1 A4:1 B4:2 | ${rests(1)} | A4:1 D5:1 E5:2 | ${rests(1)} | A4:1 D5:1 E5:2 | ${rests(3)}` }, passes: 1, rest: 0,
      parts: [
        { play: 'pad', on: 'warm', gain: .8, at: 57 }, { play: 'line', on: 'flute', line: 'whole', gain: .65 }, { play: 'arp', on: 'harp', gain: .42, at: 50, every: 1, steps: '0 2 4 5', bars: [0, 2], pan: .25 },
        { play: 'bass', on: 'deep', gain: .7, bars: [2, 8] }, { play: 'line', on: 'piano', line: 'three', gain: .8 }, { play: 'pad', on: 'choir', gain: .4, at: 62, bars: [4, 6] },
      ],
    },
  },
  // Aboard. health is the share of worlds that have recovered, so every healed world adds a player.
  ship: {
    bpm: 69, beats: 4, kin: 'home', level: .85,
    well: {
      chords: `${A} | ${B}`, lines: { tune: `A4:1 D5:1 E5:2 | ${rests(3)} | A4:1 D5:1 E5:2 | A5:4 | ${rests(2)} | ${THEME.b}`, high: `${rests(8)} | F#6:4 | D6:4 | A5:4 | E6:4 | F#6:4 | D6:4 | G5:4 | A5:4` }, passes: 3, rest: 24,
      parts: [
        { play: 'pad', on: 'warm', gain: .85, at: 57 },
        { play: 'line', on: 'piano', line: 'tune', gain: .75, pass: [0, 2] },
        { play: 'arp', on: 'mallet', gain: .4, at: 50, every: 1, steps: '0 2 3 4', from: .05, pass: [1, 2], pan: -.3 },
        { play: 'bass', on: 'deep', gain: .6, from: .2, pass: [1, 2] },
        { play: 'line', on: 'bell', line: 'high', gain: .3, from: .35, pan: .35 },
        { play: 'line', on: 'flute', line: 'tune', gain: .45, from: .5, pass: [1] },
        { play: 'arp', on: 'harp', gain: .32, at: 57, every: .5, steps: '0 2 4 5 7 5 4 2', from: .7, pass: [2], pan: .3 },
        { play: 'pad', on: 'choir', gain: .4, at: 62, from: .9, pass: [1, 2] },
      ],
    },
  },

  // Sedgemere: a slow waltz. A minor while it is dry, C major once the water is back.
  meadow: {
    bpm: 84, beats: 3, level: 1,
    hurt: {
      chords: 'Am | Am7 | Fmaj7 | Fmaj7 | Dm7 | Dm7 | Em7 | Em7', lines: { tune: `E4:1 A4:1 B4:1 | ${rests(3, 'r:3')} | A4:1 D5:1 E5:1 | ${rests(3, 'r:3')}` }, passes: 3, rest: 22,
      parts: [
        { play: 'pad', on: 'warm', gain: .75, at: 55 },
        { play: 'line', on: 'reed', line: 'tune', gain: .62, day: 1, night: 0, pass: [0, 2] },
        { play: 'line', on: 'piano', line: 'tune', gain: .6, day: 0, night: 1, pass: [0, 2] },
        { play: 'bass', on: 'deep', gain: .55, from: .15, pass: [1, 2] },
        { play: 'arp', on: 'harp', gain: .4, at: 52, every: 1, steps: '0 2 4', from: .3, night: .4, pan: .25 },
      ],
    },
    well: {
      chords: 'Cadd9 | Am7 | Fmaj7 | Gsus4 | Cadd9 | Em7 | Fmaj7 | G | Am7 | Em7 | Fmaj7 | C/E | Dm7 | Am7 | Fmaj7 | Gsus4',
      lines: { tune: 'G4:1 C5:1 D5:1 | G5:2 E5:1 | D5:1 C5:1 A4:1 | D5:3 | G4:1 C5:1 D5:1 | G5:2 B5:1 | A5:1 G5:1 E5:1 | D5:3 | E5:2 D5:1 | G5:2 E5:1 | C5:2 A4:1 | G4:3 | F5:2 E5:1 | C5:2 E5:1 | A4:1 C5:1 E5:1 | D5:3' }, passes: 3, rest: 30,
      parts: [
        { play: 'pad', on: 'warm', gain: .7, at: 57 },
        { play: 'bass', on: 'deep', gain: .65, night: .6 },
        { play: 'arp', on: 'harp', gain: .5, at: 55, every: .5, steps: '0 2 3 4 3 2', night: .25, pan: .25 },
        { play: 'arp', on: 'harp', gain: .4, at: 55, every: 1, steps: '0 3 5', day: 0, night: 1, pan: .25 },
        { play: 'line', on: 'flute', line: 'tune', gain: .62, night: 0, pass: [1] },
        { play: 'line', on: 'mallet', line: 'tune', gain: .55, up: 0, night: .3, pass: [2], pan: -.2 },
        { play: 'line', on: 'piano', line: 'tune', gain: .7, day: 0, night: 1, pass: [1] },
      ],
    },
  },

  // Gloamwold: always night. While the lamps burn, one thin note never lets go.
  forest: {
    bpm: 60, beats: 4, level: 1,
    hurt: {
      chords: 'Em9 | Em7 | Cmaj7 | Cmaj7 | Am9 | Am7 | Bsus4 | Bsus4', lines: { tune: `B4:1 E5:1 F#5:2 | ${rests(3)} | E4:1 A4:1 B4:2 | ${rests(3)}`, glare: Array(8).fill('B5:4').join(' | ') }, passes: 3, rest: 20,
      parts: [
        { play: 'pad', on: 'choir', gain: .65, at: 52 },
        { play: 'line', on: 'glass', line: 'glare', gain: .3, till: .9, pan: .2 },
        { play: 'line', on: 'bell', line: 'tune', gain: .5, pass: [0, 2] },
        { play: 'bass', on: 'deep', gain: .55, from: .3 },
        { play: 'arp', on: 'harp', gain: .36, at: 52, every: 1, steps: '0 2 4 3', from: .5, pan: -.25 },
      ],
    },
    well: {
      chords: 'Em9 | Cmaj7 | G/B | Dsus4 | Em9 | Am9 | Cmaj7 | D | Cmaj7 | G/B | Am7 | Em7 | Cmaj7 | G/B | Am9 | Bm7',
      lines: { tune: 'B4:1 E5:1 F#5:2 | B5:3 G5:1 | D5:2 G5:2 | A5:4 | B4:1 E5:1 F#5:2 | E5:2 C5:2 | B4:2 E5:2 | D5:4 | G5:3 E5:1 | D5:4 | C5:2 E5:2 | B4:4 | G5:2 B5:2 | D5:2 G5:2 | E5:2 C5:2 | F#5:4' }, passes: 3, rest: 28,
      parts: [
        { play: 'pad', on: 'choir', gain: .7, at: 55 },
        { play: 'pad', on: 'glass', gain: .22, at: 74, pass: [1, 2] },
        { play: 'bass', on: 'deep', gain: .6 },
        { play: 'line', on: 'bell', line: 'tune', gain: .55, pass: [1] },
        { play: 'line', on: 'flute', line: 'tune', gain: .5, up: -12, pass: [2] },
        { play: 'arp', on: 'harp', gain: .36, at: 52, every: .5, steps: '0 2 4 5 4 2 3 2', pan: -.25 },
      ],
    },
  },

  // Stillsound: the horns call G and D, and its puzzle is to listen to them. The music stays away from every loud horn (hush in
  // coast.js), and until the beacon has its answer there is no tune at all. Afterwards the tune is made of the horns' own notes.
  coast: {
    bpm: 132, beats: 6, level: 1,
    hurt: {
      chords: 'Cmaj7 | Cmaj7 | Am7 | Am7 | Em7 | Em7 | Bm7 | Bm7', lines: {}, passes: 2, rest: 26,
      parts: [
        { play: 'pad', on: 'warm', gain: .6, at: 52 },
        { play: 'arp', on: 'harp', gain: .36, at: 52, every: 2, steps: '0 2 4', from: .2, pan: .25 },
        { play: 'bass', on: 'deep', gain: .5, from: .4 },
      ],
    },
    well: {
      chords: 'Gadd9 | D/F# | Em7 | Cmaj7 | Gadd9 | Bm7 | Cmaj7 | Dsus4 | Em7 | Bm7 | Cmaj7 | G/B | Am7 | Em7 | Cmaj7 | Dsus4',
      lines: { tune: 'D4:1 G4:1 A4:1 D5:3 | A4:4 F#4:2 | G4:3 B4:3 | E5:3 C5:3 | D4:1 G4:1 A4:1 D5:3 | F#5:3 D5:3 | E5:3 G5:3 | A4:6 | G5:3 F#5:1 E5:2 | D5:6 | E5:3 C5:3 | B4:3 D5:3 | C5:3 E5:3 | G5:4 E5:2 | E5:3 B4:3 | A4:6' }, passes: 3, rest: 28,
      parts: [
        { play: 'pad', on: 'warm', gain: .7, at: 55 },
        { play: 'bass', on: 'deep', gain: .62, night: .7 },
        { play: 'arp', on: 'harp', gain: .44, at: 50, every: 1, steps: '0 2 4 5 4 2', night: .5, pan: .25 },
        { play: 'line', on: 'reed', line: 'tune', gain: .6, night: 0, pass: [1] },
        { play: 'line', on: 'flute', line: 'tune', gain: .55, up: 12, night: 0, pass: [2] },
        { play: 'line', on: 'piano', line: 'tune', gain: .72, day: 0, night: 1, pass: [1, 2] },
      ],
    },
  },

  // Hoarfell: small cold bells over a held breath, then spring.
  ice: {
    bpm: 76, beats: 4, level: 1,
    hurt: {
      chords: 'G#m9 | G#m7 | Emaj7 | Emaj7 | C#m9 | C#m7 | D#m7 | D#m7', lines: { tune: `D#5:1 G#5:1 A#5:2 | ${rests(3)} | G#4:1 C#5:1 D#5:2 | ${rests(3)}` }, passes: 3, rest: 22,
      parts: [
        { play: 'pad', on: 'glass', gain: .42, at: 63, till: .8 },
        { play: 'pad', on: 'warm', gain: .62, at: 54, from: 0 },
        { play: 'line', on: 'bell', line: 'tune', gain: .55, pass: [0, 2] },
        { play: 'bass', on: 'deep', gain: .5, from: .2 },
        { play: 'arp', on: 'piano', gain: .4, at: 54, every: 1, steps: '0 2 4 2', from: .4, pan: .2 },
      ],
    },
    well: {
      chords: 'Badd9 | G#m7 | Emaj7 | F#sus4 | Badd9 | D#m7 | Emaj7 | F# | G#m7 | D#m7 | Emaj7 | B/D# | C#m7 | G#m7 | Emaj7 | F#sus4',
      lines: { tune: 'F#4:1 B4:1 C#5:2 | F#5:3 D#5:1 | E5:1 D#5:1 B4:2 | C#5:4 | F#4:1 B4:1 C#5:2 | F#5:2 A#5:2 | G#5:2 F#5:1 D#5:1 | C#5:4 | B4:.5 D#5:.5 G#5:2 F#5:1 | D#5:3 A#4:1 | B4:1 D#5:1 G#5:2 | F#5:4 | E5:2 G#5:2 | D#5:3 B4:1 | G#4:1 B4:1 D#5:2 | C#5:4' }, passes: 3, rest: 28,
      parts: [
        { play: 'pad', on: 'warm', gain: .7, at: 56 },
        { play: 'bass', on: 'deep', gain: .62, night: .7 },
        { play: 'arp', on: 'mallet', gain: .42, at: 54, every: .5, steps: '0 3 2 4 3 5 4 2', night: .3, pan: .3 },
        { play: 'line', on: 'piano', line: 'tune', gain: .78, night: .5, pass: [1] },
        { play: 'line', on: 'flute', line: 'tune', gain: .58, night: 0, pass: [2] },
        { play: 'line', on: 'bell', line: 'tune', gain: .42, day: 0, night: 1, pass: [2], pan: -.2 },
      ],
    },
  },

  // Driftholm: chords with no floor under them. The bass only comes in as the islands get their weight back.
  sky: {
    bpm: 88, beats: 4, level: 1,
    hurt: {
      chords: 'Asus2 | Asus2 | Emaj7 | Emaj7 | F#m9 | F#m7 | Bsus4 | Bsus4', lines: { tune: `E5:1 A5:1 B5:2 | ${rests(3)} | C#5:1 F#5:1 G#5:2 | ${rests(3)}` }, passes: 3, rest: 20,
      parts: [
        { play: 'pad', on: 'warm', gain: .62, at: 64 },
        { play: 'pad', on: 'glass', gain: .2, at: 76, till: .8, pan: -.2 },
        { play: 'line', on: 'flute', line: 'tune', gain: .42, night: .5, pass: [0, 2] },
        { play: 'arp', on: 'harp', gain: .34, at: 64, every: 1.5, steps: '0 2 4', pan: .3, pass: [1, 2] },
        { play: 'bass', on: 'deep', gain: .6, from: .3 },
      ],
    },
    well: {
      chords: 'Emaj7 | F#/E | G#m7 | D#m7 | Emaj7 | B/D# | C#m7 | F#sus4 | C#m7 | G#m7 | Emaj7 | B/D# | C#m7 | D#m7 | Emaj7 | F#sus4',
      lines: { tune: 'B4:1 E5:1 F#5:2 | A#5:3 F#5:1 | B5:2 G#5:2 | F#5:4 | B4:1 E5:1 F#5:2 | B5:2 D#6:2 | C#6:2 G#5:2 | F#5:4 | E5:2 G#5:2 | D#5:3 B4:1 | G#4:1 B4:1 E5:2 | D#5:4 | E5:1 G#5:1 C#6:2 | A#5:2 F#5:2 | G#5:2 D#5:2 | C#5:4' }, passes: 3, rest: 28,
      parts: [
        { play: 'pad', on: 'warm', gain: .68, at: 59 },
        { play: 'bass', on: 'deep', gain: .7, night: .7 },
        { play: 'arp', on: 'harp', gain: .42, at: 54, every: .5, steps: '0 2 4 5 7 5 4 2', night: .4, pan: .3 },
        { play: 'line', on: 'flute', line: 'tune', gain: .58, night: 0, pass: [1] },
        { play: 'line', on: 'piano', line: 'tune', gain: .72, night: .4, pass: [2] },
        { play: 'line', on: 'bell', line: 'tune', gain: .38, day: 0, night: 1, pass: [1], pan: -.2 },
      ],
    },
  },

  // The flooded city: the last world. Low voices under water, then the main theme, slow and whole.
  city: {
    bpm: 58, beats: 4, level: 1,
    hurt: {
      chords: 'Dm9 | Dm7 | Bbmaj7 | Bbmaj7 | Gm9 | Gm7 | Asus4 | Asus4', lines: { tune: `A3:1 D4:1 E4:2 | ${rests(3)} | D4:1 G4:1 A4:2 | ${rests(3)}` }, passes: 3, rest: 18,
      parts: [
        { play: 'pad', on: 'choir', gain: .72, at: 50 },
        { play: 'bass', on: 'deep', gain: .6 },
        { play: 'line', on: 'reed', line: 'tune', gain: .58, pass: [0, 2] },
        { play: 'arp', on: 'piano', gain: .34, at: 50, every: 2, steps: '0 3', from: .2, pan: .2 },
        { play: 'arp', on: 'bell', gain: .22, at: 69, every: 1, steps: '4 2 3 0', from: .5, pan: -.3 },
      ],
    },
    well: {
      chords: `${A} | ${B}`, lines: { tune: `${THEME.a} | ${THEME.b}` }, passes: 3, rest: 26,
      parts: [
        { play: 'pad', on: 'choir', gain: .6, at: 57 },
        { play: 'pad', on: 'warm', gain: .4, at: 50 },
        { play: 'bass', on: 'deep', gain: .65 },
        { play: 'arp', on: 'harp', gain: .4, at: 50, every: .5, steps: '0 2 4 5 7 5 4 2', night: .5, pan: .25 },
        { play: 'line', on: 'reed', line: 'tune', gain: .58, night: .3, pass: [1] },
        { play: 'line', on: 'piano', line: 'tune', gain: .7, pass: [2] },
      ],
    },
  },

  // While the last machine waits for an answer: two notes a fifth apart, and the tune asked over and over
  question: {
    bpm: 54, beats: 4, level: .85,
    well: {
      chords: 'D5 | D5 | D5 | D5', lines: { tune: `A4:1 D5:1 E5:2 | ${rests(3)}` }, passes: 99, rest: 0,
      parts: [{ play: 'pad', on: 'choir', gain: .5, at: 48 }, { play: 'bass', on: 'deep', gain: .5 }, { play: 'line', on: 'piano', line: 'tune', gain: .6 }],
    },
  },
  // Played once, starting as the camera leaves the machine: the theme enters after three bars, 11 seconds in. Every world's instrument comes back, and the last four notes are left alone.
  ending: {
    bpm: 66, beats: 4, once: true, level: 1.15,
    well: {
      chords: `D5 | Gmaj7 | Asus4 | ${A} | ${B} | ${A} | Gmaj7 | D/F# | Em7 | Asus4 | Gmaj7 | D5 | D5 | D5`,
      lines: {
        ask: `A4:1 D5:1 E5:2 | ${rests(34)}`,
        first: `${rests(3)} | ${THEME.a} | ${rests(24)}`, second: `${rests(11)} | ${THEME.b} | ${rests(16)}`, third: `${rests(19)} | ${THEME.a} | ${rests(8)}`,
        high: `${rests(11)} | D6:4 | F#6:4 | D6:4 | E6:4 | F#6:4 | D6:4 | B5:4 | A5:4 | A5:4 | F#5:4 | D6:4 | E6:4 | F#6:4 | E6:4 | D6:4 | E6:4 | ${rests(8)}`,
        last: `${rests(27)} | D5:2 B4:2 | A4:4 | G4:2 B4:2 | E5:4 | r:4 | A4:1 D5:1 E5:2 | A5:4 | r:4`,
      }, passes: 1, rest: 0,
      parts: [
        { play: 'pad', on: 'warm', gain: .75, at: 57 },
        { play: 'pad', on: 'choir', gain: .6, at: 62, bars: [1, 27] },
        { play: 'pad', on: 'glass', gain: .16, at: 74, bars: [19, 27] },
        { play: 'bass', on: 'deep', gain: .7, bars: [2, 32] },
        { play: 'line', on: 'piano', line: 'ask', gain: .8 }, { play: 'line', on: 'piano', line: 'first', gain: .95 },
        { play: 'line', on: 'reed', line: 'second', gain: .55 }, { play: 'line', on: 'flute', line: 'third', gain: .66 }, { play: 'line', on: 'piano', line: 'third', gain: .55, up: -12 },
        { play: 'line', on: 'bell', line: 'high', gain: .26, pan: .35 },
        { play: 'arp', on: 'mallet', gain: .34, at: 50, every: 1, steps: '0 2 3 4', bars: [11, 27], pan: -.3 },
        { play: 'arp', on: 'harp', gain: .4, at: 50, every: .5, steps: '0 2 4 5 7 5 4 2', bars: [15, 31], pan: .3 },
        { play: 'line', on: 'piano', line: 'last', gain: .85 },
      ],
    },
  },
};

# The game

The game opens on a ship in orbit: title, saves, planet select, then the launch and landing. ERIS lands in a meadow that is drying out. Set up a base, scan the valley, work out where the water went, and bring it back.

![The title screen](docs/title.jpg)

| Before | After |
| --- | --- |
| ![The dry meadow](docs/dry.jpg) | ![The meadow with its water back](docs/healed.jpg) |

![The meadow at night](docs/night.jpg)

Built with [Three.js](https://threejs.org) and Vite. It runs in the browser on phones and PC, and the build is a single HTML file that can later be wrapped as a phone or desktop app.

## Run it

```
cd game
npm install
npm run dev       # also prints an address for phones on the same network
npm run build     # writes dist/index.html, one self-contained file
npm test          # movement, water, save and time of day tests
```

## Controls

| | PC | Phone |
| --- | --- | --- |
| Move | WASD or arrows | Joystick; push further to run |
| Run | Shift | |
| Jump | Space, hold to go higher | Jump button, hold to go higher |
| Target | Click something | Tap something |
| Auto-target on or off | T, or ERIS's menu | ERIS's menu |
| Scan | F | Scan button |
| Interact: machines, plants, animals | E, or click the target again | Tap the target again, or the button that appears in reach |
| Look | Drag, or click empty ground to lock the mouse | Drag anywhere that isn't a button or the joystick |
| Zoom | Mouse wheel | |
| Close a message | Its X, or Escape | Its X |
| Collection log | L, or the book button | Book button |
| ERIS's colour, sound, saving and settings | C, or the face button | Face button |
| Sound on or off | M, or the speaker on the title | Speaker on the title |

## Before the landing

- Title: Continue, New game or Load game. The game saves by itself to the autosave as you play. "Save game" in ERIS's menu keeps a copy in one of three manual saves. Continue picks whichever save is newest. Starting or loading another game replaces the autosave, so the game offers to keep it first if no manual save has it. Progress from before there were saves moves into save 1.
- Planet select: swipe, tap a planet, or use the arrow buttons or keys. Sedgemere turns greener as its ponds fill. The other three worlds are placeholders that match the map on the star tablet.
- The first trip plays the launch and the landing. Later trips fly the camera down to where ERIS was left. Skip or Escape ends either one, and devices set to reduce motion go straight to the planet.
- "Return to the ship" in ERIS's menu goes back to planet select.

## Plants and animals

- Threadgrass gives seeds and thirstbulbs give juice. Picked plants grow back once ERIS has moved on.
- Dewbacks come over for seeds and mud skitters for juice. After that they are friends: dewbacks can be petted and skitters wave back.
- Petalwings, which arrive once plants recover, land on ERIS's hand.
- Moving off ends a meeting. The log counts friends, and both friends and collected items are saved. The code is in `src/pals.js`.

## Day and night

A day on Sedgemere lasts 12 minutes: nearly 8 with the sun up and a little over 4 of night. ERIS first lands in the morning, and the time of day is saved with the game.

- Shadows follow the sun. After dark the ringed moon lights the valley, stars come out, and ERIS carries a soft lamp in its eye colour.
- Dewbacks lie down to sleep and petalwings settle on bellferns. Both can still be scanned and befriended. Pond hoppers and crickets are louder.
- Fireflies come out over land that has its water back.
- `src/clock.js` sets the length of the day, how much of it is light, and the landing time. The colours are in `MEADOW_SKY` in `src/daylight.js`.
- To use it on another planet, make a clock with `makeClock`, call `buildDaylight(scene, colours)`, and pass the time to its `update` every frame. `makeClock({ fixed: .8 })` holds a planet at one time. A planet with its own lights can leave both files out.

## Sound

Every sound is made in code with the Web Audio API, so there are no audio files. Browsers stay silent until the first tap or key press. The volume is kept on the device.

- Sounds in the valley come from where they happen: they get louder as ERIS gets closer, and move left and right with the camera.
- The pumps and the turbine run in time with their moving parts and fall silent when the water is turned away.
- Footsteps change between dry ground, grass, stone and water. Insects and small calls return where the land is green again.
- To add a sound, write it in `EFFECTS` in `src/sfx.js` and call `sound.play('name')`. `MIX` in the same file sets the balance.

## How the meadow works

*Spoilers.* A spring feeds one stone channel. At the start, the first gate sends all of the water to a turbine, and the turbine powers a pump at every pond.

1. Turn the first gate away from the turbine, and the pumps stop.
2. Two more gates share the water between the east, west and south ponds. A full pond keeps its water while the pumps are off.
3. A fallen slab blocks the south channel until ERIS pushes it aside.

Plants recover outward from each pond as it fills. The dewback herd moves to water, and pond hoppers, petalwings and glass lilies only appear where there is some. The log has 13 entries: five plants, four animals and four ancient machines, one of them at the top of the ruins.

The ecodome at the base starts empty. A small living copy of everything ERIS scans appears in it, one by one, when ERIS comes back to the base.

Progress is saved in the browser. "Start over" in ERIS's menu clears this planet in the autosave. Manual saves stay as they are.

## Files

- `src/main.js`: starts the game, runs the loop and hands over from orbit to the planet
- `src/front.js`: the title, saves and planet select screens
- `src/space.js`: the ship, the planets, and the launch
- `src/flight.js`: thruster flames and re-entry heat
- `src/arrive.js`: the landing
- `src/save.js`: the autosave and three manual saves, with no rendering
- `src/meadow.js`: the first planet's game loop, and how movement drives ERIS's animation
- `src/level.js`: ground shape and solid objects, with no rendering
- `src/physics.js`: walking, jumping and collisions, with no rendering
- `src/water.js`: the water puzzle, with no rendering
- `src/clock.js`: the time of day, with no rendering
- `src/daylight.js`: sky, sun, moon, stars, fog and ERIS's lamp
- `src/world.js`: ground, ruins, plants and fireflies
- `src/living.js`: plant models, and the shader that dries plants and ground or brings them back
- `src/waterworks.js`: channels, gates, pumps, turbine, ponds and the base
- `src/life.js`: the animals and how they behave
- `src/dome.js`: what lives in the ecodome
- `src/entries.js`: names and notes in the collection log and planet select
- `src/sfx.js`: how each sound is made, and how loud it is
- `src/sound.js`: volume, position, echo and starting on the first tap
- `src/soundscape.js`: wind, water, machines and animal calls in the meadow
- `src/portraits.js`: pictures for the log
- `src/camera.js`, `src/input.js`, `src/ui.js`: camera, controls and menu
- `src/eris.js`: loads ERIS from `../concepts/eris`, so the game and the viewer share one model

If a device can't keep up, the game lowers its drawing resolution by itself.

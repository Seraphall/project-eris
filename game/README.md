# The game

ERIS lands in a meadow that is drying out. Set up a base, scan the valley, work out where the water went, and bring it back.

| Before | After |
| --- | --- |
| ![The dry meadow](docs/dry.jpg) | ![The meadow with its water back](docs/healed.jpg) |

Built with [Three.js](https://threejs.org) and Vite. It runs in the browser on phones and PC, and the build is a single HTML file that can later be wrapped as a phone or desktop app.

## Run it

```
cd game
npm install
npm run dev       # also prints an address for phones on the same network
npm run build     # writes dist/index.html, one self-contained file
npm test          # movement and collision tests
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
| Collection log | L, or the book button | Book button |
| ERIS's face, pose and colour | C, or the face button | Face button |

## Plants and animals

- Threadgrass gives seeds and thirstbulbs give juice. Picked plants grow back once ERIS has moved on.
- Dewbacks come over for seeds and mud skitters for juice. After that they are friends: dewbacks can be petted and skitters wave back.
- Petalwings, which arrive once plants recover, land on ERIS's hand.
- Moving off ends a meeting. The log counts friends, and both friends and collected items are saved. The code is in `src/pals.js`.

## How the meadow works

*Spoilers.* A spring feeds one stone channel. At the start, the first gate sends all of the water to a turbine, and the turbine powers a pump at every pond.

1. Turn the first gate away from the turbine, and the pumps stop.
2. Two more gates share the water between the east, west and south ponds. A full pond keeps its water while the pumps are off.
3. A fallen slab blocks the south channel until ERIS pushes it aside.

Plants recover outward from each pond as it fills. The dewback herd moves to water, and pond hoppers, petalwings and glass lilies only appear where there is some. The log has 13 entries: five plants, four animals and four ancient machines, one of them at the top of the ruins.

The ecodome at the base starts empty. A small living copy of everything ERIS scans appears in it, one by one, when ERIS comes back to the base.

Progress is saved in the browser. "Start over" in ERIS's menu clears it.

## Files

- `src/main.js`: the game loop, and how movement drives ERIS's animation
- `src/level.js`: ground shape and solid objects, with no rendering
- `src/physics.js`: walking, jumping and collisions, with no rendering
- `src/water.js`: the water puzzle, with no rendering
- `src/world.js`: ground, ruins, plants, sky and light
- `src/living.js`: plant models, and the shader that dries plants and ground or brings them back
- `src/waterworks.js`: channels, gates, pumps, turbine, ponds and the base
- `src/life.js`: the animals and how they behave
- `src/dome.js`: what lives in the ecodome
- `src/entries.js`: names and notes in the collection log
- `src/portraits.js`: pictures for the log
- `src/camera.js`, `src/input.js`, `src/ui.js`: camera, controls and menu
- `src/eris.js`: loads ERIS from `../concepts/eris`, so the game and the viewer share one model

If a device can't keep up, the game lowers its drawing resolution by itself.

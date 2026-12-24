# The game

The first playable prototype: the official ERIS in a small test area. It exists to get movement, camera and controls right, so it has no scanning, base or puzzles yet.

![ERIS in the test area](docs/prototype.jpg)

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
| Move | WASD or arrows | Left thumb; push further to run |
| Run | Shift | |
| Jump | Space, hold to go higher | Jump button, hold to go higher |
| Look | Drag, or click to lock the mouse | Drag on the right |
| Zoom | Mouse wheel | |
| ERIS's face, pose and colour | C, or the face button | Face button |

## Files

- `src/main.js`: the game loop, and how movement drives ERIS's animation
- `src/level.js`: ground shape and solid objects, with no rendering
- `src/physics.js`: walking, jumping and collisions, with no rendering
- `src/world.js`: everything visible except ERIS, including the shaders
- `src/camera.js`, `src/input.js`, `src/ui.js`: camera, controls and menu
- `src/eris.js`: loads ERIS from `../concepts/eris`, so the game and the viewer share one model

If a device can't keep up, the game lowers its drawing resolution by itself.

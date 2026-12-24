# ERIS robot concepts

| Design | Moves | Sets up base | Strength | Cost |
| --- | --- | --- | --- | --- |
| **Trundle** | Six wheels | Side panels become decks, the greenhouse opens, a dish rises | Hauling, building, replanting | Levels need paths or ramps |
| **Halo** | Hovers | Its ring lands, widens and raises a shelter field | Fragile habitats, ruin puzzles | Floats past most terrain obstacles |
| **Stilt** | Two wading legs | Settles low and fans its wings into a solar canopy | Wildlife, wetlands, lookouts | Legs need foot placement on slopes |

| Trundle | Halo | Stilt |
| --- | --- | --- |
| ![Trundle](previews/trundle.jpg) | ![Halo](previews/halo.jpg) | ![Stilt](previews/stilt.jpg) |

## Viewer

Open `index.html` in a browser (it loads three.js from a CDN, so you need to be online). Each robot can idle, travel, scan and set up its base. The planets and plants are test scenery, not final levels.

## Files

- `trundle.js`, `halo.js`, `stilt.js`: the robots, built and animated in code
- `kit.js`: geometry helpers, materials and shaders
- `world.js`: test planets
- `viewer.js`: camera and controls
- `models/*.glb`: idle-pose models with named parts, for importing into an engine or Blender. They have no baked animations, and the custom shaders (rim light, scan pulse, beams, shelter field) are not included.

To rebuild the models: `cd tools && npm install && CHROME=/path/to/chrome npm run export`

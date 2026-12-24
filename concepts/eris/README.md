# ERIS

Built from [Koji's sketch](reference/sketch.png), [painting](reference/painting.jpg) and [expression sheet](reference/expressions.png). Silver body, dark joints, and a screen for a face.

![The eight expressions](previews/eris-expressions.jpg)

| Idle | Scanning | Pointing | Sitting |
| --- | --- | --- | --- |
| ![Idle](previews/eris.jpg) | ![Scanning](previews/eris-scan.jpg) | ![Pointing](previews/eris-point.jpg) | ![Sitting](previews/eris-sit.jpg) |

- **Scanner:** the left hand folds, the cuff opens, a lens slides out and the fingers lock around it.
- **Expressions:** neutral, happy, love, surprised, confused, speechless, angry and alert. Each one sets the visor, the ears (solid plates that turn on a hinge) and any floating symbols, and works with every pose.
- **Colour variants:** silver, charcoal, forest, ocean, ember, sunflower, blossom and twilight. Each sets the shell, accents, hands, joints and eyes; the scanner light follows the eyes.
- **Poses:** idle, walk, scan, reach out, point, proud, sit. The game adds run, jump and fall.

![The eight colour variants](previews/eris-variants.jpg)

### Using the variants in a game

`models/eris-skins.json` lists every variant. Its `Shell`, `Accent`, `Hands`, `Joints` and `Eyes` keys match the material names in `eris.glb` and `eris-scanning.glb`, so one model covers all eight: look up each material by name and set its colour (for `Eyes`, set the emissive colour too). The `Screen` material shows the face as a texture, which has to be redrawn or tinted with `Eyes`; `Alert` is the background of the Alert face. To add a variant, add an entry to `skins.js` and run the export.

## Earlier concepts

| Design | Moves | Sets up base | Strength | Cost |
| --- | --- | --- | --- | --- |
| **Trundle** | Six wheels | Side panels become decks, the greenhouse opens, a dish rises | Hauling, building, replanting | Levels need paths or ramps |
| **Halo** | Hovers | Its ring lands, widens and raises a shelter field | Fragile habitats, ruin puzzles | Floats past most terrain obstacles |
| **Stilt** | Two wading legs | Settles low and fans its wings into a solar canopy | Wildlife, wetlands, lookouts | Legs need foot placement on slopes |

| Trundle | Halo | Stilt |
| --- | --- | --- |
| ![Trundle](previews/trundle.jpg) | ![Halo](previews/halo.jpg) | ![Stilt](previews/stilt.jpg) |

## Viewer

Open `index.html` in a browser (it loads three.js from a CDN, so you need to be online). The planets and plants are test scenery, not final levels.

## Files

- `eris.js`: ERIS, posed with inverse kinematics
- `skins.js`: the colour variants
- `faces.js`: the visor expressions, drawn on a canvas
- `trundle.js`, `halo.js`, `stilt.js`: the earlier robots, built and animated in code
- `kit.js`: geometry helpers, materials and shaders
- `world.js`: test planets
- `viewer.js`: camera and controls
- `models/*.glb`: posed models with named parts (`eris.glb` idle, `eris-scanning.glb` with the scanner out), for importing into an engine or Blender. They have no baked animations, and the custom shaders (rim light, scan pulse, beams, shelter field) are not included.

To rebuild the models: `cd tools && npm install && CHROME=/path/to/chrome npm run export`

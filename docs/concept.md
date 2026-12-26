# Game concept

## Premise

An ancient civilization once colonized this planetary system, then vanished. Its work left every ecosystem damaged, each in a different way and to a different degree. A ship visits the planets and sends down a robot called ERIS, the Ecosystem Research and Identification Scanner.

## What the player does

1. Land ERIS on a planet and set up a base of operations.
2. Explore, and scan plants and wildlife to fill in a collection log.
3. Find out what is harming the ecosystem.
4. Solve that planet's unique problem and repair the damage.

The puzzle is working out the right fix for each problem. The collection log is the long-term goal that runs alongside it. Everything scanned also gets a place in that planet's ecodome, and the ship's observatory shows all of them.

## ERIS

A small humanoid scout with a silver body. Its face is a screen, and its expressions and moving ears show its mood. One hand transforms into the scanner. See [the design](../concepts/eris/README.md).

## Style

Low-poly 3D with shaders.

## Engine and platforms

Three.js, running in the browser on mobile and PC. It can be wrapped as an app later.

## Planets

1. **Sedgemere, the drying meadow** (playable; the name is a draft). Ancient pumps still drain the river. The player stops them and redirects the water.
2. **Gloamwold, the night forest** (playable; the name is a draft). A forest that lived by its own glow, on the side of a world that never sees its star. Ancient lamps have burned there ever since. The player uses mirrors and moonlight to make them believe it is morning.

## Structure

The ship is the first place in the game and the hub for the rest. ERIS wakes up there, walks to the star map, and comes back between planets. It wakes up room by room as worlds recover. The cockpit is a locked room that even ERIS can't enter.

Planets are open. Most can be visited very early, and every planet has areas that need things made on other planets. The base is a working field station with a greenhouse and a wildlife bay, and the workshop that upgrades ERIS is on the ship. Puzzles and lore link the planets through the ancient civilization that ruined them.

## Still to decide

- The next planets
- The other two worlds on the planet select, which are placeholders
- What the clear lens from Gloamwold is for, and what opens the ship's sealed door

# Cutscene repaint — plan and progress

Goal: the pre-flight briefing cutscenes (`src/ui/cutscene/`, 15 world arrivals + the campaign opening) read as painted,
realistic scenes instead of flat toy shapes. Same 2D canvas, same timing, same lines, same beats.

## Approach

1. Foundations: `noise.js` (1D/2D value noise, fbm, ridged) and `tex.js` (cached texture tiles: grit, rock, grime;
   cached soft sprites for clouds). Both fall back to plain drawing on the `verify:story` stub context.
2. Kit primitives (lift every shot at once): ridges (fbm profile, lit and shadowed facets, gullies, texture), clouds
   (soft lit puff banks), ground (grit, irregular stones), moon (craters, terminator), person (tapered limbs, shaped
   torso, suit/coat/cloak with folds, helmet with visor), lander (dropship hull, canopy, gear, nozzles, weathering),
   hauler, dark ship, glove, block (irregular faceted chunk).
3. `props.js`: shared realistic structures (industrial buildings, stacks, tanks, domes, lattice masts, pipes, rocks,
   single massifs/volcanoes, crates) lit from the scene's key light.
4. Scene files: replace every rectangle/triangle stand-in with the props above, scene by scene.
5. Render every shot to stills (headless, offscreen script), inspect, fix; `npm run verify`, `npm run build`.

## Progress

- [x] Foundations (`noise.js`, `tex.js`)
- [x] Kit primitives (ridges with lit-facet rims, clouds, ground, moon, person, lander, hauler, dark ship, glove, block,
      soft mist wisps in `drift`)
- [x] props.js (plus `valve`, `reedBed`)
- [x] intro (salt/tank/foundry panels, guardian hull and rig, hydraulic struts, star-map planets, comms bay)
- [x] worlds-a + plots-a (Erebus, Tallow, Lanternfall, Ligar, Bellows)
- [x] worlds-b + plots-b (Ember Reach, Mirrowen, Kettle, Teeter, Verdigris)
- [x] worlds-c + plots-c (Brinewire, Quicklight, Lodestone, Thornmere, Cinder Halo)
- [x] Stills inspected (headless render, one frame per beat, all 16 cutscenes)
- [x] verify + build

Not checked: live playback in the app (motion at speed, frame rate on a phone), phone letterboxing.

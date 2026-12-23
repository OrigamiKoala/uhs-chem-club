# Tallow, photographed (2026-12-23)

The owner's order: make Tallow completely photorealistic; build without minding the cost, then optimize at the end; leave the story animations and
intros as they were filmed. The walk, the doors, the benches, their pictures and the 3D Off game are unchanged. Sources and authors:
`public/textures/tallow/LICENSE.md`.

## What was built

| Part | How | Where |
|---|---|---|
| Sky | A photographed sky (4096 x 1024, stored as the root of its light), its sun turned and lowered to the world's. The air's colour in the fog is the same picture, blurred | `tallow/atmosphere.js` `skyLight`, `tlAir` |
| Light | Sun to sky 4.2 to 1, exposure 0.78 | `daylight.js`, `stage.js` |
| Pan | Salt crust composed from three scans (9 m tile), with ridges the eye's ray walks through near the feet and that shade each other | `tallow/terrain.js` |
| Skins | One picture pair a material family, laid by world metres, two readings mixed so no tile repeats, weather and salt creep over them | `tallow/skin.js`, `pictures.js`, `surfaces.js` |
| Halls | Translucent and missing roof sheets, sun shafts in the dust, high-bay lamps, door light in the cover mask, an eye that opens indoors | `halls.js`, `hall-plan.js` (`roofLights`, `hallOpenings`), `shafts.js`, `tallow.js` `adaptEye` |
| Props | Sixteen scanned objects on one sheet, with colliders | `props.js`, `world-data/tallow-props.json`, `real/props.bin` |
| Rock, ponds, far plant | Scanned rock over the mesas and islands; brine with a crystal margin; the far refinery in the scanned concrete | `rock.js`, `brine.js`, `vista.js` |

The pictures are ready before the world is shown (`prepare()` in `pictures.js`, called from `stage.js`). With no pictures (Node checks) every skin falls
back to the mean colour of its scan. A skin's material says that mean in `userData.skinMean`; the light bake and the pixel map read it.

## The optimization pass, done last

- **Memory.** About 822 MB of pictures on the GPU came down to about 300 MB: 2048 only for the pan, cladding, hall floors and props' sheet, 1024 for the
  rest. A phone takes `real/small/`, half of each side, a quarter of that.
- **Ground.** The ray through the crust takes 7 to 20 steps by its length and distance instead of 22, ends at 24 m, and is left out on a phone.
- **Skins.** The second reading is taken only where it shows and never past 60 m; anisotropy 4, not 8.
- **Drawing.** Props merged over 28 m cells, none indoors casts a sun shadow, the two heaviest were cut to 6,000 and 3,600 triangles, and a hall's dust is
  drawn only from within 8 m.

Measured at the landing spot in a software renderer (WebGL 2, 480 x 270), which exaggerates picture reads: about 0.9 s a frame against 0.6 to 0.75 s for
the old world, and 0.16 s against 0.21 s with the picture shrunk to almost nothing (so the vertex and draw side costs no more than before). **No frame
time has been measured on a real GPU**; that is worth doing on the slowest desktop the game supports.

## Checked

Stills were looked at in the WebGL 2 build only (desktop and phone sizes). Headless Chromium's software WebGPU loses its device while drawing the ship, so
the desktop WebGPU picture (every lamp lit, TRAA, occlusion) **has not been seen**; all 143 of Tallow's WGSL modules were compiled by Chromium without an
error. If the halls look too bright there, `adaptEye` in `tallow.js` is the one number to turn.

## Tools

`python3 -I tools/scans/prep_tallow.py <downloads> public/textures/tallow/real [part…]` and `node tools/scans/prep_tallow_props.mjs <downloads>
public/textures/tallow/real src/three/world-data/tallow-props.json` remake the files. `node tools/tallow-stills.mjs <outdir> <views>` takes stills.

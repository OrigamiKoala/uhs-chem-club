# Kettle, photographed (2026-12-23)

The owner's order: make Kettle completely photorealistic; build without minding the rendering limits, then optimize at the very end; do not refilm the
videos. The walk, the doors, the benches and their pictures, the story animations and the intros are unchanged; the 3D Off game changed only by its re-baked
map. Sources and authors: `public/textures/kettle/LICENSE.md`.

## What was built

| Part | How | Where |
|---|---|---|
| Sky, light, air | A photographed sky (4096 x 1024, stored as the root of its light), its sun turned and raised to the world's; the haze takes its colour from the same picture, blurred; the bright air round the sun is held under the point where its clouds burn out | `kettle/atmosphere.js` |
| Ground | Cracked soda crust, trodden cinder, slag and ore, mixed by one 512 x 512 map of the site (cinder, slag, ore, ruts); puddles in the hollows; bedded rock on the mesas | `terrain.js` `groundMap`, `createKettleGround` |
| Skins | One picture pair a material family, laid by world metres; a coursed one is never mixed with itself. Damp, soot and salt are laid by the shader, not in the tile, so no tile shows its repeat | `skin.js`, `pictures.js`, `grime.js` |
| Building | Gabled roofs, ridge ventilator, real windows cut in the walls, roof lights, piers, joists, purlins, downpipes; the sun's shafts in the halls' dust | `roof-plan.js`, `works.js` |
| Furnace | Riveted shells, galleries, ladders, bustle pipe and tuyeres; a tap hole and a sand-banked runner with iron that skins over and tears | `plant.js`, `molten.js` |
| Bays | Riveted vessels, bunkers, hoppers, a bricked ladle, heaps with their own lumps, racks of scanned crates and casks | `gear.js`, `stations.js` |
| Loose things | Twenty-four scanned objects on one picture, with colliders; the nave's overhead crane | `props.js`, `world-data/kettle-props.json`, `real/props.bin` |
| Smoke | Forty-eight soft puffs lit by the sun's direction | `plant.js` `buildSmoke` |

The pictures of the sky and the ground and the shapes are fetched before the world is built (`prepare()`, called from `stage.js`); the skins land during the
flight. With no pictures (Node checks) a skin falls back to its mean colour and a scanned piece to a box of its true size.

`kit.js` is shared with six other worlds and changed by one opt-in value (`w.lampColor`). The windows' inner panes are the one new thing that gives light
(`M.pane`): they are as bright as the day behind their dirt, and `verify:kettle` names them.

## The optimization pass, done last

- **Shapes.** 1,265,000 triangles in the world came down to 744,000: loose lumps are twenty facets each, not a hundred-odd; the shelf scans were cut by half
  or more. A phone gets two in five of the lumps.
- **Sun shadows.** Only what the sun can reach casts one: the yard, the two halls, the charge bank and the pit. Lumps cast none.
- **Pictures.** 433 MB on the GPU came down to 351 MB (88 MB on a phone, which takes `real/small/`): 2048 only for the crust, the brick and the
  corrugated sheet. The ground read 19 pictures in one shader, and WebGPU allows 16; the heaps now wear the cinder's own scan, tinted.
- **Air.** A hall's dust is drawn only from within 14 m of it. The spill at the foot of each heap is a group of its own, so the one out of view is not drawn.

Counted in the WebGL 2 build, all passes of a frame, old world against new (draws / thousand triangles): from the spawn 435/488 against 534/1436, in the nave
450/636 against 513/1812, in the cast house 237/512 against 230/1161, before the slag tip 142/397 against 65/480. So there are about two and a half times
the triangles, and at most a quarter more draws. `verify:kettle` held the world to 566 draws and 900,000 triangles.

**Since then** the works has been built out (`kettle-grand-works.md`, 2026-12-27), which also replaced that budget with one for the dearest view.

## Not tested

Stills were looked at in the WebGL 2 build only. Headless Chromium's software WebGPU loses its device in this container, so the desktop WebGPU picture
(every lamp lit, TRAA, occlusion, the sun's shadow map) **has not been seen**, and **no frame time has been measured on a real GPU**. If the halls look too
bright there, `adaptEye` in `kettle.js` is the number to turn.

## Tools

`python3 -I tools/scans/prep_kettle_real.py <downloads> public/textures/kettle/real [part…]` and `node tools/scans/prep_tallow_props.mjs <downloads>
public/textures/kettle/real src/three/world-data/kettle-props.json tools/scans/prep_kettle_props.txt 8 3` remake the files.
`node tools/tallow-stills.mjs <outdir> <views> --world=kettle` takes stills.

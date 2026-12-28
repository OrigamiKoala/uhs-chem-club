# The Avalon's interior, photographed (2026-12-28)

The owner's order: make the interior of the ship completely photorealistic; do not worry about rendering limits while building; optimise at the very end.
The rooms, the doors, the walk, the terminals and the 3D Off game's rules stay as they are. What it replaced is in `archive/2026-12-28/ship/`.

## What makes it look real

1. **The light is worked out, not guessed.** Every lamp aboard is fixed, so a path tracer lights the ship once (`tools/bake-ship.mjs`,
   `tools/ship-bake/trace.cpp`): lamps as the shapes they are, seven bounces, soft shadow under everything, colour carried from one surface to the next.
   The live point lights, the hemisphere light and the studio environment are gone.
2. **Every surface is a photograph of one**, in true metres, painted over: paint chips to steel on broken edges, dirt lies in the world across the joints.
3. **What is paint is not metal to the light, and what is bare metal is, all over.**
4. **Things are modelled**: keyboards with their caps, switch decks, rack equipment, cushions, cloth suits, pressed seat backs; nothing that stands
   proud is drawn on a texture any more. Twenty-four scanned things lie about the rooms.

## Parts

| Part | Where |
|---|---|
| Surfaces from ambientCG scans | `tools/scans/prep_ship_real.py` → `public/textures/ship/real/`, `small/` |
| The coat: one shader patch for paint, metal and cloth | `ship/skins.js`, palette in `ship/materials.js` |
| Scanned props from Poly Haven | `tools/scans/prep_ship_props.{txt,mjs}`, `ship/props.js`; where they lie: `ship/stowage.js` |
| Keyboards, switch decks, rack units | `ship/controls.js` |
| Turned rims, bevelled plates, cushions, sleeves | `ship/kit.js` (`cylGeo`, `plateGeo`, `soft`, `sleeve`) |
| Lamps and their strengths, read by game and bake | `ship/light-plan.js` |
| Which faces hold a piece of the light map | `ship/charts.js` |
| The light at run time | `ship/light.js` |
| The bake | `tools/bake-ship.mjs`, `tools/ship-bake/{trace.cpp,pack.py}` |
| Stills of any view | `tools/ship-stills.mjs` |

## The light, three readings

- **Sheet** (`sheet.webp`): irradiance on each flat face, a texel every 28 mm. **Open** (`open.webp`): how shut in each point is, for reflections.
- **Volume** (`light.bin`): a 14 cm grid of mean radiance and the way it comes from. Round, small and moving things read it, and the lean of a scanned
  normal on a face the sheet lights.
- **Probes** (`probes.webp`): a room seen from its middle, five blurs, drawn into the room's own box: what metal, glass and enamel reflect.

The bake carries a fingerprint of the build. If the ship has changed since, the sheet is dropped and the volume lights everything; `verify:ship` fails.

## Traps met

- A stock material with a `normalMap` runs three's own normal-map code before a patch's `normal`: on a uv that holds facts, that is noise in squares of
  pixels. The coat starts from `normalViewGeometry`.
- Enamel's relief leans two or three steps of 255 as scanned, and JPEG squares showed in every reflection: the prep stretches each skin's relief to fill
  the byte and `skins.js` takes it back (`GAIN`; the prep prints it).
- A cushion's rumple must die at its seams or its faces part.
- Which way a cushion's triangle faces comes from the face it is on, not from the cushion's middle: on thin cloth that test turned some inside out.
- A flood fill for "inside the ship" leaks through any crack: the bake lets the sky in only through glass.

## Drawing it cheaply (last)

- Every fixed part is merged by room and by material; a room whose door is shut is not drawn (`ship.showRooms`).
- No live lamps and no shadow maps: a pixel reads the baked light instead of looping over lamps.
- Coats of one kind share a shader; props share one sheet and one shader.
- Normals are JPEG and colours WebP, sized by skin; phones take the half-size set.

Draw calls and triangles for the same view, WebGL 2 build, 1280 x 720 (`tools/ship-stills.mjs --webgl`):

| View | Before the rework | Now |
|---|---|---|
| Spine | 297 / 280 k | 171 / 272 k |
| Bridge | 82 / 178 k | 84 / 228 k |
| Berth | 124 / 211 k | 95 / 266 k |
| Engine room | 80 / 175 k | 83 / 197 k |

Not measured: frame time on a real graphics card, and the desktop WebGPU picture. The machine this was built on has no GPU and its software WebGPU loses
the device on this scene, so only the WebGL 2 build has been looked at.

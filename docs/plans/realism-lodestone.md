# Realism pass: Lodestone

Started 2026-11-28. Art only: no site, layout, collider, bay, walk or bench behaviour changes. Follows the Tallow,
Lanternfall, Bellows, Ember, Kettle, Mirrowen, Teeter, Verdigris, Brinewire and Quicklight passes, and reuses their
shared loader (`src/three/materials/texture-pack.js`) and Kettle's opt-in built kit (`kettle/kit.js`, `builtKit`).

## The real place

Lodestone is a slot canyon cut 4–30 m down through a tableland of banded iron formation, in a hot semi-arid climate
with rare violent floods. The rock is about 2.5 billion years old: beds a few centimetres to a metre thick of red
jasper and grey chert alternating with steel-grey hematite and black magnetite, flat-lying, broken by vertical joints
into blocks, so the walls stand as stacked ledges (the hard iron beds) over cut-back soft beds, and fall as tabular
blocks. The floor is a dry wash: red lateritic grit and gravel with black iron sand along the last runnel. On top, a
flat stony tableland that breaks off in stepped scarps ("breakaways"). The Fifth's gear in the alcoves is
mid-20th-century mine steel, left for decades: rusted, the paint mostly gone.

References (descriptions, not images in the repo):

1. Karijini gorges, Pilbara (Dales, Hancock, Weano): red and blue-grey banded iron in thin flaggy beds, the walls a
   staircase of ledges and joint-blocks, the floor of red grit and fallen slabs.
2. Antelope / Arizona slot canyons: the light in a deep slot is all bounce, warm orange off the walls, the sky a
   bright strip overhead; the floor in shade.
3. Pilbara breakaways and mesas: flat-topped hills with a cap of hard rock over a stepped scree slope, horizontal
   ledges all round, the plain between stony and red.
4. Abandoned Pilbara mine camps (Wittenoom era): rusted drums, A-frame ropeway pylons and conveyor galleries in
   weathered, rust-streaked steel.
5. Desert wash floors: fine red soil with angular pebbles, darker where the last flow left iron sand and silt.

## What looks fake (before shots: `docs/images/realism-lodestone/before-*.jpg`)

Shots taken at 3D On (T4) in the app's browser pane (canvas 1536 × 1152). The world was entered with
`stage.enterLodestoneScene()`; for each shot the camera was placed and turned with `camera.lookAt`, the world updated
four times and the scene rendered straight to the canvas (no HUD), then read back.

| # | View | Camera | Look at |
|---|---|---|---|
| 0 | overview (extra) | (90, 60, 120) | (0, −8, 20) |
| 1 | spawn, toward the cleft | (44, 1.6, 86) | (30, 1.6, 74) |
| 2 | core store host (q1) from its mouth | 8 m out from the plate | the plate |
| 3 | drum gallery host (q4) from its mouth | 8 m out from the plate | the plate |
| 4 | bench lean-in (q1) | 1.9 m out from the plate, 0.85 m over it | the plate |
| 5 | far horizon from the hollow | (50, 1.6, 90) | (400, 8, 140) |
| 6 | the floor at eye height | (−10, 1.6 over floor, 58) | 2.5 m ahead |
| 7 | down the second run (extra) | (−10, 1.6 over floor, 46) | (20, 2 over floor, 40) |

1. **Spawn.** Ground and walls are the same Worley "crazy paving" (procedural plates 0.8 m across, deep dark
   grooves): it reads as tiled pavement, not grit or rock (procedural texture, scale). The walls are smooth folded
   sheets, a rolled carpet with stripes on it, no ledges, no joints (shape). The lamp post and gallows are bare boxes
   (shape).
2. **Core store.** Nearly black: one pendant lamp, no bounce off the rock (light). The roof underside is wavy and
   covered in zebra contour lines where the fine beds cross the undulation (shape, texture aliasing). Racks are bare
   bars (shape).
3. **Drum gallery.** As 2, darker still; the beds alias into hairlines across the back wall (texture).
4. **Bench lean-in.** The cased instrument and the plate are legible. The wall behind is crazy paving with hairline
   stripes.
5. **Horizon.** The ship fills the view (pad); beyond, the wall's stripes and paving and a smooth dune of a hill.
6. **Floor close-up.** Large pillow-like plates with black grooves: a quilt, not gravel (texture, scale). No iron sand,
   no pebbles, no talus at the wall foot (grime, ground contact).
7. **Canyon run.** Walls bulge like a draped cloth; fine bands alias into dozens of hairlines (shape, texture); the
   floor meets the wall with nothing between (ground contact); flat dim light.
0. **Overview (not a player view).** The tableland is soft dunes, not a flat stony plateau with breakaways; the
   alcoves' roof blocks stand a metre proud of the tableland as square slabs; the butte is a smooth 11-sided drum
   (far shape).

## CC0 textures (option A, the owner's choice)

All from Poly Haven (every asset CC0 1.0; polyhaven.com/license checked 2026-11-28). 1K JPG, graded and re-encoded by
`tools/textures/prep_lodestone.py`. `public/textures/lodestone/LICENSE.md` lists each file, its authors and grading.

| Pack | Source | Real tile | Used on |
|---|---|---|---|
| `face` | [cliff_side](https://polyhaven.com/a/cliff_side) | 1.83 m | the canyon's faces, the alcoves' roofs, fallen blocks (grain and relief under the banded colour) |
| `floor` | [red_laterite_soil_stones](https://polyhaven.com/a/red_laterite_soil_stones) | 2.0 m | the ground mesh: the hollow, the wash floor, the alcoves |
| `rust` | [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02) | 1.0 m | the Fifth's rusted, cast and dark steel in the hosts and the yard |

Sizes on disk are listed under "What was done".

## Decisions taken without asking

- **The banded colour stays procedural.** The beds must run level and unbroken across ground, faces and roofs
  (`rock.js`); a photo cannot do that. The `face` photo is graded to a neutral grey and supplies only grain and relief
  under the bands; the shader normalises the grain by the map's mean so the bands keep their colour.
- **Two rock materials instead of one** (ground and faces), so each gets its own photo. Same draws (they were
  already separate meshes).
- **Kettle's built kit on for Lodestone** (`builtKit = true`), as in Teeter and Verdigris.
- **Drawn-only relief on the far tableland** (breakaway terraces), as Verdigris did: the height field, the walk and
  every check stand on `field.height`, unchanged; the far country (phys `ambient`) is placed on the drawn height.

## Ordered changes and their checks

1. Plan, before shots, packs (this file). Check: licences, sizes.
2. Shape: faces at finer resolution with ledges (hard iron beds proud, soft beds cut back, joint blocks) inside the
   same 0.15–0.95 m setback; roof undersides flatter, roof tops following the tableland; fallen blocks as tabular
   slabs; talus chips at the wall foot; built kit for the hosts and plant; the butte as a layered mesa; breakaway
   terraces on the far tableland. Check: `verify:lodestone` (overlap, buried, walk, hosts), `verify:bench`, perf.
3. Texture: three packs dressed at T4; metric repeats; world variation with anti-tile on the floor; the fine beds
   anti-aliased; the floor's iron sand. Check: `verify:normals`, after shots.
4. Light: warmer, brighter bounce in the slot (hemisphere ground and environment floor), sun unchanged. Light count
   unchanged. Check: after shots 2–4 (bench lean-in legible), `verify:lodestone` lamp checks.

## Progress

- [x] Before shots (6 + 2 extras)
- [x] Textures chosen, downloaded, graded, licence recorded
- [x] Shape
- [x] Texture
- [x] Light
- [x] Verify + perf
- [x] After shots (the same 8)

## What was done (2026-11-28)

| # | Change | Where |
|---|---|---|
| Shape | Faces rebuilt at 0.7 m × 0.45 m (were 1.0 × 1.15) with LEDGES: the iron-rich beds stand proud, the jasper and chert between are cut back under them, each bed broken by vertical joints into blocks 1.4–3.6 m long that stand a little in or out; still 0.15–0.93 m behind the walk's edge | `lodestone/terrain.js` `faceSetback`, `buildFaceGeometry` |
| Shape | Ledges keyed to the beds the colour is drawn from: the bed noise now uses a sin-free hash, the same in GLSL and JS (`bedHardness`, `bedY`) | `lodestone/rock.js` |
| Shape | Alcove roof undersides flat bedding planes (were wavy); roof tops follow the tableland + 0.45 m (were a metre over its highest corner) | `roughBlock` |
| Shape | Fallen blocks as tabular slabs with knocked-off corners and spalled faces (were flattened dodecahedra), inside the old envelope | `slabRockGeometry`, `plant.js` `buildRockfall` |
| Shape | Talus: ~2,000 chips and spalls in drifts between the walk's edge and the faces, none in an alcove, one instanced draw | `buildTalus` |
| Shape | Hosts, lamps and plant on Kettle's built kit (`builtKit = true`) | `lodestone.js` |
| Shape | The butte a layered mesa: scree skirt, alternating cliffs and ledges, buttresses and gullies, flat top | `plant.js` `buildFarCountry` |
| Shape | Breakaway terraces on the far tableland, drawn mesh only; the far country stands on the drawn height | `makeDrawnHeight` |
| Texture | Three CC0 packs dressed at T4, repeats metric (faces 1 uv = 3 m → 1.83 m photo; ground 1 uv = 7 m → 2 m photo; steel 1 m) | `initPacks` |
| Texture | Ground and faces split into two materials (`M.ground`, `M.rock`), same draws | `initMaterials` |
| Texture | The beds take their grain from the map divided by its mean (`grainMean` uniform), so a grey photo gives relief and joints and the beds keep their colour | `bandRock` |
| Texture | Thin beds box-filtered over the pixel footprint (no more hairline aliasing), and pinching and swelling a few cm along the wall | `lsBeds` |
| Texture | A flood line on every face: darker and smoother below a ragged line ~0.85 m up, a thin pale silt line at it; the ground dark with iron sand in the crease at each wall's foot | `lsFoot` attribute, `bandRock` |
| Texture | World variation on the floor (tone drift, anti-tile) and desert-varnish streaks down the faces | `addWorldVariation` |
| Texture | Roof uvs laid flat on the underside and top (were smeared along x + z) | `roughBlock` |
| Light | Hemisphere 1.25 → 1.45, bounce `#4a3428` → `#7c4a32` (the red rock's own bounce); environment floor `#4e3a30` → `#7a4632`, environment 0.75 → 0.9; sun 1.85 → 1.7; exposure 1.1 → 1.2 | `lodestone/atmosphere.js`, `lodestone.js`, `stage.js` |

Light count unchanged: Directional 1, Hemisphere 1, pooled Point 3. Nothing in `world-data/lodestone.json`, the plan,
the colliders, the cover mask, the sites or the benches was changed.

### Numbers

`node tools/perf-worlds.mjs lodestone ligar` (T4):

| | draws | triangles | shadow-caster triangles | Node build |
|---|---|---|---|---|
| before | 170 | 306k | 151k | 372 ms |
| after | 171 | 627k | 421k | 1.0–2.1 s (noisy run to run) |
| budget | ≤ 566 | ≤ 900k | | |

Download added at 3D On: 1.4 MB (9 JPGs: face 0.50, floor 0.66, rust 0.26), fetched after the world is built and
uploaded as each lands. Of the extra 321k triangles, about 180k are the finer faces, the rest the built kit's chamfers
and the talus. The faces cast shadows, so caster triangles grew with them; the shadow map rests while idle
(`shadow-pace.js`).

### After shots (`docs/images/realism-lodestone/after-*.jpg`)

0. Overview: banded, ledged walls; the butte (top right) a stepped mesa. The tableland still reads as soft relief
   from this height (see "Left out").
1. Spawn: the hollow's walls stacked ledges of banded iron with joint blocks; the floor red grit and pebbles instead
   of crazy paving.
2. Core store: flat bedding-plane roof lit warm by the lamps; strata on the walls; the racks chamfered. Still dim at
   the mouth (lamp-lit only, by design).
3. Drum gallery: roof and walls read as rock; still the darkest host (its lamps are at the back).
4. Bench lean-in: plate, cased instrument and pieces unchanged and legible; the wall behind is jointed strata.
5. Horizon: grit floor, the hollow wall's ledges with talus at its foot.
6. Floor: photographed red grit at true size, iron sand dark in the crease, talus along both walls.
7. Canyon run: ledged walls with undercut soft beds, the beds no longer aliasing, warm bounce on the walls, talus.

### Left out, and why

- **The bench and its cased instrument.** They are the shared bay bench (`bench-bay.js`) and the teaching surface;
  so is `M.darkSteel` (the bench frame), which keeps its procedural paint.
- **Brighter alcoves.** They are lit by their lamps and a fraction of the sky (`canyon-plan.js` cover boxes). More
  light there means more lamp intensity or more sky through the mask, both of which the cover and lamp checks guard;
  the bounce and exposure changes lifted them part way.
- **Real plateau relief from the overview.** The far ground's cells grow to tens of metres, too coarse to draw
  breakaway scarps; the terraces show only near the walk's square. The overview is not a player view.
- **Photographs for the drums and dark steel.** Painted drums keep their paint; the rust photo is on the rusted and
  cast steel only.
- **Lamp posts and the gallows in the hollow** (Ember's shared `buildLampPost`): they get the built kit's chamfers, no
  new construction, since Ember's plant is shared.

### Asset licences

All three packs are Poly Haven CC0; `public/textures/lodestone/LICENSE.md` lists asset, authors, real size and grading.
Retired code: `archive/2026-11-28/lodestone-realism/` (the source files as they were, with a README).

### Checks (2026-11-28)

`npm run verify:lodestone` → `LODESTONE OK`; `npm run verify:bench` → `BENCHES OK`; `npm run verify:normals` →
`All normal-map checks pass.`; `npm run verify` → `1 FAILURE(S)`: every check passed except `verify:thornmere`
(`3 reachable places lie under a body lower than 2 m`), which is Thornmere's own realism pass, in progress in another
session in this checkout at the time; nothing in this pass touches Thornmere. `npm run build` → `built in 8.13s`.

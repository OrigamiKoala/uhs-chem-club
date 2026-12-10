# Realism pass: Cinder Halo

Started 2026-11-28. Art only: no site, layout, collider, bay, walk or bench behaviour changes. Follows the Ember,
Kettle and Verdigris passes and reuses their shared pieces: the pack loader (`src/three/materials/texture-pack.js`),
Ember's world-metre ground shader (`ember/ground.js`, used as is, with Cinder Halo's own tiles and means handed in as
uniform values) and Kettle's chamfered and turned shapes (`kettle/kit.js`, `chamferBoxGeometry`, `turnedGeometry`).

## The real place

Cinder Halo is a field of young impact craters punched into a plain of black basaltic cinder, in a cold, dry, high-ash
climate under a ringed sky. The crater walls are the ejecta in section: fractured dark rock in rough layers, darker
below each rim, with dry gullies down the fall line and talus at the foot. The floors are pale packed ash; the great
crater's floor was fused to a dark glass by the runaway chain. The works are about forty years old and abandoned in a
hurry: six shielded cells of poured concrete (plywood-formed, form-tie holes in a grid, dark stains at the foot and
run-marks under the roof edge), the split containment dome of the reactor, and steel gone dull and rusted at its joints.

References (descriptions, not images in the repo):

1. Meteor Crater (Arizona) and the Kīlauea Iki pit: a raised, broken rim; walls of layered rock in section with talus
   aprons; a flat, pale floor.
2. Sunset Crater and the Craters of the Moon cinder fields (Idaho): a black cinder plain, the grit a few millimetres to
   a few centimetres, nearly colourless in flat light.
3. 1960s–80s hot cells and reactor buildings (Dounreay, Hanford): monolithic poured concrete, form-tie holes on a
   0.6 m grid, chamfered arrises, a roof coping, steel door frames, dark damp bands at the foot.
4. Trinity Site's trinitite and fused desert floors: a dark green-black glassy crust, smoother and glossier than the
   ground round it.
5. Abandoned cooling towers (Chernobyl's unfinished tower 5, Wyhl): a hyperbolic concrete shell broken at its lip, its
   inside showing through the gap.

## What looks fake (before shots: `docs/images/realism-cinderhalo/before-*.jpg`)

Shots taken at 3D On (T4) in the app's browser pane (canvas 1536 × 1152), straight from the world's scene with no HUD:
`stage.enterCinderHaloScene()`, a camera placed and turned with `lookAt`, three world updates, one render, read back.

| # | View | Camera | Look at |
|---|---|---|---|
| 0 | overview (extra) | (110, 60, 90) | (0, -10, -10) |
| 1 | spawn, toward the great crater | (0, ground + 1.6, 60) | (0, -8, -12) |
| 2 | drum store (site-1) from its crater floor | (-50, ground + 1.6, 30) | (-72, 1, 25) |
| 3 | pool hall (site-6) from its crater floor | (40, ground + 1.6, 12) | (44, -9.5, 36) |
| 4 | bench lean-in (site-2) | 1.9 m out from the plate, 0.85 m over it | the plate |
| 5 | far horizon, north to the cooling tower | (0, ground + 1.6, 40) | (-30, 12, 230) |
| 6 | ground at eye height (crater 3) | (-23, ground + 1.6, -66) | (-22.2, ground, -63.4) |
| 7 | the Core from the arena mark (extra) | (0, ground + 1.6, 4) | (0, -9, -26) |

1. **Spawn.** The ground is one procedural tile (`cinderRoad`) at 7 m: red-brown blobs and dimples in a visible grid,
   reading as pavers, not cinder (texture, scale). The crater walls are the same tile smeared down the slope (planar
   uvs on a slope). The rims are smooth domes (shape). The stack is a plain cylinder. Light flat (strong hemisphere).
2. **Drum store.** The concrete is a precast-panel map stretched once over each box face, so its panels and tie holes
   change size from box to box (texture, scale); the vault shows a tiny panel grid. Every wall is a knife-edged box
   (shape). The walls stand on the ground with no contact darkening (light).
3. **Pool hall.** As 2: panels of a different size on every box; roof slabs and the monitor read as stacked crates.
4. **Bench lean-in.** The plate and instrument read; the lamp pool needs a few frames to come up (shots after this
   take more frames).
5. **Horizon.** The cooling tower is three stacked rings of boxes (shape). The west craters are tori.
6. **Ground close-up.** Fist-sized dimples and blobs at 7 m, no grain, no stones; the wall behind is the same pattern.
7. **Core.** The dome reads as a whole helmet; the staves are textured boxes with clean tops; the fallen plates are
   flat slabs; no rubble or reinforcement at the split.

Not touched: the mystery intro's ore drums near the spawn (a story prop of the shared intro system, not world art).

## CC0 textures (option A, the owner's choice)

All from Poly Haven (every asset CC0 1.0; polyhaven.com/license checked 2026-11-28). 1K JPG, graded and re-encoded by
`tools/textures/prep_cinderhalo.py`. `public/textures/cinderhalo/LICENSE.md` lists each file, its authors and grading.

| Pack | Source | Real tile | Used on | On disk |
|---|---|---|---|---|
| `cinder` | [rock_ground](https://polyhaven.com/a/rock_ground) | 1.5 m | ground, level and gentle (plain, floors, cuttings) | 0.88 MB |
| `rock` | [dark_rock_02](https://polyhaven.com/a/dark_rock_02) | 2.0 m | ground, steep (crater walls, rims), triplanar | 0.41 MB |
| `concrete` | [concrete_wall_006](https://polyhaven.com/a/concrete_wall_006) | 2.0 m | cells, vestibules, roofs, the Core's dome, the stack and tower | 0.54 MB |

1.8 MB in all (9 files), fetched only at 3D On (T4), after the world is built, each uploaded as it lands.
No metal pack: the steel is mostly small parts inside lamp-lit cells; it gets metric uvs and shapes instead.

## Decisions taken without asking

- **Ember's ground shader, reused as is.** Cinder Halo's ground has the same problem (planar uvs on steep walls) and
  the same answer: world-metre projection, cinder from above, rock triplanar by slope, anti-tile, far sample, contact
  darkening. `patchEmberGround` is called unchanged; Cinder Halo writes its own tile sizes and photo means into the
  uniforms. A small extra patch of Cinder Halo's own makes the great crater's fused floor glossy and smooth.
- **The concrete gets its own world-uv clones** (`addWorldBoxUV` + `addWorldVariation`), so the bench, which shares
  `M.darkSteel`, `M.benchTop` and `M.catwalk`, is untouched. The hosts' steel gets metric clones too.
- **Shapes stay inside the boxes they replace** (chamfers and bevels cut in), so overlap, bay and cell-size checks read
  the same envelopes. New exterior parts (copings, door frames) sit on the cells' own walls, not on the walk.
- **Crater-wall gullies go into the height field, outside the walk only.** `verify:cinderhalo` holds the drawn ground
  to the one height field, so relief cannot be drawn-only. The new term is multiplied by the same fade from the walk's
  edge that the rim and rock already use, so every walkable point keeps its height (checked: floors flat, flood fill
  and layout file unchanged).

## Ordered changes and their checks

1. Plan, before shots, packs (this file). Check: licence, sizes.
2. Shape: chamfered cells and turned drums, casks and columns; copings and door frames; the Core's broken stave tops,
   rubble and bars at the split; the cooling tower as a broken hyperbolic shell; lathed crater rims in the west;
   gullies and ledges on the crater walls. Check: `verify:cinderhalo`, `verify:bench`, perf.
3. Texture: ground shader with packs; concrete world uvs, variation and run-streaks; steel at metric scale; packs at T4.
   Check: `verify:normals`, after shots.
4. Light: less hemisphere, darker bounce, stronger sun, environment down; contact darkening at every cell and the Core.
   Light count unchanged. Check: after shots, bench lean-in legible.

## Progress

- [x] Before shots (6 + 2 extras)
- [x] Textures chosen, downloaded, graded, licence recorded
- [x] Shape
- [x] Texture
- [x] Light
- [x] Verify + perf
- [x] After shots (the same 8 views)

## What was done (2026-11-28)

| # | Change | Where |
|---|---|---|
| Shape | Every box in the cells chamfered (4.5 cm on walls and slabs, less on small parts) and every cylinder turned with bevelled rims, inside the envelope of the stock shape, uvs in metres with a seeded offset | `cinderhalo/stations.js` `kitFor` |
| Shape | Copings of dressed lengths round the flat roofs (cells 2, 4, 5), oversailing 5 cm; a coping on each vestibule roof | `stations.js` `coping`, `shell` |
| Shape | Steel angle frames at each vestibule's opening, a lining and head round each inner door, a steel sill | `stations.js` `shell` |
| Shape | Drums with two rolled hoops and rolled chimes; casks with lid studs and a base ring; a conduit from every lamp along the soffit to the side wall | `stations.js` |
| Shape | The Core: staves chamfered, the torn ones broken in two steps with reinforcing bars bent out of the break; the dome a 0.5 m thick shell with a ragged edge round the split and a hole at the crown, inside visible; the vessel turned, open, flanged, with 28 studs; the head a dished cap; spalled lumps at the foot of the break, all inside the Core's collider; each fallen plate bent once and ribbed underneath | `cinderhalo/plant.js` `buildCore`, `brokenShell` |
| Shape | The cooling tower as one hyperbolic shell (throat at 78 % of the height) 0.8 m thick, its lip torn over a sixth of its round toward the walk, on 40 pairs of raking legs; the stack turned with proud bands and a gallery; the west craters' rims lathed and roughened (were tori) | `plant.js` `buildVista`, `towerShell` |
| Shape | Gullies down every crater wall, in the one height field, zero on the walk and within 1.2 m of it; the layout file regenerates byte-for-byte | `cinderhalo/site-plan.js` `gullies` |
| Texture | Ground in world metres (Ember's shader with Cinder Halo's tiles and means): grit from above on the level, fractured rock triplanar on the walls, anti-tile, far sample, cavity darkening | `cinderhalo/ground.js`, `initTerrain` |
| Texture | The great crater's fused floor glossy and smooth (roughness 0.22–0.44 with a slow mottle, 70 % of the grit's relief taken out), level ground only | `ground.js` `patchCinderGround` |
| Texture | Concrete laid from world position at one density (4.8 m procedural pour, 2 m photo), tone and roughness drift, run-streaks; the photographed pour at T4 | `cinderhalo.js` `initMaterials`, `initPacks` |
| Texture | Steel on metric clones (a panel the same size on a bracket and a truss), world variation, rust dulled to brown | `cinderhalo.js` `metricClone` |
| Texture | Vertex paint: the plain's cinder darker, the wall bands cooler and darker (were warm brown) | `cinderhalo/terrain.js` `TINT` |
| Light | Contact darkening on the ground round every cell and vestibule (12 boxes) and the Core and its plates (7 circles), in the procedural fallback too | `cinderhalo.js` `initContacts` |
| Light | Sun 1.85 → 2.3; hemisphere 1.45 → 1.05 with the bounce darkened to the cinder's (#6a6056 → #3e3934); environment 0.85 → 0.7, its floor darker | `cinderhalo/atmosphere.js`, `cinderhalo.js` |

Light count unchanged: Directional 1, Hemisphere 1, pooled Point 3 (42 lamps). Exposure unchanged (1.12). Nothing in
`world-data/cinderhalo.json`, the colliders, the sites, the cover boxes or the benches was changed.

### Numbers

`node tools/perf-worlds.mjs cinderhalo ligar` (T4):

| | draws | triangles | shadow-caster triangles | Node build |
|---|---|---|---|---|
| before | 142 | 151k | 16k | 289 ms |
| after | 158 | 246k | 88k | 384 ms |
| budget | ≤ 566 | ≤ 900k | | |

Download added at 3D On: 1.8 MB (9 JPGs), fetched after the world is built and uploaded as each lands.

### After shots (`docs/images/realism-cinderhalo/after-*.jpg`)

0. Overview: grey-black ground with grit; cells in poured concrete with copings; the tower a broken hyperbolic shell.
1. Spawn: crushed grit at true size instead of blob pavers; the cutting's walls are fractured rock with gullies.
2. Drum store: poured concrete with form-tie holes at one size on every wall, run-marks, chamfered arrises, a dark
   contact band where the walls meet the ash.
3. Pool hall: as 2; the roofs carry copings; the broken tower behind is a shell, not rings of boxes.
4. Bench lean-in: the plate, case and tube are unchanged and read as before (the cell is lamp-lit only, by design).
5. Horizon: the cooling tower torn at its lip on its leg ring; the rims and plain in grit.
6. Ground: rock fragments and grit at their real size; the wall behind is fractured rock, not the ground's pattern.
7. Core: torn staves with bars, a thick broken dome open over the split, a flanged open vessel, spalled lumps, bent
   plates in dull steel.

### Left out, and why

- **The mystery intro's ore drums** near the spawn (bright orange): a story prop of the shared intro system
  (`src/npc/intros/cinderhalo.js`, `three/mystery/`), not world art.
- **The bench, its plate and its cased instrument** (`bench-bay.js`, shared): the teaching surface.
- **A metal pack.** The steel is mostly small parts inside lamp-lit cells; metric clones of the procedural plate do the
  job without 0.6 MB more download.
- **The landing pad and lamp posts** come from Ember's `plant.js` (shared builders); untouched.
- **The cells' interiors** gain no new bodies at standing height: the cell-size, dog-leg and one-floor checks measure
  them, and a lean-in must stay clear.
- **The Core dome's broken edge** steps in 0.4 m cells; a finer edge would cost triangles for something seen from
  20 m away.

### Asset licences

All three packs are Poly Haven CC0; `public/textures/cinderhalo/LICENSE.md` lists asset, authors, real size and
grading. Retired code: `archive/2026-11-28/cinderhalo-realism/` (the source files as they were, with a README).

### Checks (2026-11-28)

`npm run verify:cinderhalo` → `ALL CINDER HALO CHECKS PASSED`; `npm run verify:bench` → `BENCHES OK`;
`npm run verify:normals` → `All normal-map checks pass.`; `npm run verify` → 41 of 42 checks ok, `verify:thornmere`
failed (`3 reachable places lie under a body lower than 2 m, first at (4, -34.5)`). That failure comes from another
session's uncommitted Thornmere realism work in the same tree, which imports nothing this pass changed. `verify-all`
stops before the build on a failure, so `npm run build` was run on its own: `✓ built`.

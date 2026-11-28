# Realism pass: Thornmere

Started and finished 2026-11-28. Art only: no site, layout, collider, bay, walk, flood fill or bench behaviour changes.
Follows the Tallow … Verdigris passes and reuses their shared loader (`src/three/materials/texture-pack.js`) and Kettle's
built shapes (`kettle/kit.js` `chamferBoxGeometry`, `turnedGeometry`).

## The real place

Thornmere is a drowned forest on an asphalt lake, like Pitch Lake in Trinidad or the La Brea seeps on a much larger
scale. It is warm, humid and overcast. The lake surface is tar: black, wet-glossy in its folds, dulled where dust and
dried skin lie on it. The mounds are hardened pitch, whose crust crazes in the sun into plates a hand to a forearm
across, grey-brown on top and black and wet where the lake meets it. Rainwater lies in the hollows. The stumps are the
remains of giant trees, perhaps two or three centuries dead, with deep vertical bark furrows, buttressed feet and
broken tops. The works built into them are 19th-century tar-distilling plant: riveted iron and copper, oak piles and
decks, a brick kiln. The Fifth's armour is cast iron plate.

References (descriptions, not images in the repo):

1. Pitch Lake, Trinidad: a grey, wrinkled asphalt crust with folds and cracks, dark glossy tar where it is fresh, and
   rainwater pools lying in the hollows.
2. Giant sequoia stumps (the Discovery Tree stump, Converse Basin): a stump wide enough to stand a room on, deep
   furrowed bark, a flared foot, a sawn or ragged top.
3. Bald-cypress swamps (Atchafalaya): grey dead snags standing in dark water to the horizon, broken off at uneven
   heights, a few with one limb left.
4. Scandinavian tar kilns (tjärdal) and 19th-century wood-distillation works: brick kilns, copper condensers, oak piles.
5. Old ships' armour and cast plate: dark, pitted iron in overlapping plates, rust streaks under each lap.

## What looks fake (before shots: `docs/images/realism-thornmere/before-*.jpg`)

Shots taken at 3D On (T4) in the app's browser pane (canvas 1536 × 1152). The world was entered with
`stage.enterThornmereScene()`. For each shot the camera was placed and turned with `camera.lookAt`, the world updated
once and the scene rendered straight to the canvas (no HUD), then read back.

| # | View | Camera | Look at |
|---|---|---|---|
| 0 | overview (extra) | (110, 60, 110) | (0, 0, 0) |
| 1 | spawn | (0, eye, 46) | (-16, 2.2, 28) |
| 2 | tapped stump (q1) from the approach | (-24, eye, 44) | (-38.7, 4, 29.3) |
| 3 | tar still (q2) from the ridge | (-19, eye, 18) | (0.85, 4.5, 5.47) |
| 4 | bench lean-in (q1) | 1.9 m out from the plate, 0.85 m over it | the plate |
| 5 | far horizon from the pad | (0, eye, 60) | (0, 8, 400) |
| 6 | the crust at eye height | (8, eye, 56) | (10, ground, 53) |

1. **Spawn.** The tar is a flat, matte grey-black plane with no sheen (texture, light). The ground's procedural
   "cracked pitch" reads as giant cobbles a metre across with soft black grout (texture, scale). The rooms are dark
   boxes (shape, light).
2. **Tapped stump.** The hollow stump is 28 identical boxes, square-topped, with knife edges and the procedural bark
   stretched across each face (shape, texture). It is almost black: the room's square cover box reaches past its
   round wall, so the outside of the wall loses the sun and the sky (light). It stands on the ground with no foot, no
   flare and no contact shade (shape, light).
3. **Tar still.** Staves as knife-edged boxes, the bark smeared (stretched uvs), the iron bands flat strips (shape,
   texture).
4. **Bench lean-in.** The plate and instrument are legible. The wall behind is dark stretched stripes (texture).
5. **Horizon.** The snags are 7-sided cones, all sharpened to a point (shape). The tar is flat (texture). The near
   crust repeats as cobbles (texture).
6. **Ground close-up.** Cobbles 1 m across, the same tile visible every 7 m; the shore is a hard bank into a flat
   plane (texture, scale).

## CC0 textures (option A, the owner's choice)

All from Poly Haven. Every Poly Haven asset is CC0 1.0 (polyhaven.com/license, checked 2026-11-28). 1K JPG, graded and
re-encoded by `tools/textures/prep_thornmere.py`. `public/textures/thornmere/LICENSE.md` lists each file, its authors
and the grading.

| Pack | Source | Real tile | Used on | Size |
|---|---|---|---|---|
| `ground` | [mud_cracked_dry_riverbed_002](https://polyhaven.com/a/mud_cracked_dry_riverbed_002) | 2.0 m | the whole crust (tinted by the terrain's vertex colours) | 0.64 MB |
| `bark` | [bark_willow_02](https://polyhaven.com/a/bark_willow_02) | 2.15 m | stumps, crowns, the gate's towers, snags | 0.66 MB |
| `root` | [japanese_cedar_bark](https://polyhaven.com/a/japanese_cedar_bark) | 1 × 2 m | the vault's roots, the fallen trunk's heartwood | 0.26 MB |
| `plate` | [metal_plate_02](https://polyhaven.com/a/metal_plate_02) | 2.0 m | steel and dark steel fittings | 0.28 MB |
| `rust` | [rust_coarse_01](https://polyhaven.com/a/rust_coarse_01) | 2.2 m | rusted iron; the armour's relief and roughness | 0.34 MB |
| `planks` | [weathered_planks](https://polyhaven.com/a/weathered_planks) | 2.0 m | the pit's piles, deck and shelves | 0.27 MB |

On disk: 2.5 MB in all (18 files), fetched only at 3D On, after the world is built.

## Decisions taken without asking

- **Thornmere's own kit is built, not Kettle's.** `stations.js` `kitFor` keeps its verbs (and its lamp) but makes
  every box a chamfered box and every cylinder a bevelled turned one, with uvs in metres and a seeded offset (Kettle's
  geometry functions). The bench, the lamp posts and the landing pad keep stock uvs and wear stock-repeat twins
  (`M.benchDark`, `M.steelStock`, `M.darkSteelStock`, `M.rustedStock`, `M.concreteStock`).
- **Wood is a new module, `thornmere/trunk.js`**, because a tree is not a box or a lathe: `stumpWall` (a thick, furrowed,
  buttressed wall of bark with a ragged top, in pieces), `trunkGeometry` (furrowed, flared, sawn or broken),
  `rootGeometry` (a furrowed tube along a curve), `furrowCylinder` (furrows the fallen trunk's shells in place). Each
  bakes vertex colour (soaked foot, dark furrows, dark heartwood). The bark materials have `…V` twins that read it.
- **The cover mask is round for round rooms.** The square cover box of a round room reached past its wall and blacked
  out the outside of the wall. `thornmere/cover.js` `set` now takes an optional `round` radius per box (opt-in;
  Thornmere is the only user). The four round rooms use it; the fallen trunk and the plate works keep their boxes.
  `coverBoxes()` and the check that every room is inside one are unchanged.
- **The armour keeps its own paint.** The rust photo's colour repeated over forty plates read as tiles; the armour
  takes only its relief and roughness (`dressFromPack` `albedo: false`).
- **The tar is re-made procedurally** (`tarSkin`), not photographed: a 24 m tile of low folds, near-black, glossy with
  dull dusty patches, over world variation with anti-tile.
- **Pools are flat marks on the crust** (`phys: 'ground'`, feathered by vertex alpha), never in a room, on the pad or
  near a shore.

## Ordered changes and their checks

1. Plan, before shots, packs (this file). Check: licences, sizes.
2. Shape: built kit; stump wall, crowns, trunks, roots, furrowed shells; leaning piles; eroded pitch cone; pools.
   Check: `verify:thornmere` (overlap, buried, low overhead, room size, walk), `verify:bench`, perf.
3. Texture: six packs at T4; metric repeats; world variation; the tar line; contact shade baked into the ground.
   Check: `verify:normals`, after shots.
4. Light: sun up, hemisphere down with a darker bounce off the pitch, environment down, sky brighter toward the sun;
   round cover masks. Light count unchanged. Check: after shots 1–6 (bench lean-in legible), lamp checks.

## Progress

- [x] Before shots (6 + overview)
- [x] Textures chosen, downloaded, graded, licence recorded
- [x] Shape
- [x] Texture
- [x] Light
- [x] Verify + perf
- [x] After shots (the same 7, plus two extras: the gate and inside the root vault)

## What was done (2026-11-28)

| Area | Change | Where |
|---|---|---|
| Shape | Every kit box chamfered (up to 4 cm) and every cylinder bevelled, uvs in metres; pipes get flanges; each lamp a shade on its rod | `stations.js` `kitFor` |
| Shape | The tapped stump: one bark wall 1 m thick, furrowed outside, buttressed at its foot (the buttresses die away by the door's lamp), broken off raggedly between 6 and 9 m, in 27 pieces; a broken crown inside its top | `stations.js` `buildTappedStump`, `trunk.js` `stumpWall` |
| Shape | The root vault: 16 roots bowing out as they fall and spreading into the ground; the tree's foot as a furrowed roof with an underside, its trunk furrowed | `buildMirrorVault`, `rootGeometry`, `trunkGeometry` |
| Shape | The pit: piles of differing girth, each a little off plumb; a footing course under the kiln | `buildWoodAcidPit` |
| Shape | The fallen trunk: its shells furrowed (grooves cut in only, faded out at the foot so it stands where it stood) | `buildFallenTrunk`, `furrowCylinder` |
| Shape | The plate works' stumps and the gate's towers: furrowed trunks (sawn, no flare where the walk runs close); the gate's plates each a little out of true | `buildPlateWorks`, `plant.js` |
| Shape | The far country: snags furrowed, flared and broken; limbs taper; the far giant, the fortress stumps and the fallen stem as trunks; the pitch cone eroded | `plant.js` `buildVista` |
| Shape | Rain pools in the hollows of the mound tops, feathered at the edge | `plant.js` `buildPools` |
| Texture | Six CC0 packs dressed at T4; every repeat metric | `thornmere.js` `initMaterials`, `initPacks` |
| Texture | World variation on bark, timber, metal, concrete, ground and tar; streaks on the metal | `initMaterials`, `initTerrain` |
| Texture | The tar line: black and glossy where the tar meets the mounds and creeps up the snags | `thornmere/grime.js` |
| Texture | The tar re-made: low folds, glossy, dull dusty patches, a 24 m tile with anti-tile | `thornmere-textures.js` `tarSkin` |
| Texture | Contact shade baked into the ground's colour at the foot of every round room's wall, and each room's floor shaded | `terrain.js` `contactShade` |
| Light | Sun 1.25 → 1.65; hemisphere 1.35 → 1.02, its bounce darker (`#2a2620`, the pitch); environment 0.6 → 0.52, its floor darker; the sky brighter toward the sun | `thornmere/atmosphere.js`, `thornmere.js` |
| Light | Round cover masks for the round rooms (the outside of a stump keeps the day) | `thornmere/cover.js`, `thornmere.js` |
| Merge | `mergeStatic` / `consolidateStatic` keep the `color` attribute (the bark's baked shade); without it the merged bark drew black | `thornmere.js` |

Light count unchanged: Directional 1, Hemisphere 1, pooled Point 3. Exposure unchanged (1.05). Nothing in
`world-data/thornmere.json`, `site-plan.js`, the colliders, the sites or the benches was changed.

### Numbers

`node tools/perf-worlds.mjs thornmere ligar` (T4):

| | draws | triangles | shadow-caster triangles | Node build |
|---|---|---|---|---|
| before | 172 | 150k | 16k | 174 ms |
| after | 186 | 267k | 104k | 277 ms |
| budget | ≤ 566 | ≤ 900k | | |

Download added at 3D On: 2.5 MB (18 JPGs), fetched after the world is built and uploaded as each lands.

### After shots (`docs/images/realism-thornmere/after-*.jpg`)

0. Overview: furrowed stumps with ragged tops, a roof of bark over the root vault, an eroded pitch cone, glossy tar.
1. Spawn: the tar reads as a glossy black sheet with slow folds; the stump and the still are bark, not boxes.
2. Tapped stump: one bark wall with furrows, buttressed at its foot and ragged at the top, lit by the day.
3. Tar still: photographed bark staves with chamfered edges and iron bands; the crust at true size.
4. Bench lean-in: the plate, the instrument and the jars are unchanged and legible; the wall behind is bark.
5. Horizon: broken, flared snags; the crust in plates a hand across; the tar no longer tiles in squares.
6. Ground: crazed pitch crust at real size; the shore dark and glossy where it meets the lake.
7. Gate (after only): furrowed towers, dark iron plates each a little out of true, rain pools on the crust.
8. Root vault (after only): bowed roots and the roof's underside in lamp light.

### Left out, and why

- **The bench's cased instrument and plate.** They are the bench's (`bench-bay.js`, shared) and the teaching surface.
- **Eroding the mounds' flanks.** The drawn ground is checked to be the walk's height field (`verify:thornmere`), and
  everything below the walk is under the tar.
- **The tar still's staves as one wall.** It is a stump "cut level and banded with iron"; the staves read as that once
  chamfered and photographed.
- **The plate works' racks.** Chamfered and dressed, no new construction: they sit in their own deep shade.
- **Photographs on the brick kiln and the copper.** Small, lamp-lit, and inside rooms; plain materials stay.
- **Lamp posts and the pad.** Ember's shared builders (`ember/plant.js`); left as they are.

### Asset licences

All six packs are Poly Haven CC0; `public/textures/thornmere/LICENSE.md` lists asset, authors, real size and grading.
Retired code: `archive/2026-11-28/thornmere-realism/` (the source files as they were, with a README).

### Checks (2026-11-28)

`npm run verify:thornmere` → `ALL THORNMERE CHECKS PASSED`; `npm run verify:bench` → `BENCHES OK`;
`npm run verify:normals` → `All normal-map checks pass.`; `npm run verify` → `ALL 42 CHECKS + BUILD OK in 280.17s`.

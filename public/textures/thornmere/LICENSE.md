# Thornmere textures: sources and licence

Every file here is derived from a Poly Haven texture. Poly Haven publishes all of its assets under
**CC0 1.0 Universal** (public domain dedication; https://polyhaven.com/license, checked 2026-11-28). No attribution
is required; the authors are listed anyway.

| File prefix | Poly Haven asset | Author(s) | Real size of one tile | Maps taken (1K JPG) |
|---|---|---|---|---|
| `ground_` | [mud_cracked_dry_riverbed_002](https://polyhaven.com/a/mud_cracked_dry_riverbed_002) | Dimitrios Savva, Dario Barresi | 2.0 m | diff, nor_gl, arm |
| `bark_` | [bark_willow_02](https://polyhaven.com/a/bark_willow_02) | Charlotte Baglioni | 2.15 m | diff, nor_gl, arm |
| `root_` | [japanese_cedar_bark](https://polyhaven.com/a/japanese_cedar_bark) | Charlotte Baglioni | 1 × 2 m | diff, nor_gl, arm |
| `plate_` | [metal_plate_02](https://polyhaven.com/a/metal_plate_02) | Rob Tuytel | 2.0 m | diff, nor_gl, arm |
| `rust_` | [rust_coarse_01](https://polyhaven.com/a/rust_coarse_01) | Dimitrios Savva, Rico Cilliers | 2.2 m | diff, nor_gl, arm |
| `planks_` | [weathered_planks](https://polyhaven.com/a/weathered_planks) | Dimitrios Savva, Dario Barresi | 2.0 m | diff, nor_gl, arm |

## What was changed

Downloaded 2026-11-28 at 1K and re-encoded as JPEG (quality 70–80) by `tools/textures/prep_thornmere.py`.

- `*_diff.jpg`: graded for Thornmere. Saturation × 0.12 (ground), × 0.45 (bark), × 0.4 (root), × 0.3 (plate),
  × 0.6 (rust), × 0.4 (planks); mean value set per pack; value clamped to 0.04–0.9 so no albedo is pure black or white.
  The ground is kept pale and nearly grey: the terrain's vertex colours tint it.
- `root_*`: the photo is 1 × 2 m; it is kept at that aspect at half size (512 × 1024).
- `*_nor.jpg`: the OpenGL-convention (`nor_gl`) normal map, unchanged apart from re-encoding.
- `*_arm.jpg`: Poly Haven's packed map, R = ambient occlusion, G = roughness (stretched into a per-pack range),
  B = metalness (kept for `plate` and `rust`, zeroed for the rest).

Total: 2.5 MB (18 files), fetched only at 3D On (T4).

## `real/`: the photographs and scans of the photoreal pass

All from Poly Haven, **CC0 1.0**, fetched 2026-12-22. Packed by `tools/scans/prep_images.py`, `tools/scans/prep_models.mjs` and
`tools/scans/make_sprays.py`, whose headers say how each file is laid out. Fetched only when Thornmere is entered at 3D On.

| Files | Poly Haven asset | Author(s) |
|---|---|---|
| `sky` | [kloofendal_overcast_puresky](https://polyhaven.com/a/kloofendal_overcast_puresky) | Greg Zaal |
| `mud_c`, `mud_n` | [brown_mud_03](https://polyhaven.com/a/brown_mud_03) | Rob Tuytel |
| `litter_c`, `litter_n` | [mud_forest](https://polyhaven.com/a/mud_forest) | eye-candy.xyz |
| `moss_c`, `moss_n` | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) | Rob Tuytel |
| `oak_*` | [jolcham_oak_bark_01](https://polyhaven.com/a/jolcham_oak_bark_01) | Charlotte Baglioni |
| `mossbark_*` | [bark_brown_02](https://polyhaven.com/a/bark_brown_02) | Rob Tuytel |
| `rocka_*`, `rockb_*` | [rock_moss_set_01](https://polyhaven.com/a/rock_moss_set_01), [rock_moss_set_02](https://polyhaven.com/a/rock_moss_set_02) | Kless Gyzen |
| `stumpa_*`, `stumpb_*` | [tree_stump_01](https://polyhaven.com/a/tree_stump_01), [tree_stump_02](https://polyhaven.com/a/tree_stump_02) | Rob Tuytel |
| `loga_*` | [dead_tree_trunk](https://polyhaven.com/a/dead_tree_trunk) | Rob Tuytel |
| `logb_*` | [dead_tree_trunk_02](https://polyhaven.com/a/dead_tree_trunk_02) | Jenelle van Heerden, Rico Cilliers |
| `stick_*` | [dry_branches_medium_01](https://polyhaven.com/a/dry_branches_medium_01) | Rico Cilliers |
| `chip_*` | [bark_debris_01](https://polyhaven.com/a/bark_debris_01) | Greg Zaal, Jenelle van Heerden |
| `rootsa_*` | [pine_roots](https://polyhaven.com/a/pine_roots) | Rob Tuytel |
| `rootsc_*` | [root_cluster_02](https://polyhaven.com/a/root_cluster_02) | Jenelle van Heerden |
| `fern` | [fern_02](https://polyhaven.com/a/fern_02) | Rob Tuytel, Rico Cilliers |
| `grass` | [grass_medium_01](https://polyhaven.com/a/grass_medium_01) | Rob Tuytel, Rico Cilliers |
| `spray` | made here from the leaves of [jacaranda_tree](https://polyhaven.com/a/jacaranda_tree) | Rob Tuytel, Rico Cilliers |
| `beard`, `limbs` | drawn here by our own scripts | – |
| `models.bin`, `models.json` | the shapes of the rocks, stumps, logs, sticks, bark, roots, ferns and grass above, cut down | as above |

## Borrowed from other worlds

The tar works also uses packs that other worlds already ship, all CC0; sources and authors are in each folder's own file:
`verdigris/brick`, `brinewire/roof`, `kettle/concrete` and `lanternfall/plate`. Nothing is copied here.

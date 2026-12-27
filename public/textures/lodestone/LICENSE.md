# Lodestone textures: sources and licence

The world itself wears only `real/` (at the foot of this file). `face_`, `floor_` and `rust_` dressed it until 2026-12-26; the briefing films' scenes
(`tools/briefing-films/films/unit12.py`, `erebus.py`) still read them.

Every file here is derived from a Poly Haven texture. Poly Haven publishes all of its assets under
**CC0 1.0 Universal** (public domain dedication; https://polyhaven.com/license, checked 2026-11-28). No attribution is
required; the authors are listed anyway.

| File prefix | Poly Haven asset | Author(s) | Real size of one tile | Maps taken (1K JPG) |
|---|---|---|---|---|
| `face_` | [cliff_side](https://polyhaven.com/a/cliff_side) | James Ray Cock, Dario Barresi (photography), Jenelle van Heerden (processing) | 1.83 m | diff, nor_gl, arm |
| `floor_` | [red_laterite_soil_stones](https://polyhaven.com/a/red_laterite_soil_stones) | Amal Kumar | 2.0 m | diff, nor_gl, arm |
| `rust_` | [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02) | Rob Tuytel | 1.0 m | diff, nor_gl, arm |

## What was changed

Downloaded 2026-11-28 at 1K and re-encoded as JPEG (quality 68–80) by `tools/textures/prep_lodestone.py`; 1.4 MB in
all.

- `face_diff.jpg`: saturation × 0.1 (near-grey), contrast × 1.25. The rock's colour is drawn by height in the world
  (`rock.js`, now in `archive/2026-12-26/lodestone-procedural/`); this map gives only grain, joints and relief. Mean linear luminance 0.24.
- `floor_diff.jpg`: saturation × 0.85, contrast × 1.1, a touch cooler. Mean linear luminance 0.076.
- `rust_diff.jpg`: saturation × 0.55, warmed toward brown. Mean linear luminance 0.099.
- Every albedo clamped to 0.04–0.88, so nothing is pure black or white.
- `*_nor.jpg`: the OpenGL-convention (`nor_gl`) normal map, unchanged apart from re-encoding.
- `*_arm.jpg`: Poly Haven's packed map, R = ambient occlusion, G = roughness, B = metalness. `face` and `floor` have
  metalness zeroed and roughness remapped (face 0.62–0.95, floor 0.78–1.0); `rust` keeps its own.

## `real/` (the photographed canyon, 2026-12-26)

All CC0 1.0 from polyhaven.com, fetched 2026-12-26; prepared by `tools/scans/prep_lodestone_real.py` and `prep_lodestone_props.mjs`. Phones read the
smaller copies in `real/small/`.

- Sky (`sky.jpg`): wasteland_clouds_puresky
- Surfaces: cliff_side, dark_rock_02 (rock); dry_riverbed_rock, red_laterite_soil_stones, terrain_red_01, rocky_trail (ground); rusty_metal_02,
  rusty_metal_04, rust_coarse_01, green_metal_rust, corrugated_iron_02, worn_corrugated_iron (metal); weathered_planks, wood_planks_grey (timber);
  concrete_wall_008
- Things, on one sheet (`props.bin`, `props_*.jpg`): barrel_03, old_military_compressor, portable_generator, portable_welding_cart, old_drill_press,
  the utility and power boxes, worn_metal_rack, industrial_storage_cart, tool_cart, metal_tool_chest, portable_searchlight, industrial_microscope,
  bench_vice_01, metal_office_desk, metal_stool_01, vintage_radio_transceiver, metal_toolbox, metal_jerrycan, wooden_crate_01, wooden_crate_02,
  old_military_crate, hand_truck, wooden_ladder, rusted_spade_01, picke_dirty_01, sledgehammer_01, old_tyre, concrete_road_barrier, small_lpg_tank,
  Lantern_01, overhead_crane, cement_bag
- Stones and plants (`wild.bin`, `wild_*.jpg`): namaqualand_boulder_02 to 06, rock_07, rock_09, quiver_tree_01, quiver_tree_02, dead_quiver_trunk,
  dead_quiver_branch_01 and the dry branches listed in `prep_lodestone_props.mjs`
- `rock.bin` is ours: the canyon's walls, carved by `tools/scans/gen_lodestone_rock.py`. The grass is Verdigris's sheet (its own LICENSE.md)

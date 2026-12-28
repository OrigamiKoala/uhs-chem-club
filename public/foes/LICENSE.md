# The bosses' bodies: sources and licence

The bodies in this folder are built and lit by `tools/foe-forge/` (Blender) from Poly Haven photoscans and tiles, joined with parts
modelled by our own scripts. Poly Haven publishes all of its assets under **CC0 1.0 Universal** (public domain dedication;
https://polyhaven.com/license). No attribution is required; the authors are listed anyway. Fetched 2026-12-28.

| Kind | Poly Haven asset | Author(s) | Used in |
|---|---|---|---|
| scan | [dead_tree_trunk](https://polyhaven.com/a/dead_tree_trunk) | Rob Tuytel | bogwalker, flanker, sorter, twin |
| scan | [dead_tree_trunk_02](https://polyhaven.com/a/dead_tree_trunk_02) | Jenelle van Heerden, Rico Cilliers | sorter, static |
| scan | [dead_quiver_trunk](https://polyhaven.com/a/dead_quiver_trunk) | James Ray Cock, Dario Barresi, Rico Cilliers | bogwalker |
| scan | [tree_stump_01](https://polyhaven.com/a/tree_stump_01) | Rob Tuytel | weaver |
| scan | [dry_branches_medium_01](https://polyhaven.com/a/dry_branches_medium_01) | Rico Cilliers | sorter, twin, weaver |
| scan | [wine_barrel_01](https://polyhaven.com/a/wine_barrel_01) | James Ray Cock | bogwalker |
| scan | [barrel_03](https://polyhaven.com/a/barrel_03) | Serhii Khromov | bogwalker |
| scan | [barrel_stove](https://polyhaven.com/a/barrel_stove) | MP | bogwalker, sorter |
| scan | [wooden_bucket_01](https://polyhaven.com/a/wooden_bucket_01) | James Ray Cock | sorter |
| scan | [Lantern_01](https://polyhaven.com/a/Lantern_01) | Rajil Jose Macatangay | every body |
| scan | [bolt_cutters_01](https://polyhaven.com/a/bolt_cutters_01) | Yann Kervran, Antanas Kep | twin |
| scan | [spinning_wheel_01](https://polyhaven.com/a/spinning_wheel_01) | Sofia Pahaoja | weaver |
| scan | [old_drill_press](https://polyhaven.com/a/old_drill_press) | Harsh Vardhan Singh | twin |
| scan | [old_military_compressor](https://polyhaven.com/a/old_military_compressor) | Brian Speight | flanker |
| scan | [power_box_01](https://polyhaven.com/a/power_box_01) | Rico Cilliers, Yann Kervran | static |
| tile | [rusty_metal_04](https://polyhaven.com/a/rusty_metal_04) | Amal Kumar | carapace |
| tile | [rusty_metal_05](https://polyhaven.com/a/rusty_metal_05) | Amal Kumar | every body |
| tile | [metal_plate_02](https://polyhaven.com/a/metal_plate_02) | Rob Tuytel | carapace |
| tile | [brown_mud_02](https://polyhaven.com/a/brown_mud_02) | Rob Tuytel | every body |
| tile | [brown_planks_09](https://polyhaven.com/a/brown_planks_09) | Rob Tuytel | every body |
| tile | [bark_willow](https://polyhaven.com/a/bark_willow) | Dario Barresi, Dimitrios Savva | every body |
| scan | [ocean_buoy](https://polyhaven.com/a/ocean_buoy) | Mateusz Sadek | undertow |
| scan | [portable_generator](https://polyhaven.com/a/portable_generator) | James Ray Cock | tipper |
| scan | [namaqualand_boulder_04](https://polyhaven.com/a/namaqualand_boulder_04) | Jenelle van Heerden | warden |
| scan | [namaqualand_boulder_05](https://polyhaven.com/a/namaqualand_boulder_05) | Jenelle van Heerden, Dario Barresi | warden |
| scan | [rock_07](https://polyhaven.com/a/rock_07) | Jenelle van Heerden | warden |
| scan | [rock_09](https://polyhaven.com/a/rock_09) | Jenelle van Heerden | warden |
| scan | [hanging_industrial_lamp](https://polyhaven.com/a/hanging_industrial_lamp) | Kuutti Siitonen | crucible |
| scan | [propane_tank](https://polyhaven.com/a/propane_tank) | Slinc | undertow |
| scan | [utility_box_01](https://polyhaven.com/a/utility_box_01) | James Ray Cock | coil |
| scan | [Barrel_01](https://polyhaven.com/a/Barrel_01) | Jorge Camacho | leach |
| tile | [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02) | Rob Tuytel | the world bosses |
| tile | [rusty_metal_03](https://polyhaven.com/a/rusty_metal_03) | Amal Kumar | the world bosses |
| tile | [metal_plate](https://polyhaven.com/a/metal_plate) | Rob Tuytel | the world bosses |
| tile | [green_metal_rust](https://polyhaven.com/a/green_metal_rust) | Rob Tuytel | eater, leach |
| tile | [blue_metal_plate](https://polyhaven.com/a/blue_metal_plate) | Rob Tuytel | the world bosses |
| tile | [rusty_painted_metal](https://polyhaven.com/a/rusty_painted_metal) | Amal Kumar | the world bosses |
| tile | [rust_coarse_01](https://polyhaven.com/a/rust_coarse_01) | Dimitrios Savva, Rico Cilliers | the world bosses |
| tile | [rock_boulder_cracked](https://polyhaven.com/a/rock_boulder_cracked) | Dario Barresi, Dimitrios Savva | crucible |
| tile | [dark_rock](https://polyhaven.com/a/dark_rock) | Amal Kumar | warden |
| tile | [rock_08](https://polyhaven.com/a/rock_08) | Rob Tuytel | the world bosses |
| tile | [worn_corrugated_iron](https://polyhaven.com/a/worn_corrugated_iron) | Jenelle van Heerden, Dimitrios Savva | the world bosses |
| tile | [rusty_metal_sheet](https://polyhaven.com/a/rusty_metal_sheet) | Amal Kumar | the world bosses |
| sky | [misty_pines](https://polyhaven.com/a/misty_pines) | Greg Zaal | every body |

## What was changed

Scans are cut down, bent, broken and weathered (tar, moss, rust, soot), then joined with modelled hoops, plates, ropes, rivets and chains.
Everything is baked to one atlas a body: `color`, `normal`, `mask` (red: light from the body's own lamps, green: roughness, blue: metal) and
`light` (the path-traced light of the forge's lamps and sky). `.s.webp` is the half-size picture for phones. `still-0` to `still-4` are
pictures of the finished body for 3D Off. `sky.webp` and `bog.webp` are drawn from the sky above.

The thirteen world bosses and the player's `orb` are lit by the world they stand in, so theirs are `color`, `normal`, `orm` (red: occlusion,
green: roughness, blue: metal) and `lamp` (what their own fire and lamps throw on them). `sprite.png` is a body drawn small, part by part, for
the fights at 3D Off (`tools/foe-forge/sprites.mjs`).

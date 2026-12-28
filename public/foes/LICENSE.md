# Thornmere bosses: sources and licence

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
| sky | [misty_pines](https://polyhaven.com/a/misty_pines) | Greg Zaal | every body |

## What was changed

Scans are cut down, bent, broken and weathered (tar, moss, rust, soot), then joined with modelled hoops, plates, ropes, rivets and chains.
Everything is baked to one atlas a body: `color`, `normal`, `mask` (red: light from the body's own lamps, green: roughness, blue: metal) and
`light` (the path-traced light of the forge's lamps and sky). `.s.webp` is the half-size picture for phones. `still-0` to `still-4` are
pictures of the finished body for 3D Off. `sky.webp` and `bog.webp` are drawn from the sky above.

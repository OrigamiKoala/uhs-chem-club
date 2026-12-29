# Lodestone pictures for the briefing films: sources and licence

`face_`, `floor_` and `rust_` dressed the world until 2026-12-26. The briefing films (`films/unit12.py`, `erebus.py`) still read `face_` and `rust_`.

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
  (`rock.js`, now in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/lodestone-procedural/`); this map gives only grain, joints and relief. Mean linear luminance 0.24.
- `floor_diff.jpg`: saturation × 0.85, contrast × 1.1, a touch cooler. Mean linear luminance 0.076.
- `rust_diff.jpg`: saturation × 0.55, warmed toward brown. Mean linear luminance 0.099.
- Every albedo clamped to 0.04–0.88, so nothing is pure black or white.
- `*_nor.jpg`: the OpenGL-convention (`nor_gl`) normal map, unchanged apart from re-encoding.
- `*_arm.jpg`: Poly Haven's packed map, R = ambient occlusion, G = roughness, B = metalness. `face` and `floor` have
  metalness zeroed and roughness remapped (face 0.62–0.95, floor 0.78–1.0); `rust` keeps its own.

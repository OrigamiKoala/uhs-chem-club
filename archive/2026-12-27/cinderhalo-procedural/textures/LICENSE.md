# Cinder Halo textures: sources and licence

Every file here is derived from a Poly Haven texture. Poly Haven publishes all of its assets under
**CC0 1.0 Universal** (public domain dedication; https://polyhaven.com/license, checked 2026-11-28). No attribution
is required; the authors are listed anyway.

| File prefix | Poly Haven asset | Author(s) | Real size of one tile | Maps taken (1K JPG) |
|---|---|---|---|---|
| `cinder_` | [rock_ground](https://polyhaven.com/a/rock_ground) | Rob Tuytel | 1.5 m | diff, nor_gl, arm |
| `rock_` | [dark_rock_02](https://polyhaven.com/a/dark_rock_02) | Amal Kumar | 2.0 m | diff, nor_gl, arm |
| `concrete_` | [concrete_wall_006](https://polyhaven.com/a/concrete_wall_006) | Charlotte Baglioni (photography), Dario Barresi (processing) | 2.0 m | diff, nor_gl, arm |

## What was changed

Downloaded 2026-11-28 at 1K and re-encoded as JPEG (quality 70–78) by `tools/textures/prep_cinderhalo.py`.

- `*_diff.jpg`: graded for Cinder Halo. Saturation × 0.25 (cinder), × 0.3 (rock), × 0.35 (concrete); mean value set per
  pack (0.45, 0.32, 0.46); value clamped to 0.03–0.88 (rock 0.66) so no albedo is pure black or white. The cinder and
  rock albedos are multiplied by the terrain's own vertex paint in the ground shader.
- `*_nor.jpg`: the OpenGL-convention (`nor_gl`) normal map, unchanged apart from re-encoding.
- `*_arm.jpg`: Poly Haven's packed map, R = ambient occlusion, G = roughness, B = metalness (three.js reads `aoMap`
  from R, `roughnessMap` from G, `metalnessMap` from B). Metalness zeroed in every pack.

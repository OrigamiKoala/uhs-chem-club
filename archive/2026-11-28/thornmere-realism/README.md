# Thornmere before the realism pass (2026-11-28)

The source files the realism pass changed, as they stood before it, kept for reference. Nothing imports them; the
live code is in `src/three/thornmere.js` and `src/three/thornmere/`. See `docs/plans/realism-thornmere.md`.

| File here | Live file | What the pass replaced |
|---|---|---|
| `src/three/thornmere.js` | `src/three/thornmere.js` | Materials tiled per uv unit (repeat 2–3), no photo packs, no world variation, no tar line, square cover masks, merges that dropped vertex colour, flatter light |
| `src/three/thornmere/stations.js` | same | Stock boxes and cylinders; the tapped stump as 28 box ribs; roots as 9-sided leaning cones; the vault's roof a squashed sphere; plain shells on the fallen trunk |
| `src/three/thornmere/plant.js` | same | Snags as 7-sided cones; stock gate towers, plates and limbs; a 14-sided pitch cone; no pools |
| `src/three/thornmere/terrain.js` | same | No contact shade at the rooms' walls |
| `src/three/thornmere/atmosphere.js` | same | Sun 1.25, hemisphere 1.35 with a bounce nearly as bright as the sky |
| `src/three/materials/thornmere-textures.js` | same | (No `tarSkin`; the tar was a plain glossy colour.) |

The procedural generators (`crackedPitch`, `ribbedBark`) were not retired: they are still the lower-tier surfaces and
the fallback until the photographs land. `thornmere/cover.js` gained an opt-in `round` radius per box; its box
behaviour is unchanged, so its old copy is not kept here.

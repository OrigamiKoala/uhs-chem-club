# Lodestone before the realism pass (2026-11-28)

The source files the realism pass changed, as they stood before it, kept for reference. Nothing imports them; the
live code is in `src/three/lodestone.js` and `src/three/lodestone/`. See `docs/plans/realism-lodestone.md`.

| File here | Live file | What the pass replaced |
|---|---|---|
| `lodestone.js` | `src/three/lodestone.js` | One rock material for ground and faces, stock kit shapes, no photo packs, environment 0.75 |
| `terrain.js` | `src/three/lodestone/terrain.js` | Faces at 1.0 × 1.15 m with a smooth, bulging setback; wavy roof undersides with uvs smeared across them; roof tops a metre over the tableland; dune-smooth far ground; no talus |
| `rock.js` | `src/three/lodestone/rock.js` | Beds hashed with sin() and drawn with a hard `step` (aliasing into hairlines); grain at a fixed scale; no flood line or crease |
| `plant.js` | `src/three/lodestone/plant.js` | Dodecahedron rockfall; an 11-sided smooth butte |
| `atmosphere.js` | `src/three/lodestone/atmosphere.js` | Sun 1.85, hemisphere 1.25 with a dark brown bounce, environment floor `#4e3a30` |
| `lodestone-textures.js` | `src/three/materials/lodestone-textures.js` | (Unchanged by the pass; kept for reference with the rest.) |

The procedural texture generators (`canyonGravel`, `depotConcrete`) were not retired: they are still the lower-tier
surfaces and the fallback until the photographs land. Exposure was 1.1 (`LODESTONE_EXPOSURE` in `src/three/stage.js`).

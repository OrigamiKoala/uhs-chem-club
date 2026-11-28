# Cinder Halo before the realism pass (2026-11-28)

The source files the realism pass changed, as they stood before it, kept for reference. Nothing imports them; the
live code is in `src/three/cinderhalo.js` and `src/three/cinderhalo/`. See `docs/plans/realism-cinderhalo.md`.

| File here | Live file | What the pass replaced |
|---|---|---|
| `cinderhalo.js` | `src/three/cinderhalo.js` | Concrete maps stretched once over each box face (panels a different size on every box); steel at per-face uvs; no photo packs, no ground shader, no contact darkening; environment 0.85 |
| `cinderhalo/stations.js` | `src/three/cinderhalo/stations.js` | Stock knife-edged boxes and plain cylinders; drums without hoops or chimes; casks without lid bolts; bare doorways; no copings; lamps without conduit |
| `cinderhalo/plant.js` | `src/three/cinderhalo/plant.js` | The Core's staves as clean boxes, a whole hemisphere for the dome, a closed plain-cylinder vessel, flat-slab plates, no rubble or bars; the cooling tower as three rings of boxes; tori for the west craters' rims |
| `cinderhalo/terrain.js` | `src/three/cinderhalo/terrain.js` | Warmer, browner wall bands and a slightly paler cinder in the vertex paint |
| `cinderhalo/atmosphere.js` | `src/three/cinderhalo/atmosphere.js` | Sun 1.85, hemisphere 1.45 with a bounce (#6a6056) nearly as bright as the sky, environment floor #5a524a |
| `cinderhalo/site-plan.js` | `src/three/cinderhalo/site-plan.js` | Crater walls without gullies (the walk's heights are unchanged by the pass) |

The procedural texture generators (`cinderRoad`, `depotConcrete`, `platedMetal`) were not retired: they are still the
lower-tier surfaces and the fallback until the photographs land.

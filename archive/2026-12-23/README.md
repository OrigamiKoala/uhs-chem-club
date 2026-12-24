# Archived 2026-12-23

- `energy-panel.js`: site 5's own energy graph. Site 4's `src/learn/chamber/energy.js` is the one in use.
- `chamber-studio/`: the chamber's molecules lit like a studio photograph (`view3d.js`, `view2d.js`, `gloss.js`). The owner asked for the plain
  look back the same day. The part of `gloss.js` that draws a steel bar stays in use, for the chart paper of site 6.
- `thornmere-rings-outline/`: the far shape that stood for site 5's region before it was built. `outlines.js` now draws it from the region's own plan.
- `thornmere-mire-outline/`: the far shape that stood for site 7's region before it was built. `outlines.js` now draws it from the region's own plan.
- `tallow-procedural/`: Tallow as it was before its scanned surfaces (`docs/plans/tallow-photoreal.md`). `surfaces.js`, `terrain.js`, `atmosphere.js`,
  `plant.js` and `tallow.js` hold the retired parts: `saltCrust`, `saltGrain`, the painted sky and its gradient, `castConcrete`, `plantKitMaterials`,
  `platedMetal` and the 1K packs in `textures/`. They are kept to read; their imports are not kept working.
- `lanternfall-procedural/`: Lanternfall as it was before its scanned surfaces (`docs/plans/lanternfall-photoreal.md`): `atmosphere.js`, `effects.js`, `ground.js`,
  `props.js`, `stations.js`, `lanternfall.js`, and the five 1K packs it no longer reads in `textures/` (`snow`, `rock`, `till`, `timber`, `sheet`; `plate` stays, Thornmere
  uses it). They are kept to read; their imports are not kept working.
- `ember-procedural/`: Ember Reach as it was before its scanned surfaces (`docs/plans/ember-photoreal.md`): its painted ground, sky, materials and
  the five 1K packs in `textures/`. See its own README.
- `bellows-procedural/`: Bellows as it was before its scanned surfaces and rendered cloud (`docs/plans/bellows-photoreal.md`): `bellows.js` and its
  `atmosphere.js` (the painted sky, the shader cloud sea), `decks.js`, `plant.js` (the polygon cloud heads, the painted landing pad), `vista.js`,
  `stations.js`, `effects.js` (spindrift) and the six 1K packs with their script in `textures/`. Kept to read; their imports are not kept working.
- `kettle-procedural/`: Kettle as it was before its scanned surfaces (`docs/plans/kettle-photoreal.md`). The seven files hold the retired parts: the painted
  sky, `patchKettleGround` and its `kheap` attribute, the road ribbons, the boxed furnace, runner, crane and smoke, the material dictionary built from
  `kettle-textures.js`, and five of the 1K packs in `textures/`. They are kept to read; their imports are not kept working.
- `verdigris-procedural/`: Verdigris as it was before its photographed surfaces (`docs/plans/verdigris-photoreal.md`): the world, its terrain, plant,
  stations and painted sky under `src/`, with `grime.js` and `verdigris-textures.js`, and the 1K wall, dressed and planks packs in `textures/` (the brick
  pack stays live, for Thornmere). They are kept to read; their imports are not kept working.

# Archived 2026-12-23

- `energy-panel.js`: site 5's own energy graph. Site 4's `src/learn/chamber/energy.js` is the one in use.
- `chamber-studio/`: the chamber's molecules lit like a studio photograph (`view3d.js`, `view2d.js`, `gloss.js`). The owner asked for the plain
  look back the same day. The part of `gloss.js` that draws a steel bar stays in use, for the chart paper of site 6.
- `thornmere-rings-outline/`: the far shape that stood for site 5's region before it was built. `outlines.js` now draws it from the region's own plan.
- `thornmere-mire-outline/`: the far shape that stood for site 7's region before it was built. `outlines.js` now draws it from the region's own plan.
- `tallow-procedural/`: Tallow as it was before its scanned surfaces (`docs/plans/tallow-photoreal.md`). `surfaces.js`, `terrain.js`, `atmosphere.js`,
  `plant.js` and `tallow.js` hold the retired parts: `saltCrust`, `saltGrain`, the painted sky and its gradient, `castConcrete`, `plantKitMaterials`,
  `platedMetal` and the 1K packs in `textures/`. They are kept to read; their imports are not kept working.
- `kettle-procedural/`: Kettle as it was before its scanned surfaces (`docs/plans/kettle-photoreal.md`). The seven files hold the retired parts: the painted
  sky, `patchKettleGround` and its `kheap` attribute, the road ribbons, the boxed furnace, runner, crane and smoke, the material dictionary built from
  `kettle-textures.js`, and five of the 1K packs in `textures/`. They are kept to read; their imports are not kept working.

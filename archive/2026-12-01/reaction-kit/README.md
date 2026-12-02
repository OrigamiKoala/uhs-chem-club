# Dresses replaced by the 3D reaction kit (2026-12-01)

These files are the live files as they stood at the commit before the 3D reaction kit landed, kept for reference. Nothing imports
them. The kit is `src/learn/engine/vessel3d.js`, `src/learn/engine/molecules3d.js` and `src/learn/table/kits/vessel-dress.js`;
see `docs/plans/reaction-kit-3d.md`.

| File here | What was replaced |
|---|---|
| `pot-change.js` | `dressChangePot`: the change pot's chamber with spheres only (no bonds), flame and bubble effects, fixed paths per phase. Now a glass tank from the kit (`changeVessels`). |
| `pot-balance.js` | `dressWindow`: the equation window's state cells as loose spheres and a blue box. Now a glass tank per substance (`windowVessels`). |
| `matter-vapour.js` | `dressFlask`: an empty glass dome over the vapour flask. Now a round flask with the liquid and its vapour inside (`matter-vessels.js`). |

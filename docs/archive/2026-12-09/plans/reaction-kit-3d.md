# 3D reaction kit (glassware + ball-and-stick molecules)

Goal: one shared kit that stands real glassware on the bench at 3D On, with ball-and-stick molecules inside that move by phase,
and plays a reaction (reactants meet, products form). Wired into Kettle and into other worlds' container pictures where it fits.
3D Off keeps every flat picture (the painters are untouched); the vessel replaces only the flat crowd at 3D On (`solid-claims.js` `build: false`).

## Parts

- `src/learn/engine/molecules3d.js` — pure, node-importable. Element colours/radii, curated 3D geometries, VSEPR and chain
  fallbacks, `ionsOf` (an ionic formula split into its ions), `phaseLook`.
- `src/learn/engine/vessel3d.js` — THREE. Glassware (`beaker`, `flask`, `round`, `tank`, `tube`, `jar`), liquid, lid,
  instanced balls and sticks, phase motion (solid lattice that shakes, liquid that drifts slowly under its surface, gas that
  flies and bounces, aq dispersed in water with water molecules among them), reaction playback.
- `src/learn/table/kits/vessel-dress.js` — `vesselDress(specFn)`: turns a kit's `vessels(f, state)` list into a fixture dress with
  `sync`/`tick`.

## Status

- [x] core files (`molecules3d.js`, `vessel3d.js`, `vessel-dress.js`)
- [x] Kettle: changepot (tank), eqwindow with `phases` (a tank per substance), reactor with no window and no syringe (tank),
      ionpot with no window (beaker), titrator (Erlenmeyer flask; ions only where the stage has the particle window), hsabwells
      (a beaker per well). Left flat on purpose: gas jars (a 3D jar would show which gas is inside, the thing the bench asks you to
      test for), the reactor's and ion pot's counting windows (one disc per unit, labelled; graded by count), kwindow (notation).
- [x] Mirrowen (`matter-vessels.js`): q1 window (tank), q3 vapour flask (round flask; vapour at half the planner's count, liquid 4
      molecules, to stay under the 220-ball budget), q5 heating cup with `window` (tank), q5 cooler (tank).
- [x] Driven mode (`vessel-drive.js`) for benches whose painter moves the particles: Teeter (pan, vessel, beaker), Verdigris (flask, mix,
      neut, race, scale, solid), Ember Reach (cup, lattice), Brinewire (dip, galvanic, redox, load run), Quicklight (vessel, lead clip).
- [x] Bellows: the particle field draws each gas as its molecule; the mixture legend shows the molecule at 3D On.
- [x] Lodestone flask of copper complexes; Thornmere bromine tube; Lanternfall cuvette solute.
- [x] Not wired, with reasons in `engine-and-worlds.md`: Tallow, Ligar, Cinder Halo, Brinewire's cellscene, Quicklight's collview, Teeter's
      clips and bars, Verdigris's pour/transfer/strip/burette/rig, Mirrowen's press/drop/tester, Kettle's gas jars and counting windows.
- [x] verify check (`tools/verify-vessels.mjs`, `npm run verify:vessels`)
- [x] docs (engine-and-worlds.md), archive of the replaced dresses (`archive/2026-12-01/reaction-kit/`)
- [ ] browser playtest by the owner

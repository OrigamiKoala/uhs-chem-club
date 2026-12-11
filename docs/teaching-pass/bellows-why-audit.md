# Bellows: why-audit (2026-12-10)

Owner's complaint: the benches show *that* something happens (a gauge moves, a piston slides, a chamber empties, a ring forms) but not *why*, at the particle scale. A student sees the effect and reads the cause in a hint or a reward card, which is how a textbook does it. This audit asks, for every stage, what microscopic cause the question rests on, and whether the bench lets the student see that cause happening.

The first pass (`docs/visual-audit.md`) called Bellows "almost all covered" because its glass holds moving particles at `3D On`. Reading what each painter does showed that the cause is still mostly words:

- **At `3D Off` the gas does not move.** Every vessel (`rig`, `box`, `pinhole`, `common`) draws a fixed scatter of dots from a seed; the cylinder adds one streak whose length is the *mean* speed, the same for every dot. Only the `hits` chambers of q4 5 move. So at `3D Off` no particle ever strikes a wall, a hotter gas is a longer streak, and a speed spread (q1 6, q5 8) is a histogram with nothing behind it.
- **At either setting, no hit is ever drawn.** Pressure is the push of particles striking a wall, and every Bellows question rests on that. At `3D On` the particles bounce, but nothing marks the strike, its size or how often it happens. The COLLISIONS counter (q1 4) is a number.
- **Why heat pushes a piston out is not shown** (q2 2, 3). A free piston jumps to its new place as the heater dial turns. Nothing shows the faster particles striking it harder and more often, the pressure rising above the weight, and the piston being driven out until the pressure falls back.
- **Why mass does not matter** (q2 5 "a sixth", q3 2 equal volumes): a heavy particle strikes less often but harder. Only q4 5's `hits` chambers show this, and q3 2 comes first.
- **Mixtures** (q4 2, 3): each gas's own crowd and its own strikes are not marked, so "neon keeps its pressure" is a reading. q4 3's reward is also wrong: it says nitrogen makes "75% of the wall collisions". It does not. Helium's particles move 2.6 times faster, so nitrogen makes about 53% of the strikes; it is 75% of the *push* because each nitrogen strike is harder.
- **Over water** (q4 6): the vapour is drawn mixed in the gas, but no molecule ever leaves or returns to the water.
- **Effusion** (q5 2, 3, 6): particles do not leave through a hole. At `3D Off` the dot count drops; at `3D On` the crowd shrinks (and the chamber has no hole at all).
- **Diffusion** (q5 5): the tube is two coloured bars creeping in. No molecule, no air to bump into, and the white ring is a line: the NH₃ and HCl molecules that meet and join into solid NH₄Cl are never seen.
- **Real gases** (q6 2–4): at `3D Off` the particles are not drawn to size, so "particles take up room" cannot be seen. The attraction lines join random pairs anywhere in the cylinder, with a strength set by temperature alone (the same for helium as for ammonia), and no hit is made softer by them, so "attractions lower the pressure" is the briefing's sentence. q6 4's cylinders draw no attractions at all.

Out of scope, as in every why-audit: the boss (`boss-compressor`) and the practice bank. Improvements to a shared instrument still reach the boss's stages.

Verdicts: **gap** (the cause is only in words, or not at all), **ok** (the cause is visible), **n/a** (no microscopic cause: a definition, notation, arithmetic, or a predict stage that must not show the result).

## Stage by stage

| Stage | Question rests on | Shown before | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 predict | (must not show the result) | cards | n/a | – |
| q1 2 Pressure on Every Wall | Particles fly every way and strike every wall alike | 3D On: bouncing particles, no strike marked. 3D Off: still dots | gap | W |
| q1 3 Where Pressure Runs Out | Cooling slows the particles: fewer and softer strikes, none at rest | Same | gap | W |
| q1 4 Volume and Pressure | The same particles cross half the room, so strike twice as often | COLLISIONS number; still dots at 3D Off | gap | W |
| q1 5 Using Boyle's Law | arithmetic | rig | n/a | – (W plays on the same cylinder) |
| q1 6 Speeds in a Gas | Particles move at many speeds; heating speeds every one up | Histogram; every 3D Off dot the same streak | gap | S |
| q1 7 Mass and Kinetic Energy | Heavy particles go slower at one temperature | Readings; still dots at 3D Off | gap | S |
| q2 1 predict | – | cards | n/a | – |
| q2 2 Doubling the Volume | Faster particles strike the piston harder and more often and drive it out until the push matches the weight | The piston jumps to its new place | gap | P |
| q2 3 Using Charles's Law | arithmetic on stage 2's picture | rig | n/a | – (P plays on the same cylinder) |
| q2 4 predict | – | cards | n/a | – |
| q2 5 Pressure in the Cold | Cooling makes strikes both fewer and softer, so pressure follows the kelvin temperature | Gauge only | gap | H, W |
| q2 6 Two Changes at Once | arithmetic | rig | n/a | – |
| q3 1 predict | – | cards | n/a | – |
| q3 2 Equal Moles, Equal Volumes | A heavy particle strikes less often but harder; per particle the push is the same | Two cylinders, readings | gap | H |
| q3 3–6 | arithmetic with readings (PV/nT, n = PV/RT, molar mass) | rig, scale | n/a | – |
| q4 1 predict | – | cards | n/a | – |
| q4 2 Each Gas Alone | Neon's particles cross mostly empty space: helium joining does not change their strikes | Shapes, partial pressures; still at 3D Off | gap | D |
| q4 3 Sharing the Pressure | At one temperature each particle gives the same push on average; nitrogen is 3 of every 4 | Same; reward wrong (says 75% of the collisions) | gap | D, reward corrected |
| q4 4 A Gas's Share | arithmetic (mole fraction) | common tank | n/a | – |
| q4 5 Moles, Not Mass | light particles strike more often, heavy ones harder | `hits` chambers (12-08) | ok | – |
| q4 6 Gas Over Water | Water molecules leave the surface and return; those in the air strike the walls too | Blue band; vapour mixed in, never leaving | gap | V |
| q5 1 predict | – | cards | n/a | – |
| q5 2 Pinholes and Escape Speed | Faster particles reach the hole more often and leave | Dot count drops; no hole at 3D On | gap | E |
| q5 3 Identifying an Unknown Gas | Same | Same | gap | E |
| q5 4 predict | – | cards | n/a | – |
| q5 5 Racing Down a Tube | Each gas creeps through the air, bumping air molecules; the faster one gets further; where they meet, NH₃ and HCl join into solid NH₄Cl | Two coloured bars and a white line | gap | T |
| q5 6 Mass and Escape Time | Same as 2, over a range of masses | Same | gap | E |
| q5 7 Using Graham's Law | arithmetic | pinhole | n/a | – (E plays on the same chambers) |
| q5 8 Speed Distribution and Mass | Light particles move faster and more spread out | Histogram; same streak per dot at 3D Off | gap | S |
| q6 1 predict | – | cards | n/a | – |
| q6 2 High-Pressure Compression | Particles take up room, so less space is left to cross | Particles to scale at 3D On only | gap | R |
| q6 3 Deviations from Ideal Behavior | A particle about to strike is pulled back by its neighbours and strikes softer | Dashed lines between random pairs, strength by temperature only | gap | R |
| q6 4 Deviation Comparison | Ammonia's molecules pull on each other far more than helium's | No attractions drawn | gap | R |

19 gap stages. Fixes:

- **W — strikes on the walls, both settings.** At `3D Off` every vessel's crowd moves: the same count, the same speeds (each particle its own speed from the gas's distribution, `speedQuantiles`, the 3D field's), bouncing off the walls and the piston of the room the planner gives. At both settings every strike leaves a short amber mark on the wall where it landed, its length set by that strike's push (mass × speed). So a squeezed gas is seen striking more often, a cooled gas fewer and softer, a box striking every wall alike.
- **S — each particle at its own speed.** Part of W at `3D Off`: a particle's streak is its own speed, so the spread behind the histogram is on the glass.
- **H — strikes and push per strike.** Under a cylinder (`show.hits`, `show.push`): two bars, how often the gas strikes the walls each second and how hard one strike pushes on average, from the planner (`knocks`; mass × mean speed). Cooling shrinks both (q2 5); helium strikes far more often but far softer than carbon dioxide, and the pressures match (q3 2). The bars share one scale across the stage's settings.
- **P — the piston is driven out.** A free piston (`hold: 'P'`) does not jump: after a heater change it slides to its new place over about a second and a half, and while it lags the gauge needle reads the pressure the gas has in the room it still has. The faster crowd strikes it harder (W), the needle climbs above the weight's pressure, and falls back as the piston moves out.
- **D — each gas its own crowd.** Part of W in the common tank: each gas flies in its own shape, its crowd and its strikes untouched when another gas joins (no particle in the picture strikes another, and a joining gas does not reset the others). q4 3's reward now says what is true: each particle gives the same push on average, so 3 of 4 particles give 75% of the pressure.
- **V — vapour leaves and returns.** Over water, a water molecule that strikes the surface goes back into the water, and another leaves it at another spot, so the vapour's count holds at its share (24 of 752) while molecules keep changing places. Its strikes on the walls are marked like the gas's.
- **E — out through the hole.** The chamber has a hole in its right wall at both settings. When the stopwatch is turned on, the particles that have gone in that time fly out through the hole; turning it back brings them back. The lighter gas's crowd is visibly faster.
- **T — inside the tube.** Under the tube: its contents as molecules. Air molecules jostle everywhere; NH₃ molecules come in from the left and HCl from the right, each jostled by the air on a zig-zag path, the lighter NH₃ jostling faster and reaching further, no molecule past its gas's front (the planner's `front`). Where the two meet, pairs join into specks of solid NH₄Cl, which is the white ring. Before the prediction is placed no speck is drawn. At `3D On` the molecules stand up as balls and sticks over the plate.
- **R — real particles.** At `3D Off` particles are drawn at their true size when the stage says so (`trueSize`). With `attractions`, a particle about to strike a wall is joined by dashed lines to its nearest neighbours behind it, its speed toward the wall is cut by the planner's share of the push the pull takes off (`pullShare`, so cold ammonia is pulled hard and helium hardly at all), and its strike mark is shorter. q6 4's cylinders now draw attractions.

Found on the way: `gas-3d.js` `dressPinhole` read three undefined names on its `overWater` branch (no stage uses it, so it never ran); the branch is gone.

## Progress

All 19 gap stages are built (2026-12-10).

| Fix | Stages | Where |
| --- | --- | --- |
| W, S, D, V, E, R (flat) | q1 2–4, 6, 7; q2 5; q4 2, 3, 6; q5 2, 3, 6, 8; q6 2–4 | `engine/gas-flat.js` (the moving crowd), `kits/gas-crowd.js` (painting it), used by every vessel in `gas-draw.js` |
| W, V, E, R (3D) | same | `engine/gas-particles.js` (strike marks, pull lines, leaving and re-entering particles), `kits/gas-3d.js` (hole in the chamber wall, vapour at the water) |
| H | q2 5, q3 2 | `gas-read.js` `pushPerHit`, `strikeScale`; bars in `gas-draw.js` `rigLines` |
| P | q2 2, 3 | free piston eased in `gas-draw.js` `paintBarrel` and `gas-3d.js` tick; needle reads the pressure in the room the gas still has |
| T | q5 5 | `kits/gas-tube-lens.js` (flat and 3D), `tube({ lens: true })` |
| R close-up | q6 2 | `rig({ closeUp })`: a fixed 0.06 L of the gas beside the barrel, enlarged, particles to size, so squeezing fills it (flat and a glass box in 3D) |
| q4 3 reward | q4 3 | says pressure share, not collision share |

Other defects found and fixed on the way:

- **Gauge needle pinned.** The gauge face stopped at 1000 kPa, so q6 2, 3 and 4 (up to 68 000 kPa) sat at the stop. `gaugeMax` now picks the face's top from the stage's highest pressure; 3 stages fixed.
- **Gauge face over the title.** A lone cylinder's gauge face stood over the panel title the table prints. The name is now printed beside the face (`hideLabel`), on every titled rig.
- **Stacked gauges over the readings above** (q6 4): cylinders stacked in one rig get a smaller face.
- **Dial labels colliding.** Tick labels on dense dials overprinted each other. `table2d.js` now skips labels by a stride when they would clash; this is shared, so it reaches every world's dials.
- **q6 3's tank was 2% of its barrel.** `vmax` 24.6 → 0.55.
- **Sealed tanks half full.** A sealed tank (`hold: 'V'`) drew its gas in `V / vmax` of the barrel with its end cap at the far end (q4 6's jar showed half its barrel empty). Its gas now reaches the end cap in both views (`barrelFill`); 12 sealed cylinders across the world.
- **Common tank over its readings** (q4 2–4): the readings ended exactly at the tank's edge; they now end short of it.
- `gas-3d.js` `dressPinhole`'s dead `overWater` branch (above).

Checks: `tools/verify-bellows-why.mjs` (run by `verify:bellows`) holds every stage's picture, the physics of each fix (hits ∝ n·v̄/V, push ∝ M·v̄, each gas's crowd untouched by another, the pull's share, departures through the hole, molecules behind their fronts, the close-up's count ∝ 1/V), that no gauge is pinned and that sealed tanks fill their barrels. `verify:visuals` holds q1 2, q1 4, q2 2, q2 5, q3 2, q4 2, q5 2, q5 5, q6 2 and q6 3 painting and moving at both settings and following a dial change.

Not seen in a browser (owner to look): the 3D On pictures (strike marks, pull lines, the hole, the tube molecules, the close-up's glass box) and phone layout. The flat pictures were rendered to PNG at 3D Off and inspected.

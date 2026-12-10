# Quicklight: why-audit (2026-12-09)

Owner's complaint: the benches show *that* something happens (a curve is steeper, a bar turns amber, a pair "reacts") but not *why*, at the particle scale. A student sees the effect and reads the cause in a reward card, which is how a textbook does it. This audit asks, for every stage, what microscopic cause the question rests on, and whether the bench lets the student see that cause happening.

The earlier `docs/visual-audit.md` pass called Quicklight "almost all covered" because its vessels and collision views draw particles. Reading what the painters actually do showed that the particles were mostly decoration:

- **The vessel window (`kvessel`) showed no reactions at all.** Twenty-two dots drifted in straight lines, passing through each other, and turned from orange to blue in the share the curve gave. Nothing collided. 2 A → B kept the same number of dots (one A became one B). "Larger vessel" looked identical to the baseline. "Powdered solid" added dots that took no part. The catalyst rings drifted on their own and never touched anything. "Hotter" only sped the drift. Every effect in Quicklight's first three benches (more particles, hotter, more surface, bigger room, constant half-life, second-order slowdown, a catalyst that is not used up, a bottleneck step) comes down to particles meeting, and none of that was on screen.
- **The collision view (`collview`) showed no bonds.** Two balls met and either stopped together and turned green, or bounced. Activation energy is the energy needed to stretch and break the old bond; nothing showed a bond. The status line also printed "Below Ea · Bounced apart", which is the stage's answer.
- **The energy-spread box (`mbhist`) gave the same picture at 300 K and 360 K.** The amber "past Ea" count was `round(share × 18)` with a floor of 1, so it was 1 particle at both temperatures, and the particles drifted without bouncing.
- **The energy hill (`kprofile`) was only a curve.** Nothing said what the climb or the peak is (bonds half broken and half made), what the valley of a two-step profile holds, or how a catalyst lowers the peak.

Out of scope, as for every why-audit: boss phases and the practice bank. Improvements to a shared instrument still reach the boss's stages.

Verdicts: **gap** (the cause is only in words, or not at all), **ok** (the cause is visible), **n/a** (no microscopic cause: notation, arithmetic, reading a graph, or a predict stage that must not show the result).

## Stage by stage

| Stage | Question rests on | Shown before | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 predict | (must not show the result) | clip | n/a | – |
| q1 2 Two Vessels | Product appears as particles react | Dots recoloured to the curve | gap | V |
| q1 3 Putting a Number on It | arithmetic on two points | – | n/a | V reaches it |
| q1 4 Slowing Down | Fewer A left, so fewer A are struck each second | Recolouring | gap | V + tally |
| q1 5 Two for One | Two A particles join into one B | One A recoloured into one B | gap | V |
| q1 6 Four Changes | More particles, faster particles and more exposed solid mean more hits each second (and hot hits react more often); a bigger room means fewer | Dots; powder grains that took no part; larger vessel identical | gap | V + tally |
| q1 7 Rate of Each Substance | Each event uses 3 H₂ and makes 2 NH₃ | Counts from the curve, dots recoloured one for one | gap | V |
| q2 1 Doubling A | Each A reacts on its own at a fixed chance, so twice the A gives twice the reactions per second | Dots unrelated to the dial | gap | F |
| q2 2 B and C | The slow step needs A·B to meet another B, so twice the B gives four times the meetings; C only waits for what the slow step makes | Dots unrelated to the dials | gap | F |
| q2 3–5 | rate-law notation, arithmetic | log, board | n/a | – |
| q3 1 Half, Then Half Again | Every particle has the same chance per second of breaking down, so the same share goes in each equal time | Recolouring | gap | V (`self`) + tally |
| q3 2 After Three Half-Lives | arithmetic (picture frozen at the end) | – | n/a | V reaches it, no tally (a count of 3 of 24 would print ⅛) |
| q3 3, 4 | which plot is straight | plotter | n/a | – |
| q3 5, 6 | arithmetic | – | n/a | V reaches it |
| q3 7 A Second-Order Reaction | Two NO₂ must meet; at half the count they meet a quarter as often | Recolouring | gap | V (`pair`) + tally |
| q4 1 predict | (must not show the result) | clip | n/a | – |
| q4 2 Energy Threshold | Breaking the old bond takes a minimum energy | Balls stop together and turn green; status printed "Below Ea" | gap | C |
| q4 3 Geometry Matters | The new bond can only form where the reactive ends touch | Balls stop and turn green | gap | C |
| q4 4 Warming the Spread | Warming speeds every particle; more of them reach Ea | Same amber count at both temperatures | gap | M |
| q4 5, 6 Top of the Hill, Climbing Back | The climb is bonds stretching; the top is old and new bonds both half made | Curve only | gap | H |
| q4 7 Fastest Path | Read the two hills | two narrow profiles | n/a | – (no room; the hill picture plays on stages 5, 6 just before) |
| q4 8 How Much Faster | arithmetic on the two shares | – | n/a | M reaches it |
| q4 9 Two Temperatures | arithmetic on a straight line | – | n/a | – |
| q5 1 Adding Steps | notation | – | n/a | – |
| q5 2 Spotting the Intermediate | NO₃ formed, then used | step viewer (12-08) | ok | – |
| q5 3 The Bottleneck | I is used as fast as it forms, so the slow step sets the pace | Recolouring | gap | V (`seq`) |
| q5 4 One-Step Collision Law | Two A must collide and join | Balls stop and turn green | gap | C |
| q5 5 Testing a Mechanism | matching rate laws to slow steps | plaque | n/a | – |
| q5 6 Fast Pre-Equilibrium | N₂O₂ forms from two NO and falls apart again all the time; only N₂O₂ that meets O₂ goes on | Recolouring | gap | V (`preeq`) |
| q5 7 Two Hills | The valley holds a whole molecule (the intermediate); each hill is one bond change | Curve only | gap | H |
| q6 1 predict | (must not show the result) | clip | n/a | – |
| q6 2 Still There at the End | The catalyst takes a particle in, lets it go as product, and is free again | Rings drifting, never touching anything | gap | V (`cat`) |
| q6 3 What Changes on the Hill | On the catalyst the old bond is already pulled longer, so less stretching is needed at the top | Two curves | gap | H |
| q6 4 Catalyst vs Intermediate | Cl in and out, ClO made and used | step viewer (12-08) | ok | – |
| q6 5 On the Solid Surface | The molecule lands, its bond stretches on the metal, the products leave | collision view `surface` | ok | – |

25 gaps, all built.

## What was built

Every picture is flat at 3D Off and stands up as solids at 3D On, follows the student's dials and Run, holds still under reduced motion, and has an entry in `tools/verify-visuals.mjs`.

- **V — collision simulation in every vessel** (`table/kits/rate-sim.js`). Each particle is a hard disc that bounces off the walls, the other particles and any solid. Reactions happen only at events the student can see: `self` (an A breaks down on its own: every A the same chance each second), `hit` (an A that is struck reacts), `pair` (two A must meet; 2 A → B merges them, 3 H₂ → 2 NH₃ takes the nearest third H₂ and makes two NH₃), `surface` (an A reacts where it strikes the solid), `cat` (an A is held on a catalyst particle for a moment and leaves as B; the catalyst is free again), `seq` and `preeq` for the two-step vessels. When a reaction is due comes from the planner, so the particles follow the drawn curve; where it happens, and how often particles meet, is the simulation's own. The solid is 24 particles either packed in a lump (only its outside reachable) or broken into eight grains of three, so the powder is the same amount of solid with far more of it exposed. The larger vessel holds the same particles in 1.6 times the room, drawn smaller with a dashed outline of the baseline vessel. Hot particles move 1.3 times faster. A run plays over 8 s (10 s on the four-changes bench), with an amber ring flashing round each particle as it forms. Counts under the window (`A used`, `B made`, `Catalyst`) are the window's own. Where a stage turns on how often particles meet, a tally under the window counts hits (or meetings) and reactions over the last 2 s.
  - Headless check (`node` over every Quicklight vessel, one seed): the window stays within one reaction of the curve for the plain, `self`, `pair` and two-step vessels (two for the pre-equilibrium vessel), and up to four behind for a moment on the catalyst vessel. The solid-surface vessel trails by up to five of 35 with "More A" (particles have to reach the solid through the crowd) and finishes the last two just after the curve ends; the other presets finish with it.
  - The "Hotter" preset's rate constant was lowered from 0.22 to 0.16 (still twice the baseline), because the faster particles cannot strike the lump often enough for 0.22.
- **F — feed close-up** (the vessel in `concDials` mode, `q2-law` 1–2). The graph that stood beside this window plotted a fixed curve that ignored the dials, so the window now takes the vessel's whole width. Reactant counts follow the concentration dials (5 per 0.10 mol/L) and are topped up from the left wall as they react, so concentrations stay steady and the tally (reactions in the last 10 s, or "in the first n s" just after a dial change) reads a steady rate. Stage 1: each A reacts on its own at a fixed chance. Stage 2: A and B cling together for a moment on contact and fall apart (fast, both ways); a B that strikes an A·B pair joins it (the slow step); what forms then takes the first C it touches (fast). This is the mechanism the stage's rate law (first order in A, second in B, zero in C) implies. Run headless over 32 seeds, the mean 10 s tally goes 1 : 1.9 : 3.6 as A doubles twice; doubling B gives 4.6 times, doubling C 0.97 times. A single 10 s tally is noisy (7 on average at the start, anywhere from 1 to 15), so the window shows the mechanism and the log gives the exact rates.
- **C — collisions drawn as atoms and bonds** (`rate-collide.js` `collisionScene`). Energy test: A–B meets C. Fast, the A–B bond stretches and breaks while B–C forms (both dashed amber while they change); slow, A–B is squeezed, springs back, and both bounce away. Angle test: two molecules with ringed reactive ends; lined up, the rings join and the old bond on the left breaks; turned away, nothing changes. Elementary step: two A touch and a bond forms. The status line now says only what happened ("Old bond breaking", "Reacted", "Bounced apart"); "Below Ea" is gone, and a "Collision energy" label names the bar.
- **M — energy-spread particles** (`rate-mb.js`, `ratedata.js` `mbQuantiles`). Sixty particles, each at its own fixed place in the energy spread, so warming gives every one of them more energy and speed (speed ∝ √E) and they bounce off the walls. Amber means at or past Ea: 1, 2 and 3 particles at 300, 330 and 360 K. At 3D On the box stands up as glass with the particles in it; the histogram stays flat.
- **H — the molecules at this point on the hill** (`rate-profile.js` `hillScene`). A close-up beside every wide energy profile. One hill: C comes in as A–B stretches; at the top both bonds are half made (dashed); going down B–C becomes a full bond and A leaves. Two hills: C joins first, and A–B–C sits whole in the valley (the intermediate); the second hill is A–B stretching and breaking. With a catalyst (q6 3), a second row shows the same atoms lying on a metal surface that holds each one, with A–B already pulled longer before the climb and stretched less at the top. With a Progress dial (q4 5) the close-up follows the dial; otherwise it rides the hill on a loop, and a ring on the curve marks where it is. No energies are printed in the close-up.

## Rules this pass kept

- Nothing is ringed or labelled as the answer: the collision view no longer prints "Below Ea"; the vessel's tallies count hits and reactions, never "faster" or "slower"; the q3 2 vessel (a typed ⅛) carries no count.
- Captions say how to read a view; the reward cards say what was seen. One reward card changed (q1 6), because the hot vessel now shows a larger share of hits reacting, not just more hits.
- Placeholder formulas (A, B, P, "products") are no longer handed to the 3D molecule builder, which read "B" as boron and "P" as phosphorus; their particles are plain balls.

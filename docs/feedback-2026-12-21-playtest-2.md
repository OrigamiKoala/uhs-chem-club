# Playtest feedback 2026-12-21 (2)

Played: Cinder Halo (unit14), all seven benches (q1-still-warm, q2-what-comes-off, q3-equations, q4-stability, q5-half-gone, q6-shortfall, boss-core), 47 stages in order, each with its tour, a wrong answer, the hints and the solve, plus rewards and Vess debriefs. 3D On, 1440 x 900. A script pressed the real buttons and set the answers, and the pictures were read afterwards, so dragging by hand was not tried.

Status, same day: every note below was fixed in the same run.
Spot-checked only: 3D Off (25 stages, after the fixes) and an 844 x 390 window (q3 s1, q6 s2 and s4). `window.__lqStage` was used to return to stages after a fix.
Not checked: a real phone, the walk between benches, practice cards, frame rate.

## Everywhere

**World lighting, all benches.** The benches were too dark to read. Hang a near-white work lamp over every plate, and brighten the dust and dim text colours.

**Console, 3D On.** The world asked for 17 textures in one shader where the default limit is 16, so some materials failed to draw. Ask the graphics card for the limit it really supports.

**Particles, all benches on the shared scene painter (13 kits).** Balls, rods and rings turned plain white in any window that opened empty (q1 s1, s5, s6; q2 s2, s6; q4 s3; q6 s2, s4, s6; boss s2). Make the colour buffer before the first frame.

**Balls at 3D Off, the same 13 kits.** Touching balls of one colour ran together into a patch. Give each a dark edge so they can be counted.

**Typed stages at 3D Off, all worlds.** Submit was squeezed to the width of its word and the label broke over three lines. Give the number field a line of its own above the keys.

**Stage numbers in a narrow window, all worlds.** "02" split into "0" over "2". Keep each number on one line.

**Rewards, all graded stages.** No reward in Cinder Halo had an animation. Put one under every graded stage, or worked math where a number is found (q1 s6, q3 s1, q3 s7, q4 s7, q5 s5, q5 s6, q6 s3, boss s3, s4, s5).

**Debriefs, all seven.** The slides were still drawings with labels. Replay the quest's own animations, one a slide with no words in the picture, each from its start.

**Predict clips, all six predict stages.** The clips were small and headed "Watch first". Fill the plate with the clip and drop the heading.

**Rings round particles, q3 and boss s3.** Remove the rings, make the changing particle bright and dim the rest. Hints now say "bright particle", not "ringed particle".

## Still Warm (q1)

**q1, stage 3, bench.** The nucleus rode over its title. Fit it under the title.

**q1, sample cards.** Readings wrapped over several lines. Put each reading on one line.

## What Comes Off (q2)

**q2, stages 1 and 2, hints 1 and 2.** Both hints said the same thing. Have hint 1 say where to look ("Look at each source's tracks as they cross between the two plates.") and hint 2 what to compare ("Compare which tracks go straight, which bend up and which bend down.").

**q2, stage 1, reward.** "Electrons ejected when a neutron changes" came before the stage that shows it. Say "fast electrons with a negative charge, thrown out of the nucleus".

## Nuclear Equations (q3)

**q3, stage 2, bench.** The nucleus was a small picture in a corner. Fill the plate with it.

**q3, stage 7, chart.** "Lead-206" sat on the path and "Uranium-238" on the grid. Put the names beside and above their squares.

## Nuclear Stability (q4)

**q4, stage 3, bars.** "Repulsion" and "Hold" did not name the force the stage teaches. Name the bars "Repulsion" and "Strong force", in the hint too.

**q4, stages 4 to 6, chart.** The squares were too small to read, and the "Oxygen-15" tab covered the square it lands on. Show fewer squares, and drop the tab where a square already has its symbol.

**q4, stages 4 and 5, chart.** "protons = neutrons" ran into the first key. Put it above the grid.

**q4, stage 6, chart.** "No stable nuclei beyond 83" was printed over the squares. Put it above the grid.

## Half-Life (q5)

**q5, all graphs.** The points floated with no line and no grid to read them by. Join them and draw gridlines.

**q5, stage 6, clock.** Reaching the answer took 17 presses of 1,000 years, and none landed on a half-life. Step by one half-life, 5,730 years.

**q5, stage 7, graph.** The hours read 5, 9, 14, 18, which are rounded. Mark 0, 6, 12, 18.

**q5, stage 3, reward.** "Without reaching zero in any whole number of half-lives" is hard to follow. Say "Each half-life halves whatever is left, not the starting amount: 256 becomes 128, then 64."

## Binding Energy (q6)

**q6, stage 1, bench.** The balance was empty, so there was nothing to predict from. Load both pans and hide the masses.

**q6, stage 2, check.** The stage passed with one proton on the pan. Require helium-4's own 2 protons and 2 neutrons, and say in the prompt card what helium-4 is made of.

**q6, stage 6, check.** The stage passed without trying the answer in the chamber. Require a run with the rods at the chosen setting.

**q6, stage 2 and boss, stage 5, balance.** Pan names were cut off at the plate's edge. Keep them inside.

**q6, stage 4, nucleus window.** Iron-56 overflowed the window. Shrink it to fit.

**q6, stage 7, curve.** "Helium-4" was printed on the curve. Put it under the point.

## Still open, not Cinder Halo

**Kettle (unit08), q2-k s5, q5-ice s5, q7-dissolve s1 and s2, boss-tipper s1.** `verify:table` reports recorder strips overlapping. It failed before this run too.

**Brinewire (unit10), tours.** `verify:teaching#1` reports "Close-up" and "Electron ladder" tour steps of 17 to 33 words, over its limit of 12.

**Boss foes (boss-golem and boss-flare).** `verify:bench` reports foe models leaving their corner.

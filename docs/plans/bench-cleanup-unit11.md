# Bench Cleanup Plan — `unit11` (Quicklight)

Baseline audit from `node tools/bench-layout-report.mjs unit11 --text` and headless 3D On screenshots (`before-sheet.png`).

## Stage-by-stage audit (43 stages)

### `q1-watch` (7 stages)
- **s1** (score 28%, fill 42%, screen 68%, too wide, 17 words): Filler title `"Product over time"` (axes already say Product/Time); `choice` cards sit off to the right in `150x64` leaving huge empty mat; enlarge lead graph to ~`100x60` and pack hidden choice cards compactly below.
- **s2** (score 39%, fill 55%, screen 70%, too wide, 37 words): Filler `"Press \"Run\""` (×2) and `"tap a vessel or here"` on choice plate; two `64x38` vessels side-by-side are too wide; enlarge vessels taller (`w: 58, h: 54`), put choice plate cleanly centered below in compact bounds (~`124x74`).
- **s3** (score 44%, fill 57%, screen 77%, too wide, 13 words): Filler `"Press \"Run\""`, generic `"Reactant A"` title; `112x42` vessel is too wide (`2.67:1`); make taller (`w: 108, h: 64`) in compact bounds (`116x70`).
- **s4** (score 44%, fill 57%, screen 77%, too wide, 26 words): Filler `"Press \"Run\""`, `"in the last 2 s"`, generic `"Reactant A"` title; `112x42` too wide; make taller (`w: 108, h: 64`) in compact bounds (`116x70`).
- **s5** (score 32%, fill 45%, screen 70%, too wide, 32 words): Filler `"Press \"Run\""`, generic `"Reaction"` title (equation `2 A → B` is already shown); `choice` cards off to the right leaving empty mat; enlarge vessel to ~`104x56` and pack hidden choice cards/slot cleanly below.
- **s6** (score 49%, fill 69%, screen 70%, too wide, 44 words): Filler `"Vessel"` title, `"dashed = baseline"` (already in Tour), `"Press \"Run\""`, `"in the last 2 s"`; `150x64` too wide; re-lay out in ~`128x76` with taller vessel on left, cards + Faster/Slower trays aligned cleanly on right.
- **s7** (score 44%, fill 57%, screen 77%, too wide, 34 words): Filler `"Press \"Run\""`, redundant `"H₂ and NH₃"` title (equation `3 H₂ → 2 NH₃` already shown); `112x42` too wide; make taller (`w: 108, h: 64`) in compact bounds (`116x70`).

### `q2-law` (5 stages)
- **s1** (score 48%, fill 59%, screen 82%, too wide, 47 words): Filler `"Initial-rates log"` title, `"Concentrations in mol/L, rates in mol/(L·s)"`, `"Press \"Run\" to log runs"`, colour legend `"A Product"` (put letters on particles instead), verbose `"Reactions in the first 1 s: 0"`; `150x69` too wide; tighten & enlarge vessel + log side-by-side (`58x54` + `54x54`) with hidden choice cards neatly below.
- **s2** (score 48%, fill 69%, screen 70%, too wide, 68 words): Filler `"Feeds B and C"` (redundant with equation), `"Initial-rates log"`, units sentence, `"Press \"Run\" to log runs"`, colour legend `"B C A Joined Product"` (label particles directly), verbose tally; `150x64` too wide; make `132x78` with taller vessel + log + aligned trays/cards.
- **s3** (score 43%, fill 61%, screen 70%, too wide, 67 words): Filler `"Measured log"`, `"Rate-law board"`, units sentence, `"Order of [X]"` -> `"[X]"`; `150x64` too wide; make taller side-by-side (`w: 60, h: 64` + `w: 58, h: 64`) in `126x72`.
- **s4** (score 47%, fill 55%, screen 85%, too wide, 51 words): Filler units sentence; `96x40` log is too wide; make taller (`w: 100, h: 60`) in `108x66`.
- **s5** (score 49%, fill 56%, screen 88%, ok, 57 words): Filler units sentence; `96x42` in `150x64` has lots of empty margin; make `100x60` in `108x66`.

### `q3-time` (7 stages)
- **s1** (score 38%, fill 50%, screen 76%, too wide, 28 words): Filler `"Fuel breakdown"` (equation `A → products` already shown), `"Press \"Run\""`, `"in the last 2 s"`; `88x36` vessel too flat with `choice` slot off to right; enlarge vessel to ~`104x56` with hidden choice cards/slot below.
- **s2** (score 44%, fill 56%, screen 78%, too wide, 24 words): Filler `"Fuel decay"` title; `106x40` too wide; enlarge to `108x64` in `116x70`.
- **s3** (score 38%, fill 50%, screen 76%, too wide, 36 words): Filler `"Fuel readings"` title; `88x36` plotter too flat with `choice` slot off to right; enlarge plotter to ~`104x56` with hidden choice cards/slot below.
- **s4** (score 47%, fill 66%, screen 70%, too wide, 29 words): Filler `"Plotter"` title; `150x64` too wide; make taller (`w: 72, h: 68`) + cards + 3 trays aligned in `126x76`.
- **s5** (score 27%, fill 42%, screen 66%, too wide, 33 words): Filler `"First-order decay"` title; small plaque floating to the right leaves huge empty space; stack full-width plaque cleanly below larger vessel (`104x52` + `104x12`) in `112x72`.
- **s6** (score 29%, fill 44%, screen 66%, too wide, 35 words): Filler `"First-order decay"` title, `"not measured"` (already in Tour); small plaque floating right; stack full-width plaque cleanly below larger vessel (`104x50` + `104x14`) in `112x72`.
- **s7** (score 38%, fill 50%, screen 76%, too wide, 42 words): Filler `"Second-order decay"` (equation already shown), `"Press \"Run\""`, `"in the last 2 s"`; `88x36` too flat with `choice` off right; enlarge vessel to ~`104x56` with hidden choice cards/slot below.

### `q4-collide` (9 stages)
- **s1** (score 33%, fill 46%, screen 71%, too wide, 13 words): Filler `"Collision preview"` title; `70x38` left of hidden choice cards; enlarge lead tank to `100x56` with hidden choice cards/slot below.
- **s2** (score 36%, fill 52%, screen 70%, too wide, 23 words): Filler `"Speed test"` title, `"Slow · Press \"Play\""` status placeholder; `76x44` left of hidden choice cards; enlarge to `104x56` with hidden choice cards/slot below.
- **s3** (score 36%, fill 52%, screen 70%, too wide, 26 words): Filler `"Angle test"` title, `"Sideways · Press \"Play\""` status placeholder; `76x44` left of hidden choice cards; enlarge to `104x56` with hidden choice cards/slot below.
- **s4** (score 39%, fill 55%, screen 70%, too wide, 40 words): Filler `"Energy spread"` title; `84x44` left of hidden choice cards; enlarge to `104x56` with hidden choice cards/slot below.
- **s5** (score 49%, fill 58%, screen 85%, too wide, 23 words): Filler `"Energy profile"` title, `"At this point"` close-up caption; `104x44` too wide; enlarge to `108x64` in `116x70`.
- **s6** (score 49%, fill 58%, screen 85%, too wide, 14 words): Filler `"Energy profile"` title; `104x44` too wide; enlarge to `108x64` in `116x70`.
- **s7** (score 44%, fill 58%, screen 76%, too wide, 33 words): Keep `"Path A"` / `"Path B"` titles; two `64x34` profiles too flat; enlarge to `58x54` each side-by-side (`120x54`) with hidden choice cards/slot below.
- **s8** (score 49%, fill 58%, screen 85%, too wide, 23 words): Filler `"Energy spread"` title; `104x44` too wide; enlarge to `108x64` in `116x70`.
- **s9** (score 49%, fill 58%, screen 85%, too wide, 35 words): Filler `"ln k against 1/T"` title (axes already label both); `104x44` too wide; enlarge to `108x64` in `116x70`.

### `q5-steps` (7 stages)
- **s1** (score 39%, fill 55%, screen 70%, too wide, 19 words): `150x64` too wide with empty space under the two cards on the left; stack/compact into `112x68` (tray + sum side-by-side on top, two step cards in a neat row underneath).
- **s2** (score 51%, fill 57%, screen 89%, ok, 57 words): `plaque` + `stepsFixture` on left, hidden choice cards on right leaving wide empty right third in 3D On; center plaque (`104x12`) over larger `stepsFixture` (`104x52`) with hidden choice cards/slot below.
- **s3** (score 39%, fill 55%, screen 70%, too wide, 36 words): Filler `"Two-step vessel"` title, `"Press \"Run\""`; `84x44` left of hidden choice cards; enlarge to `104x56` with hidden choice cards/slot below.
- **s4** (score 34%, fill 49%, screen 70%, too wide, 22 words): Filler `"Elementary rate law"` title, `"Order of [A]"` -> `"[A]"`; mismatched heights (`44` vs `30`); stack `collview` (`100x44`) over `rateboard` (`100x20`) or match heights side-by-side in `116x68`.
- **s5** (score 21%, fill 30%, screen 70%, too wide, 61 words): Tiny plaque (`66x16`) floating in `150x64` with huge empty mat when choice cards are hidden; enlarge plaque to `96x34` (or `96x38`) centered with hidden choice cards/slot compactly below.
- **s6** (score 46%, fill 65%, screen 70%, too wide, 77 words): Filler `"Pre-equilibrium run"`, `"Overall rate law"`, `"Press \"Run\""`, `"Order of [X]"` -> `"[X]"`; `150x64` too wide, plaque doesn't match top row width; make `kvessel` (`66x48`) + `rateboard` (`54x48`) over aligned `Mechanism` plaque (`124x16`) in `130x72`.
- **s7** (score 49%, fill 58%, screen 85%, too wide, 21 words): Filler `"Two-step energy profile"` title; `104x44` too wide; enlarge to `108x64` in `116x70`.

### `q6-shortcut` (5 stages)
- **s1** (score 34%, fill 48%, screen 70%, too wide, 26 words): `74x40` lead clip left of hidden choice cards; enlarge to `104x56` with hidden choice cards/slot below.
- **s2** (score 55%, fill 67%, screen 82%, too wide, 49 words): Filler `"Press \"Run\""` (×2); keep `"No catalyst"` / `"With catalyst"`; two `70x40` vessels too wide; make `60x56` each side-by-side (`124x56`) with hidden choice cards/slot below.
- **s3** (score 49%, fill 58%, screen 85%, too wide, 23 words): Filler `"Uncatalyzed vs catalyzed"` title; `104x44` too wide; enlarge to `108x64` in `116x70`.
- **s4** (score 51%, fill 57%, screen 89%, ok, 39 words): Same as `q5-steps s2`: center `Overall reaction` plaque (`104x12`) over larger `stepsFixture` (`104x52`) with hidden choice cards/slot below.
- **s5** (score 54%, fill 59%, screen 91%, ok, 14 words): Filler `"Solid catalyst"` title, `"Press \"Play\""`; `96x46` in `150x64`; enlarge to `108x64` in `116x70`.

### `boss-flare` (5 stages — keep foe corner clear)
- **s1** (score 49%, fill 58%, screen 85%, too wide, 21 words): `104x44` too wide; enlarge to `104x60` in `120x68` (keeping top-right foe clear).
- **s2** (score 38%, fill 51%, screen 75%, too wide, 54 words): Filler `"Rate law"` title, units sentence, `"Order of [X]"` -> `"[X]"`; mismatched heights (`42` vs `36`) and staggered vertically; align cleanly in `122x72`.
- **s3** (score 24%, fill 41%, screen 59%, too wide, 14 words): Tiny plaque (`92x20`) floating in `150x64`; enlarge plaque (`92x48`) in `108x64`.
- **s4** (score 52%, fill 57%, screen 91%, ok, 15 words): `96x44` in `150x64`; enlarge to `104x60` in `120x68`.
- **s5** (score 30%, fill 36%, screen 83%, too wide, 54 words): Tiny plaque (`56x16`) floating top-left in `150x64`; enlarge plaque (`92x36`) with hidden choice cards/slot compactly below in `108x68`.

## Progress
- [x] Step 1: Audit complete (baseline report + 43 screenshots inspected)
- [x] Step 2: Strip filler text in `rate` kit and all 7 `unit11` quest files
- [x] Step 3: Re-lay out all 43 stages of `unit11` (all 43 `shape: ok`, 0 `unit11` fails in `verify:table`, `verify:choice` ok, `verify:quicklight` ok)
- [x] Step 4: Re-audit with report and screenshots (all 43 stages 3D On + 17-stage sample 3D Off inspected)
- [x] Step 5: Update layout floors (`--write unit11`) and run verification + build

## Engine requests
- `tools/bench-layout-report.mjs` calls `MODEL.createTable(spec, st.title)` without calling `attachChoice(t, st.choice)` (unlike `stagerunner.js`), so `viewOf(t)` does not hide `st.choice` cards/slots during layout scoring or `--text` counting. Calling `attachChoice(t, st.choice)` before `viewOf(t)` would make the report match the live game on `choice` stages.

# Fix Pass Audit — Brinewire (`unit10`, Electrochemistry)

Audited against all 17 recurring problems in `docs/learn-world-recurring-problems.md` on the live codebase (`src/learn/quests/unit10/`, `src/learn/table/kits/cell*.js`, `src/learn/engine/celldata*.js`, `src/ui/story-scenes-brinewire*.js`, `src/story/`, `src/learn/glossary/brinewire.js`, `src/three/brinewire/`).

> Note: Many defects originally reported in `docs/feedback-2026-11-23-playtest-brinewire.md` were already addressed in commits `ecb0ac6`, `51c819f`, `4375c2b`, and Nov 24–29 updates (e.g., `boss-hud.js` phase lamps, `learn-quest.js` 3D-Off live rebuild, `cell-scene.js` 3D tap site rings & tags, `heat-draw.js` selector overprint fix, `ember/plant.js` landing pad polygonOffset, `boss-clamp.js` Phase 5 copper plating + 0.59 g Case Pin, `q1-halves` s8 equations plaque, `q5-load` s1 Sn/Pb demo, `q6-electrolysis` debrief water/brine beat). Below are the concrete remaining hits verified in the current code.

---

## Audit Checklist (#1–#17)

### Category 1: Pedagogy, Concept Flow & Scientific Accuracy

- **#1 Rules stated without explaining "why"; intuitive discovery skipped**
  - `src/learn/quests/unit10/q1-halves.js` (`s1-number`): Briefing defines oxidation number without linking it to the quest's opening question ("What is passing between the metals?") or glossing `copper(II)` (`Cu²⁺`) / `sulfate` (`SO₄²⁻`).
  - `src/learn/quests/unit10/q1-halves.js` (`s3-halves`): Briefing packs 3 terms (`oxidation`, `reduction`, `half-reaction`) at once; tighten to explain *why* each half balances charge (electrons carry −1 charge).
  - `src/learn/quests/unit10/q4-potential.js` (`s2-cell`): Briefing hands over the subtraction formula directly before the student compares the two readings on the board; reframe so the student sees the voltage as the gap between the two readings on the number line, then uses it.
  - `src/learn/quests/unit10/q5-load.js` (`s5-copper`): Briefing mentions different concentrations create voltage but doesn't briefly explain *why* electrons leave the dilute side (making dilute more concentrated and concentrated more dilute until equal).

- **#2 Scientific inaccuracies and flawed physical models**
  - `src/learn/table/kits/cell-scenes.js` (`BUILD.cellgalv`, line 162): `const closed = (r.link === 'bridge') && (!p.wire2 || r.w2);` — On `q3-galvanic` `s2-link` (`wire2: true`), putting ONLY the salt tube in place (the right answer!) sets `closed = false` in the 3D mechanism model, wrongly showing no current flowing unless a second wire is ALSO added! Fix so `r.link === 'bridge'` closes the circuit (when `r.ran` is true).
  - `src/learn/table/kits/cell-scenes.js` (`BUILD.cellrig`, line 168): `const lit = cellE0(f.props.right, f.props.left) > 1e-9 || cellE0(f.props.left, f.props.right) > 1e-9;` — Shows electrons flowing even for reversed (negative-voltage) cells in `q4-potential` `s3-lamp`. Should reflect `Boolean(r.now?.lit)`.

- **#3 Unintroduced jargon, broken notation/units, wrong primers, and AP math jumps**
  - `src/learn/quests/unit10/q1-halves.js` (`s1-number`): `copper(II) sulfate` appears in the beaker title without glossing `copper(II)` (`Cu²⁺`) or `sulfate` (`SO₄²⁻`).
  - `src/learn/quests/unit10/q4-potential.js` (`s6-energy`, `s7-k`), `q5-load.js` (`s6-nernst`), `q6-electrolysis.js` (`s4-copper`, `s8-sealed`), `boss-clamp.js` (`p3-volts`, `p5-plate`): Verify calculator (`src/ui/calculator.js`) is wired (it is, via `frame.js` whenever `stage.entry` is set). Check `NEEDS` in `src/learn/glossary/brinewire.js`: `q1-halves:1` (`ions`), `q4-potential:6` (`ladder`), `q4-potential:7` (`log`), `q5-load:4` (`ratio`), `q5-load:6` (`log`, `ratio`), `q5-load:7` (`log`), `q6-electrolysis:3,4,7` (`ladder`) — all match valid primers in `primers.js` (`ions`, `ladder`, `log`, `ratio`).
  - `src/learn/quests/unit10/q1-halves.js` (`s6-permanganate`): Clarify in title/briefing that balancing in acid is an extension step (cleanly scaffolded).
  - `src/learn/quests/unit10/q4-potential.js` (`s7-k`): Briefing mentions `equilibrium constant K` cleanly; check notation (`10⁵³`, `ΔG°`, `E°`) — all Unicode sub/superscripts verified.

- **#4 Stage repetition, click-busywork, out-of-order and out-of-scope stages**
  - `src/learn/quests/unit10/q3-galvanic.js` (`s8-sealed`): Prompt tells student to `"Weigh and run"` (6+ drags), even though the ammeter needle alone identifies the anode; reword prompt so running the cell (with optional balance check) is sufficient and not tedious busywork.
  - Stage counts (`8, 8, 8, 7, 7, 7, 5` = 50 stages) are locked to `unit10-electrochemistry.js`, `verify:docs` (`PRODUCT.md` 773 stages), and `tools/lib/brinewire-*-checks.mjs`, so keep stage counts unchanged.

### Category 2: Evidence Integrity, Predict–Test Loop & Feedback

- **#5 Broken predict–test loop and unwanted `"Watch first"` clutter**
  - All 5 predict stages (`q1-halves` s2, `q2-activity` s3, `q3-galvanic` s1, `q4-potential` s4, `q5-load` s1):
    - Duplicate reward copy: `title: 'Prediction Saved'` + `body: 'Prediction saved. Next, ...'` -> strip `'Prediction saved. '` from `body`.
    - Concept-spoiling Rung 3 hints (rhetorical questions that point directly to the correct card) -> rewrite hints on all 5 predict stages to prompt thinking without spoiling the answer.
  - `q1-halves.js`: Unused `guessLine` helper (s3 doesn't quote prediction in prompt, which is cleaner; remove dead code).
  - Check all distractors across the 5 predict stages: all 4 options per stage are balanced in length and plausibility.

- **#6 Missing, static, out-of-range, drifting, or contradictory bench evidence**
  - `cell-scenes.js` (`BUILD.cellgalv`, `BUILD.cellrig`, `BUILD.cellsupply`): Fix 3D mechanism model so it accurately reflects the current instrument state after Run (matching the 2D bench readouts).
  - `q6-electrolysis.js` (`s4-copper`): Tolerance `TOL_G = 0.02` accepts `1.18`, reward prints `1.19 g` (exact value is `1.1858 g`, rounds to `1.19 g`) — consistent.

- **#7 Bypassable instruments, answer giveaways, and fake-solve exploits**
  - `src/learn/table/kits/cell-scenes.js` (`BUILD.celldipnails`, line 143): Animates iron vs partner dissolution in the 3D Model *before* the student presses `"Leave a Week"` (`q2-activity` s6), leaking which nails are protected! Gate dissolution/wire flow on `aged === 1`.
  - `src/learn/table/kits/cell-scenes.js` (`BUILD.cellsupply`, lines 218–262): For `zncu`, `melt`, `water`, `compare`, and `plate`, `comboNow` computes `res` *before* pressing Run, so `melt` shows Na plating on the cathode and `compare` shows green Cl₂ bubbling before Run is ever pressed! Gate `on`/`res` on `Boolean(r.now)` (using `r.now` for the active result after Run).

- **#8 Leaking/unperformed miss messages, how-to Hint 1, and spoiler briefings**
  - **Unperformed test leaks in miss messages:**
    - `src/learn/quests/unit10/q2-activity.js` (`s5-hydrogen`, lines 318–320): Miss message says `"it bubbles in acid"` / `"stays clean in acid"` even if the student never dipped that strip in the acid beaker (`b0`)! Check `triedIn(t, 'dip', 'b0', m)` first.
    - `src/learn/quests/unit10/q4-potential.js` (`s2-cell`, line 159): Fallback miss message prints `"The board read −2.37 V for magnesium and +0.80 V for silver"` even if the student never measured them on the board! Check `readOf(t, 'Mg')` and `readOf(t, 'Ag')` first.
    - `src/learn/quests/unit10/boss-clamp.js` (`p3-volts`, line 259): Same unmeasured leak (`−0.44 V` for iron, `+0.80 V` for silver) — check `board.props.noted` first.
    - `src/learn/quests/unit10/q4-potential.js` (`s6-energy`, line 329; `s7-k`, line 373): Fallback miss messages print `2.71 V` and `1.56 V` even if the student never pressed Run! Check `rigRead(...).now` first.
  - **Spoiler Hint 3:**
    - `src/learn/quests/unit10/q5-load.js` (`s4-balance`, line 222): Hint 3 (`'A cell stops at 0 V when its ion ratio Q matches K.'`) gives away the exact answer card! Rewrite to guide calculation of `Sn²⁺ ÷ Pb²⁺`.
  - **How-to Hint 1 across unit10:**
    - Almost all stages across `q1-halves`, `q2-activity`, `q3-galvanic`, `q4-potential`, `q5-load`, `q6-electrolysis`, `boss-clamp` have mechanical "Click X, drag Y, press Z" in Hint 1 instead of **where to look** (while still respecting any `verify:learn` / `verify:teaching` rules). Rewrite Hint 1s to focus on what to observe/check on the bench, Hint 2 on what to compare, Hint 3 on how to reason.

### Category 3: Copy, Naming & Story/Debrief Alignment

- **#9 Weird euphemisms, unnatural English, discouraging words, and clutter copy**
  - Banned discouraging word `"simple"`: `src/learn/quests/unit10/q1-halves.js` line 87 (`"a simple ion's number"` → `"a single-atom ion's number"`).
  - UK spelling `"Aluminium"` / `"aluminium"` → US `"Aluminum"` / `"aluminum"`:
    - `src/learn/engine/celldata.js` line 36 (`METALS.al.name`)
    - `src/learn/quests/unit10/q1-halves.js` lines 223, 237, 244, 246
    - `src/ui/story-scenes-brinewire-q1.js` line 83
    - `src/story/quest-story.js` line 381
    - `tools/lib/brinewire-q1-checks.mjs` line 177
  - Banned vague word `"strength"` / `"strengths"` (listed in `glossary/brinewire.js` `BANNED`!):
    - `src/ui/story-scenes-brinewire-boss.js` lines 125 (`'Two zinc beakers at different strengths'` → `'Two zinc beakers at different concentrations'`), 135 (`'strength'` → `'concentration'`).
  - Plaque / slot label consistency:
    - `q3-galvanic.js` `s8-sealed`: slot label `'My answer'` → `'Answer'`.
    - `q4-potential.js` (`s6`, `s7`), `q5-load.js` (`s6`), `q6-electrolysis.js` (`s4`, `s7`), `boss-clamp.js` (`p5`): plaque `'For reference'` → `'Helpful Information'` (verify no check hardcodes `'For reference'`).

- **#10 Question-card disconnects, unsupported Case Pins, and broken debriefs & explainers**
  - Reward card word count check (> 40 words):
    - `q1-halves.js` `s1-number` (~43 words) — trim to ≤ 40 words.
    - `q6-electrolysis.js` `s7-gases` (~41 words) — trim to ≤ 40 words.
    - Verify all other unit10 rewards ≤ 40 words and all prompts ≤ 25 words.
  - `src/ui/story-scenes-brinewire-q1.js`, `q2-activity.js`, `q3.js`, `q5.js`, `q6.js`, `boss.js`: All passive, animated, data-driven from `celldata.js`; fix `"Aluminium"` in `q1.js` and `"strengths"` in `boss.js`.
  - Case Pins in `src/story/quest-story.js` (lines 337–424): All 7 unit10 Case Pins match bench evidence (`0.59 g` copper per 20 min, `3.17 V` Mg–Ag, etc.).

### Category 4: Tabletop Layout, Controls & Input Mechanics

- **#11 Bench/HUD overlaps, oversized cards, undersized trays, and unmarked rails**
  - `src/learn/table/kits/cell-galv.js` (`paintPlot`, lines 370–403): Add explicit y-axis label (`Current (A)`) on the current plot and slightly increase plot legend font size (`2.1, 6` → `2.3, 6.8`).
  - `src/learn/table/kits/cell-galv.js` (`paintBal`): Pan slot (`y0 + 11`, h 11) and mass readout (`y 21..31`) do not overlap.
  - `src/learn/table/snap.js` & `model.js`: Already updated Nov 29 for rail slot snapping and single-slot card replacement.

- **#12 Unusable dials, accidental 3D camera tilt, tiny dark keys, and invisible targets**
  - `src/learn/table/kits/cell-scene.js`: Already updated with 0.72 idle opacity, bright amber torus rings, and `Sprite` labels with `renderOrder = 20`.
  - `src/learn/table/kits/cell-dip.js`: Already updated with vivid `COAT_INK`, thick `paintCoat` bumps, and clear bubbles.
  - `src/learn/table/kits/cell-supply.js`: Already updated with `size(F, 3.3, 8.5)` amber `Plated for 25.0 min` box.
  - `src/learn/table/kits/cell-ledger.js`: Already updated with larger high-contrast charge/tally numbers (`size(4.2, 11)`).

- **#13 Broken, copy-pasted, spoiler, or repetitive tours**
  - `src/learn/table/kits/cell-tour-min.js` line 39: `'cell:note': ['Prediction card', 'Drag into My prediction, then press Submit.']` — Remove how-to-submit wording (`Drag into My prediction.` or suppress predict-card tour).
  - Verify `boss-clamp.js` line 453: `STAGES.forEach(s => { s.noTour = true; });` — already disables repetitive tours on boss phases!
  - Verify `cell-tour-min.js` line 12: `'cell:cellscene': f('Model', 'Live atoms and ions; tap highlighted targets when asked.')` — no longer says `"Tap the rings and spheres"`!

- **#14 Softlocks, missing inputs, broken resets/3D-Off toggle, and slow loads**
  - `src/screens/learn-quest.js` lines 221–227: Already subscribes to `tierManager` to rebuild bench immediately on `3D ON`/`3D OFF` toggle.
  - Verify `q1-halves` `s1-number` Restart: hidden dials on `scene` (`m0..m3`) are reset by `stateFromScript` / `model.js` reset.

### Category 5: State, Bugs, 3D Visuals, World & Bosses

- **#15 2D molecules at 3D On, redundant 2D under 3D, and broken particle animations**
  - Brinewire uses 3D glass dishes, 3D metal strips, and 3D `cell-scene.js` vessels/strips/ions/electrons at 3D On.
  - Fixing `cell-scenes.js` (`cellgalv`, `cellrig`, `celldipnails`, `cellsupply`) ensures every 3D particle animation is physically honest and reactive to student actions.

- **#16 Z-fighting (especially ship pads & buildings), exit cameras, and guest reload bugs**
  - `src/three/ember/plant.js` (`buildLandingPad`): Already applies `polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2` and raises `deckTop = field.PAD_TOP + 0.06`.
  - `tools/verify-brinewire.mjs`: Verified 0 overlaps across 344 meshes, 0 buried bodies, all 6 hosts facing their doors with clear sightlines, 284 draws / 360k tris (under 566 / 900k budget).

- **#17 Recycled boss phases, combat HP HUDs, obscured prompts, and white-out FX**
  - `src/learn/engine/boss-hud.js`: Already replaced `1000 / 1000` with `PHASES` lamps and `INTEGRITY` pips.
  - `src/learn/quests/unit10/boss-clamp.js`: Phase 5 already plates **copper** (`0.59 g` at `1.50 A` for `20.0 min`), matching the opening question card and Case Pin. Remaining fixes: unmeasured leak in Phase 3 miss message, Hint 1s, `'For reference'` → `'Helpful Information'`, and `"strengths"` → `"concentrations"` in `story-scenes-brinewire-boss.js`.

---

## Progress Log

- [x] Phase 0: Audit complete
- [x] Phase 1: Pedagogy, Scientific Accuracy & Stage Flow (#1–#4)
- [x] Phase 2: Evidence Integrity, Predict–Test Loop & Feedback (#5–#8)
- [x] Phase 3: Copy, Naming, Story, Debriefs & Explainers (#9–#10)
- [x] Phase 4: Tabletop Layout, Controls, Tours & State Bugs (#11–#14)
- [x] Phase 5: 3D Visuals, World Polish & Boss Encounter (#15–#17)
- [x] Verification & Close-Out

---

## Verification Results

All checks passed with exit code 0:

- `npm run verify:brinewire` — **BRINEWIRE OK** (`celldata.js` agrees with every independent value; 344 meshes, 0 overlaps, 0 buried bodies, 6/6 hosts R7–R8, 284 draws / 360k triangles)
- `npm run verify:learn` — **LEARN OK** (14 worlds, 113 quests, 0 XP calls, all unit10 solutions pass and misses diagnosed)
- `npm run verify:table` — **TABLETOP OK** (113 built quests, 773 real table stages checked by script, drag, two taps, and drawn tabletop gestures)
- `npm run verify:bench` — **BENCHES OK** (773 real table stages checked across 7 viewports, 6740 presses took hold, all 6 Brinewire benches and `boss-clamp` verified)
- `npm run verify:story` — **STORY INTEGRITY OK** (113 story animations, 16 lore cutscenes, all clues/pins verified)
- `npm run verify:docs` — **DOCS OK** (14 worlds, 113 quests, 773 stages, 227 file paths verified)
- `npm run verify:normals` — **All normal-map checks pass**
- `npm run verify:teaching` — **TEACHING OK** (including all world teaching suites)
- `npm run build` — **✓ built in 9.18s** (`dist/art` confirmed identical to `public/art`)


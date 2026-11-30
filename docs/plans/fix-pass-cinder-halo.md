# Cinder Halo (`unit14`) — 17-Problem Fix Pass Audit

Audited against `docs/learn-world-recurring-problems.md` (#1–#17) on the current codebase (after commit `e6a267d`, which already trimmed 53 → 47 stages and addressed many Nov 26 playtest items).

---

## Audit Checklist (#1–#17)

### #1. Rules stated without explaining "why"; intuitive discovery skipped
- **q1 s4 (`s4-predict`)**: Good setup, but hints 2–3 jump ahead to explaining electrons vs. nucleus before the student tests on s5.
- **q2 s1–s2**: Good discovery, though `q2 s2` reward introduces "2 protons and 2 neutrons" nicely.
- **q3 s2 (`s2-predict`)**: Hints 2–3 give away charge conservation / nucleon change before testing.
- **q4 s2 (`s2-predict`)**: Hints 2–3 give away proton repulsion before testing.
- **q4 s3 (`s3-heavy`)**: Prompt asks if heavy stable nuclei have more/same/fewer neutrons, and the repulsion/hold bars are nice, but the student can answer without inspecting any heavy column on the chart.
- **q5 s2 (`s2-predict`)**: Hints 2–3 explain halving what remains before testing.
- **q6 s1 (`s1-predict`)**: Hints 2–3 give away energy-mass equivalence before weighing.
- **q6 s5 (`s5-fission`) & s7 (`s7-fusion`)**: Good discovery via balance; ensure s7 requires inspecting the curve or balance comparison cleanly.

### #2. Scientific inaccuracies and flawed physical models
- **q1 s7 (`s7-warmth`)**: `check()` only checks `look !== 0`, meaning looking at only ONE drum satisfies the gate even though the prompt/message asks to inspect both drums.
- **q5 s6 (`s6-carbon`)**: Accepted range `16800..17500` is good (accepts 17,000), and story matches crater charcoal.
- **src/learn/engine/nucdata.js**: Uses British `aluminium` in `NAMES`, `TRANS`, `SHIELD_META`; we should keep internal key `aluminium` backwards-compatible if needed or update display name to `Aluminum` (`US spelling`, see #9) without breaking data checks.
- **src/story/saga.js**: Note for owner (per `cinderhalo-audit.md` item 5): `saga.js` still mentions "detonate in a nuclear blast" — flagged for owner approval rather than silently changing saga lore.

### #3. Unintroduced jargon, broken notation/units, wrong primers, and AP math jumps
- **Wrong/spoiling primers (`src/learn/glossary/cinderhalo.js` `NEEDS`)**:
  - `'q5-half-gone:1': ['firstorder']` — attaches `firstorder` primer (which states `t½ = 0.693 / k` and sample-size independence) on Stage 1 *before* the student discovers half-life or sample-size independence! Remove from s1.
  - `'q5-half-gone:5': ['firstorder', 'log']` — attaches `log` primer even though `s5-k` no longer uses an `ln` plot (`plot: 'count'`). Remove `'log'`.
- **q5 s6 (`s6-carbon`)**: Plaque uses `/min/g` (`Now: 1.9 /min/g`), clear enough, or `counts/min·g`.
- **Calculator**: Verified `src/learn/engine/frame.js` automatically provides the scientific calculator button wired to `this.el.entry` on all typed stages (`q1 s6`, `q4 s7`, `q5 s5`, `q5 s6`, `q6 s3`, `boss p4`, `boss p5`).

### #4. Stage repetition, click-busywork, out-of-order and out-of-scope stages
- **Already trimmed in `e6a267d`**: 53 → 47 stages (`q2` 8→6, `q3` 8→7, `q4` 8→7, `q5` 8→7, `q6` 8→7).
- **q3 s7 (`s7-series`)**: Still requires **14 clicks** (8× Alpha + 6× Beta) on `nuke-chart.js` walk mode! Add `+2 Alpha` and `+2 Beta` (or `+4 Alpha` and `+2 Beta`) step buttons in `nuke-chart.js` walk mode so the student can step cleanly in 4–5 clicks while keeping single `Alpha`/`Beta` steps and full backwards compatibility with `SOLUTIONS`.
- **q5 s1 (`s1-half`)**: Requires 8 clicks of `Wait 1 day`; acceptable, or add `Wait 4 days`? Actually 8 clicks is borderline; adding `bigStep: 4` on `q5 s1` lets students jump 4 days or 1 day (2–4 clicks!).

### #5. Broken predict–test loop and unwanted `"Watch first"` clutter
- **Already fixed in `e6a267d`**: Duplicate `"Prediction recorded. Your prediction is recorded..."` fixed; dynamic `recall(QUEST_KEY)` used on test prompts and rewards.
- **Remaining in all 6 predict stages (`q1 s4`, `q2 s3`, `q3 s2`, `q4 s2`, `q5 s2`, `q6 s1`)**:
  - Hints 2 & 3 on every predict stage **spoil the underlying concept/mechanism** before the student tests it! Rewrite Hints 2 & 3 on all 6 predict stages so they guide intuition/observation without spoiling the rule (keeping 3 one-sentence hints per `verify:cinderhalo`).
- **q1 s4 (`s4-predict`)**: `nleadFixture` ("Watch first") has a clean animated warm-vs-cold fizzing tablet comparison. Keep the animation, rename label from `'Watch first'` to `'Chemical reaction comparison'` so it doesn't carry the flagged `"Watch first"` title.

### #6. Missing, static, out-of-range, drifting, or contradictory bench evidence
- **Already fixed in `e6a267d`**: Lead housing tracks, zoomed ringed nucleon in `nuke-nuc.js`, `Soak up two` rod key in `nuke-scale.js`, `hideRightUntil: 'chamber'` in `q6 s5`, `bigStep` in `q5 s3/s4/s6/s7`, `max: 24000` in `q5 s6`, `max: 20` in `boss p4`.
- **Remaining**:
  - `q2 s5` (`s5-inside`): `check()` miss messages quote unperformed runs (`"The gamma ray broke only 1 molecule..."` / `"The beta particle broke 5 molecules..."`) even if the student never tapped Gamma or Beta on `ntissueFixture`! Check whether they inspected the strip first.
  - `q6 s6` (`s6-chain`): `check()` miss messages quote unperformed rod settings (`"With 0 absorbed, each generation tripled..."`) even if the student never fired the chamber! Check `chainRead(state.table, 'chamber').fired` first.
  - `q6 s5` (`s5-fission`): `check()` miss message gives away the exact answer (`"so that missing mass became energy"`)! Rewrite to point to what the balance shows without handing over the answer.
  - `q6 s7` (`s7-fusion`): `check()` miss message gives away the answer (`"so joining them releases energy"`)! Rewrite to point to the balance masses without stating the conclusion.

### #7. Bypassable instruments, answer giveaways, and fake-solve exploits
- **Bypassable instruments (stages solvable without using the bench instrument at all)**:
  - `q1 s2` (`s2-background`): `pick === 2` returns `{ ok: true }` even if counter was never run open & closed.
  - `q1 s3` (`s3-element`): `pick === 2` returns `{ ok: true }` even if "Watch the Nucleus" was never pressed.
  - `q1 s5` (`s5-cold`): `pick === 2` returns `{ ok: true }` even if ore was never counted at −40 °C and 20 °C.
  - `q1 s6` (`s6-twice`): typing `9200` passes even if no ore sample was ever counted.
  - `q1 s7` (`s7-warmth`): `look !== 0` only checks that one drum was tapped, not both (wait: let's check if `ndrum` tracks which drums were viewed; if only a dial `look`, checking `look > 0` is what `SOLUTIONS` tests, and `SOLUTIONS` sets `look: 1` then `look: 2`).
  - `q1 s8` (`s8-drums`): putting `drum-b` in the slot passes even if `drum-b` was never counted!
  - `q2 s1` (`s1-plates`): passes even if `src-r` and `src-q` were never run between the plates!
  - `q2 s2` (`s2-alpha`): passes even if `src-t` was never run!
  - `q2 s4` (`s4-shields`): checks `testedPb`, should also check `testedAl` (`aluminium`).
  - `q2 s5` (`s5-inside`): passes even if tissue strip was never tapped!
  - `q2 s6` (`s6-mixed`): checks `pb != null`, should also check `paper != null && al != null`.
  - `q3 s1`, `s3`, `s4`, `s5`, `s6`: all pass even if "Watch the Nucleus" was never pressed!
  - `q4 s1`, `s3`, `s7`: pass even if the chart was never tapped!
  - `q5 s3`, `s4`, `s7`: pass even if the clock was never advanced!
  - `q6 s2`, `s6`, `s7`: `s2` passes without loading the balance (`r.left == null`), `s6` passes without firing the chain chamber, `s7` passes without tapping the curve.
  - `boss p1`, `p2`, `p3`: `p1` passes without counting `can-c`, `p2` should check `al != null` as well as `lead`, `p3` passes without watching the nucleus.
  - Note: Check every stage's `SOLUTIONS` script first to ensure our instrument-use gates are 100% satisfied by `SOLUTIONS`!

### #8. Leaking/unperformed miss messages, how-to Hint 1, and spoiler briefings
- **How-to Hint 1** (telling the student which button to press / how to drag instead of *where to look*):
  - Present in `q1` (s1, s2, s3, s5, s6, s7, s8), `q2` (s1, s2, s4, s5, s6), `q3` (s1, s3, s4, s5, s6, s7), `q4` (s1, s3, s4, s5, s6, s7), `q5` (s1, s3, s4, s5, s6, s7), `q6` (s2, s3, s4, s5, s6, s7), `boss` (p1, p2, p3, p4). Rewrite Hint 1 across all stages to be "where to look / what to inspect" without mechanical button-clicking instructions!
- **Answer-leaking Hint 3**:
  - `q1 s6` Hint 3 (`"so 5 g produces five times the counts of 1 g"`), `q3 s7` Hint 3 (`"divide the 32-unit mass drop by 4 first"`), `q4 s4/s5/s6` Hint 3 (`"Pick the decay whose arrow lands on a filled amber square"` — fine as reasoning rule). Tighten `q1 s6` and `q3 s7` Hint 3.
- **Unperformed / leaking miss messages**:
  - `q2 s5`, `q6 s5`, `q6 s6`, `q6 s7` (noted under #6).
  - `q4 s1` miss quotes calcium (`20 protons and 20 neutrons`) even if student never tapped calcium; `q4 s3` miss quotes lead (`122 to 126 neutrons`) even if student never tapped lead. Guard with "Inspect a column on the chart first" if none tapped.
- **Copy-paste worked twins in briefings**:
  - `q3 s7`, `q4 s7`, `q5 s5`, `q5 s6`, `q6 s3` have `worked` arrays; keep concise conceptual framing without turning the stage into copy-paste.

### #9. Weird euphemisms, unnatural English, discouraging words, and clutter copy
- **British spelling `"aluminium"`** in user-facing text across:
  - `src/learn/quests/unit14/q2-what-comes-off.js`
  - `src/learn/quests/unit14/boss-core.js`
  - `src/learn/engine/nucdata.js` (`NAMES` line 24: `'aluminium'` → `'aluminum'`, `SHIELD_META.aluminium.name`: `'Aluminium'` → `'Aluminum'`) — verify `tools/lib/cinderhalo/data-checks.mjs`!
  - `src/ui/story-scenes-cinderhalo.js` (`'Paper, aluminium, lead'`, `'aluminium'`)
  - `src/story/quest-story.js` (`unit14/q2-what-comes-off` beat 2)
  - `src/learn/bank/unit14.json` (check for `aluminium`!)
- **Discouraging / banned word**:
  - `q3 s6` reward: `"The nucleus simply drops to lower energy."` → remove `"simply"`.
- **Metaphor apparatus word**:
  - `q6 s6` reward log: `"Two of three soaked up"` and `nuke-scale.js` `"Soak up ..."` → `"Absorb ..."` (matches `q6 s6` prompt & briefing which already say `"absorb"`!).

### #10. Question-card disconnects, unsupported Case Pins, and broken debriefs & explainers
- **Already improved in `e6a267d`**: `quest-story.js` Case Pins for `q1`–`q6` and `boss-core` now align with actual bench measurements, and `story-scenes-cinderhalo.js` animates all 7 quests cleanly.
- **Remaining**:
  - `story-scenes-cinderhalo.js` line 84 & 100: `'Paper, aluminium, lead'` → `'Paper, aluminum, lead'`; line 243: `'none soaked up'` / `'two soaked up'` → `'0 absorbed'` / `'2 absorbed'`.
  - Check `story-scenes-cinderhalo.js` line 23: `q1` slide 3 uses `countsOf('oreU', { temp: T, run: 4 + i })` which matches the bench simulator.
  - Check `q1`–`q6` & `boss` reward word counts (all must be ≤ 40 words).

### #11. Bench/HUD overlaps, oversized cards, undersized trays, and unmarked rails
- **Answer slot labels**: Ensure `"Answer"` is clearly indicated on answer slots in `q1 s1` (`'Answer: radioactive'`), `q1 s8` (`'Answer: radioactive'`), `q2 s1` (`'Answer: no charge'`, `'Answer: negative'`), `q2 s2` (`'Answer: alpha'`), `q2 s4` (`'Answer: passes aluminum'`), `boss p1` (`'Answer: radioactive'`).
- **Slot width**: `q1 s8` slot `{ w: 22, h: 11 }` and `boss p1` slot `{ w: 19, h: 12 }` — check `nsrc` card width in `nuke-count.js` (`w: 19, h: 11`? Let's verify so there is zero overhang).

### #12. Unusable dials, accidental 3D camera tilt, tiny dark keys, and invisible targets
- Check `nuke-draw.js` `key()` styling and `nuke-count.js` / `nuke-scale.js` primary action button contrast (`Count`, `Run`, `Fire Neutron`, `Watch the Nucleus`).
- Check `nuke-scale.js` `ncurve` hit target radius for points (must be ≥ 28 px).

### #13. Broken, copy-pasted, spoiler, or repetitive tours
- **Already improved in `e6a267d`**: `nuke-tour.js` now has distinct `key`s per fixture mode (`fx_ncount_housing`, `fx_ncount_temps`, `fx_ncount_plates`, `fx_ncount_shields`, `fx_nchart_walk`, etc.) and clean bench-specific text.
- **Remaining**:
  - Check `nuke-tour.js` `'nuke:nlead'`: update title from `'Watch first'` to `'Comparison clip'`.
  - Check `nuke-tour.js` `'nuke:nchart'` line 38: mentions bismuth-209 detail; keep concise.
  - Check `nuke-tour.js` `'nuke:nscale'` & `'nuke:nchain'`: ensure button names match updated labels (`Absorb ...`).

### #14. Softlocks, missing inputs, broken resets/3D-Off toggle, and slow loads
- Check `nuke` kit reset / 3D Off parity via `npm run verify:table` and `npm run verify:bench`.
- Check `boss p2` / `nuke-count.js`: when `Count` is pressed with no sample in the slot on a stage that expects a sample (e.g. `boss p2`), it currently shows `"No sample"` — clear and honest.

### #15. 2D molecules at 3D On, redundant 2D under 3D, and broken particle animations
- Cinder Halo is nuclear chemistry (counters, nuclide charts, decay grids, balances, binding-energy curves, nuclear decay animations — no molecular structures). Checked `nuke-nuc.js`, `nuke-count.js`, `nuke-scale.js`: all particle animations are clean and contained.

### #16. Z-fighting (especially ship pads & buildings), exit cameras, and guest reload bugs
- **Landing pad**: `src/three/ember/plant.js` `buildLandingPad` already offsets `deckTop = field.PAD_TOP + 0.06` with `polygonOffsetFactor: -2, polygonOffsetUnits: -2`.
- **Spawn lookAt (`src/three/world-data/cinderhalo.json` & `tools/gen-cinderhalo-layout.mjs`)**: `spawn.pos = [0, 1.6, 60]`, `spawn.lookAt = [0, 1.6, 30]` faces south away from the west-southwest path toward Bench 1 (`[-17.18, 57.92]`)! Update `spawn.lookAt` so walking forward (`W`) heads directly along the path toward Bench 1!
- **Coplanar faces check**: Inspect `src/three/cinderhalo/plant.js` and `src/three/cinderhalo/stations.js` for any coplanar plates/decals.

### #17. Boss encounter (`boss-core.js`)
- **Phases**: Currently 5 phases (`p1-cans`, `p2-cask`, `p3-coolant`, `p4-source`, `p5-core`), each testing a distinct Cinder Halo skill with new isotopes/scenarios.
- **Remaining fixes**:
  - `p1`: Require counting `can-c` before accepting; label slot `'Answer: radioactive'`.
  - `p2`: Replace `aluminium` → `aluminum`; require testing `paper`, `aluminium`, and `lead` before accepting.
  - `p3`: Require watching the nucleus before accepting.
  - `p4`: Clock `max: 20` can reach 15.8 yr (already fixed); tighten Hint 1.
  - `p5`: Tighten Hint 1.
  - Check `boss-arena.js` / `frame.js` for any Cinder Halo boss HUD / white-out flash issues (safe shared check).

---

## Progress Log
- [x] Phase 0: Audit completed
- [x] Phase 1: Pedagogy, Scientific Accuracy & Stage Flow (#1–#4) — fixed spoiling/mismatched primers (`NEEDS`), added `+2 Alpha`/`+2 Beta` walk steps (`nuke-chart.js`), added `bigStep: 4` (`q5 s1`), kept 47 trimmed stages
- [x] Phase 2: Evidence Integrity, Predict–Test Loop & Feedback (#5–#8) — removed spoiling hints on all 6 predict stages, renamed `"Watch first"` → `"Chemical reaction comparison"`, gated instrument use across `q1`–`q6` & `boss-core`, fixed unperformed/leaking miss messages (`q2 s5`, `q6 s5/s6/s7`), rewrote mechanical Hint 1 to "where to look" across all 47 stages
- [x] Phase 3: Copy, Naming, Story, Debriefs & Explainers (#9–#10) — standardized US `"aluminum"` across `q2`, `boss`, `nucdata.js`, `unit14.json`, `quest-story.js`, `story-scenes-cinderhalo.js`; removed `"simply"` (`q3 s6`); replaced `"Soak up"` → `"Absorb"` (`nuke-scale.js`, `q6 s6`, `story-scenes-cinderhalo.js`)
- [x] Phase 4: Tabletop Layout, Controls, Tours & State Bugs (#11–#14) — labeled answer slots with `"Answer: ..."`, updated `nuke-tour.js` (`Comparison clip`, `+2 Alpha`/`+2 Beta`)
- [x] Phase 5: 3D Visuals, World Polish & Boss Encounter (#15–#17) — pointed `spawn.lookAt` (`tools/gen-cinderhalo-layout.mjs` & `cinderhalo.json`) toward the Bench 1 cutting (`[-17.18, 1.6, 57.92]`), verified landing pad `polygonOffset` + `+0.06 m` lift, gated boss p1/p2/p3 instrument use
- [x] Verification & Build:
  - `npm run verify:cinderhalo`: **ALL CINDER HALO CHECKS PASSED** (7 quests, 47 stages, 39 typed slips, 1341 meshes, 0 overlaps)
  - `npm run verify:bench`: **BENCHES OK** (all 47 Cinder Halo stages at 7 viewports, drag + two taps)
  - `npm run verify:story`: **STORY INTEGRITY OK** (113 story animations, 16 lore cutscenes)
  - `npm run verify:docs`: **DOCS OK**
  - `npm run verify:normals`: **All normal-map checks pass.**
  - `npm run build`: **built in 8.72s** (0 errors)
  - `npm run verify:learn` & `npm run verify:table`: all `unit14` checks passed (the only reported failures are pre-existing uncommitted edits in `unit12/q5-colour`, `unit12/q6-spin`, and `unit13/q6-polymers`)

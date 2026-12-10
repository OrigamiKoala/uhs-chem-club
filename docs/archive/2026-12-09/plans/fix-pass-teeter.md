# Fix Pass Audit — Teeter (`unit08`)

Audited against all 17 recurring problems in `docs/learn-world-recurring-problems.md`, `CLAUDE.md`, `docs/teeter-audit.md`, and `docs/feedback-2026-11-23-playtest-4.md`.

Note: Several issues from the 2026-11-23 playtest were already fixed in earlier passes (e.g., `B_INK = '#4c9be8'`, `flat3d: true` on `beaker`, `hideTitle` on predict rewards, `BossHud` phase lamps/integrity pips, `buildLandingPad` `polygonOffset`, `closeTour` on stage change, `fmtNum` Unicode superscripts). This audit records every **remaining** hit across #1–#17.

---

## Audit Checklist (#1–#17)

### Phase 1: Pedagogy, Scientific Accuracy & Stage Flow (#1–#4)

- **#1 Explain the "why" / intuitive discovery:**
  - `q2-k` s2 (`s2-ratio`): Briefing tells student to place cards on ratio board without explaining *why* we test ratios or what `mol/L` means on first contact.
  - `q5-ice` s2 (`s2-square`): Briefing introduces square-root algebra; clarify why `[HI] = 2x` and `[H₂] = [I₂] = 1.0 − x` come directly from the ICE table.
  - `q6-lean` s1 (`s1-add`): Le Chatelier's principle is only named at s8; introduce the name in s1 briefing so the quest title connects immediately, and show why adding H₂ lowers Q (denominator grows).
  - `q8-free` s1 (`s1-predict`): Briefing introduces ΔG°, ΔH, TΔS, and entropy in one dense sentence; simplify to one clean plain-language bridge.
- **#2 Scientific inaccuracies:**
  - `q2-k` s4 (`s4-solids`): Reward says "Adding more pure solid does not change its density" — accurate, but clarify "concentration (density)" so it connects to `[ ]`.
  - `q7-dissolve` s1 (`s1-limit`): Prompt asks "Find the point where adding another scoop..." — fine, already fixed from "How many scoops...".
  - `q8-free` s3 (`s3-typed-k`): Briefing writes `K = e^(−ΔG° ÷ RT)` (plain caret) while plaque writes `K = exp(−ΔG° ÷ RT)` — unify notation (`K = e^(−ΔG°/RT)` or `K = exp(−ΔG° ÷ RT)`).
  - `q8-free` s5 (`s5-cold`): Verify ammonium chloride numbers (`ΔH = +14.8 kJ/mol`, `TΔS = +22.4 kJ/mol`) match `eqdata-free.js`.
- **#3 Vocabulary, notation, primers & math:**
  - **Plain-text / e-notation in student-facing text:**
    - `q7-dissolve` s3 (`s3-typed`) reward log: `1.3e−5` → `1.3 × 10⁻⁵`.
    - `pans-beaker.js` `sci()` prints `1.3e−5` on beakers/plaques/misses; keep typed input accepting `1.3e-5` while displaying clean notation where appropriate, and ensure `story-scenes-teeter-q7.js` `fmt()` renders `1.3 × 10⁻⁵` instead of `1.3e−5`.
    - `q8-free` s3 (`s3-typed-k`) briefing: `e^(−ΔG° ÷ RT)` → `exp(−ΔG° ÷ RT)` to match plaque and calculator.
  - **US spelling & glossary:**
    - `q1-both.js` s3 (`s3-tracer`): `colour` → `color` (lines 157, 165).
    - `q7-dissolve.js` s4 (`s4-predict`): `litre` → `liter` (line 198).
    - `src/learn/glossary/teeter.js`: `litre` → `liter` (lines 17, 25).
    - `src/learn/table/kits/pans-tour-min.js` & `pans-tour.js`: `colour` → `color`, `litre` → `liter`.
    - `src/ui/story-scenes-teeter.js`: `colour` → `color` (line 92).
  - **Primers (`src/learn/glossary/teeter.js` `NEEDS`):** Verify `ratio`, `amount`, `log` match `q2-k:5`, `q3-q:1`, `q5-ice:2`, `q7-dissolve:3`, `q8-free:3`.
- **#4 Repetition, busywork & out-of-scope stages:**
  - `q8-free` s6 (`s6-couple`): Biochemistry (`glucose + ATP → glucose-6-phosphate + ADP`, `phosphocreatine`, `creatine`, `pH 7`) is flagged in `docs/learn-world-recurring-problems.md` #4 as out-of-scope/unfamiliar for Teeter (salt-pond equilibrium). However, `verify-teeter.mjs` explicitly tests `ATP drives glucose-6-phosphate: -16.70 ≈ -16.7` and `q8-free.js` `COUPLE` data! To avoid breaking `curriculum.js` / `verify-teeter.mjs` without owner sign-off, keep the AP CED 9.7 coupled-reaction mechanic and add plain one-clause glosses on the briefing/plaque (`ATP/ADP = cell energy carriers`, `Pi = phosphate`, `glucose = simple sugar` — wait, no `"simple"`! Use `"a sugar"`). Flag for owner if they want to swap to an inorganic coupled reaction later.
  - `q1-both` s1, s4: `PAN_STEP = 10`, requires 10 clicks of Run (100 s) to settle! Check `pans-read.js` `PAN_STEP` / `PAN_TICKS` — reduce click busywork if safe, or check if `verify-teeter.mjs` expects 10 runs (`runs('pan', 10)`). Let's check `verify-teeter.mjs` before changing `PAN_STEP`.

### Phase 2: Evidence Integrity, Predict–Test Loop & Feedback (#5–#8)

- **#5 Predict–Test loop & `"Watch first"`:**
  - Predict stages (`q1-both` s2, `q2-k` s1, `q3-q` s2, `q4-properties` s2, `q5-ice` s3, `q6-lean` s3, `q7-dissolve` s4, `q8-free` s1):
    - Remove concept-spoiling hints on predict stages (e.g., `q1-both` s2 hint 3, `q4-properties` s2 hint 2/3, `q5-ice` s3 hint 3 `"A K far below 1 means very little reactant turns into product."` — outright spoils the prediction!).
    - Ensure `reward` on predict stages does not duplicate `"Prediction"` (`title: 'Prediction Logged'` or clean non-redundant text).
- **#6 Honest, complete bench evidence:**
  - `q2-k` s6 (`s6-large`): `check` does not require pressing `Settle` before submitting (student can pick Vessel 2 without ever settling). Require `vslRead(state.table, 'pans').settled`!
  - `q2-k` s6 (`s6-large`): Reward quotes `its K is 2.0 × 10⁵`, even though `showK` is false on s6 — either omit the unprinted K or show K after settling.
  - `q3-q` s5 (`s7-equal-pressures`): `check` does not require placing/running a mixture in the test vessel, AND miss message calls `ranText('n2o4', c)` describing a run the student never performed! Fix miss message to only describe a run if `tv` actually ran that card, and require using the vessel or checking Q.
  - `q5-ice` s1 (`s1-board`), s5 (`s5-fair`): `check` allows passing without pressing `Settle` on the vessels. Require settling (or check `SOLUTIONS` — `SOLUTIONS` already settles!).
  - `q6-lean` s1 (`s1-add`), s2 (`s2-squeeze`), s4 (`s4-argon`), s7 (`s7-take`): `check` allows passing without ever touching the supply/piston or pressing `Run` if the right answer is guessed first! (Notice `if (v === 2) return { ok: true };` comes *before* `if (!r.changed)` and `if (r.t === 0)`!). Move the `if (!r.changed)` and `if (r.t === 0)` checks BEFORE `if (v === right)` (just like `boss-tipper` p4 already does for `!r.changed`!).
  - `q6-lean` s5 (`s5-heat`), s6 (`s6-powder`): Same bug — `if (v === 2) return { ok: true }` comes before checking whether the vessels were heated/run! Move instrument-use check before acceptance (and verify `SOLUTIONS` already operates the instruments — yes, `SOLUTIONS` already does!).
  - `q8-free` s2 (`s2-sign`), s5 (`s5-cold`): Same — `SOLUTIONS` runs the vessels/beaker, so ensure miss messages never quote unperformed runs.
- **#7 Remove giveaways & bypasses:**
  - `q4-properties` s3 (`s3-double`) & s4 (`s5-add`): Currently `check()` accepts the right answer without gating (already fixed from the 11-23 playtest!), AND `SOLUTIONS` uses the K reader. Good!
  - `q6-lean` s1, s2, s4, s5, s6, s7 & `q2-k` s6 & `q5-ice` s5: Fixed under #6 above so instruments cannot be bypassed.
- **#8 Miss messages, hints & briefings:**
  - **How-to Hint 1** (telling student which button to click instead of where to look):
    - `q1-both` s2, s4; `q2-k` s1, s2, s3, s4, s6; `q3-q` s1, s2, s3, s4, s5, s6; `q4-properties` s1, s2, s3, s4; `q5-ice` s1, s2, s3, s4, s5, s6; `q6-lean` s1, s2, s3, s4, s5, s6, s7, s8; `q7-dissolve` s1, s2, s3, s4, s5, s6, s7; `q8-free` s1, s2, s3, s4, s5, s6, s7; `boss-tipper` p1, p2, p3, p4, p5.
    - Rewrite every Hint 1 across `unit08` to be **where to look** (not mechanical button clicks), Hint 2 **what to compare**, Hint 3 **how to reason** (never the answer).
  - **Answer-leaking miss messages:**
    - `q6-lean` s8 (`s8-shift`): Miss message says `so the vessel shifts toward NH₃ / away from NH₃ / neither way` — outright tells the student the exact answer bin! Rewrite to report only `Q vs K` without naming the destination bin.
    - `q7-dissolve` s2 (`s2-expression`): Miss message says `(set its power to 0)` and `so its exponent should be ${p.power}` — directly leaks the exact answer! Rewrite to point to the beaker's meters / equation without stating the exact number.
    - `q7-dissolve` s7 (`s7-mix`): Miss message says `so no solid forms` (fine, explains why their choice was wrong).

### Phase 3: Copy, Naming, Story, Debriefs & Explainers (#9–#10)

- **#9 Plain, human, consistent copy:**
  - US spelling fixes (`colour` → `color`, `litre` → `liter`) across `q1-both.js`, `q7-dissolve.js`, `glossary/teeter.js`, `pans-tour*.js`, `story-scenes-teeter*.js`.
  - Check for any remaining `"simple"`, `"easy"`, `"simplest"`, `"pan"`/`"rig"`/`"squeeze"` in student-facing copy (`story-scenes-teeter-q6.js` has `'squeezed from 1 L to 0.5 L'`; `story-scenes-teeter-q7.js` has `'units away now'`).
- **#10 Story, Case Pins, Debriefs & Explainers:**
  - `src/ui/story-scenes-teeter-q7.js`: Beats 3 and 4 are **SWAPPED** relative to `quest-story.js` (`common` vs `rank`)! Fix beat order so Beat 3 (`0.5–0.76`) shows `rank` (`Ag₂CrO₄ vs AgCl`) and Beat 4 (`0.76–1.0`) shows `common` (`AgCl` with chloride), matching `quest-story.js`! Also format numbers as `1.3 × 10⁻⁵` (Unicode superscripts) instead of `1.3e−5`, and change `units away now` → `ions dissolved now`.
  - `src/ui/story-scenes-teeter-q8.js`: Beat 3 (`0.52–0.76`) draws `warm()` (`N₂O₄` temperature line, never taught in `q8-free`) while `quest-story.js` Beat 3 talks about **salt dissolving while cooling water (`ΔG = ΔH − TΔS`)**! Replace Beat 3's painter with the salt-dissolving `ΔH` vs `TΔS` visual that matches `quest-story.js` and stages 4–5!
  - `src/ui/story-scenes-teeter-q6.js`: Change `'squeezed from 1 L to 0.5 L'` → `'compressed from 1 L to 0.5 L'`. In Beat 4 (`0.72–1.0`), `quest-story.js` covers both heating (K changes) and taking NH₃ out (Q drops below K, keeps making more) — split Beat 4 (`0.72–0.86` heated, `0.86–1.0` taking NH₃ out) so the Case Pin shows the drain pump removing NH₃!
  - `src/ui/story-scenes-teeter-boss.js`: Beat 1 shows `'2 A ⇌ B on the Tipper\'s beam'` with `A`/`B` — update to `2 NO₂ ⇌ N₂O₄` or `butane ⇌ isobutane`? Wait: `A2B` has `K = 1.2`; updating the display labels from `A`/`B` to `Reactant`/`Product` (or keeping real reaction `2 NO₂ ⇌ N₂O₄`) makes it consistent with the bench. Also `story-scenes-teeter-q5.js` line 57: clarify `'the 5% dashed line'`.
  - `src/ui/story-scenes-teeter.js`: Line 92 `colour` → `color`.

### Phase 4: Tabletop Layout, Controls, Tours & State Bugs (#11–#14)

- **#11 Overlaps & sizing bugs:**
  - `pans-pan.js` lines 132–133: Add `maxW` to `aLab` and `bLab` curve legend text so `Butane` and `Isobutane` never overlap on narrow `w: 44` vessels (`boss-tipper` p1).
  - `pans-3d.js` line 77: `rgba(16,15,12,0.78)` triggers `THREE.Color` warning because `THREE.Color.set()` doesn't accept `rgba(...)` — parse/strip alpha in `colorOf()` so console stays clean!
  - `q3-q.js` s3 (`s3-runs-back`) `wayDial` and s5 (`s7-equal-pressures`) `selectorFixture`: Missing `list: true`, so options are hidden until the dial is scrubbed! Add `list: true` to both.
  - `q3-q.js` s6 (`s8-sealed`): Mixture cards (`RECT_MIX` `hw: 11, hh: 8` → `22×16`) are taller than slots (`{ w: 42, h: 14 }`)! Enlarge slot `h` to `18` (and adjust `y` spacing) so cards sit inside slots without covering labels.
  - `q1-both.js` s6 (`s7-arrows`): Arrow cards (`RECT_ARW` `hw: 15, hh: 6.5` → `30×13`) are taller than slots (`{ w: 32, h: 10 }`)! Enlarge slot `h` to `14` (and `table.h` to `72` if needed) so cards fit cleanly.
- **#12 Dials, camera tilt, keys & tap targets:**
  - `q3-q.js` s3 & s5: Adding `list: true` makes all dial options visible and directly clickable.
  - Check `pans-beaker.js` `kspFormFixture` (`s2-expression`): `rowPitch: 9.5`, `tickLabels: true` — already clean.
- **#13 Tours:**
  - `pans-tour-min.js`: Fix UK spelling (`colour` → `color`).
  - `pans-tour-min.js`: Check `pans:note` (`'Drag one card to the slot.'`), `pans:arw`, `pans:ktile` — keep compatible with `verify-teaching-teeter.mjs` (`Tour: 23 steps, each at most 16 words and each with a demonstration that plays`).
  - Verify `q1-both` s5/s6 and `q3-q` s1/s4/s5 tour demos don't spoil the active stage's answer (demos in `pans-tour-min.js` are canned mini-films in the tour box, not live drops onto the active bench — confirmed!).
- **#14 Softlocks & state bugs:**
  - `frame.js` already calls `this.closeTour?.()` on stage change (lines 782, 1354, 1834).
  - Verify `verify:learn`, `verify:table`, `verify:bench` pass cleanly for all 56 Teeter stages.

### Phase 5: 3D Visuals, World Polish & Boss Encounter (#15–#17)

- **#15 3D molecules & particle animations:**
  - `pans-3d.js`: Fix `rgba(...)` color parsing in `colorOf()` (eliminates `THREE.Color: Alpha component of rgba(...) will be ignored` warning).
  - `pans-beaker.js`: Already has `flat3d: true` so no giant translucent slabs rise over beaker titles.
- **#16 World z-fighting, cameras & guest reload:**
  - `buildLandingPad` in `ember/plant.js` (used by `teeter/plant.js`): Already has `polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2` and `deckTop = field.PAD_TOP + 0.06`.
  - `unit08-equilibrium.js` Sites list stage counts: Verify all 9 quests' `stageCount` match `STAGES.length` (`6, 7, 6, 4, 6, 8, 7, 7, 5` — all match!).
- **#17 Boss encounter (`boss-tipper.js`):**
  - `boss-hud.js` already uses `PHASES` lamps and `INTEGRITY` pips (no raw HP numbers).
  - `boss-tipper.js` p1–p5: Rewrite Hint 1 on all 5 phases to be **where to look** (not how-to button clicks); fix `Butane`/`Isobutane` label overlap on p1 (`pans-pan.js`); ensure p1–p5 rewards are ≤ 40 words and clean.

---

## Completion & Verification Summary

All actionable items for Teeter (`unit08`) across #1–#17 were fixed (or confirmed already resolved in prior passes).

### Files Modified
- `src/learn/quests/unit08/q1-both.js`
- `src/learn/quests/unit08/q2-k.js`
- `src/learn/quests/unit08/q3-q.js`
- `src/learn/quests/unit08/q4-properties.js`
- `src/learn/quests/unit08/q5-ice.js`
- `src/learn/quests/unit08/q6-lean.js`
- `src/learn/quests/unit08/q7-dissolve.js`
- `src/learn/quests/unit08/q8-free.js`
- `src/learn/quests/unit08/boss-tipper.js`
- `src/learn/glossary/teeter.js`
- `src/learn/table/kits/pans-pan.js`
- `src/learn/table/kits/pans-3d.js`
- `src/learn/table/kits/pans-tour-min.js`
- `src/ui/story-scenes-teeter.js`
- `src/ui/story-scenes-teeter-q5.js`
- `src/ui/story-scenes-teeter-q6.js`
- `src/ui/story-scenes-teeter-q7.js`
- `src/ui/story-scenes-teeter-q8.js`

### Verification Results
- `npm run verify:teeter` — **TEETER OK** (0 failures; 423 draws / 471k triangles)
- `node tools/verify-teaching-teeter.mjs` — **TEACHING (TEETER) OK** (0 failures, 0 reading-load overages, 0 `THREE.Color` warnings, 55/56 mechanism views)
- `npm run verify:learn` — **All 9 `unit08` quests PASS** (only failure repo-wide is pre-existing `unit07/q9-hsab` stage 1)
- `npm run verify:table` — **All 56 `unit08` stages PASS** (drag, two-tap, layout ratchet; only failure repo-wide is pre-existing `unit07/q9-hsab` stage 1)
- `npm run verify:bench` — **All 56 `unit08` stages + `boss-tipper` PASS** across 7 viewports (only failure repo-wide is pre-existing `unit07/q9-hsab` stage 1)
- `npm run verify:story` — **STORY INTEGRITY OK** (all 113 story animations paint cleanly)
- `npm run verify:docs` — **DOCS OK**
- `npm run verify:normals` — **All normal-map checks pass**
- `npm run build` — **✓ built in 9.22s** (`dist/art` backed up before build and restored afterward)

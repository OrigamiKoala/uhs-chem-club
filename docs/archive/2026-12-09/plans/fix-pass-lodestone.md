# Lodestone (`unit12`) — Comprehensive Fix Pass Audit & Results

Audited and fixed against all 17 recurring problems in `docs/learn-world-recurring-problems.md`, the 2026-11-26 playtest (`docs/feedback-2026-11-26-playtest-lodestone.md`), and the current codebase (`src/learn/quests/unit12/`, `src/learn/table/kits/lode*.js`, `src/learn/engine/lodedata.js`, `src/learn/glossary/lodestone.js`, `src/story/quest-story.js`, `src/ui/story-scenes-lodestone.js`, `src/learn/bank/unit12.json`, `src/three/lodestone*`).

---

## Checklist Status (#1–#17)

### #1. Pedagogy — Rules stated without explaining "why"; intuitive discovery skipped
- [x] `q1-dblock` s1 briefing: added explicit reminder that `4s` sits lower in energy than `3d` in a neutral atom.
- [x] `q1-dblock` s5 (`s5-co3`): glossed Roman numeral oxidation-state notation (`cobalt(III), Co³⁺ (the Roman numeral III means +3)`) on first contact.
- [x] `q2-charges` s1 briefing: bridged the opening question card (whether one metal can form both `+2` and `+3`) directly to ionization energy.
- [x] `q5-colour` s2 briefing: bridged from the color wheel (s1) to *why* six ligands splitting the five `3d` orbitals creates the color-absorbing energy gap.

### #2. Scientific inaccuracies and flawed physical models
- [x] `boss-coil` DEBRIEF (`src/learn/quests/unit12/boss-coil.js`): removed unsupported `"A decoded relay chip from the Coil points straight to Cinder Halo."` claim so it strictly matches bench evidence and `quest-story.js`.
- [x] Verified numerical consistency across `lodedata.js`, quests, debriefs, and `story-scenes-lodestone.js` (`199 kJ/mol` at 600 nm, `3,248` vs `2,957 kJ/mol`, `d⁰`/`d¹⁰` colorless).

### #3. Vocabulary, notation, primers & math
- [x] Glossed Roman numerals (`(III)` = `+3`) in `q1-dblock` s5 before `q3-complex`/`q5-colour`/`q6-spin`.
- [x] `q5-colour` s6: referenced the built-in scientific calculator in the briefing and verified proper Unicode superscripts/subscripts (`10⁻³⁴`, `10⁸`, `10⁻⁹`, `10²³`, `Nₐ`).

### #4. Stage repetition, click-busywork & out-of-scope stages
- [x] `lode-shell.js` (`iestrip`): sped up electron-removal animations (`0.16 s` glide / `0.14 s` bar growth) so multi-step removals in `q2-charges` s2 and `boss-coil` p2 are snappy.
- [x] `q2-charges` s1 (`Ca`): changed strip from `n: 8, scale: 20000` to `n: 4, scale: 7500` so bars 1 (590) and 2 (1,145) are clearly visible and students don't over-click past the jump.

### #5. Predict–Test loop & `"Watch first"` clutter
- [x] `lode-lead.js` & `q1`–`q6` predict stages: removed `"Watch first"` titles and replaced with descriptive setup titles (`Neutral iron`, `Neighboring ions`, `A covalent bond`, `Rotating a square`, `Two metals in water`, `Five equal orbitals`).
- [x] `lode-tour.js`: set `'lode:lodelead': null` so predict stages no longer auto-open a `"Watch first"` tour popup.
- [x] `q2-charges` s4, `q3-complex` s3, `q5-colour` s5, `q6-spin` s3: updated rewards to dynamically confirm whether the student's actual stored prediction matched (`matching your prediction`) or differed (`not ...`), consistent with `q1` s4 and `q4` s4.

### #6. Honest, complete bench evidence
- [x] `q2-charges` s1: rescaled calcium strip (`n: 4, scale: 7500`) so bars 1 and 2 are visibly legible and distinguishable.
- [x] Confirmed `q6-spin` s5 & s6 have no fighting gates on the magnet balance.

### #7. Remove giveaways & bypasses
- [x] `q2-charges` s5 (`s5-transition`): rewrote miss message so it directs students to inspect the metal on `"Load an atom"` instead of leaking untested `3d` ion electron counts.
- [x] `q6-spin` s4 (`s4-counts`): rewrote miss messages so they direct students to test that `d` count at Narrow and Wide gaps on the ladder instead of leaking exact unpaired counts.
- [x] `q6-spin` s6 (`s6-cobalt`): gated miss message on whether the vial was actually tested (`card.props.pull == null`) so untested samples never leak results.
- [x] `q6-spin` s7 (`s7-sealed`): rewrote miss messages to point students back to the ladder and magnet balance instead of leaking exact unpaired counts for every option card.

### #8. Miss messages, hints & briefings
- [x] Rewrote Hint 1 across `q1` s6, `q2` s5/s6, `q3` s3, `q4` s1/s2/s4/s5/s6, `q5` s1/s2/s7, `q6` s1/s4/s5/s6/s7, and `boss-coil` p2/p5 from mechanical button how-tos to "where to look / what to observe".
- [x] Verified `q5-colour` s2 briefing stays within the 2-sentence limit.

### #9. Plain, human, consistent copy
- [x] Standardized **US spelling** (`color`, `colored`, `colorless`, `colors`, `meters`, `neighbors`) across all user-facing strings in `unit12-transition-metals.js`, `q1`–`q6`, `boss-coil`, `lode-*.js`, `lodedata.js`, `glossary/lodestone.js`, `quest-story.js`, `story-scenes-lodestone.js`, and `bank/unit12.json` (preserving internal IDs like `q5-colour` and `tray:coloured`).
- [x] Removed banned word `"simply"` in `q3-complex` s1 (`'The two liquids just mix'`) and `"easily"` in `q2-charges` s1 reward / `quest-story.js`.
- [x] Replaced awkward labels: `'Charge of the whole:'` → `'Overall charge:'` (`lode-cplx.js`), `'light that got through, by colour'` → `'Light passing through'`, `'photon energy of each colour'` → `'Photon energy by color'`, `'light is taken out'` → `'light is absorbed'` (`lode-light.js`).

### #10. Story, Case Pins, Debriefs & Explainers
- [x] `boss-coil.js` DEBRIEF: removed unsupported Cinder Halo relay-chip claim.
- [x] `src/ui/story-scenes-lodestone.js`: stripped sentence-length text from inside all 7 explainer animations (keeping only minimal essential labels such as `4s`, `3d`, `90°`, `cis`, `trans`, ion symbols, and axis numbers); added animated electron jump in `colour` slide 2 and animated paired electron lifting away in `charges` slide 3.
- [x] `src/story/quest-story.js`: standardized US spelling in all `unit12/*` debriefs and Case Pins.

### #11. Tabletop layout, overlaps & sizing bugs
- [x] Fixed **critical negative-span bug** in `lode-light.js` (`dsplitFixture` & `dsGeom`): with 2 visible dials (`q6-spin` s4 and s7), `top` (25.9) + two rows of boxes exceeded `bottom` (32), producing a negative energy scale `k` that flipped and overlapped the upper and lower orbital boxes. Compacted dial spacing (`top: 9.0, rowPitch: 7.4`), compacted box height (`bh: 3.8` when `nDials >= 2`), and clamped `span >= 2.5` and `k >= 0.012`.
- [x] Adjusted `q6-spin` s4 tray vertical placement (`y: 52`) so all tray labels stay wholly inside the table bounds.
- [x] Prefixed answer slot labels with `Answer:` on `q1` s6, `q2` s6, `q5` s8, `q6` s1/s6/s7, and `boss-coil` p2/p5.

### #12. Dials, camera tilt, keys & tap targets
- [x] Confirmed `iestrip` gap tap zones, `lchoiceFixture` direct-tap rows/lists, and `dsplit` box tap zones pass all 7-viewport pointer and ≥28 px piece checks (`verify:bench`).

### #13. Tours
- [x] Removed `'lode:lodelead'` (`"Watch first"` / drag-card-to-slot) tour step in `lode-tour.js`.
- [x] Updated all remaining `lode-tour.js` instrument steps to US spelling and verified exact label parity.

### #14. Softlocks & state bugs
- [x] Confirmed `boss-coil` p3 (`entry: { id: 'charge', ... }`), `q6-spin` s5/s6 (no fighting gates), and `q4-shapes` s4/s5 (`need` composition check) all pass end-to-end in `verify:table` and `verify:bench`.

### #15. 3D molecules & honest particle animations
- [x] Confirmed `solid-claims.js` lifts `lode:beaker`, `lode:cplx`, `lode:cfield`, and `lode:lodelead` into 3D solids at 3D On and strips 2D circles underneath (`verify:solids`: 44 balls across first sightings).

### #16. World z-fighting, cameras & guest reload
- [x] Verified `lodestone/plant.js` uses shared `buildLandingPad` with `polygonOffset` and raised deck (+0.06 m), and `verify:lodestone` passes all 174-mesh overlap, floor, roof, approach, and walkability checks.

### #17. Boss encounter (`boss-coil.js`)
- [x] Cleaned US spelling, Hint 1s, answer slot labels, and removed unsupported Cinder Halo claim from DEBRIEF; verified all 5 phases pass `verify:learn`, `verify:table`, and `verify:bench`.

---

## Verification Results

All checks passed with exit code `0`:
- `npm run verify:lodestone` → `LODESTONE OK` (174 meshes, 0 overlaps, all 6 alcoves & Coil ground walkable)
- `npm run verify:learn` → `LEARN TRACK OK` (all 7 `unit12` quests + 14 bank problems + 1 worked problem)
- `npm run verify:table` → `TABLETOP OK` (all 46 `unit12` stages solved by script, drag, two taps, and drawn tabletop gestures; layout audit clean)
- `npm run verify:bench` → `BENCHES OK` (all 46 `unit12` stages verified across 7 viewports with ≥28 px pieces)
- `npm run verify:story` → `STORY INTEGRITY OK`
- `npm run verify:docs` → `DOCS OK`
- `npm run verify:normals` → exit `0`
- `npm run verify:solids` → `All solids checks passed` (`unit12`: 4 kinds, 44 balls)
- `npm run build` → clean production build (`dist/art` preserved)

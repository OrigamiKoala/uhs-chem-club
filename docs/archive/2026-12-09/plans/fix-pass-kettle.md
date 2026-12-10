# Fix Pass Audit & Results — Kettle (`unit07`, Stoichiometry and Reactions)

Completed fix pass on `unit07` (`q2-names`, `q3-change`, `q4-balance`, `q5-ionic`, `q6-stoich`, `q7-titrate`, `q8-kinds`, `q9-hsab`, `boss-golem`), its table kits (`pot-*.js`), debriefs (`src/story/quest-story.js`, `src/ui/story-scenes-kettle*.js`), glossary (`src/learn/glossary/kettle.js`), and 3D world (`src/three/kettle.js`, `src/three/kettle/`) against all 17 recurring problems in `docs/learn-world-recurring-problems.md`.

---

## Status by Recurring Problem (#1–#17)

### #1. Pedagogy — Explain the "why"; intuitive discovery
- [x] `q2-names.js` `s1-predict`: Removed rule spoiler (`whose charges cancel to zero`) from the auto-opened briefing so students predict first and discover charge cancellation in `s2-group`.
- [x] `q4-balance.js` `s6-propane`: Replaced discouraging `"easiest"` in reward with why balancing oxygen last works (`keeps the other counts unchanged`).
- [x] `q7-titrate.js`, `q9-hsab.js`: Verified smooth concept progression and non-overgeneralized bonding explanations.

### #2. Scientific inaccuracies and flawed physical models
- [x] Verified `q3-change.js` (`s7-same`), `q7-titrate.js` (`s4-unknown`, `s5-sulfuric` endpoint vs equivalence point), and `q9-hsab.js` (`s3-bonds`, `s6-selective`) against real chemistry.

### #3. Vocabulary, notation, primers & math
- [x] Verified `src/learn/glossary/kettle.js` `NEEDS` attaches matching primers (`['mole']` / `['mole', 'ratio']` on `q6-stoich`; `['amount']` / `['amount', 'ratio']` on `q7-titrate`).
- [x] Verified `src/learn/engine/frame.js` provides the scientific calculator on every stage wired to `this.el.entry`.
- [x] Verified proper Unicode subscripts/superscripts across Kettle user-facing strings.

### #4. Repetition, busywork & out-of-scope stages
- [x] Preserved all stage counts (`stageCount` across 9 quests = 65 Kettle stages, 773 total in `PRODUCT.md` verified by `verify:docs`).

### #5. Predict–Test loop & `"Watch first"` clutter
- [x] `q2-names.js` `s1-predict`, `q4-balance.js` `s2-predict`, `q6-stoich.js` `s1-predict`, `q7-titrate.js` `s1-predict`, `q9-hsab.js` `s4-predict`: Rewrote predict hints so none spoil the calculation or concept (`frame.js` also hides the Hint button on predict stages).
- [x] `q4-balance.js` `s3-agree`: Replaced `"Your guess held."` and added dynamic handling for all three guesses (`chg`, `front`, `add`).
- [x] `q5-ionic.js` `s6-rules`, `q6-stoich.js` `s2-grams`, `q8-kinds.js` `s8-sort`: Added dynamic prediction comparison in each test stage's reward.
- [x] `q8-kinds.js` `s7-predict`: Rebalanced `GUESS` card phrasing so the correct choice no longer stands out by omitting `"Only"`.
- [x] `q9-hsab.js` `s5-test-sulfide`: Fixed prompt and reward to dynamically display ALL four stored predictions (`ag`, `ca`, `both`, `neither`) instead of only `ag`.
- [x] Confirmed zero `"Watch first"` cards in Kettle.

### #6. Honest, complete bench evidence
- [x] **Critical fix in `src/learn/table/kits/pot-hsab.js` (`runProbe`, line 101):** `runProbe` returned `x: r.data?.polarizability` (`'low'`/`'high'`, a string), causing the tabletop reducer to reject every probe run so `q9-hsab` Stage 1's cloud probe NEVER recorded a test or animated the stretching cloud! Fixed to `x: r.data?.radius || 0` (finite number). Now every ion test records cleanly and `paintProbe` visibly stretches soft ions into ellipses with a dashed original-circle reference.
- [x] Verified `pot-change.js`, `pot-reactor.js`, `pot-titrate.js`, `pot-ionic.js`, `pot-balance.js`, `pot-kinds.js` derive all readouts from single simulation sources.

### #7. Remove giveaways & bypasses (require using the instrument)
- [x] `q2-names.js` `s5-dissolve`, `s6-prefix`, `s8-sealed`: Require running the particle view (`win`) before accepting.
- [x] `q3-change.js` `s1-new`, `s4-open`, `s5-lighter`, `s6-sealed`: Require running the reaction vessel (and all jars / sealed burn) before accepting.
- [x] `q6-stoich.js` `s2-grams`, `s3-moles`, `s4-gramsgrams`, `s6-excess`, `s7-gas`, `s8-yield`: Require running the reaction vessel/furnace before accepting typed answers.
- [x] `q7-titrate.js` `s4-unknown`, `s5-sulfuric`: Require titrating the flask before accepting typed concentration.
- [x] `q8-kinds.js` `s1-pieces`, `s2-gases`, `s3-burn`, `s4-proton`, `s5-electrons`: Require running the particle view / gas tester / burner before accepting.
- [x] `q9-hsab.js` `s1-probe`, `s2-pairs`: Require testing all four ions in the cloud probe (`s1`) and mixing both reagents in the wells (`s2`) before accepting.
- [x] `boss-golem.js` `phase2`, `phase4`, `phase5`: Require running the particle view (`phase2`) or furnace (`phase4`, `phase5`) before accepting.

### #8. Miss messages, hints & briefings
- [x] `q2-names.js` `s5-dissolve`, `s7-acid`: Removed exact-answer leaks from miss messages.
- [x] `q3-change.js` `shown()`, `s1-new`, `s2-lamp`, `s5-lighter`, `s7-same`: Removed verdict leaks (`so it is a chemical/physical change`) and prevented quoting unperformed tests.
- [x] `q7-titrate.js` `s6-endpoint`: Rewrote leaking miss message (`H⁺ was still left`) to direct attention to comparing the color-change reading with the particle view.
- [x] `q8-kinds.js` `s4-proton`, `s6-numbers`, `s8-sort`: Removed tray/kind answer leaks from miss messages, removed Vessel E leak from `s4` Hint 3, and replaced how-to `s6` Hint 1 with where to look.
- [x] `q9-hsab.js` `s1-probe`, `s2-pairs`, `s6-selective`: Stopped quoting unperformed probe/well tests in miss messages, narrowed miss feedback to one ion/pair, and removed exact answer leak from `s6` Hint 3.
- [x] `boss-golem.js` `phase2`: Replaced how-to Hint 1 with where to look.

### #9. Copy, naming, US spelling & clutter removal
- [x] Standardized US spelling across Kettle: `q6-stoich.js` (`liters`), `q7-titrate.js` (`Color`, `color`, `colorless`, `liter`, `liters`), `pot-titrate.js` (canvas displays `colorless`), `pot-change.js` (`New color`), `src/story/quest-story.js` (`stenciled`).
- [x] Replaced euphemisms (`pot`, `pan`, `crate`) in user-facing strings: `pot-change.js` (`vessel`), `pot-reactor.js` (`vessel`, `balance`), `pot-names.js` (`sample`), `src/ui/story-scenes-kettle-q3.js` (`vessel`).
- [x] `q4-balance.js` `s6-propane`: Removed banned word `"easiest"`.
- [x] `boss-golem.js` `phase3`: Removed mechanical how-to parenthetical from prompt.

### #10. Story, Case Pins, Debriefs & Explainers
- [x] Verified all 9 Kettle entries in `src/story/quest-story.js` and `src/ui/story-scenes-kettle*.js` via `verify:story` (all 113 story animations paint cleanly at every line).

### #11–#12. Tabletop layout, overlaps, dials, keys & tap targets
- [x] Verified via `verify:table` and `verify:bench` (all 773 table stages pass drag, two-tap, layout ratchet, and hit-test checks).

### #13. Tours
- [x] `pot-change.js` & `pot-names.js`: Removed redundant duplicate piece tour steps (`cjar: null`, `'pot:crate': null`) that repeated the fixture's own tour step.

### #14. Softlocks & state bugs
- [x] Verified end-to-end solvability, Undo, Start Over, and miss handling via `verify:learn`, `verify:table`, and `verify:bench`.

### #15–#16. 3D visuals, z-fighting, cameras & world polish
- [x] Verified `buildLandingPad` (`src/three/ember/plant.js`, used by Kettle) uses `polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2` and raised `deckTop = field.PAD_TOP + 0.06`.
- [x] Verified `verify:kettle` (270 meshes, zero overlaps, 17 rooms, 8 benches, walkable paths, lamps, camera clearance) and `verify:normals`.

### #17. Boss encounter (`boss-golem.js` + `boss-hud.js`)
- [x] Confirmed `boss-hud.js` uses `PHASES` lamps and `INTEGRITY` pips (no HP damage numbers).
- [x] Fixed instrument bypasses (phases 2, 4, 5), prompt how-to clutter (phase 3), and Hint 1 (phase 2) in `boss-golem.js`.

---

## Verification Results

All checks passed with exit code 0:
- `npm run verify:kettle` → `KETTLE OK`
- `npm run verify:learn` → `LEARN TRACK OK`
- `npm run verify:table` → `TABLETOP OK`
- `npm run verify:bench` → `BENCHES OK` (773 real table stages checked, 6726 presses took hold, `boss-golem` clear at 7 viewports)
- `npm run verify:story` → `STORY INTEGRITY OK`
- `npm run verify:docs` → `DOCS OK`
- `npm run verify:normals` → `All normal-map checks pass.`
- `npm run build` → `✓ built in 7.57s` (`public/art` preserved in `dist/art`)

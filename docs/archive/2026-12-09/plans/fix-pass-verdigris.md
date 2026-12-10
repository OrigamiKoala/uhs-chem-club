# Fix Pass Audit & Progress — Verdigris (`unit09`)

Date: 2026-11-29
Scope: `src/learn/quests/unit09/` (`q1-handover` through `q8-capacity`, `boss-leach`), `src/learn/table/kits/ph*.js`, `src/learn/glossary/verdigris.js`, `src/story/quest-story.js` (`unit09/*`), `src/ui/story-scenes-verdigris*.js`, `src/three/verdigris.js` & `src/three/verdigris/`.

## Phase 0 Audit Against the 17 Recurring Problems

| # | Problem | Status | Concrete Hits in Verdigris |
|---|---|---|---|
| 1 | Rules without "why" | Pending | `q2-scale` s3 briefing omits why log bridges powers of 10; `q3-weak` s5 briefing omits why `[H₃O⁺] = [CH₃COO⁻]`; `q5-salts` s7 briefing uses broken `intro:` key (never displays); `q7-buffer` s6 briefing uses broken `intro:`/`worked:` key. |
| 2 | Scientific inaccuracies | Pending | `quest-story.js` `q6-titrate` beat 3 equates halfway pH (`4.75`/`3.75`) directly to `pKa` (`4.74`/`3.74`) without noting they match within 0.01. All `phdata.js` calculations verified exact. |
| 3 | Jargon, notation, primers, math | Pending | Plain-text exponents `10^0.36`, `10^(−pH)`, `10^(−pKa)` in `q2`, `q6`, `q7`, `boss-leach`; UK `litre`/`colour` in `glossary/verdigris.js` and `primers.js`; attach `log` primer to `q3-weak:3` and `log`/`ratio` to `q5-salts:7` in `glossary/verdigris.js`. |
| 4 | Repetition, busywork, scope | Pending | `q6-titrate` s4 (`s4-half`) uses 5/1/0.1 mL pour steps requiring 9 clicks + 2 dial switches to hit `12.5 mL` — change to `5 mL / 2.5 mL / 1 mL`. `q1` s7 already marked `(Extra)`. |
| 5 | Predict–Test loop & `"Watch first"` | Pending | All 8 predict stages (`q1` s2, `q2` s7, `q3` s1, `q4` s1, `q5` s2, `q6` s2, `q7` s1, `q8` s1) have concept-spoiling hints and bare `"Prediction"` titles; `q3` s1 lead-in loops HCl ionization. Dynamic `recall(QUEST_KEY)` already wired on all 8 test stages; no `"Watch first"` cards. |
| 6 | Bench evidence integrity | Pending | `q6` s4 12.5 mL pour step too coarse; multiple stages (`q1` s1/s3/s5/s7, `q2` s3/s5/s6/s8, `q3` s2/s3, `q5` s5, `q6` s3/s4/s5, `q7` s2/s3/s4/s7, `q8` s2/s4/s6/s7, `boss-leach` p1/p3/p4) quote unperformed measurements on miss if student hasn't operated the instrument yet. |
| 7 | Giveaways & bypasses | Pending | Stages where `SOLUTIONS` uses an instrument (`q1` s1/s3/s5/s7, `q2` s8, `q6` s3/s4/s5, `q7` s2/s3/s4/s7, `q8` s4/s6, `boss-leach` p1/p4) allow submitting or trigger unperformed-reading misses without operating the bench. |
| 8 | Misses, hints & briefings | Pending | Nearly all Hint 1s across all 9 files are mechanical how-to instructions (`"Press Pour..."`, `"Drag a card..."`, `"Put the pH meter..."`) instead of "where to look". `q5` s7 and `q7` s6 briefings broken (`intro:` instead of `body:`, `q7` s6 has copy-paste worked twin). |
| 9 | Euphemisms, copy, US spelling | Pending | Banned word `"simply"` in `q2-scale.js` s2 reward; UK spelling (`colour`, `litre`, `neighbour`, `labelled`/`Unlabelled`) across `q4-structure.js`, `q6-titrate.js`, `q8-capacity.js`, `boss-leach.js`, `ph-strip.js`, `glossary/verdigris.js`, `primers.js`, `quest-story.js`. |
| 10 | Story, Case Pins, Debriefs, Explainers | Pending | `quest-story.js` `boss-leach` beat 4 has UK `colour`; `q6-titrate` beat 3 has `4.75`/`3.75` vs `4.74`/`3.74`. `story-scenes-verdigris-q1q2.js` already aligned with beats. |
| 11 | Tabletop layout & overlaps | Pending | Answer slots labeled `'My answer'` / `'My indicator'` instead of `'Answer'` (`q2` s1/s6, `q3` s6, `q6` s5, `boss-leach` p4). Recent commits already fixed `ph-buffer.js` dial pitch, `ph-scale.js` `twoMeters`, `ph-mix.js` seat placement, `ph-strip.js` alignment. |
| 12 | Dials, camera tilt, keys, targets | Pending | `q6-titrate` s1 `markStep` is 0.5 mL (fiddly for whole-mL target 25 mL — change to 1 mL). `q6-titrate` s4 pour steps (`5 / 2.5 / 1 mL`). `selectorFixture` in `ph.js` already uses `{ list: true }`. |
| 13 | Broken/spoiler/repetitive tours | Pending | **Tour spoiler in `ph-transfer.js`:** `demo` animates the exact `p.goal` proton move! Pure predict stages auto-open `"Drag a card to its place"` tours (`noTour: true` needed on predict stages). |
| 14 | Softlocks & state bugs | Verified OK | `POUR_T0` prevents un-pour on drag; `keepNames: true` prevents tray label spoiler; `lensOnMeter: true` hides ion counts until measured. Will re-verify with `verify:table` and `verify:bench`. |
| 15 | 3D molecules & particle animations | Pending | `ph-pour.js` excludes `lewis` (`q1` s7) from `bodies3d` (`f.props.scene !== 'lewis'`) because lone pairs used `ctx.arc` instead of `ball()`; switch lone pairs to `ball()` and enable `bodies3d: true`. |
| 16 | World z-fighting & cameras | Verified OK | `buildLandingPad` (`ember/plant.js`) already uses `polygonOffset: true` (`-2, -2`) and raised `deckTop`; `verify-verdigris.mjs` confirms 0 mesh overlaps across 346 meshes, 8 housed benches facing doors, and matching stage counts. |
| 17 | Boss encounter (`boss-leach`) | Pending | Fix UK spelling, how-to Hint 1s, unperformed-test miss leaks on p1/p3/p4, and `'Answer'` slot label on p4. `encounter.js` & `boss-hud.js` already use phase lamps, integrity pips, and `"Phase N cleared"`. |

## Progress Log
- [x] Phase 0: Full audit completed.
- [ ] Phase 1: Pedagogy, Scientific Accuracy & Stage Flow (#1–#4)
- [ ] Phase 2: Evidence Integrity, Predict–Test Loop & Feedback (#5–#8)
- [ ] Phase 3: Copy, Naming, Story, Debriefs & Explainers (#9–#10)
- [ ] Phase 4: Tabletop Layout, Controls, Tours & State Bugs (#11–#14)
- [ ] Phase 5: 3D Visuals, World Polish & Boss Encounter (#15–#17)
- [ ] Close-Out: Verification suite & production build

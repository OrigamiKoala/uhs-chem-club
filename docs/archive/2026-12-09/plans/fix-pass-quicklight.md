# Fix Pass Audit — Quicklight (`unit11`, Kinetics)

Audit against all 17 recurring problems in `docs/learn-world-recurring-problems.md`, based on the current codebase (after commit `d5b5fc77` and `ecb0ac6`) and `docs/feedback-2026-11-25-playtest-quicklight.md`.

Baseline verification (before edits): `verify:quicklight`, `verify:learn`, `verify:table`, `verify:bench`, `verify:story`, `verify:docs`, `verify:normals` all PASS.

---

## Audit Findings (#1–#17)

### #1. Rules stated without explaining "why"; intuitive discovery skipped
- `q1-watch.js` `s1-predict`: Preview (`rate-vessel.js` `scene: 'rates'`) draws both Fast and Slow curves already climbing steeply to the same height, turning prediction into reading off the answer instead of discovering it on `s2-two-vessels`.
- `q1-watch.js` `s6-factors`: Reward states what climbed steeper/flatter without briefly tying it to why (more crowded / faster / more exposed surface means more collisions per second).
- `q2-law.js` `s2-b-and-c`: `s2` tests doubling B (4×) and C (1×) without connecting the jump to exponents yet (good), while `s3-write-law` briefing jumps straight to `rate = k[A]^a[B]^b[C]^c` in one dense sentence; split clearly so students see why 1×/2×/4× correspond to powers 0/1/2.
- `q3-time.js` `s2-three-halves`: Briefing and empty-input message literally print the exact answer (`0.125` and `1/8`)! Also `rate-vessel.js` prints `⅛ left` on the 3rd half-life marker. Fix so the student actually computes the 3rd halving from the 1st (`½`) and 2nd (`¼`) markers.
- `q3-time.js` `s4-three-reactions`: Briefing gives the straight-line rule cleanly; ensure `check()` requires actually using the plotter.
- `q5-steps.js` `s6-pre-eq` (`beyondAp: true`): Briefing asserts `[N₂O₂] rises and falls with [NO]²` without briefly explaining *why* (two NO collide to form N₂O₂ in fast equilibrium).

### #2. Scientific inaccuracies and flawed physical models
- `q1-watch.js` `s3-average-rate`: Checked `k = Math.log(3) / 10`, `a0 = 0.60` → at `t = 10 s`, `[A] = 0.20 mol/L`, average rate = `(0.60 - 0.20)/10 = 0.040 mol/(L·s)`. Accurate.
- `q3-time.js` `s5-k-halflife` & `s6-integrated`: `T_HALF_5 = 15`, `K_5 = 0.693 / 15 = 0.0462`, `A_40 = 0.8 * exp(-0.0462 * 40) = 0.1260`. Consistent!
- `q4-collide.js` `s8-temperature-factor`: Verify `planMB({ T: 300, Ea: 12, eMax: 24 })` and `T: 360` exact `percentAbove` values so `check()` tolerance and `reward.body` (`2.20%` and `4.56%`, ratio `2.07`) match `planMB` directly (derive from `planMB` instead of hardcoding!).
- `q5-steps.js` `s6-pre-eq`: `planTwoStepRun` in `ratedata.js` for `mode: 'preeq'` simulates `A + B <-> I`, `I + B -> P` (good qualitative curves for `N₂O₂` and `NO₂`).
- `q6-shortcut.js` `DEBRIEF` / `s3-lower-barrier`: Accurate (`ΔH` / energy released unchanged, `Ea` lowered).

### #3. Unintroduced jargon, broken notation/units, wrong primers, AP math jumps
- Plain-text exponents & formulas:
  - `q2-law.js` `s3-write-law` briefing: `rate = k[A]^a[B]^b[C]^c` → use Unicode superscripts `k[A]ᵃ[B]ᵇ[C]ᶜ` (or `k[A]ˣ[B]ʸ[C]ᶻ`).
  - `rate-log.js` `paintRateBoard`: `[${sp}]^${ord}` → use Unicode superscripts `⁰`, `¹`, `²`, `³`.
  - `q3-time.js` `s3-which-plot` `reward.log`: `N2O5` → `N₂O₅`.
  - `q3-time.js` `s6-integrated` briefing & `reward.log`: `e^(−1.693)` and `e^(−0.0462 × 40)` → `e⁻¹·⁶⁹³` / `exp(−1.693)` or clean Unicode superscripts.
  - `q5-steps.js` `reward.log`s: `NO2`, `CO2`, `NO3`, `k[A]^2`, `k[NO2]^2` → proper subscripts/superscripts (`NO₂`, `CO₂`, `NO₃`, `k[A]²`, `k[NO₂]²`).
  - `boss-flare.js` `reward.log` & `reward.body`: `k[A]^2[B]`, `(1/2)^4`, `k[X]^2[Y]` → `k[A]²[B]`, `(½)⁴`, `k[X]²[Y]`.
- Primers: `src/learn/engine/primers.js` has no mismatched primers for `unit11` (confirmed).
- Calculator: `frame.js` already attaches the scientific calculator (`lq-dock-calc` / `lq-calc-key`) to all numeric Learn benches and closes it on stage change. Mention calculator cleanly on multi-step numeric stages (`q2 s4/s5`, `q3 s5/s6`, `q4 s8/s9`) where helpful.
- Jargon glosses: `q4-collide.js` `s3` reward/prompt, `q5-steps.js` `s6` gloss `⇌` ("goes both ways").

### #4. Stage repetition, click-busywork, out-of-scope stages
- Stage counts are locked to `PRODUCT.md` (`773` stages total, verified by `verify:docs`). `q3 s6`, `q4 s9`, and `q5 s6` are already marked `beyondAp: true`.
- No 8–16 click loops exist in Quicklight (every run takes 1–3 clicks).

### #5. Broken predict–test loop and unwanted `"Watch first"` clutter
- `q1-watch.js` `s1-predict`:
  - Remove `"Watch first"` title (use `"Product over time"`).
  - Fix `rate-vessel.js` `scene: 'rates'` so it does NOT spoil the prediction by showing Fast steeper than Slow; show a single sample product-vs-time curve explaining the axes instead.
  - Remove concept-spoiling hints on `s1-predict` (keep neutral prompt-focused hints that don't give away steepness before testing).
  - In `q1-watch.js` `s2-two-vessels` `reward.body`, dynamically reflect BOTH matching and non-matching predictions (if the student guessed `'higher'` or `'later'`, note how the vessels differed from their prediction).
- `q4-collide.js` `s1-lead`:
  - Fix `rate-vessel.js` `scene: 'collide'` so it does NOT print `Collisions: ... · Reacted: ...` (which spoils `"A small share"` before testing!). Show moving particles in the vessel only.
  - Remove concept-spoiling hint 3 (`'Most collisions bounce off unchanged instead of reacting.'`) on `s1-lead`.
  - Dynamically recall `recall('unit11/q4-collide')` in `q4-collide.js` `s2-energy` prompt/reward so the student's prediction is actually closed!
- `q6-shortcut.js` `s1-lead`:
  - Dynamically recall `recall('unit11/q6-shortcut')` in `q6-shortcut.js` `s3-lower-barrier` prompt/reward so the prediction is actually closed!
  - Check option phrasing so `'It lowers the energy hill'` doesn't stand out by style from distractors.

### #6. Missing, static, out-of-range, drifting, or contradictory bench evidence
- `q4-collide.js` `s8-temperature-factor`: Derive `pct300`, `pct360`, and `factor` directly from `planMB({ T: 300, Ea: 12, eMax: 24, nBins: 36 })` and `T: 360` so `check()`, miss messages, and `reward.body` can NEVER contradict the bench readout.
- `rate-vessel.js` `replayVessels`: Already a no-op so submitting/missing never wipes finished curves.
- `rate-log.js`: `formatRate` already prints 3–4 decimal places (`0.010`, `0.040`) so `0.0` truncation is already fixed.

### #7. Bypassable instruments, answer giveaways, and fake-solve exploits
- **Critical spoilers:**
  - `q3-time.js` `s2-three-halves`: Briefing says `You can type a decimal (0.125) or a fraction (1/8).` and empty-input msg says `(for example 0.125 or 1/8)` — literally prints the exact answer! Change example to `(for example 0.25 or 1/4)` and hide the 3rd marker's fraction label (`⅛ left`) when `hideThirdFrac: true`.
  - `boss-flare.js` `p3-halflife`: Briefing says `a fraction like 1/16` — literally prints the exact answer! Change example to `like 1/4`.
- **Bypassable instruments (can submit without ever operating the bench):**
  - `q1-watch.js` `s6-factors`: `check()` does not require running `v1` (`v1.props.ran`). Add check!
  - `q2-law.js` `s2-b-and-c`: `check()` does not require logging at least 2 runs in `log.props.rows`. Add check (and update `MISSES[1]` to include runs so miss tests real wrong sort).
  - `q3-time.js` `s3-which-plot`: `check()` does not require switching `plot` dial or inspecting plots? Wait — let's check `SOLUTIONS` and `MISSES`: `MISSES[2]` puts `'A'` without moving dial (which is realistic if a student guesses from `[A]` plot shown initially, so `[A]` IS already visible — fair!).
  - `q4-collide.js` `s2-energy` & `s3-orientation`: `check()` does not require pressing `Play` (`view.props.ran`). Add `if (!state.table.fixtures.view.props.ran)` check (and update `MISSES[1]`/`MISSES[2]` to run `view` first).
  - `q5-steps.js` `s3-rds`: `check()` does not require running `v1` (`v1.props.ran`). Add check (and update `MISSES[2]` to run `v1` first).
  - `q6-shortcut.js` `s2-not-consumed`: `check()` does not require running `v1` or `v2`. Add check (and update `MISSES[1]` to run them first).
  - `q6-shortcut.js` `s5-surface`: `check()` does not require pressing `Play` (`view.props.ran`). Add check (and update `MISSES[4]` to run `view` first).

### #8. Leaking/unperformed miss messages, how-to Hint 1, and spoiler briefings
- **How-to Hint 1** (replace mechanical button-clicking instructions with **where to look**, keeping operating instructions in tours/labels):
  - `q1-watch.js` `s2`, `s3`, `s4`, `s5`, `s6`, `s7`
  - `q2-law.js` `s1`, `s2`, `s3`
  - `q3-time.js` `s1`, `s3`, `s4`, `s7`
  - `q4-collide.js` `s2`, `s3`, `s4`, `s5`, `s8`
  - `q5-steps.js` `s1`, `s3`, `s6`
  - `q6-shortcut.js` `s2`, `s5`
- **Spoiler/answer-leaking miss messages:**
  - `q1-watch.js` `s3`: `return { ok: false, msg: ... instead of 0.40 mol/L }` — fine (doesn't give `0.04`), keep.
  - `q3-time.js` `s2`: `${val} is not (½)³.` leaks the exact formula `(½)³` on first miss; change to `'Count three halvings from 1: first ½, then ¼, then halve once more.'`
  - `q3-time.js` `s5`: `'Divide 0.693 by 15, do not multiply.'` gives the exact arithmetic; change to `'A longer half-life means a smaller k. Check which way to rearrange t½ = 0.693 / k.'`
  - `q5-steps.js` `s1`: `'Try putting both cards in the stack.'` — fine since only 2 cards exist.
  - `boss-flare.js` `p3`: `'48 s ÷ 12 s = 4 half-lives, so the fuel halves four times.'` leaks the exact count; change to `'Count how many 12 s half-lives fit into 48 s, then halve the fuel that many times.'`

### #9. Weird euphemisms, unnatural English, discouraging words, and clutter copy
- **UK spellings → US English:**
  - `src/learn/worlds/unit11-kinetics.js`: `vapour` → `vapor`
  - `src/learn/quests/unit11/q1-watch.js`: `litre` → `liter` (2 places)
  - `src/learn/glossary/quicklight.js`: `litre` → `liter`
  - `src/learn/quests/unit11/q6-shortcut.js`: `Uncatalysed` / `catalysed` / `Catalysed` → `Uncatalyzed` / `catalyzed` / `Catalyzed` (3 places)
  - `src/learn/table/kits/rate-profile.js`: `Catalysed` → `Catalyzed`
  - `src/learn/table/kits/rate-tour.js`: `catalysed` → `catalyzed`
  - `src/ui/story-scenes-quicklight.js`: `Uncatalysed` / `Catalysed` → `Uncatalyzed` / `Catalyzed` (3 places)
  - `src/learn/engine/ratedata.js`: `catalysed` → `catalyzed`
- **Banned words:** No `"simple"`, `"easy"`, `"simplest"`, `"What you may use"`, `"A simulation"` found in unit11. Remove `"Watch first"` from `q1-watch.js` and `rate-vessel.js` default title.

### #10. Question-card disconnects, unsupported Case Pins, and broken debriefs & explainers
- `src/story/quest-story.js`: All 7 Quicklight quests (`q1-watch` through `boss-flare`) have dedicated scenes in `story-scenes-quicklight.js` (`rate-watch`, `rate-law`, `rate-time`, `rate-collide`, `rate-steps`, `rate-shortcut`, `rate-flare`) and Case Pins!
- Check `boss-flare` Case Pin & mystery in `quest-story.js`: connects `yellow dust` → `catalyst` → callsign `"The Catalyst"`. Clean and consistent with `saga.js`.
- Check `story-scenes-quicklight.js`: fix UK spelling `Uncatalysed`/`Catalysed` → `Uncatalyzed`/`Catalyzed`.
- Check reward lengths across all 45 stages: verify every `reward.body` is ≤ 40 words and introduces no unglossed concepts.

### #11. Bench/HUD overlaps, oversized cards, undersized trays, and unmarked rails
- Slot/tray sizing: verified in `q1-watch`–`boss-flare` (`size: { w: 36..60, h: 12..14 }`), and `RATE_KIT.returnFree = true` returns displaced cards to home slots.
- Check `q1-watch` `s1`, `s5`, `q2-law` `s1`, `q3-time` `s1`, `s3`, `s7`, `q4-collide` `s1`–`s4`, `s7`, `q5-steps` `s2`, `s3`, `s5`, `q6-shortcut` `s1`, `s2`, `s4`, `boss-flare` `p5`: ensure answer slots clearly say `"Answer"` (or `"My prediction"` for predict stages) so every student immediately sees where the answer goes.
- Check `rate-vessel.js` `vesselGeom`: `gx = winX + winW + 6.2` leaves clear separation between the 3D glass vessel tank on the left and the graph axes on the right; `topY` clears all visible dials.

### #12. Unusable dials, accidental 3D camera tilt, tiny dark keys, and invisible targets
- Dials: `rate-log.js` (`rowPitch: 9.2`), `rate-plotter.js` (`rowPitch: 8.6`), `rate-vessel.js` (`rowPitch: 8.2`), `rate-mb.js` (`tickLabels: true`), `rate-collide.js` (`tickLabels: true`) all have spacious rows and tick labels.
- Check `rate-log.js` `rateboardFixture` on `boss-flare.js` `p2-orders`: `w: 48, h: 36` — widen slightly to `w: 54, h: 38` (within `x < 126.5` clear of The Flare) so dial knobs and labels have maximum breathing room.

### #13. Broken, copy-pasted, spoiler, or repetitive tours
- `src/learn/table/kits/rate-tour.js`: Already customized per fixture and mode!
- Fix UK spelling `catalysed` → `catalyzed` in `rate-tour.js`.
- Check `rate:kvessel` when `noRun` is true and `halfLives` is false (`boss-flare` p1): `'Read the marked points straight off the curve.'` — clean.
- Check `rate:lead` `scene === 'rates'` and `scene === 'collide'` in `rate-tour.js` to match our non-spoiling preview updates!

### #14. Softlocks, missing inputs, broken resets/3D-Off toggle, and slow loads
- Checked `rate-collide.js` `surface` mode: `noRun: false`, `runCollview` sets `ran = true` and increments `runSeq`, `playStart` animates cleanly in both 2D and 3D.
- Checked `rate-vessel.js` `choice` tap zones: `choiceTapZones` cycles options cleanly when tapped directly as well as when tapping vessels.
- All 45 stages pass both 2D (`verify:table`) and 3D (`verify:bench`) end-to-end pointer replay.

### #15. 2D molecules at 3D On, redundant 2D under 3D, and broken particle animations
- `rate-3d.js`: Stands up `kvessel`, `lead`, and `collview` dark windows as 3D glass tanks with 3D spheres, catalyst tori, and speed-arrow beads, while `shapesOff(ctx)` suppresses redundant 2D particle/tank painting under 3D. Graphs/plots/profiles stay flat on the plate.
- Fix `rate-mb.js`: `mbhist` has `showParticles: true` which draws 2D particles on a flat histogram at 3D On — check whether it's clean or if `rate-3d.js` should keep `mbhist` flat (it's a small 2D speed box beside a 2D histogram, not a molecule diagram; acceptable, and `verify:bench` checks it).

### #16. Z-fighting (especially ship pads & buildings), exit cameras, and guest reload bugs
- Ship landing pad (`src/three/ember/plant.js` `buildLandingPad`): already raised `deckTop = field.PAD_TOP + 0.06` with `polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2`.
- `verify:quicklight` confirms: 326 meshes measured, no two bodies share space, all 6 benches face their doors, 34194 walkable cells, all 6 sites reachable from spawn, 6/6 hosts clear at 7 viewports.
- `unit11-kinetics.js` stageCounts (7, 5, 7, 9, 7, 5, 5) match `meta.stageCount` and `STAGES.length` in all 7 quest modules.

### #17. Boss encounter (`boss-flare.js`)
- `p3-halflife`: Remove the `1/16` answer spoiler from the briefing! Also remove bare-count spoiler from generic miss message.
- `p1`–`p5`: Clean up plain-text exponents (`k[A]^2[B]`, `(1/2)^4`, `k[X]^2[Y]`), widen `p2` rate-law board slightly for easier dial spacing, and ensure `p5` slot says `"Answer"` clearly.

---

## Progress Log
- [x] Phase 0: Audit complete
- [x] Phase 1: Pedagogy, Scientific Accuracy & Stage Flow (#1–#4)
  - Derived `q4-collide.js` `s4` and `s8` percentages and factor directly from `planMB` (single simulation source).
  - Removed answer spoilers from `q3-time.js` `s2` briefing/empty-input/graph (`hideThirdFrac: true`) and `boss-flare.js` `p3` briefing.
  - Replaced all plain-text exponents and formulas (`k[A]^a[B]^b[C]^c`, `[sp]^ord` on `rateboard`, `e^(...)`, `(1/2)^4`, `N2O5`, `NO2`, `NO3`, `CO2`, `k[A]^2`, `k[X]^2[Y]`) with Unicode sub-/superscripts.
  - Glossed `⇌` ("goes both ways") and pre-equilibrium proportionality in `q5-steps.js` `s6`; tied `q1-watch.js` `s6` reward to collision frequency; noted calculator in `q2-law.js` `s4`.
- [x] Phase 2: Evidence Integrity, Predict–Test Loop & Feedback (#5–#8)
  - Removed `"Watch first"` title (`q1-watch.js` `s1`, `rate-vessel.js` default) and removed spoiler dual-curve / reaction-counter graphics from `rate-vessel.js` `paintRateLead` (`rates` and `collide` scenes).
  - Removed concept-spoiling hints from `q1-watch.js` `s1` and `q4-collide.js` `s1`.
  - Dynamically recalled stored predictions across ALL 3 predict–test pairs (`q1-watch` `s1→s2`, `q4-collide` `s1→s2`, `q6-shortcut` `s1→s3`), handling both matching and non-matching predictions.
  - Closed instrument-bypass loopholes by requiring bench runs before submission on `q1 s6`, `q2 s2`, `q4 s2/s3`, `q5 s3`, `q6 s2/s5` (and updated `MISSES` scripts accordingly).
  - Rewrote mechanical how-to Hint 1s to "where to look" across `q1`–`q6`, and removed answer-leaking arithmetic from miss messages (`q3 s2/s5`, `boss p3`).
- [x] Phase 3: Copy, Naming, Story, Debriefs & Explainers (#9–#10)
  - Standardized all UK spellings to US English (`vapor`, `liter`, `catalyzed`, `uncatalyzed`) across `unit11-kinetics.js`, `q1-watch.js`, `q6-shortcut.js`, `glossary/quicklight.js`, `ratedata.js`, `rate-profile.js`, `rate-tour.js`, and `story-scenes-quicklight.js`.
  - Verified all 45 stage `reward.body` strings are ≤ 40 words (`0` over limit).
  - Confirmed all 7 quests have dedicated debrief scenes in `story-scenes-quicklight.js` and evidence-backed Case Pins in `quest-story.js`.
- [x] Phase 4: Tabletop Layout, Controls, Tours & State Bugs (#11–#14)
  - Labeled answer slots `"Answer"` (and `"My prediction"` on all 3 predict stages) across `q1`–`q6` and `boss-flare`.
  - Updated `rate-tour.js` `rate:lead` tour copy to match non-spoiling previews and US spelling.
  - Widened `boss-flare` `p2` rate-law board (`w: 52`) and shifted `log` (`x: 37, w: 64`) for clean separation with zero overlap.
- [x] Phase 5: 3D Visuals, World Polish & Boss Encounter (#15–#17)
  - Confirmed `rate-3d.js` renders 3D glass tanks/spheres/tori with 2D underlays suppressed (`shapesOff`), `buildLandingPad` has `polygonOffset` + elevation above terrain (no z-fighting), and all 6 Quicklight sites pass 3D overlap/sightline/walkability checks.
  - Fixed `boss-flare.js` `p2` board layout, `p3` briefing/miss spoilers, `p5` slot label, and Unicode notation.
- [x] Verification & Build
  - `npm run verify:quicklight` — PASS (ratedata planners, 326 meshes, 0 overlaps, 6/6 hosts clear at 7 viewports, 34,194 walkable cells, all 6 sites reachable)
  - `npm run verify:learn` — PASS
  - `npm run verify:table` — PASS (all 773 stages, 0 layout failures)
  - `npm run verify:bench` — PASS (all 773 stages at 7 viewports + `boss-flare` 5 phases)
  - `npm run verify:story` — PASS (113 story animations, 16 cutscenes)
  - `npm run verify:docs` — PASS (773 stages match `PRODUCT.md`)
  - `npm run verify:normals` — PASS
  - `npm run build` — PASS (`vite build` succeeded in 6.30s; `dist/art` preserved from `public/art`)
  - Reward word-count check — PASS (45/45 Quicklight stages ≤ 40 words)

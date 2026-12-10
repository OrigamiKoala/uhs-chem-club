# Fix Pass Audit — Thornmere (`unit13`)

Audited against all 17 recurring problems in `docs/learn-world-recurring-problems.md` on the current working tree (post-`e6a267d`).

---

## Audit Checklist (#1–#17)

### #1. Rules stated without explaining "why"; intuitive discovery skipped
- **`q1-chains.js` s1 (`s1-ethane`)**: Briefing states *"Every carbon atom forms four bonds, and every hydrogen atom forms one."* — fine as a concise recap of Ligar (`BUILDS_ON: ['unit03/q4-dots']`), and open-bond stubs are now drawn.
- **`q1-chains.js` s6 (`s6-branch`)**: Introduces numbering a branch without explaining *which* end to number from or why 3-methylpentane isn't 2-ethylbutane; distractor `Hexane` is weak compared to testing numbering (`2-Methylpentane` would better test numbering, or keep `2-Ethylbutane` + `Hexane` + `3-Methylpentane` as chain-length vs straight-chain trap — actually `Hexane` tests branched vs unbranched, which is fine, and briefing already says "numbered from the nearer end").
- **`q2-unsat.js` s6 (`s6-propene`)**: Prompt asks for C₃H₆ that turns bromine water clear; `q2-unsat.js` s3 only tested ethene, so adding a 1-sentence reminder in s3 reward / s6 prompt that *any* carbon–carbon double bond reacts with bromine water closes the bridge.
- **`q3-isomers.js` s3 (`s3-compact`)**: Briefing already states *"Molecules attract each other most where their surfaces touch."* (already fixed from `"dispersion forces"` jargon).
- **`q5-reactions.js` s4 (`s4-acid-alcohol`)**: Reward mentions *"and the acid's –OH left with a hydrogen as water"* — make sure the animation/foot clearly explains what was observed.
- **`q6-polymers.js` s4 (`s4-monomer`)**: Briefing already added *"To find the monomer that built a chain, split the chain into identical repeating units: each unit came from one monomer."*
- **`q6-polymers.js` s8 (`s8-cut`)**: `C₆H₄` benzene ring notation appears in the polyester drawing without a brief note that it's a carbon ring group; add a 1-sentence briefing noting that `C₆H₄` is a rigid six-carbon ring block in the polyester chain.

### #2. Scientific inaccuracies and flawed physical models
- **`unit13-organic.js` & `site-plan.js` & `thornmere.json`**: Quest 2 is titled **`Alkenes and Alkynes`** (`Bench 2 - Alkenes and Alkynes`), yet **alkynes (triple bonds) are NEVER taught or shown anywhere in `q2-unsat.js`!** It teaches alkenes (double bonds) and benzene (aromatic). Rename to **`Alkenes and Double Bonds`** (or **`Double Bonds`**) in `unit13-organic.js`, `site-plan.js`, and regenerate `thornmere.json`.
- **`q1-chains.js` s8 (`s8-drum`)**: Prompt says *"a C₄H₈ hydrocarbon with single bonds only: which molecule is it?"* — scientifically, **methylcyclopropane** is ALSO C₄H₈ with single bonds only (a 3-carbon ring with a methyl branch). Because the square lattice can only draw even-membered rings (4 or 6), clarify the prompt to *"a C₄H₈ unbranched ring with single bonds only"* or *"a C₄H₈ hydrocarbon with single bonds only and no branches"*.
- **`story-scenes-thornmere.js` (`carapace` slide 1)**: Draws `skel-pentane` (5 carbons!) under the title `Wax: C₃₀H₆₂` — misleading visual for a 30-carbon wax chain! Draw a long zigzag chain (with `...` or 12+ segments) so it visually represents a long wax chain.

### #3. Unintroduced jargon, broken notation/units, wrong primers, and AP math jumps
- **UK spelling**: `stereocentre` appears in `q3-isomers.js` (VOCABULARY, s8 reward/log), `boss-carapace.js` (p3 reward/log), and `glossary/thornmere.js`. Standardize to US **`stereocenter`**.
- **UK spelling**: `colourless` / `Colourless` in `thorn-test.js` (lines 99–106) and `picometres` in `thorndata.js` comment. Change user-facing `colourless` / `Colourless` to **`colorless`** / **`Colorless`** (check `verify:thornmere` compatibility).
- **Primers**: `glossary/thornmere.js` `NEEDS` attaches `fourbonds`, `pairmove`, `imforces`, `acidbase` — verify all four primers match their stages cleanly and check `learn.css` primer panel opacity (not see-through over the board).
- **Calculator**: `q1-chains.js` s4 (`20 -> 42`), `q6-polymers.js` s6 (`500 -> 499`), `boss-carapace.js` p1 (`30 -> 62`) are single-step mental arithmetic (`2n+2`, `n-1`), so calculator is optional, not blocking.

### #4. Stage repetition, click-busywork, out-of-order and out-of-scope stages
- **`q3-isomers.js` s6 (`s6-four`)**: Already has a `"Try all 12"` / `all` tap zone after 3 turns in `thorn-space.js`! Verify its label is clear and visible on the fixture.
- **`q6-polymers.js` s5 & s6**: Both use `condMaker`, s5 asks for 6 monomers (→ 5), s6 asks for 500 monomers (→ 499). Keeping 8 stages preserves `curriculum.js` `stageCount: 8` and `verify:thornmere` (which requires 6–8 stages and checks glossary stage numbers); make s6 require using/checking the chain maker or make its miss messages honest (see #6/#8).

### #5. Broken predict–test loop and unwanted `"Watch first"` clutter
- **Static/unrelated `"Watch first"` cards (`tleadFixture`)**:
  - `thorn-mol.js` line 335 defaults `tleadFixture` title to `'Watch first'`.
  - `q1-chains.js` s2 (`s2-predict`): `play: 'methane-still'` is a static image of methane under `"Watch first"` — nothing plays! Rename title to `'Reference'` (or remove `"Watch first"` wording globally from `tleadFixture` default title → `'Reference'`).
  - `q5-reactions.js` s1 (`s1-predict`): `play: 'nh3-hcl'` shows an unrelated reaction (ammonia + HCl) when the prompt asks about hydroxide + bromoethane. Remove `tleadFixture` from `q5-reactions` s1 (or show a clean `tmolFixture` reference of `bromoethane` + `OH⁻` without spoiling the arrow!). Showing the actual molecules in the prompt (`sub-oh` first scene, static reference, no arrow!) is way better and directly helps the student reason!
  - `q6-polymers.js` s1 (`s1-predict`): `play: 'hbr-ethene'` shows H–Br + ethene instead of alkene monomers. Replace with a clean non-spoiling reference of ethene/alkene monomers (`chain-grow` first scene, static, no arrow) or remove the unrelated clip.
- **Concept-spoiling hints on predict stages**:
  - `q1-chains.js` s2 hint 3, `q2-unsat.js` s2 hint 3 (`"Think about which molecule has an exposed pair of electrons..."`), `q3-isomers.js` s5 hint 3 (`"Consider whether having two identical chlorines..."`), `q4-groups.js` s2 hint 3 (`"Think about whether ethanol's –OH, held to carbon by a covalent bond, breaks off..."`), `q5-reactions.js` s1 hints 2–3 (`"Bromine pulls the electrons..."`), `q6-polymers.js` s1 hint 3 (`"Think about what happens to the double bond if its second pair is used..."`). Rewrite predict hints so they help the student frame a hypothesis *without* spoiling the chemistry answer before testing!
- **Dynamic prediction recall**: Already dynamically reads `recall(QUEST_KEY)` on all 6 test stages!
- **Duplicate `"Prediction recorded"` text**: Already cleaned up in `e6a267d` (`title: 'Prediction Recorded'`, `body: 'Next, ...'`).

### #6. Missing, static, out-of-range, drifting, or contradictory bench evidence
- **`q1-chains.js` s4 (`s4-twenty`) & `boss-carapace.js` p1 (`p1-wax`)**: Miss messages quote `"On the board, three carbons hold 8 hydrogens and four hold 10"` / `"On the board, chains follow C₃H₈, C₄H₁₀, C₅H₁₂"` even when the student has built **0 carbons** on the board! Fix `check()` so if `r.nC < 2`, the miss message tells the student to build short chains on the board first, and only quotes the board when chains are actually on it.
- **`q6-polymers.js` s6 (`s6-five-hundred`)**: Miss message quotes `"Four monomers released three waters"` even if `molRead(state.table, 'maker').step === 0`. Fix to prompt pressing `Join Next` if untouched.
- **`thorn-test.js` bromine test**: Card text updates immediately on press (`card.props.res` written synchronously in `runTest`), while the jar fades over 3.4 s. That's fine for `verify:bench` and `testRead`, and ensures live readings exist before Submit.

### #7. Bypassable instruments, answer giveaways, and fake-solve exploits
- **Bypassable instruments (can submit right answer without using the bench)**:
  - `q2-unsat.js` s3 (`s3-bromine`): `if (card.props.sub === 'ethene') return { ok: true };` — does not check `resultOf(state.table, card.id, 'bromine')`! Require testing `ethene` first.
  - `q2-unsat.js` s8 (`s8-jars`): `if (card.props.sub === 'hexene') return { ok: true };` — does not check `resultOf(state.table, card.id, 'bromine')`! Require testing the chosen card first.
  - `q3-isomers.js` s3 (`s3-compact`): `if (pick === 3) return { ok: true };` — accepts `Below both` without heating either sample! Require heating both available isomers (`c-pent` and `c-mbut`) before accepting.
  - `q3-isomers.js` s4 (`s4-twist`): `if (card.props.sub === 'dichloroethene12') return { ok: true };` — does not check `resultOf(state.table, card.id, 'twist')`! Require twisting the chosen card first.
  - `q3-isomers.js` s6 (`s6-four`): `if (pick === 2) return { ok: true };` — accepts `No` with 0 rotations! Require trying rotations (`r.tried >= 3` or all 12 — check `SOLUTIONS[5]` which runs `turns(11)` → `tried === 12`!) before accepting.
  - `q4-groups.js` s1 (`s1-oh`): `if (r.picked === 'ho' || r.picked === 'o') return { ok: true };` — accepts without heating either sample! Require heating both `c-eth` and `c-mom` first (`SOLUTIONS[0]` already heats both!).
  - `q4-groups.js` s3 (`s3-ph`): `if (pick === 2) return { ok: true };` — accepts `Leaves it at 7` without testing ethanol! Require testing `c-eth` first (`SOLUTIONS[2]` already tests both!).
  - `q5-reactions.js` s3 (`s3-crowding`): accepts ranking without testing either available sample! Require testing at least both available samples (`c-m` and `c-t`, which `SOLUTIONS[2]` already tests!).
  - `q5-reactions.js` s7 (`s7-kinds`): accepts sorting without running any reaction in the viewer! Require running all three cards (`SOLUTIONS[6]` already runs all three!).
  - `q6-polymers.js` s2 (`s2-join`): accepts `Becomes single` without pressing `Join Next`! Require `molRead(state.table, 'maker').step >= 1` (`SOLUTIONS[1]` already joins 3!).
  - `boss-carapace.js` p2 (`p2-seam`): accepts `pentene` without testing it! Require `resultOf(state.table, card.id, 'bromine')` (`SOLUTIONS[1]` already tests `j-b` and `j-c`!).
- **Answer giveaway in `boss-carapace.js` p3 (`p3-filler`)**: Prompt says `"Which carbon atom makes 2-bromobutane chiral?"` — naming `"2-bromobutane"` tells anyone who remembers numbering that bromine is on carbon 2! Change prompt to `"Which carbon atom makes this four-carbon molecule chiral?"` and title to `'Chiral sample'` (or `'C₄H₉Br sample'`).

### #8. Leaking/unperformed miss messages, how-to Hint 1, and spoiler briefings
- **Unperformed-test miss messages**: Fixed under #6 above (`q1-chains` s4, `boss-carapace` p1, `q6-polymers` s6).
- **Briefings**: Checked all briefings across q1–q6 and boss — worked examples were already removed in `e6a267d`, and briefings are 1–2 sentences.
- **Hints**: Audited all 53 × 3 = 159 hints. Most Hint 1s were already converted from how-to to where-to-look in `e6a267d`. Check and tighten any remaining mechanical Hint 1s (e.g. `q2-unsat` s3, `q3-isomers` s2, `q4-groups` s5, `q5-reactions` s3/s7, `boss-carapace` p2) so Hint 1 strictly tells *where to look* rather than *how to click*.

### #9. Weird euphemisms, unnatural English, discouraging words, and clutter copy
- **Banned discouraging words**:
  - `q5-reactions.js` line 90: `"start with a simpler molecule"` → `"start with a smaller molecule"`.
  - `q6-polymers.js` line 263: `"Glycine is the simplest one."` → `"Glycine is the smallest one."`.
  - `story/quest-story.js` line 113: `"The swamp tar is alkanes: simple chains and rings..."` → `"The swamp tar is alkanes: chains and rings..."`.
- **Unnatural phrasing**:
  - `thorn-test.js` line 55: `'None of that sample is in store.'` → `'Not available to test.'`
  - `thorn-test.js` line 77: `'Lay a sample card in the Sample slot'` → `'Place a sample card in the Sample slot'`
- **US spelling**: `stereocentre` → `stereocenter`, `colourless` → `colorless`, `armour` → `armor` (in any user-visible string).

### #10. Question-card disconnects, unsupported Case Pins, and broken debriefs & explainers
- **Explainer animations (`src/ui/story-scenes-thornmere.js`)**:
  - **CRITICAL VIOLATION**: Every single slide in all 7 Thornmere explainer functions (`chains`, `unsat`, `isomers`, `groups`, `reactions`, `polymers`, `carapace`) draws large title text INSIDE the animation canvas (`text(ctx, 'Ethane: two carbons, six hydrogens', 480, 60, ...)`)! Rule #10: **NO text inside the animation itself** (at most a tiny essential label like `cis`/`trans` or atom symbols). Remove all baked-in slide titles!
  - **`chains()` in `story-scenes-thornmere.js`**: Static stills (`ethane`, `propane`, `cyclohexane`) with only fade-in. Animate the actual mechanisms (e.g. adding the 3rd carbon / closing the ring, or smooth atom-by-atom build / transition)!
  - **`carapace()` in `story-scenes-thornmere.js`**: Slide 1 draws `skel-pentane` (5 carbons!) for `C₃₀H₆₂`! Draw a proper long zigzag chain representing a 30-carbon wax chain.
- **Boss Case Pin (`src/story/quest-story.js` line 179)**:
  - Currently: `'Heavy lead plates sit under the plastic armor, built to block radiation.'` — Thornmere's benches never tested radiation; soften to what the boss actually proved/revealed: `'Hydrolysis unlinked the plastic armor, revealing heavy lead plates underneath.'` (while preserving `saga.js` `clue_thornmere_carapace` for Act 4 continuity).

### #11. Bench/HUD overlaps, oversized cards, undersized trays, and unmarked rails
- **Sample slot narrower than `tcard` (`thorn-test.js` & `thorn-space.js`)**:
  - `TCARD_RECT` is `{ hw: 10, hh: 5.2 }` → **20 × 10.4** units.
  - `ttestFixture` Sample slot (`thorn-test.js:34`) and `tmirrorFixture` Sample slot (`thorn-space.js:207`) are `{ w: 19, h: 12 }` — **1 unit narrower than the card**, causing horizontal overhang! Widen Sample slot to `{ w: 22, h: 13 }` (and shift `x` slightly if needed so it never overlaps the fixture or left-side cards).
- **Answer slot labels**:
  - `q2-unsat` s3 (`Turns it clear`), `q2-unsat` s8 (`The alkene`), `q3-isomers` s4 (`Two forms`), `q3-isomers` s7 (`Chiral`), `q4-groups` s5 (`The acid`), `boss-carapace` p2 (`Double bond`) — prefix or label clearly with `"Answer"` (e.g., `"Answer: Turns clear"`, `"Answer: Alkene"`, `"Answer: Two forms"`, `"Answer: Chiral"`, `"Answer: Acid"`, `"Answer: Double bond"`).
- **Ranking rail (`q5-reactions.js` s3)**: Check how `heat-draw.js` draws the rail and whether numbered slots are shown; ensure cards don't overlap the `"Easiest to reach"` / `"Hardest to reach"` labels.

### #12. Unusable dials, accidental 3D camera tilt, tiny dark keys, and invisible targets
- **Electron pair dots & tap zones (`thorn-draw.js` & `thorn-mol.js`)**:
  - `e6a267d` already enlarged special pairs (`dotR = Math.max(selectable ? 3.2 : 2.5, ...)`), added dashed halos, and boosted `pr = Math.max(3.6, G.unit * 0.34)`. Verify `q6-polymers` s3 and s7 have ample visual radius and clear contrast.
- **Tiny font minimums (`thorn-test.js`)**:
  - Line 89, 247, 249, 251, 308, 310, 316, 351, 361, 370 have `F.size(1.5, 6)` or `F.size(1.8, 6)` (6 px minimum!). Bump readable caption/label minimums to at least `7.5`–`8` px.
- **Primer panel legibility (`src/styles/learn.css`)**: Check if `.lq-primer` / modal backdrop is opaque (playtest noted it was see-through over the board).

### #13. Broken, copy-pasted, spoiler, or repetitive tours
- **`thorn-tour.js`**: Already updated in `e6a267d` with dynamic per-fixture text (`tbuild`, `tmol`, `tlead`, `ttest`), and `tchoice: null`.
- **Verify `thorn-tour.js` `'thorn:tlead'`**: Currently `'Check the example, then drag a prediction card into the slot.'` — remove submit/drag-card tour (`'thorn:tlead': null`) per #13 ("Remove ALL tours that merely explain how to submit or drag a card to an answer slot")!

### #14. Softlocks, missing inputs, broken resets/3D-Off toggle, and slow loads
- **2D/3D Off parity**: All Thornmere instruments use pure `thorndata.js` + `liveDress(h)` so grading and rendering are identical at 3D On and 3D Off.
- **Selection clearing on miss**: `thorn-mol.js` `settleMol` already clears `p.last` when `src` or `dst` changes after a miss!
- **Undo/Restart on `q3-isomers` s2**: Check `thorn-build.js` `recorded` array — `recorded` is in `f.props`, verify it behaves cleanly on reset.

### #15. 2D molecules at 3D On, redundant 2D under 3D, and broken particle animations
- **Check `thorn-draw.js` & `thorn.js`**: Thornmere uses `liveDress(h)` (projected flat onto the plate at 3D On) for its 2D structural/electron-pushing diagrams (`tmol`, `tbuild`), and `thorn-space.js` draws 3D-projected tetrahedra and twist models. Charge badges were already converted from circles to square plates (`thorn-draw.js:215`) so `solids.js` never turns them into stray black spheres.

### #16. Z-fighting (especially ship pads & buildings), exit cameras, and guest reload bugs
- **Ship landing pad**: `buildLandingPad` in `src/three/ember/plant.js` already sets `polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2` and elevates `deckTop = field.PAD_TOP + 0.06`. Verify no coplanar faces exist in `thornmere/plant.js` (`buildCarapaceGate` plates, `buildTar`, `buildPools`) or `thornmere/stations.js`.
- **Post-bench exit cameras**: `src/three/stage.js` (`enterLearnWorld`) currently places the player 1.1 m in front of the bench facing *into* the bench/wall when exiting a bench! Add opt-in `site.exitPos` / `site.exitLookAt` support in `stage.js` and emit clear exit sightlines (standing at `approachPos` looking out through the room's doorway toward the ridge path) in `tools/gen-thornmere-layout.mjs` → `src/three/world-data/thornmere.json`.
- **Sites list stage counts**: Verify `unit13-organic.js` matches `STAGES.length` for all 7 quests (already verified by `verify:thornmere`).

### #17. Recycled boss phases, combat HP HUDs, obscured prompts, and white-out FX
- **Boss HUD (`boss-hud.js`)**: Already replaced numeric HP with `PHASES` lamps and `INTEGRITY` pips!
- **White-out bloom on hit/defeat (`combat-monster-3d.js`)**: Check `combat-monster-3d.js` for any bright white flash / emissive blowout when `the carapace` takes a hit or is dispersed, and tone it down if it violates SCOURED PLATE!
- **Boss Phase 3 giveaway**: Fixed under #7 (`2-bromobutane` → `"this four-carbon molecule"`).
- **Boss Phase 1 miss leak**: Fixed under #6 (don't quote chains on the board if board is empty).

---

## Progress Log
- [x] Phase 0: Audit completed
- [x] Phase 1: Pedagogy, Scientific Accuracy & Stage Flow (#1–#4)
  - Renamed Quest 2 from `"Alkenes and Alkynes"` to `"Double Bonds"` in `unit13-organic.js`, `site-plan.js`, and regenerated `thornmere.json` (alkynes never appear).
  - Clarified `q1-chains` s8 prompt to `"unbranched C₄H₈ hydrocarbon with single bonds only"` (rules out methylcyclopropane).
  - Added 1-sentence briefing on `q6-polymers` s8 explaining `C₆H₄` rigid six-carbon ring blocks.
  - Standardized US spelling (`stereocenter`, `colorless`, `armor`) across `q3-isomers.js`, `boss-carapace.js`, `glossary/thornmere.js`, and `thorn-test.js`.
- [x] Phase 2: Evidence Integrity, Predict–Test Loop & Feedback (#5–#8)
  - Replaced `"Watch first"` default title with `"Reference"` (`thorn-mol.js`, `q1-chains` s2, `q2-unsat` s2, `q3-isomers` s5, `q4-groups` s2).
  - Replaced unrelated `nh3-hcl` and `hbr-ethene` clips on `q5-reactions` s1 and `q6-polymers` s1 with non-spoiling `tmolFixture` reference views of the actual prompt molecules (`sub-0`, `chain-0`).
  - Removed concept-spoiling hints from all 6 predict stages (`q1` s2, `q2` s2, `q3` s5, `q4` s2, `q5` s1, `q6` s1).
  - Eliminated bypasses so every bench instrument must be operated before submitting the right answer (`q2` s3/s8, `q3` s3/s4/s6, `q4` s1/s3, `q5` s3/s7, `q6` s2, `boss` p2).
  - Fixed unperformed-test miss messages on `q1` s4, `q6` s6, and `boss` p1 so they never quote board/chain counts when the instrument is untouched.
  - Removed `"2-bromobutane"` answer giveaway from `boss-carapace` p3 prompt & title.
  - Tightened remaining mechanical Hint 1s to where-to-look.
- [x] Phase 3: Copy, Naming, Story, Debriefs & Explainers (#9–#10)
  - Removed banned discouraging words (`"simpler"`, `"simplest"`, `"simple"`) in `q5-reactions` s1, `q6-polymers` s7, and `quest-story.js` (`unit13/q1-chains` pin).
  - Replaced unnatural phrasing (`"in store"`, `"Lay a sample card"`) in `thorn-test.js`.
  - Updated `unit13/boss-carapace` Case Pin in `quest-story.js` to state only what hydrolysis actually revealed (`"Hydrolysis unlinked the plastic armor, revealing heavy lead plates underneath."`).
  - Rewrote `src/ui/story-scenes-thornmere.js`: stripped all baked-in title text from every explainer canvas, animated `chains()` (ethane filling, propane H-replacement, cyclohexane ring closing), and replaced `skel-pentane` in `carapace()` slide 1 with an animated 30-carbon zigzag wax chain.
- [x] Phase 4: Tabletop Layout, Controls, Tours & State Bugs (#11–#14)
  - Widened Sample slots in `thorn-test.js` and `thorn-space.js` (`21 × 12.5`) so `20 × 10.4` `tcard` pieces fit without overhang; nudged `q3-isomers` s3 and `boss-carapace` p2 rig positions to prevent any overlap.
  - Prefixed answer slot labels with `"Answer:"` across `q2` s3/s8, `q3` s4/s7, `q4` s5, and `boss` p2.
  - Bumped 6 px micro-text minimums in `thorn-test.js` to 7.5–8 px.
  - Removed drag-card-to-slot tour (`'thorn:tlead': null`) in `thorn-tour.js`.
- [x] Phase 5: 3D Visuals, World Polish & Boss Encounter (#15–#17)
  - Verified landing pad `polygonOffset` + elevation in `ember/plant.js` and restrained amber boss hit tint in `combat-monster-3d.js` + `boss-hud.js` phase lamps.
  - Added opt-in `exitPos` / `exitLookAt` support in `src/three/stage.js` (`enterLearnWorld`) and generated doorway-facing exit sightlines for all 6 Thornmere sites via `tools/gen-thornmere-layout.mjs` → `src/three/world-data/thornmere.json`.
- [x] Verification & Close-Out
  - `node tools/gen-thornmere-layout.mjs` → `Wrote src/three/world-data/thornmere.json: 6 sites, 22 landmarks.`
  - `npm run verify:thornmere` → `ALL THORNMERE CHECKS PASSED` (7 built quests, 53 stages, 767 meshes, 0 overlaps, 35,199 walkable cells, 6/6 housed)
  - `npm run verify:learn` → PASS (14 worlds, 113 quests, 469 Learn files checked, 0 XP calls)
  - `npm run verify:table` → PASS (0 failures across all quests/tours/layouts)
  - `npm run verify:story` → PASS
  - `npm run verify:docs` → PASS
  - `npm run verify:normals` → PASS
  - `npm run verify:bench` → `BENCHES OK` (773 real table stages across 7 viewports, 6740 presses)
  - `npm run build` → `✓ built in 12.98s` (`dist/art`, `dist/audio`, `dist/textures`, `dist/video` intact)

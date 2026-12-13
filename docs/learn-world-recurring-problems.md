# Recurring Problems Across Avalon Learn Worlds

Synthesized from all 21 feedback and playtest files in `docs/` (`feedback.md`, `feedback-11-01.md` through `feedback-11-29.md`, and all 11 `feedback-2026-11-*-playtest*.md` audits) plus `docs/general-problems.md`.

Use this document alongside `docs/world-fix-prompt.md` when auditing and fixing any Learn world. Every problem below appeared repeatedly across multiple worlds; assume any unaudited world has most of them until verified otherwise.

---

## Quick Index

| # | Category | Problem | Frequency |
|---|---|---|---|
| 1 | Pedagogy | Rules stated without explaining "why"; intuitive discovery skipped | 8/10 owner, 11/11 playtest |
| 2 | Pedagogy | Scientific inaccuracies and flawed physical models | 5/10 owner, multiple playtests |
| 3 | Pedagogy | Unintroduced jargon, broken notation/units, wrong primers, AP math jumps | 11/11 playtest, 6/10 owner |
| 4 | Pedagogy | Stage repetition, click-busywork, out-of-order and out-of-scope stages | 11/11 playtest, 7/10 owner |
| 5 | Evidence & Loop | Broken predict–test loop and unwanted `"Watch first"` clutter | 11/11 playtest, 9/10 owner |
| 6 | Evidence & Loop | Missing, static, out-of-range, drifting, or contradictory bench evidence | 11/11 playtest, 6/10 owner |
| 7 | Evidence & Loop | Bypassable instruments, answer giveaways, and fake-solve exploits | 11/11 playtest, 5/10 owner |
| 8 | Evidence & Loop | Leaking/unperformed miss messages, how-to Hint 1, spoiler briefings | 11/11 playtest, 5/10 owner |
| 9 | Copy & Story | Weird euphemisms, unnatural English, discouraging words, clutter copy | 9/10 owner, 11/11 playtest |
| 10 | Copy & Story | Question-card disconnects, unsupported Case Pins, broken debriefs & explainers | 11/11 playtest, 7/10 owner |
| 11 | Layout & Input | Bench/HUD overlaps, oversized cards, undersized trays, unmarked rails | 10/10 owner, 11/11 playtest |
| 12 | Layout & Input | Unusable dials, accidental 3D camera tilt, tiny dark keys, invisible targets | 11/11 playtest, 8/10 owner |
| 13 | Layout & Input | Broken, copy-pasted, spoiler, or repetitive tours | 9/10 owner, 11/11 playtest |
| 14 | State & Bugs | Softlocks, missing inputs, broken resets/3D-Off toggle, slow loads | 11/11 playtest, 6/10 owner |
| 15 | 3D & World | 2D molecules at 3D On, redundant 2D under 3D, broken particle animations | 8/10 owner, 11/11 playtest |
| 16 | 3D & World | Z-fighting (especially ship pads & buildings), exit cameras, guest reload bugs | 7/10 owner, 7/11 playtest |
| 17 | Bosses | Recycled boss phases, combat HP HUDs, obscured prompts, white-out FX | 11/11 playtest, 3/10 owner |

---

## Category 1: Pedagogy, Concept Flow & Scientific Accuracy

### 1. Rules stated without explaining "why"; intuitive discovery skipped
- **What goes wrong:** Stages assert a fact, hand over a formula, or test a rule without letting the student observe the underlying mechanism or discover the relationship first.
- **Examples:**
  - *Mirrowen:* Amorphous solids softening over a range vs crystals melting sharply stated with no molecular "why"; flat heating-curve plateau unexplained; 100 °C steam burns told instead of discovered; H-bond strength asserted.
  - *Ember Reach:* Entropy never makes the statistical jump ("more microstates → overwhelmingly more likely to spread out"); Third Law / 0 K, accessible energy levels, state functions, standard states, and Gibbs `G` introduced too fast; `q = CΔT` skipped before specific heat.
  - *Bellows:* Graham's law and molar-mass speed distributions tested without prior discovery; Kelvin introduced after negative °C; partial pressure = mole fraction × total pressure never built intuitively.
  - *Ligar / Lanternfall / Solutions:* Ionic vs covalent strength unexplained; methane (109.5°) omitted before ammonia (107°) and water (104.5°); photoelectric effect and wave-particle duality skip discovery; chromatography never explores *why* dyes travel different distances; filter misses *why* salt passes through.
- **Standard:** Every stage must make the physical cause visible and explain *why* the rule holds. Follow **see it → name it → use it → calculate with it**. Never require prior knowledge from another world or AP class without teaching it briefly first.

### 2. Scientific inaccuracies and flawed physical models
- **What goes wrong:** Statements, debriefs, or bench mechanics teach chemistry that is wrong or misleading.
- **Examples:**
  - *Solutions:* CaCl₂ stage and debrief claim "molarity counts formula units, not ions" (wrong — molarity can count either); dilution stage increases molarity by adding "stock" instead of adding water to dilute a concentrated solution.
  - *Ember Reach:* "Which samples are exothermic" (processes are exothermic, not samples; hand warmers/cold packs don't dissolve in water); tour equates "calorimeter" exclusively with "coffee cup calorimeter"; "heat of a sealed shaft" makes no physical sense.
  - *Mirrowen:* Confuses "heat" with "energy" across the IMF quest; varies the molecule instead of keeping one molecule at different temperatures for vapor pressure vs T.
  - *Ligar / Lanternfall:* Debrief implies every atom always forms a fixed number of bonds; steel alloy drawn in neat rows instead of interstitial atoms; red light passes through even when the spectrum shows zero red transmitted.
- **Standard:** Every prompt, model, simulation, and debrief must be scientifically accurate at its level of grain. Nothing taught on a bench may have to be un-taught later.

### 3. Unintroduced jargon, broken notation/units, wrong primers, and AP math jumps
- **What goes wrong:**
  - Terms, symbols, and units appear in prompts or cards before being glossed (`mol/L`, `⇌`, `K`, `Q`, `Ksp`, `pH`, `pKa`, `ΔH`, `ΔG`, `t½`, Roman numerals like `copper(II)`, `pm`, `mmHg`, `mN/m`, `Rf`, `anode/cathode`, `oxidation number`, `ligand`, `paramagnetic`, `enantiomers`).
  - Briefings dump 4–7 new terms in one box (e.g., Ember Reach `q7` s2 packs 7 terms at once).
  - Superscripts/subscripts render as plain text (`10−34`, `1023`, `Pb2+`, `N2O2`, `NO3`, `H2N–CH2–CH2–NH2`, `10^~6`, `iron[II]`); calculator constants show raw underscores; fractions use slashes (`PV/nT`) where horizontal bars read cleaner.
  - Wrong Primer attached (Kettle `q6` attaches molarity primer to mass stoichiometry; `q7` attaches equilibrium ratio primer to titration).
  - Sudden AP math jumps (`e^x`, Arrhenius `ln k` vs `1/T`, `E = hc/λ`, Henderson–Hasselbalch, 3-step salt pH, `t½ = 0.693/k`) without scaffolding, worked examples, or a visible calculator button — or awkward numbers (`293 K` instead of `300 K`) hiding proportional patterns.
- **Standard:** Use the real term on first contact with a one-clause plain gloss, then stick to that one term everywhere. Introduce at most 1–2 new terms per stage. Format all equations, fractions/ratios (using `\frac{a}{b}`, never `÷` or awkward inline slashes like `PV/nT`), scientific notation, compound units, chemical formulas, ions, isotopes, and reaction equations in LaTeX (`$...$` / `$\ce{...}$`), rendered seamlessly in Quantico on both DOM (`src/ui/math.js`) and 2D/3D canvas benches (`src/ui/math-canvas.js`). Never put `$...$` inside IDs, keys, or `check()` comparisons; double backslashes in JS/JSON strings (`\\frac`, `\\ce`). Use clean numbers (`300 K`, `600 K`, `900 K`) for proportional discovery; provide the calculator (`src/ui/calculator.js`) on any multi-step numeric stage and verify its paste behavior (never paste `4.8e14` into a `___e14` box).

### 4. Stage repetition, click-busywork, out-of-order and out-of-scope stages
- **What goes wrong:**
  - Quests pad to 7–9 stages by repeating identical mechanics 2–4 times (e.g., ~15 cuttable stages in Cinder Halo; ~1/5 of Bellows; repeated titration/buffer/sorting stages in Verdigris, Kettle, Teeter, Brinewire, Thornmere, Lodestone).
  - Tedious click loops: 8–16 clicks with 1–2 s waits (Cinder Halo `q3` s7: 14 clicks, `q5` s3: 16 clicks; Thornmere `q3` s6: 12 turns × 2 s; Lodestone `q2` s2: 8 presses × 1 s; Verdigris `q6` s7: 0.1 mL steps).
  - Out-of-scope or misplaced content: polymers/cross-links in Mirrowen, Lewis acids in Verdigris, biochemistry/ATP/phosphocreatine in Teeter, ice density misplaced in IMF quest, predict stages placed after test stages.
- **Standard:** Every stage must add a new idea, a twist, or a trap where an earlier habit fails; cut or merge duplicates. Eliminate repetitive clicking (use step sizes or direct controls so testing takes 1–3 actions). Keep scope strictly within AP/intro chemistry for that world.

---

## Category 2: Evidence Integrity, Predict–Test Loop & Feedback

### 5. Broken predict–test loop and unwanted `"Watch first"` clutter
- **What goes wrong:**
  - `"Watch first"` cards clutter stages (repeatedly flagged by owner across Ember Reach, Mirrowen, Solutions) or show tiny static frames, empty boxes (Lodestone `q6` s2), unrelated reactions (Thornmere `q5`/`q6`, Verdigris `q1`/`q3`), or animations that spoil the prediction (Mirrowen `q6` s4, `q7` s1).
  - Hardcoded `"You guessed [correct answer]"` / `"Prediction Confirmed"` / `"Your guess held"` text fires even when the student predicted a different option (Mirrowen, Brinewire, Kettle).
  - Duplicate reward copy: `"Prediction recorded. Your prediction is recorded. ..."` (all 6 predicts in Thornmere and Cinder Halo; Lodestone `q6` s2; Teeter `"Prediction locked in. Prediction."`).
  - Predict and Test ask the exact same question with the same cards, or the prediction is never compared against the test result.
  - Predict stages include a Hint button that spoils the concept before testing, or lock hints `"after a wrong answer"` on ungraded predictions.
  - Unbalanced distractors: the longest option with technical wording is reliably right, or distractors are obviously absurd.
- **Standard:** Remove `"Watch first"` cards that don't carry an honest, moving, non-spoiling setup. Dynamically read the student's actual stored prediction when referencing it on the test stage — never hardcode the right option. Remove duplicate `"Prediction recorded"` text. Remove or disable concept-spoiling hints on predict stages. Balance option lengths, tone, and plausibility.

### 6. Missing, static, out-of-range, drifting, or contradictory bench evidence
- **What goes wrong:**
  - Instruments stay blank until *after* Submit (Bellows `q1` s7, `q3` s2, `q6` s2; Teeter `q2` s5/s6).
  - Operating an instrument produces no visible physical change (Brinewire `q2` shows no coating/bubbles yet rewards describe coatings; Kettle `q9` s1 cloud probe never stretches; Ember Reach "Reaction, atom by atom" is 2–4 static dots; Cinder Halo `q1` s5 atoms don't speed up with heat; `q3` s3/s4 nucleon invisible in 234-ball cluster).
  - Bench controls cannot reach the prompt's numbers (Bellows stops at 400 K when answer is 600 K, stops at −200 °C when answer is −273 °C; Verdigris 5 mL pour cannot hit 12.5 mL; Cinder Halo clock stops before answer time and lacks `"Soak up two"` rod key; Kettle dial max 33.5 g for 83.7 g prompt).
  - Readings drift for 1–8 s or bleed state from one jar/stage to the next (Ember Reach cups carry heat into s2/s3; Kettle jar lights persist; Mirrowen piston keeps 3 atm).
  - Numbers disagree between bench, miss message, accepted tolerance, and reward/debrief (Solutions `1 kg` vs `2 kg`; Cinder Halo `25 to 5` vs `24 to 4`; Verdigris `pKa 4.74` vs `4.75`, typed `2.78` accepted while reward prints `2.79`; Kettle colour change at `23.0 mL` while reward uses `22.5 mL`; Bellows debrief bars `3.6/2.8/3.0` while text says "all equal").
- **Standard:** What is drawn is what is graded and what is quoted in misses/rewards/debriefs — derive all numbers from one pure simulation source. Reset instrument state cleanly on every stage and sample swap. Verify every stage's controls can actually reach and clearly display the evidence needed for the correct answer.

### 7. Bypassable instruments, answer giveaways, and fake-solve exploits
- **What goes wrong:**
  - Stages can be passed without ever touching the instrument (widespread across all 11 playtests).
  - Cards, labels, charts, or UI chrome print the answer: `"water: spreads"`/`"water: lumps"` (Solutions), `"Ethanoic acid"` (Thornmere `q4` s5), `"Copper (an exception)"` (Lodestone `q2` s5), green `"Lowest energy"` live badge (Lodestone `q6` s3), R1/R2/R3 matching Zero/First/Second top-to-bottom (Quicklight `q3` s4), balance printing both masses before firing (Cinder Halo `q6` s5/s7), kJ/ΔG/+°C/rule lines printed directly on cards (Mirrowen, Ember Reach, Kettle), matching colored plates under atoms (Tallow).
  - Live net-total readouts let students fiddle dials until `0 = 0` without learning chemistry (Brinewire `q1` s3, Ember Reach `q4`/`q5`, Kettle `q4` s6).
  - Arbitrary gating refuses a right answer until the student runs an unrelated reaction (Teeter `q4` s3/s4).
- **Standard:** Hide nothing about *how to operate* the bench; hide everything that encodes *the answer*. Strip giveaway labels, colour-coded hints, ordered-choice giveaways, and pre-computed net totals. Ensure the instrument is genuinely needed to gather the evidence.

### 8. Leaking/unperformed miss messages, how-to Hint 1, and spoiler briefings
- **What goes wrong:**
  - **Miss messages** either state the exact answer/factor, quote experimental measurements from tests the student *never ran* (allowing pure elimination without testing), or print bare numbers with no explanation of why they disagree.
  - **Hint Rung 1** degenerates into mechanical operating instructions ("Tap X, then press Y") because controls aren't clear on the bench; **Hint 2/3** give away the exact answer or formula key.
  - **Hint timers** vary wildly (4 s to 42 s) and unexplained `"What is this?"` chips sit next to hints.
  - **Briefings** auto-open and state the exact rule the student was supposed to discover, or show an identical worked calculation with one number swapped (turning the bench into plug-and-chug arithmetic).
- **Standard:**
  - Miss messages: name *what the bench currently shows* (only from tests actually run) and why it disagrees with the submitted answer — never quote unperformed tests, never leak the answer.
  - Hints: 3 one-sentence rungs — **1: where to look** (never how to operate a button), **2: what to compare**, **3: how to reason** (never the answer). Standardize timers.
  - Briefings: frame the problem or introduce controls only; never spoil the discovery rule or paste a copy-paste worked twin of the active stage.

---

## Category 3: Copy, Naming & Story/Debrief Alignment

### 9. Weird euphemisms, unnatural English, discouraging words, and clutter copy
- **What goes wrong:**
  - Euphemisms and metaphor names in place of real chemistry/lab words: `room` (volume), `push`/`knocks`/`gauge` (pressure), `pan`/`pot`/`rig`/`crate`/`drum`/`holder`/`seat`, `SPREAD` (entropy), `Carry the jar`, `Comes over first`, `boils lowest`, `a sloped stretch`, `canal ice grips like stone`, `runs`/`rigid`, `Larger`/`Smaller` (for `Duplicate`/`Remove`).
  - Stilted, ungrammatical, or "fancy" AI-sounding prose that no human would speak.
  - Discouraging words: `"simple"`, `"easy"`, `"simplest case"` (banned — discourages students who struggle).
  - Unnecessary clutter and feature-advertising text: `"A simulation"`, `"What you may use"` (replace with `"Helpful Information"` across all worlds), `"Case Board"` button (remove across all worlds; add `"Briefing"` in navbar), on-table how-to paragraphs that duplicate/contradict tours, `"Click or press space to advance"`, redundant legends/labels.
  - Mixed US/UK spelling (`colour`/`color`, `vapour`/`vapor`, `armour`/`armor`, `oxidised`/`oxidized`, `Aluminium`/`Aluminum`).
- **Standard:** Write plain, direct, natural English (US spelling consistently). Use real lab and chemistry terms glossed once in plain words. Ban `"simple"`/`"easy"`/`"simplest"`. Delete every sentence or label that isn't strictly needed to operate or reason.

### 10. Question-card disconnects, unsupported Case Pins, and broken debriefs & explainers
- **What goes wrong:**
  - Quest opening question card doesn't connect to Stage 1 (e.g., tar → hydrogens on two carbons; eating steel → boiling points; unknown acid → known 0.100 M acid) or drops unexplained lore jargon (`Fifth Guild`, `silencer bay`, `manifold`).
  - Debrief Case Pins are missing, vague ("Tons"), or assert plot conclusions no bench ever measured (Thornmere boss claims "thick lead plates block nuclear radiation" when neither appeared; Cinder Halo boss says "not alchemy" contradicting its own Phase 3 transmutation; Verdigris/Lodestone/Quicklight bosses invent unproved plot reveals).
  - Debrief slides show wrong/recycled backgrounds (Quicklight `q4`/`q5`/boss all show `q1`'s graph; Verdigris `q1`/`q2` mismatched; Cinder Halo boss shows control rods for casks/coolant), omit half the quest's stages, add untaught topics, print raw `[object Object]` / `10^~6`, or render ~8 px captions.
  - **Explainer animations** violate the owner's hard rules: they include interactive buttons/sliders, embed text/paragraphs inside the animation canvas, bundle too many concepts at once, or sit as static text cards instead of animating the mechanism.
  - Rewards are bottom text strips that introduce new terms instead of briefly confirming what was seen.
- **Standard:**
  - Stage 1 must directly pick up the quest's opening question card. Every Case Pin must follow strictly from evidence the student actually measured on the world's benches.
  - Every debrief must cover the actual stages played, match bench numbers/visuals, use legible captions, and introduce zero untaught concepts.
  - **Explainer animations must be passive (no buttons/sliders), show one concept at a time, animate the actual mechanism, and contain NO text inside the animation itself** (at most a tiny essential label like an angle `109.5°` or `σ`/`π`).
  - Reward cards stay ≤ 40 words, confirm only what was observed, and never introduce new concepts.

---

## Category 4: Tabletop Layout, Controls & Input Mechanics

### 11. Bench/HUD overlaps, oversized cards, undersized trays, and unmarked rails
- **What goes wrong:** (Appears in **10/10** owner files and **11/11** playtest files — the single most persistent bug class.)
  - Draggable cards are wider/taller than their slots/trays: they overhang and cover slot labels, stack invisibly on top of each other, spill onto instruments, or shrink into unreadable 10 px chips.
  - Card pools reflow when one card is picked up, shifting the next card out from under the cursor; displaced cards get dropped onto instruments or flung off-table instead of returning neatly to their home row.
  - Ranking rails lack distinct numbered slots and reshuffle unpredictably.
  - Seated cards, jars, tanks, and pH meters cover dial knobs, `Dilute` buttons, balance readouts, legends, or particle windows.
  - 3D props (e.g., Quicklight glass vessel boxes) overlap graph axes, curves, and dials.
  - Boss HUDs, pinned miss banners, hint panels, and `"Notebook updated"` toasts cover prompts, rails, controls, or `Next stage` buttons — or push the bench up 40 px so drags miss.
  - Answer slots lack a clear `"Answer"` label; graph y-axes lack labels; calculator sits behind the 3D bench in z-order/pointer events (dragging the calculator drags the bench).
- **Standard:**
  - Every slot/tray must be sized to hold all assigned cards without overhang, stacking, or covering its own label. Keep card pools fixed-position (no reflow on pickup) and return displaced cards to their home slot. Give ranking rails explicit numbered slots.
  - Label every answer slot `"Answer"` and every graph axis with quantity + unit.
  - Keep HUD overlays (boss bar, miss banner, hints, toasts, calculator) in non-overlapping screen regions with higher pointer priority than the 3D canvas, and never shift bench coordinates when a banner opens.

### 12. Unusable dials, accidental 3D camera tilt, tiny dark keys, and invisible targets
- **What goes wrong:**
  - Dial knobs are 5–12 px, stacked within a knob-width of each other, clipped under plate edges, or buried under 3D props. Interaction rules contradict each other across benches (knob-drag only vs track-click only vs 220 px drag; horizontal slider driving a vertical list; inverted heater dial; non-continuous stops; stuck giant orange pop-up word in Verdigris).
  - Missing a dial knob by 3 px tilts/spins the 3D bench camera with no auto-return or reset button.
  - Primary action keys (`Count`, `Run`, `Fire Neutron`, `Pour`, `Move Electrons`, `Add Ammonia`, `Test`) are tiny dark-on-dark strips that look disabled/invisible; critical text on cards, logs, and axes is 4–8 px (e.g., `0.010` and `0.040` truncated to `0.0`); interactive targets are 3 px lone-pair dots or translucent 0.28-opacity 3D spheres offset from labels.
  - Unintuitive indirect tools (`"Marks an atom"` tool instead of clicking the atom; clunky protractor; hidden `FLIP`/`LARGER`/`SMALLER` buttons; dead `"Tap your choice"` plates; undocumented 3-state tap cycles).
- **Standard:**
  - Replace fiddly dials with direct clicks, clear segmented buttons, or wide, high-contrast sliders that respond to **both** knob drag and track tap, with ≥ 28 px hit targets and clear spacing. Never use a horizontal slider for a vertical list; never invert left-to-right increases.
  - Prevent accidental camera rotation near controls (or provide a one-click camera reset / snap-back).
  - Style primary action keys with clear contrast and legible sizing; enforce minimum readable font sizes on all cards, logs, and axes (no truncated decimals). Make all tap targets clearly visible and ≥ 28 px, and show contextual actions (`Flip`, `Duplicate`, `Remove`) visibly when relevant.

### 13. Broken, copy-pasted, spoiler, or repetitive tours
- **What goes wrong:**
  - Stock tour templates pasted onto benches that lack those controls (citing dials, rings, lens, probe, pan, shield slots, or generic `"press the test key"`).
  - Wrong canned scenes (Ember Reach predict tours load `q1-flow`'s bench), steps in backwards order, unclosed tour boxes persisting into the next stage, camera shifts misaligning drag targets, or missing/glitchy pointer animations.
  - Tours spoil the answer (pointer executes the solution, or Vess lectures the chemistry rule before testing).
  - Repetitive how-to-submit tours (`"Tap the statement, press Submit"`) popping up on later stages.
  - Essential chemistry definitions or controls buried inside an optional tour that students may skip.
- **Standard:**
  - **Remove all tours that merely explain how to submit** (or drag a card to an answer slot). Auto-show a tour **only the first time a genuinely new instrument or control type appears**.
  - Audit every tour step against the actual fixtures present on that stage: exact button labels, valid targets, no non-existent controls, clean pointer animation, and zero chemistry spoilers.
  - Never hide essential definitions or required operating rules exclusively inside an optional tour.

---

## Category 5: State, Bugs, 3D Visuals, World & Bosses

### 14. Softlocks, missing inputs, broken resets/3D-Off toggle, and slow loads
- **What goes wrong:**
  - Hard blockers: missing text input (Lodestone boss p3), dead `Play` button (Quicklight `q6` s5), fighting gates (Lodestone `q6` s5/s6), missing flip button (Ligar), vanished dragged electrons (Ligar), ungrabbable stacked tanks (Bellows `q4` s2), covered samples (Tallow).
  - `Next stage` fails to rebuild bench (Teeter boss p3) or requires two clicks (Cinder Halo `q1` s8); toggling `3D Off` mid-bench leaves a dead static painting until reload (Teeter, Brinewire); typed answer box appends instead of clearing after a miss (`12` + `8` → `812.0`); Restart fails to clear marks or empties vials; calculator stays open across stages; `FINDINGS` card leaks answers or logs toast text.
  - 20–85 s bench build times (Mirrowen `q3`–`q7`).
- **Standard:** Every stage must be completable end-to-end in both 3D On and 3D Off, with clean state reset on stage transition, sample swap, Undo, and Restart. Clear typed inputs on miss/reset. Verify `FINDINGS` logs only verified past discoveries.

### 15. 2D molecules at 3D On, redundant 2D under 3D, and broken particle animations
- **What goes wrong:**
  - Molecules drawn as flat 2D diagrams/dots at 3D On (explicit owner rule: **NEVER have a 2D molecule representation at 3D On** — use 3D models like Ligar).
  - Redundant 2D circle/orbit projections rendered directly underneath 3D spheres/molecules/orbitals, creating visual clutter.
  - Broken particle/molecular physics: atoms detaching from bonds while wiggling, particles spiraling/freezing/vanishing/falling out of containers, upside-down-V water molecules, lone pairs looking like atoms instead of lobes, electrons as icosahedrons or moving too fast to count, stray green motion streaks/double rings/grey squares, bond backbones sitting still while spheres drift to them.
- **Standard:** At 3D On, every molecule, orbital, lattice, and particle container is true 3D (keep 2D flat only for inherently flat artifacts like graphs, spectra, and tables, and for 3D Off). Remove 2D shadow/underlay projections beneath 3D models. Keep bonded atoms rigidly/elastically attached, contain particles inside vessel walls, and animate processes visibly (dissolving, boiling, colliding, transferring electrons/protons).

### 16. Z-fighting (especially ship pads & buildings), exit cameras, and guest reload bugs
- **What goes wrong:**
  - **Ship pad z-fighting** across Learn worlds (owner explicitly flagged to fix in ALL worlds), plus z-fighting on building walls/edges, cliffs, airlock hinges, tray edges, and reference strips.
  - Reloading mid-bench wipes guest progress/`team_id` and redirects to `#/onboarding` (or makes the ship vanish).
  - Exiting a bench leaves the player 1 m from a blank wall/crate facing away from the path; `W` key doesn't move or walks away from Bench 1; 1–2 min flights with unlabeled Skip; Sites list stage-count mismatches; overly dark benches.
- **Standard:** Eliminate coplanar overlapping meshes (offset pads/decals/trim cleanly or merge without coplanar faces; verify with `verify:<world>`). Orient exit cameras along the path toward the next bench with clear sightlines. Preserve guest state on reload and verify Sites list stage counts match `curriculum.js`.

### 17. Recycled boss phases, combat HP HUDs, obscured prompts, and white-out FX
- **What goes wrong:**
  - Boss encounters verbatim-replay 5 earlier bench stages.
  - Combat HP bars (`1000 / 1000`, `-67` damage) contradict the "trials, not combat" doctrine; boss HUD (`PHASE n OF 5`, `TRIALS`, `RIG`) is unexplained and overlaps prompts, miss bars, or rails.
  - Boss model is invisible during phases, bench shrinks to 1/3 screen, or hit/defeat effects trigger full-screen white-out blooms (banned by SCOURED PLATE), untextured white silhouettes, or camera lurches.
  - Premature `"Dispersed"` text after Phase 1 of 5.
- **Standard:** Boss phases should combine or twist the world's concepts (never introduce new ones, never merely copy-paste earlier stages verbatim), use clean non-overlapping trial indicators (no HP damage numbers), keep the bench full-size and legible, and use restrained SCOURED PLATE feedback (no white-out blooms or camera lurches).

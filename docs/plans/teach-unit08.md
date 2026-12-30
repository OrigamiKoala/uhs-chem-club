# Teaching Overhaul Plan: Unit 08 — Teeter (Equilibrium)

Plan and progress log following `docs/prompts/teach-world.md` for `unit08`.

## 1. Chain of Ideas (Before → After)

### Before
- **q1-both** (7 stages): Stage 1 starts with `see: 'isomer-flip'` and a briefing that gives away the reverse reaction before testing. Stages 2–5 lack bridge cards connecting each discovery to the next question. Stage 4 reward can exceed 40 words with the verdict prefix. Colons stand in for commas in multiple error messages and rewards.
- **q2-k** (7 stages): Drops "Each substance is raised to the power of its coefficient" with no collision reason, even though `meetFixture` exists in the kit. `s3-powers` shows `see: 'k-expression'` before testing, leaking the answer. Stage 5 (Find $K$) reward writes `[NO2]` and $K$ for a pressure-based $K_p$ vessel. British "litre" appears in s2. Stages 6–7 lack bridges and scientific-notation setup.
- **q3-q** (6 stages): Predict stage (s2) gives no anchor to compute $Q$ before guessing. Stage 3 reward treats "All the isobutane turns back" as matching the prediction. Stage 5 does not explain why equal pressures shifted opposite ways. Stage 6 has no `briefing.worked` and no `reward.math`, and Hint 1 refers to a formula not printed on the plate.
- **q4-properties** (4 stages): `s1-reverse` shows `see: 'k-invert'` and `s3-double` shows `see: 'k-double'`, both leaking answers before testing. Hints and error messages hand over arithmetic (`2.50 × 1.40`, `4^2`). No stage practices combining two rules (flip + double), even though the question bank tests it. No `reward.math` explainers.
- **q5-ice** (7 stages): Stage 1 Hint 3 and miss give away `+2x`. Stage 3 prints a cheat-sheet formula plaque on the bench. Stages 5 and 7 have typed calculations with no `briefing.worked` and no `reward.math`. Stage 5 plaque prints the $K$ formula. Stage 6 lacks a bridge asking whether small $K$ alone guarantees under 5% reacts.
- **q6-lean** (8 stages): Stage 1 uses misleading slogan "nature tries to bounce back and undo the change" and shows `see: 'le-chatelier-bounce'` before testing. Stage 5 hints and reward refer to non-existent rate lines and energy hills; Stage 6 reward also refers to a non-existent "hilltop". Colon-as-comma splices appear across rewards and choices.
- **q7-dissolve** (7 stages): Stage 1 asks "After how many solid additions..." while grading only that the water is saturated when submitted. Stage 3 (typed) has no `briefing.worked` and no `reward.math`. Stage 4 predict does not introduce $K_{sp} = 4s^3$ so students can reason. Stage 6 leaks the answer with `see: 'common-ion-shift'` and a briefing that states the shift direction. Stage 7 has no `briefing.worked` and no `reward.math`.
- **q8-free** (7 stages): Stage 1 assumes Ember Reach ($\Delta H$, $\Delta S$, $\Delta G^\circ$) was already played. Stage 3 does not explain why $K$ depends exponentially on $\Delta G^\circ$. Stage 6 does not link multiplying $K$ values (Bench 4) to adding $\Delta G^\circ$ values. Stage 7 lacks `reward.math`.
- **boss-tipper** (5 phases): No briefings framing each phase; colon splices in refusals and rewards; Phases 2 and 5 lack `reward.math`.
- **Supporting files**: `pans-tour-min.js` has a broken `hasEmptyIceSlot` check (`.occupant` does not exist on slots), a single-vessel `pans:vsl` Tour bug, misleading `pans:tag` text for `q8-free` s2, and demo indices shifted by new stages. `glossary/teeter.js` places `le-chatelier` at stage 7 instead of 8 with a vague gloss, and has sparse `NEEDS`. `quest-story.js` `q7-dissolve` beat 4 cites `AgCl` instead of Stage 6's `BaSO₄`. `bank/unit08.json` has broken LaTeX, raw math, and `q3-q#w` teaches untaught $Q_{sp}$/$K_{sp}$/dilution instead of Bench 3's $Q$ vs $K$.

### After
- **q1-both** (7 stages): Non-leaking Stage 1 briefing (`isomer-flip` moved to Stage 2), 2-card bridges throughout, clean colons, short prediction verdicts keeping Stage 4 reward ≤ 40 words, clear cause-and-effect wording.
- **q2-k** (8 stages): Bridges from Bench 1. **NEW Stage 3 (`s3-collide`)** uses `meetFixture` so students discover why doubling $\ce{HI}$ quadruples $\ce{HI}$-$\ce{HI}$ collisions ($2^2 = 4$). `k-expression` moved from Stage 4 to Stage 6 (worked example, no leak). Stage 5 introduces $K_p$; Stage 6 uses $P_{\ce{NO2}}$ and $K_p = 6.7$. Stages 7–8 teach large/small $K$ and powers of ten with LaTeX.
- **q3-q** (6 stages): Bridges from Bench 2. Stage 2 gives $Q = 19$ vs $K = 2.0$ anchor. Stage 3 fixes the `'all'` verdict and explains reverse rate dominance. Stage 5 explains why $Q = 1/P$ makes equal pressures go opposite ways. Stage 6 adds `briefing.worked` (neighbouring $\ce{SO2}$/$\ce{O2}$/$\ce{SO3}$ mix) and `reward.math`.
- **q4-properties** (5 stages): Removes leaking `k-invert`/`k-double` from s1 and s3 (moved to s5 review), adds `reward.math` to all calculation stages, removes handed-over arithmetic in hints/misses. **NEW Stage 5 (`s6-combine`)** practices combining Flip + Double on $\ce{N2O4 <=> 2 NO2}$ ($K = 0.250 \to \ce{4 NO2 <=> 2 N2O4}$, $K = 16$) with `briefing.worked`, `reward.math`, and slip refusals.
- **q5-ice** (7 stages): Removes `+2x` leak in s1, removes formula cheat-sheet plaques from s3 and s5, adds `briefing.worked` and `reward.math` to s5 and s7, bridges s6 dilution test, and cleans all colons.
- **q6-lean** (8 stages): Replaces "nature tries to bounce back" with real collision/$Q$-vs-$K$ mechanism; moves `le-chatelier-bounce` to s8. Fixes s5 and s6 hints/rewards to match what is actually drawn on the bench (no phantom hills/rate lines). Glosses partial pressure (s4), exothermic/endothermic (s5), and cleans every colon splice.
- **q7-dissolve** (7 stages): Aligns s1 prompt with its graded action. Adds `briefing.worked` ($\ce{AgBr}$) and `reward.math` ($\ce{AgCl}$) to s3. Sets up $K_{sp} = 4s^3$ before s4 predict; adds `reward.math` to s5. Removes s6 leak (`common-ion-shift` moved to s7). Adds `briefing.worked` ($\ce{CaF2}$) and `reward.math` (Mix 1–3) to s7.
- **q8-free** (7 stages): Stage 1 teaches $\Delta H$, $\Delta S$, kelvin, and $\Delta G^\circ = \Delta H - T\Delta S$ from scratch (no Ember Reach assumption). Stage 3 explains exponential link between $\Delta G^\circ$ and $K$. Stage 6 links multiplying $K$ (Bench 4) to adding $\Delta G^\circ$ (Bench 8). Stage 7 adds `reward.math`.
- **boss-tipper** (5 phases): Adds 1–2 sentence briefings on all 5 phases, cleans colon splices while preserving check regexes, adds `reward.math` on Phases 2 and 5.
- **Supporting files**: Tour bugs fixed, glossary updated (`le-chatelier` stage 8 + `NEEDS`), `quest-story.js` aligned to `BaSO₄`, `bank/unit08.json` `q3-q#w` rewritten for $Q$ vs $K$ with all LaTeX cleaned, `PRODUCT.md` updated (`1156` → `1158`).

## 2. Knowledge Table (Play Order)

| Stage | Uses | Teaches | Where Taught / Fix |
| --- | --- | --- | --- |
| `q1-both` s1 | particle view, graph, Run | chemical reaction, reversible reaction | s1 2-part briefing (no `isomer-flip` leak) |
| `q1-both` s2 | reversible reaction, graph flattening | reactions settle without using all reactant | s2 2-part briefing (`isomer-flip`) |
| `q1-both` s3 | flat graph, reversible change | predicting particle activity at flat graph | s3 briefing |
| `q1-both` s4 | starred particles, rate graph | rate, dynamic equilibrium | s4 briefing; reward defines both |
| `q1-both` s5 | dashed reference line, equilibrium | same equilibrium from either side | s5 2-part briefing |
| `q1-both` s6 | rate, equal-rate balance | reactant, product; rates equal ≠ amounts equal | s6 2-part briefing (`dynamic-eq`) |
| `q1-both` s7 | reversible vs one-way | single arrow ($\to$) vs double arrow ($\rightleftharpoons$) | s7 2-part briefing |
| `q2-k` s1 | reversible equilibrium, starting totals | predicting what different starts share | s1 2-part briefing bridging from Bench 1 |
| `q2-k` s2 | mole, mol/L, ratio board | concentration, equilibrium constant $K$ | `NEEDS: ['mole', 'ratio']`; s2 2-part briefing |
| `q2-k` s3 | collisions, doubling one species | why 2 molecules colliding scales as $[X]^2$ | **NEW stage** (`meetFixture`) |
| `q2-k` s4 | collision scaling, `[ ]`, ratio board | coefficients become exponents, $K_c$ | s4 2-part briefing (no `k-expression` leak) |
| `q2-k` s5 | (s), (g), atm, solid density | solids left out of $K$, gas constant $K_p$ | s5 2-part briefing |
| `q2-k` s6 | $K_p$, exponents, sig figs | calculating $K$ from equilibrium bars | `NEEDS: ['ratio']`; s6 2-part (`k-expression`) + `worked` + `reward.math` |
| `q2-k` s7 | $K$ as products/reactants | large $K$ means mostly product | s7 briefing |
| `q2-k` s8 | powers of ten ($10^4, 10^{-6}$) | small $K$ means mostly reactant | `NEEDS: ['tens']`; s8 2-part briefing |
| `q3-q` s1 | $K$, products/reactants, test vessel | reaction quotient $Q$, $Q = K$ at equilibrium | `NEEDS: ['ratio']`; s1 2-part briefing |
| `q3-q` s2 | $Q$ vs $K$ ($19$ vs $2.0$) | predicting direction when $Q > K$ | s2 briefing with concrete $Q$ anchor |
| `q3-q` s3 | $Q > K$, particle bars | $Q > K$ shifts toward reactants | s3 briefing; fixed `'all'` verdict |
| `q3-q` s4 | $Q < K$, equal amounts | equal amounts ≠ equilibrium ($Q < K \to$ forward) | s4 briefing |
| `q3-q` s5 | squared denominator, $K_p$ | magnitude matters with exponents ($Q = 1/P$) | s5 2-part briefing |
| `q3-q` s6 | $Q$ formula with 3 species, calculator | sorting mixtures by $Q$ vs $K$ | `NEEDS: ['ratio']`; s6 2-part + `worked` + `reward.math` |
| `q4-properties` s1 | $K$, ratio board, flipping equation | reversing an equation gives $1/K$ | s1 2-part briefing (no `k-invert` leak) + `reward.math` |
| `q4-properties` s2 | exponents in $K$ | predicting effect of doubling coefficients | s2 briefing |
| `q4-properties` s3 | $K$ analyzer, Double reaction | doubling coefficients squares $K$ ($K^2$) | s3 2-part briefing (no `k-double` leak) + `reward.math` |
| `q4-properties` s4 | two linked reactions, ratio board | adding reactions multiplies $K$ ($K_1 K_2$) | s4 2-part briefing + `reward.math` |
| `q4-properties` s5 | flip + double rules, $K$ analyzer | combining two rules ($1/K$, then square) | **NEW stage** + `worked` + `reward.math` |
| `q5-ice` s1 | coefficients, equilibrium bars | tracking changes with unknown $x$ | s1 2-part briefing (no `+2x` leak) |
| `q5-ice` s2 | $x$, signs ($-$/$+$) | ICE table (Initial, Change, Equilibrium) | s2 2-part briefing |
| `q5-ice` s3 | ICE row, square root, algebra | solving perfect-square ICE for $x$ | `NEEDS: ['amount']`; s3 2-part + `worked` + `reward.math` |
| `q5-ice` s4 | small $K$ ($0.0059$) vs large $K$ | predicting small extent of reaction | s4 briefing |
| `q5-ice` s5 | $1.0 - x \approx 1.0$, 5% rule | small-$x$ approximation | s5 2-part + `worked` + `reward.math` |
| `q5-ice` s6 | % reacted, starting concentration | small-$x$ depends on both $K$ and initial conc. | s6 2-part briefing |
| `q5-ice` s7 | ICE backwards from 1 reading | finding $K$ from one equilibrium amount | s7 2-part + `worked` + `reward.math` |
| `q6-lean` s1 | $Q$ vs $K$, Haber equation | adding reactant lowers $Q < K \to$ shifts forward | s1 2-part briefing (real mechanism, no slogan) |
| `q6-lean` s2 | piston, gas molecule count (4 vs 2) | compressing favors fewer gas molecules | s2 2-part briefing |
| `q6-lean` s3 | fixed volume, unreactive gas | predicting effect of adding argon | s3 briefing |
| `q6-lean` s4 | partial pressure, total pressure | inert gas at fixed $V$ does not change $Q$ | s4 briefing glossing partial pressure |
| `q6-lean` s5 | exo/endo, temperature dial | only temperature changes $K$ | s5 2-part (`exo-endo`); fixed hints/reward |
| `q6-lean` s6 | reaction rate, final equilibrium | catalyst speeds both ways without changing $K$ | s6 2-part briefing; fixed reward |
| `q6-lean` s7 | removing product, $Q < K$ | partial restoration; draining keeps reaction going | s7 2-part briefing |
| `q6-lean` s8 | all disturbances, $Q/K$ scale | Le Chatelier's principle (summary sort) | s8 2-part (`le-chatelier-bounce`) |
| `q7-dissolve` s1 | ionic solid, ions, beaker | saturated solution (solid $\rightleftharpoons$ ions) | `NEEDS: ['ions']`; s1 2-part; aligned prompt |
| `q7-dissolve` s2 | solids left out, exponents | solubility product $K_{sp}$ | s2 2-part briefing |
| `q7-dissolve` s3 | ICE table, $K_{sp} = s^2$, sci notation | molar solubility $s$ | `NEEDS: ['amount', 'tens']`; s3 2-part + `worked` ($\ce{AgBr}$) + `reward.math` |
| `q7-dissolve` s4 | $1:1$ ($s^2$) vs $2:1$ ($4s^3$) | predicting which salt dissolves more | s4 2-part briefing |
| `q7-dissolve` s5 | dissolved salt ($s$) vs ion ($2s$) | $K_{sp}$ ranks solubility only for same ion ratio | s5 briefing + `reward.math` |
| `q7-dissolve` s6 | Bench 6, $\ce{SO4^{2-}}$ added | precipitate, common-ion effect | s6 2-part briefing (no `common-ion-shift` leak) |
| `q7-dissolve` s7 | $Q$ vs $K_{sp}$, calculator | predicting precipitation | `NEEDS: ['tens']`; s7 2-part (`common-ion-shift`) + `worked` ($\ce{CaF2}$) + `reward.math` |
| `q8-free` s1 | $\Delta H$, $\Delta S$, K, $\Delta G^\circ$ | predicting equilibrium for $\Delta G^\circ > 0$ | s1 3-part briefing (`exo-endo`, `energy-rungs`) |
| `q8-free` s2 | equilibrium bars, $\Delta G^\circ$ | more negative $\Delta G^\circ \to$ more product | s2 briefing |
| `q8-free` s3 | $e^x$, $R$, kJ→J, exponential link | calculating $K = e^{-\Delta G^\circ / RT}$ | `NEEDS: ['log']`; s3 2-part + `worked` + `reward.math` |
| `q8-free` s4 | $\Delta H$, $T\Delta S$, Bench 7 salts | dissolving requires $\Delta G < 0$ | s4 2-part (`spontaneous-bars`) |
| `q8-free` s5 | cooling water, thermometer | entropy gain can outweigh positive $\Delta H$ | s5 briefing |
| `q8-free` s6 | Bench 4 $K_1 K_2$, ATP/ADP/$\text{P}_i$ | coupled reactions add $\Delta G^\circ$ | s6 2-part briefing |
| `q8-free` s7 | $\Delta H - T\Delta S$ across 3 reactions | lowest $\Delta G^\circ$ gives largest $K$ | s7 briefing + `reward.math` |
| `boss-tipper` p1–p5 | Benches 1, 2, 3, 6, 5 | combined equilibrium checks | briefings p1–p5; `reward.math` on p2 & p5 |

## 3. Stage Count Summary

| Quest | Before | After | Change |
| --- | --- | --- | --- |
| `q1-both` | 7 | 7 | Multi-card briefings, moved `isomer-flip`, clean colons |
| `q2-k` | 7 | 8 | **+s3 `s3-collide` (`meetFixture`)**, moved `k-expression`, $K_p$ fix |
| `q3-q` | 6 | 6 | Bridges, fixed s3 verdict, s6 `worked` + `reward.math` |
| `q4-properties` | 4 | 5 | Removed leaks, `reward.math`, **+s5 `s6-combine` (flip + double)** |
| `q5-ice` | 7 | 7 | Removed leaks & plaques, s5 & s7 `worked` + `reward.math` |
| `q6-lean` | 8 | 8 | Real mechanism, fixed s5–s6 phantom hill refs, moved `le-chatelier-bounce` |
| `q7-dissolve` | 7 | 7 | Fixed s1 prompt, removed s6 leak, s3/s5/s7 math explainers |
| `q8-free` | 7 | 7 | Self-contained s1 briefing, Bench 4→8 link, s7 `reward.math` |
| `boss-tipper` | 5 | 5 | Briefings p1–p5, `reward.math` on p2 & p5 |
| **Total** | **58** | **60** | **+2 stages** (`1157` → `1159` total game stages) |

## 4. Progress Checklist
- [x] Step 1: Plan & audit notes created
- [x] Step 2: Tour bug fixes (`pans-tour-min.js`)
- [x] Step 3.1: `q1-both.js`
- [x] Step 3.2: `q2-k.js` (7 → 8 stages)
- [x] Step 3.3: `q3-q.js`
- [x] Step 3.4: `q4-properties.js` (4 → 5 stages)
- [x] Step 3.5: `q5-ice.js`
- [x] Step 3.6: `q6-lean.js`
- [x] Step 3.7: `q7-dissolve.js`
- [x] Step 3.8: `q8-free.js`
- [x] Step 3.9: `boss-tipper.js`
- [x] Step 4: Supporting files (`unit08-equilibrium.js`, `glossary/teeter.js`, `quest-story.js`, `stage-story.js`, `bank/unit08.json`, `PRODUCT.md`, `tools/lib/teeter-q2-checks.mjs`, `tools/lib/teeter-q4-checks.mjs`, `tools/lib/teeter-boss-checks.mjs`)
- [x] Step 5: Targeted verify checks (all 10 green)
- [x] Step 6: Beginner subagent read-through (4 parallel subagents) + polish fixes applied
- [x] Step 7: Screenshot changed tables & inspect (`3D Off` desktop 1440×900 + phone sideways 844×390); fixed `pans-meet.js` `Double HI` button overlap + 4 orphan-comma prompts (`q5-ice.js` s3/s5, `q7-dissolve.js` s3, `boss-tipper.js` p5) and re-verified cleanly
- [x] Step 8: Layout report (`--write --lower unit08` wrote 60 stage floors), `npm run verify` (77/79 passed, 0 failures in `unit08`), and `npm run build` (built cleanly in 14.38s)

## 5. Verification Notes
- **unit08 checks (all passed inside `npm run verify`):** `verify:teeter#1`, `verify:teeter#2` (`check-teeter-text.mjs`), `verify:teaching#3` (`verify-teaching-teeter.mjs`), `verify:layout`, `verify:bench`, `verify:table`, `verify:learn`, `verify:choice`, `verify:pacing`, `verify:story`, `verify:math`, `verify:mathx`, `verify:concepts`, `verify:words`.
- **Two unrelated failures in `npm run verify` (not modified):**
  - `verify:docs`: `PRODUCT.md` reads `1159` stages (our `+2` delta from `1157`), while the live registry totals `1164` because of concurrent uncommitted changes in `unit07`/`unit09`.
  - `verify:visuals`: 3 failures in untouched `unit05/q6-entropy` (`spread: does not follow the student's change`, `crystal: the 3D dress stands still`, `crystal: does not follow the student's change`).
- **`npm run build`:** Exit 0 (`✓ built in 14.38s`).
- **Visual inspection:** `unit08/q2-k:3`, `unit08/q4-properties:5`, and `unit08/q5-ice:3,5` checked at `3D Off` desktop (`1440×900`) and phone sideways (`844×390`); re-shot `q2-k:3` and `q5-ice:3,5` after fixing both visual defects.

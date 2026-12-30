# Teaching Overhaul Plan: Unit 05 — Ember Reach (Thermodynamics)

Plan and progress log following `docs/prompts/teach-world.md` for `unit05`.

## 1. Chain of Ideas (Before → After)

### Before
- **q1-flow** (4 stages): `s1` packs temperature, heat, and thermal equilibrium into one 2-sentence card; `s2`–`s3` have double colons in prompts and no bridge cards; `s3` miss message leaks `"because the spark cooled almost instantly"`; `s4` packs system, surroundings, exothermic, and endothermic into one card.
- **q2-calorimetry** (7 stages): `s2` introduces `$q = C \Delta T$` before the student compares equal rises; jumps straight to typed `$q = m c \Delta T$` with no proportional scaling stage (`1 g by 1 °C → more grams → more degrees`); `s5` (metal fitting) has no worked example and uses British `Aluminium`; `s6` (heat of fusion) leaks `~418 J` and `~3,758 J` in Hint 1 and has no worked example; `s7` (ice to steam) has no worked example and copies `$q = C \Delta T$` onto its reference plaque.
- **q3-enthalpy** (6 stages): `s1`–`s4` have no `briefing.worked` or `reward.math`; `s3` prints copy-paste formulas on its plaque; `s4` assumes molar mass conversion with no worked case; `s5` prediction gives no tension (heat per mole vs. light molar mass) to reason from.
- **q4-bonds** (6 stages): `s1` has no bridge card explaining chemical bonds; `s2` uses `Takes in` / `Gives out` instead of `Absorbs` / `Releases` and has a broken colon in the prompt; `s4` Hint 2 says `N-O` instead of `N=O`; `s5` prompt is a yes/no question mismatched with warm/cool/same choices, and Hint 1 tells students to read hidden totals; `s6` derives nothing, has no worked example, and leaks `H-Cl` and `2` in Hint 1 and blank message.
- **q5-hess** (6 stages): `s1` has a double colon; `s2` prompt asks a yes/no question instead of building both routes and Hint 2 tells exact tray placement; `s4` miss message leaks the answer; `s5` has no `reward.math`; `s6` is static (no `rxnFixture`), copies the formula onto its plaque, has no `briefing.worked`/`reward.math`, and leaks `-965.1` and `-74.8` in its miss message.
- **q6-entropy** (9 stages): `s3` reward uses `Entropy` before `s4` introduces it and doesn't require moving the `Particles` dial; `s5` and `s7` miss messages leak the answer; `s7` doesn't define `kelvin` or require moving the `Cool to` dial; `s8` plaque prints untaught `(Nernst theorem)`; `s9` doesn't warn that pure elements have $S^\circ > 0$ at $298\text{ K}$.
- **q7-gibbs** (7 stages): `s2` leaks the sign answer in Hint 2 and miss message, uses British `favour`, and doesn't explain why $T$ weights $\Delta S$; `s3` reward has double colons; `s5` omits the kinetic limit ($\Delta G < 0$ ≠ fast); `s6` has no briefing, no `briefing.worked`, and no `reward.math`; `s7` has double colons in its briefing and copies the formula onto its plaque; CED 9.6 (coupled reactions) has no stage.
- **boss-crucible** (5 phases): no briefings and no `reward.math` on any phase; Phase 4 fallback miss leaks the formula; Phase 5 doesn't link back to Benches 5–6's limestone reaction.
- **Supporting files**: `glossary/ember.js` uses wrong primer `'amount'` (concentration!) instead of `'mole'`/`'ratio'`/`'tens'` and lacks `heat-capacity`, `molar-mass`, `state-function`, `standard-state`, `third-law`, `coupled-reactions`; `heat-tour-min.js` hardcodes `"Shake"` instead of `f.runLabel`; `bank/unit05.json` has broken LaTeX fractions (`483 $\frac{600}{298}$`), false chemistry in `q6-entropy#b2` ($\ce{CO2}$ vs $\ce{CH4}$ atom count), and prereq leaks in `q1-flow#2`, `q1-flow#w`, and `q6-entropy#w`.

### After
- **q1-flow** (4 stages): `briefing.parts` split one idea per card (`heat-flow`, `exo-endo`); bridges between every stage; fixed colons and spark/tank card labels; removed leak from `s3` miss message.
- **q2-calorimetry** (7 → 8 stages): removed premature `$q = C\Delta T$` from `s2`; added NEW `s3-build-eq` building $q = mc\Delta T$ from proportional scaling; added `briefing.worked` + `reward.math` on `s5` (`reward.math`), `s6`, `s7`, and `s8`; `Aluminium` → `Aluminum`; removed Hint 1 leak on `s7`; removed copy-paste formulas from plaques.
- **q3-enthalpy** (6 stages): added `briefing.parts` (`mole-batch`, `exo-endo`, `moles-scoops`), `briefing.worked`, and `reward.math` on `s1`–`s4`; removed copy-paste formulas from `s3` plaque; gave `s5` prediction real per-mole vs. per-gram tension; added bridge card on `s6`.
- **q4-bonds** (6 stages): added bridge `briefing.parts` (`bond-molecule`); unified `Absorbs`/`Releases` vocabulary in `s2`; added `reward.math` on `s3`; fixed `s4` Hint 2 (`N=O`); fixed `s5` prompt/choice mismatch and Hint 1; added `briefing.worked` + `reward.math` on `s6` and removed leaks from Hint 1 and blank check.
- **q5-hess** (6 stages): fixed `s1` colon; matched `s2` prompt to building routes and softened Hint 2; added `briefing.parts` explaining why flipping/doubling changes $\Delta H$ (`s3`) and standard state shortcut (`s4`); fixed `s4` miss leak; added `reward.math` on `s5`; made `s6` dynamic with `rxnFixture`, added `briefing.worked` + `reward.math`, removed plaque formula, and removed subtotal leaks from miss message.
- **q6-entropy** (9 stages): added bridge `briefing.parts`; renamed `s3` reward title (no early `entropy`) and required turning `Particles` dial; fixed `s5`/`s7` miss leaks; defined `kelvin`/`absolute zero` and required turning `Cool to` dial on `s7`; replaced `(Nernst theorem)` with `($S = 0$ at $0\text{ K}$)` on `s8`; warned that elements have $S^\circ > 0$ at $298\text{ K}$ on `s9`.
- **q7-gibbs** (7 → 8 stages): split `s2` briefing explaining total entropy and why $T$ weights $\Delta S$, fixed `favor`, removed leaks; fixed `s3` reward colon and `s7` briefing colons; added kinetic limit ($\Delta G < 0$ ≠ fast) on `s5`; added briefing + `briefing.worked` + `reward.math` on `s6`; added NEW `s8` (`s7-couple`, CED 9.6 coupled reactions using `stackFixture` with `symbol: 'ΔG'`).
- **boss-crucible** (5 phases): added concise briefings and `reward.math` on all 5 phases; softened Phase 4 fallback miss; linked Phase 5 to limestone in Benches 5–6.

## 2. Knowledge Table (Play Order)

| Stage | Uses | Teaches | Where Taught / Fix |
| --- | --- | --- | --- |
| `q1-flow` s1 | particles, vibrating faster | temperature, heat, thermal equilibrium | `briefing.parts` (`heat-flow`) |
| `q1-flow` s2 | average particle speed vs. amount | predict spark vs. tank | `briefing.parts` bridge from s1 |
| `q1-flow` s3 | mass, particle count, thermometer | temperature ≠ total energy | `briefing.parts` bridge from s2 |
| `q1-flow` s4 | water bath, dashed boundary | system, surroundings, exothermic, endothermic | `briefing.parts` (`exo-endo`) |
| `q2-calorimetry` s1 | mass, heat transfer | predict water vs. iron | `briefing.parts` bridge from `q1-flow` |
| `q2-calorimetry` s2 | thermometer, heater dial | joule (J), heat capacity ($C$) | `briefing.parts` (`heat-capacity`) |
| `q2-calorimetry` s3 | proportional scaling (mass, ΔT) | specific heat capacity ($c$), build $q = mc\Delta T$ | NEW stage + `reward.math` |
| `q2-calorimetry` s4 | $q = mc\Delta T$, $C = mc$ | calculate bath heat absorbed | `briefing.worked` + `reward.math` |
| `q2-calorimetry` s5 | insulated vessel, $q_{\text{rxn}} = q_{\text{water}}$ | calorimeter | `briefing.parts` + `reward.math` |
| `q2-calorimetry` s6 | $c = \frac{q}{m\Delta T}$, table | identify metal by $c$ | `briefing.worked` + `reward.math` |
| `q2-calorimetry` s7 | heating curve, flat plateau | heat of fusion | `briefing.worked` + `reward.math` |
| `q2-calorimetry` s8 | 3 sections, $1\text{ kJ} = 1{,}000\text{ J}$ | heat of vaporization, kilojoule (kJ) | `briefing.worked` + `reward.math` |
| `q3-enthalpy` s1 | mole ($6.02 \times 10^{23}$), $q$ | reactants, products, $\Delta H$ per mole | `briefing.parts` (`mole-batch`, `exo-endo`) + `worked` + `math` |
| `q3-enthalpy` s2 | moles ($n$), $\Delta H$ | $q = n\Delta H$ | `briefing.worked` + `reward.math` |
| `q3-enthalpy` s3 | $q = n\Delta H$ + $q = mc\Delta T$ | final bath temperature | `briefing.worked` + `reward.math` |
| `q3-enthalpy` s4 | coefficients, `(g)`/`(l)`, molar mass | $\Delta H$ matches equation | `briefing.parts` (`moles-scoops`) + `worked` + `math` |
| `q3-enthalpy` s5 | $\Delta H$ per mole vs. molar mass | predict fuel per gram | `briefing.parts` tension |
| `q3-enthalpy` s6 | mole dots, tank thermometer | rank fuels per gram | `briefing.parts` bridge from s5 |
| `q4-bonds` s1 | attractions between atoms | predict breaking $\ce{H-H}$ | `briefing.parts` (`bond-molecule`) |
| `q4-bonds` s2 | pulling apart vs. reversing | bond enthalpy | `briefing.parts`; unified `Absorbs`/`Releases` |
| `q4-bonds` s3 | equation coefficients, `–`/`=` lines | bonds broken vs. formed | `briefing.parts` + `reward.math` |
| `q4-bonds` s4 | strong triple/double bonds | predict $\ce{N2 + O2 -> 2 NO}$ | `briefing.parts`; fixed `N=O` hint |
| `q4-bonds` s5 | bond card energies, `≡` | endothermic bond balance | `briefing.parts`; fixed prompt & Hint 1 |
| `q4-bonds` s6 | $\Delta H \approx \text{broken} - \text{formed}$ | calculate $\Delta H$ from bonds | `briefing.worked` + `reward.math` |
| `q5-hess` s1 | two routes to $\ce{CO2}$ | predict path independence | `briefing.parts` bridge from `q4-bonds` |
| `q5-hess` s2 | reaction stack, `(s)`/`(g)`, ladder | Hess's law, state function | `briefing.parts`; matched prompt |
| `q5-hess` s3 | flipping & duplicating cards | cancel intermediate steps | `briefing.parts` (why sign/scale change) |
| `q5-hess` s4 | $25\,^\circ\text{C}$, $1\text{ atm}$, pure elements | standard state, $\Delta H^\circ_f = 0$ | `briefing.parts`; non-leaking miss |
| `q5-hess` s5 | detour down to elements & back | formation stack | `briefing.parts` + `reward.math` |
| `q5-hess` s6 | $\sum$, products $-$ reactants, coefficients | calculate $\Delta H^\circ_{\text{rxn}}$ | `rxnFixture` + `briefing.worked` + `reward.math` |
| `q6-entropy` s1 | random particle spread | predict 4 particles | `briefing.parts` bridge from `q5-hess` |
| `q6-entropy` s2 | bar chart (0–4 left) | count arrangements (16 ways) | `briefing.parts` |
| `q6-entropy` s3 | `Particles` dial, odds table | large numbers stay spread | require dial move; no early `entropy` |
| `q6-entropy` s4 | phase, gas molecule count | entropy ($S$), $\Delta S$ sign | `briefing.parts` |
| `q6-entropy` s5 | ladder rungs, `Heater` dial | energy levels | `briefing.parts` (`energy-rungs`); non-leaking miss |
| `q6-entropy` s6 | phase + temperature | rank 4 boxes by $S$ | `briefing.parts` bridge |
| `q6-entropy` s7 | kelvin, absolute zero, `Cool to` dial | Third Law ($S = 0$ at $0\text{ K}$) | `briefing.parts`; require dial move |
| `q6-entropy` s8 | $0\text{ K}$ state-function detour | $\Delta S^\circ = \sum S^\circ_p - \sum S^\circ_r$ | replace `(Nernst theorem)` |
| `q6-entropy` s9 | standard table ($S^\circ > 0$ for elements) | calculate $\Delta S^\circ$ | `briefing.parts` + `worked` + `math` |
| `q7-gibbs` s1 | opposing $\Delta H > 0$ and $\Delta S > 0$ | predict cold-pack salt | `briefing.parts` bridge from `q6-entropy` |
| `q7-gibbs` s2 | total entropy, $T$ weighting | spontaneous, $\Delta G = \Delta H - T\Delta S$ | `briefing.parts` (`spontaneous-bars`); non-leaking miss |
| `q7-gibbs` s3 | `Temperature` dial, `HEAT`/`ENTROPY` bars | $T\Delta S$ overtakes $\Delta H$ | `briefing.parts` |
| `q7-gibbs` s4 | $\Delta G$ vs. $T$ plots | 4 sign combinations | `briefing.parts` |
| `q7-gibbs` s5 | J → kJ, kinetics limit ($\Delta G < 0$ ≠ fast) | calculate $\Delta G$ at $298\text{ K}$ | `briefing.parts` + `worked` + `math` |
| `q7-gibbs` s6 | $\Delta G = 0 \implies T = \frac{\Delta H}{\Delta S}$ | crossing temperature (ice) | `briefing.parts` + `worked` + `math` |
| `q7-gibbs` s7 | $G$ state function, $\Delta G^\circ_f$ | $\Delta G^\circ$ from formation table | `briefing.parts` + `worked` + `math` |
| `q7-gibbs` s8 | shared intermediate, adding $\Delta G^\circ$ | coupled reactions (CED 9.6) | NEW stage + `reward.math` |
| `boss-crucible` p1–p5 | all 7 benches | combined application | briefing + `reward.math` on all 5 phases |

## 3. Stage Count Summary

| Quest | Before | After | Change |
| --- | --- | --- | --- |
| `q1-flow` | 4 | 4 | Briefings, bridges, colons, leak fix |
| `q2-calorimetry` | 7 | 8 | Added `s3-build-eq`; worked cases + `reward.math` |
| `q3-enthalpy` | 6 | 6 | Worked cases + `reward.math`, bridges, tension |
| `q4-bonds` | 6 | 6 | Bridges, `Absorbs`/`Releases`, prompt/hint fixes, worked case |
| `q5-hess` | 6 | 6 | Prompt/leak fixes, `s6` `rxnFixture` + worked case + `reward.math` |
| `q6-entropy` | 9 | 9 | Bridges, dial gates, kelvin/Third Law clarity, leak fixes |
| `q7-gibbs` | 7 | 8 | Added `s7-couple` (CED 9.6); kinetics note; worked cases |
| `boss-crucible` | 5 | 5 | Briefings + `reward.math` on all 5 phases |
| **Total** | **50** | **52** | **+2 stages** (`1153` → `1155` total game stages) |

## 4. Progress Checklist
- [x] Step 1: Plan created (`docs/plans/teach-unit05.md`)
- [x] Step 2: Quest modules updated (`q1`–`q7`, `boss-crucible`)
- [x] Step 3: Supporting files (`unit05-thermodynamics.js`, `glossary/ember.js`, `heat-tour-min.js`, `quest-story.js`, `field-manual-terms.js`, `bank/unit05.json`, `PRODUCT.md`)
- [x] Step 4: Verification scripts (`ember-learn-checks.mjs`, `verify-ember-why.mjs`)
- [x] Step 5: Beginner read-through (4 fresh subagents across `q1`–`q7` + `boss-crucible`) + applied all fixes
- [x] Step 6: Screenshots (`bench-shots.mjs` 3D On, 3D Off, upright phone), fixed 3 visual bugs, layout floor updated, targeted checks & `npm run build` passed

## 5. Final Verification & Visual Checks
- **Passed:** `npm run verify:learn` (including all 8 `unit05` quests, bank, and `ember-learn-checks.mjs`), `npm run verify:table`, `npm run verify:words`, `npm run verify:ember`, `node tools/verify-teaching-ember.mjs` (50/52 dynamic, 2 static `q5-hess:4` & `q6-entropy:8`, 21 tour steps ≤ 16 words, 0 reading-load warnings), `npm run verify:mathx`, `npm run verify:choice`, `npm run verify:concepts`, `npm run verify:story`, `npm run build` (`✓ built in 17.98s`).
- **Visual checks (`tools/bench-shots.mjs`):** Inspected `q2-calorimetry:3–8`, `q5-hess:6`, and `q7-gibbs:6–8` in both 3D On and 3D Off, plus upright phone shots for `q2-calorimetry:3`, `q5-hess:6`, and `q7-gibbs:8`. Caught and fixed 3 rendering bugs, then re-shot and re-inspected in both 3D On and 3D Off:
  1. `src/learn/engine/table2d.js` lines 338 & 345: changed `.split(',')[0]` → `.split(', ')[0]` so `'1,674 J'` on `q2-calorimetry:3`'s Heater dial no longer truncates to `'1'`.
  2. `src/learn/table/kits/heat-draw.js` line 669: changed empty stack readout `', '` → `'—'` (`ΔG — kJ` on `q7-gibbs:8`).
  3. `src/learn/table/kits/heat-draw.js` lines 916 & 919: raised `paintPlot`'s bottom summary lines (`ΔH` / `TΔS` / `ΔG`) from `h - 1.7` / `h - 1.9` to `h - 2.3` / `h - 2.4` so they clear the bottom bezel rim in 3D On on `q7-gibbs:6`.
- **Unrelated failures outside `unit05` (not touched):**
  - `npm run verify:layout`: every `unit05` stage passed; only uncommitted `unit06/q5-crossing` stages (`s3`, `s5`, `s7`, `s8`) failed.
  - `npm run verify:docs`: `PRODUCT.md` says `1156` while the live registry currently reports `1161` due to uncommitted edits in `unit06-states-of-matter.js` and `unit11-kinetics.js`.

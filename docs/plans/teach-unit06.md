# Teaching Overhaul Plan: Unit 06 — Mirrowen (States of Matter)

Plan and progress log following `docs/prompts/teach-world.md` for `unit06`.

## 1. Chain of Ideas (Before → After)

### Before
- **q1-states** (7 stages): Stage 1 starts cold with no briefing explaining solid/liquid/gas, volume, compress, piston, or 1 atm. `POUR_WORDS.lump` uses `"solid"` inside Stage 1's refusal. Stage 5's briefing gives away the answer (`"intermolecular force"` + `imf-bond` picture) before asking what holds ice together. Stage 7 asks for a typed ratio with no worked example and no `reward.math`.
- **q2-grip** (9 stages): Stage 1 packs mole, kJ, London dispersion force, and polarizability into one card. Stage 3 predict gives no setup explaining both water and $\ce{H2S}$ are polar. Stage 4 hands over the `N, O, F` lookup checklist before testing. Stage 7 has no bridge to Bench 1 and no `reward.math`. Stage 8 miss leaks the answer tray name. Stage 9 labels give away `"Polar"`/`"Nonpolar"` and raw `cdots`.
- **q3-boil** (8 stages): Cards leak `IMF: dipole (medium)` / `IMF: LDF (weak)` / `IMF: H-bond (strong)` before probing. Stage 1 has `vapor-surface` picture giving away the answer and a run-on reward sentence. Stage 4 predict has no setup explaining $101\text{ kPa}$ at $100\,^\circ\text{C}$. Stage 6 has unbalanced choice lengths. Stage 8 uses British `"metre"` and doesn't explain why intermolecular forces cause surface tension.
- **q4-solids** (10 stages): Missing bridges across stages; Stage 4 choices are unbalanced; Stage 5 doesn't link back to Bench 1's ice/water mass surprise; Stages 6–7 say `"Refresher:"` and assume Ligar was played; Stage 7 uses `"weak IMFs"`; Stage 10 uses British `"neighbouring"`.
- **q5-crossing** (7 stages): Stage 3 (`Twelve Molecules`) grades only heating to 12 gas molecules instead of matching its question about where heat goes. Stage 4 has no worked example. Stage 6 (old Stage 5) introduces $q = m c \Delta T$ and multi-step heating + boiling all at once without first teaching $q = m c \Delta T$ on its own. Stage 8 (old Stage 7) introduces `triple point` and `critical point` in the reward with no briefing setup.
- **q6-solution** (7 stages): Stage 1 packs solution/solute/solvent into one sentence. Stage 3 derives nothing, has no worked example, and drops $M_1 V_1 = M_2 V_2$ in the reward. Stage 4 predict doesn't connect Bench 4's ionic vs. molecular solids. Stage 5 has no worked example and uses untaught `"formula unit"`. Stage 7 has no bridge linking molarity + ion splitting and no `reward.math`.
- **q7-separate** (8 stages): Stages 1–6 and 8 lack bridges; Stage 3 has no worked example for $R_f$; Stage 7 teaches the misleading chemistry `"dissolved particles crowd the water's surface"` in the briefing, reward, Tour, and `paintBoiler` animation, and has no worked example.
- **boss-undertow** (5 phases): No briefings bridging from benches; Phase 1 prompt includes operational instructions and a colon; Phase 4 miss gives away `22.6 kJ for the slope alone`; Phases 4 and 5 lack `reward.math`; British `"litres"` in Phase 5 reward.
- **Supporting files**: `matter-tour-min.js` has wrong-context `"piston"` in `matter:jar`, phantom `"prediction dial"` in `matter:heatcurve`, and a science leak in `matter:solidtest`. `glossary/mirrowen.js` misses `specific-heat`, `phase-diagram`, `colligative` and has sparse `NEEDS`. `field-manual-terms.js` has wrong `q7-separate` stage numbers (`1`/`2` instead of `3`) and misses `q4`/`q5` terms. `bank/unit06.json` has broken LaTeX, raw math, untaught jargon, and British spellings.

### After
- **q1-states** (7 stages): Multi-card briefings introduce solid/liquid/gas, volume, compress, piston, 1 atm, atoms/bonds/molecules, $\ce{H2O}$ vs. split water, and density. `POUR_WORDS.lump` fixed to `"block shape"`. Stage 5 no longer gives away the answer. Stage 7 adds `briefing.worked` (ethanol liquid vs. vapor) and `reward.math`.
- **q2-grip** (9 stages): Stage 1 splits into 3 cards (bridge + mole/kJ, LDF, polarizability). Stage 3 sets up both molecules as polar. Stage 4 explains cause without leaking `N, O, F` before testing. Stage 7 links to Bench 1 + `reward.math`. Stage 8 miss reports measured kJ/mol without leaking tray name. Stage 9 removes `"Polar"`/`"Nonpolar"` giveaways and explains group dashes.
- **q3-boil** (8 stages): Removes `imfRank` giveaways and untaught acronyms (`IMF`, `LDF`, weak/medium/strong). Stage 1 drops `vapor-surface` giveaway and fixes run-on reward. Stage 4 sets up sea-level $101\text{ kPa}$ boiling. Stage 6 balances choices. Stage 8 explains inward surface pull + American `"meter"`.
- **q4-solids** (10 stages): Full bridges, balanced Stage 4 choices, Stage 5 links to Bench 1 Stage 6 + Bench 2 + Stage 3. Stages 6–7 drop `"Refresher:"` and teach all four solid types from scratch. Stage 10 fixes `"neighboring"`.
- **q5-crossing** (8 stages): Stage 3 adds 3-option `choice` matching its question. Stage 4 adds `briefing.worked` (ammonia) + `reward.math`. **NEW Stage 5 (`Warming Water`)** teaches $q = m c \Delta T$ on its own ($50.0\text{ g}$, $20 \to 80\,^\circ\text{C}$, $12.6\text{ kJ}$) with `briefing.worked` + `reward.math`. Stages 6–8 (shifted from 5–7) combine slope + flat, explain condensation, and set up triple/critical points before the reward.
- **q6-solution** (7 stages): Stage 1 separates solution/solute/solvent. Stage 3 derives $M_1 V_1 = M_2 V_2$ with `briefing.worked` (30 mL of 1.60 M → 0.400 M) + `reward.math`. Stage 4 links Bench 4 ionic vs. molecular solids. Stage 5 adds `briefing.worked` ($\ce{KBr}$) + `reward.math`. Stage 7 links Stage 2 + Stage 5 with `reward.math`.
- **q7-separate** (8 stages): Full bridges; Stage 3 adds `briefing.worked` (green dye $3.6/8.0 = 0.45$) + `reward.math`; Stage 7 replaces `"crowd the surface"` everywhere (briefing, reward, Tour, `paintBoiler` particles evenly dispersed) with true vapor-pressure lowering, plus `briefing.worked` ($\ce{KBr}$ $1.25\text{ mol} \to 1.28\,^\circ\text{C}$) and `reward.math`.
- **boss-undertow** (5 phases): Briefings on all 5 phases; clean Phase 1 prompt; non-leaking Phase 4 miss; `reward.math` on Phases 4 & 5; American `"liters"`.

## 2. Knowledge Table (Play Order)

| Stage | Uses | Teaches | Where Taught / Fix |
| --- | --- | --- | --- |
| `q1-states` s1 | piston, $1\text{ atm}$, tank, volume | solid, liquid, gas, compress | s1 2-part briefing |
| `q1-states` s2 | atoms, bonds, molecule | particle arrangement in 3 states | s2 2-part briefing (`bond-molecule`) |
| `q1-states` s3 | state change, intact molecule | predicting what changes on melting/boiling | s3 2-part briefing |
| `q1-states` s4 | $\ce{H2O}$, $\ce{H2}$, $\ce{O2}$, analyzer | phase change vs. chemical split | s4 2-part briefing |
| `q1-states` s5 | intact $\ce{H2O}$, speed at $-10$ vs. $5\,^\circ\text{C}$ | intermolecular force | s5 non-leaking briefing; named in reward |
| `q1-states` s6 | $1.00\text{ L}$, balance, mass | density (and ice < water surprise) | s6 2-part briefing |
| `q1-states` s7 | ratio, dividing masses | gas is mostly empty space | `NEEDS: ['ratio']`; `briefing.worked` + `reward.math` |
| `q2-grip` s1 | mole, kJ, moving electrons | London dispersion force, polarizability | `NEEDS: ['mole']`; s1 3-part briefing |
| `q2-grip` s2 | molar mass ($\text{g/mol}$), uneven sharing | polar, dipole–dipole force | `NEEDS: ['mole']`; s2 2-part briefing |
| `q2-grip` s3 | polar, cloud size, mass | predicting $\ce{H2O}$ vs. $\ce{H2S}$ | s3 2-part briefing |
| `q2-grip` s4 | lone pair, strong pull, dashed lines | hydrogen bond ($\ce{N, O, F}$) | s4 2-part briefing; pattern confirmed in reward |
| `q2-grip` s5 | ion, full charge, polar water | ion–dipole force | `NEEDS: ['ions']`; s5 2-part briefing |
| `q2-grip` s6 | $\ce{C5H12}$, shape, dispersion | surface contact in dispersion | s6 2-part briefing |
| `q2-grip` s7 | $\ce{O-H}$ covalent bond, ratio | attraction vs. bond ($>20\times$) | `NEEDS: ['ratio']`; s7 briefing + `reward.math` |
| `q2-grip` s8 | all 3 neutral IMFs | classifying unknowns X1–X5 | s8 briefing; non-leaking miss |
| `q2-grip` s9 | functional group dashes, DNA/protein | biomolecule H-bonds vs. dispersion | s9 2-part briefing; neutral card labels |
| `q3-boil` s1 | vapor, kPa, dynamic rates | vapor pressure | s1 2-part briefing (no picture leak) |
| `q3-boil` s2 | steady pressure, IMF strength | IMFs set vapor pressure | s2 2-part briefing (`vapor-surface`) |
| `q3-boil` s3 | temperature, molecular speed | temperature raises vapor pressure | s3 briefing |
| `q3-boil` s4 | $101\text{ kPa}$ at $100\,^\circ\text{C}$, outside air | predicting boiling at $65\text{ kPa}$ | s4 2-part briefing |
| `q3-boil` s5 | pressure curve, amber line, interpolation | boiling point ($88\,^\circ\text{C}$ at $65\text{ kPa}$) | s5 2-part briefing |
| `q3-boil` s6 | bubble pressure vs. air pressure | why boiling point drops | s6 briefing; balanced choices |
| `q3-boil` s7 | probe energy, vapor pressure | IMFs set boiling point | s7 2-part briefing |
| `q3-boil` s8 | surface molecules, $\text{mN/m}$ | surface tension | s8 2-part briefing |
| `q4-solids` s1 | neutral molecules, molten, current | molecular solid | s1 2-part briefing |
| `q4-solids` s2 | $\ce{SiO2}$ repeating vs. jumbled | predicting quartz vs. glass melting | s2 2-part briefing |
| `q4-solids` s3 | stiffness graph, pattern | crystalline vs. amorphous | s3 2-part briefing (`crystal-amorphous`) |
| `q4-solids` s4 | bond environments, links holding | why glass softens gradually | s4 briefing; balanced choices |
| `q4-solids` s5 | $1\text{ cm}^3$, ice H-bonds, crystal | why ice floats (links Bench 1 s6) | s5 2-part briefing |
| `q4-solids` s6 | free electrons, molten ions, bound | conductivity of 4 solid types | s6 2-part briefing (`four-solids`, no "Refresher:") |
| `q4-solids` s7 | ion sea, like-charge repulsion, 3D bonds | hammer & melting of 4 solid types | s7 2-part briefing (no "Refresher:") |
| `q4-solids` s8 | Melt, Strike, Current | identifying 4 sealed solids | s8 briefing |
| `q4-solids` s9 | Strike/Current cards, stiffness trace | spotting amorphous glass look-alike | s9 briefing |
| `q4-solids` s10 | polymer chains, cross-links | separate vs. cross-linked chains | s10 2-part briefing (`cross-linked`) |
| `q5-crossing` s1 | axes ($^\circ\text{C}$ vs. kJ), plateau | heating curve | s1 2-part briefing |
| `q5-crossing` s2 | flat at $0\,^\circ\text{C}$ | predicting where heat goes | s2 briefing |
| `q5-crossing` s3 | 12-molecule view, choice bar | heat separates molecules on flats | s3 briefing + 3-option `choice` |
| `q5-crossing` s4 | moles, $q = n\Delta H_{\text{fus}}$ | heat of fusion ($12.0\text{ kJ}$) | `NEEDS: ['mole']`; `briefing.worked` + `reward.math` |
| `q5-crossing` s5 | mass, $c$, $\Delta T$, $q = mc\Delta T$ | specific heat capacity ($12.6\text{ kJ}$) | **NEW stage**; `NEEDS: ['ratio']`; `briefing.worked` + `reward.math` |
| `q5-crossing` s6 | slope + flat, $\Delta H_{\text{vap}}$ | heat of vaporization ($48.2\text{ kJ}$) | `NEEDS: ['mole']`; 2-part briefing + `worked` + `reward.math` |
| `q5-crossing` s7 | reversing boiling, condensing | condensation releases heat | s7 2-part briefing |
| `q5-crossing` s8 | $P$–$T$ map, triple/critical point | phase diagram | s8 2-part briefing (`phase-map`) |
| `q6-solution` s1 | uniform mixture, dispersing | solution, solute, solvent | s1 2-part briefing |
| `q6-solution` s2 | moles, L vs. mL, $M = n/V$ | molarity ($0.250\text{ M}$) | `NEEDS: ['mole', 'amount']`; `worked` + `reward.math` |
| `q6-solution` s3 | $n$ constant → $M_1 V_1 = M_2 V_2$ | dilution ($75\text{ mL}$ added) | `NEEDS: ['amount', 'ratio']`; `worked` + `reward.math` |
| `q6-solution` s4 | ionic vs. molecular (Bench 4) | predicting particle counts | s4 2-part briefing |
| `q6-solution` s5 | ions per unit, scaling moles | dissolving into ions ($0.300\text{ mol}$) | `NEEDS: ['ratio']`; `worked` + `reward.math` |
| `q6-solution` s6 | polar vs. nonpolar (Bench 2) | like dissolves like | s6 2-part briefing |
| `q6-solution` s7 | molarity + ion splitting | ranking 3 equal-particle flasks | s7 2-part briefing + `reward.math` |
| `q7-separate` s1 | ion size vs. paper pores | predicting filtration of salt water | s1 2-part briefing |
| `q7-separate` s2 | funnel, grains vs. dissolved | filtrate | s2 briefing |
| `q7-separate` s3 | ruler, solvent front, ratio | chromatography & $R_f$ ($0.51$) | `NEEDS: ['ratio']`; `worked` + `reward.math` |
| `q7-separate` s4 | switching to nonpolar solvent | opposite dye order | s4 2-part briefing |
| `q7-separate` s5 | polar paper vs. solvent (Bench 6) | ranking dye polarity | s5 2-part briefing |
| `q7-separate` s6 | boiling points (Bench 3), vials | distillation | s6 2-part briefing |
| `q7-separate` s7 | vapor-pressure lowering, $i$, $K_b$ | boiling point elevation ($3.07\,^\circ\text{C}$) | `NEEDS: ['ratio']`; fixed science + `worked` + `reward.math` |
| `q7-separate` s8 | filtering + distilling | choosing & ordering separation steps | s8 briefing |
| `boss-undertow` p1–p5 | Benches 1, 2, 3, 5, 6 | combined application | briefings on all; `reward.math` on p4 & p5 |

## 3. Stage Count Summary

| Quest | Before | After | Change |
| --- | --- | --- | --- |
| `q1-states` | 7 | 7 | Multi-card briefings, fixed leak, s7 worked + `reward.math` |
| `q2-grip` | 9 | 9 | Split s1, fixed s4/s8/s9 leaks, s7 `reward.math` |
| `q3-boil` | 8 | 8 | Removed `imfRank` giveaways, fixed s1 reward, balanced s6 |
| `q4-solids` | 10 | 10 | Bridges, balanced s4, s5 link, s6–s7 taught from scratch |
| `q5-crossing` | 7 | 8 | s3 choice, s4 worked, **+s5 Warming Water**, s6–s8 shifted |
| `q6-solution` | 7 | 7 | Bridges, s3 & s5 worked + `reward.math`, s7 `reward.math` |
| `q7-separate` | 8 | 8 | Bridges, s3 & s7 worked + `reward.math`, fixed s7 science |
| `boss-undertow` | 5 | 5 | Briefings p1–p5, clean p1 prompt, p4 non-leaking miss, p4–p5 `reward.math` |
| **Total** | **61** | **62** | **+1 stage** (`1153` → `1154` total game stages) |

## 4. Progress Checklist
- [x] Step 1: Plan & audit notes created
- [x] Step 2: Shared matter kit fixes (`matter-strip.js`, `matter-tour-min.js`, `matter-bubble.js`)
- [x] Step 3.1: `q1-states.js`
- [x] Step 3.2: `q2-grip.js`
- [x] Step 3.3: `q3-boil.js`
- [x] Step 3.4: `q4-solids.js`
- [x] Step 3.5: `q5-crossing.js` (7 → 8 stages)
- [x] Step 3.6: `q6-solution.js`
- [x] Step 3.7: `q7-separate.js`
- [x] Step 3.8: `boss-undertow.js`
- [x] Step 4: Supporting files (`unit06-states-of-matter.js`, `PRODUCT.md`, `glossary/mirrowen.js`, `quest-story.js`, `field-manual-terms.js`, `bank/unit06.json`, `tools/lib/mirrowen/q5-crossing.mjs`)
- [x] Step 5: Targeted verify checks
- [x] Step 6: Beginner subagent read-through + fix any stumbles
- [x] Step 7: Screenshot changed tables & inspect (`3D Off`)
- [x] Step 8: Layout report (`--write --lower unit06`), `npm run build`, and `npm run verify`

## 5. Verification Summary
- **`node tools/bench-layout-report.mjs --write --lower unit06`**: exit 0 (`layout floors written for 62 stages`).
- **`npm run verify:table && npm run verify:words`**: exit 0 (`TABLETOP OK`, 751 stages; `verify:words: ok (751 stages)`), confirming the `q2-grip:9` `bounds.h: 86` / `core` `y: 74` adjustment.
- **`npm run build`**: exit 0 (`✓ built in 13.43s`, `packed 107 shape files: 138.0 MB to 83.9 MB`).
- **`npm run verify`**: 77 of 79 checks passed, with **0 `unit06` failures**:
  - Passed (relevant): `verify:mirrowen` (6.17s), `verify:learn` (4.63s), `verify:table` (8.79s), `verify:words` (2.02s), `verify:layout` (2.72s), `verify:choice` (1.55s), `verify:concepts` (1.64s), `verify:mathx` (1.56s), `verify:story` (2.16s), `verify:pacing` (0.50s), `verify:teaching#1–#5` (all `ok`).
  - Failed (unrelated concurrent edits, not touched):
    - `verify:docs` (2): `PRODUCT.md` reports `1156` stages vs. registry `1161` and stale prose string (`"114 quest modules: 100 benches and 14 bosses, 1161 stages"`).
    - `verify:visuals` (3): `unit05/q6-entropy:3 spread` and `unit05/q6-entropy:7 crystal`.
- **Direct prior checks**: `node tools/verify-teaching-mirrowen.mjs` (0 failures, 0 reading-load warnings; 56/62 dynamic, 6 static, 7/7 predict leads, 31 Tour steps ≤16 words) and `checkMirrowen` (`tools/lib/mirrowen-learn-checks.mjs`, all `LEAKS` and independent CRC checks passed).
- **Visual inspection (`3D Off` via `tools/bench-shots.mjs`)**: Clean and legible with zero overlaps for `q2-grip:9` (prior to the `bounds.h: 86` bottom-margin nudge), `q3-boil:2,7,8`, `q4-solids:1,6,7,9`, `q5-crossing:3,5,6`, and `q7-separate:7` (solute particles evenly dispersed).
- **Not verified**: `3D On` WebGL desktop screenshots, phone-viewport screenshots, and a fresh screenshot of `q2-grip:9` after the `bounds.h: 86` / `core` `y: 74` nudge.

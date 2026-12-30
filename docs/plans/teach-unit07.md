# Teaching Overhaul Plan: Unit 07 — Kettle (Stoichiometry and Reactions)

Plan and progress log following `docs/prompts/teach-world.md` for `unit07`.

## 1. Chain of Ideas (Before → After)

### Before
- **q2-names** (8 stages): Stage 1 jumps into ionic compounds without recapping what an atom or ion is. Stage 2 gives no bridge from Stage 1. Stage 3 uses "metal" and "nonmetal" without glossing them. Stage 4 packs variable-charge metals and Roman numerals onto one card and lacks a `reward.math` breakdown for $\ce{Fe2O3}$. Stage 5 packs polyatomic ions and parentheses onto one card without explaining *why* parentheses are needed. Stage 6 gives no covalent bonding visual or `mono-` omission note. Stage 7 mentions bromide and sulfate on the plate without linking them to `-ide` / `-ate` endings clearly. Stage 8 lacks a bridge combining earlier skills and a `reward.math` breakdown.
- **q3-change** (6 stages): Stage 1 starts cold with no bridge from Bench 1. Stage 2 doesn't frame why visible clues alone are tested. Stage 3 prediction has no briefing setup. Stages 4–5 lack bridges. **Stage 6 dial defect:** `WOOL_DIAL` includes `83.7 g`, which is the asked mass itself instead of being past the dial; miss message leaks the method ("add the starting masses"); lacks `briefing.worked` and `reward.math`; reward never explicitly names "conservation of mass" (missing from `VOCABULARY` too).
- **q4-balance** (10 stages): Missing bridges across Stages 1, 2, 6, 7, 8, and 10. Double colons in `countsMsg`. Stage 2 hint says `"three cards"` (on a choice-bar stage). Stage 7 blank message says `"phase symbol"` instead of `"state symbol"`. Missing a dedicated stage for **odd oxygen counts** (`4 Fe + 3 O2 -> 2 Fe2O3`), so Boss Phase 3 (`2 C2H6 + 7 O2 -> 4 CO2 + 6 H2O`) springs whole-number doubling on the player with no prior bench stage. Stage 10 (old s9) lacks a bridge back to Bench 1's polyatomic ions. Stage 11 (old s10) lacks a briefing and `reward.math`.
- **q5-ionic** (7 stages): Stage 1 prompt uses a colon and starts cold without bridging from Bench 1 s5 and Bench 3 s7. Stage 2 prediction has no briefing setup. Stages 3–5 lack bridges. Stages 6–7 need clearer bridges; Stage 7 reward has a double colon.
- **q6-stoich** (13 stages): Missing bridges across almost all stages—especially Stage 3's crucial pivot explaining why equations count *molecules* rather than *grams*. Almost zero `briefing.worked` or `reward.math` explainers on computational stages (s2, s3, s4, s5, s7, s8, s9, s11, s12, s13). Stage 1 hint says `"five mass cards"`. Stage 5 packs molar mass and the whole conversion chain in one card and dumps raw math into `reward.body`. Stage 8 prompt is verbose and lacks a bridge for why equal molecule counts fill equal gas volume. Stage 10 prompt has a colon; Stage 12–13 hints/rewards use colons as commas and Stage 13 prompt uses operational `"pretend"`.
- **q8-kinds** (8 stages): Missing bridges across Stages 1–7. Stage 1 reward has a double colon. Stage 2 reward has a colon as comma. Stage 3 doesn't explain why $\ce{H+}$ is a bare proton or link back to Bench 4 s5. Stage 4 doesn't explain why gaining electrons is called *reduction*. Stages 5–6 lack `reward.math` and Stage 5 doesn't explain why oxygen counts as $-2$. Stage 7 prompt and hint 3 spoil `Mg` or lack framing. Stage 8 briefing is terse ("Test each gas to determine its contents") and doesn't link tests back to reaction types.
- **q9-hsab** (6 stages, optional): Stage 1 packs too much onto one card and doesn't bridge from Bench 4's solubility rules. Stages 2–5 lack bridges. Stage 6 briefing is purely operational and doesn't tie back to the wastewater tank.
- **boss-golem** (5 phases): Phases 2–5 lack briefings bridging to the benches they draw on. Phase 1 reward uses a colon as comma. Phase 2 lacks `reward.math`. Phase 3 says "Turn a dial" instead of `+` / `−`. Phases 4 and 5 miss messages leak the method ("divide by...", "Scale the furnace's...") and lack `reward.math`.
- **Supporting files & kits**: Kettle-only kit files (`pot-change.js`, `pot-ionic.js`, `pot-reactor.js`, `pot-yield.js`, `pot-kinds.js`) still use banned words (`jar`, `fed`, `weigh`). `glossary/kettle.js` has wrong stages for `theoretical-yield` (9 → 10) and `percent-yield` (9 → 11), misses `molar-mass`, `molar-volume`, `actual-yield`, and `percent-purity`, and has sparse `NEEDS`. `quest-story.js` has double colons in `q4-balance` and `q9-hsab` beats. `bank/unit07.json` has broken LaTeX, raw math (`x`, `/`, `7 × ( - 2)`), British spellings (`aluminium`, `oxidised`), `"limiting reagent"`, and untaught jargon (`HSAB`, `halides`, `cation`, `anion`, `gravimetric analysis`, `analyte`, `erroneously`).

### After
- **q2-names** (8 stages): Atoms form charged ions → opposite charges cancel to zero, fixing ionic formulas ($\ce{MgCl2}$) → two-element names (`-ide`) → metals with variable charge need Roman numerals ($\ce{FeO}$, $\ce{Fe2O3}$, with `reward.math`) → bonded polyatomic ion groups stay intact and take parentheses ($\ce{Ca(NO3)2}$) → nonmetal pairs share electrons into neutral molecules named with prefixes ($\ce{N2O4}$) → acids release $\ce{H+}$ and are named from their negative ion's ending → unlabeled foundry sample ($\ce{Fe2(SO4)3}$, with `reward.math`) combines charge balance, Roman numerals, and polyatomic ions.
- **q3-change** (6 stages): Now that formulas identify substances, physical changes keep the same substance while chemical changes form new formulas → visible signs (gas, color, solid, temperature) are evidence but not proof ($\ce{CO2}$ dry ice) → burning steel wool in an open vessel gains mass because $\ce{O2}$ enters from air → open burns gain mass when gas enters and lose mass when gas escapes → sealing the vessel stops gases entering or leaving, so mass before equals mass after (**conservation of mass**, calculated past the dial with `briefing.worked` + `reward.math`).
- **q4-balance** (11 stages, +1 new): Because atoms are conserved, a chemical equation must have equal atom counts on both sides → changing subscripts makes a different molecule ($\ce{H2O2}$), so only **coefficients** change molecule counts → strategy: start with the largest molecule at 1, balance single-molecule elements first, save multi-molecule elements ($\ce{O2}$) last → leftover reactants in a real vessel do not belong in the equation ($\ce{Fe2O3 + 3 CO -> 2 Fe + 3 CO2}$) → state symbols `(s)`, `(l)`, `(g)`, `(aq)` record physical state → apply strategy to propane → **NEW Stage 9 (`s8b-odd-oxygen`, $\ce{4 Fe + 3 O2 -> 2 Fe2O3}$)** teaches doubling coefficients when an odd oxygen count appears (linking back to Bench 2's steel wool burn and preparing for Boss Phase 3's ethane) → intact polyatomic ions ($\ce{OH-}$, $\ce{PO4^{3-}}$) balance as whole units → conservation of atoms reveals unknown formulas in sealed bags ($\ce{P2O5}$, with `reward.math`).
- **q5-ionic** (7 stages): Dissolved ionic compounds (`(aq)`) split into free ions; mixing two clear solutions can form a solid **precipitate** ($\ce{PbI2(s)}$) → ions that stay dissolved unchanged are **spectator ions** ($\ce{K+}$, $\ce{NO3-}$) → testing four mixtures reveals **solubility rules** ($\ce{Na+}$, $\ce{K+}$, $\ce{NH4+}$, $\ce{NO3-}$ always stay dissolved) → clear mixtures can still react by forming liquid water ($\ce{H+ + OH- -> H2O(l)}$) → a **complete ionic equation** shows every dissolved ion plus the solid → canceling identical spectator ions on both sides leaves the **net ionic equation**.
- **q6-stoich** (13 stages): Mass of product scales with reactant, yet $4.0\text{ g }\ce{H2}$ makes $36\text{ g }\ce{H2O}$ because oxygen atoms are much heavier than hydrogen atoms → balanced equations count **molecules** in fixed ratios ($\ce{N2 + 3 H2 -> 2 NH3}$) → scaling every number by $6.022 \times 10^{23}$ keeps the exact same **mole ratio** → **molar mass** ($\text{g/mol}$) bridges grams ↔ moles for grams-to-grams calculations → when two reactants are limited, the **limiting reactant** runs out first and leaves the other in **excess** (first countable atoms, then in grams via moles) → because gases are mostly empty space, $1\text{ mol}$ of any gas fills $24.5\text{ L}$ at $25\,^\circ\text{C}$ and $1.00\text{ atm}$ (**molar volume**) → applying stoichiometry to $\ce{Fe2O3}$ predicts **theoretical yield** ($55.8\text{ g}$), running the real furnace gives lower **actual yield** ($34.6\text{ g}$), and their ratio gives **percent yield** ($62\%$) → impurities also reduce output; assuming $100.0\text{ g}$ turns element mass % into grams and back into **percent purity**. Every computational stage now carries `briefing.worked` (neighbouring case) and/or `reward.math` (own numbers).
- **q8-kinds** (8 stages): Group furnace reactions by what changes: joining (**synthesis**) vs. splitting (**decomposition**) vs. neither → burning carbon fuels in $\ce{O2}$ (**combustion**) → transferring a bare proton $\ce{H+}$ from an **acid** to a **base** → transferring electrons (**oxidation** = losing electrons, **reduction** = gaining negative electrons, lowering charge; **redox**) → tracking electrons in shared molecules and polyatomic ions with **oxidation numbers** ($\ce{SO3}$, $\ce{MnO4-}$, with `reward.math`) → one reaction can belong to several types at once → colorless gases produced by reactions are identified by diagnostic reaction tests ($\ce{O2}$, $\ce{H2}$, $\ce{CO2}$, $\ce{N2}$).
- **q9-hsab** (6 stages, optional): Explains *why* Bench 4's solubility rules happen via **electron clouds**: **hard ions** (small/high-charge, tight cloud) vs. **soft ions** (large, easily distorted cloud) → hard-hard ($\ce{CaF2}$) and soft-soft ($\ce{AgI}$) pairs precipitate while mismatched pairs stay dissolved → hard pairs bind by opposite-charge attraction, soft pairs also share overlapping clouds → predict and test soft sulfide ($\ce{S^{2-}}$) → selectively precipitate soft $\ce{Pb^{2+}}$ from hard $\ce{Mg^{2+}}$.
- **boss-golem** (5 phases): Combines Bench 5 limiting reactant ($\ce{NaCl}$ units), Bench 1 unlabeled polyatomic/Roman-numeral naming ($\ce{Cu(NO3)2}$, with `reward.math`), Bench 3 odd-oxygen balancing ($\ce{2 C2H6 + 7 O2 -> 4 CO2 + 6 H2O}$), Bench 5 limiting reactant + percent yield ($\ce{Fe2O3 + 2 Al}$, $80\%$, with `reward.math`), and Bench 5 ratio scaling to expose the forged $50.0\text{ t}$ foundry log ($39.9\text{ t}$ ore yields at most $27.9\text{ t}$, with `reward.math`).

## 2. Knowledge Table (Play Order — 64 Stages)

| Stage | Uses | Teaches | Where Taught / Fix |
| --- | --- | --- | --- |
| `q2-names` s1 | atom, proton, electron, ion charge, subscript | ionic compound prediction ($\ce{Mg^{2+}}$ + $\ce{Cl-}$) | `NEEDS: ['ions']`; s1 2-part briefing (`ions-form`) |
| `q2-names` s2 | charge meter, zero net charge | ionic formula ($\ce{MgCl2}$) | s2 bridge briefing from s1 |
| `q2-names` s3 | metal, nonmetal, `-ide` ending | naming two-element ionic compounds ($\ce{MgO}$) | s3 2-part briefing; clean miss msg |
| `q2-names` s4 | variable-charge metals, net charge = 0 | Roman numeral ($\ce{FeO}$, $\ce{Fe2O3}$) | `NEEDS: ['ratio']`; s4 2-part briefing + `reward.math` |
| `q2-names` s5 | intact bonded group, parentheses | polyatomic ion ($\ce{Ca(NO3)2}$) | s5 2-part briefing |
| `q2-names` s6 | nonmetals sharing electrons, prefixes | molecular prefixes ($\ce{N2O4}$) | s6 2-part briefing (`ionic-covalent`) |
| `q2-names` s7 | $\ce{H+}$, `-ide` vs. `-ate` | acid naming ($\ce{HCl}$, $\ce{HNO3}$) | s7 2-part briefing linking bromide/sulfate |
| `q2-names` s8 | charge balance + Roman numeral + polyatomic | unlabeled sample ($\ce{Fe2(SO4)3}$) | `NEEDS: ['ratio']`; s8 bridge briefing + `reward.math` |
| `q3-change` s1 | formulas (Bench 1), before/after particles | physical vs. chemical change | s1 2-part briefing (`bond-molecule`) |
| `q3-change` s2 | visible clues (gas, color, solid, temp) | signs are evidence, not proof | s2 2-part briefing (`fx: 'lamps'`) |
| `q3-change` s3 | burning iron → $\ce{Fe2O3}$, open lid | predicting open-vessel mass change | s3 2-part briefing |
| `q3-change` s4 | balance, particle view | open vessel gains mass from air ($\ce{O2}$) | s4 bridge briefing from s3 |
| `q3-change` s5 | gas in vs. gas out | open burns gain or lose mass | s5 bridge briefing from s4 |
| `q3-change` s6 | sealed lid, past-the-dial mass | conservation of mass ($119.7\text{ g}$) | `WOOL_DIAL` drops `83.7`; 2-part briefing + `worked` + `reward.math` |
| `q4-balance` s1 | conservation of atoms (Bench 2) | chemical equation, reactant, product | s1 2-part briefing (`fx: 'bd'`) |
| `q4-balance` s2 | unequal O count | predicting how to balance | s2 bridge briefing; choice-safe hint |
| `q4-balance` s3 | molecule counts vs. atom counts | coefficient vs. subscript ($\ce{H2O}$ vs. $\ce{H2O2}$) | s3 2-part briefing (`fx: 'bd'`) |
| `q4-balance` s4 | largest molecule = 1, single-molecule atom | balancing strategy step 1 ($\ce{H2O}$) | s4 2-part briefing |
| `q4-balance` s5 | $\ce{O2}$ only oxygen | balancing strategy step 2 ($\ce{O2}$ last) | s5 bridge briefing (`fx: 'bd'`) |
| `q4-balance` s6 | leftover reactant in real vessel | furnace equation ($\ce{Fe2O3 + 3 CO -> 2 Fe + 3 CO2}$) | s6 2-part briefing |
| `q4-balance` s7 | particle arrangements | state symbols `(s)`, `(l)`, `(g)`, `(aq)` | s7 2-part briefing (`four-solids`) |
| `q4-balance` s8 | balancing strategy | propane combustion ($\ce{C3H8 + 5 O2 -> 3 CO2 + 4 H2O}$) | s8 bridge briefing |
| `q4-balance` s9 | odd O count vs. $\ce{O2}$ pairs | **NEW:** doubling for whole molecules ($\ce{4 Fe + 3 O2 -> 2 Fe2O3}$) | s9 2-part briefing (links Bench 2 steel wool & Boss p3) |
| `q4-balance` s10 | intact polyatomic ions (Bench 1) | balancing $\ce{OH-}$ and $\ce{PO4^{3-}}$ as units | s10 2-part briefing |
| `q4-balance` s11 | atom conservation | unknown formula in sealed bags ($\ce{P2O5}$) | s11 2-part briefing + `reward.math` |
| `q5-ionic` s1 | dissolved ions `(aq)` (Bench 1 & 3) | solution, precipitate ($\ce{PbI2}$) | s1 2-part briefing; clean prompt |
| `q5-ionic` s2 | ionic solid = + and − ion | predicting leftover dissolved ions | s2 2-part briefing |
| `q5-ionic` s3 | before/after dissolved ions | spectator ions ($\ce{K+}$, $\ce{NO3-}$) | s3 bridge briefing (`precipitate`) |
| `q5-ionic` s4 | 4 test mixtures | solubility rules ($\ce{Na+}$, $\ce{K+}$, $\ce{NH4+}$, $\ce{NO3-}$) | s4 2-part briefing |
| `q5-ionic` s5 | clear solutions reacting | $\ce{H+ + OH- -> H2O(l)}$ | s5 2-part briefing |
| `q5-ionic` s6 | dissolved ions vs. solid formula | complete ionic equation ($\ce{AgBr}$) | s6 2-part briefing |
| `q5-ionic` s7 | canceling spectator ions | net ionic equation ($\ce{PbI2}$) | s7 2-part briefing; fixed reward colon |
| `q6-stoich` s1 | conservation of mass, balanced eq | predicting $\ce{H2O}$ mass from $4.0\text{ g }\ce{H2}$ | s1 2-part briefing; choice-safe hint |
| `q6-stoich` s2 | proportional mass scaling | mass scales with reactant ($45.0\text{ g}$) | `NEEDS: ['ratio']`; 2-part briefing + `worked` + `reward.math` |
| `q6-stoich` s3 | molecule ratio vs. mass ratio | fixed $1:3:2$ molecule ratio ($\ce{NH3}$) | `NEEDS: ['ratio']`; 2-part briefing + `worked` + `reward.math` |
| `q6-stoich` s4 | mole $= 6.022 \times 10^{23}$ | mole ratio ($\ce{NH3}$) | `NEEDS: ['mole', 'ratio']`; 2-part briefing (`mole-batch`) + `worked` + `reward.math` |
| `q6-stoich` s5 | molar mass ($\text{g/mol}$), mole ratio | grams → moles → moles → grams ($\ce{NaCl}$) | `NEEDS: ['mole', 'ratio']`; 3-part briefing (`moles-scoops`) + `worked` + `reward.math` |
| `q6-stoich` s6 | countable atoms, maker | limiting reactant & excess ($\ce{H2O}$) | s6 2-part briefing (`limiting-reactant`) |
| `q6-stoich` s7 | both reactants in grams | excess left over in grams ($4.0\text{ g }\ce{H2}$) | `NEEDS: ['mole', 'ratio']`; 2-part briefing + `worked` + `reward.math` |
| `q6-stoich` s8 | equal gas volume, $24.5\text{ L/mol}$ | molar volume & gas volume ($12.2\text{ L}$) | `NEEDS: ['mole', 'ratio']`; 2-part briefing + `worked` + `reward.math` |
| `q6-stoich` s9 | furnace eq (Bench 3), grams-to-grams | predicting theoretical yield ($55.8\text{ g}$) | `NEEDS: ['mole', 'ratio']`; s9 briefing + `reward.math` |
| `q6-stoich` s10 | furnace losses, slag | actual yield vs. theoretical yield ($34.6\text{ g}$) | s10 2-part briefing; clean prompt |
| `q6-stoich` s11 | actual / theoretical × 100% | percent yield ($62\%$) | `NEEDS: ['ratio']`; 2-part briefing + `worked` + `reward.math` |
| `q6-stoich` s12 | 100.0 g sample strategy | impure rock mass of $\ce{CaCO3}$ ($59.9\text{ g}$) | `NEEDS: ['mole', 'ratio']`; 2-part briefing + `worked` + `reward.math` |
| `q6-stoich` s13 | element mass % → purity % | percent purity ($79.9\%$) | `NEEDS: ['mole', 'ratio']`; s13 briefing + `reward.math` |
| `q8-kinds` s1 | reactant/product count | synthesis & decomposition | s1 2-part briefing |
| `q8-kinds` s2 | burning carbon fuel in $\ce{O2}$ | combustion ($\ce{CO2 + H2O}$) | s2 2-part briefing |
| `q8-kinds` s3 | bare proton $\ce{H+}$ transfer | acid-base reaction (Bench 4 link) | s3 2-part briefing (`hydronium`) |
| `q8-kinds` s4 | electron transfer (orange dots) | oxidation, reduction, redox | s4 2-part briefing (`redox-transfer`) |
| `q8-kinds` s5 | O = $-2$, neutral sum = 0 | oxidation number in molecules ($\ce{SO3}$) | s5 2-part briefing + `reward.math` |
| `q8-kinds` s6 | O = $-2$, ion sum = charge | oxidation number in ions ($\ce{MnO4-}$) | s6 2-part briefing + `reward.math` |
| `q8-kinds` s7 | all 5 reaction types | multi-classification (no Mg spoil) | s7 2-part briefing |
| `q8-kinds` s8 | diagnostic gas reactions | identifying $\ce{O2}$, $\ce{H2}$, $\ce{CO2}$, $\ce{N2}$ | s8 2-part briefing |
| `q9-hsab` s1 | electron clouds (Bench 4 link) | hard ion vs. soft ion | s1 2-part briefing (`hard-soft`) |
| `q9-hsab` s2 | hard/soft pairing | hard-hard & soft-soft precipitate | s2 bridge briefing |
| `q9-hsab` s3 | cloud separation vs. overlap | ionic vs. overlapping-cloud bonding | s3 2-part briefing |
| `q9-hsab` s4 | large $\ce{S^{2-}}$ ion | predicting sulfide precipitation | s4 2-part briefing |
| `q9-hsab` s5 | mixing $\ce{S^{2-}}$ with $\ce{Ag+}$, $\ce{Ca^{2+}}$ | testing sulfide ($\ce{Ag2S}$) | s5 bridge briefing |
| `q9-hsab` s6 | selective reagent choice | removing $\ce{Pb^{2+}}$ from $\ce{Mg^{2+}}$ | s6 2-part briefing |
| `boss-golem` p1 | Bench 5 s6 limiting reactant | $\ce{NaCl}$ units built ($9$) | p1 polished briefing |
| `boss-golem` p2 | Bench 1 s4/s5/s8 naming | $\ce{Cu(NO3)2}$ | p2 bridge briefing + `reward.math` |
| `boss-golem` p3 | Bench 3 s8 & s9 odd O | $\ce{2 C2H6 + 7 O2 -> 4 CO2 + 6 H2O}$ | p3 bridge briefing |
| `boss-golem` p4 | Bench 5 limiting + % yield | thermite furnace ($80\%$) | `NEEDS: ['mole', 'ratio']`; p4 bridge briefing + `reward.math` |
| `boss-golem` p5 | Bench 5 ratio scaling | forged foundry log ($27.9\text{ t}$) | `NEEDS: ['ratio']`; p5 bridge briefing + `reward.math` |

## 3. Stage Count Summary

| Quest | Before | After | Change |
| --- | --- | --- | --- |
| `q2-names` | 8 | 8 | Multi-card briefings, s4 & s8 `reward.math`, acid ending link |
| `q3-change` | 6 | 6 | Multi-card briefings, s6 dial fixed past answer + `worked` + `reward.math` + `conservation of mass` |
| `q4-balance` | 10 | 11 | **+s9 Odd Oxygen Counts** ($\ce{4 Fe + 3 O2 -> 2 Fe2O3}$), bridges, s11 `reward.math` |
| `q5-ionic` | 7 | 7 | Multi-card briefings, clean prompts, fixed reward colon |
| `q6-stoich` | 13 | 13 | Multi-card briefings, `worked` + `reward.math` across computational stages |
| `q8-kinds` | 8 | 8 | Multi-card briefings, s5–s6 `reward.math`, no Mg spoil |
| `q9-hsab` | 6 | 6 | Multi-card briefings, Bench 4 solubility link |
| `boss-golem` | 5 | 5 | Briefings p1–p5, non-leaking misses p4–p5, `reward.math` p2/p4/p5 |
| **Total** | **63** | **64** | **+1 stage** (`1156` → `1157` total game stages) |

## 4. Progress Checklist
- [x] Step 1: Plan & audit notes created (`docs/plans/teach-unit07.md`)
- [x] Step 2: Kettle-only kit Tour text & painted text fixes (`pot-change`, `pot-ionic`, `pot-reactor`, `pot-yield`, `pot-kinds`, `pot-balance`)
- [x] Step 3.1: `q2-names.js`
- [x] Step 3.2: `q3-change.js`
- [x] Step 3.3: `q4-balance.js` (10 → 11 stages)
- [x] Step 3.4: `q5-ionic.js`
- [x] Step 3.5: `q6-stoich.js`
- [x] Step 3.6: `q8-kinds.js`
- [x] Step 3.7: `q9-hsab.js`
- [x] Step 3.8: `boss-golem.js`
- [x] Step 4: Supporting files (`unit07-stoichiometry.js`, `glossary/kettle.js`, `quest-story.js`, `bank/unit07.json`, `kettle-q3-change-checks.mjs`, `kettle-q4-balance-checks.mjs`)
- [x] Step 5: Targeted verify checks (all `unit07` checks green)
- [x] Step 6: Beginner subagent read-through (all 8 quests + re-checks on `q3-change` and `q8-kinds`) + polish fixes applied
- [x] Step 7: Screenshot changed tables (`q4-balance:9` & `q6-stoich:10` captured; `Building the bench` overlay obscured table canvas in `MODE=off`, `q3-change:6` redirected to login/deck; `verify:words` + `check-kettle-text.mjs` passed 0 failures)
- [x] Step 8: Layout report (`--write --lower unit07`, 64 stages) and `npm run build`

## 5. Twelve-Fault Tally (Found & Fixed)
1. **Assumed untaught knowledge:** ~18 instances (atom/ion recap in `q2-names` s1, metal/nonmetal in s3, Roman-numeral format example in s4, `-ide` on molecules in s6, polyatomic naming in s8, `O2`/`mass`/reaction in `q3-change`, `balance`/leftovers in `q4-balance`, `HCl` dissociation & subscript-to-coefficient in `q5-ionic`, `atm` & `slag` & `m`/`n`/`V` symbol keys in `q6-stoich`, negative/positive subatomic charges & polyatomic gloss & pure-element=0/H=+1 rules in `q8-kinds`, `thermite` in `boss-golem`).
2. **Facts with no thread:** ~25 missing bridges across all 8 quests (every stage now opens with a `briefing.parts` bridge from the prior stage/bench, including the crucial `q6-stoich` s2→s3 molecule-vs-gram pivot and `q8-kinds` s5–s6→s7 redox link).
3. **Rule or formula with no reason:** ~12 instances (why parentheses in `q2-names` s5, why doubling odd O in `q4-balance` s9, why `100.0 g` sample in `q6-stoich` s12, why gases fill equal volume in s8, why O = $-2$ in `q8-kinds` s5, why gaining electrons is *reduction* in s4, why separate ions attract in `q9-hsab` s3).
4. **Too much on one card:** ~15 single dense briefings split into focused 2–3 card `briefing.parts`.
5. **Idea used once, then dropped:** Fixed `q3-change` s6 (`conservation of mass` added to `VOCABULARY`), added `s8b-odd-oxygen` in `q4-balance` (connecting Bench 2 steel wool burn to Boss Phase 3 ethane), expanded `glossary/kettle.js` (4 missing terms + 15 `NEEDS` entries) and `q5-ionic` s6–s7 referencing Stage 5's liquid molecule.
6. **Prediction with nothing to reason from:** All 5 predict stages (`q2` s1, `q3` s3, `q4` s2, `q5` s2, `q6` s1, plus `q9` s4) now have 1–2 card setup briefings before predicting.
7. **Typed number with no example first:** Added `briefing.worked` (neighbouring case) and/or `reward.math` (own numbers) across `q2` s4/s8, `q3` s6, `q4` s11, `q6` s2/s3/s4/s5/s7/s8/s9/s11/s12/s13, `q8` s5/s6, and `boss-golem` p2/p4/p5.
8. **One word, several meanings:** Fixed `charge` (furnace load → `sample`) in `q3-change` s6, `forged` (faked vs. metalworking) in `boss-golem` p5, `balance` (scale vs. equation) in `boss-golem` p4, `ionic salts` → `ionic compounds` in `q2-names` s7, `phase symbol` → `state symbol` in `q4-balance` s7, `limiting reagent` → `limiting reactant` in `bank/unit07.json`, banned `jar`/`fed`/`weigh` in Kettle kit files.
9. **Question, action, and answer mismatch:** Fixed `q3-change` s6 dial (`83.7 g` removed so asked mass is past the dial), `q6-stoich` s10 ambiguous ending (`compared with the 55.8 g predicted`), `q4-balance` s7 missing particle-view reference, `q8-kinds` s8 3-vs-4 gas test mismatch, `boss-golem` p5 clarifying full-yield (100%) bench furnace.
10. **Card gives answer / spoils discovery:** Removed `q8-kinds` s2 Card 1 equation spoiler (`CH4 + 2 O2 -> CO2 + 2 H2O`), `q3-change` s2 spoiling title (`A Sign Is Not Proof` → `Visible Clues`), `q3-change` s4 spoiling question & `O2` card hint, `q8-kinds` s7 Hint 3 `Mg` spoil, `q6-stoich` s5/s12 Key/rounding flaws, and method leaks in `q3-change` s6 / `boss-golem` p4–p5 refusals.
11. **Unhelpful hints/errors or choice-bar leaks:** Fixed `"three cards"` (`q4-balance` s2), `"five mass cards"` (`q6-stoich` s1), `"Turn a dial"` (`boss-golem` p3), `q2-names` s3 miss, and `q3-change` s6 / `boss-golem` p4–p5 method-leaking refusals.
12. **Misleading/imprecise wording or colons:** Fixed double colons and colon-as-comma across `q2` s6, `q4` `countsMsg` & s2/s4/s5 titles, `q5` s1/s5/s7, `q6` s10/s12/s13, `q8` s1/s2/s3/s5/s6, `q9` s4, `boss-golem` p1, `quest-story.js`, and over-broad `"molecule"` labels for `Fe`/`Na`/`NaOH` in `q4-balance`. Fixed broken LaTeX, raw math, and British spellings in `bank/unit07.json`.

# Teaching Overhaul Plan: Unit 10 — Brinewire (Electrochemistry)

Plan following `docs/prompts/teach-world.md`. Live tracker updated as work progresses.

## 1. Chain of Ideas (Before → After)

### Before
- **q1-halves** jumps from `Zn + Cu²⁺` electron transfer to oxidation numbers, then interrupts with a `predict` stage about where zinc's electrons go (`s5-predict`) whose payoff doesn't arrive until Bench 2, then shows an agent diagram that prints `"Reducing agent"` and `"Oxidizing agent"` right on the bench.
- **q2-activity** starts directly on balancing half-reactions with no connection back to the prediction from Bench 1; its base-conversion hints hand over the exact counts (`4 OH⁻`, `4 H₂O`, `2 H₂O`, and the entire acid-balanced `ClO⁻` equation); the bench note on Stage 7 also prints `(add 4 OH⁻ to both sides)`.
- **q3-galvanic** connects displacement to galvanic cells, with a few broken colons, a prompt/action mismatch (`Dip the strips:`), a capitalization bug in `dipLine`, and a plaque printing the answer ordering instruction.
- **q4-potential** prints `log K = nE° / 0.0592` on the bench without deriving it from `ΔG° = −nFE° = −RT ln K`, lacks a worked example on Stage 2 (cell voltage gap), lacks recap glosses for `volt`, `coulomb`, `M`, `kJ`, `free energy`, `equilibrium`, and `K`, and its story quotes the wrong cell (`Zn|Ag` instead of `Mg|Cu`) for Stage 6's `ΔG°`.
- **q5-load** puts `s3-zinc` (raising product lowers voltage) *between* the Sn–Pb dead-cell run (`s2-run`) and its explanation (`s4-balance`), puts the concentration cell (`s5-copper`) *before* the Nernst equation (`s6-nernst`) while spoiling the answer in the briefing, and has no typed concentration-cell calculation stage.
- **q6-electrolysis** has prompts that ask "Which way..." / "How many..." when grading expects configuring the apparatus, omits minutes→seconds in Stage 4's worked example, uses `"aluminium"`, states a chemically misleading reason for chlorine over oxygen at brine's anode (omitting **overpotential**), and has no reverse worked example before Stage 7 (sealed plate current).
- **boss-clamp** has a capitalization bug in `dipLine`, a stale header comment naming zinc instead of copper on Phase 5, and minor hint/LaTeX cleanup.
- **Banks** contain a misassigned question (`q2-activity#e1` tests metal displacement instead of balancing), a misassigned worked problem (`q1-halves#w` balances dichromate in acid instead of oxidation numbers and agents), a repeated worked problem (`q2-activity#w` duplicates Stage 8), and malformed LaTeX.

### After (Every link connected by **because** or **so**)
1. **Atoms & redox (`q1-halves`, 7 stages):** Neutral atoms hold equal protons and electrons, **so** losing negative electrons leaves a positive ion and gaining electrons lowers the charge → **so** we name electron loss *oxidation* and gain *reduction* (OIL RIG) → **because** neutral molecules and polyatomic ions hide uneven electron sharing behind one overall charge, we assign *oxidation numbers* summing to the overall charge → **so** comparing oxidation numbers before and after a reaction spots *spectator ions* and tells redox apart from simple ion-swapping → **because** electrons move between two reactants, we name the donor the *reducing agent* and the acceptor the *oxidizing agent*.
2. **Conservation & balancing (`q2-activity`, 9 stages):** **Because** electrons lost by zinc in Bench 1 must go somewhere (`s1-predict`), we split redox reactions into *half-reactions* (`s2-halves`) and see every electron explicitly → **because** electrons cannot disappear, unequal halves must be scaled to match (`s3-match`) → **because** oxygen and hydrogen atoms in polyatomic ions cannot vanish in water, we balance O with $\ce{H2O}$ (`s4-oxygen`), H with $\ce{H+}$ in acid, and charge with $\ce{e-}$ (`s5-hydrogen`, `s6-permanganate`) → **so** we can combine balanced acid halves (`s7-join`) → **because** basic solutions hold $\ce{OH-}$ instead of free $\ce{H+}$, adding $\ce{OH-}$ to both sides converts any acid half-reaction into base (`s8-base-convert`, `s9-base-full`).
3. **Spontaneous flow & galvanic cells (`q3-galvanic`, 8 stages):** Testing which strips get coated shows some metals lose electrons more readily (*displacement*, `s1-dip`) → **so** ranking four metals builds an *activity series* (`s2-rank`), predicting and confirming that displacement runs one way only (`s3-predict`, `s4-test`) → **because** separating the halves with a wire forces electrons through an external circuit, charge builds up and kills the current until a *salt bridge* lets ions balance both beakers (`s5-bridge`) → **so** we define *anode* (oxidation), *cathode* (reduction), and *galvanic cell* (`s6-roles`), trace negative bridge ions toward the anode (`s7-ions`), and record any cell in *cell notation* (`s8-notation`).
4. **Voltage, free energy & $K$ (`q4-potential`, 7 stages):** The activity series tells direction, **so** measuring each metal against a 0 V hydrogen reference assigns a numeric *standard reduction potential* $E^\circ$ (`s1-reference`) → **so** a cell's voltage $E^\circ_{\text{cell}}$ is the gap $E^\circ_{\text{cathode}} - E^\circ_{\text{anode}}$ (`s2-cell`) and runs only when positive (`s3-lamp`) → **because** voltage is energy per unit charge (1 V = 1 J/C), doubling the reaction doubles the energy while leaving the voltage unchanged (`s4-predict`, `s5-scale`) → **so** total energy released is $\Delta G^\circ = -nFE^\circ$ (`s6-energy`), and setting $-nFE^\circ = -RT\ln K$ links voltage to equilibrium via $\log K = \frac{nE^\circ}{0.0592}$ (`s7-k`).
5. **Running down & Nernst (`q5-load`, 8 stages):** **Because** Sn–Pb has a tiny $E^\circ$ and small $K = 2.5$, we can watch it run all the way to 0 V while both ions stay present (`s1-predict`, `s2-run`) → **so** comparing live product/reactant ratio $Q$ to $K$ shows it stops because $Q = K$, not because it ran out (`s3` `s4-balance`) → **so** raising product $[\ce{Zn^{2+}}]$ raises $Q$ and lowers voltage (`s4` `s3-zinc`), leading to the *Nernst equation* $E = E^\circ - \frac{0.0592}{n}\log Q$ (`s5` `s6-nernst`) and ranking three Zn–Cu cells (`s6` `s7-rank`) → **because** $Q \neq 1$ even when $E^\circ = 0\text{ V}$, two beakers of the same metal at different concentrations form a *concentration cell* (`s7` `s5-copper`, `s8` `s8-conc-calc`).
6. **Forcing reactions backwards (`q6-electrolysis`, 7 stages):** **Because** a galvanic cell runs spontaneously at $+1.10\text{ V}$, a power supply exceeding $1.10\text{ V}$ in reverse drives *electrolysis* and plates zinc (`s1-reverse`) → **so** in molten $\ce{NaCl}$, $\ce{Na+}$ gains electrons where electrons enter (cathode) (`s2-melt`) → **because** $1\text{ A} = 1\text{ C/s}$, charge passed is $q = It$ (`s3-charge`) → **so** combining $q = It$, $F = 96{,}485\text{ C/mol}$, half-reaction electrons, and molar mass gives *Faraday's law* (`s4-copper`) → **so** galvanic cells in series add voltage to exceed water's $1.23\text{ V}$ gap (`s5-chain`), brine gives $\ce{Cl2}$ over $\ce{O2}$ because of *overpotential* (`s6-gases`), and Faraday's law runs backwards from weighed mass to current (`s7-sealed`).
7. **Mastery boss (`boss-clamp`, 5 phases):** Combines activity series, galvanic anode detection, $E^\circ_{\text{cell}}$ gap, zinc concentration cell, and Faraday plating mass on fresh cases.

## 2. Stage-by-Stage Student-Knowledge Table (Target Design)

| Bench / Stage | Uses (Prior Knowledge / Skills) | Teaches | Where Each Used Item Was Taught |
| --- | --- | --- | --- |
| q1 s1 `s1-transfer` | atoms, protons, electrons, charge, ions | oxidation, reduction, redox, OIL RIG | Recap on Card 1 (`see: 'ions-form'`) + primer `ions` |
| q1 s2 `s2-ox-charge` | neutral molecule, O = −2, H = +1, algebra | oxidation number, neutral sum rule | q1 s1 + Card 1–3 + worked $\ce{SO3}$ |
| q1 s3 `s3-polyatomic` | oxidation number, O = −2, ion charge | polyatomic ion, ion sum rule | q1 s2 + Card 1–2 + worked $\ce{SO4^{2-}}$ |
| q1 s4 `s4-track` | oxidation number rules, before/after comparison | spectator ions, spotting redox changes | q1 s2–s3 |
| q1 s5 `s6-agents` | oxidation, reduction, reactants | reducing agent, oxidizing agent | q1 s1 + Card 1–2 |
| q1 s6 `s7-agent-new` | reducing/oxidizing agents, reactants only | applying agents to new pair | q1 s5 |
| q1 s7 `s8-sealed` | oxidation numbers, redox vs non-redox | classifying 4 reactions (A–D) | q1 s2–s4 + Card 1–2 |
| q2 s1 `s1-predict` | electron loss/gain in Zn + Cu²⁺ | predict where lost electrons go | q1 s1 |
| q2 s2 `s1-halves` | oxidation, reduction, charge = −1 per e⁻ | half-reaction, balancing charge | q1 s1 + q2 s1 + Card 1–2 |
| q2 s3 `s2-match` | half-reactions, electron conservation, LCM | scaling halves so emitted = absorbed | q2 s2 + Card 1–2 |
| q2 s4 `s3-oxygen` | half-reactions, atom conservation | balancing O with $\ce{H2O}$ | q2 s2 + Card 1–2 |
| q2 s5 `s4-hydrogen` | $\ce{H2O}$, acidic solution ($\ce{H+}$), charge | balancing H with $\ce{H+}$ & charge with $\ce{e-}$ | q2 s2, s4 + Card 1–2 |
| q2 s6 `s5-permanganate` | MnO₄⁻ (+7 → +2), acid balancing steps | full acid half-reaction | q1 s3 + q2 s4–s5 |
| q2 s7 `s6-join` | scaling halves, balanced acid halves | combining MnO₄⁻ + 5 Fe²⁺ | q2 s3, s6 |
| q2 s8 `s7-base-convert` | basic solution ($\ce{OH-}$), neutralizing $\ce{H+}$ | converting acid half to base | q2 s5 + Card 1–2 + worked $\ce{NO2-}$ |
| q2 s9 `s8-base-full` | acid steps + base conversion | full base half-reaction ($\ce{ClO- -> Cl-}$) | q2 s4–s5, s8 |
| q3 s1 `s1-dip` | electron transfer, metal atoms vs ions | displacement coating | q1 s1 + Card 1–2 |
| q3 s2 `s2-rank` | displacement tests, comparing counts | activity series | q3 s1 |
| q3 s3 `s3-predict` | activity series (Zn ahead of Cu) | predict reverse pair (Cu in Zn²⁺) | q3 s2 |
| q3 s4 `s4-test` | displacement, activity series | one-way displacement confirmed | q3 s1–s3 |
| q3 s5 `s5-bridge` | electric current (A), charge buildup | salt bridge keeps current steady | q1 s1 + q3 s1 + Card 1–2 |
| q3 s6 `s6-roles` | oxidation, reduction, electrode, wire | anode, cathode, galvanic cell | q1 s1 + q3 s5 + Card 1–2 |
| q3 s7 `s7-ions` | anode/cathode, salt bridge ions | negative ions move toward anode | q3 s5–s6 |
| q3 s8 `s8-notation` | anode, cathode, salt bridge | cell notation (`\|`, `\|\|`) | q3 s6 + Card 1–2 (Mg/Fe example) |
| q4 s1 `s1-reference` | activity series, volt (J/C), M (mol/L) | standard reduction potential ($E^\circ$) | q3 s2 + Card 1–3 |
| q4 s2 `s2-cell` | $E^\circ$, anode/cathode | $E^\circ_{\text{cell}} = E^\circ_{\text{cathode}} - E^\circ_{\text{anode}}$ | q4 s1 + worked Zn\|Cu |
| q4 s3 `s3-lamp` | $E^\circ_{\text{cell}}$, positive vs negative | positive voltage runs spontaneously | q4 s2 + Card 1–2 |
| q4 s4 `s4-predict` | reaction scaling, voltage | predict effect of doubling reaction | q2 s3 + q4 s1–s2 |
| q4 s5 `s5-scale` | voltage, kJ (1000 J) | voltage is intensive; energy doubles | q4 s4 + Card 1 |
| q4 s6 `s6-energy` | coulomb (C), $F$, $\Delta G^\circ$, mol | $\Delta G^\circ = -nFE^\circ$ | q4 s5 + Card 1–3 + worked 1 mol/0.80 V + primers `mole`, `ladder` |
| q4 s7 `s7-k` | $\Delta G^\circ$, equilibrium, $K$, $\log_{10}$ | $\log K = \frac{nE^\circ}{0.0592}$ | q4 s6 + Card 1–3 + worked Zn\|Cu + primer `log` |
| q5 s1 `s1-predict` | $E^\circ$, small $K$ (2.5) | predict what remains in dead Sn–Pb cell | q4 s7 + Card 1–2 |
| q5 s2 `s2-run` | Sn–Pb cell under load, ion counts | dead cell still holds both ions | q5 s1 |
| q5 s3 `s4-balance` | $K$, live ion ratio | reaction quotient ($Q$); stops at $Q = K$ | q4 s7 + q5 s2 + primer `ratio` |
| q5 s4 `s3-zinc` | $Q$, M (mol/L), Zn\|Cu cell | more product ions lower voltage | q5 s3 + Card 1–2 |
| q5 s5 `s6-nernst` | $E^\circ$, $n$, $Q$, $\log_{10}$ | Nernst equation ($E = E^\circ - \frac{0.0592}{n}\log Q$) | q4 s7 + q5 s3–s4 + worked 0.01/1.0 M + primers `log`, `ratio` |
| q5 s6 `s7-rank` | Nernst equation, $Q$ vs 1 | ranking 3 Zn\|Cu cells by voltage | q5 s4–s5 + primer `log` |
| q5 s7 `s5-copper` | Nernst equation, $E^\circ = 0\text{ V}$ | concentration cell direction | q5 s5–s6 + Card 1–2 |
| q5 s8 `s8-conc-calc` | Nernst equation, $n = 1$ for Ag⁺ | calculate silver concentration cell voltage | q5 s5, s7 + worked Cu cell + primers `log`, `ratio` |
| q6 s1 `s1-reverse` | Zn\|Cu 1.10 V, plating, electron direction | electrolysis, electrolytic cell | q3 s6 + q4 s2 + Card 1–2 |
| q6 s2 `s2-melt` | electrolysis, molten ions, cathode/anode | molten NaCl products at electrodes | q6 s1 + q3 s6 + Card 1–2 |
| q6 s3 `s3-charge` | amperes (A), coulombs (C), time (s) | $q = I \times t$ ranking | q3 s5 + q4 s6 + Card 1–2 + primer `ladder` |
| q6 s4 `s4-copper` | $q = It$, $F$, $n$, molar mass (g/mol) | Faraday's law (g from I and t) | q6 s3 + q4 s6 + worked Al (16.0 min) + primers `mole`, `ladder` |
| q6 s5 `s6-chain` | voltage gap (1.23 V), cells in series | coupled reactions (2 cells split water) | q4 s2 + q6 s1 + Card 1–2 |
| q6 s6 `s7-gases` | gas volumes, gas tests, brine ($\ce{Cl-}$) | overpotential gives $\ce{Cl2}$ over $\ce{O2}$ | q6 s2, s5 + Card 1–2 |
| q6 s7 `s8-sealed` | Faraday's law, molar mass, balance | reverse Faraday (I from g and t) | q6 s4 + worked Zn (10.0 min) + primers `mole`, `ladder` |
| boss-clamp (5 phases) | all unit10 benches | combined new cases | q1–q6 |

## 3. Twelve-Fault Tracker (Final Counts)

| # | Fault Type | Found | Fixed | Notes |
| --- | --- | --- | --- | --- |
| 1 | Needs something never taught | 16 | 16 | `q1 s1` (atoms/ions, `(II)`, OIL RIG "of electrons"), `q1 s2` (pure elements override O/H, ion example), `q1 s3` (`2−`, bare `±`), `q1 s4` (ionic compound), `q1 s5` (reactant), `q2 s2` (half-reaction), `q2 s5` (acidic solution, products side, bare `±`), `q2 s8` (basic solution, neutralize), `q3 s1–s2` (displacement, activity series), `q3 s5` (A), `q4 s1` (V, M, std H₂ electrode), `q4 s5` (kJ), `q4 s6` (C, `ΔG°`, mol), `q4 s7` (equilibrium, K, K temp, ln), `q6 s4` (molar mass), `q6 s6` (litmus/bleach, anode) |
| 2 | Facts with no thread | 9 | 9 | Inter-bench & inter-stage links added; `q1 s5` predict moved to `q2 s1`; `q5` reordered (`s4-balance`→s3, `s3-zinc`→s4, `s6-nernst`→s5, `s7-rank`→s6, `s5-copper`→s7, `s8-conc-calc`→s8); bridged `q5 s3→s4` Sn–Pb back to Zn–Cu |
| 3 | Rule or formula with no reason | 8 | 8 | `q1 s2` (why O=−2), `q2 s4` (why `H₂O`), `q2 s8` (why balance in acid first & add `OH⁻` to both sides), `q3 s5` (charge buildup repulsion), `q4 s2` (gap on ladder), `q4 s6` (`ΔG° = −nFE°_cell`), `q4 s7` (`ln K = 2.303 log K` bridge), `q5 s5` (Nernst from `E°` at `Q=1, K`) |
| 4 | Too much on one card | 9 | 9 | Split into focused `briefing.parts` (≤2 sentences/card) across q1–q6; gave `q3 s7` & `q4 s5` descriptive card titles |
| 5 | Idea used once, then dropped | 4 | 4 | Oxidation numbers carried from q1→q2; Q/K from q4→q5; F/coulombs from q4→q6; added `q5 s8` silver concentration-cell calculation |
| 6 | Prediction with nothing to reason from | 3 | 3 | Added evidence-linking briefings on `q2 s1`, `q3 s3`, `q4 s4`, `q5 s1` |
| 7 | Typed number with no example first | 4 | 4 | Added `briefing.worked` on `q1 s2` (`SO₃`), `q4 s2` (`Zn|Cu`), `q5 s8` (`Cu` conc cell), `q6 s7` (`Zn` reverse Faraday); updated `q6 s4` (min→s) |
| 8 | One word, several meanings | 3 | 3 | Clarified `charge` (ion charge vs coulombs), `balance` (equation balance vs `Q=K`), and `emitted/absorbed` vs `lost/gained` (`q2 s3`) |
| 9 | Question, action and answer mismatch | 4 | 4 | `q3 s1`, `q6 s1`, `q6 s5` prompts rewritten to match graded action; added rounding notes to `q5 s5` and `q6 s7` |
| 10 | Card/table gives answer away or only asks reading | 9 | 9 | `q1 s1` header/subs, `q1 s2/s3` printed equations, `q1 s4` card ox numbers, `q1 s5` `mode:'agents'` labels, `q1 s6` reactant-only hint removed, `q2` mystery line softened, `q2 s8` note & hints, `q2 s9` hints, `q5 s7` briefing |
| 11 | Unhelpful hints/errors/broken text/colons/visuals | 25 | 25 | Hint giveaways removed (`q1 s7`, `q2 s5/s6/s8/s9`), `dipLine` cap bugs (`q3`, `boss`), stray `},,` commas (`q1`/`q2`/`q3`), `q5 s8` "Stage 6→7" & "ions dissolve", `cell-tour-demos.js` stale indices, `cell-ox.js` sprite contrast/clearance, `cell-vessels.js` stray cylinder over `q5 s3` plot, `q5 s5` plaque spacing, colons/LaTeX/story/bank fixes |
| 12 | Wrong or misleading chemistry | 4 | 4 | `q6 s6` reward & story name overpotential; `q6 s6` fixed "aqueous H₂O"; `q4` story beat 4 fixed (`Mg|Cu`, `−523` kJ); `q6 s4` `"aluminium"`→`"aluminum"` |

## 4. Progress Checklist

- [x] Read repo docs, unit10 extract, layout text, glossary, banks, checks
- [x] Create `docs/plans/teach-unit10.md`
- [x] Rewrite `q1-halves.js` (8 → 7 stages)
- [x] Rewrite `q2-activity.js` (8 → 9 stages)
- [x] Rewrite `q3-galvanic.js` (8 stages)
- [x] Rewrite `q4-potential.js` (7 stages)
- [x] Rewrite `q5-load.js` (7 → 8 stages, reordered + new `s8-conc-calc`)
- [x] Rewrite `q6-electrolysis.js` (7 stages)
- [x] Polish `boss-clamp.js` (5 phases)
- [x] Update `unit10-electrochemistry.js`, `glossary/brinewire.js`, `quest-story.js`, `bank/unit10*.json`, `PRODUCT.md`
- [x] Update stage-keyed checks (`verify-teaching.mjs`, `verify-visuals.mjs`, `brinewire-q1/q2/q5-checks.mjs`, `cell-tour-demos.js`)
- [x] Run Pass-1 and Pass-2 beginner-reader subagent audits & apply all genuine text fixes (no third pass)
- [x] Capture and inspect headless bench screenshots (desktop + 2D fallback + sideways phone) & fix visual defects (`cell-ox.js`, `cell-vessels.js`, `q1-halves.js`, `q5-load.js`)
- [x] Update `docs/plans/teach-unit10.md`
- [x] Run `bench-layout-report.mjs --write --lower unit10`, `npm run verify` (78/79; sole pre-existing `verify:design` outside `unit10`), `npm run build` (exit 0)

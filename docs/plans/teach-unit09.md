# Teaching Overhaul Plan: Unit 09 — Verdigris (Acids and Bases)

Plan following `docs/prompts/teach-world.md`. Live tracker updated as work progresses.

## 1. Chain of Ideas (Before → After)

### Before
- **q1-handover** (7 stages) introduces proton transfer, ammonia, conjugate pairs, amphoteric water, $K_w$, and Lewis acids, **but** never recaps atoms, ions, chemical formulas, moles, molarity ($\text{M}$), scientific notation, or equilibrium before using them; `s6` `reward.math` assumes Teeter ("as you would for any reaction"); `s7` Tour says "watch where the hydrogens go" even though no hydrogens move in $\ce{BF3 + NH3}$.
- **q2-scale** (8 stages) jumps into typed pH calculations on `s2`, `s5`, and `s8` with **no worked examples** (`s3` explains $\log$ without a worked case either); `s1` uses tiny concentrations and logarithms before explaining why a log scale is needed; `s6` doesn't bridge back to water's own autoionization from `q1` s6.
- **q3-weak** (8 stages) asks for a prediction on `s1` with no grounding card; `s3` (percent ionization) has **no worked example**; `s4`, `s5`, and `s6` reference **Teeter** ("like the reactions in Teeter", "as in Teeter") even though every world is open from the start; `s5` Hint 2 hands over the arithmetic (`Multiply K_a by 0.15 and take the square root`).
- **q4-structure** (7 stages) asks for a prediction on `s1` with no periodic-table facts to reason from; `s4` and `s6` lack bridging cards from `s3` and `q3` s8 ($K_a \times K_b = K_w$); Tour text for `phrace` says "Place two acids" even when racing bases in `s6`, and `phacid` tells students to drag into the race on `s7` where there is no race fixture.
- **q5-salts** (7 stages) has a button label mismatch (`Pour` on the button vs `Mix` in Tour and `check()`); `s2` predicts acetic acid + NaOH without recalling `q4` s6; `s3` and `s4` ask for the pH verdict in the prompt **but only grade stopping at 50 mL** (ignoring the pH reading); `s6` has **no worked example**; `s7` Hint 2 plugs in `0.10`.
- **q9-titrate** (8 stages) has a `too wide` layout on `s1`; `s5` (diprotic $\ce{H2SO4}$) has **no worked example**; `s3`, `s7`, and `s8` lack bridging briefings connecting indicators, equivalence point, and endpoint.
- **q6-titrate** (8 stages) sounds like the first titration bench in its story/lead line instead of building on `q9-titrate`; `s2` doesn't bridge back to `q5` s3; `s4` doesn't clarify why `4.74` matches `4.75` within `0.01`; `s8` (finding unknown $K_a$) has **no worked example**.
- **q7-buffer** (8 stages) has `noTour: true` and no briefing on `s1`; `s2` and `s3` introduce **Le Chatelier's principle** only in the reward card; `s7` uses an exclamation mark (`We ran out of acetate!`); `s3`, `s4`, and `s8` lack inter-stage bridges.
- **q8-capacity** (7 stages) has `noTour: true` and no briefing on `s1`; `s2` omits defining *protonated*/*deprotonated*; `s5` (fort's tank) has **no worked example** and Hint 3 hands over the multiplication; `s7` button says `Pour acid` while Tour and hints say `Add acid`.
- **boss-leach** (5 phases) has no brief connecting each phase to its source bench, and Phase 2's prompt asks a two-part question instead of matching the 3-card rail order.
- **Banks & Story**: `q1-handover#w` asks for **pH and pOH** before Bench 2 teaches them; `q4-structure#b2` uses untaught term *"the inductive effect"*; `unit09.json` mixes British spellings (`litre`, `colour`) and inconsistent LaTeX; `q6-titrate` mystery/lead line ignores `q9-titrate`.

### After (Every link connected by **because** or **so**)
1. **Proton transfer (`q1-handover`, 7 stages):** Atoms hold equal protons and electrons, **so** losing an electron leaves a positive ion and bare $\ce{H+}$ is a proton → **so** acids donate $\ce{H+}$ to water to make $\ce{H3O+}$ (`s1`) and bases like $\ce{NH3}$ have no $\ce{OH-}$ **yet** accept $\ce{H+}$ from water to leave $\ce{OH-}$ (`s2`–`s3`) → **so** every acid leaves a *conjugate base* one $\ce{H+}$ lighter (`s4`) → **because** water can both donate and accept protons, it is *amphoteric* (`s5`) → **so** water reacts with itself (*autoionization*), keeping $[\ce{H3O+}][\ce{OH-}] = K_w = 1.0 \times 10^{-14}$ (`s6`) → **and** $\ce{NH3}$ actually grabbed $\ce{H+}$ with its *lone pair*, leading to *Lewis* acids and bases that share an electron pair with no proton moving (`s7`).
2. **Measuring acidity (`q2-scale`, 8 stages):** **Because** $[\ce{H3O+}]$ spans $10^{-1}$ to $10^{-14}\text{ M}$, we use the $-\log$ *pH* scale so each tenfold dilution raises pH by 1 (`s1`) → **so** pure powers of ten read directly (`s2`, worked $10^{-4}\text{ M}$) and in-between values use $\log_{10}$ (`s3`, worked $2.0 \times 10^{-3}\text{ M}$) → **because** $K_w = 1.0 \times 10^{-14}$, $\text{pH} + \text{pOH} = 14$ (`s4`), letting us compute pH for strong bases like $\ce{Ba(OH)2}$ (`s5`, worked $\ce{Ca(OH)2}$) → **because** pure water also autoionizes, diluting acid stops near pH 7 (`s6`) and warming water raises $K_w$ so neutral water reads below 7 (`s7`) → **so** we can reverse pH with $[\ce{H3O+}] = 10^{-\text{pH}}$ (`s8`, worked pH 3.30).
3. **Strong vs weak (`q3-weak`, 8 stages):** **Because** $\ce{HCl}$ ionizes completely while $\ce{NH3}$ reacted reversibly (`<=>`), acetic acid at the same $0.10\text{ M}$ reads a higher pH (`s1`–`s2`) → **so** *percent ionization* quantifies the share that donated $\ce{H+}$ (`s3`, worked $0.20\text{ M}$) → **because** weak-acid ionization reaches equilibrium, the ratio $K_a = \frac{[\ce{H3O+}][\ce{A-}]}{[\ce{HA}]}$ stays fixed (`s4`) → **so** an ICE table predicts pH from $K_a$ at any concentration (`s5`, worked $0.20\text{ M}$) and explains why diluting raises percent ionization (`s6`) → **and** weak bases follow the same equilibrium rule with $K_b$ (`s7`), linking conjugate pairs by $K_a \times K_b = K_w$ (`s8`).
4. **Why structure sets strength (`q4-structure`, 7 stages):** On Bench 3, $\ce{HCl}$ was strong while $\ce{HF}$ and acetic acid were weak, **so** we compare molecular structure in proton races (`s1`) → down a column, larger atoms weaken the $\ce{H-X}$ bond and spread charge (`s2`) → across a row, higher *electronegativity* stabilizes the negative ion left behind (`s3`) → extra electronegative oxygens share charge further (`s4`) → $\ce{C=O}$ next to $\ce{O-H}$ spreads charge over two oxygens by *resonance* (`s5`) → **because** $K_a \times K_b = K_w$, stronger acids leave weaker conjugate bases (`s6`) → applied together to five unlabeled acids (`s7`).
5. **Neutralization and salts (`q5-salts`, 7 stages):** Mixing strong acid and strong base makes water and neutral ions at pH 7.00 (`s1`) → **because** weak-acid conjugate bases react with water (`q4` s6), neutralizing acetic acid leaves basic acetate at pH 8.72 (`s2`–`s3`, *salt hydrolysis*) and neutralizing ammonia leaves acidic $\ce{NH4+}$ at pH 5.28 (`s4`) → **so** checking which parent is strong or weak sorts four salt solutions (`s5`) → when one reactant is in excess, leftover moles divided by total volume set pH (`s6`, worked 25+15 mL) → **and** $K_b = \frac{K_w}{K_a}$ computes a salt's exact pH (`s7`, worked NaF).
6. **Measuring unknowns (`q9-titrate`, 8 stages):** To measure an unknown acid, we add known base slowly until all $\ce{H+}$ reacts (`s1`), using a *burette* and an *indicator* (`s2`) → the exact moment moles of base match moles of acid is the *equivalence point* (`s3`) → **so** titration calculates unknown $\ce{HCl}$ (`s4`) and diprotic $\ce{H2SO4}$ (`s5`, worked $20.0\text{ mL}$ $\ce{H2SO4}$) → **because** an indicator is a weak acid ($\ce{HIn}$), it flips color when it loses $\ce{H+}$ (`s6`), giving its *endpoint* (`s7`), which must sit close to equivalence (`s8`).
7. **Full titration curves (`q6-titrate`, 8 stages):** Plotting pH against base added turns a single flash into a *titration curve* (`s1`) → strong $\ce{HCl}$ jumps at pH 7, **but** weak acetic acid jumps above 7 (`s2`–`s3`, because acetate hydrolyzes) → halfway to equivalence, $[\ce{A-}] = [\ce{HA}]$, **so** $\text{pH} = \text{p}K_a$ (`s4`) → the indicator must match the pH of the jump (`s5`) → polyprotic acids jump once per proton (`s6`) → weak base titrated with acid drops below 7 (`s7`) → **so** one curve reveals an unknown weak acid's $K_a$ (`s8`, worked $30.0\text{ mL}$ curve).
8. **Buffers (`q7-buffer`, 8 stages):** Near the flat middle of a titration curve, both $\ce{HA}$ and $\ce{A-}$ sit together, **so** we test whether that pair resists pH change (`s1`–`s2`, *Le Chatelier's principle*) → $\ce{A-}$ consumes added acid and $\ce{HA}$ consumes added base (`s3`), working best near a $1:1$ ratio (`s4`) → rearranging $K_a$ gives *Henderson–Hasselbalch* to compute pH (`s5`) or build a target ratio (`s6`) → **and** adding $\ce{NaOH}$ to half of a weak acid builds a buffer right in the flask (`s7`), generalizing to ammonium/ammonia (`s8`).
9. **Protonation, capacity, and solubility (`q8-capacity`, 7 stages):** Turning Henderson–Hasselbalch around tells whether the *protonated* ($\ce{HA}$) or *deprotonated* ($\ce{A-}$) form dominates at any pH (`s1`–`s2`), explaining why indicators flip at $\text{p}K_a$ (`s3`) → **because** a buffer fails when its conjugate base runs out, higher concentration gives higher *buffer capacity* (`s4`–`s5`, worked $1.5\text{ L}$ formate tank) → picking an acid with $\text{p}K_a$ near target pH keeps both forms plentiful (`s6`) → **and** proton transfer dissolves solids whose negative ion is a weak-acid conjugate base ($\ce{Mg(OH)2}$ vs $\ce{AgCl}$, `s7`).
10. **Mastery boss (`boss-leach`, 5 phases):** Combines warm-water neutrality (`q2`), concentration × percent ionized (`q3`), salt hydrolysis (`q5`), weak-base titration indicator (`q6`), and ammonium buffer design (`q7`).

## 2. Stage-by-Stage Student-Knowledge Table (Target Design)

| Bench / Stage | Uses (Prior Knowledge / Skills) | Teaches | Where Each Used Item Was Taught |
| --- | --- | --- | --- |
| q1 s1 `s1-hcl` | atoms, protons, electrons, ions, formulas | Brønsted–Lowry acid, proton ($\ce{H+}$), hydronium ($\ce{H3O+}$) | Recap cards 1–2 (`ions-form`, `hydronium`) + primer `ions` |
| q1 s2 `s2-predict` | acid donates $\ce{H+}$, hydroxide ($\ce{OH-}$), $\ce{NH3}$ | predict behavior of base with no $\ce{OH}$ | q1 s1 + Card 1 |
| q1 s3 `s3-nh3` | proton transfer, reversible `<=>` | Brønsted–Lowry base, $\ce{OH-}$ from water | q1 s1–s2 + Card 1 |
| q1 s4 `s4-pairs` | acid donates $\ce{H+}$, charge bookkeeping | conjugate acid–base pair | q1 s1, s3 + Cards 1–2 ($\ce{HCl}/\ce{Cl-}$) |
| q1 s5 `s5-amphoteric` | acid vs base definitions | amphoteric ($\ce{H2O}$ acts both ways) | q1 s1, s3 + Card 1 |
| q1 s6 `s6-kw` | amphoteric, equilibrium, M (mol/L), powers of 10 | autoionization, $K_w = 1.0 \times 10^{-14}$ | q1 s5 + Cards 1–3 (`dynamic-eq`, `sci-notation`) + primer `tens` |
| q1 s7 `s7-lewis` | $\ce{NH3}$ accepts $\ce{H+}$, unshared electron pair | lone pair, Lewis acid and base | q1 s3 + Cards 1–2 |
| q2 s1 `s1-steps` | $[\ce{H3O+}]$, powers of 10, dilution | pH scale (10× per step) | q1 s6 + Cards 1–2 (`sci-notation`, `log-scale`) + primer `tens` |
| q2 s2 `s2-powers` | pH steps, powers of 10 | pH of pure $10^{-n}$ strong acid | q2 s1 + worked $10^{-4}\text{ M}$ + primers `tens`, `log` |
| q2 s3 `s3-between` | $\log_{10}$, $\text{pH} = -\log[\ce{H3O+}]$ | pH between powers of ten | q2 s1–s2 + Cards 1–2 + worked $2.0 \times 10^{-3}\text{ M}$ + primer `log` |
| q2 s4 `s4-poh` | $K_w$, $\log$, $\ce{OH-}$ | pOH, $\text{pH} + \text{pOH} = 14$ | q1 s6 + q2 s3 + Cards 1–2 |
| q2 s5 `s5-baoh2` | pOH, $\text{pH}+\text{pOH}=14$, formula ratios | strong base, 2 $\ce{OH-}$ per $\ce{Ba(OH)2}$ | q2 s4 + worked $\ce{Ca(OH)2}$ + primer `log` |
| q2 s6 `s6-dilute` | dilution, water's own $\ce{H3O+}$ | pH limit near 7 | q1 s6 + q2 s1 + Card 1 |
| q2 s7 `s7-warm` | autoionization, $K_w$ grows with $T$, pH/pOH | neutral means $[\ce{H3O+}]=[\ce{OH-}]$, not always 7 | q1 s6 + q2 s4 + Cards 1–2 |
| q2 s8 `s8-sealed` | $\text{pH} = -\log[\ce{H3O+}]$ | $[\ce{H3O+}] = 10^{-\text{pH}}$ | q2 s3 + worked pH 3.30 + primer `log` |
| q3 s1 `s1-predict` | strong $\ce{HCl}$ pH 1.00, reversible `<=>` | predict weak vs strong pH | q1 s3 + q2 s1 + Cards 1–2 |
| q3 s2 `s2-sort` | pH meter, particle counts | ionize, strong vs weak acid | q3 s1 + Cards 1–2 |
| q3 s3 `s3-percent` | $10^{-\text{pH}}$, percent ratio | percent ionization | q2 s8 + q3 s2 + worked $0.20\text{ M}$ + primers `log`, `ratio` |
| q3 s4 `s4-ka` | reversible `<=>`, equilibrium ratio | acid dissociation constant $K_a$ | q1 s6 + q3 s2 + Cards 1–2 (`k-expression`) + primer `ratio` |
| q3 s5 `s5-ice` | $K_a$, ICE table, square root, small-$x$ | pH of weak acid from $K_a$ | q2 s3 + q3 s4 + worked $0.20\text{ M}$ + primers `log`, `ratio` |
| q3 s6 `s6-dilute` | $K_a$, percent ionization, $Q$ vs $K$ | dilution raises percent ionized | q3 s3–s5 + Card 1 |
| q3 s7 `s7-kb` | weak base `<=>`, $K_a$ pattern | base dissociation constant $K_b$ | q1 s3 + q3 s4 + Cards 1–2 + primer `ratio` |
| q3 s8 `s8-kw` | $K_a$, $K_b$, $K_w$ | $K_a \times K_b = K_w$ | q1 s6 + q3 s4, s7 + Card 1 + primer `tens` |
| q4 s1 `s1-predict` | strong vs weak, halogen column | predict $\ce{HF, HCl, HBr}$ order | q3 s2 + Cards 1–2 (`atomic-radius`) |
| q4 s2 `s2-halides` | conjugate base, bond length, atom size | halogen size trend | q1 s4 + q4 s1 + Cards 1–2 (`atomic-radius`) |
| q4 s3 `s3-row` | electronegativity (EN), row trend | EN trend across row | q4 s2 + Cards 1–2 (`dipole-line`) |
| q4 s4 `s4-oxy` | EN, charge spreading | extra oxygens strengthen oxyacids | q4 s3 + Cards 1–2 |
| q4 s5 `s5-resonance` | $\ce{C=O}$ next to $\ce{O-H}$, charge sharing | resonance in carboxylic acids | q4 s4 + Cards 1–2 |
| q4 s6 `s6-bases` | $K_a \times K_b = K_w$, proton race | stronger acid → weaker conjugate base | q3 s8 + q4 s2–s5 + Cards 1–2 |
| q4 s7 `s7-sealed` | all 4 structure clues | rank 5 unlabeled acids | q4 s2–s5 + Card 1 |
| q5 s1 `s1-strong` | $\ce{H3O+} + \ce{OH-} \to 2\ce{H2O}$ | neutralization (strong/strong → pH 7.00) | q1 s1–s2 + Cards 1–2 |
| q5 s2 `s2-predict` | $\ce{Cl-}$ vs $\ce{CH3COO-}$ basicity | predict weak acid + strong base pH | q4 s6 + q5 s1 + Cards 1–2 |
| q5 s3 `s3-weak-acid` | neutralization, particle view, pH | salt, salt hydrolysis (basic salt, pH 8.72) | q5 s1–s2 + Card 1 |
| q5 s4 `s4-weak-base` | salt hydrolysis | acidic salt ($\ce{NH4Cl}$, pH 5.28) | q5 s3 + Card 1 |
| q5 s5 `s5-four` | strong vs weak parents, pH meter | classify 4 salts | q5 s3–s4 + Cards 1–2 |
| q5 s6 `s6-excess` | moles ($c \times V$), limiting reactant, $-\log$ | excess acid sets pH in total volume | q5 s1 + worked 25+15 mL + primers `amount`, `log` |
| q5 s7 `s7-calc` | $K_b = K_w/K_a$, weak-base ICE, $\text{pH}=14-\text{pOH}$ | calculate salt pH (sodium acetate) | q3 s8 + q5 s3 + worked $\ce{NaF}$ + primers `log`, `ratio` |
| q9 s1 `s1-predict` | moles = $c \times V$, 1:1 neutralization | predict $\ce{NaOH}$ volume for $\ce{HCl}$ | q5 s1 + Cards 1–2 (`moles-scoops`) + primer `amount` |
| q9 s2 `s2-burette` | $\ce{NaOH}$ neutralizes $\ce{HCl}$ | titration, burette, indicator | q9 s1 + Cards 1–2 |
| q9 s3 `s3-equiv` | indicator flash, $\ce{H3O+}/\ce{OH-}$ | equivalence point | q9 s2 + Cards 1–2 |
| q9 s4 `s4-unknown` | moles = $c \times V$, equivalence | find unknown $\ce{HCl}$ concentration | q9 s3 + worked $10\text{ mL}$ + primers `amount`, `ratio` |
| q9 s5 `s5-diprotic` | moles, 2 $\ce{H+}$ per $\ce{H2SO4}$ | diprotic titration stoichiometry | q9 s4 + worked $20\text{ mL}$ + primers `amount`, `ratio` |
| q9 s6 `s6-indicator` | indicator dye, weak acid $\ce{HIn}$ | indicator loses $\ce{H+}$ to flip color | q9 s2 + q3 s2 + Cards 1–2 |
| q9 s7 `s7-endpoint` | indicator color change, equivalence | endpoint (methyl orange flips early) | q9 s3, s6 + Cards 1–2 |
| q9 s8 `s8-choose` | endpoint vs equivalence | choose indicator closest to equivalence | q9 s7 + Card 1 |
| q6 s1 `s1-curve` | titration, pH meter | titration curve (pH vs mL) | q9 s3 + q2 s1 + Cards 1–2 |
| q6 s2 `s2-predict` | strong curve jumps at 7, acetate basic | predict acetic acid equivalence pH | q5 s3 + q6 s1 + Cards 1–2 |
| q6 s3 `s3-compare` | titration curves | weak acid equivalence above 7 | q6 s1–s2 + Card 1 |
| q6 s4 `s4-half` | $K_a$, $-\log$, equivalence volume | $\text{p}K_a$, half-equivalence ($\text{pH}=\text{p}K_a$) | q3 s4 + q6 s3 + Cards 1–2 (`log-scale`) + primer `log` |
| q6 s5 `s5-indicator` | endpoint, weak-acid equivalence > 7 | pick indicator matching jump | q9 s8 + q6 s3 + Card 1 |
| q6 s6 `s6-polyprotic` | diprotic $\ce{H2SO4}$, multiple jumps | polyprotic acid curve (2 jumps) | q9 s5 + q6 s1 + Cards 1–2 |
| q6 s7 `s7-base` | weak base $\ce{NH3}$, acidic $\ce{NH4+}$ | weak-base curve drops below 7 | q5 s4 + q6 s3 + Cards 1–2 |
| q6 s8 `s8-unknown` | half-equivalence, $10^{-\text{p}K_a}$ | find unknown $K_a$ from curve | q6 s4 + worked $30\text{ mL}$ curve + primer `log` |
| q7 s1 `s1-predict` | flat region of curve, $\ce{HA}+\ce{A-}$ | predict water vs buffer pH shift | q6 s4 + Cards 1–2 |
| q7 s2 `s2-test` | reversible `<=>`, disturbance | buffer, Le Chatelier's principle | q7 s1 + Cards 1–2 (`le-chatelier-bounce`) |
| q7 s3 `s3-jobs` | buffer, $\ce{H3O+}/\ce{OH-}$ | conjugate base takes acid; acid takes base | q7 s2 + Card 1 |
| q7 s4 `s4-ratios` | both components needed | $1:1$ ratio resists both ways best | q7 s3 + Card 1 |
| q7 s5 `s5-hh` | $K_a$, $-\log$ rearrangement | Henderson–Hasselbalch equation | q3 s4 + q7 s2 + Cards 1–2 + worked formic + primers `log`, `ratio` |
| q7 s6 `s6-build` | Henderson–Hasselbalch, $10^x$ | build target pH ratio | q7 s5 + Cards 1–2 + worked formic + primers `log`, `ratio` |
| q7 s7 `s7-make` | half-equivalence, $\ce{OH-}$ converts $\ce{HA}$ | make buffer from weak acid + $\ce{NaOH}$ | q6 s4 + q7 s5 + Cards 1–2 |
| q7 s8 `s8-identify` | weak acid + conjugate base pair | recognize $\ce{NH4+}/\ce{NH3}$ buffer | q7 s3–s7 + Card 1 |
| q8 s1 `s1-predict` | Henderson–Hasselbalch, $\text{p}K_a$ | predict dominant form at pH 3 & 6 | q7 s5 + Cards 1–2 |
| q8 s2 `s2-strip` | pH vs $\text{p}K_a$ | protonated vs deprotonated | q8 s1 + Cards 1–2 |
| q8 s3 `s3-indicator` | indicator is weak acid, 50/50 | indicator flips at its $\text{p}K_a$ | q9 s6 + q8 s2 + Cards 1–2 |
| q8 s4 `s4-capacity` | $1:1$ ratio, moles available | buffer capacity | q7 s4 + Cards 1–2 |
| q8 s5 `s5-tank` | moles = $c \times V$, 1:1 reaction | calculate tank buffer capacity | q8 s4 + worked $1.5\text{ L}$ + primer `amount` |
| q8 s6 `s6-choose` | 1:1 ratio best, protonation curves | choose acid with $\text{p}K_a \approx \text{pH}$ | q7 s4 + q8 s2 + Card 1 |
| q8 s7 `s7-solubility` | conjugate base strength, $\ce{H3O+}$ | pH and solubility ($\ce{Mg(OH)2}$ vs $\ce{AgCl}$) | q4 s6 + q8 s2 + Cards 1–2 (`precipitate`) |
| boss-leach p1–p5 | all Verdigris benches | combined mastery checks | q2, q3, q5, q6, q7 |

## 3. Twelve-Fault Tracker

| # | Fault Type | Found | Fixed | Notes |
| --- | --- | --- | --- | --- |
| 1 | Needs something never taught | 28 | 28 | Recaps/glosses across q1–q9, removed Teeter references (q1 s6, q3 s4–s6), `q1-handover#w` pH/pOH leak, `q4-structure#b2` inductive effect; glossary 23→38 `TERMS`, 22 `NEEDS`; `WITHHELD_VOCAB` lifted for `unit09` |
| 2 | Facts with no thread | 10 | 10 | Rebuilt **because / so** links across all 9 benches + `boss-leach`; aligned `quest-story.js` & `stage-story.js` so `q6-titrate` builds on `q9-titrate` |
| 3 | Rule or formula with no reason | 10 | 10 | Explained origin of pH `-\log`, `K_w`, omitting `H₂O` from `K_a`, `C=O` resonance, `K_a×K_b=K_w` hydrolysis, half-equivalence `pH=pK_a`, Le Chatelier left shift, Henderson–Hasselbalch, 4.74 vs 4.75 rounding, indicator flip at `pK_a` |
| 4 | Too much on one card | 72 | 72 | 68 non-boss stages converted to multi-card `briefing.parts` (one idea per card, ≤2 sentences); 4 reward cards (`q4` s4, `q6` s6, `q7` s7, `boss` s3) trimmed to ≤2 sentences |
| 5 | Idea used once, then dropped | 6 | 6 | Explicit cross-bench recalls: `q1` s3/s6→`q2`/`q3`, `q3` s8→`q4` s6 & `q5` s7, `q4` s6→`q5` s2 & `q8` s7, `q5` s3/s4→`q6` s2/s7, `q9` s5/s8→`q6` s5/s6, `q6` s4→`q7` s7 |
| 6 | Prediction with nothing to reason from | 7 | 7 | Added grounding cards before predictions on `q1` s2, `q2` s6, `q3` s1, `q4` s1, `q5` s2, `q7` s1, `q8` s1 |
| 7 | Typed number with no example first | 9 | 9 | Added `briefing.worked` on `q2` s2, s3, s5, s8; `q3` s3; `q5` s6; `q9` s5; `q6` s8; `q8` s5 (14 total across unit09); added `÷ 1000` reminder on `q9` s4 worked |
| 8 | One word, several meanings | 6 | 6 | Unified `Mix` (`ph-mix.js`), `Add acid` (`ph-solid.js`), `Cards` (`ph-race-tour.js`), `this stage` (`q4` s7), `100 mL` sample vs `2.0 L` tank (`q8` s5), separated `endpoint` vs `equivalence point` and `protonated` vs `deprotonated` |
| 9 | Question, action and answer mismatch | 4 | 4 | `q5-salts` s3/s4 redesigned (`mixVerdictStage`) to grade both 50 mL + pH verdict; `boss-leach` p2 prompt matched to 3-card rail order; `q9-titrate` s1 resized `92×50`→`70×50` (`0.29`→`0.37` fill); `q1-handover` s7 button `'Mix BF₃ with NH₃'`→`'Mix'` |
| 10 | Card/table gives answer away or only asks reading | 7 | 7 | `showCount: false` on `q3` s2 & s5; removed arithmetic/value giveaways in `q3` s5 Hint 2, `q5` s2 briefing, `q5` s7 Hint 2, `q7` s6 (`10^{-0.30}`→`10^{-0.60}`), `q7` s8 briefing, `q8` s5 Hint 3 |
| 11 | Unhelpful hints/errors/broken text/Tour/buttons | 14 | 14 | Made 5 Tour files state-aware (all 93 steps ≤16 words); removed `noTour: true` on `q7` s1 & `q8` s1; fixed `q1` line 281 `$\ce{H+}$` escape, `q7` s7 `!`, `q9` s5 `find` case, `q4` s5 card labels; standardized US spellings & LaTeX in `unit09.json` |
| 12 | Wrong or misleading chemistry | 4 | 4 | `q1` s7 Tour (no hydrogens move in `BF₃+NH₃`); `q5` s2 compares `Cl⁻` vs acetic acid (not water); `q3` s5 removed misleading `2 of 200` vs pH 2.79; `q8` s7 softened `OH⁻` source wording (`left by water`) |

## 4. Progress Checklist

- [x] Read CLAUDE.md, PRODUCT.md, feedback notes, template, PATTERNS, chart, glossary, all 10 quests extract, layout text, bank JSON, story files, checks
- [x] Create `docs/plans/teach-unit09.md`
- [x] Fix `ph` kit button labels and Tour steps (`ph-mix.js`, `ph-solid.js`, `ph-pour-tour.js`, `ph-buffer-tour.js`, `ph-burette-tour.js`, `ph-strip-tour.js`, `ph-race-tour.js`)
- [x] Lift `unit09` `WITHHELD_VOCAB` in `tools/verify-learn.mjs`, expand `glossary/verdigris.js` (`TERMS` + `NEEDS`)
- [x] Rewrite `q1-handover.js`, `q2-scale.js`, `q3-weak.js`, `q4-structure.js`, `q5-salts.js` (+ update `verdigris-q5-checks.mjs`)
- [x] Rewrite `q9-titrate.js`, `q6-titrate.js`, `q7-buffer.js`, `q8-capacity.js`, `boss-leach.js`
- [x] Rewrite `src/learn/bank/unit09.json`, `src/story/quest-story.js` (unit09), `src/learn/engine/stage-story.js` (unit09)
- [x] Run targeted verification suite (`learn`, `table`, `choice`, `words`, `concepts`, `mathx`, `math`, `story`, `verdigris`, `teaching`)
- [x] Run beginner-reader subagent audits (Pass 1 + Pass 2) and fix findings
- [x] Capture and inspect headless bench screenshots (`bench-shots.mjs` + `bench-sheet.py`)
- [x] Run `bench-layout-report.mjs --write --lower unit09`, `npm run verify`, `npm run build`, finalize tracker

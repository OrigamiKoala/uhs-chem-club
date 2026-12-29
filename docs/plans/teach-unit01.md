# Teaching Overhaul Plan: Unit 01 — Tallow (Atoms)

Plan following `docs/prompts/teach-world.md`. Live tracker updated as work progresses.

## 1. Chain of Ideas (Before → After)

### Before
- **q1-grain** (8 stages): `s1` lacks a briefing bridging from the raided salt bin; `s4` has loose carbon atoms in Sample A (`t1`) instead of bonded molecules; `s5`/`s6` crowd 14–20 molecules in the microscope (`image-1.png`); `s6` model caption fails to render LaTeX (`image-2.png`); `s3` hint mentions a nonexistent microscope.
- **q2-core** (7 stages): `s3` pre-labels protons and neutrons in the briefing and on the trays instead of letting the student sort by charge first; `s4` has no `notYet` guard for 0 electrons; `s6` only grades 2 of 5 samples and leaks reasoning in miss messages; `s1` hints describe dragging a card instead of scientific reasoning.
- **q3-catalogue** (7 stages): Tested cards falsely print `loses 1` for Be (2 valence) and `gains 1` for S (2 short); element cards print `1 protons`; `s2` doesn't explain why columns jump from 2 to 13; `s6` and `s7` use British spelling and lack bridges to periodic trends.
- **q4-ledger** (8 stages): `s3` has an `outer(id)` bug reporting `17 outer electrons` instead of `7`; `s5` overloads one card with cation, anion, shielding, and nuclear pull; no second ion-ratio stage beyond `1:2` ($\ce{MgCl2}$).
- **q5-assay** (5 stages): `s1` doesn't explain why a magnet bends lighter atoms more; `s4` lacks a 3-isotope worked example and `reward.math`; no reverse-reasoning stage from listed average atomic mass to isotope abundance.
- **q6-weigh** (8 stages): `s1` sets `noTour: true`, hiding its briefing; `s2` asks a yes/no question while grading building methane; `s3` overloads one card with moles, $6.02 \times 10^{23}$, counters, quarter-mole blocks, and block height; no reverse $m = n \times M$ stage; `s9` lacks a worked example and `reward.math`.
- **boss-hopper** (5 phases): Bare parts-inventory Hint 1s; Phase 2 and Phase 5 prompts don't match the graded actions.
- **Banks & Story**: `unit01.json` includes `alpha particles`, tests ions in `q2-core#4` (before `q4-ledger`), and tests ionization energy / halogen reactivity in `q3-catalogue#5/#6` (never taught in unit01). `quest-story.js` uses `alpha particle` and `crate`.

### After (Every link connected by **because** or **so**)
1. **Atoms, Elements & Mixtures (`q1-grain`, 8 stages):** Zooming in shows smooth matter is separate **atoms** → one kind of atom is an **element**, distinguishable by mass in $\text{u}$ even when atoms look alike → atoms bonded together form **molecules** whose bonds break while single atoms cannot split (all three bonded samples A $\ce{CO2}$, B $\ce{H2O}$, C $\ce{H2}$ break, He does not) → formulas like $\ce{H2O}$ and $\ce{H2O2}$ count atoms, **so** different atom counts of the same elements make different **compounds** → the same atoms unbonded side by side make a **mixture** → classifying unknown samples by kinds of atom first, then bonding.
2. **Atomic Structure (`q2-core`, 7 stages):** Ordinary chemistry cannot split an atom, **so** firing fast positive particles at foil probes inside it (`predict` + `test`) and reveals a tiny, dense **nucleus** surrounded by mostly empty space → testing particles from the nucleus between charged plates sorts them into **positive ($+1$)** and **no charge ($0$)** before naming them **protons** and **neutrons** → **because** nuclei are positive while ordinary atoms are electrically neutral, negative **electrons** ($-1$, almost no mass) must balance the protons → electrons fill **shells** from the inside out ($2, 8, 8$ for the first 18 elements) → outer **valence electrons** are farthest from the nucleus and partly shielded by inner electrons, **so** atoms with 1 valence electron lose it, atoms 1 short of a full shell gain one, and full shells do not change (all 5 samples graded) → **because** neutrons can vary in the same element, the proton count (**atomic number**) alone decides which element an atom is.
3. **The Periodic Table (`q3-catalogue`, 7 stages):** Ordering the first 18 elements by **atomic number** causes valence counts to repeat every time a new shell starts → starting a new row (**period**) at each restart builds the **periodic table** (explaining why columns 3–12 begin in row 4) → vertical columns (**groups**) share valence electron counts (except helium, full at 2) → **so** Group 18 elements (**noble gases**) have full outer shells and show no change, elements on the left with 1–3 valence electrons lose them (**metals**), those on the right with 5–7 gain them (**nonmetals**), and Group 14 with 4 share electrons → **because** both atomic number and shell count change predictably across periods and down groups, the table predicts missing elements (Si, 14) and **atomic radius** down Group 1 (adding shells makes K larger than Na and Li).
4. **Isotopes and Ions (`q4-ledger`, 9 stages):** Protons set the element and electrons set reactions, while protons + neutrons set the **mass number** (each about $1\text{ u}$) → reading labels gives neutrons $= \text{mass number} - \text{atomic number}$ → atoms of the same element with different neutron counts are **isotopes**, which share the same electrons and **so** react alike → atoms whose electrons do not equal their protons carry a charge and are **ions** → inner electrons shield outer ones from nuclear pull, **so** magnesium's weakly pulled ($+2$) valence electrons leave to form a **cation** ($\ce{Mg^{2+}}$), while chlorine's strongly pulled ($+7$) outer shell gains an electron to form an **anion** ($\ce{Cl-}$) → **because** bulk compounds are electrically neutral, opposite ions cancel in whole-number ratios ($\ce{MgCl2}$ on s7, then a non-1:1 ratio $\ce{Al^{3+}} + \ce{O^{2-}} \to \ce{Al2O3}$ on new s8) → classifying any unknown sample by all three numbers (protons, neutrons, electrons) on s9.
5. **Atomic Mass (`q5-assay`, 6 stages):** **Because** elements exist as natural mixtures of isotopes, a mass spectrometer bends lighter charged atoms more than heavier ones to measure each isotope's percent **abundance** (independent of sample size) → balancing atoms on a seesaw shows that **average atomic mass** leans toward the more abundant isotope → dividing total mass by total atoms produces the **weighted average** formula (worked Chlorine → Boron $10.8\text{ u}$) → a **mass spectrum** plots abundance against mass for 2 or 3+ isotopes (worked 3-isotope Neon → Magnesium $24.3\text{ u}$) → matching a mass spectrum's weighted average to listed periodic-table masses identifies an element (Silicon) → turning the idea backwards: reading a listed average atomic mass (Copper $63.5\text{ u}$, Bromine $79.9\text{ u}$, Lithium $6.9\text{ u}$) reveals which isotope is more abundant (new s6).
6. **Molar Mass (`q6-weigh`, 9 stages):** Adding atomic masses in $\text{u}$ gives a molecule's **formula mass** (worked $\ce{NH3}$ → predict $\ce{CH4} = 16.0\text{ u}$, then confirm by building and weighing $\ce{CH4}$ on the balance) → **because** single atoms are too small to count, chemists count in **moles** ($6.02 \times 10^{23}$ particles, chosen so $1\text{ mol}$ of C-12 has mass $12.0\text{ g}$), **so** $1\text{ mol}$ of any substance has a mass in grams (**molar mass**, $\text{g/mol}$) matching its formula mass in $\text{u}$ → dividing mass by molar mass gives moles ($n = \frac{m}{M}$, $72\text{ g }\ce{H2O} = 4\text{ mol}$) → turning it around, multiplying moles by molar mass gives mass ($m = n \times M$, new s5: $2.5\text{ mol }\ce{CO2} = 110\text{ g}$) → comparing sealed samples proves equal grams do not hold equal atoms (rank C, O, H by moles on s6) → dividing an element's mass in a formula by the formula mass gives **percent by mass** (O in $\ce{H2O}$, s7) → working backwards from element masses to moles gives the simplest whole-number ratio, the **empirical formula** ($\ce{CH3}$, s8) → comparing empirical unit mass to measured molecular mass gives the **molecular formula** (worked $\ce{HO} \to \ce{H2O2}$ linking back to Bench 1 s6 → $\ce{CH3}$ into $30.0\text{ u} \to \ce{C2H6}$, s9).
7. **Mastery boss (`boss-hopper`, 5 phases):** Combines matter classification, neutral atom building, periodic table placement, weighted average identification, and molar balance on fresh cases.

## 2. Stage-by-Stage Student-Knowledge Table (Target Design — 51 Stages)

| Bench / Stage | Uses (Prior Knowledge / Skills) | Teaches | Where Taught |
| --- | --- | --- | --- |
| q1 s1 `Zoom In` | raided salt bin, Power dial | atom (separate particles) | q1 s1 Card 1 + microscope |
| q1 s2 `One Kind or Two?` | atom, microscope | element (one kind of atom) | q1 s1 + s2 Card 1–2 |
| q1 s3 `Count the Elements` | element, balance | unique atomic mass in u | q1 s2 + s3 Card 1–2 |
| q1 s4 `What Cannot Be Split` | atoms, elements | bond, molecule; atoms don't split | q1 s3 + s4 Card 1–2 (`bond-molecule`) |
| q1 s5 `Copy the Molecule` | molecule, microscope, C/H/O symbols | chemical formula ($\ce{H2O}$ subscript) | q1 s4 + s5 Card 1–2 |
| q1 s6 `Same Elements, Different Compound` | molecule, formula | compound ($\ce{H2O}$ vs $\ce{H2O2}$) | q1 s5 + s6 Card 1–2 (`same-elements`) |
| q1 s7 `Mixture or Compound?` | compound, bonds | mixture (unbonded side by side) | q1 s6 + s7 Card 1–2 (`compound-mixture`) |
| q1 s8 `Sort Them All` | element, compound, mixture | classifying all 3 with scope + Break bonds | q1 s2–s7 |
| q2 s1 `What Is Inside?` [predict] | atoms cannot split by bonds | predict foil-beam model | q1 s4 + q2 s1 Card 1–2 |
| q2 s2 `Fire Through It` | beam, detectors, prediction | nucleus, mostly empty space | q2 s1 + s2 |
| q2 s3 `What the Nucleus Holds` | nucleus, +/− attraction | sorting by charge → protons (+1), neutrons (0) | q2 s2 + s3 Card 1–2 (`plates-bend`) |
| q2 s4 `The Charge Balance` | proton (+1), neutron (0) | electron (−1), neutral balance | q2 s3 + s4 Card 1–2 |
| q2 s5 `Where the Electrons Sit` | electron, nucleus | electron shells (2, 8, 8 for first 18) | q2 s4 + s5 Card 1–2 (`shells-fill`) |
| q2 s6 `The Outer Shell Decides` | shells, shielding | valence electrons & transfer test (all 5 sorted) | q2 s5 + s6 Card 1–2 (`electron-transfer`) |
| q2 s7 `Which Are the Same Element?` | protons, neutrons, mass | atomic number decides the element | q1 s3 + q2 s3–s6 + s7 Card 1–2 |
| q3 s1 `Find the Repeat` | atomic number, valence electrons | periods (repeat at 1 outer dot) | q2 s5–s7 + q3 s1 Card 1–2 |
| q3 s2 `Complete the Last Row` | atomic number, periods | periodic table (18 elements; cols 3–12 gap note) | q3 s1 + s2 Card 1–2 |
| q3 s3 `Read Down, Not Along` | period, valence dots | group (columns share valence count; He limit) | q3 s2 + s3 Card 1–2 |
| q3 s4 `The Ones That Do Not React` | group, transfer test | noble gases (Group 18 full shells) | q2 s6 + q3 s3 + s4 Card 1–2 |
| q3 s5 `Metals and Nonmetals` | group, valence electrons | metals (1–3 lose), nonmetals (5–7 gain), 4 share | q3 s3–s4 + s5 Card 1–2 |
| q3 s6 `The Card That Is Not There` | period, group, atomic number | predicting missing element (Si, 14) | q3 s2–s5 + s6 Card 1–2 |
| q3 s7 `Estimating From Neighbors` | group, shells | atomic radius (pm) grows down Group 1 | q2 s5 + q3 s3 + s7 Card 1–2 (`atomic-radius`) |
| q4 s1 `Three Numbers Off One Atom` | protons, neutrons, electrons, u | mass number = p + n | q2 s3–s4 + q4 s1 Card 1–2 |
| q4 s2 `Read the Label` | atomic number, mass number | isotope notation (n = mass − atomic) | q4 s1 + s2 Card 1–2 |
| q4 s3 `Which Ones React Alike` | protons, neutrons, valence e⁻ | isotopes react alike | q2 s6 + q4 s2 + s3 Card 1–2 |
| q4 s4 `The Meter Is Not on Zero` | protons (+1), electrons (−1) | ion (net charge ≠ 0) | q2 s4 + q4 s1–s3 + s4 Card 1–2 |
| q4 s5 `Lose the Outer Shell` | ion, shells, inner shielding | cation ($\ce{Mg^{2+}}$); pull = Z − inner e⁻ | q2 s5–s6 + q4 s4 + s5 Card 1–3 (`ions-form`) |
| q4 s6 `Fill It Past Neutral` | ion, shells, nuclear pull | anion ($\ce{Cl-}$) | q4 s5 + s6 Card 1–2 |
| q4 s7 `Cancel The Charges` | $\ce{Mg^{2+}}$, $\ce{Cl-}$ | charge-balanced ratio ($\ce{MgCl2}$) | q4 s5–s6 + s7 Card 1–2 |
| q4 s8 `Balance Another Compound` [NEW] | charge cancellation | non-1:1 ratio ($\ce{Al^{3+}} + \ce{O^{2-}} \to \ce{Al2O3}$) | q4 s7 + s8 Card 1–2 |
| q4 s9 `File Them All` | protons, neutrons, charge | isotope vs ion vs different element | q4 s1–s8 + s9 Card 1 |
| q5 s1 `Sorted by Mass` | isotopes, mass number | mass spectrometer, abundance (%) | q4 s3 + q5 s1 Card 1–3 + primer `ratio` |
| q5 s2 `Where the Atoms Balance` | abundance, mass | average atomic mass (seesaw) | q5 s1 + s2 Card 1–2 (`seesaw-average`) |
| q5 s3 `Work Out the Average` [typed] | abundance, mass | weighted average (worked Cl → B) | q5 s2 + s3 Card 1–2 + worked Cl + primer `ratio` |
| q5 s4 `Reading a Spectrum` [typed] | weighted average | mass spectrum (worked 3-isotope Ne → Mg) | q5 s3 + s4 Card 1–2 + worked Ne |
| q5 s5 `Name the Element` | mass spectrum, periodic table | identifying unknown element (Si) | q3 s2 + q5 s4 + s5 Card 1 |
| q5 s6 `Read Backwards From the Average` [NEW] | weighted average, midpoint | infer dominant isotope (Cu, Br, Li) | q5 s2–s5 + s6 Card 1–2 |
| q6 s1 `Predicting Formula Mass` [typed] | average atomic mass (u), formulas | formula mass (worked $\ce{NH3}$ → $\ce{CH4}$) | q1 s5 + q5 s2 + q6 s1 Card 1–2 + worked $\ce{NH3}$ |
| q6 s2 `Confirming on the Scale` | formula mass, building molecules | weigh $\ce{CH4}$ on balance to confirm 16.0 u | q6 s1 + s2 Card 1 |
| q6 s3 `The Same Number of Atoms` | atomic mass | mole ($6.02 \times 10^{23}$), C-12 reference | q6 s1–s2 + s3 Card 1–3 (`mole-batch`) + primer `tens` |
| q6 s4 `Moles in a Sample` [typed] | mole, mass | molar mass (g/mol), $n = \frac{m}{M}$ (worked O → $\ce{H2O}$) | q6 s3 + s4 Card 1–2 (`moles-scoops`) + worked O + primer `mole` |
| q6 s5 `Mass From Moles` [NEW, typed] | molar mass, $n = \frac{m}{M}$ | $m = n \times M$ (worked $\ce{H2O}$ → $\ce{CO2}$) | q6 s4 + s5 Card 1–2 + worked $\ce{H2O}$ + primer `mole` |
| q6 s6 `Which Sample Holds the Most` | moles, molar mass | equal grams ≠ equal atoms (C, O, H) | q6 s4–s5 + s6 Card 1–2 |
| q6 s7 `Where the Mass Sits` [typed] | formula mass, percent | percent by mass (worked $\ce{CH4}$ → $\ce{H2O}$) | q6 s1–s6 + s7 Card 1–2 + worked $\ce{CH4}$ + primer `ratio` |
| q6 s8 `The Formula From the Masses` [typed] | moles, ratio | empirical formula (worked $\ce{H2O}$ → $\ce{CH3}$) | q6 s4, s7 + s8 Card 1–2 (`empirical-ratio`) + worked + primers `mole`,`ratio` |
| q6 s9 `The Whole Molecule` [typed] | empirical formula, molecular mass | molecular formula (worked $\ce{HO} \to \ce{H2O2}$; $\ce{CH3} \to \ce{C2H6}$) | q1 s6 + q6 s8 + s9 Card 1–2 + worked $\ce{HO}$ |
| boss-hopper p1–p5 | all unit01 benches | combined fresh cases (matter, core, card, slag, balance) | q1–q6 |

## 3. Twelve-Fault Tracker

| # | Fault Type | Found | Fixed | Notes |
| --- | --- | --- | --- | --- |
| 1 | Needs something never taught | 8 | 8 | `q1 s3` (u), `q3 s2` (cols 3–12 gap), `q3 s7` (pm), `q4 s5` (shielding), `q5 s1` (magnet deflection), `q6 s3` ($6.02 \times 10^{23}$ meaning), bank `q2-core#4` (ions) & `q3-catalogue#5/#6` (IE/halogens) |
| 2 | Facts with no thread | 7 | 7 | Inter-stage & inter-bench bridges via `briefing.parts` across q1–q6; `q6 s9` links back to `q1 s6` ($\ce{H2O2}$) |
| 3 | Rule or formula with no reason | 6 | 6 | `q2 s6` (why 1 valence loses / 7 gains), `q3 s7` (why radius grows down Group 1), `q4 s5` (effective pull), `q5 s3` (weighted average derivation), `q6 s4` (why g/mol = u), `q6 s8` (why grams→moles first) |
| 4 | Too much on one card | 3 | 3 | `q4 s5` split into 3 cards; `q5 s1` split into 3 cards; `q6 s3` split into 3 cards |
| 5 | Idea used once, then dropped | 3 | 3 | Added `q4 s8` ($\ce{Al2O3}$ non-1:1 ratio), `q5 s6` (reverse abundance from average), `q6 s5` ($m = n \times M$) |
| 6 | Prediction with nothing to reason from | 1 | 1 | `q2 s1` briefing & science-only hints |
| 7 | Typed number with no example first | 4 | 4 | Added `briefing.worked` + `reward.math` on `q5 s4` (Ne → Mg), `q6 s1` ($\ce{NH3}$ → $\ce{CH4}$), `q6 s5` ($\ce{H2O}$ → $\ce{CO2}$), `q6 s9` ($\ce{HO}$ → $\ce{C2H6}$) |
| 8 | One word, several meanings | 3 | 3 | Clarified `solid aggregate` → `smooth solid`, `alpha particle` → `fast positive particle`, `crate` → `sealed drum` |
| 9 | Question, action and answer mismatch | 6 | 6 | `q2 s6` (grades all 5 samples), `q6 s2`, `q6 s3`, `q6 s6`, `q6 s7`, `boss-hopper` p2 & p5 |
| 10 | Card/table gives answer away or only asks reading | 3 | 3 | `q2 s3` pre-labeled protons/neutrons in briefing & trays; `q2 s6` reasoning leaks in miss messages; `boss-hopper` bare parts-inventory Hint 1s |
| 11 | Unhelpful hints/errors/text/LaTeX | 12 | 12 | `image-1.png` (`scope.js` jitter + bond contrast + `q1-grain` counts/magnify + `boss-hopper` p1 pairs), `image-2.png` (`model-viewer.js` & `shape-explainer.js` `renderMath`), `q1 s3` phantom microscope hint, `q4 s3` `outer(id)` bug (`17` → `7`), `q6 s1` `noTour: true`, `tour.js` `replaceAll('{item}')`, `q2 s3` Bed label clearance, `q6 s1`/`s5` prompt wraps, colons, US English |
| 12 | Wrong or misleading chemistry | 3 | 3 | `q1 s4` Sample A (`t1`) loose C atoms instead of bonded molecule ($\ce{CO2}$); `cards.js` tested Be/S saying `loses 1` / `gains 1`; `cards.js` `1 protons` |

## 4. Progress Checklist

- [x] Read docs, unit01 extract, layout text, glossary, bank, story, verify scripts, owner screenshots
- [x] Create `docs/plans/teach-unit01.md`
- [x] Step 2: Shared fixes (`model-viewer.js`, `shape-explainer.js`, `scope.js`, `cards.js`, `tour.js`)
- [x] Step 3: Rewrite `q1-grain`, `q2-core`, `q3-catalogue`, `q4-ledger`, `q5-assay`, `q6-weigh`, `boss-hopper` (48 → 51 stages)
- [x] Step 4: Update `unit01-atoms.js`, `glossary/tallow.js`, `quest-story.js`, `bank/unit01.json`, `PRODUCT.md`, `verify-learn.mjs`, `verify-visuals.mjs`
- [x] Step 5: Beginner verification pass with fresh subagents (`q1-q2`, `q3-q4`, `q5-q6-boss`) and fixes applied
- [x] Step 6: Visual polish (`q2-core:3`, `q1-grain:4,6`, `boss-hopper:1`, `q6-weigh:1,5`), layout report (`51 stages`), zoomed microscope & reward caption checks, `npm run verify`, and `npm run build`

## 5. Verification Notes

- `node tools/bench-layout-report.mjs --write --lower unit01`: passed (`layout floors written for 51 stages`).
- Visual screenshots (2D Off via `tools/bench-shots.mjs` + zoomed microscope & reward script): verified `q1-grain:4,5,6,8`, `q1-grain:6` zoomed Sample A ($\ce{H2O}$) & Sample B ($\ce{H2O2}$) at Power 4, `q1-grain:6` reward caption (KaTeX rendered), `q2-core:3,6`, `q3-catalogue:5`, `q4-ledger:8`, `q5-assay:6`, `q6-weigh:1,5`, `boss-hopper:1`.
- `npm run verify`: 77/79 passed. Every `unit01`/Tallow and shared-kit check passed (`verify:learn`, `verify:table`, `verify:tallow`, `verify:choice`, `verify:words`, `verify:layout`, `verify:concepts`, `verify:mathx`, `verify:story`, `verify:docs`, `verify:visuals`, `verify:teaching#1–#5`). The 2 failures are unrelated to `unit01`: `verify:thornmere#5` (step timing 8.1 ms / 9.6 ms vs 8 ms under 4-worker load) and `verify:design` (31 pre-existing undocumented colors outside `DESIGN.md`, including untouched constants in `scope.js` lines 21–24).

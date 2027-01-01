# AP and USNCO coverage: what is missing, and the quests to add

Written 2026-12-23, reworked 2026-12-30. Phases 1 to 6 and Thornmere's new sections are built, and so is phase 7.

**Phase 7 is built (2027-01-01):** the laboratory world is Touchstone (`unit15`, `docs/plans/touchstone-photoreal.md`): sixteen labs, 75 stages, each with a worked problem and 8 practice questions, in a photographed assay house with two benches to a room. It has no boss, by the owner's choice. The labs are worked with the hands (drag to carry, pour, turn and press, and the same by taps), taught at a practice bench first; each instrument is shown once, in use. The game has 151 benches and 1,631 stages. Left: its briefing film, which the owner put off, and the owner's own look and play; nothing was played through by a person.

**Phase 3 is built (2027-01-01):** the other nine of the first fifteen benches, nine stages each (QUI-2 `q8-steady`, MIR-1 `q8-fraction`, MIR-2 `q9-particles`, EMB-1 `q8-work`, EMB-2 `q9-lattice`, BRI-1 `q7-agents`, BRI-2 `q8-compete`, LOD-1 `q7-isomers`, LOD-2 `q8-field`), each with a room of its own, and the seven single stages for Bellows and Cinder Halo. Mirrowen `q7-separate`'s account of boiling-point elevation is corrected. With phases 4 and 6 and Thornmere's new sections the game has 127 benches and 1,491 stages. Brinewire's `q9-ladder` moved to a house by the pier, because `q7-agents` stands where it was. The briefing films were not made again.

**Phase 2 is built (2026-12-31):** MIR-3 is Mirrowen's `q10-closed` (9 stages), QUI-1 and QUI-3 are Quicklight's `q7-orders` (8) and `q9-paths` (9), and TEE-1 is Teeter's `q9-slope` (8). With phase 1 the game had 108 benches and 1,264 stages.

**Phase 4 is built (2026-12-31), before phase 3:** TEE-2 and TEE-3 are Teeter's `q10-pressure` and `q11-select`, VER-1 and VER-2 are Verdigris's `q10-polyprotic` and `q11-solids`, and BRI-3 and BRI-4 are Brinewire's `q9-ladder` and `q10-meter`, 8 stages each. `q7` and `q8` in Brinewire are phase 3's. The game then had 114 benches and 1,312 stages. Each bench has a photographed room of its own. The three worlds' briefing films were not refilmed, by the owner's choice, so they do not show the new rooms.

**Phase 6 is built (2027-01-01), before phases 3 and 5:** KET-4 to KET-7 are Kettle's `q13-colors`, `q14-tests`, `q15-metals` and `q16-nonmetals`, 8 stages each, with 40 olympiad practice questions. The game has 118 benches and 1,344 stages. Each bench has a photographed room of its own. Kettle's briefing film was not refilmed, by the owner's choice, so it does not show the new rooms, and it shows the lime kilns where they used to stand.

**Thornmere's new sections are built (2027-01-01):** all of section 4.7, 59 stages. S3 has 78 stages, S4 76, S5 64, S6 61 and S7 68. Open questions 1 and 2 were answered as recommended: one section turns a given name into a structure, and one section moves single electrons. Each new section has its own station, a new room in its part of the swamp (`docs/plans/thornmere-map.md`), and two practice problems. The owner chose not to refilm Thornmere's briefing, so `verify:films` warns that the world has changed since it was filmed. No person has played the new stages yet.

**Phase 5 is built (2027-01-01):** LAN-1 and LAN-2 are Lanternfall's `q11-hydrogen` and `q12-exceptions`, LIG-1 to LIG-5 are Ligar's `q10-angles`, `q11-deficient`, `q12-unlike`, `q13-cells` and `q14-ionic`, and LOD-3 is Lodestone's `q9-bands`: 65 stages. With every other phase built so far the game has 135 benches and 1,556 stages. The eight benches share one kit, `form`. Each has a photographed room of its own. The three worlds' briefing films were not refilmed, by the owner's choice, so they do not show the new rooms.


**Phase 1 progress, 2026-12-31.**
- Built: `q12-predict`, `q11-leftover`, `q10-formula` (Kettle) and `q11-measure` (Mirrowen), the two `q8-kinds` stages, the 29 single stages, and 86 AP practice questions.
- Built: a site for each new bench. Kettle has a filter house and a laboratory, and reuses its pickling room; Mirrowen has a water laboratory on the main quay. Opening scenes are placed and the pixel maps of both worlds are re-baked.
- Changed in `PRODUCT.md`: the benches-per-world rule and the stages-over-benches rule. The two lab rules came with phase 7, and the Thornmere site sizes for its new sections.
- Checked: every AP question that section 4.1 names can now be answered from a stage.
- Rebuilt on 2026-12-31, because the first versions looked like toys: Kettle's pickling bench, filter house and laboratory, Mirrowen's water laboratory, the cased instrument on every bench of those two worlds, and the 3D On instruments of the new benches. They are made from a shared library of laboratory things (`src/three/labware.js`, held by `verify:labware`).
- Films: `unit06` and `unit07` are remade. The campaign's `intro` still shows Kettle, Tallow and Bellows as they were; the owner chose not to refilm it, so `verify:films` warns about it. The phase 2 rooms came after the films, so `unit06`, `unit08` and `unit11` are also marked as out of date.
- Fixed on the way: opening scenes in Bellows asked for a surface it does not have, so their props were drawn with a broken picture. A surface with no listed size is now an error, and `verify:intros` catches it.
- Left: the owner's look at the rooms and instruments in the game's own light. Nothing here was seen in a browser.

**What the rework changed.** Two of the three new worlds are gone: the equilibria benches go into Teeter, Verdigris and Brinewire, and the structure benches into Lanternfall, Ligar and Lodestone. Descriptive chemistry moves to Kettle, which also gets the reaction prediction it lacks. The one new world is now 16 real labs, guided at first and written by the student at the end. Thornmere is now counted as built: all seven sites and the finale are live. What organic chemistry still lacks goes into those sites as new sections, not into an eighth site.

**AP comes first.** Seven past AP exams were checked on 2026-12-30, and phase 1 now closes every AP gap found before any olympiad work starts.

It compares every live Learn stage with those AP exams, and with the USNCO syllabus in the `chem-oly-generator` skill (`SYLLABUS.md`, codes T1.1 to T10.29) and with that
skill's index of the 2023–2026 National exams (`PAST_SETUPS.md`: 240 Part I questions and 32 Part II problems).

## 1. The short answer

- **The game covers 79% of AP, and phase 1 closes the rest.** Of 378 questions and parts in seven AP exams, 300 are covered, 51 are missing a step and 27 are not taught. Most of the gap is lab work: spotting how a mistake changes a result, making a solution, and reading glassware.
- **The game covers about two fifths of a USNCO National Part I.** Of the 240 questions, 95 (40%) use only ideas the game teaches, 60 (25%)
  use an idea it teaches part of, and 85 (35%) need something it does not teach. Before Thornmere's sites 2 to 7 the first figure was 79.
- **Four topics are strong** (atomic structure, thermodynamics, bonding, and now organic). **Three are weak**: stoichiometry and solutions, laboratory and
  descriptive chemistry, and kinetics.
- **The plan is 35 new benches in ten worlds that exist, 29 single AP stages in benches that exist, one new world of 16 labs, and seven new sections and four single stages (59 stages) in Thornmere's sites.**
- **Kettle has the largest AP gap in content.** It never asks a student to predict what a reaction makes, and it leaves out precipitation when it lists the types of reaction. Precipitation is an AP requirement, and prediction is needed to write AP equations (section 3, "Kettle and the AP").
- **Phase 1 is AP only:** four required benches and 31 single stages, 64 stages in all. Phase 2 is four benches that close 28 of the 240 USNCO questions.
- **Knowledge is not the whole exam.** A student who finishes all of this will have met every syllabus idea. Doing well also takes speed over
  60 questions in 90 minutes, written answers, and real lab work. Section 5 adds what a game can add; past papers have to do the rest.

### How the count was made

I read the prompt, briefing and reward card of every live stage and gave each past question one verdict. *Covered*: every idea and the method are
taught in a stage. *Partial*: some are, and one step is missing. *Not taught*: the main idea is absent. An idea that appears only in a worked
problem counts as partial at best. The verdicts are one reader's judgment, made from a one-line summary of each question and not from a playtest, so treat the totals as approximate. The organic rows were scored again on 2026-12-30 against the stages as built. Every question that is not covered is listed in the appendix with the quest that would close it, so any verdict can be checked.

The Local exam is not in the skill's index, so it was not scored. It covers the same ten topics, and it is the exam a student must pass first.

| Topic (6 of the 60 questions each) | Covered today, of 24 | Partial | Not taught |
| --- | --- | --- | --- |
| T1 Stoichiometry and solutions | 4 | 14 | 6 |
| T2 Descriptive and laboratory | 7 | 3 | 14 |
| T3 States of matter | 9 | 3 | 12 |
| T4 Thermodynamics | 14 | 5 | 5 |
| T5 Kinetics | 4 | 10 | 10 |
| T6 Equilibrium | 7 | 5 | 12 |
| T7 Redox and electrochemistry | 8 | 5 | 11 |
| T8 Atoms, periodicity, nuclear | 15 | 3 | 6 |
| T9 Bonding and structure | 11 | 6 | 7 |
| T10 Organic and biochemistry | 16 | 6 | 2 |
| **All** | **95** | **60** | **85** |

**A caution on the 16 organic questions.** They are covered by their chemistry. In seven of them (23-56, 24-56, 24-58, 25-57, 26-55, 26-57, 26-59) the index gives the molecule as a name, such as 4-nitrotoluene. Where the paper prints no drawing, a student also has to read the name, which Thornmere does not teach. The naming section in 4.7 comes first for this reason.

Part II shows the same picture. Problem 5 always asks for six net equations. Of the 24 set in these four years, the game teaches the chemistry of
about 9: two electron captures, one positron emission, one weak acid with a weak base, and five organic reactions (an elimination, an ester with hydroxide, two substitutions on benzene, and a ketone with hydroxylamine). The organic ones are given by name, so they too need the naming section.

## 2. Decisions

### Made by the owner, 2026-12-30

| Subject | Decision |
| --- | --- |
| Equilibria | No separate world. A world is never "full": add benches and update the checks |
| Latimer, Frost and Pourbaix diagrams; constants from cell voltages | Brinewire, because they need the Nernst equation, which Teeter and Verdigris come before |
| Structure and solids | Split among existing worlds. Crystal structure goes to Ligar, which grows to 14 benches |
| Bands and semiconductors | Ligar if AP tests them, otherwise Lodestone. **Checked: Lodestone.** The AP course description (2024) never mentions bands, semiconductors or doping. Metallic bonding (topic 2.4) stops at a "sea of electrons" and two kinds of alloy, which Ligar already teaches |
| Descriptive chemistry | Kettle. Tests for ions are taught in Kettle and used on real unknowns in a lab |
| Lab world | 16 labs, both AP and olympiad style. Guidance fades: step by step, then less, then only a printed procedure, then the student writes the procedure |
| How a student writes a procedure | Typed in their own words, whatever they like. The procedure is never graded or checked |
| How a student-written lab is graded | On the final answer only. Then the model procedure is shown, and a student whose answer was wrong can redo the lab |
| How labs are handled | By hand where the skill matters (buret, filling to the mark, reading a scale). Routine steps are one action |
| Order of work | AP gaps first. Phase 1 closes all of them |
| Remaining organic topics | New sections and stages in the seven existing Thornmere sites. Their planned stage counts may grow |
| Code from the owner's `reaction-chamber` repo | The chemistry engine, glassware shapes and handling maths, loaded only in the lab world. Liquid and glass visuals are redone for Avalon's renderer |

### Still open; the plan assumes the recommendation

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| 1 | Names in organic chemistry | Keep Thornmere's rule that no stage asks the student to name a molecule, and add one section where a given name is turned into a structure | USNCO stems say "4-nitrotoluene" or "trans-1,2-dimethylcyclohexane" with no drawing. A student who cannot read a name cannot start the question |
| 2 | One-electron arrows in the chamber | Add them, for one section only | Radical halogenation and peroxide HBr addition are on the syllabus (T10.16), and the chamber moves only pairs. Without this, that section can only be picks and rankings |
| 3 | Crystal field theory | Keep teaching it | `EXCLUDED_TOPICS.md` bans it, but `SYLLABUS.md` lists it (T2.13, T2.14) and 2026 Part II Problem 2 asked for the color trend and unpaired electrons of three nickel complexes. The exclusion file looks out of date; it would also make generated mocks too narrow |
| 4 | Slater's rules (T8.13) | Leave out | Excluded in the skill, never asked in the four years indexed, and the qualitative idea of shielding is enough |
| 5 | A timed mock exam | Yes, in the Drill Deck, with original questions | See section 5. The interface must still not claim to prepare anyone for the exam (`PRODUCT.md`), so it is labeled as a timed round and nothing more |

### Rules in `PRODUCT.md` that must change first

- **"A world is six to nine benches."** Ligar and Kettle go to 14, Lanternfall to 12, Mirrowen, Teeter and Verdigris to 11. Replace the limit with: an AP student's required path stays about nine benches, and the rest are optional.
- **"54 to 60 stages a site"** (`docs/plans/thornmere-mega-world.md`, and "50 to 62" in `PRODUCT.md`). Sites 3 to 7 grow to between 61 and 78.
- **"Prefer stages over benches once a world exists."** Record this plan as the exception: these are whole ideas needing seven to ten stages.
- **"A prompt never gives the route."** A lab's procedure is a route on purpose. Allow it in labs only; the question still comes first.
- **"Never give away answers."** Showing the model procedure after an answer is submitted is allowed in labs. It gives the method, not the result, and a redo uses a new sample.

## 3. What is missing, by topic

*Partial* means a stage teaches some of it. *Worked* means it appears only in a worked problem. Quest codes are explained in section 4.
Codes such as `23-15` are year and question number in Part I; `II-3` is a Part II problem.

### Kettle and the AP

Checked on 2026-12-30 by reading every Kettle stage's prompt, briefing and reward card against AP topics 4.2 and 4.7.

| What AP expects | In Kettle today | Fix |
| --- | --- | --- |
| Tell acid–base, redox and **precipitation** reactions apart (4.7) | `q8-kinds` teaches synthesis, decomposition, combustion, acid–base and redox. **Precipitation is not one of its types**, and none of its reactions forms a precipitate, although `q5-ionic` teaches what a precipitate is | Two new stages in `q8-kinds` |
| Oxidation numbers, and what is oxidized and reduced (4.7) | Taught, `q8-kinds` stages 4 to 6 | None |
| Sodium, potassium, ammonium and nitrate salts always dissolve (4.7.A.5) | Found by experiment in `q5-ionic` stage 4 | Used on new salts in KET-3 |
| Write a net ionic equation (4.2) | Taught, `q5-ionic`, but always for a mixture whose outcome is shown or known | From names alone in KET-3 |
| Say what two reactants will make. AP has no objective in these words, but a student needs it to write an equation from a description | **Not taught.** `q8-kinds` sorts finished equations, and `q5-ionic` mixes first and reads the result. The nearest stages are in other worlds: which metal coats which (`unit10/q3-galvanic`) and acid with base (`unit09/q5-salts`) | KET-3 |
| Single and double replacement | Not named. AP does not require the words, but many school courses use them | Named in the second new `q8-kinds` stage |

Kettle's end-of-world bank also has only 4 questions, none on predicting a product.

### What the AP exams show

Checked on 2026-12-30 against the seven exams in `docs/ap-chem-exams/`: the full 2016 and 2018 practice exams, and the free-response sections of 2022 to 2026. That is 100 multiple-choice questions and 278 lettered parts, 378 in all. Each was compared with the required stages of the eleven AP worlds, with the same three verdicts as above.

| Exam | What it is | Parts | Covered | Partial | Not taught |
| --- | --- | --- | --- | --- | --- |
| 2016 | Practice exam | 83 | 65 (78%) | 14 | 4 |
| 2018 | Practice exam | 89 | 74 (83%) | 9 | 6 |
| 2022 | Free response only | 37 | 28 (76%) | 4 | 5 |
| 2023 | Free response only | 41 | 32 (78%) | 7 | 2 |
| 2024 | Free response only | 42 | 32 (76%) | 6 | 4 |
| 2025 | Free response only | 43 | 37 (86%) | 3 | 3 |
| 2026 | Free response only | 43 | 32 (74%) | 8 | 3 |
| **All** | | **378** | **300 (79%)** | **51** | **27** |

**The ideas are nearly all there. What is missing is mostly the lab.** The gaps, largest first:

| What AP asks | Today | How often | Fixed by |
| --- | --- | --- | --- |
| **Which way does a mistake push the result?** Spilled solid, an unrinsed or wet precipitate, heat lost, a cuvette left wet, a flask filled past the mark | Not taught. One worked problem has one case (`unit07/q5-ionic#w`) | **11 parts, and at least one in all seven exams** | KET-2, MIR-4, and stages in `q2-calorimetry` and `q9-absorb` |
| **Make a solution, choose the glassware, read the scale, report the right digits.** The usual question gives an equipment list and asks for the missing steps | Not taught. `unit06/q6-solution` draws a volumetric flask, but no stage or practice question names it or asks why it is used | 8 parts in six exams | MIR-4 |
| Concentrations after two solutions mix, what is left over, and mass of precipitate back to the unknown | Partial. Taught only for acid with base | 5 parts in four exams | KET-2 |
| $K_p$, $Q$ or the missing particles from a particle picture | Partial. $K$ is always worked from numbers | 3 parts in three exams | Teeter `q2-k` |
| Redraw a titration curve, or place a particle picture on one | Partial. Curves are read, never redrawn | 6 parts in four exams | Verdigris `q6-titrate` |
| Net ionic equations where a weak acid or a solid stays whole | Partial | 4 parts in four exams | KET-3 |
| Formula from combustion products; a mixture from the mass it loses | Partial. Combustion analysis is not taught at all | 4 parts in three exams | KET-1 |
| Limiting reactant and heat in one problem | Partial. Each is taught alone | 3 parts in two exams | Ember Reach `q3-enthalpy` |
| Dispersion stronger than a dipole; angles that differ inside one molecule | Partial | 5 parts in four exams | Mirrowen `q2-grip`, Ligar `q6-shape` |
| Electrodes: the inert one, the masses, and a precipitate in one half-cell | Partial | 4 parts in three exams | Brinewire `q3-galvanic`, `q5-load` |
| The rest: one or two parts each | Partial | See 4.1 | Single stages in 4.1 |

**One more gap comes from the course description, not from these exams:** precipitation as a named type of reaction (AP topic 4.7). The two new `q8-kinds` stages close it.

**The older audit is too generous.** `docs/archive/2026-12-13/AP-coverage-audit.md` reports 91 of 91 topics covered. It counts a topic as covered when only a worked problem shows it, and it does not check lab skills.

### T1 Stoichiometry and solutions

Already taught: T1.1, T1.2, T1.3, T1.5, T1.7, T1.10 (moles, composition, formulas, solution stoichiometry, dilution, limiting reactant, yield).

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Ion concentrations after two solutions mix, including the volume change, ions from several salts, and what is left after a precipitate forms. Asked in each of the last three years | T1.6 | Not taught | KET-2 |
| Gravimetric analysis: from mass of precipitate back to the unknown | T1.8 | Worked | KET-2 |
| Gas stoichiometry: volume before and after burning, gas collected or absorbed in solution | T1.9 | Partial | KET-2 |
| Combustion analysis from masses of $\mathrm{CO_2}$ and $\mathrm{H_2O}$, with oxygen or nitrogen found by difference | T1.11 | Not taught | KET-1 |
| Mixtures of two solids or an alloy: two unknowns, two equations | T1.11, T1.17 | Worked | KET-1 |
| Hydrates, unknown metals found from molar mass, and pairs of oxides of one metal | T1.17 | Worked | KET-1 |
| Molar mass by titration, vapor density or freezing point, joined to an empirical formula | T1.17 | Partial | KET-1, MIR-2 |
| Reading a stoichiometry graph: where the line bends and what the slope means | T1.18 | Partial | KET-2 |
| Mass percent, volume percent, mole fraction, molarity and molality, and converting between them with density | T1.12 | Partial | MIR-1 |
| Raoult's law for a solute that does not evaporate; mixtures of two volatile liquids; vapor richer in the more volatile one | T1.14 | Not taught | MIR-1 |
| Freezing-point depression and osmotic pressure, including the supercooling dip in a cooling curve | T1.15 | Not taught | MIR-2 |
| Molality and why colligative effects count particles, explained by vapor pressure and entropy; the current stage says particles crowd the surface, which needs correcting | T1.13 | Partial | MIR-2 |
| The van 't Hoff factor $i$, and $i$ between 1 and 2 for a weak electrolyte | T1.16 | Partial | MIR-2 |
| Significant figures and uncertainty carried through a calculation | T1.4 | Not taught | MIR-4, then every lab |

### T2 Descriptive and laboratory chemistry

Kettle takes the descriptive half and the new lab world the practical half. Already taught: T2.3, T2.5 (heats of reaction and solution, salts), four gas tests, Beer's law with a calibration line, filtration, distillation, paper chromatography.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Flame colors (Li, Na, K, Ca, Sr, Ba, Cu) and the colors of common ions in water; common elements by abundance | T2.1 | Partial (some d-block colors) | KET-4 |
| The full solubility rules and their exceptions, with trends (group 2 sulfates against hydroxides, large ions with large ions) | T2.2 | Partial | KET-4 |
| Groups 1, 2 and 13: reactions with water, oxygen and nitrogen; peroxides and superoxides; amphoteric Al, Zn and Be; metals in liquid ammonia; carbides; thermal stability of carbonates and nitrates | T2.4 | Not taught | KET-6 |
| Groups 14 to 18: acidic and basic oxides, halogens and their oxoanions, hydrolysis of nonmetal halides, oxidizing acids on metals, mixing bleach with acid or ammonia, colors and states of the elements | T2.4, T2.6 | Not taught | KET-7 |
| Diagonal relationships, the inert-pair effect, and why the first row is unlike the rest | T2.4 | Not taught | LAN-2, KET-6 |
| Glassware by precision: volumetric flask, pipet and buret against cylinder and beaker; reading, rinsing, conditioning | T2.7 | Not taught | MIR-4, then L1 and L3 |
| Making a standard solution by molarity and by molality; diluting concentrated acid safely; primary standards | T2.8 | Partial | MIR-4, then L1 and L3 |
| Gravity and vacuum filtration, recrystallization, simple and fractional distillation, thin-layer chromatography and $R_f$ | T2.9 | Partial | L5, L7, L8; fractional distillation in MIR-1 |
| Melting point as a purity test, reflux, separatory funnel | T2.17 | Not taught | L8, L15 |
| Beer's law in use: the blank, choosing the wavelength, dirty cuvettes, absorbances too high to trust | T2.10 | Partial | Stages in `unit02/q9-absorb`, MIR-4, then L2 and L6 |
| Error direction: for a given mistake, is the result too high, too low or unchanged? Asked every year, by AP too | T2.11 | Not taught | KET-2, MIR-4 and single stages (4.1), then L1 to L11 |
| Which instrument answers which question | T2.12 | Partial (the spectra are taught in Thornmere S6; choosing between methods in the lab is not) | L2, L16 |
| Tetrahedral and square planar splitting beside octahedral; choosing the shape for $d^8$ | T2.13, T2.14 | Partial (octahedral only) | LOD-2 |
| The 18-electron rule; lanthanide and 3d contraction; common states of lanthanides | T2.15 | Not taught | LOD-2 |
| Hard and soft acids and bases used to explain sulfide precipitates and a separation scheme | T2.16 | Partial | KET-5 |
| Qualitative analysis: a chain of tests that rules ions in and out, with "may be present" as an answer | T2.16 | Not taught | KET-5, then L13 |
| Iodometry, direct and back; making and standardizing thiosulfate; starch added late; copper by iodide | T2.18 | Not taught | L11 |

### T3 States of matter

Already taught: T3.1 to T3.6, T3.8, T3.11, T3.12, T3.15.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| A liquid in a closed container: how much evaporates, when it runs out, and pressure against temperature or volume with its bend. Five questions in four years | T3.10 | Not taught | MIR-3 |
| Clausius–Clapeyron, by numbers and from the slope of $\ln P$ against $1/T$ | T3.9 | Worked | MIR-3 |
| Reading a phase diagram: solid–liquid slope and density, two solid forms, points below the triple point | T3.7 | Partial (one stage) | MIR-3 |
| Gas density and molar mass, $M = dRT/P$; gases in the atmosphere | T3.13 | Partial | Stages in `q3-ideal` |
| Real gases by number: van der Waals $a$ and $b$, compression factor $Z$ above and below 1, liquefaction | T3.14 | Partial | Stages in `q6-real` |
| The Born–Haber cycle | T3.16, T9.4 | Not taught | EMB-2 |
| Unit cells: simple, body-centered and face-centered cubic; atoms per cell; radius against edge; packing efficiency; density. Asked every year | T3.17 | Not taught | LIG-4 |
| Hexagonal and cubic close packing, and the holes between spheres | T3.18 | Not taught | LIG-4, LIG-5 |
| Ionic cells: CsCl, NaCl, ZnS, fluorite, perovskite; coordination numbers and formula from the cell | T3.17 | Not taught | LIG-5 |
| X-ray diffraction and Bragg's law | T3.19, T2.12 | Not taught | LIG-5 |
| Bands: conductors, semiconductors, insulators, doping, solar cells; ionic liquids; metallic bonding and the melting points of metals | T3.20, T9.1 | Not taught | LOD-3 |

### T4 Thermodynamics

Already taught: T4.2, T4.5 to T4.8, T4.10, T4.13, T4.16.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Internal energy, $\Delta U = q + w$, and signs of heat and work; which quantities depend on the path | T4.1 | Not taught | EMB-1 |
| Bomb and coffee-cup calorimeters, $q_V$ and $q_P$, $\Delta H = \Delta U + \Delta n_\text{gas}RT$ | T4.3, T4.4 | Partial (bomb is named) | EMB-1 |
| Reversible and adiabatic changes; why no engine turns all heat into work | T4.4, T4.11 | Not taught | EMB-1 |
| $\Delta H$ at another temperature from heat capacities | T4.9 | Not taught | EMB-1 |
| $\Delta S_\text{univ}$ worked from system and surroundings; $\Delta S = \Delta H / T$ at any phase change | T4.11 | Partial | EMB-1, MIR-3 |
| Entropy of ions in water, and why oily molecules gather in water | T4.12 | Not taught | EMB-2 |
| $\Delta G = \Delta G^\circ + RT\ln Q$, by numbers | T4.15 | Worked | TEE-1 |
| $\Delta H^\circ$ and $\Delta S^\circ$ from the slope and intercept of $\ln K$ against $1/T$ | T4.17 | Not taught | TEE-1 |
| Kinetic against thermodynamic control, for reactions outside organic chemistry | T4.14 | Taught in Thornmere S4 for organic reactions | QUI-3 |

### T5 Kinetics

Already taught: T5.1, T5.2, T5.4 to T5.6, T5.8, T5.9.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Zero- and second-order laws used by number (today only the plots and half-lives); two reactants at equal concentration | T5.3 | Partial | QUI-1 |
| Pseudo-order: swamp one reactant and read an apparent $k$ | T5.10 | Not taught | QUI-1 |
| Clock reactions: turning a time into a rate, and what sets the time | T5.1, T5.10 | Not taught | QUI-1 |
| Rate against pH, and reading $\log k_\text{obs}$ against pH | T5.10 | Not taught | QUI-1 |
| The steady-state approximation, and when it turns into a pre-equilibrium | T5.11 | Partial (pre-equilibrium only) | QUI-2 |
| The reverse rate law from the forward one and $K = k_f/k_r$ | T5.11 | Not taught | QUI-2 |
| Enzymes: saturation, $V_\text{max}$, $K_M$, and competitive inhibition | T5.12, T5.9 | Not taught | QUI-2 |
| Parallel reactions: product ratio and how it moves with temperature | T5.12 | Worked | QUI-3 |
| Consecutive and reversible reactions; decay chains | T5.12 | Not taught | QUI-3 |
| Arrhenius between two temperatures; which reactions have a large $A$; how $E_a$ sets sensitivity to temperature | T5.7 | Partial | QUI-3 |
| Kinetic isotope effect; how a solvent moves the energy profile | T5.7, T5.4 | Not taught | QUI-3 |

### T6 Equilibrium

Already taught: T6.2, T6.3, T6.5 to T6.8, T6.12, T6.14, T6.15, T6.18.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| $K_p$ and $K_c$; degree of dissociation from total pressure | T6.1 | Worked | TEE-2 |
| Constant pressure instead of constant volume; adding an inert gas at constant pressure; a solid that runs out, as in $\mathrm{CaCO_3}$ in a piston | T6.4 | Partial | TEE-2 |
| Oxyacid and binary acid strength in series; the leveling effect of a solvent | T6.9 | Partial | VER-1 |
| Polyprotic acids, amphiprotic salts, mixtures of acids, a weak acid with a weak base | T6.10 | Not taught | VER-1 |
| Mass balance and charge balance; very dilute acids | T6.11 | Worked | VER-1 |
| Titration curves of polyprotic acids and of mixtures | T6.13 | Partial | VER-1 |
| $K_{sp}$ for salts other than 1:1 | T6.16 | Partial | Stage in `unit08/q7-dissolve`, then TEE-3 |
| Solubility against pH by number, and as a curve | T6.17, T6.21 | Partial | VER-2 |
| Selective precipitation, including sulfides controlled by pH; one precipitate turning into another | T6.19 | Not taught | TEE-3; by pH in VER-2 |
| Complex-ion equilibria $K_f$; dissolving a precipitate with a ligand; the minimum in a log-solubility graph | T6.20 | Worked | TEE-3; with pH in VER-2 |

### T7 Redox and electrochemistry

Already taught: T7.5, T7.6, T7.7, T7.10.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Disproportionation and its reverse; full equations in base (the half-reactions are taught) | T7.1 | Partial | BRI-1 |
| Redox titrations with permanganate and dichromate; indicators; back titration | T7.2 | Worked | BRI-1, L9, L11 |
| Oxidation numbers from a Lewis structure: peroxides (first in `unit10/q1-halves`), $\mathrm{OF_2}$, average values in clusters | T7.3 | Not taught | BRI-1 |
| Common oxidizing and reducing agents ranked, with their products in acid and base | T7.4 | Partial | BRI-1 |
| $K_{sp}$ and $K_f$ from cell voltages; why a ligand makes gold easier to oxidize | T7.8 | Worked | BRI-4 |
| $E^\circ$ against temperature gives $\Delta S^\circ$ and $\Delta H^\circ$ | T7.9 | Partial | BRI-4 |
| Which ion is discharged first, when the next starts, and faradaic yield | T7.11 | Partial | BRI-2 |
| Latimer and Frost diagrams; adding half-reactions through $nE^\circ$ | T7.12 | Worked | BRI-3 |
| Pourbaix diagrams; corrosion and how it is stopped | T7.13 | Partial (sacrificial anode) | BRI-3 |
| Lead–acid, dry, alkaline, lithium-ion and fuel cells; light-driven redox | T7.14 | Not taught | BRI-2 |

### T8 Atoms, periodicity and nuclear chemistry

Already taught: T8.1, T8.3, T8.6 to T8.10, T8.14, T8.16.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Hydrogen's levels by number, $E_n = -2.18\times10^{-18}\,Z^2/n^2$ J; the Lyman, Balmer and Paschen series; one-electron ions | T8.2 | Partial | LAN-1 |
| De Broglie wavelength and the uncertainty principle | T8.4 | Not taught | LAN-1 |
| Radial distribution curves, penetration and shielding | T8.5 | Partial (nodes only) | LAN-2 |
| Ion series with equal electrons; polarizability; acid–base behavior of oxides across a period | T8.11 | Partial | LAN-2 |
| Exceptions: ionization energy at oxygen and gallium, electron affinities of N, group 2 and F against Cl, the inert pair, contractions | T8.12 | Partial (boron dip) | LAN-2 |
| Excited-state configurations | T8.7 | Not taught | LAN-2 |
| Shielding by Slater's rules | T8.13 | Not taught | Left out (open question 4) |
| Activity in decays per second, and decay over times that are not whole half-lives | T8.15 | Partial | Stages in Cinder Halo `q5-half-gone` |
| Predicting the decay of a nuclide not on the bench's chart | T8.14 | Partial | Stage in Cinder Halo `q4-stability` |

### T9 Bonding and structure

Already taught: T9.2, T9.3, T9.5, T9.6, T9.9, T9.10 (allene is in Thornmere S1), T9.11.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Comparing angles ($\mathrm{NH_3}$, $\mathrm{NF_3}$, $\mathrm{PH_3}$); seesaw, T-shaped and square pyramidal by name; which atom is in the middle | T9.7 | Partial | LIG-1 |
| Shapes that break VSEPR; solids that split into ions, such as $\mathrm{PCl_5}$; a formula that hides two ions | T9.8 | Not taught | LIG-1 |
| Lewis acidity of $\mathrm{BF_3}$ against $\mathrm{BCl_3}$; three-center bonds in diborane; simple boranes | T9.5, T9.8 | Not taught | LIG-2 |
| s–p mixing ($\mathrm{N_2}$ against $\mathrm{O_2}$); CO, NO, $\mathrm{CN^-}$ and NF; highest filled and lowest empty orbitals | T9.12 | Not taught | LIG-3 |
| Naming a complex, and reading a name | T9.13 | Not taught | LOD-1 |
| Facial and meridional, optical, linkage and ionization isomers; counting them without missing or repeating one | T9.15 | Partial (cis and trans) | LOD-1 |
| The spectrochemical series in order, and using it to predict | T9.14 | Partial | LOD-2 |
| Square planar against tetrahedral; why 4d and 5d metals are almost always low spin | T9.16 | Partial | LOD-2 |

### T10 Organic chemistry, biochemistry and polymers

Thornmere is live: seven sites and the Carapace, 410 stages. Already taught: T10.3, T10.5 to T10.8, T10.11, T10.14, T10.18, T10.19, T10.24 to T10.27, and most of T10.1, T10.4, T10.9, T10.12, T10.13, T10.17, T10.20, T10.21 and T10.23.

I searched every built site for each topic the first version called missing. Some had been built after all: opening an epoxide, hydrogen on a metal surface, two $\mathrm{OH}$ groups from permanganate, comparing alkenes by their heat of hydrogenation, and an ester closing into a ring by its own enolate. These are left out of the table.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| From an IUPAC name to a structure; the groups not met elsewhere (nitrile, anhydride, thiol, sulfide) | T10.1, T10.2 | Not taught | S3; ring names in S4 |
| Enol and keto forms, halogenation beside a carbonyl, the iodoform and Hell–Volhard–Zelinsky reactions, enolate alkylation | T10.21 | Partial (enolates) | S3 |
| Michael, Stork enamine and Robinson reactions | T10.22 | Not taught (aldol and Claisen are) | S3 |
| The Wittig reaction | T10.20 | Not taught | S3 |
| How an ester's hydrolysis in acid differs from that in base | T10.13 | Partial (base in full, acid only as the reverse of making an ester) | S3 |
| Alkynes: hydrogenation to the cis or trans alkene, hydration to a ketone, building chains from acetylides | T10.12, T10.15 | Not taught | S4 |
| Making epoxides; ozonolysis with both workups; cutting a diol; working back from fragments | T10.15 | Not taught (opening an epoxide is) | S4 |
| Stability of isomers from heats of combustion, and ranking an alkyne against dienes and strained rings | T10.8, T10.18 | Partial (three alkenes) | S4 |
| Radicals: halogenation of alkanes and its selectivity, HBr with peroxides, radical stability | T10.16, T10.17 | Not taught | S4 |
| Basicity of amines, anilines, amides, pyridine, pyrrole and imidazole, ranked | T10.9 | Partial (resonance and $\mathrm{p}K_a$) | S5 |
| Extraction with acid and base to separate a mixture | T10.10 | Not taught | S5, then L15 |
| Classical tests: bromine, permanganate, Tollens, chromic acid, iodoform | T10.12, T10.13 | Partial (chromic acid; one copper test on sugars) | S6 |
| Fischer projections and D/L | T10.4, T10.23 | Not taught | S7 |
| Polymers: addition and condensation, monomer from polymer, chain length, tacticity, copolymers, cross-links | T10.28, T10.29 | Not taught | S7 |

## 4. The quests

**Reading the tables.** *Past* is the number of 2023–2026 Part I questions that need the quest, then the number of Part II problems (Problem 5 aside) that use it. Unless its row says otherwise, a bench is
eight stages, `beyondAp`, optional, and has at least two stages where the student produces a number. `Builds on` becomes `BUILDS_ON`. Slugs and titles are working names. Kits are the ones in
`src/learn/table/kits/`; **new** marks a part that does not exist yet.

### 4.1 AP first: four required benches and 31 stages

Everything here is on the AP student's required path: not `optional`, not `beyondAp`. Together it closes every question marked *Partial* or *Not taught* in the AP audit. Codes such as `24-1d(iii)` are year and question; `M` marks multiple choice.

| Bench | Stages | What it closes | Past AP questions |
| --- | --- | --- | --- |
| KET-3 `q12-predict`, with the two new `q8-kinds` stages (4.3) | 8 + 2 | Predicting products; precipitation as a type; weak acids and solids kept whole | 18-M7, 22-7b(iii), 23-3a, 26-2B(i) |
| MIR-4 `q11-measure` (below) | 8 | Glassware, solutions, digits and mistakes | 16-7b, 18-4c, 18-6b, 22-3c, 22-6b(i), 23-4b, 24-4a, 24-7b, 26-6C |
| KET-2 `q11-leftover` (4.2) | 9 | Mixing, leftovers, precipitates and their mistakes | 16-M21, 16-M22, 16-M45, 16-2d, 18-M22, 18-M23, 22-1b, 23-1e, 23-3e, 25-1D |
| KET-1 `q10-formula` (4.2) | 8 | Combustion analysis, and mixtures by mass lost | 16-2b, 16-2c, 23-1b, 25-2A(ii) |

**MIR-4, *Measuring and Making*,** goes in Mirrowen straight after `q6-solution`, which it builds on. Kits: `matter-flask` (its balance and flask are already built), `mass`, and **new** glassware with a readable scale. Its eight stages:
1. Read a cylinder, a buret and a thermometer, one digit past the marks.
2. Which piece for which job: volumetric flask, pipet and buret against cylinder and beaker.
3. Make a solution from a solid: weigh, dissolve in part of the water, then fill to the mark.
4. Make a solution by dilution, and why acid goes into water.
5. How many digits the answer keeps.
6. One mistake was made: is the solution too strong, too weak or unchanged?
7. A sample too dark to read: dilute it, then work back to the percent of metal in the ore.
8. Sealed: a procedure with a step missing and a step out of order. Repair it, then make the solution.

L1 later has the student do this by hand on a real sample. MIR-4 cannot wait for it, because the lab world comes last.

**Single stages in benches that exist:**

| Bench | New stages | What they teach | Past AP questions |
| --- | --- | --- | --- |
| Bellows `q1-knocks` | 1 | Same temperature, heavier gas: how the speed curve changes. The stage exists already, in the optional `q5-speed`; use it on the required path | 16-M13, 18-M27 |
| Lanternfall `q2-photon` | 1 | Can one photon ionize one atom? Turn an energy per mole into an energy per atom, then compare | 16-5c(ii) |
| Lanternfall `q9-absorb` | 2 | Pick a wavelength where only the wanted substance absorbs; a standard reads too low, so which step went wrong? | 16-M31, 16-7c, 22-6c |
| Ligar `q3-distance` | 1 | Place the lowest point of a second bond on the energy graph, from its length and its energy | 23-2c(ii) |
| Ligar `q6-shape` | 1 | Why two angles in one molecule differ: larger outer atoms, bonding pairs pulled outward, or one lone electron in place of a pair | 24-6c(ii), 26-5B |
| Ember Reach `q2-calorimetry` | 2 | When is it finished, from the temperature readings; heat leaks out or some solid never goes in, so is $\Delta H$ too large or too small? | 18-6d, 24-1e(iii), 25-3D, 26-1B, 26-1D |
| Ember Reach `q3-enthalpy` | 1 | Two reactants with masses: find which runs out, then the heat | 16-M24, 16-M37, 26-7B |
| Ember Reach `q4-bonds` | 1 | Rank three bonds by strength from the $\Delta H$ of three matching reactions | 18-M41 |
| Ember Reach `q5-hess` | 1 | Work backward: a missing $\Delta H^\circ_f$ from a known $\Delta H^\circ$ | 26-7A |
| Mirrowen `q2-grip` | 2 | When dispersion outweighs a dipole, and when shape decides; a hydrogen bond between two different molecules, where one can only accept | 18-2c(ii), 22-1d, 25-4B, 26-5C(ii) |
| Mirrowen `q7-separate` | 1 | Stop the paper early: what happens to the gap between two spots, and to $R_f$ | 24-7c |
| Teeter `q2-k` | 3 | $K_p$ from a particle picture, and the missing particles from a given $Q$; the vapor pressure of a liquid as a $K_p$; the reverse rate, zero at the start, and its constant from equilibrium, where the two rates are equal | 16-3c, 16-3d, 18-M15, 23-2f, 24-5b(i), 25-3F(i) |
| Teeter `q6-lean` | 1 | Read a graph of amount against time and say what was done to the vessel | 24-5b(ii) |
| Teeter `q7-dissolve` | 1 | Solubility by number for a salt that gives 1 ion and 2 ions | 22-7b(ii) |
| Teeter `q8-free` | 1 | $\Delta G$ falls to zero as the reaction settles, while $\Delta G^\circ$ stays the same | 22-3g |
| Verdigris `q5-salts` | 1 | An acid meets the base of another acid: which side wins, and $K$ from the two $K_a$ values, or from $K_a$ and $K_w$ | 16-M20, 26-3G |
| Verdigris `q6-titrate` | 2 | Redraw the curve for a stronger titrant or a weaker acid; match particle pictures to points on the curve, before, at and after halfway | 16-M23, 22-1h, 24-1d(i), 24-1d(ii), 24-1d(iii), 26-3F |
| Verdigris `q8-capacity` | 1 | An acid with two or three protons: why the second is harder to remove, and which form is present at a given pH | 18-M24, 18-M32 |
| Brinewire `q1-halves` | 1 | Oxygen in peroxides and hydrogen in metal hydrides | 16-M38, 18-M34 |
| Brinewire `q3-galvanic` | 1 | Which electrode gains mass, which loses, by how much; a platinum electrode that does neither; a sealed battery | 18-3b, 23-1f(iv), 25-6C |
| Brinewire `q5-load` | 1 | A solid forms in one beaker of a cell: does the voltage rise or fall? | 18-3g |
| Quicklight `q1-watch` | 1 | One run in a table does not fit the others: find it and say why | 23-3b |
| Quicklight `q3-time` | 1 | Draw the $\ln$ line for a second run that starts at half the concentration | 26-2G |

That is 29 stages. Each goes beside the stage it extends, not at the end of the bench.

**Mistakes are shown, not listed.** In every mistake stage the student predicts the direction, runs the bench again with the fault, and compares the two results.

**Practice.** Add about 80 AP questions: 20 on predicting products, 15 on the direction of an error, 15 on making solutions and reading scales, and one for each new single stage. Teeter's end-of-world bank is empty and Kettle's has four, so start there.

### 4.2 Benches in worlds that exist: the first fifteen

KET-1 and KET-2 are AP material: they are **required** and are built in phase 1. The other thirteen are optional. Each optional bench goes after the world's last bench and before its boss, so an AP student's path does not change: an optional quest never holds the next one or the boss shut.

| Code | World and slug | What the eight stages teach | Kit | Builds on | Past |
| --- | --- | --- | --- | --- | --- |
| KET-1 | Kettle `q10-formula` | Burn a sample and weigh the $\mathrm{CO_2}$ and $\mathrm{H_2O}$; find oxygen by difference; molar mass from a titration or vapor; a hydrate; an unknown metal from its salt; two oxides of one metal; a two-part mixture, from the mass it loses when heated; sealed: an unknown solid | `mass`, `pot`, **new** absorber tubes | `unit07/q6-stoich` | 6 + 3 |
| KET-2 | Kettle `q11-leftover` | (9 stages) Predict, then test, the ions after mixing; one ion from three salts; what is left in solution after a reaction; mass of precipitate back to the unknown; a precipitate spilled, unrinsed or mixed with leftover metal: too high or too low; the graph that bends at the equivalence; gas volume or pressure before and after a reaction; gas taken up by a solution; sealed: name the sulfate | `pot`, `pot-titrate`, `gas` | `unit07/q5-ionic`, `unit07/q6-stoich` | 9 + 2 |
| MIR-1 | Mirrowen `q8-fraction` | Count particles for mole fraction; molality against molarity; convert with density; percent by mass and by volume; vapor pressure falls with mole fraction; two volatile liquids; richer vapor; a pair that does not mix ideally | `matter-vessels`, `matter-vapour` | `unit06/q6-solution`, `unit06/q3-boil` | 3 + 0 |
| MIR-2 | Mirrowen `q9-particles` | Freezing point falls; why, from the vapor pressures of ice and solution; ions count separately; a weak acid counts in between; read a cooling curve with supercooling; osmosis and the height it holds; osmotic pressure to molar mass; sealed: identify a salt $\mathrm{MX_2}$ | `matter-curve`, **new** U-tube with membrane | MIR-1 | 3 + 2 |
| MIR-3 | Mirrowen `q10-closed` | Liquid in a sealed flask, pressure stops rising; enough liquid, or all gone; the $P$–$T$ graph that bends; the same with a piston; $\ln P$ against $1/T$; a new boiling point; the slope of the solid–liquid line and density; sealed: a two-solid phase diagram | `matter-flask`, `matter-vapour`, `gas` | `unit06/q3-boil`, `unit06/q5-crossing`, `unit04/q3-ideal` | 10 + 2 |
| EMB-1 | Ember Reach `q8-work` | A gas pushes a piston and cools; $\Delta U = q + w$ with signs; same ends, different paths; a sealed bomb; $q_V$ to $\Delta H$; an adiabatic push; $\Delta S$ of system and surroundings; $\Delta H$ at a new temperature | `heat`, `gas` | `unit05/q5-hess`, `unit05/q6-entropy` | 4 + 0 |
| EMB-2 | Ember Reach `q9-lattice` | Turn a metal and a gas into ions one step at a time; close the cycle for lattice energy; find a missing electron affinity; why $\mathrm{MgCl}$ is not made; atomization cycles; heat of solution from lattice and hydration; ions that order water; oil in water | `heat-links`, `bonds` | `unit05/q5-hess`, `unit03/q2-lattice`, `unit02/q8-trends` | 2 + 1 |
| TEE-1 | Teeter `q9-slope` | $\Delta G$ away from standard conditions; its sign from $Q$ and $K$; a small positive $\Delta G^\circ$ still makes product; measure $K$ at four temperatures; plot $\ln K$; $\Delta H^\circ$ from the slope; $\Delta S^\circ$ from the intercept; the temperature where $K = 1$ | `pans-free`, `rate-plotter` | `unit08/q8-free`, `unit05/q7-gibbs` | 3 + 2 |
| BRI-1 | Brinewire `q7-agents` | Oxidation numbers from a drawing; averages in clusters; balance in base; one element going both ways; permanganate and dichromate products; standardize permanganate; titrate iron; back-titrate | `cell-redox`, `cell-mno4`, `ph-burette` | `unit10/q1-halves` | 4 + 0 |
| BRI-2 | Brinewire `q8-compete` | Two ions at one cathode; when the second starts; water competes; charge that made no product; what a battery is (lead–acid); a dry and an alkaline cell; a fuel cell; light as the source of voltage | `cell-supply`, `cell-cans` | `unit10/q6-electrolysis`, `unit10/q5-load` | 5 + 1 |
| QUI-1 | Quicklight `q7-orders` | Concentration after a time for zero, first and second order; equal reactants; flood one reactant; find the true $k$; a clock reaction's time as a rate; orders from a clock table; rate against pH; sealed: two pathways in one $\log k$ graph | `rate-plotter`, `rate-log` | `unit11/q3-time` | 7 + 1 |
| QUI-2 | Quicklight `q8-steady` | An intermediate that stays level; set making equal to using; the rate law it gives; its two limits; the reverse rate law; an enzyme fills up; read $V_\text{max}$ and $K_M$; an inhibitor | `rate-steps`, `rate-sim` | `unit11/q5-steps`, `unit11/q6-shortcut` | 4 + 0 |
| QUI-3 | Quicklight `q9-paths` | Two products race; warm it and the ratio moves; compare two barriers; one reaction feeding another; when the middle product peaks; what sets $A$; heavy hydrogen is slower; a solvent that lowers one barrier | `rate-profile`, `rate-mb`, `nuke-decay` | `unit11/q4-collide`, `unit11/q5-steps` | 8 + 2 |
| LOD-1 | Lodestone `q7-isomers` | Name a complex; build one from its name; which ions are inside the bracket; a ligand that can turn round; three alike, on a face or round the middle; mirror images; count every form of $\mathrm{MA_2B_2C_2}$; sealed: two salts, one formula | `lode-cplx` | `unit12/q3-complex`, `unit12/q4-shapes` | 3 + 0 |
| LOD-2 | Lodestone `q8-field` | Rank ligands by the color they give; use the ranking on a new metal; split for four corners; split for a flat square; $d^8$ chooses; heavier metals split more; count to 18; why hafnium is the size of zirconium | `lode-light`, `lode-shell`, `lode-spins` | `unit12/q5-colour`, `unit12/q6-spin` | 1 + 1 |

**Stages, not benches.** Bellows `q3-ideal` gains one (gas density to molar mass) and `q6-real` three ($Z$, what $a$ and $b$ correct, liquefying a gas). Cinder Halo `q5-half-gone` gains two (activity; time that is not a whole
half-life) and `q4-stability` one (an unfamiliar nuclide). Mirrowen `q7-separate` stage 6 needs its explanation of boiling-point elevation corrected whether or not anything else here is built.

In MIR-1, the "richer vapor" stage boils and condenses the vapor again and again, which is fractional distillation.

### 4.3 Kettle: predicting reactions, and descriptive chemistry (5 benches, 2 stages)

KET-3 is AP material: it is **required**, not optional, and comes straight after `q8-kinds`. The other four are optional and follow KET-2. None may lean on Verdigris or Brinewire, which come later on the road: they use only what Kettle has taught about protons, electrons and
oxidation numbers, and introduce anything else on the bench.

**Two stages in `q8-kinds`** (8 become 10), after the acid–base stage. *A Solid Forms*: which mixtures make a precipitate, so that precipitation is named as a type. *Trading Partners*: single and double replacement, and which of these are also redox. The sort in "The Furnace Log" gains a precipitation reaction.

| Code | Slug | What the eight stages teach | Kit | Builds on | Past |
| --- | --- | --- | --- | --- | --- |
| KET-3 | `q12-predict` | Predict: do these two clear solutions react at all? Trade the ions and find the solid; acid with base, a weak acid kept whole, then acid with an ion described only in words; acid with a carbonate, a solid kept whole, and the gas; metal with a dissolved metal ion, from an activity list; burn a fuel that already holds oxygen; heat a carbonate, or join a metal with a nonmetal; sealed: six pairs, one of which does nothing | `pot-ionic`, `pot-reactor` | `q5-ionic`, `q8-kinds`, `q2-names` | AP |
| KET-4 | `q13-colors` | Flames of seven metals; why the color differs; ion colors in water; ions with no color; which salts dissolve; the exceptions; why sulfates and hydroxides of group 2 run opposite ways; sealed: a bottle with no label | `optics`, `lode-light`, `pot-ionic` | `unit02/q3-lines`, KET-3 | 4 + 1 |
| KET-5 | `q14-tests` | Chloride first; ammonia tells silver from lead; sulfide in acid, then in base; hydroxide in excess; hard and soft explain the order; tests for anions; "must", "may" and "cannot" be present; sealed: four ions, one flask | `pot-ionic`, `pot-hsab` | KET-4, `q9-hsab` | 1 + 0 |
| KET-6 | `q15-metals` | Alkali metals with water; with oxygen, three kinds of oxide; magnesium and nitrogen; blue solutions in ammonia; aluminum in acid and in base; beryllium and aluminum alike; which carbonate breaks down first; how each metal is won from its ore | `pot-reactor`, `trends` | KET-3, `unit02/q8-trends` | 0 + 0 |
| KET-7 | `q16-nonmetals` | Oxides, acid to base across a row; halogens displace; chlorine in base; phosphorus and sulfur halides in water; nitric acid on copper; concentrated sulfuric acid; what must never be mixed; the elements by sight | `pot-reactor`, `trends` | KET-6, `q8-kinds` | 2 + 1 |

KET-6 scores nothing on Part I but carries Part II's Problem 5: aluminum in base, sodium in ammonia, and calcium carbide were all set. These four benches show each reaction before asking for a new one of the same kind. A list of facts to memorize would fail the "answer needs the idea" rule,
so every sealed stage must be solvable from a pattern (size, charge, oxidation number, hard or soft).

### 4.4 Equilibria: Teeter, Verdigris and Brinewire (6 benches)

Several equilibria at once in one beaker is the core of Part II: one problem or more every year. Anything that can be done without pH goes to Teeter, which comes first. Anything that needs pH goes to Verdigris.

| Code | World and slug | What the eight stages teach | Kit | Builds on | Past |
| --- | --- | --- | --- | --- | --- |
| TEE-2 | Teeter `q10-pressure` | $K$ in pressures; to and from $K_c$; how much split, from total pressure; a piston in place of a fixed wall; an inert gas in each; a solid with a gas; the volume where the solid runs out; adding and dividing reactions | `pans`, `gas` | `unit08/q5-ice`, `unit08/q6-lean`, `unit04/q4-mixtures` | 7 + 0 |
| TEE-3 | Teeter `q11-select` | Solubility of an $\mathrm{M_2X_3}$ salt; two ions, one precipitant; how pure the first solid is; one solid becomes another; how little free metal a ligand leaves; a ligand dissolves a solid, $K_{sp}$ times $K_f$; how much ligand is needed; sealed: a graph with a minimum, where an ion precipitates and then dissolves | `pans-beaker`, `lode-cplx` | `unit08/q7-dissolve`, `unit08/q4-properties` | 4 + 1 |
| VER-1 | Verdigris `q10-polyprotic` | Two protons, two constants; which form is present at a pH; the salt in the middle; mix two of the forms; two acids, one titration; a weak acid with a weak base; add up mass and charge; the pH of $10^{-8}$ M acid | `ph-curve`, `ph-mix`, `ph-buffer` | `unit09/q7-buffer`, `unit09/q6-titrate` | 4 + 3 |
| VER-2 | Verdigris `q11-solids` | Acid dissolves a salt of a weak acid; solubility against pH by number; sulfide controlled by pH; a pH window that separates two metals; acid takes a ligand away; a hydroxide precipitates, then dissolves as pH rises; read both ends of its solubility graph; sealed: three constants at once | `ph-solid`, `lode-cplx` | VER-1, TEE-3 | 2 + 6 |
| BRI-3 | Brinewire `q9-ladder` | Voltages do not add, energies do; a skipped step on a Latimer line; which state falls apart; draw it as a Frost graph; read slopes; voltage that depends on pH; a Pourbaix map; where iron is safe | `cell-ladder`, **new** plot of $E$ against pH | `unit10/q4-potential`, `unit10/q5-load`, BRI-1 | 4 + 2 |
| BRI-4 | Brinewire `q10-meter` | A cell that measures a tiny concentration; $K_{sp}$ from a voltage; $K_f$ from a voltage; why gold dissolves in aqua regia; titrate a half-cell and watch the voltage; warm a cell; $\Delta S^\circ$ and $\Delta H^\circ$ from the line; change one concentration and redraw it | `cell-load`, `cell-galv`, `rate-plotter` | TEE-3, `unit10/q5-load` | 2 + 4 |

TEE-3 meets complex ions four worlds before Lodestone does, so it introduces *ligand* and $K_f$ itself, on one clear case (silver and ammonia).

### 4.5 Structure: Lanternfall, Ligar and Lodestone (8 benches)

| Code | World and slug | What the stages teach (eight unless noted) | Kit | Builds on | Past |
| --- | --- | --- | --- | --- | --- |
| LAN-1 | Lanternfall `q11-hydrogen` | Level energies by number; energy of a jump; name the series; $\mathrm{He^+}$ and $Z^2$; ionize from any level; an electron's wavelength; what cannot be known together; sealed: find the ion from its lines | `shells`, `optics` | `unit02/q3-lines` | 1 + 1 |
| LAN-2 | Lanternfall `q12-exceptions` | Where an electron is likely to be; which orbital reaches the nucleus; the dip at oxygen; gallium above aluminum; affinities that break the trend; lead(II) and tin(IV); ions with equal electrons; excited atoms | `trends`, `cloud`, `pes` | `unit02/q8-trends`, `unit02/q6-filling` | 6 + 2 |
| LIG-1 | Ligar `q10-angles` | Rank angles by lone pairs; by the outer atoms; five regions and their three odd shapes; which atom is central; isomers and formal charge; flat where VSEPR says bent; solids made of two ions; sealed: $\mathrm{NPF_{10}}$ | `domain`, `atoms` | `unit03/q6-shape`, `unit03/q5-resonance` | 6 + 2 |
| LIG-2 | Ligar `q11-deficient` | Six electrons round boron; fluorine gives some back; so which is the stronger acid; two boranes meet; two electrons over three atoms; count electrons in $\mathrm{B_2H_6}$; aluminum chloride pairs up; isomers of a cage | `atoms`, `mo` | LIG-1 | 2 + 2 |
| LIG-3 | Ligar `q12-unlike` | Orbitals of unequal energy; CO; $\mathrm{CN^-}$ and $\mathrm{N_2}$ alike; NO and its odd electron; s and p mix; why $\mathrm{B_2}$ is magnetic; the highest filled orbital is where it bonds; sealed: NF | `mo`, `mo-3d` | `unit03/q9-orbitals` | 3 + 1 |
| LIG-4 | Ligar `q13-cells` | Share atoms between cells; simple cubic; body-centered; face-centered; edge to radius; density from the edge; radius from the density; two ways to stack closest layers | **new** `crystal` kit | `unit03/q2-lattice`, `unit01/q6-weigh` | 3 + 2 |
| LIG-5 | Ligar `q14-ionic` (10 stages) | The CsCl cell; the NaCl cell; holes and who fills them; ZnS; fluorite; perovskite; density of an ionic solid; X-rays off layers and Bragg's law; tell two cells apart by X-ray; sealed: read a formula off a cell | `crystal`, `optics` | LIG-4, `unit02/q1-wave` | 2 + 2 |
| LOD-3 | Lodestone `q9-bands` (7 stages) | Many orbitals become a band; a gap; warm a metal and a semiconductor; doping both ways; a junction in light; more bonding electrons, higher melting point; sealed: name the solid from its behavior | `lode-light`, `mo` | `unit12/q5-colour`, `unit03/q9-orbitals` | 2 + 0 |

All eight are optional. The AP course description says specific crystal structures are not essential, so nothing in Ligar's required path changes.

**What each world becomes** (benches, without the boss):

| World | Today | After | World | Today | After |
| --- | --- | --- | --- | --- | --- |
| Lanternfall | 10 | 12 | Teeter | 8 | 11 |
| Ligar | 9 | 14 | Verdigris | 9 | 11 |
| Ember Reach | 7 | 9 | Brinewire | 6 | 10 |
| Mirrowen | 7 | 11 | Quicklight | 6 | 9 |
| Kettle | 7 | 14 | Lodestone | 6 | 9 |

**The cost this moves around.** Dropping two worlds saves their terrain, crews and films, but each of the 35 benches needs its own place built into a finished, photographed world: a spot in the layout, a host, a pixel re-bake and about ten wiring files. Checks that count sites (such as "nine sites" in
`tools/verify-verdigris.mjs`) are updated with the bench. Refilm a world's briefing once, after its last new bench.

### 4.6 New world: the laboratory (16 labs, no boss)

*Working id `unit15`, last on the road and open from the start like every world.* Each lab asks one question about a real sample, and the student gets the answer by doing the work. Guidance fades in four steps.

| Step | Labs | What the student has |
| --- | --- | --- |
| Guided | L1 to L4 | One instruction at a time, with the piece of equipment pointed out and the reason for the step |
| Step list | L5 to L8 | The whole list at once, nothing pointed out, and one choice left open for the student to make |
| Procedure only | L9 to L11 | A printed procedure, as in a lab manual. No prompts while working |
| Own procedure | L12 to L16 | A question and a shelf of materials. The student types the procedure, then carries it out |

| Code | Slug | Style | The question, and what it trains | Builds on |
| --- | --- | --- | --- | --- |
| L1 | `l01-standard` | AP | Make 100.0 mL of 0.100 M copper sulfate, then dilute it. Balance, volumetric flask, pipet, reading a meniscus, digits; molarity beside molality; why acid goes into water | `unit06/q6-solution` |
| L2 | `l02-color` | AP | How much copper is in a brass, already dissolved? Blank, choice of wavelength, calibration line, a reading too high to trust | L1, `unit02/q9-absorb` |
| L3 | `l03-titrate` | AP | How strong is this vinegar? Set the $\mathrm{NaOH}$ against a primary standard, rinse with the right liquid, repeat until runs agree | L1, `unit09/q9-titrate` |
| L4 | `l04-heat` | AP | Which salt makes the best hand warmer? Coffee-cup calorimeter, heat lost, cost per kilojoule | `unit05/q2-calorimetry` |
| L5 | `l05-gravimetric` | AP | How much sulfate is in this water? Precipitate, filter, wash, dry to constant mass. *Choice: how much barium chloride* | `unit07/q6-stoich`, L1 |
| L6 | `l06-rate` | AP | What is the order as crystal violet fades in base? Absorbance over time, three plots. *Choice: the base for the second run* | L2, `unit11/q3-time` |
| L7 | `l07-spots` | AP | Which dyes are in this drink? Paper and thin-layer plates, $R_f$, polarity. *Choice: the solvent* | `unit06/q7-separate` |
| L8 | `l08-purify` | Olympiad | How pure can this benzoic acid be made? Recrystallize, cool slowly, vacuum filter, melting range; why a flammable solvent is heated under reflux. *Choice: how much hot water* | L5, `unit06/q6-solution` |
| L9 | `l09-peroxide` | AP | How strong is drugstore peroxide? Permanganate as its own indicator | L3, `unit10/q2-activity` |
| L10 | `l10-clock` | Olympiad | What are the orders and the activation energy of the iodine clock? Mix so that only one concentration changes | L6, QUI-1 |
| L11 | `l11-iodometry` | Olympiad | How much copper is in this salt? Set thiosulfate with iodate, add starch late | L9, BRI-1 |
| L12 | `l12-buffer` | AP | Make a buffer of a given pH and show that it holds | L3, `unit09/q8-capacity` |
| L13 | `l13-bottles` | Olympiad | Which solution is in each of six bottles, using only the bottles and pH paper? | KET-5 |
| L14 | `l14-shell` | AP | What fraction of an eggshell is calcium carbonate? Needs a back titration | L3 |
| L15 | `l15-mixture` | Olympiad | How much benzoic acid and how much naphthalene are in this powder? Separatory funnel, acid and base, two recoveries | L8 |
| L16 | `l16-two-ways` | Olympiad | Which group 1 carbonate is this? Find its molar mass by two methods that check each other | L5, L3, `unit04/q3-ideal` |

Ten are AP style and required; six are olympiad style and optional, so an AP student goes from L7 to L9 and from L9 to L12. No required lab builds on an optional one. Each student-written lab asks a new question and uses techniques met in an earlier lab or bench. The one exception is the separatory funnel in L15, so its materials list says what the funnel does.

**L1 to L11 are five stages each:** the question and a prediction; do it and fill in the data table; calculate from their own readings; one mistake was made, so is the result too high, too low or unchanged; report the result beside the true value.

The mistake stage replaces the old plan's bench on errors, which USNCO asks about every year. The mistakes: filling past the mark (L1); a dirty cuvette (L2); a bubble in the buret tip, a wet flask, a wet buret (L3); no lid on the cup (L4); a solid not dry, or lost in transfer (L5); a timer started late (L6, L10); a spot set too low, in the solvent (L7); wet crystals (L8); the buret read from above (L9); air on the iodide (L11). The student predicts, then runs the lab again with the fault.

**L12 to L16 are four stages each:**
1. **Write.** The question and the materials. The student types any procedure they like. The game does not check it or comment on it.
2. **Do the lab.** By hand, with their procedure beside them, free to depart from it. A bad plan gives a bad result. An unsafe act (heating a closed flask, water into concentrated acid) is stopped with the reason.
3. **Submit the final answer.** This is the only thing graded.
4. **See the model procedure** beside their own. If the answer was wrong, they can redo the lab, with a new sample.

The answer is a number for L14 and L15, a name for L13 and L16, and for L12 the buffer itself, which the bench tests.

**How an answer is graded.** A number passes when it is close to the true value for that student's sample; the report gives the percent error. How close is set lab by lab from what careful work on the bench can reach. In L1 to L11 the arithmetic is checked against the student's own readings.
Samples differ from student to student and from try to try, and readings carry a small honest scatter, so an answer cannot be passed on. The typed text stays on the student's own device and is not sent to the backend, so it does not follow them to another computer.

**No boss.** This is the one world without one (the owner's decision, 2027-01-01): labs 12 to 16 are already a practical with no help, so the world ends on them.

**What it cannot teach:** hands, the feel of glassware, and a plan judged by a person. Part III also scores the written plan, 5 points of 25 in the 2022 key; the game shows a model instead of a score. The README already says labs are needed besides the game; keep that line and update it.

#### What to take from `reaction-chamber`

Read on 2026-12-30 at commit `dee0f66`; not run.

| Part | Use | Notes |
| --- | --- | --- |
| Chemistry engine (`engine/`, Rust compiled to WebAssembly) | Take, slimmed | The reason to use it: a student-written procedure can mix anything in any order, and the engine works out what happens. It runs without a browser, so `npm run verify` can play every lab. The live build is 14.3 MB, 4.0 MB compressed. The two NMR tables are 5.7 of the 7.9 MB of data and no lab needs them; leave out mass spectra and organic mechanisms too |
| Glassware shapes and volumes (`render/glass_profiles.ts`, `glassware_catalog.ts`) | Take | Real sizes, graduations and tolerances for 52 vessels |
| Pouring, buret, pipet, gas and filtration maths (`bench/*_math.ts`) | Take | Small and separate from the drawing. The drag gestures need a two-tap twin and a phone layout |
| Particle view (`app/micro_*.ts`) | Try | Would show the cause of each change on the bench. Compare with Avalon's own lenses first |
| Liquid, glass, flame and bubble visuals (6 files, about 4,400 lines) | Rewrite | They use WebGL shader code that Avalon's WebGPU renderer does not run. Copy the methods, or extend Avalon's own vessels |
| Room, panels, PubChem and NIST search | Leave | Avalon has its own look, and a lab must work with no outside service |

Work the engine needs before the labs can use it:
- **Reagents.** Only 28 are built in and the rest are fetched from PubChem as the user asks. Every lab's reagents must be stored in the game.
- **Missing chemistry.** There is no measured rate for crystal violet with base (L6) and no chromatography (L7, which can use Avalon's `matter-strip` kit). Check cooling crystallization and melting range (L8) and the iodate and iodide reactions (L11) against known results before designing on them.
- **Skipping time.** Reactions run at real speed. Drying a precipitate or fading a dye needs a "wait" control.
- **Trust.** For every lab, compare the engine's numbers with a hand calculation, and keep that as a check.
- **3D Off.** The flat bench draws from the same engine state, so both views grade alike.
- **Building.** Commit the compiled engine with the source commit it came from, so Avalon's deploy does not need Rust. Load it only when a lab opens (`verify:split`).
- **Licenses.** The repo's own ledger (`docs/data-licences.md`) marks several sources as not reviewed, among them inorganic data from a GPL-3 project (CHNOSZ) and Mayr's reactivity tables. Ship only the rows the labs use, and clear or replace those from flagged sources first.

### 4.7 Thornmere: seven new sections in the sites that exist

All seven sites are built and stay in their order. What is missing is added where the student already has what it needs. The site rules still hold: each idea is worked at least three times on different molecules, most stages are practice, and molecules are drawn.

| Site | New section | Where in the site | Ideas | Stages | Past |
| --- | --- | --- | --- | --- | --- |
| S3 | From a Name to a Structure | After *Recognizing the Groups* | Given a name, pick or draw the molecule: chains, branches, numbered groups; nitrile, anhydride, thiol, sulfide | 7 | 1 + 0, and the seven named questions |
| S3 | More From the Next Carbon | After *Enolates* | Enol and keto; halogens go on, once or three times; add a chain; add to a conjugated carbonyl, from an enolate or an enamine; close a ring with it; a carbonyl becomes a double bond | 10 | 0 + 1 |
| S3 | One stage in *Acids, Esters, and Amides* | | Two esters: which conditions pull them apart at different rates | 1 | 1 + 0 |
| S4 | One Electron at a Time | After *Which End Reacts* | Half arrows; which hydrogen bromine takes; HBr the other way round; radical stability | 7 | 0 + 1 |
| S4 | Alkynes and Cutting Double Bonds | After *Which Face Reacts* | Stop at the cis or the trans alkene; water adds to give a ketone; extend a chain; make an epoxide; cut with ozone and rebuild from the pieces; rank isomers by heat of combustion | 9 | 1 + 0 |
| S4 | One stage in *Several Stereocenters* | | Draw a ring from a name with cis or trans in it | 1 | |
| S5 | Nitrogen Bases and Extraction | After *Aromatic Rings* | Rank nitrogen bases; two nitrogens in one ring; pull a mixture apart with acid and base | 7 | 2 + 1 |
| S6 | Chemical Tests | Before *Combining Spectra* | Bromine, permanganate, chromic acid, Tollens and iodoform; tell two bottles apart with one reagent; a test beside a spectrum | 7 | 1 + 1 |
| S7 | Two stages in *Sugars* | | Fischer projections; D and L | 2 | 1 + 0 |
| S7 | Polymers | After *DNA and RNA* | Open a double bond or lose water; find the monomer; chain length; how side groups line up; two monomers; cross-links | 8 | 1 + 1 |

That is 59 stages: S3 goes from 60 to 78, S4 from 59 to 76, S5 from 57 to 64, S6 from 54 to 61, and S7 from 58 to 68. S1 and S2 do not change.

- **Order.** Build *From a Name to a Structure* first. It closes only one question by itself, but seven that Thornmere already covers, and most organic equations in Problem 5, start from a name.
- **Names.** This section is the one place where names are the subject (open question 1). The rest of Thornmere keeps drawing molecules.
- **Polymers fit least well.** S7 is about biochemistry, and nylon and polyethylene are not. It is still the best place, because S7 already teaches chains (proteins, cellulose, DNA) and a nylon link is the same amide as a peptide bond. The site's one-line description needs to mention polymers. The archived `q6-polymers` bench (`archive/2026-12-21/thornmere-quests/`) has material to reuse.
- **Bosses.** Each site's boss keeps five stages. Swap one for a case from the new sections.

**What longer sites affect**
- **No saves to protect.** No student has played the game yet, so sections go wherever they teach best and stages can be renumbered freely.
- **Glossary.** `terms.js` ties each term to a stage number. Renumber those too, and check them.
- **The ground.** Each section has its own station, so seven new stations are needed: a place in the region's plan, a path, and a pixel re-bake. Refilm Thornmere's briefing once at the end.
- **Checks.** `verify:chamber` compares each site with its chart entry and sets no limit on length, so only the chart and the stage counts change.

## 5. Practice, and what the benches cannot do

- **AP practice, first.** About 80 questions, listed in 4.1.
- **Olympiad practice bank.** The bank has 11 Olympiad problems today, all worked examples. Add 8 to 10 original questions for each new bench or lab and 5 for each existing bench whose topic is tested at National level, tagged `olympiad` and
  `beyondAp`. This is about 600 questions. They are JSON only, so this is the cheapest work in the plan and can run beside any phase.
- **A long timed round.** 60 questions, 90 minutes, six from each topic, at Part I's difficulty, with a per-topic result that links back to the benches. The Drill Deck's timed round is 90 seconds today. The `chem-oly-generator` skill can draft questions, and each must be
  solved independently before it goes in. Copy nothing from past papers.
- **Net equations round.** Six in a row from words only, answered by building the equation from ions and molecules. Problem 5 comes every year, and prediction improves with repetition more than with teaching.
- **Thornmere.** Each site has its own practice problems. Add two for each new section.
- **Problems that join worlds.** Part II problems cross two to four topics. Twelve to fifteen long worked problems (four of the 11 today already do this) would show how, for example: freezing point to molar mass to precipitate to flame color.
- **What stays outside the game:** writing a justification in words that a grader accepts, drawing structures and graphs by hand, handling glassware, and full past papers under time. The README already sends students to past papers; keep that as the last step.

## 6. Build order

Cumulative coverage counts a question as covered once the quest that closes it is live. The last row reaches 240 because every gap was assigned a home. It means every idea has been taught, not that a student would score 60.

| Phase | Build | Stages, about | USNCO questions gained | Cumulative, of 240 |
| --- | --- | --- | --- | --- |
| Today | | 1,164 | | 95 (40%) |
| **1. AP** | KET-3 and the two `q8-kinds` stages; MIR-4; KET-2; KET-1; the 29 single stages in 4.1 | 64 | 17, and all 78 open AP parts | 112 (47%) |
| 2 | MIR-3, QUI-1, QUI-3, TEE-1 | 32 | 28 | 140 (58%) |
| 3 | The other nine of the first fifteen benches, and the Bellows and Cinder Halo stages | 79 | 30 | 170 (71%) |
| 4 | Equilibria: TEE-2, TEE-3, VER-1, VER-2, BRI-3, BRI-4 | 48 | 23 | 193 (80%) |
| 5 | Structure: LAN-1, LAN-2, LIG-1 to LIG-5, LOD-3 | 65 | 25 | 218 (91%) |
| 6 | Descriptive chemistry: KET-4 to KET-7 | 32 | 7, and 11 of the 24 Problem 5 equations | 225 (94%) |
| 7 | Laboratory: L1 to L16 | 75 | 7, and the only practice for Part III | 232 (97%) |
| Any time after 1 (**built 2027-01-01**) | Thornmere's new sections, *From a Name to a Structure* first | 59 | 8 | 240 |

That is about 460 stages of new design, about two fifths of the size of the game today.

- **Phase 1 is the AP patch, and nothing else starts until it is done.** Inside it, build in this order:
  1. KET-3 and the two `q8-kinds` stages. This is also the first new bench in a finished world, so it shows what a new site really costs before 34 more are built.
  2. MIR-4, then the mistake stages in `q2-calorimetry` and `q9-absorb`. This closes the most-asked gap.
  3. KET-2, then KET-1.
  4. The other single stages, world by world in road order. They need no new ground, so one session can do a world.
  5. The AP practice questions.
- **Phase 1 is done when** every question in 4.1 can be answered by someone who has only played the game's required path. Check it against the seven exams.
- **Phase 2 (built 2026-12-31)** builds only on benches that exist. MIR-3, QUI-1 and QUI-3 close 25 past questions. TEE-1 is there because finding $\Delta H^\circ$ and $\Delta S^\circ$ from a temperature graph has come up in some form in all four years.
- **The laboratory can start any time after phase 1.** L1 to L7, L9, L12 and L14 need only benches that exist today. Begin with a trial: slim the engine, then build L3 (guided) and L14 (own procedure) from start to finish, at 3D On, 3D Off and on a phone. If a student-written lab does not work there, change the design before making fourteen more.
- **The laboratory can open before its ground is built.** A world without terrain may run its benches in their own room at 3D On, as Kettle did (`PRODUCT.md`). Where the lab stands in the story is to be settled before its ground is modeled.
- **Thornmere's sections** depend on nothing else in this plan, and nothing else depends on them except L15, whose extraction is easier after S5's new section.
- **LIG-4 and LIG-5 share the one large new kit,** the crystal cell. It needs real 3D (turn it, cut it, count the shares) and a flat twin for 3D Off, so build it before either bench.

### Every bench is done when

1. It meets the module rules in `PRODUCT.md` section 3: question first, one decision a stage, prediction before test, three hints, no new idea on a reward card, terms in the glossary.
2. Its chart entry sets `optional: true` and `beyondAp: true` (not for KET-1, KET-2, KET-3, MIR-4, the single stages in 4.1 or the ten AP labs), and its `BUILDS_ON` names the benches in the tables above.
3. At least two stages ask for a number, and one sealed stage uses the idea on a case the bench has not shown.
4. It has a worked problem, and 8 to 10 practice questions in the bank, at AP level for phase 1 and olympiad level after it.
5. Someone who has only played the game can answer the past questions listed for it in the appendix. This is the real test: use past papers to check a bench, never as its content.
6. `npm run verify` and `npm run build` pass, the pixel map is re-baked if the ground changed, and the counts in `PRODUCT.md` are updated.

A lab is done when, besides these, its numbers agree with a hand calculation, a scripted run of a good procedure passes, a scripted run of a common bad one gives the wrong result it should, and every hand movement has a two-tap twin that works on a phone.

## 7. Limits of this audit

- The AP verdicts come from the exams' text and the text of each stage. I did not play the stages, and many AP questions rest on a figure I did not study closely, so a few verdicts may be off.
- Five of the seven AP exams are free response only, so recent multiple choice was not checked. The 2016 and 2018 practice exams are also older than the current course description.
- `docs/ap-chem-exams/` is kept out of git on purpose. Copy no question from it into the game.
- The skill's syllabus and question index are the source for what USNCO tests. I did not check it against anything from ACS, and four years is a small sample: *not asked* does not mean *will not be asked*.
- I read two Part III papers, 2018 and 2022. Both set two problems in 90 minutes, ask for a plan, data and a conclusion on an answer sheet, and need the plan approved for safety first. The 2023, 2025 and 2026 papers came back empty from the ACS site, so read those before designing L12 to L16. Copy no task from any of them.
- The AP lab styles come from a third-party list of the 16 College Board labs, not from the lab manual itself.
- The `reaction-chamber` engine was read, not run. Whether it gets each lab's numbers right is unknown until the lab trial.
- The question index gives one line per question, so a verdict can be wrong where the paper's wording or drawings matter.
- I did not test how hard it is to add a bench site to a finished world; KET-3 will show it.
- Thornmere was judged by reading the questions, titles and key explanations of its built stages, not by playing them.
- `docs/archive/2026-12-13/AP-coverage-audit.md` is out of date in places: it names Thornmere quests that have since been archived.

## Appendix: past questions still open, by quest

Part I, year and question number. `Covered` lists the 95 the game handles today.

| Quest | Part I questions | Part II problems |
| --- | --- | --- |
| KET-1 | 23-5, 24-3, 25-2, 25-3, 25-5, 26-3 | 23 II-1, 25 II-1, 26 II-1 |
| KET-2 | 23-6, 24-2, 24-4, 24-5, 24-6, 25-4, 26-2, 26-4, 26-5 | 23 II-1, 24 II-1 |
| MIR-1 | 23-3, 24-1, 25-6 | none |
| MIR-2 | 23-4, 26-6, 26-14 | 23 II-4, 24 II-1 |
| MIR-3 | 23-15, 23-16, 23-18, 23-21, 24-13, 24-17, 25-13, 25-17, 26-15, 26-16 | 23 II-4, 26 II-1 |
| EMB-1 | 24-19, 25-21, 26-22, 26-24 | none |
| EMB-2 | 24-22, 24-24 | 25 II-3 |
| TEE-1 | 23-23, 23-24, 26-19 | 24 II-3, 26 II-3 |
| BRI-1 | 23-37, 24-37, 25-37, 26-37 | none |
| BRI-2 | 23-39, 23-40, 24-40, 24-41, 25-39 | 23 II-6 |
| QUI-1 | 23-25, 23-27, 23-28, 24-30, 25-25, 26-26, 26-27 | 26 II-4 |
| QUI-2 | 24-27, 24-29, 25-26, 26-29 | none |
| QUI-3 | 23-26, 23-30, 24-28, 25-27, 25-28, 25-29, 25-30, 26-28 | 24 II-3, 26 II-4 |
| LOD-1 | 23-54, 24-54, 25-51 | none |
| LOD-2 | 24-47 | 26 II-2 |
| TEE-2 | 23-31, 23-35, 24-34, 24-35, 25-34, 26-32, 26-33 | none |
| VER-1 | 23-34, 24-33, 26-31, 26-34 | 23 II-2, 24 II-2, 25 II-2 |
| TEE-3 | 23-36, 24-32, 25-36, 26-35 | 26 II-2 |
| VER-2 | 24-36, 26-36 | 23 II-2, 24 II-2, 24 II-4, 25 II-2, 26 II-2, 26 II-6 |
| BRI-3 | 23-41, 25-42, 26-38, 26-42 | 23 II-6, 26 II-6 |
| BRI-4 | 23-42, 26-40 | 23 II-6, 24 II-4, 25 II-4, 26 II-6 |
| MIR-4 | 23-7, 26-11 | none |
| L2 | 23-10 | none |
| L3 | 26-12 | none |
| L5 | 23-12 | none |
| L8 | 26-8 | none |
| L9 | 24-12 | none |
| L10 | 25-12 | none |
| L15 | 24-7 | none |
| KET-4 | 23-9, 23-11, 25-10, 25-11 | 24 II-1 |
| KET-5 | 24-10 | none |
| KET-6 | none | none |
| KET-7 | 24-8, 26-9 | 26 II-6 |
| L11 | none | 25 II-1 |
| LAN-1 | 26-44 | 24 II-6 |
| LAN-2 | 23-46, 23-47, 24-43, 25-46, 26-46, 26-47 | 24 II-6, 26 II-7 |
| LIG-1 | 23-52, 23-53, 24-52, 25-52, 26-53, 26-54 | 23 II-7, 24 II-7 |
| LIG-2 | 24-11, 24-51 | 23 II-7, 26 II-7 |
| LIG-3 | 24-53, 25-54, 26-51 | 25 II-6 |
| LIG-4 | 23-17, 25-16, 26-18 | 25 II-7, 26 II-1 |
| LIG-5 | 24-18, 25-18 | 24 II-6, 25 II-7 |
| LOD-3 | 25-40, 26-45 | none |
| Cinder Halo stages | 24-26 | none |
| Thornmere S3, new sections | 24-55, 25-59 | 25 II-8 |
| Thornmere S4, new sections | 23-58 | 25 II-8 |
| Thornmere S5, new section | 24-57, 26-56 | 24 II-8 |
| Thornmere S6, new section | 23-59 | 23 II-8 |
| Thornmere S7, new section | 25-58, 25-60 | 24 II-3 |
| Covered | 23-1, 23-2, 23-8, 23-13, 23-14, 23-19, 23-20, 23-22, 23-29, 23-32, 23-33, 23-38, 23-43, 23-44, 23-45, 23-48, 23-49, 23-50, 23-51, 23-55, 23-56, 23-57, 23-60, 24-9, 24-14, 24-15, 24-16, 24-20, 24-21, 24-23, 24-25, 24-31, 24-38, 24-39, 24-42, 24-44, 24-45, 24-46, 24-48, 24-49, 24-50, 24-56, 24-58, 24-59, 24-60, 25-1, 25-7, 25-8, 25-9, 25-14, 25-15, 25-19, 25-20, 25-22, 25-23, 25-24, 25-31, 25-32, 25-33, 25-35, 25-38, 25-41, 25-43, 25-44, 25-45, 25-47, 25-48, 25-49, 25-50, 25-53, 25-55, 25-56, 25-57, 26-1, 26-7, 26-10, 26-13, 26-17, 26-20, 26-21, 26-23, 26-25, 26-30, 26-39, 26-41, 26-43, 26-48, 26-49, 26-50, 26-52, 26-55, 26-57, 26-58, 26-59, 26-60 | |

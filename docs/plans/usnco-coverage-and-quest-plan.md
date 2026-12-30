# USNCO coverage: what is missing, and the quests to add

Written 2026-12-23. This is a plan. Nothing in it is built, and no code changed with it.

It compares every live Learn stage with the USNCO syllabus in the `chem-oly-generator` skill (`SYLLABUS.md`, codes T1.1 to T10.29) and with that
skill's index of the 2023–2026 National exams (`PAST_SETUPS.md`: 240 Part I questions and 32 Part II problems).

## 1. The short answer

- **The game covers AP well and about a third of a National Part I.** Of the 240 questions, 79 (33%) use only ideas the game teaches, 56 (23%)
  use an idea it teaches part of, and 105 (44%) need something it does not teach.
- **Three topics are strong** (atomic structure, thermodynamics, bonding). **Four are weak**: stoichiometry and solutions, laboratory and
  descriptive chemistry, kinetics, and organic. Organic is weak only because Thornmere's sites 2 to 7 are planned but not built.
- **The plan is 38 new benches and one new Thornmere site**, on top of finishing Thornmere as already planned:
  15 benches go into worlds that exist, and 23 go into three new worlds (equilibria in competition, laboratory and descriptive chemistry, structure and solids).
- **Start with six benches** (section 6, phase 1). They need no new world and close 43 of the 240 past questions.
- **Knowledge is not the whole exam.** A student who finishes all of this will have met every syllabus idea. Doing well also takes speed over
  60 questions in 90 minutes, written answers, and real lab work. Section 5 adds what a game can add; past papers have to do the rest.

### How the count was made

I read the prompt, briefing and reward card of every live stage and gave each past question one verdict. *Covered*: every idea and the method are
taught in a stage. *Partial*: some are, and one step is missing. *Not taught*: the main idea is absent. An idea that appears only in a worked
problem counts as partial at best. The verdicts are one reader's judgment, made from a one-line summary of each question and not from a playtest, so treat the totals as approximate. Every question that is not covered is listed in the appendix with the quest that would close it, so any verdict can be checked.

The Local exam is not in the skill's index, so it was not scored. It covers the same ten topics, and it is the exam a student must pass first.

| Topic (6 of the 60 questions each) | Covered today, of 24 | Partial | Not taught | Covered once Thornmere 2–7 is live |
| --- | --- | --- | --- | --- |
| T1 Stoichiometry and solutions | 4 | 14 | 6 | 4 |
| T2 Descriptive and laboratory | 7 | 3 | 14 | 7 |
| T3 States of matter | 9 | 3 | 12 | 9 |
| T4 Thermodynamics | 14 | 5 | 5 | 14 |
| T5 Kinetics | 4 | 10 | 10 | 4 |
| T6 Equilibrium | 7 | 5 | 12 | 7 |
| T7 Redox and electrochemistry | 8 | 5 | 11 | 8 |
| T8 Atoms, periodicity, nuclear | 15 | 3 | 6 | 15 |
| T9 Bonding and structure | 11 | 6 | 7 | 11 |
| T10 Organic and biochemistry | 0 | 2 | 22 | 18 |
| **All** | **79** | **56** | **105** | **97** |

Part II shows the same picture. Problem 5 always asks for six net equations. Of the 24 set in these four years, the game teaches what is needed for
about 4 (two electron captures, one positron emission, one weak acid with a weak base).

## 2. Decisions for the owner

These change what gets built, so they come before the lists. The plan below assumes the recommended answer to each.

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| 1 | Where do Olympiad benches go? | Both: benches in existing worlds where there is room and the kit exists, new `beyondAp` worlds for the rest | `PRODUCT.md` prefers stages to benches in a built world, because a bench needs a site, a host and about ten wiring files. But most gaps here are whole ideas needing 6 to 8 stages. Lodestone and Cinder Halo already set the precedent of a `beyondAp` world. Teeter, Verdigris, Lanternfall and Ligar are at or near nine benches, so their overflow needs new ground |
| 2 | Names in organic chemistry | Keep Thornmere's rule that no stage asks the student to name a molecule, and add one section where a given name is turned into a structure | USNCO stems say "4-nitrotoluene" or "trans-1,2-dimethylcyclohexane" with no drawing. A student who cannot read a name cannot start the question |
| 3 | One-electron arrows in the chamber | Add them, for one section only | Radical halogenation and peroxide HBr addition are on the syllabus (T10.16), and the chamber moves only pairs. Without this, that section can only be picks and rankings |
| 4 | Crystal field theory | Keep teaching it | `EXCLUDED_TOPICS.md` bans it, but `SYLLABUS.md` lists it (T2.13, T2.14) and 2026 Part II Problem 2 asked for the color trend and unpaired electrons of three nickel complexes. The exclusion file looks out of date; it would also make generated mocks too narrow |
| 5 | Slater's rules (T8.13) | Leave out | Excluded in the skill, never asked in the four years indexed, and the qualitative idea of shielding is enough |
| 6 | An eighth Thornmere site | Yes, after site 7 | The organic gaps below do not fit in sites 2 to 7 without breaking their stage counts. The seven sites as planned stay as they are |
| 7 | A timed mock exam | Yes, in the Drill Deck, with original questions | See section 5. The interface must still not claim to prepare anyone for the exam (`PRODUCT.md`), so it is labeled as a timed round and nothing more |

## 3. What is missing, by topic

*Partial* means a stage teaches some of it. *Worked* means it appears only in a worked problem. Quest codes are explained in section 4.
Codes such as `23-15` are year and question number in Part I; `II-3` is a Part II problem.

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
| Significant figures and uncertainty carried through a calculation | T1.4 | Not taught | LAB-1 |

### T2 Descriptive and laboratory chemistry

No world is about this topic. Already taught: T2.3, T2.5 (heats of reaction and solution, salts), four gas tests, Beer's law with a calibration line, filtration, distillation, paper chromatography.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Flame colors (Li, Na, K, Ca, Sr, Ba, Cu) and the colors of common ions in water; common elements by abundance | T2.1 | Partial (some d-block colors) | LAB-4 |
| The full solubility rules and their exceptions, with trends (group 2 sulfates against hydroxides, large ions with large ions) | T2.2 | Partial | LAB-4 |
| Groups 1, 2 and 13: reactions with water, oxygen and nitrogen; peroxides and superoxides; amphoteric Al, Zn and Be; metals in liquid ammonia; carbides; thermal stability of carbonates and nitrates | T2.4 | Not taught | LAB-6 |
| Groups 14 to 18: acidic and basic oxides, halogens and their oxoanions, hydrolysis of nonmetal halides, oxidizing acids on metals, mixing bleach with acid or ammonia, colors and states of the elements | T2.4, T2.6 | Not taught | LAB-7 |
| Diagonal relationships, the inert-pair effect, and why the first row is unlike the rest | T2.4 | Not taught | STR-2, LAB-6 |
| Glassware by precision: volumetric flask, pipet and buret against cylinder and beaker; reading, rinsing, conditioning | T2.7 | Not taught | LAB-1 |
| Making a standard solution by molarity and by molality; diluting concentrated acid safely; primary standards | T2.8 | Partial | LAB-1 |
| Gravity and vacuum filtration, recrystallization, simple and fractional distillation, thin-layer chromatography and $R_f$ | T2.9 | Partial | LAB-3 |
| Melting point as a purity test, reflux, separatory funnel | T2.17 | Not taught | LAB-3 |
| Beer's law in use: the blank, choosing the wavelength, dirty cuvettes, absorbances too high to trust | T2.10 | Partial | LAB-2, LAB-9 |
| Error direction: for a given mistake, is the result too high, too low or unchanged? Asked every year | T2.11 | Not taught | LAB-2 |
| Which instrument answers which question | T2.12 | Partial | LAB-9, Thornmere S6 |
| Tetrahedral and square planar splitting beside octahedral; choosing the shape for $d^8$ | T2.13, T2.14 | Partial (octahedral only) | LOD-2 |
| The 18-electron rule; lanthanide and 3d contraction; common states of lanthanides | T2.15 | Not taught | LOD-2 |
| Hard and soft acids and bases used to explain sulfide precipitates and a separation scheme | T2.16 | Partial | LAB-5 |
| Qualitative analysis: a chain of tests that rules ions in and out, with "may be present" as an answer | T2.16 | Not taught | LAB-5 |
| Iodometry, direct and back; making and standardizing thiosulfate; starch added late; copper by iodide | T2.18 | Not taught | LAB-8 |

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
| Unit cells: simple, body-centered and face-centered cubic; atoms per cell; radius against edge; packing efficiency; density. Asked every year | T3.17 | Not taught | STR-6 |
| Hexagonal and cubic close packing, and the holes between spheres | T3.18 | Not taught | STR-6, STR-7 |
| Ionic cells: CsCl, NaCl, ZnS, fluorite, perovskite; coordination numbers and formula from the cell | T3.17 | Not taught | STR-7 |
| X-ray diffraction and Bragg's law | T3.19, T2.12 | Not taught | STR-8 |
| Bands: conductors, semiconductors, insulators, doping, solar cells; ionic liquids; metallic bonding and the melting points of metals | T3.20, T9.1 | Not taught | STR-8 |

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
| Kinetic against thermodynamic control | T4.14 | Partial | Thornmere S4, QUI-3 |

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
| $K_p$ and $K_c$; degree of dissociation from total pressure | T6.1 | Worked | EQU-1 |
| Constant pressure instead of constant volume; adding an inert gas at constant pressure; a solid that runs out, as in $\mathrm{CaCO_3}$ in a piston | T6.4 | Partial | EQU-1 |
| Oxyacid and binary acid strength in series; the leveling effect of a solvent | T6.9 | Partial | EQU-2 |
| Polyprotic acids, amphiprotic salts, mixtures of acids, a weak acid with a weak base | T6.10 | Not taught | EQU-2 |
| Mass balance and charge balance; very dilute acids | T6.11 | Worked | EQU-2 |
| Titration curves of polyprotic acids and of mixtures | T6.13 | Partial | EQU-2 |
| $K_{sp}$ for salts other than 1:1 | T6.16 | Partial | EQU-3 |
| Solubility against pH by number, and as a curve | T6.17, T6.21 | Partial | EQU-3 |
| Selective precipitation, including sulfides controlled by pH; one precipitate turning into another | T6.19 | Not taught | EQU-3 |
| Complex-ion equilibria $K_f$; dissolving a precipitate with a ligand; the minimum in a log-solubility graph | T6.20 | Worked | EQU-4 |

### T7 Redox and electrochemistry

Already taught: T7.5, T7.6, T7.7, T7.10.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Balancing in base; disproportionation and its reverse | T7.1 | Partial (acid only) | BRI-1 |
| Redox titrations with permanganate and dichromate; indicators; back titration | T7.2 | Worked | BRI-1, LAB-8 |
| Oxidation numbers from a Lewis structure: peroxides, $\mathrm{OF_2}$, average values in clusters | T7.3 | Not taught | BRI-1 |
| Common oxidizing and reducing agents ranked, with their products in acid and base | T7.4 | Partial | BRI-1 |
| $K_{sp}$ and $K_f$ from cell voltages; why a ligand makes gold easier to oxidize | T7.8 | Worked | EQU-6 |
| $E^\circ$ against temperature gives $\Delta S^\circ$ and $\Delta H^\circ$ | T7.9 | Partial | EQU-6 |
| Which ion is discharged first, when the next starts, and faradaic yield | T7.11 | Partial | BRI-2 |
| Latimer and Frost diagrams; adding half-reactions through $nE^\circ$ | T7.12 | Worked | EQU-5 |
| Pourbaix diagrams; corrosion and how it is stopped | T7.13 | Partial (sacrificial anode) | EQU-5 |
| Lead–acid, dry, alkaline, lithium-ion and fuel cells; light-driven redox | T7.14 | Not taught | BRI-2 |

### T8 Atoms, periodicity and nuclear chemistry

Already taught: T8.1, T8.3, T8.6 to T8.10, T8.14, T8.16.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Hydrogen's levels by number, $E_n = -2.18\times10^{-18}\,Z^2/n^2$ J; the Lyman, Balmer and Paschen series; one-electron ions | T8.2 | Partial | STR-1 |
| De Broglie wavelength and the uncertainty principle | T8.4 | Not taught | STR-1 |
| Radial distribution curves, penetration and shielding | T8.5 | Partial (nodes only) | STR-2 |
| Ion series with equal electrons; polarizability; acid–base behavior of oxides across a period | T8.11 | Partial | STR-2 |
| Exceptions: ionization energy at oxygen and gallium, electron affinities of N, group 2 and F against Cl, the inert pair, contractions | T8.12 | Partial (boron dip) | STR-2 |
| Excited-state configurations | T8.7 | Not taught | STR-2 |
| Shielding by Slater's rules | T8.13 | Not taught | Left out (decision 5) |
| Activity in decays per second, and decay over times that are not whole half-lives | T8.15 | Partial | Stages in Cinder Halo `q5-half-gone` |
| Predicting the decay of a nuclide not on the bench's chart | T8.14 | Partial | Stage in Cinder Halo `q4-stability` |

### T9 Bonding and structure

Already taught: T9.2, T9.3, T9.5, T9.6, T9.9, T9.10 (allene is in Thornmere S1), T9.11.

| Knowledge to add | Code | Today | Goes to |
| --- | --- | --- | --- |
| Comparing angles ($\mathrm{NH_3}$, $\mathrm{NF_3}$, $\mathrm{PH_3}$); seesaw, T-shaped and square pyramidal by name; which atom is in the middle | T9.7 | Partial | STR-3 |
| Shapes that break VSEPR; solids that split into ions, such as $\mathrm{PCl_5}$; a formula that hides two ions | T9.8 | Not taught | STR-3 |
| Lewis acidity of $\mathrm{BF_3}$ against $\mathrm{BCl_3}$; three-center bonds in diborane; simple boranes | T9.5, T9.8 | Not taught | STR-4 |
| s–p mixing ($\mathrm{N_2}$ against $\mathrm{O_2}$); CO, NO, $\mathrm{CN^-}$ and NF; highest filled and lowest empty orbitals | T9.12 | Not taught | STR-5 |
| Naming a complex, and reading a name | T9.13 | Not taught | LOD-1 |
| Facial and meridional, optical, linkage and ionization isomers; counting them without missing or repeating one | T9.15 | Partial (cis and trans) | LOD-1 |
| The spectrochemical series in order, and using it to predict | T9.14 | Partial | LOD-2 |
| Square planar against tetrahedral; why 4d and 5d metals are almost always low spin | T9.16 | Partial | LOD-2 |

### T10 Organic chemistry, biochemistry and polymers

Live today: Thornmere S1 (T10.3, T10.5, drawing, resonance, acidity). Already planned for S2 to S7: T10.6, T10.7, T10.8, T10.11, T10.13, T10.14, T10.17,
T10.18, T10.19, T10.24, T10.25, T10.26, T10.27, and most of T10.1, T10.4, T10.9, T10.12, T10.20, T10.21, T10.23. **Finishing them is worth more than anything new in this topic.**
What the plan for S2 to S7 still leaves out:

| Knowledge to add | Code | Goes to |
| --- | --- | --- |
| From an IUPAC name to a structure; the groups not met elsewhere (nitrile, anhydride, thiol, sulfide) | T10.1, T10.2 | THO-S8 |
| Alkynes: hydrogenation to the cis or trans alkene, hydration to a ketone, building chains from acetylides | T10.12, T10.15 | THO-S8 |
| Making epoxides; ozonolysis with both workups; cutting a diol; working back from fragments | T10.15 | THO-S8 |
| Radicals: halogenation of alkanes and its selectivity, HBr with peroxides, radical stability | T10.16, T10.17 | THO-S8 |
| Enol and keto forms, halogenation beside a carbonyl, the iodoform and Hell–Volhard–Zelinsky reactions, enolate alkylation | T10.21 | THO-S8 |
| Dieckmann, Michael, Stork enamine and Robinson reactions | T10.22 | THO-S8 |
| The Wittig reaction | T10.20 | THO-S8 |
| Basicity of amines, anilines, amides, pyridine, pyrrole and imidazole, ranked | T10.9 | THO-S8 |
| Extraction with acid and base to separate a mixture | T10.10 | THO-S8, LAB-3 |
| Classical tests: bromine, permanganate, Tollens, chromic acid, iodoform | T10.12, T10.13 | THO-S8 |
| Stability from heats of combustion and hydrogenation | T10.8, T10.18 | THO-S8 |
| Fischer projections and D/L | T10.4, T10.23 | One or two stages swapped into S7's Sugars section |
| Polymers: addition and condensation, monomer from polymer, chain length, tacticity, copolymers, cross-links | T10.28, T10.29 | THO-S8 |

## 4. The quests

**Reading the tables.** *Past* is the number of 2023–2026 Part I questions that need the quest, then the number of Part II problems (Problem 5 aside) that use it. Every bench is
eight stages, `beyondAp`, optional, and has at least two stages where the student produces a number. `Builds on` becomes `BUILDS_ON`. Slugs and titles are working names. Kits are the ones in
`src/learn/table/kits/`; **new** marks a part that does not exist yet.

### 4.1 Fifteen benches in worlds that exist

Each goes after the world's last bench and before its boss, so an AP student's path does not change: an optional quest never holds the next one or the boss shut.

| Code | World and slug | What the eight stages teach | Kit | Builds on | Past |
| --- | --- | --- | --- | --- | --- |
| KET-1 | Kettle `q10-formula` | Burn a sample and weigh the $\mathrm{CO_2}$ and $\mathrm{H_2O}$; find oxygen by difference; molar mass from a titration or vapor; a hydrate; an unknown metal from its salt; two oxides of one metal; a two-part mixture; sealed: an unknown solid | `mass`, `pot`, **new** absorber tubes | `unit07/q6-stoich` | 6 + 3 |
| KET-2 | Kettle `q11-leftover` | Predict, then test, the ions after mixing; one ion from three salts; what is left after a precipitate; mass of precipitate back to the unknown; the graph that bends at the equivalence; gas volumes before and after a reaction; gas taken up by a solution; sealed: name the sulfate | `pot`, `pot-titrate`, `gas` | `unit07/q5-ionic`, `unit07/q6-stoich` | 9 + 2 |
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

Mirrowen would reach ten benches, the same as Lanternfall and one over the usual nine. If that is too many, drop MIR-1's last three stages and join it to MIR-2.

### 4.2 New world: equilibria in competition (6 benches and a boss)

*Working id `unit15`.* Several equilibria at once in one beaker. This is the core of Part II: one problem or more every year. Teeter and Verdigris are full, and every bench here needs both.

**Note from user: Integrate these into Teeter and Verdigris instead of building a separate world (there is no such thing as "full"; just update the tests accordingly)**

| Code | Slug | What the eight stages teach | Kit | Builds on | Past |
| --- | --- | --- | --- | --- | --- |
| EQU-1 | `q1-pressure` | $K$ in pressures; to and from $K_c$; how much split, from total pressure; a piston in place of a fixed wall; an inert gas in each; a solid with a gas; the volume where the solid runs out; adding and dividing reactions | `pans`, `gas` | `unit08/q5-ice`, `unit08/q6-lean`, `unit04/q4-mixtures` | 7 + 0 |
| EQU-2 | `q2-polyprotic` | Two protons, two constants; which form is present at a pH; the salt in the middle; mix two of the forms; two acids, one titration; a weak acid with a weak base; add up mass and charge; the pH of $10^{-8}$ M acid | `ph-curve`, `ph-mix`, `ph-buffer` | `unit09/q7-buffer`, `unit09/q6-titrate` | 4 + 3 |
| EQU-3 | `q3-select` | Solubility of an $\mathrm{MX_2}$ salt; two ions, one precipitant; how pure the first solid is; acid dissolves a salt of a weak acid; solubility against pH by number; sulfide controlled by pH; a pH window that separates two metals; one solid becomes another | `ph-solid`, `pans-beaker` | EQU-2, `unit08/q7-dissolve` | 3 + 3 |
| EQU-4 | `q4-bound` | How little free metal is left; a ligand dissolves a solid; multiply $K_{sp}$ and $K_f$; how much ligand is needed; acid takes the ligand away; the same ion precipitates, then dissolves; the graph with a minimum; sealed: three constants at once | `ph-solid`, `lode-cplx` | EQU-3, `unit12/q3-complex` | 3 + 4 |
| EQU-5 | `q5-ladder` | Voltages do not add, energies do; a skipped step on a Latimer line; which state falls apart; draw it as a Frost graph; read slopes; voltage that depends on pH; a Pourbaix map; where iron is safe | `cell-ladder`, **new** plot of $E$ against pH | `unit10/q4-potential`, BRI-1 | 4 + 2 |
| EQU-6 | `q6-meter` | A cell that measures a tiny concentration; $K_{sp}$ from a voltage; $K_f$ from a voltage; why gold dissolves in aqua regia; titrate a half-cell and watch the voltage; warm a cell; $\Delta S^\circ$ and $\Delta H^\circ$ from the line; change one concentration and redraw it | `cell-load`, `cell-galv`, `rate-plotter` | EQU-4, `unit10/q5-load` | 2 + 4 |

Boss: five phases on one leaching vat, each a joint equilibrium already met.

### 4.3 New world: laboratory and descriptive chemistry (9 benches and a boss)

*Working id `unit16`.* T2 is a tenth of Part I, and this world also carries Part II's Problem 5 (11 of its 24 equations need it) and all the game can do for Part III. The bench *is* the subject here, so it suits the engine:
the student picks glassware, makes the mistake, and sees which way the answer moves.

| Code | Slug | What the eight stages teach | Kit | Builds on | Past |
| --- | --- | --- | --- | --- | --- |
| LAB-1 | `q1-measure` | Which glass reads to which digit; carry the digits through; make a solution to the mark; molal against molar; dilute strong acid; what a primary standard must be; rinse with what; spread and bias | `mass`, `burette-rig`, **new** glassware shelf | `unit07/q6-stoich` | 2 + 0 |
| LAB-2 | `q2-error` | Run a titration right, then with one fault; high, low or no change; a bubble in the tip; wet flask, wet buret; a solid not dry; an unbleached blank; loss in a transfer; a fault in a rate; sealed: find the fault from the data | `burette-rig`, `cuvette`, `pot-titrate` | LAB-1, `unit09/q9-titrate` | 4 + 0 |
| LAB-3 | `q3-purify` | Gravity or vacuum; recrystallize, and cool slowly; choose the solvent; melting point and mixed melting point; simple or fractional distillation; spots on a plate and $R_f$; two layers in a funnel; an acid and a base pulled apart | `matter-vessels`, **new** funnel and melting tube | `unit06/q7-separate` | 2 + 0 |
| LAB-4 | `q4-colors` | Flames of seven metals; why the color differs; ion colors in water; ions with no color; which salts dissolve; the exceptions; why sulfates and hydroxides of group 2 run opposite ways; sealed: a bottle with no label | `optics`, `lode-light`, `pot-ionic` | `unit02/q3-lines`, `unit07/q5-ionic` | 4 + 1 |
| LAB-5 | `q5-unknowns` | Chloride first; ammonia tells silver from lead; sulfide in acid, then in base; hydroxide in excess; hard and soft explain the order; tests for anions; "must", "may" and "cannot" be present; sealed: four ions, one flask | `pot-ionic`, `pot-hsab` | LAB-4, `unit07/q9-hsab` | 1 + 0 |
| LAB-6 | `q6-metals` | Alkali metals with water; with oxygen, three kinds of oxide; magnesium and nitrogen; blue solutions in ammonia; aluminum in acid and in base; beryllium and aluminum alike; which carbonate breaks down first; how each metal is won from its ore | `pot-reactor`, `trends` | `unit10/q2-activity`, `unit02/q8-trends` | 0 + 0 |
| LAB-7 | `q7-nonmetals` | Oxides, acid to base across a row; halogens displace; chlorine in base; phosphorus and sulfur halides in water; nitric acid on copper; concentrated sulfuric acid; what must never be mixed; the elements by sight | `pot-reactor`, `trends` | LAB-6, BRI-1 | 2 + 1 |
| LAB-8 | `q8-iodine` | Iodide gives iodine; thiosulfate takes it back; when to add starch; set the thiosulfate with iodate; copper by iodide; vitamin C directly; a back titration; which error air makes | `pot-titrate`, `burette-rig` | LAB-2, BRI-1 | 0 + 1 |
| LAB-9 | `q9-design` | Choose a method for a question; what to hold constant; what to measure and how many times; a control; a plot that gives the answer; its largest error; write the steps in order; judge another crew's method | all of this world's | LAB-1 to LAB-8 | 1 + 0 |

LAB-6 and LAB-8 score low on Part I but carry Problem 5: aluminum in base, sodium in ammonia, calcium carbide, and iodate with iodide were all set.

Boss: a practical in five phases. The student gets materials and a question, and picks method, amounts, steps, plot and result. It can train planning and error analysis. It cannot train hands, and the game should say so.

### 4.4 New world: structure and solids (8 benches and a boss)

*Working id `unit17`.* What Lanternfall and Ligar have no room for, and all of crystal structure.

| Code | Slug | What the eight stages teach | Kit | Builds on | Past |
| --- | --- | --- | --- | --- | --- |
| STR-1 | `q1-hydrogen` | Level energies by number; energy of a jump; name the series; $\mathrm{He^+}$ and $Z^2$; ionize from any level; an electron's wavelength; what cannot be known together; sealed: find the ion from its lines | `shells`, `optics` | `unit02/q3-lines` | 1 + 1 |
| STR-2 | `q2-exceptions` | Where an electron is likely to be; which orbital reaches the nucleus; the dip at oxygen; gallium above aluminum; affinities that break the trend; lead(II) and tin(IV); ions with equal electrons; excited atoms | `trends`, `cloud`, `pes` | `unit02/q8-trends`, `unit02/q6-filling` | 6 + 2 |
| STR-3 | `q3-angles` | Rank angles by lone pairs; by the outer atoms; five regions and their three odd shapes; which atom is central; isomers and formal charge; flat where VSEPR says bent; solids made of two ions; sealed: $\mathrm{NPF_{10}}$ | `domain`, `atoms` | `unit03/q6-shape`, `unit03/q5-resonance` | 6 + 2 |
| STR-4 | `q4-deficient` | Six electrons round boron; fluorine gives some back; so which is the stronger acid; two boranes meet; two electrons over three atoms; count electrons in $\mathrm{B_2H_6}$; aluminum chloride pairs up; isomers of a cage | `atoms`, `mo` | STR-3, `unit12/q3-complex` | 2 + 2 |
| STR-5 | `q5-unlike` | Orbitals of unequal energy; CO; $\mathrm{CN^-}$ and $\mathrm{N_2}$ alike; NO and its odd electron; s and p mix; why $\mathrm{B_2}$ is magnetic; the highest filled orbital is where it bonds; sealed: NF | `mo`, `mo-3d` | `unit03/q9-orbitals` | 3 + 1 |
| STR-6 | `q6-cells` | Share atoms between cells; simple cubic; body-centered; face-centered; edge to radius; density from the edge; radius from the density; two ways to stack closest layers | **new** `crystal` kit | `unit03/q2-lattice`, `unit01/q1-grain` | 3 + 2 |
| STR-7 | `q7-ionic` | The CsCl cell; the NaCl cell; holes and who fills them; ZnS; fluorite; perovskite; density of an ionic solid; sealed: read a formula off a cell | `crystal` | STR-6 | 2 + 2 |
| STR-8 | `q8-bands` | X-rays off layers; Bragg's law; tell two cells apart; many orbitals become a band; a gap; doping both ways; a junction in light; more bonding electrons, higher melting point | `crystal`, `optics`, `mo` | STR-7, STR-5 | 2 + 0 |

Boss: five phases on one crystal whose elements, cell and conductivity are unknown.

### 4.5 Thornmere

1. **Sites 2 to 7 as planned** (346 stages and the finale). They take T10 from 0 to 18 of 24 questions. The only change asked for is one or two stages on Fischer projections and D/L in S7's *Sugars*.
2. **A new site 8**, about 54 stages, after The Weaver. It follows the site rules: ideas worked at least three times, most stages practice, molecules drawn.

| Section of THO-S8 (past: 6 + 4) | Ideas | Stages |
| --- | --- | --- |
| From a Name to a Structure | Given a name, pick or draw the molecule: chains, groups, rings with numbers, cis and trans | 7 |
| Alkynes and Cutting Double Bonds | Stop at the cis or the trans alkene; water adds to give a ketone; extend a chain; make an epoxide; cut with ozone and rebuild from the pieces; stability from heats of hydrogenation | 9 |
| One Electron at a Time | Half arrows; which hydrogen bromine takes; HBr the other way round; radical stability | 7 |
| More From the Next Carbon | Enol and keto; halogens go on, once or three times; add a chain; add to a conjugated carbonyl; close a ring with it; a carbonyl becomes a double bond | 10 |
| Bases, Funnels, and Tests | Rank nitrogen bases; two nitrogens in one ring; pull a mixture apart with acid and base; tell two bottles apart with one reagent | 8 |
| Polymers | Open a double bond or lose water; find the monomer; chain length; how side groups line up; two monomers; cross-links | 8 |
| Small boss | One stage from each section | 5 |

The archived `q6-polymers` bench (`archive/2026-12-21/thornmere-quests/`) has material to reuse for the polymer section.

## 5. Practice, and what the benches cannot do

- **Olympiad practice bank.** The bank has 11 Olympiad problems today, all worked examples. Add 8 to 10 original questions for each new bench and 5 for each existing bench whose topic is tested at National level, tagged `olympiad` and
  `beyondAp`. This is about 500 questions. They are JSON only, so this is the cheapest work in the plan and can run beside any phase.
- **A long timed round.** 60 questions, 90 minutes, six from each topic, at Part I's difficulty, with a per-topic result that links back to the benches. The Drill Deck's timed round is 90 seconds today. The `chem-oly-generator` skill can draft questions, and each must be
  solved independently before it goes in. Copy nothing from past papers.
- **Net equations round.** Six in a row from words only, answered by building the equation from ions and molecules. Problem 5 comes every year, and prediction improves with repetition more than with teaching.
- **Problems that join worlds.** Part II problems cross two to four topics. Twelve to fifteen long worked problems (four of the 11 today already do this) would show how, for example: freezing point to molar mass to precipitate to flame color.
- **What stays outside the game:** writing a justification in words that a grader accepts, drawing structures and graphs by hand, handling glassware, and full past papers under time. The README already sends students to past papers; keep that as the last step.

## 6. Build order

Cumulative coverage counts a question as covered once the quest that closes it is live. The last row reaches 240 because every gap was assigned a home. It means every idea has been taught, not that a student would score 60.

| Phase | Build | Stages, about | Questions gained | Cumulative, of 240 |
| --- | --- | --- | --- | --- |
| Today | | 786 | | 79 (33%) |
| 1 | KET-1, KET-2, MIR-3, QUI-1, QUI-3, TEE-1 | 48 | 43 | 122 (51%) |
| 2 | The other nine benches in existing worlds, and the Bellows and Cinder Halo stages | 79 | 30 | 152 (63%) |
| 3 | Equilibria world | 53 | 23 | 175 (73%) |
| 4 | Laboratory world | 77 | 16, and 11 of the 24 Problem 5 equations | 191 (80%) |
| 5 | Structure world | 69 | 25 | 216 (90%) |
| Beside all of these | Thornmere S2 to S7, on its own schedule | 351 | 18 | 234 (98%) |
| Last | Thornmere S8 | 54 | 6 | 240 |

That is about 380 stages of new design besides Thornmere S2 to S7, roughly half the size of the game today.

- **Phase 1 is the test of the whole idea.** Five of its benches close the most past questions of any that fit in an existing world. The sixth, TEE-1, is there because finding $\Delta H^\circ$ and $\Delta S^\circ$ from a temperature
  graph has come up in some form in all four years. All six reuse existing kits, with one new part. Play them before committing to three worlds.
- **If only one new world is built,** make it the equilibria world: its six benches are used 16 times in Part II, the most of the three. The laboratory world is second because nothing else in the game touches its topic.
- **New worlds can open before their ground is built.** A world without terrain may run its benches in their own room at 3D On, as Kettle did (`PRODUCT.md`), which separates the teaching from the 3D work. I have not checked that a bench added to a *built* world can do the same.
- **STR-6 and STR-7 share the one large new kit,** the crystal cell. It needs real 3D (turn it, cut it, count the shares) and a flat twin for 3D Off, so build it first in phase 5.

### Every bench is done when

1. It meets the module rules in `PRODUCT.md` section 3: question first, one decision a stage, prediction before test, three hints, no new idea on a reward card, terms in the glossary.
2. Its chart entry sets `optional: true` and `beyondAp: true`, and its `BUILDS_ON` names the benches in the tables above.
3. At least two stages ask for a number, and one sealed stage uses the idea on a case the bench has not shown.
4. It has a worked problem, and 8 to 10 Olympiad practice questions in the bank.
5. Someone who has only played the game can answer the past questions listed for it in the appendix. This is the real test: use past papers to check a bench, never as its content.
6. `npm run verify` and `npm run build` pass, the pixel map is re-baked if the ground changed, and the counts in `PRODUCT.md` are updated.

## 7. Limits of this audit

- The skill's syllabus and question index are the source for what USNCO tests. I did not check it against anything from ACS, and four years is a small sample: *not asked* does not mean *will not be asked*.
- Part III papers are not in the skill, and the ACS copies could not be opened from here. LAB-9 and the laboratory boss rest on the skill's one-paragraph description of Part III. Read two or three real ones before designing them.
- Thornmere S1 was judged from its list of stages as built (`docs/plans/thornmere-s1-basics.md`), and sites 2 to 7 from their plan, not from the stage text.
- `docs/archive/2026-12-13/AP-coverage-audit.md` is out of date in places: it names Thornmere quests that have since been archived.

## Appendix: past questions still open, by quest

Part I, year and question number. `Covered` lists the 79 the game handles today.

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
| EQU-1 | 23-31, 23-35, 24-34, 24-35, 25-34, 26-32, 26-33 | none |
| EQU-2 | 23-34, 24-33, 26-31, 26-34 | 23 II-2, 24 II-2, 25 II-2 |
| EQU-3 | 24-32, 26-35, 26-36 | 24 II-2, 25 II-2, 26 II-2 |
| EQU-4 | 23-36, 24-36, 25-36 | 23 II-2, 24 II-4, 26 II-2, 26 II-6 |
| EQU-5 | 23-41, 25-42, 26-38, 26-42 | 23 II-6, 26 II-6 |
| EQU-6 | 23-42, 26-40 | 23 II-6, 24 II-4, 25 II-4, 26 II-6 |
| LAB-1 | 23-7, 26-11 | none |
| LAB-2 | 23-12, 24-12, 25-12, 26-12 | none |
| LAB-3 | 24-7, 26-8 | none |
| LAB-4 | 23-9, 23-11, 25-10, 25-11 | 24 II-1 |
| LAB-5 | 24-10 | none |
| LAB-6 | none | none |
| LAB-7 | 24-8, 26-9 | 26 II-6 |
| LAB-8 | none | 25 II-1 |
| LAB-9 | 23-10 | none |
| STR-1 | 26-44 | 24 II-6 |
| STR-2 | 23-46, 23-47, 24-43, 25-46, 26-46, 26-47 | 24 II-6, 26 II-7 |
| STR-3 | 23-52, 23-53, 24-52, 25-52, 26-53, 26-54 | 23 II-7, 24 II-7 |
| STR-4 | 24-11, 24-51 | 23 II-7, 26 II-7 |
| STR-5 | 24-53, 25-54, 26-51 | 25 II-6 |
| STR-6 | 23-17, 25-16, 26-18 | 25 II-7, 26 II-1 |
| STR-7 | 24-18, 25-18 | 24 II-6, 25 II-7 |
| STR-8 | 25-40, 26-45 | none |
| Cinder Halo stages | 24-26 | none |
| THO-S2 | 26-58 | 26 II-4, 26 II-8 |
| THO-S3 | 23-57, 24-59, 25-59 | 23 II-8, 24 II-8 |
| THO-S4 | 23-55, 24-56, 25-55, 26-55, 26-57 | 23 II-8, 25 II-8, 26 II-8 |
| THO-S5 | 23-56, 24-58, 26-59 | 24 II-7, 24 II-8, 25 II-8 |
| THO-S6 | 25-56, 25-57 | 25 II-6 |
| THO-S7 | 23-60, 24-60, 25-60, 26-60 | none |
| THO-S8 | 23-58, 23-59, 24-55, 24-57, 25-58, 26-56 | 23 II-8, 24 II-3, 24 II-8, 25 II-8 |
| Covered | 23-1, 23-2, 23-8, 23-13, 23-14, 23-19, 23-20, 23-22, 23-29, 23-32, 23-33, 23-38, 23-43, 23-44, 23-45, 23-48, 23-49, 23-50, 23-51, 24-9, 24-14, 24-15, 24-16, 24-20, 24-21, 24-23, 24-25, 24-31, 24-38, 24-39, 24-42, 24-44, 24-45, 24-46, 24-48, 24-49, 24-50, 25-1, 25-7, 25-8, 25-9, 25-14, 25-15, 25-19, 25-20, 25-22, 25-23, 25-24, 25-31, 25-32, 25-33, 25-35, 25-38, 25-41, 25-43, 25-44, 25-45, 25-47, 25-48, 25-49, 25-50, 25-53, 26-1, 26-7, 26-10, 26-13, 26-17, 26-20, 26-21, 26-23, 26-25, 26-30, 26-39, 26-41, 26-43, 26-48, 26-49, 26-50, 26-52 | |

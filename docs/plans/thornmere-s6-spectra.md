# Site 6, Spectroscopy: stage plan and build record

Brief: `docs/prompts/thornmere-site.md`. Ideas and counts: `docs/plans/thornmere-mega-world.md` section 4. A session that is cut off resumes here.

**What the owner decided for this site (2026-12-23):** everything built is photorealistic. The molecules already were (site 5). Here a spectrum is a sheet of chart
paper in a photograph: the paper, its light and the ink are real, and the graph on it stays flat and exact.

## Progress

- [x] Baseline `npm run verify` before any change: all pass but `verify:thornmere` cost and `verify:docs` (it names files that are not in git, so they are missing from a fresh clone)
- [x] Chamber: spectra worked out and checked, chart paper, spectrum panel, drawing tool, moving bonds
- [x] Sections, 54 stages
- [x] Terms (9), practice problems (12)
- [x] Whole site read twice (as a beginner, as a chemist)
- [x] Looked at in headless stills: 1440 × 900, 390 × 844, 844 × 390, 667 × 375 at 3D Off, and the first stages at 3D On
- [x] Live, layout, pixel map, docs, checks

No person has played the site yet. Its region, the High Snags, was built after it (`docs/plans/thornmere-map.md`); the six stations stand in its rooms.

## What the chamber gained

| Addition | Why |
| --- | --- |
| `spectra.js` | Works out from the drawing what can be worked out: exact mass, isotope pairs, which atoms match by symmetry, how many lines a signal has. The stage gives only measured numbers. `spectrumFaults` compares the two, so a sheet that does not belong to its molecule fails `verify:chamber`. |
| `spectrum.js`, kind `spectrum` | The sheets, one tab each, with zoom and range tables. The answer is a marked peak (`marks`) or a line set on the scale (`at`). `panel: 'spectrum'` puts the sheets beside any other kind, `panelAfter` shows them once the stage is answered, `plain` leaves out line splitting until it is taught, `steps` prints the integration. |
| `paper.js` | The photographed chart paper: fibers, punched edge, curl and shade, printed grid, pen ink. |
| `sketch.js`, kind `sketch` | The student draws the unknown atom by atom. Any drawing of the right molecule counts. A wrong one is answered with what it would show that the sheets do not (`disagree`), not with the structure. |
| `vibrate.js` | Bonds that stretch at rates worked out from their spring and their atoms, all slowed by one factor. |
| `stack: 'fit'` | Molecules side by side in the number of columns that keeps them largest in the space left by the sheet. |
| `fitPanel()` | The sheets keep clear of the card, the buttons and a boss's plate, also with the card at the right on a phone held sideways. |

## Departures from the plan

- **Splitting 3 and most of Combining Spectra are drawn, not chosen.** The plan did not say how an unknown is answered. A choice among four drawings can be done by striking out; drawing it cannot.
- **Infrared 3 asks for the place of a line** (the C-D stretch) and accepts 2090 to 2410, so the square root alone (2140) and the measured value (2253) are both right.
- **Carbon 6 is answered with arrows.** The end carbon of an enol ether is out of the usual range, and the reason is a resonance structure.
- **"NMR", "splitting" and "coupling constant" are taught as terms**; the plan had listed no words.
- **Mass 9 has no molecular ion.** That is what the published spectrum shows, and the prompt gives the mass.

## Numbers and where they come from

- Mass spectra (70 eV) and infrared bands: NIST Chemistry WebBook, rounded. Peaks under about 4% that no stage uses are left out. Where NIST has only a gas spectrum, the carbonyl stands at its
  usual place in a liquid, because the table the student reads gives liquid values.
- Carbon and hydrogen shifts and coupling constants: nmrshiftdb2 and the standard tables, in $\ce{CDCl3}$.
- From the standard literature, but not checked against a downloaded spectrum: the hydrogen spectra of the (Z)-cinnamate (splitting 7), of the ring with $\ce{NO2}$ (proton 5), of the
  chloro ketone (splitting 2), of the branched ester (splitting 4) and of the methoxycinnamate (splitting 5). **A chemist should look at these five first.**
- Solvent and reference signals are left off every sheet.
- Exact masses, matching carbons and hydrogens, and E or Z of all 115 molecules on the site (wrong answers included) were compared with RDKit: none differ.

## Added 2027-01-01: one section

From `usnco-coverage-and-quest-plan.md` section 4.7. The site has eight sections and 61 stages.

- **Chemical Tests** (station 6, the iron vault) comes before *Combining Spectra*: bromine, chromic acid, Tollens' reagent and iodine in base, then a test beside a sheet.
- **The boss** now asks *Three Tests Say No* in place of *Where the Oxygen Is* (`archive/2027-01-01/thornmere-boss-stages/s6-spectra.js`).
- Two practice problems are in the bank.

## Stages

This table is written from the site's own files. Choice and number together: 4 of 61 (2 choice, 2 number).

### 1. Mass Spectra (9)

| # | Title | Idea | | Question | Molecules | What is different | Answer | Words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | The Whole Molecule | molmass | teach | This is the mass spectrum of the molecule shown. Mark its molecular ion. | `CCCCCC` | straight chain; its tallest peak is a fragment, and a ¹³C peak stands beside the molecular ion | mark a peak | molecular ion, m/z |
| 2 | An Odd Mass | molmass | practice | Which of these molecules gives this mass spectrum? | `CCC(C)=O`, `CCNCC`, `CCOCC`, `NCCCN` | odd mass: one nitrogen, against three molecules of 72 and 74 | pick |  |
| 3 | Four Decimal Places | molmass | practice | Each of these has a mass of 88. A precise instrument finds the molecular ion at 88.0637. Which molecule is it? | `CC(C)CCO`, `CCC(=O)OC`, `CNC(=O)NC`, `NCCCCN` | four formulas of mass 88; hardest of the idea | pick |  |
| 4 | Which Ions Hold Chlorine? | halogens | teach | Mark every peak whose ion still holds the chlorine. | `CC(C)Cl` | one chlorine, in the molecular ion and in a fragment | mark a peak |  |
| 5 | Two Equal Peaks | halogens | practice | Each of these molecules has a mass of 122. Which one gives this spectrum? | `OCCCCCCl`, `CCCBr`, `OCCC1=CC=CC=C1` | one bromine, against a chlorine and none | pick |  |
| 6 | Two Chlorines | halogens | practice | Mark the peak of whole molecules that hold one $\ce{^{35}Cl}$ and one $\ce{^{37}Cl}$. | `ClCCl` | two chlorines, three peaks | mark a peak |  |
| 7 | What Broke Off? | lost | teach | The tallest peak is at 43. Mark the bond that broke to give it. | `CCC(C)=O` | beside a carbonyl | pick | fragment |
| 8 | Beside a Benzene Ring | lost | practice | The tallest peak is at 91. Mark the bond that broke to give it. | `CCCC1=CC=CC=C1` | beside a benzene ring; nothing is said about the position, only the peak | pick |  |
| 9 | No Molecular Ion | lost | practice | All three have a mass of 114, and here no molecular ion is left. Which one gives this spectrum? | `CCCCCC(C)C`, `CCCCC(C)(C)C`, `CCCC(C)(C)CC` | a chain with a crowded carbon and no molecular ion left | pick |  |

### 2. Infrared Spectra (8)

| # | Title | Idea | | Question | Molecules | What is different | Answer | Words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 10 | Bonds in Motion | spring | teach | All bonds here are slowed by the same factor. Tap a $\ce{C-H}$, the $\ce{C-F}$ and the $\ce{C-Cl}$ bond in order, highest wavenumber first. | `FCCl` | three bonds from one carbon, moving: watched, not read | rank | wavenumber |
| 11 | Two, Four or Six Electrons | spring | practice | One bond of this molecule gives the dip at 2247. Mark it. | `C=CCC#N` | a triple bond beside a double and single ones | pick |  |
| 12 | A Heavier Hydrogen | spring | practice | The dip at 3019 is the $\ce{C-H}$ bond. Set the line where the bond will absorb once $\ce{^{2}H}$ takes the place of $\ce{^{1}H}$. | `ClC(Cl)Cl` | deuterium for hydrogen; the student sets a line on the scale | set a line |  |
| 13 | Read the Table | groups | teach | Which molecule gives this infrared spectrum? | `OC1CCCCC1`, `C1CCC=CC1`, `O=C1CCCCC1` | a carbonyl against an alcohol and an alkene | pick |  |
| 14 | One Dip of Difference | groups | practice | Mark the dip that the isomer $\smiles{CCOCC}$ could not give. | `CCCCO` | an OH, by what an isomer lacks | mark a peak |  |
| 15 | A Very Broad Dip | groups | practice | All three are $\ce{C4H8O2}$. Which one gives this spectrum? | `CC(=O)CCO`, `CCCC(=O)O`, `CCC(=O)OC` | an acid against an alcohol with a ketone, and an ester | pick |  |
| 16 | Four Carbonyls | spring | practice | Rank these molecules by the wavenumber of their carbonyl, highest first. | `CC(C)=O`, `CC(=O)N(C)C`, `CC(=O)Cl`, `CC(=O)OC` | four carbonyls, by resonance against pull | rank |  |
| 17 | Two Sheets, One Molecule | halogens | practice | Which molecule gives both of these spectra? | `CC(=O)CCl`, `CCCCCl`, `CC(=O)CBr`, `ClCC1CO1` | three molecules of mass 92 and one with bromine, two sheets | pick |  |

### 3. Carbon-13 NMR (8)

| # | Title | Idea | | Question | Molecules | What is different | Answer | Words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 18 | The Carbon Without a Match | equiv | teach | These seven carbons give four signals. Mark the one carbon that has a signal to itself. | `CCCCCCC` | chain with a middle carbon | pick | NMR, chemical shift |
| 19 | Matching Places in a Ring | equiv | practice | Mark every carbon that shares its signal with another carbon. | `CC1CCCCC1` | ring with one group | pick |  |
| 20 | Count the Signals | equiv | practice | How many signals does this molecule give in its $\ce{^{13}C}$ spectrum? | `COC1=CC=C(C)C=C1` | ring with two different groups | number |  |
| 21 | Three Isomers, One Sheet | equiv | practice | Which isomer gives this $\ce{^{13}C}$ spectrum? | `CC1=CC=C(C)C=C1`, `CC1=C(C)C=CC=C1`, `CC1=CC(C)=CC=C1` | ortho, meta and para isomers | pick |  |
| 22 | Which Way Is Left? | poor | teach | Tap the four carbons in the order their signals stand on the sheet, from left to right. | `CCCCO` | oxygen at one end of a chain | rank |  |
| 23 | A Signal out of Range | poor | practice | The end carbon of this double bond stands at 86, not above 100. Draw the arrows that show where its extra electrons come from. | `C=COCC` | a double bond that breaks the rule of thumb; back to arrows | arrows |  |
| 24 | Two Carbonyls | poor | practice | Mark the carbon that gives the signal at 206.5. | `CC(=O)CCC(=O)OC` | a ketone and an ester in one molecule | pick |  |
| 25 | Infrared and Carbon Together | groups | practice | All four are $\ce{C5H8O}$. Which one gives both of these spectra? | `CC(=O)C1CC1`, `O=C1CCCC1`, `OC1CCC=C1`, `C1CC=COC1` | four isomers, two sheets | pick |  |

### 4. Proton NMR (8)

| # | Title | Idea | | Question | Molecules | What is different | Answer | Words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 26 | How High Are the Steps? | areas | teach | Which molecule gives this $\ce{^{1}H}$ spectrum? | `COCCOC`, `CC(C)(C)OC`, `CCOCC` | steps in proportion, not in hydrogens | pick | integration |
| 27 | The Smallest Step | areas | practice | Mark the carbon whose hydrogens give the signal at 4.02. | `COCC(C)=O` | three kinds, two of equal area | pick |  |
| 28 | Four Signals from Three Carbons | areas | practice | All three are $\ce{C3H6Br2}$. Which one gives this $\ce{^{1}H}$ spectrum? | `BrCCCBr`, `CC(Br)CBr`, `CCC(Br)Br` | a stereocenter beside a CH2 | pick |  |
| 29 | Two Signals of Three | place | teach | Two signals have an area of 3. Mark the one from the carbon joined to oxygen. | `CCC(=O)OC` | oxygen side of an ester against its carbon side | mark a peak |  |
| 30 | Two Sides of a Ring | place | practice | Mark the two ring carbons whose hydrogens give the signal at 8.20. | `COC1=CC=C(C=C1)[N+](=O)[O-]` | a donor and a puller on one ring | pick |  |
| 31 | Far to the Left | place | practice | All four are $\ce{C4H8O}$. Which one gives this $\ce{^{1}H}$ spectrum? | `CCCC=O`, `CCC(C)=O`, `CC(C)C=O`, `C=CCCO` | aldehyde, by place and by area | pick |  |
| 32 | Shaken with Heavy Water | place | practice | The sample is shaken with $\ce{D2O}$. Mark the signal that disappears. | `CC(O)C1=CC=CC=C1` | OH that exchanges | mark a peak |  |
| 33 | Only Two Signals | equiv | practice | All four are $\ce{C9H12}$. Which one gives both of these spectra? | `CCCC1=CC=CC=C1`, `CC1=CC=C(C)C(C)=C1`, `CC1=C(C)C(C)=CC=C1`, `CC1=CC(C)=CC(C)=C1` | four isomers, hydrogen and carbon sheets | pick |  |

### 5. Splitting (8)

| # | Title | Idea | | Question | Molecules | What is different | Answer | Words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 34 | A Signal of Two Lines | neighbors | teach | Mark the carbon whose hydrogens give a signal of two lines. | `ClCC(Cl)Cl` | one neighbor | pick | splitting |
| 35 | Nothing Next Door | neighbors | practice | One set of hydrogens here gives a signal of a single line. Mark the carbon that holds them. | `ClCCC(C)=O` | no neighbor | pick |  |
| 36 | Draw the Molecule | neighbors | practice | Draw the molecule, $\ce{C4H8O2}$, that gives this $\ce{^{1}H}$ spectrum. | the unknown, `CCOC(C)=O` | two and three neighbors, drawn from nothing | draw the molecule |  |
| 37 | Seven Lines | neighbors | practice | Mark the carbon whose hydrogen signal has seven lines. | `CCCOC(=O)C(C)C` | six neighbors, in a chain read end to end | pick |  |
| 38 | Match the Spacing | spacing | teach | Four signals have two lines each. Mark the two that come from hydrogens on the double bond. | `COC(=O)/C=C/C1=CC=C(OC)C=C1` | partners found by spacing in a molecule with four doublets | mark a peak | coupling constant |
| 39 | Where on the Ring? | spacing | practice | Which isomer gives this $\ce{^{1}H}$ spectrum? | `COC1=C(Br)C=CC=C1`, `COC1=CC=C(Br)C=C1`, `COC1=CC(Br)=CC=C1` | para against ortho and meta | pick |  |
| 40 | Which Side of the Double Bond? | spacing | practice | Which isomer gives this $\ce{^{1}H}$ spectrum? | `COC(=O)/C=C/C1=CC=CC=C1`, `C=C(C(=O)OC)C1=CC=CC=C1`, `COC(=O)/C=C\C1=CC=CC=C1` | Z against E and a third isomer | pick |  |
| 41 | Seven Lines at 4.99 | place | practice | All four are $\ce{C5H10O2}$. Which one gives this $\ce{^{1}H}$ spectrum? | `COC(=O)C(C)C`, `CC(=O)OCCC`, `CC(=O)OC(C)C`, `CCOC(=O)CC` | two isomers with the same lines, told apart by place | pick |  |

### 6. Chemical Tests (7). Words: Tollens' reagent

| # | Title | Idea | Question | Form |
| --- | --- | --- | --- | --- |
| 42 | The Orange Goes | color | A few drops of bromine go into each of these, in the dark. In which one does the orange go at once? | pick |
| 43 | Orange Turns to Green | color | Mark every one of these that turns chromic acid green. | pick |
| 44 | A Silver Mirror | color | One of these coats the glass of its flask with silver when Tollens' reagent is added. Which one? | pick |
| 45 | A Yellow Solid | color | Mark every one of these that gives a yellow solid with iodine in base. | pick |
| 46 | Two Flasks, One Reagent | clues | Two flasks have lost their labels. Which one test tells them apart? | choice |
| 47 | A Sheet and Two Tests | groups | All four are $\ce{C5H10O}$. The unknown gives this sheet, no mirror with Tollens' reagent, and a yellow solid with iodine in base. Which is it? | pick |
| 48 | Three Tests, One Molecule | clues | $\ce{C4H8O}$ takes the orange from bromine, turns chromic acid green, and gives a yellow solid with iodine in base. Tollens' reagent does nothing. Draw it. | sketch |

### 7. Combining Spectra (8)

| # | Title | Idea | | Question | Molecules | What is different | Answer | Words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 49 | What the Formula Allows | pieces | teach | All four are $\ce{C3H6O}$. Which one gives this infrared spectrum? | `CC(C)=O`, `C=CCO`, `C1COC1`, `CCC=O` | one pi bond or ring, by the infrared sheet | pick |  |
| 50 | Three Signals Each | pieces | practice | All four are $\ce{C5H10O}$, and each gives three carbon signals. Which one gives both spectra? | `CCC(=O)CC`, `C1CCOCC1`, `CC(C)(C)C=O`, `OC1CCCC1` | four isomers with three carbon signals each | pick |  |
| 51 | No Formula Given | pieces | practice | Draw the molecule that gives both of these spectra. | the unknown, `CCN(CC)CC` | nitrogen by an odd mass; no formula is given | draw the molecule |  |
| 52 | Four Carbons and an Oxygen | fit | teach | Draw the molecule, $\ce{C4H10O}$, that gives both of these spectra. | the unknown, `CC(C)CO` | one group: an alcohol with a branch | draw the molecule |  |
| 53 | A Ring and a Chain | fit | practice | Draw the molecule, $\ce{C8H10O}$, that gives these three spectra. | the unknown, `OCCC1=CC=CC=C1` | a ring with a chain | draw the molecule |  |
| 54 | Two Oxygens Apart | fit | practice | Draw the molecule, $\ce{C9H10O2}$, that gives these three spectra. | the unknown, `CC(=O)C1=CC=C(OC)C=C1` | a ring with two groups | draw the molecule |  |
| 55 | All Four Sheets | fit | practice | Draw the molecule that gives these four spectra. | the unknown, `CCOC(=O)C(C)Br` | an ester with bromine, all four sheets | draw the molecule |  |
| 56 | Two Pieces of One Molecule | lost | practice | All three have a mass of 134. Which one gives this mass spectrum? | `CCC(=O)C1=CC=CC=C1`, `CC(=O)C1=CC=C(C)C=C1`, `CC(=O)CC1=CC=CC=C1` | two fragments that add up to the whole | pick |  |

### 8. The Static (5)

| # | Title | Idea | | Question | Molecules | What is different | Answer | Words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 57 | The Mass of the Unknown | molmass | practice | The Static hides one molecule in four sheets. Mark its molecular ion. | the unknown, `CCOC(=O)C1=CC=C(Cl)C=C1` | its mass and its chlorine | mark a peak |  |
| 58 | Three Tests Say No | clues |  | Chromic acid stays orange, Tollens' reagent stays clear, and $\ce{HCO3-}$ takes no proton. Which group gives both deep dips on this sheet? |  |  | choice |  |
| 59 | Every Hydrogen Counted | areas | practice | The molecule has fewer than 15 hydrogens. How many does it have? | the unknown, `CCOC(=O)C1=CC=C(Cl)C=C1` | its nine hydrogens | number |  |
| 60 | Three Neighbors | neighbors | practice | Mark the signal of the hydrogens whose next carbon is a $\ce{CH3}$ group. | the unknown, `CCOC(=O)C1=CC=C(Cl)C=C1` | its ethyl group | mark a peak |  |
| 61 | Name the Static | fit | practice | Draw the molecule that accounts for all four sheets. | the unknown, `CCOC(=O)C1=CC=C(Cl)C=C1` | its structure | draw the molecule |  |

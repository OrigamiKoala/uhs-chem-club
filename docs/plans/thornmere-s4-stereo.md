# Site 4, Stereochemistry and Regioselectivity: stage plan and build record

Brief: `docs/prompts/thornmere-site.md`. Ideas and counts: `docs/plans/thornmere-mega-world.md` section 4. A session that is cut off resumes here.

**What the owner decided for this site (2026-12-23)**

| Question | Decision |
| --- | --- |
| Scope | The stages and the region (the Still Pools, `docs/prompts/thornmere-map-atv.md`), in one session. |
| "Photorealistic" | Applies to the region. The chamber keeps its look. |
| Sites 2 and 3 | Built elsewhere and not in this branch. Their ideas count as taught, so nothing here recaps them. |
| Site 5 | Built at the same time; it uses the `energy` panel, so the panel was pushed first. |

**Progress**

- [x] Chamber: `energy`, `twist`, `mirror`, `loose`, `turns`, `aim`
- [x] Sections: mirrors, several, rotation, ends, control, faces, boss
- [x] Terms, practice problems (15 terms, 12 problems)
- [x] Every mirror form and E/Z form checked against RDKit, from the drawings and models the chamber makes
- [x] Whole site read twice (as a beginner, as a chemist)
- [x] The Still Pools: plan, build, checks, light bake
- [x] Live, layout, pixel map, docs, full verify, stills looked at (not seen as pictures: boss questions 4 and 5)
- [ ] Played by a person; the Still Pools driven and seen on a desktop WebGPU machine (the tar's reflections)

## What the chamber needed that it did not have

| Addition | Why |
| --- | --- |
| `energy` | One graph with a start, two barriers and two products, and a flask with a thermometer. The mix is worked out from the barriers, so nothing says which product wins. |
| `twist` | Turning one single bond. The energy curve is drawn only once the stage is answered. |
| `mirror` | A molecule and its reflection, with the mirror between them. |
| `loose`, `turns` | Two molecules can be compared only if each can be turned by itself. |
| `aim` | Reading R or S needs the lowest group pointing away. |

## Added 2027-01-01: two sections and two stages

From `usnco-coverage-and-quest-plan.md` section 4.7. The site has nine sections and 76 stages.

- **One Electron at a Time** (station 5, the pane house) needed half arrows. The chamber now moves single electrons (`src/learn/chamber/`): a half arrow starts at a bond or a lone electron, and the electrons are counted one by one, so a radical step is checked as strictly as a pair.
- **Alkynes and Cutting Double Bonds** (station 8, the saw shed) follows *Which Face Reacts*. Ozone stages are answered by drawing.
- **Same Side, Opposite Side** is the last stage of *Several Stereocenters*: a ring picked from a name with trans in it.
- **The boss** now asks *One Form, From a Short Chain* in place of *Two Double Bonds, One Proton* (`archive/2027-01-01/thornmere-boss-stages/s4-stereo.js`).
- Two practice problems for each new section are in the bank.

## Stages

T teaches, P practices. Form: arrows, pick, rank, choice, number, twist, energy. Choice and number together: 13 of 76 (11 choice, 2 number).

### 1 Mirror Images (9). Words: chiral, enantiomer, stereocenter

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | mirror image | T | Which lower molecule is the top one? | carbon with H, F, Cl, Br; one copy turned, one mirrored | pick, turning each |
| 2 | mirror image | P | Which of three matches its image? | two groups alike in one of them | pick |
| 3 | stereocenter | T | Which carbon is a stereocenter? | a chain of four with one OH | pick |
| 4 | stereocenter | P | The same question | a ring: the two ways round it differ | pick |
| 5 | R and S | T | Mark every R | four different atoms, seen from three sides | pick, molecules |
| 6 | R and S | P | Rank the four groups | two begin with carbon, so the tie is broken further along | rank |
| 7 | stereocenter | P | Mark every one | a ring with two branches and an OH; one crowded carbon is no stereocenter | pick 3 |
| 8 | R and S | P | Mark every S | drawings with wedges; a double bond counts twice | pick, molecules |
| 9 | mirror image | P | **Which is chiral with no stereocenter?** | double bonds that share a carbon | pick |

### 2 Several Stereocenters (8). Words: diastereomer, meso compound

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | not mirror images | T | Which is a diastereomer of the other two? | two centers in a chain | pick, molecules |
| 2 | not mirror images | P | Which boils at a temperature of its own? | two centers in a ring | pick, molecules |
| 3 | diast |  | Which of these drawings shows trans-3-methylcyclopentan-1-ol? | Same Side, Opposite Side | pick |
| 4 | R and S (again) | P | Which center is R? | both centers of one molecule | pick |
| 5 | meso | T | Which matches its own image? | a chain with matching halves | pick, turning each |
| 6 | not mirror images | P | Which amine lets a mirror pair be separated? | one form, both forms, or no stereocenter | choice, drawn |
| 7 | meso | P | Mark every one that matches its image | rings of four with two groups | pick, molecules |
| 8 | meso | P | **How many forms?** | a ring with three OH groups | number 4 |

### 3 Rotation and Double Bonds (9). Words: conformation, E and Z

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | rotation | T | Turn to the lowest energy | two carbons | twist |
| 2 | rotation | P | The same | four carbons: the ends crowd each other | twist |
| 3 | E and Z | T | Mark every Z | one hydrogen on each end | pick, molecules |
| 4 | E and Z | P | Which group outranks the other at each end? | four groups and no hydrogen | pick 2 |
| 5 | alkene stability | T | Lowest to highest energy | one, two and three carbon groups | rank, molecules |
| 6 | stereocenter (again) | P | Which carbon? | a ring with a double bond, and a double bond beside it | pick |
| 7 | rotation | P | Turn to the lowest energy | an OH at each end: a hydrogen bond beats crowding | twist |
| 8 | alkene stability | P | Which gives out least heat? | three isomers, two with the same number of groups | pick, molecules |
| 9 | E and Z | P | **How many molecules?** | two double bonds, two matching ends | number 3 |

### 4 Which End Reacts (10). Words: regioselectivity, Markovnikov's rule, hydroboration

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | proton | T | Which carbon takes the proton? | one group on the double bond | pick |
| 2 | proton | P | Add the proton, then water, then lose a proton | two groups on one end | arrows 3 steps |
| 3 | proton | P | Which carbon ends up holding bromine? | both ends have one group, and one is beside a ring | pick |
| 4 | bromine | T | Draw the bridge | a ring | arrows |
| 5 | bromine | P | Water opens the bridge | one end more branched | arrows 2 steps |
| 6 | boron | T | Draw boron and hydrogen adding | a chain | arrows |
| 7 | boron | P | Which carbon holds the OH? | neither end is the end of a chain | pick |
| 8 | E and Z (again) | P | Which alkene forms? | an elimination from one mirror form | choice, drawn |
| 9 | bromine | P | Which product, in an alcohol? | an alcohol opens the bridge, in a ring | choice, drawn |
| 10 | proton | P | **Which carbon takes the proton?** | oxygen on the double bond | pick |

### 5 One Electron at a Time (7). Words: radical, homolysis

| # | Title | Idea | Question | Form |
| --- | --- | --- | --- | --- |
| 1 | A Bond Splits Evenly | single | Gentle heat splits the weakest bond in this molecule evenly. Draw the two half arrows. | arrows |
| 2 | One Radical Makes the Next | single | Draw two steps: the bromine atom takes a hydrogen, and then the carbon radical takes a bromine from $\ce{Br2}$. | arrows |
| 3 | Which Radical Is Lowest? | steady | Rank these radicals from highest energy to lowest, for their size. | rank |
| 4 | The Hydrogen That Bromine Takes | steady | Bromine and light put one bromine on this molecule. Which carbon holds it at the end? | pick |
| 5 | Bromine Gets There First | single | Draw both steps: the bromine atom adds to the alkene, and the new radical takes a hydrogen from $\ce{HBr}$. | arrows |
| 6 | Two Flasks, Two Ends | proton | Two flasks hold this alkene and $\ce{HBr}$. Only the second has peroxide. Tap where bromine ends up in the first, then in the second. | rank |
| 7 | What Becomes of One Form | steady | One pure enantiomer reacts with bromine and light until each molecule holds one bromine. What is in the flask? | choice |

### 6 Kinetic and Thermodynamic Control (10). Words: kinetic product, thermodynamic product

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | two products | T | Where can bromide join? | an ion with its charge on two carbons | pick 2 |
| 2 | two products | P | Mark the kinetic, then the thermodynamic product | read off the graph | energy, mark |
| 3 | running back | T | Find a temperature for the thermodynamic product | a flask | energy, set |
| 4 | alkene stability (again) | P | Which product is there most of in the end? | an ion with its charge on three carbons | pick, molecules |
| 5 | running back | P | Where does cyanide end up when it is warm? | a carbonyl beside a double bond | pick |
| 6 | two products | P | Which gives one product by both routes? | three with two double bonds, one a ring | pick, molecules |
| 7 | which enolate | T | Which hydrogen goes, in the cold? | a ketone with two different sides | pick |
| 8 | which enolate | P | Draw the enolate most end as, warm | a weaker base that can give the proton back | arrows |
| 9 | running back | P | Move the double bond in warm acid | a double bond at the end of a chain | arrows 2 steps |
| 10 | which enolate | P | **Pick the conditions for this product** | four sets of conditions | choice |

### 7 Which Face Reacts (9). Words: syn, anti, epoxide

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | one side or both | T | Which bromide can open the bridge? | a ring, bromides on three sides | pick |
| 2 | one side or both | P | Which product, when both oxygens come from one ion? | a ring of five | choice, drawn |
| 3 | opening the epoxide | T | Open it with a strong nucleophile | one end more crowded | arrows |
| 4 | opening the epoxide | P | Open it in acid | acid first, then an alcohol | arrows 2 steps |
| 5 | boron (again) | P | Which alcohol? | end and face together | choice, drawn |
| 6 | one side or both | P | Which product, on a metal? | two groups already on the double bond | choice, drawn |
| 7 | open face | T | Which borane can reach the double bond? | a ring with one large group | pick |
| 8 | open face | P | The same question | a bridged ring | pick |
| 9 | opening the epoxide | P | **Which product, in acid, with an alcohol?** | end and form together | choice, drawn |

### 8 Alkynes and Cutting Double Bonds (9). Words: alkyne, ozonolysis

| # | Title | Idea | Question | Form |
| --- | --- | --- | --- | --- |
| 1 | Stop Halfway | triple | Sodium in liquid ammonia reacts with the alkyne at the bottom. Which of the others does it become? | pick |
| 2 | Water on a Triple Bond | triple | Water adds to this alkyne. Which carbon belongs to a carbonyl at the end? | pick |
| 3 | Make the Chain Longer | triple | Draw two steps: the base takes the acidic proton, and the new ion displaces bromide. | arrows |
| 4 | Which Side Was Joined Last? | triple | This alkyne is made from a shorter one, a strong base and a bromide. Tap the bond that forms with the fewest side products. | pick |
| 5 | One Oxygen Across | sides | Which of these alkenes gives an epoxide whose two carbon groups are on opposite sides of the ring of three? | pick |
| 6 | Ozone Cuts a Ring Open | cut | Ozone, then $\ce{H2O2}$, acts on $\smiles{CC1=CCCCC1}$. Draw the one molecule that forms. | sketch |
| 7 | Put the Pieces Back | cut | Ozone, then zinc, turned an alkene into one $\smiles{O=CCCC=O}$ and two $\smiles{CC(C)=O}$. Draw the alkene. | sketch |
| 8 | Two Neighbors With OH | cut | Which bond of this molecule does $\ce{IO4-}$ cut? | pick |
| 9 | Burn Four Isomers | stable | All four of these are $\ce{C4H6}$. Rank them by the heat they give out when burned, least to most. | rank |

### 9 The Twin (5)

| # | Idea | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- |
| 1 | not mirror images | Which two drawings are one molecule? | four drawings, one turned over | pick 2, molecules |
| 2 | triple | Which plan turns the first molecule into the second, with little of any other form? | One Form, From a Short Chain | choice |
| 3 | running back | Set the flask for the product asked for | a new pair, and this time the kinetic one | energy, set |
| 4 | one side or both | Which alkene gives a product that matches its image? | E and Z, and one with unlike ends | pick, molecules |
| 5 | open face | **End, face and form in one reaction** | a ring with a crowded side | choice, drawn |

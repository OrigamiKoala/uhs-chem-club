# Site 1, The Basics: stage plan and build record

Brief: `docs/prompts/thornmere-site.md`. Ideas and counts: `docs/plans/thornmere-mega-world.md` section 4. A session that is cut off resumes here.

**What the owner decided for this site (2026-12-22)**

| Question | Decision |
| --- | --- |
| The 3D complex | One large tar works built around and between the six rooms, across all the mounds. The rooms stay as the stations; the tracks, the walk and the Carapace's gate stay where they are. |
| Budget | Raised for the middle of the map only: about 260 objects and 600k triangles, with small detail drawn only near the player. The other regions keep 213 and 307k. |
| Looking at it | Short headless stills are allowed. The owner does the playtest. |

**Progress**

- [x] Baseline: `npm run verify`, 66 checks and the build, all pass before any change
- [x] Chamber: `hide`, whole-molecule picks, `stack`, `tags`, pi lobes
- [x] Sections: bonds, skeletons, shapes, polarity, resonance, acids, boss
- [x] Terms, practice problems (18 terms, 12 problems)
- [x] Whole site read twice (as a beginner, as a chemist)
- [x] The works: plan, build, colliders, lamps, crew, checks
- [x] Live, layout, light bake (the swamp's and the Channels'), pixel map, docs, full verify, stills looked at (2026-12-22)

Measured in the swamp, from the spawn, every mound and every yard: at most 260 draws and 589k triangles (limit 260 and 600k), so there is no
room for another draw in the middle without taking one out. No person has played the site or walked the works yet.

## What the chamber needs that it does not have

| Addition | Why |
| --- | --- |
| `hide: ['hydrogens', 'pairs', 'charges', 'map']` on a stage or a card | A model that shows its dots, charges or colors has answered the question. What is hidden comes back when the stage is answered, so the student sees the check. |
| `touch: ['molecule']` | Ranking three molecules means touching a molecule, not one of its atoms. |
| `stack: true` | Three molecules side by side are too small on a phone. |
| `tags`, `tagsAfter` | A measured number beside its molecule: given with the question, or shown once it is answered. |
| `lobes: true` | A pi bond has a shape, above and below the line between the atoms. It is shown, not described. |

## Stages

T teaches, P practices. Form: arrows, pick, rank, choice (drawn or worded), number. Choice and number together: 15 of 59.

### 1 Bonds and Lone Pairs (8), model, no charge map. Words: lone pair, amine, formal charge

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | four bonds | T | How many hydrogens complete this chain? | three carbons, hydrogens hidden | number 8 |
| 2 | four bonds | P | Which carbon holds exactly one hydrogen? | a double bond; hydrogens hidden | pick |
| 3 | four bonds | P | Mark every carbon that holds no hydrogen | a triple bond, and a crowded carbon that has none either | pick 3 |
| 4 | lone pairs | T | Mark every atom that holds a lone pair | two nitrogens; pairs hidden | pick 2 |
| 5 | lone pairs | P | How many lone pairs on this oxygen? | oxygen in a double bond | number 2 |
| 6 | lone pairs | P | Order three atoms by their lone pairs | nitrogen, oxygen and chlorine in one molecule | rank |
| 7 | formal charge | T | Which oxygen carries a charge? | two oxygens, one with one bond; charges hidden | pick |
| 8 | formal charge | P | Two atoms carry charges though the whole has none. Which? | a nitro group | pick 2 |

### 2 Skeletal Drawings (9), drawings, model shown after. Words: skeletal drawing, isomer, alcohol

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | corners | T | Mark every carbon with three hydrogens | a chain of five | pick 2 |
| 2 | corners | P | Mark every carbon with exactly one hydrogen | a ring with a double bond | pick 2 |
| 3 | corners | P | A carbon with none, one, then two hydrogens | a chain with two branch points | rank |
| 4 | isomers | T | Which drawing is the same molecule? | one six-carbon molecule drawn another way, and two isomers | choice, drawn |
| 5 | isomers | P | Which is an isomer of this chain? | a ring with too few hydrogens, a longer chain, a true isomer | choice, drawn |
| 6 | isomers | P | One of three isomers is not an alcohol. Tap its oxygen | three with one oxygen | pick |
| 7 | formula | T | Which drawing has the formula C4H8? | chain, ring, two double bonds, triple bond | choice, drawn |
| 8 | lone pairs (again) | P | Mark every atom with a lone pair | a ring where nitrogen has four bonds, so it has none | pick 2 |
| 9 | formula | P | How many rings and double bonds in C5H5N? | no molecule is shown until it is answered; a card shows what oxygen and nitrogen do to the count, so the boss brings nothing new | number 4 |

### 3 Shapes and Hybrid Orbitals (9). Words: sigma bond, pi bond, hybridization

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | spread | T | Both centers join three atoms. Which is not flat? | a nitrogen with a lone pair against a carbon with a double bond; drawn flat, model after | pick |
| 2 | spread | P | Mark every carbon whose bonds lie in one plane | a carbonyl beside a double bond, with one that is not flat | pick 3 |
| 3 | spread | P | Three carbons from the smallest bond angle to the largest | four, three and two groups in one chain | rank |
| 4 | sigma and pi | T | How many sigma bonds? | three carbons, one double bond | number 8 |
| 5 | sigma and pi | P | Mark every atom that takes part in two pi bonds | a triple bond beside a double bond | pick 2 |
| 6 | sigma and pi | P | How many sigma bonds? | a double and a triple bond, on a drawing that leaves the hydrogens out | number 10 |
| 7 | hybridization | T | Mark every sp3 carbon | a ketone | pick 3 |
| 8 | formal charge (again) | P | Which center carries a charge? | carbon and boron, each with three bonds and no lone pair | pick |
| 9 | hybridization | P | One sp3, one sp2 and one sp carbon | two double bonds that share a carbon | rank |

### 4 Uneven Sharing (8). Words: electronegativity, carbonyl, hydrogen bond

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | pull | T | Which carbon is shortest of electrons? | a chain with fluorine; map shown after | pick |
| 2 | pull | P | Which atom is richest in electrons? | carbon joined to lithium: carbon is the rich end | pick |
| 3 | pull | P | Which carbon is shortest of electrons? | a carbonyl carbon against carbons with one bond to oxygen | pick |
| 4 | attraction | T | Lowest to highest boiling point | three of like size: no pull, some pull, a hydrogen bond | rank, molecules |
| 5 | attraction | P | Lowest to highest boiling point | three isomers with no oxygen: only their shape differs | rank, molecules |
| 6 | attraction | P | Lowest to highest boiling point | none, NH2, and two OH groups | rank, molecules |
| 7 | spread (again) | P | Mark every molecule whose pulls cancel | straight, tetrahedral with two, tetrahedral with four | pick, molecules |
| 8 | pull | P | Rank four carbons | three fluorines at one end, an OH in the middle | rank |

### 5 Resonance (10). Words: curved arrow, resonance, proton

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | arrows | T | Move the charge to the other oxygen | two matching oxygens | arrows 2 |
| 2 | arrows | P | Move the charge from carbon to oxygen | the two ends are different atoms | arrows 2 |
| 3 | arrows | P | Move the positive charge | a ring; one arrow, toward the charge | arrows 1 |
| 4 | only electrons | T | Which drawing is a resonance structure of this? | one has a hydrogen moved, one has its atoms rearranged | choice, drawn |
| 5 | only electrons | P | The same question | one has a single bond broken, one a hydrogen moved | choice, drawn |
| 6 | only electrons | P | Give the single-bonded oxygen a double bond | with one arrow, carbon has too many bonds | arrows 2 |
| 7 | best drawing | T | Which drawing counts most? | a carbonyl with an extra proton; the positive oxygen has the full shells | choice, drawn |
| 8 | best drawing | P | Rank three drawings | a nitrogen beside a carbonyl: no charges, charges, a short carbon | rank, molecules |
| 9 | hybridization (again) | P | Which nitrogen is sp2? | one beside a carbonyl and one not, each with three bonds and a pair | pick |
| 10 | best drawing | P | **Which ring carbons carry the charge?** | a charge spread from oxygen round a ring | pick 3 |

### 6 Acids and Bases (10). Words: conjugate base, carboxylic acid, pKa

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | proton | T | Move the proton to nitrogen | HBr and an amine | arrows 2 |
| 2 | proton | P | Move the proton the base takes | a carboxylic acid: which hydrogen | arrows 2 |
| 3 | steadier ion | T | Which hydrogen leaves most readily? | SH and OH in one molecule | pick |
| 4 | steadier ion | P | The same question | OH beside a carbonyl and OH that is not | pick |
| 5 | proton | P | Draw the transfer that happens | OH on a ring with double bonds and OH on a chain | arrows 2 |
| 6 | steadier ion | P | Strongest to weakest acid | chlorine near, far, absent | rank, molecules |
| 7 | pKa | T | Where does this reaction lie? | a strong acid | choice |
| 8 | pKa | P | The same question | two weak acids, where most stays as it was | choice |
| 9 | arrows (again) | P | Move the charge from one oxygen to the other | five atoms long, three arrows in one step | arrows 3 |
| 10 | pKa | P | Which base can take this hydrogen? | a hydrogen on a triple-bonded carbon | choice |

### 7 The Bogwalker (5)

| # | Idea | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- |
| 1 | pull | Which carbon is shortest of electrons? | six carbons, two of them carbonyls | pick |
| 2 | formula | How many rings and double bonds in C5H9NO? | nitrogen changes the count | number 2 |
| 3 | proton | Move the proton from one end to the other | acid and base in one molecule | arrows 2 |
| 4 | arrows | Carry the charge along in two steps | three positions share one charge | arrows, 2 steps |
| 5 | steadier ion | **Which of five kinds of hydrogen leaves most readily?** | a CH2 between two carbonyls beats an OH | pick |

## Where this leaves the mega-world plan, and why

- Pull ends its section with the rank instead of coming in one block, and section 2 ends on the C5H5N count: each section now ends on its hardest stage.
- Amine is taught in section 1, where the first nitrogen stands on the glass, and pKa takes its place among the three words of section 6.
- No molecule name is taught. Drawings carry every molecule.

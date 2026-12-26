# Site 2, Nucleophilic Attacks: stage plan and build record

Brief: `docs/prompts/thornmere-site.md`. Ideas and counts: `docs/plans/thornmere-mega-world.md` section 4. A session that is cut off resumes here.

**What the owner decided for this site (2026-12-22)**

| Question | Decision |
| --- | --- |
| "Photorealistic" covers | A large complex built round the Channels' six rooms, as site 1 got. The chamber's molecule models keep the look they have. |
| Looking at it | Short headless stills are allowed. The owner does the playtest. |

**Progress**

- [x] Baseline: `npm run verify` before any change. Three failures, none from this work: `verify:media` and `verify:films` disagree about the new briefing films, and one timing in `verify:thornmere cost` (it passes when run alone)
- [x] Chamber: `dir` in `place`, so solvent can stand round an ion
- [x] Sections: partners, sn2, leaving, sn1, elimination, compete, boss (`verify:chamber` passes, every stage played by touch)
- [x] Terms, practice problems
- [x] Whole site read twice (as a beginner, as a chemist)
- [x] The complex: plan, build, colliders, lamps, checks
- [x] Live, layout, light bake, pixel map, docs, stills looked at (all 58 stages on a laptop and on a phone held sideways, 20 at 3D Off, every lead card)
- [x] `npm run verify` and the build (2026-12-22). Still failing, and not from this work: `verify:media` and `verify:films`, both about the briefing films another session is making. Thornmere's film (`unit13`) shows the Channels before the works; remake it when the world stops changing
- [ ] The owner plays it

## Stages

T teaches, P practices. Form: arrows, pick, rank, choice (drawn or worded).

### 1 Nucleophiles and Electrophiles (8). Words: nucleophile, electrophile, alkene

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | give and take | T | Tap the atom that gives a pair, then the one that takes it | sulfur with a charge; a two-carbon bromide | rank |
| 2 | give and take | P | Draw the arrow that joins these two | neutral nitrogen, and boron with room for a pair; fluorine also has pairs | arrows 1 |
| 3 | give and take | P | Draw the first step | the pair is a double bond, not a lone pair | arrows 2 |
| 4 | strength | T | Strongest to weakest nucleophile | one oxygen each: charged, charge shared, no charge | rank, molecules |
| 5 | strength | P | Fastest to slowest in water | four halide ions, equal charge, so size decides | rank |
| 6 | strength | P | Which atom of this ion attacks carbon faster? | either end can; the drawing puts the charge on the slower one | pick |
| 7 | base or nucleophile | T | Which atom does the pair go to? | small ion, open carbon | pick |
| 8 | base or nucleophile | P | Which atom can the pair reach? | bulky ion, carbon with three groups | pick |

### 2 One-Step Substitution (9). Words: leaving group, SN2, inversion

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | from behind | T | Draw the arrows for the substitution | cyanide: carbon attacks, not nitrogen | arrows 2 |
| 2 | from behind | P | The same | neutral nucleophile with two atoms that hold pairs | arrows 2 |
| 3 | crowding | T | Fastest to slowest | one, two, three groups on the carbon | rank, molecules |
| 4 | crowding | P | Which carbon is attacked first? | two bromines in one molecule | pick |
| 5 | strength (again) | P | Fastest to slowest | size, charge, shared charge and no charge at once | rank, molecules |
| 6 | turns over | T | Which drawing shows the product? | a chain; wedges are explained on a card | choice, drawn |
| 7 | from behind | P | Draw the substitution inside this ion | a chain closes into a ring | arrows 2 |
| 8 | crowding | P | Fastest to slowest | the groups are on the neighbor, not on the carbon itself | rank, molecules |
| 9 | turns over | P | Which drawing shows the product? | a ring, with a second group that does not move | choice, drawn |

### 3 Leaving Groups and Solvents (9). Words: sulfonate, protic, aprotic

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | leaves easily | T | Fastest to slowest | three halides, with the pKa of their acids | rank, molecules |
| 2 | leaves easily | P | Draw the substitution | OH at one end, a sulfonate at the other | arrows 2 |
| 3 | solvent | T | Which hydrogen of the solvent turns to a negative ion? | OH against CH; the ion is then shown surrounded | pick |
| 4 | made to leave | T | Draw both steps | acid puts a proton on OH, then bromide attacks | arrows, 2 steps |
| 5 | solvent | P | Slowest to fastest | two, one and no NH on the solvent | rank, molecules |
| 6 | made to leave | P | Draw both steps | the oxygen attacks sulfur, then a base takes the proton | arrows, 2 steps |
| 7 | turns over (again) | P | What is there after both reactions? | the first of two reactions never breaks a bond to the carbon | choice, drawn |
| 8 | leaves easily | P | **Best leaving group to worst** | four groups, two never seen; no numbers given | rank, molecules |
| 9 | solvent | P | **Which mixture reacts fastest?** | leaving group and solvent both change | choice, drawn |

### 4 Carbocations and Two-Step Substitution (10). Words: carbocation, SN1, rearrangement

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | two steps | T | Draw all three steps | a crowded bromide in water; another water takes the proton | arrows, 3 steps |
| 2 | steady ion | T | Steadiest to least steady | three ions of one formula: one, two, three neighbors | rank, molecules |
| 3 | two steps | P | Which reactions do not speed up with twice the iodide? | one open carbon, two crowded ones | pick 2, molecules |
| 4 | two steps | P | What does the flask hold? | one mirror form goes in | choice, drawn |
| 5 | steady ion | P | Steadiest to least steady | resonance against neighbors | rank, molecules |
| 6 | shifts | T | Draw the shift | a hydrogen moves with its pair | arrows 1 |
| 7 | made to leave (again) | P | Draw all three steps | a crowded alcohol, so water leaves before anything attacks | arrows, 3 steps |
| 8 | two steps | P | Draw both steps | two chlorines, one of them beside a ring | arrows, 2 steps |
| 9 | shifts | P | Draw both steps | no hydrogen next door, so a carbon group moves | arrows, 2 steps |
| 10 | shifts | P | **Draw both shifts** | a four-membered ring grows, then a hydrogen moves | arrows, 2 steps |

### 5 Elimination (10). Words: elimination, E2, E1

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | opposite hydrogen | T | Draw the three arrows | a middle carbon | arrows 3 |
| 2 | opposite hydrogen | P | Which carbons can lose the hydrogen? | next to the bromine carbon or not, and one with none to lose | pick 2 |
| 3 | which alkene | T | Draw the arrows for the main alkene | a small base; two kinds of hydrogen | arrows 3 |
| 4 | opposite hydrogen | P | Which two hydrogens can the base take? | a ring held in shape | pick 2, exact |
| 5 | which alkene | P | Draw the arrows for the main alkene | a bulky base | arrows 3 |
| 6 | two-step elimination | T | Draw all three steps | a crowded alcohol in warm acid | arrows, 3 steps |
| 7 | which alkene | P | Lowest energy to highest | three alkenes from one bromide | rank, molecules |
| 8 | two-step elimination | P | Draw all three steps | a ring; the last proton can come from two places | arrows, 3 steps |
| 9 | shifts (again) | P | Draw both steps | a carbon group moves before the proton is lost | arrows, 2 steps |
| 10 | opposite hydrogen | P | **Which alkene does this mirror form give?** | the model stands with H and Br opposite | choice, drawn |

### 6 Substitution or Elimination (7). No new words

| # | Idea | | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- | --- |
| 1 | which path | T | Draw the reaction that happens | open carbon, strong nucleophile, weak base | arrows |
| 2 | which path | P | The same | open carbon, bulky base | arrows |
| 3 | which path | P | Which path? | crowded carbon, only a neutral molecule | choice |
| 4 | two-step elimination (again) | P | Which product gains when it is heated? | one ion can go two ways | choice, drawn |
| 5 | which path | P | Draw the reaction that happens | middle carbon in a ring, small strong base | arrows |
| 6 | solvent (again) | P | In which solvent does every molecule turn over? | a halide that can take either path | pick, molecules |
| 7 | which path | P | **Four flasks, four products** | one bromide; one flask rearranges | rank, molecules |

### 7 The Flanker (5)

| # | Idea | Question | Molecule, and what is different | Form |
| --- | --- | --- | --- | --- |
| 1 | base or nucleophile | Which atom of each molecule does the ion's pair go to? | one ion, two halides | pick 2 |
| 2 | turns over | What is there after two attacks in a row? | two turns | choice, drawn |
| 3 | steady ion | Which of five carbons holds a positive charge best? | crowding and resonance on one chain | pick |
| 4 | opposite hydrogen | Draw the arrows for the only alkene that forms | a ring with two groups; the usual answer fails | arrows 3, exact |
| 5 | which path | **Draw every step that closes the ring** | two groups that could leave, and the attacker is in the same molecule | arrows, 3 steps |

Choice stages: 9 of 58. Every other stage is answered on the molecule.

## The Channels' works

Limits stay as the owner set them: 213 draws and 530k triangles from any place in the region. Measured: 193 and 507k at most (210 and 501k before this work). Code: `src/three/thornmere/regions/channels-works.js`. Places are region-local.

- **Room for it.** Parts under 0.4 m are drawn within 26 m of the player and parts under 0.85 m within 40 m (`region-kit.js` `SMALL`, `drawLots`), and meshes that differ only in casting a shadow are joined. The cost check counts what is drawn, so it reads each mesh's draw range.
- **Scoop wheel** in the pond (-29, 34): 7 m across, turns slowly, lifts tar into a trough.
- **Flume** on two-tier timber trestles, from the wheel north along the strip beside stream B, over the track on a truss, to the settling house. It clears the track by more than 5 m.
- **Settling house** at (-9, -46): an open timber frame over three stepped vats; the tar runs from one to the next.
- **Gate yard** in the south-east (22, 44): sheer legs with a sluice gate hanging, spare gates stacked, sawn timber.
- **Drying racks** on the west bank (-50, 21): skimmed pitch in cakes on slatted racks under small roofs.
- **Booms** of chained logs across the streams, with the skimmed crust held behind them.

Left out because site 1 or another world has them: bucket conveyor, cooper's corner, derrick, kilns, tank yards, pipe racks, boardwalks.

## Found on the way, and fixed

| What | Where it showed | Now |
| --- | --- | --- |
| A charge map was drawn once for every corner it has: 97 million triangles in one frame, enough for the graphics card to give up and leave only the labels | Every stage with a charge map at 3D On, in site 1 too, and the molecular orbital bench | `src/three/gpu/blobs.js`; `verify:shaders` holds it |
| Molecules were centred under the card on a phone held sideways, the only way the game runs on a phone | Every chamber stage | `eye.js` `freeBox`; `verify:chamber` now also plays every stage on a phone held sideways |
| Answers and hint buttons cut in half by the Submit row on that phone | Six stages of this site with long prompts or answers | `chamber.css` |
| An ion standing in front of the molecule it attacks | Carbocations 8 | Placed with `dir` |

## Changes from the plan of the seven sites

The sixteen ideas and 58 stages stand. Some molecules differ from the wording in `thornmere-mega-world.md`, so that each stage asks one thing:

- Crowding is ranked over three carbons, not four.
- Leaving groups are ranked over three halides, not four. Fluorine is on the card before it.
- The solvent stage compares three amides with two, one and no NH, in place of azide in two solvents.

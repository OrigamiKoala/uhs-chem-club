# Site 7, Biochemistry: stage plan and build record

Brief: `docs/prompts/thornmere-site.md`. Ideas and counts: `docs/plans/thornmere-mega-world.md` section 4. The owner asks that the **world** built with it, the Green Mire, be
photorealistic; the molecules stay plain, as in every site. A session that is cut off resumes here.

## Progress

- [x] Baseline `npm run verify`: all pass but `verify:docs` (it names preview folders that are not in git, so they are missing from a fresh clone)
- [x] Chamber: pH control, wound chains, molecules held by hydrogen bonds, those bonds drawn
- [x] Sections, 58 stages
- [x] Terms (13), practice problems (12)
- [x] Whole site read twice (as a beginner, as a chemist)
- [x] The Green Mire: plan, builder, outline, stations, light bake, stills (`thornmere-map.md`)
- [x] Live, layout, pixel map, docs, checks

No person has played the site yet.

## What the chamber needs that it does not have

| Addition | Why |
| --- | --- |
| `ph` (`ph.js`), a kind of answer and a panel for lead cards | Which form of an amino acid there is depends on the pH of the water. The student moves the pH and the drawing loses its protons one after another; the shares are worked out and shown only as the check. |
| `{ smiles, wind }`, `coil`, `COIL`, `STRAND`, `holdsOf` (`chain.js`) | The shape finder folds a chain any way it likes. A coil is made from its two measured angles, and which N–H meets which C=O is then measured on it. |
| `place: { b: { holds: [[h, atom], …] } }` | Two bases, or two strands, stand where two or three hydrogen bonds hold at once. |
| `links`, `linksAfter` | Those bonds as dashed lines, before or after the answer. |
| `trim: true` | A coil of seven amino acids has fifty hydrogens on carbon that hide it. |
| `straight: true` | A long chain is shown stretched out, so that its ends and its bends can be compared. |
| The energy graph beside a lead card on a short screen | On a phone held sideways the graph and the card no longer cover each other. |

## Departures from the plan

- **Stage 43 is lysozyme.** Its two acids have measured pKa values of 6.2 and 3.7, so the student can find the pH window at which one is protonated and the other is not.
- **Stage 45 is triose phosphate isomerase, with an imidazole N-H giving the proton.** That is what the enzyme does; a general $\ce{H-A}$ would have hidden it.
- **The boss works on five new molecules:** glycine joined to lysine (isoelectric point 9.1), proline in a coil, a chain of three sugars, the cut of a phosphodiester by water and a base, and the
  dehalogenase that takes a chlorinated poison apart.

## Numbers and where they come from

- pKa values: Lehninger, *Principles of Biochemistry*, Table 3-1.
- Peptide lengths and angles: Engh and Huber, *Acta Cryst.* A 1991, 47, 392. Coil angles −57 and −47 degrees, strands that run opposite ways −139 and +135.
- Glucose in water, 64% beta and 36% alpha: Angyal, *Adv. Carbohydr. Chem. Biochem.* 1984, 42, 15.
- Melting points of fatty acids: 18:0 69 °C, 18:1 trans 45, 18:1 cis 13, 18:2 −5, 18:3 −11 (CRC Handbook).
- Crossing a bilayer: Lehninger, Figure 11-3 and Walter and Gutknecht, *J. Membr. Biol.* 1986, 90, 207 (order only).
- Lysozyme's two groups, pKa 6.2 and 3.7: Bartik, Redfield and Dobson, *Biophys. J.* 1994, 66, 1180.
- Peptide hydrolysis with and without an enzyme, ATP: Radzicka and Wolfenden, *J. Am. Chem. Soc.* 1996, 118, 6105; Lehninger, Table 13-6.

## Added 2027-01-01: one section and two stages

From `usnco-coverage-and-quest-plan.md` section 4.7. The site has eight sections and 68 stages.

- **Polymers** (station 7, the pleated house) follows *DNA and RNA*. A piece of a chain is drawn with `*` at the ends that go on. The water count is one less than the number of monomers, because one chain is left.
- **Flatten a Sugar** and **The Other Hand of Glucose** are in *Sugars*: Fischer projections, D and L.
- **The boss** now asks *Two Ends Made Alike* in place of *What Breaks a Coil* (`archive/2027-01-01/thornmere-boss-stages/s7-biochem.js`).
- Two practice problems are in the bank.

## Stages

Made from the section files. Molecules are what the stage shows, in SMILES.

### 1. Amino Acids (7)

| # | Title | Idea | Prompt | Molecules | Answer |
| --- | --- | --- | --- | --- | --- |
| 1 | What Makes Them Different | core | Mark every carbon of this amino acid's side chain. | `CC(C)C[C@H](N)C(=O)O` | pick |
| 2 | Side Chains in Water | core | Mark each amino acid whose side chain can form hydrogen bonds with water. | `N[C@@H](CO)C(=O)O`, `N[C@@H](C(C)C)C(=O)O`, `N[C@@H](CC1=CC=CC=C1)C(=O)O`, `N[C@@H](CC(N)=O)C(=O)O` | pick |
| 3 | Only One Mirror Form | core | Which of these amino acids is the mirror form that proteins do not use? | `N[C@@H](CS)C(=O)O`, `N[C@H](C(C)C)C(=O)O`, `N[C@@H](CCSC)C(=O)O` | pick |
| 4 | Three Forms and a Decoy | ph | Three of these are the main form at some pH. Tap those three in order, from low pH to high. | `CC(C)[C@H](N)C(=O)[O-]`, `CC(C)[C@H](N)C(=O)O`, `CC(C)[C@H]([NH3+])C(=O)O`, `CC(C)[C@H]([NH3+])C(=O)[O-]` | rank |
| 5 | A Second Acid | ph | Set a pH at which at least four in five of these molecules have a net charge of $-1$. | `OC(=O)CC[C@H]([NH3+])C(=O)O` | ph |
| 6 | The First Proton to Go | ph | Hydroxide is added slowly to this amino acid. Draw the arrows for the proton that leaves first. | `[NH3+]CCCC[C@H]([NH3+])C(=O)[O-]`, `[OH-]` | arrows |
| 7 | Where the Charges Cancel | ph | Set the pH to the isoelectric point of this amino acid. | `OC(=O)C[C@H]([NH3+])C(=O)O` | ph |

### 2. Peptides and Proteins (10)

| # | Title | Idea | Prompt | Molecules | Answer |
| --- | --- | --- | --- | --- | --- |
| 8 | Joining Two Amino Acids | flatbond | Join these two amino acids. Draw the attack, the loss of sulfur, and the last proton transfer. | `N[C@@H](C)C(=O)SC`, `NCC(=O)[O-]` | arrows |
| 9 | A Bond That Will Not Turn | flatbond | One bond drawn single here hardly turns at all. Draw the arrows that lead to the resonance form explaining it. | `COC(=O)CNC(=O)CC` | arrows |
| 10 | Count the Joins | flatbond | Mark every peptide bond in this chain. | `N[C@@H](C)C(=O)N[C@@H](CC(N)=O)C(=O)N[C@@H](CO)C(=O)NCC(=O)O` | pick |
| 11 | What Holds a Coil | folds | Mark one hydrogen of this alpha helix and the oxygen it is hydrogen-bonded to. | `CC(=O)N[C@@H](C)C(=O)N[C@@H](C)C(=O)N[C@@H](C)C(=O)N[C@@H](C)C(=O)N[C@@H](C)C(=O)NC` | pick |
| 12 | Two Strands Side by Side | folds | Mark every hydrogen that holds these two strands of a beta sheet together. | `CC(=O)N[C@@H](C)C(=O)N[C@@H](C)C(=O)N[C@@H](C)C(=O)NC` | pick |
| 13 | Two Bonds at Once | folds | These are ends of side chains. Which one can hold both oxygens of $\smiles{*C(=O)[O-]}$ with two hydrogen bonds? | `CO`, `CCC(N)=O`, `CCNC(=[NH2+])N`, `CC(C)C` | pick |
| 14 | The Charge of a Chain | ph | Drawn here without charges, the acid has $\mathrm{p}K_a$ 3 and each amine 8 or more. What is the net charge at pH 7? | `N[C@@H](CCCCN)C(=O)N[C@@H](CC(N)=O)C(=O)N[C@@H](CCCCN)C(=O)O` | number |
| 15 | Two Pieces, One Chain | order | Both pieces come from one chain of three amino acids. Mark the free amine that the whole chain has too. | `N[C@@H](C(C)C)C(=O)N[C@@H](CC1=CC=CC=C1)C(=O)O`, `N[C@@H](CO)C(=O)N[C@@H](C(C)C)C(=O)O` | pick |
| 16 | Three Pieces in Order | order | These overlap in one chain of four amino acids. Tap the pieces in order, starting from the chain's free amine. | `N[C@@H](C)C(=O)N[C@@H](CC(=O)O)C(=O)O`, `N[C@@H](CC(=O)O)C(=O)N[C@@H](CCSC)C(=O)O`, `N[C@@H](CC1=CC=CC=C1)C(=O)N[C@@H](C)C(=O)O` | rank |
| 17 | Cut, but Still in One Piece | order | An enzyme cut this chain once, on the acid side of the amino acid with $\smiles{*CCCCN}$. Mark the carbon and nitrogen it parted. | `N[C@@H](CSSC[C@H](NC(=O)[C@H](C)N)C(=O)O)C(=O)NCC(=O)N[C@@H](CCCCN)C(=O)O` | pick |

### 3. Sugars (11)

| # | Title | Idea | Prompt | Molecules | Answer |
| --- | --- | --- | --- | --- | --- |
| 18 | A Sugar Closes Its Ring | ring | Draw the arrows that close this glucose molecule into a ring of six atoms. | `OC[C@@H](O)[C@@H](O)[C@H](O)[C@@H](O)C=O` | arrows |
| 19 | Two Forms of One Ring | ring | These two are anomers of one sugar. In either of them, mark the carbon that was a carbonyl before the ring closed. | `OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@H]1O`, `OC[C@H]1O[C@H](O)[C@H](O)[C@@H](O)[C@H]1O` | pick |
| 20 | The Less Common Anomer | ring | In water, 36% of glucose is this anomer and 64% is the other. Mark the oxygen whose place explains why. | `OC[C@H]1O[C@H](O)[C@H](O)[C@@H](O)[C@@H]1O` | pick |
| 21 | A Ring of Five | ring | This sugar has its carbonyl one place in from the end. Draw the arrows that close it into a ring of five. | `OC[C@@H](O)[C@@H](O)[C@H](O)C(=O)CO` | arrows |
| 22 | Flatten a Sugar | cross | Which Fischer projection shows the sugar that is drawn with wedges? |  | pick |
| 23 | The Other Hand of Glucose | cross | The first drawing is D-glucose. Which one is L-glucose? |  | pick |
| 24 | One Sugar on Another | link | Two sugars are joined here. Mark the glycosidic bond. | `OC[C@H]1O[C@H](O[C@H]2[C@H](O)[C@@H](O)[C@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O` | pick |
| 25 | Straight or Coiled | link | Which of these pairs of sugars would, if the chain went on in the same way, bend into a coil? | `OC[C@H]1O[C@@H](O[C@H]2[C@H](O)[C@@H](O)[C@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O`, `OC[C@H]1O[C@H](O[C@H]2[C@H](O)[C@@H](O)[C@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O`, `OC[C@H]1O[C@@H](O[C@H]2[C@H](O)[C@@H](O)[C@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@H]1O` | pick |
| 26 | The Sugar in a Shell | flatbond | The shells of crabs are chains of this sugar. One bond outside its ring hardly turns. Mark it. | `CC(=O)N[C@@H]1[C@@H](O)[C@H](O)[C@@H](CO)O[C@H]1O` | pick |
| 27 | First Five, Then Six | fast | A sugar reacts with $\ce{CH3OH}$ in acid. Find a temperature at which 80% becomes the ring of six in 12 hours. |  | energy |
| 28 | The Sugar That Cannot Open | ring | Table sugar never reacts in the copper test. Which of these molecules is table sugar? | `[C@@H]1(O[C@@H]([C@@H]([C@@H](O)[C@@H]1O)O)OC[C@@H]1[C@H]([C@@H]([C@H]([C@@H](O1)O)O)O)O)CO`, `C(O)[C@@H]1[C@@H](O)[C@H](O)[C@@H](O)[C@H](O1)O[C@@]1(CO)[C@H]([C@@H]([C@@H](CO)O1)O)O`, `[C@H]1(O)[C@H](O[C@@H]2O[C@@H]([C@H]([C@H](O)[C@H]2O)O)CO)[C@@H](CO)O[C@H]([C@@H]1O)O` | pick |

### 4. Fats and Membranes (10)

| # | Title | Idea | Prompt | Molecules | Answer |
| --- | --- | --- | --- | --- | --- |
| 29 | Taking a Fat Apart | esters | Hydroxide frees all three chains of this triglyceride. Mark every bond that breaks. | `CCCC(=O)OCC(OC(=O)CCC)COC(=O)CCC` | pick |
| 30 | Making Soap | esters | Hydroxide frees the last chain of a fat. Draw the attack, the loss of the leaving group, and the proton transfer. | `CCCC(=O)OCC(O)CO`, `[OH-]` | arrows |
| 31 | Two Bonds Go First | esters | Cold, dilute hydroxide breaks two bonds of this phospholipid and leaves the others for later. Mark the two. | `CCCCC(=O)OC[C@H](COP(=O)([O-])OCC[NH3+])OC(=O)CCCC` | pick |
| 32 | A Sugar on a Fat | link | Green leaves are full of this molecule, with longer chains. Mark its glycosidic bond. | `[C@H](COC(=O)CCC)(OC(CCC)=O)CO[C@H]1[C@H](O)[C@@H](O)[C@@H](O)[C@H](O1)CO` | pick |
| 33 | Where the Chain Bends | pack | Butter contains a little of this acid. Mark the double bond that keeps its neighbors from lying close. | `CCCCCC/C=C/C=C\CCCCCCCC(=O)O` | pick |
| 34 | Still Liquid in the Cold | pack | Each of these acids has 20 carbons. Which one is still a liquid at $-20\ ^\circ\mathrm{C}$? | `CCCCCCCC/C=C\CCCCCCCCCC(=O)O`, `CCCCC/C=C\C/C=C\C/C=C\C/C=C\CCCC(=O)O`, `CCCCCCCCCCCCCCCCCCCC(=O)O` | pick |
| 35 | From Hard Fat to Oil | pack | These four acids all have 18 carbons. Tap them in order, from the highest melting point to the lowest. | `CCCCCCCC/C=C\CCCCCCCC(=O)O`, `CCCCCCCCCCCCCCCCCC(=O)O`, `CCCCC/C=C\C/C=C\CCCCCCCC(=O)O`, `CCCCCCCC/C=C/CCCCCCCC(=O)O` | rank |
| 36 | Lifting Oil Into Water | water | Which of these can surround a drop of oil and keep it spread out in water? | `CCCCCCCCCCCC`, `CCOS(=O)(=O)[O-]`, `CCCCCCCCCCCCOS(=O)(=O)[O-]`, `OCC(O)CO` | pick |
| 37 | The Middle of a Membrane | water | This molecule is part of a bilayer. Mark its two carbons that lie closest to the middle of it. | `CCCCCCCC(=O)OC[C@H](COP(=O)([O-])OCC[N+](C)(C)C)OC(=O)CCCCCCC` | pick |
| 38 | Who Gets Through | water | Tap these molecules in the order in which they would cross the middle of a bilayer, fastest first. | `O[C@@H]1O[C@H](CO)[C@@H](O)[C@H](O)[C@H]1O`, `C1=CC=C2C(=C1)C=CN2`, `O[C@@H]1O[C@H](COP(=O)([O-])[O-])[C@@H](O)[C@H](O)[C@H]1O`, `OCC(O)CO` | rank |

### 5. Enzyme Mechanisms (9)

| # | Title | Idea | Prompt | Molecules | Answer |
| --- | --- | --- | --- | --- | --- |
| 39 | The First Attack | steps | This enzyme cuts proteins. Draw its first step, in which three pairs move and oxygen attacks the amide. | `CC(=O)NC`, `CO`, `CC1=CN=CN1` | arrows |
| 40 | The First Piece Leaves | steps | The enzyme is attached now. Draw the step in which nitrogen leaves and takes a proton with it. | `CCC([O-])(OC)NCC`, `CC1=C[NH+]=CN1` | arrows |
| 41 | Water Frees the Enzyme | steps | An ester still holds the second piece on the enzyme. Water takes it off. Draw both steps. | `CC(C)C(=O)OC`, `O`, `CC1=CN=CN1` | arrows |
| 42 | Put the Steps in Order | steps | Another enzyme cuts $\smiles{CCC(=O)NC}$ with a sulfur of its own. Tap what forms along the way, in order. | `CCC(=O)SC`, `CCC(=O)[O-]`, `CCC([O-])(SC)NC`, `CCC(O)([O-])SC` | rank |
| 43 | Downhill but Slow | fast | Way A is water alone, and way B is an enzyme. Mark the one place whose height explains the enzyme's speed. |  | energy |
| 44 | Carbon Dioxide Falls Off | known | This molecule is held in an active site and loses $\ce{CO2}$. Draw the three arrows. | `CC(=[NH+]C)CC(=O)[O-]` | arrows |
| 45 | The Best pH for an Enzyme | ph | An enzyme in tears works only when one acid holds its proton and the other has lost it. Make 80% of it ready. | `CCC(=O)O`, `CC(=O)O` | ph |
| 46 | Stuck in the Active Site | steps | This is the core of penicillin. An oxygen of a bacterial enzyme opens its strained amide. Draw both steps. | `CC1(C)S[C@@H]2[C@H](NC(C)=O)C(=O)N2[C@H]1C(=O)[O-]`, `C[O-]` | arrows |
| 47 | Four Arrows at Once | known | In one step this ketone gets a C=C bond between two carbons that hold oxygen. Draw all the arrows. | `O=C(CO)COP(=O)([O-])[O-]`, `CC(=O)[O-]`, `CC1=CN=CN1` | arrows |

### 6. DNA and RNA (8)

| # | Title | Idea | Prompt | Molecules | Answer |
| --- | --- | --- | --- | --- | --- |
| 48 | The Sugar in the Middle | chain | Mark every carbon that belongs to the sugar of this nucleotide. | `O=P([O-])([O-])OC[C@H]1O[C@H](C[C@@H]1O)N1C=C(C)C(=O)NC1=O` | pick |
| 49 | One Link Longer | chain | The sugar at the end of a growing DNA chain attacks a nucleotide that carries three phosphates. Draw the arrows. | `CC([O-])C`, `COP(=O)([O-])OP(=O)([O-])OP(=O)([O-])[O-]` | arrows |
| 50 | Where the Carbonyl Was | ring | Before this sugar closed its ring and took on a base, it was an aldehyde. Mark the carbon of that aldehyde. | `OC[C@H]1O[C@H]([C@H](O)[C@@H]1O)N1C=NC2=C1N=CN=C2N` | pick |
| 51 | Why RNA Falls Apart | chain | RNA has one more $\ce{OH}$ than DNA, here without its proton. It cuts its own chain. Draw the arrows. | `[O-][C@@H]1COC[C@@H]1OP(=O)([O-])OC` | arrows |
| 52 | Two Bases Meet | pairs | Mark the hydrogens that hold this base pair together. | `CN1C=NC2=C1N=CN=C2N`, `CN1C=C(C)C(=O)NC1=O` | pick |
| 53 | Three Bonds to a Pair | pairs | Which of the other three bases can hold the labeled one with three hydrogen bonds? | `CN1C=C(C)C(=O)NC1=O`, `CN1C=CC(N)=NC1=O`, `CN1C=NC2=C1N=CN=C2N`, `CN1C=NC2=C1N=C(N)NC2=O` | pick |
| 54 | Why the Store Does Not Leak | fast | Cells store energy in a chain of three phosphates. Water can cut it in two places. Why does it still last? |  | choice |
| 55 | A Letter Changed by Water | pairs | Now and then water turns the $\ce{NH2}$ of $\smiles{CN1C=CC(N)=NC1=O}$ into a C=O. Which base does the changed one pair with? | `CN1C=CC(=O)NC1=O`, `CN1C=NC2=C1N=C(N)NC2=O`, `CN1C=NC2=C1N=CN=C2N`, `CN1C=C(C)C(=O)NC1=O` | pick |

### 7. Polymers (8). Words: monomer, polymer, cross-link

| # | Title | Idea | Question | Form |
| --- | --- | --- | --- | --- |
| 56 | A Chain Grows | joins | Two alkene molecules join this carbocation, one after the other. Draw both steps. | arrows |
| 57 | A Molecule With Two Ends | joins | Warm acid takes out water wherever it can. Which of these makes a long chain with others of its own kind? | pick |
| 58 | Find What It Was Made From | unit | This is a piece of a clear, hard plastic: $\smiles{*CC(C)(C(=O)OC)CC(C)(C(=O)OC)*}$. Draw its monomer. | sketch |
| 59 | Count the Water | joins | All 160 molecules join into one long chain. How many water molecules are given off? | number |
| 60 | Two Monomers, One Thread | unit | This is a piece of a strong thread: $\smiles{*C(=O)CCCCC(=O)NCCCCCCN*}$. Mark the two monomers that lost water to make it. | pick |
| 61 | Which One Stays Soft? | pack | These are pieces of three kinds of the same polymer. Two form crystals. Which one stays soft because its chains cannot lie close together? | pick |
| 62 | A Double Bond Left Over | unit | This is a piece of the rubber in a car tire: $\smiles{*CC=CCCC(C1=CC=CC=C1)CC=CC*}$. Mark its two monomers. | pick |
| 63 | Tie the Chains Together | joins | The alkene $\smiles{C=CC1=CC=CC=C1}$ makes separate chains. A little of one of these turns them into a solid that no liquid dissolves. Which one? | pick |

### 8. The Weaver (5)

| # | Title | Idea | Prompt | Molecules | Answer |
| --- | --- | --- | --- | --- | --- |
| 64 | No Net Charge | ph | Two amino acids are joined here. Set the pH to the isoelectric point of the pair. | `[NH3+]CC(=O)N[C@@H](CCCC[NH3+])C(=O)O` | ph |
| 65 | Two Ends Made Alike | cross | Strong acid and an oxidant turn both ends of a sugar into $\ce{COOH}$. Mark every sugar whose product matches its own mirror image. |  | pick |
| 66 | One Bend in the Chain | link | Three sugars are joined by two glycosidic bonds. Mark the one that bends the chain. | `OC[C@H]1O[C@@H](O[C@H]2[C@H](O)[C@@H](O)[C@@H](O[C@H]3[C@H](O)[C@@H](O)[C@H](O)O[C@@H]3CO)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O` | pick |
| 67 | Cutting the Thread | chain | An enzyme cuts DNA with water and a base. The oxygen opposite the water leaves. Draw the step. | `CCOP(=O)([O-])OC`, `O`, `CC1=CN=CN1` | arrows |
| 68 | The Enzyme That Cleans Soil | known | A side chain of this enzyme takes a poison apart, and hydroxide then frees the enzyme. Draw all three steps. | `CCC(=O)[O-]`, `ClCCCl`, `[OH-]` | arrows |

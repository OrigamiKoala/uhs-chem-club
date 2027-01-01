# Site 5, Rings: stage plan and build record

Brief: `docs/prompts/thornmere-site.md`. Ideas and counts: `docs/plans/thornmere-mega-world.md` section 4. A session that is cut off resumes here.

**What the owner decided for this site (2026-12-23)**

| Question | Decision |
| --- | --- |
| Sites 2 to 4 | Built, or being built, in other checkouts. Site 5 is built on its own, with the shared parts it needs, and joined to them later (see the next section). |
| Look | Photorealistic. That covers the molecules at 3D On and their painted twins at 3D Off. Drawings and graphs stay flat, as in every site. |

## To reconcile with sites 2–4

This branch was cut before sites 2 to 4 were committed. When they arrive, go through these:

1. **Energy panel: two exist.** Site 4 (PR 17, pushed 2026-12-23) has its own `src/learn/chamber/energy.js`, with the same kind name `energy` and the same rate equation. This site's
   is `energy.js` with `energy-panel.js`. Keep site 4's, which has a flask as well, and convert the three places here: the second lead card of `diels-alder` 8, and stages `diels-alder` 9
   and `boss` 5.

   | Here | Site 4 |
   | --- | --- |
   | `hold: 12` | `hours: 12` |
   | `at: 5` (opening temperature) | `temp: 5` |
   | `depth: 20` | `product: -20` |
   | `label` on a path | a drawing under each level: `start: { mols }` and `mols` on each path |
   | `answer: { most, temp, atLeast }` | `ask: 'set'`, `answer: { most, share, temp }` |
   | payload `{ temp }` | payload `{ temp, ran: true }` |
   | `energy:` on a card | `panel: 'energy'` and `energy:` on a card |

   Then move `energy-panel.js` to `archive/`, take out `beside()` in `chamber.js` and the `.ch-energy*` styles that are no longer read, and run the engine checks of both sites on the one that stays.
2. **Shared chamber files changed here:** `shape.js` (`embed` retries until a held chair matches, `turnAt`), `eye.js` (a strip at the right for names), `scene.js` (`with`/`under`/`clear`, columns in `stack`), `site.js`
   and `chamber.js` (`become` steps, `mark` on a card, `energy`), `touch.js` (names beside marked places and beside stacked molecules), `view3d.js` and `view2d.js` (photorealistic materials, light, room), `chamber.css`, `tools/verify-chamber.mjs`,
   `tools/lib/mini-dom.mjs` (cancelling one animation frame no longer cancels them all). New: `ring.js`, `energy.js`, `energy-panel.js`, `gloss.js`.
3. **One line or one entry each, so expect a conflict in every one:** `glossary/thornmere.js` (`S5_TERMS`), `worlds/unit13-organic.js` (site 5 `live`), `bank/unit13.json`, `PRODUCT.md` counts,
   the progress table of the mega-world plan.
4. **Generated files:** take either side, then run `node tools/gen-thornmere-layout.mjs` and `node tools/gen-pixel-maps.mjs thornmere`.
5. **Words used here as already taught.** Site 5 does not explain them, so check each is a term of an earlier site: nucleophile, electrophile, leaving group, carbocation (site 2); alkene,
   ketone, aldehyde, ester, amide, acid chloride, enolate, aldol reaction, oxidation, reduction, hydride (site 3); stereocenter, E and Z, kinetic product, thermodynamic product, epoxide (site 4: all five
   are in PR 17, and none of its 15 terms is also taught here).
6. **Twice-taught words.** The check allows one entry a word. If an earlier site already has `axial`, `diene` or another of the 13 below, drop it from `s5-rings/terms.js`.
7. **Order.** A quest opens when the built one before it is done. While sites 2 to 4 are drafts here, site 5 opens straight after site 1; that ends when they are live.
8. **What a trial merge of PR 17 into this branch reports** (nothing was merged). Conflicts: `bank/unit13.json`, `chamber/chamber.js`, `energy.js`, `eye.js`, `scene.js`, `site.js`, `touch.js`,
   `glossary/thornmere.js`, `tools/lib/mini-dom.mjs`. In all but `energy.js` both sides add to the same place, so keep both. The phone layout of a glass panel is solved twice: `fitPanel` there, `--ch-top` here; keep one.
   Site 4 does not touch `view3d.js`, so the photorealistic view and the charge map fix come over whole. Its panels and turned bonds have not been looked at in the new light.
9. **The Root Rings region** (`docs/prompts/thornmere-map-atv.md`) was built on 2026-12-23, after sites 4 to 6 were joined. Measurements: `docs/plans/thornmere-map.md`.

## Progress

- [x] Baseline `npm run verify`: all pass but `verify:thornmere` cost, `verify:bake` (Thornmere's light bake is older than its scenery) and `verify:docs` (it names previews that are not in git, so they are missing from a fresh clone)
- [x] Chamber: held chairs, two ends met at once, energy panel, chair flip
- [x] Chamber: photorealistic view at 3D On and 3D Off, looked at in headless stills (laptop, phone upright, phone sideways)
- [x] Sections, 57 stages
- [x] Terms (13), practice problems (12)
- [x] Whole site read twice (as a beginner, as a chemist)
- [x] Live, layout, pixel map, docs, full verify

No person has played the site yet.

## What the chamber needs that it does not have

| Addition | Why |
| --- | --- |
| `chairOf`, `placesOf` (`ring.js`) | A ring of six must come out as a chair, in the form the stage asks for, and which places are axial is measured, not typed in. |
| `place: { with, under / clear }` | A diene and a dienophile meet at two ends at once, with a group folded in or pointing out. |
| `{ become: mols }` as a step of `play` | A chair flips: the same bonds, another shape. |
| `mark: [ids]` or `mark: { id: name }` on a lead card | "Axial" is a set of places. The card has to show which, or name them (ortho, meta, para). |
| `energy: {...}`, kind `energy` | Which product is there depends on temperature and time. The student sets the temperature and sees the mixture. |
| A drawn bridge of one carbon keeps a corner (`scene.js` `cornered`) | It settled in line with its neighbors, so the drawing showed a direct bond: another molecule. |
| `stack: 2` | Five rings one under another are too small on a phone. Two columns. |

## The molecules' look

They are drawn plainly, as in site 1. A studio-lit version was built and taken out on the owner's word (2026-12-23); it is in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-23/chamber-studio/`.
Photorealism is asked of the world, not of the molecules.

The old charge map was drawn thousands of times over in every frame: `MarchingCubes` keeps its number of points in `count`, which three's WebGPU renderer (and its WebGL fallback) reads as
a number of copies. The chamber now copies the shape into a plain mesh, and `verify:chamber` checks it. `src/learn/table/kits/mo-3d.js` still has the same fault.

## Numbers and where they come from

- Ring strain 115, 110, 26 and 0 kJ/mol: OpenStax *Organic Chemistry* 4.3. Other books give 114, 110, 25 and 0.
- Nitration rates 25, 1 and 0.033 against benzene: the usual textbook table.
- SO3 on two joined rings, near 80 °C beside the join and 160 °C away from it: US patent 4324742 and textbooks.
- Furan with a maleimide, folded in when cool and pointing out when warm: *Molecules* 2020, 25, 243; *Green Chem.* 2021, 23, 5503.
- The energy graphs' heights are fitted so that the temperatures come out near those reports. They are not measured, so the graphs carry no numbers.

## Added 2027-01-01: one section

From `usnco-coverage-and-quest-plan.md` section 4.7. The site has eight sections and 64 stages.

- **Nitrogen Bases and Extraction** (station 3, the settling tower) follows *Aromatic Rings*, because whether the lone pair belongs to the ring decides how strong the base is.
- **The boss** now asks *Four Nitrogens, One Proton* in place of *Charged Rings* (`archive/2027-01-01/thornmere-boss-stages/s5-rings.js`).
- Two practice problems are in the bank.

## Stages

This table is written from the site's own files. Choice and number together: 6 of 64 (5 choice, 1 number).

### 1. Ring Strain and Chairs (9)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 1 | The Tightest Corner | strain | pick | `C1CC1CC2CCCC2` |
| 2 | One Ring Opens | strain | arrows | `C1CCOC1C2CO2`, `C[S-]` |
| 3 | Four Rings in Order | strain | rank | `C1CCCC1`, `C1CC1`, `C1CCCCC1`, `C1CCC1` |
| 4 | Straight Up and Down | chair | pick | `C1CCOCC1` |
| 5 | After the Flip | chair | pick | `FC1(F)CCCCC1` |
| 6 | Which Chair Has Lower Energy? | crowd | pick | `CC1(F)CCCCC1`, `CC1(F)CCCCC1` |
| 7 | Two Groups on One Side | crowd | pick | `C[C@@H]1CCC[C@H](O)C1`, `C[C@@H]1CCC[C@H](O)C1` |
| 8 | From Drawing to Chair | crowd | pick | `CC(C)(C)[C@@H]1CCC[C@@H](C)C1` |
| 9 | Two Chairs Joined | crowd | pick | `CC1(C)CCC[C@]2(C)CCCC[C@@H]12` |

### 2. Aromatic Rings (8)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 10 | Find the Aromatic Ring | huckel | pick | `C1=CC=CCC1`, `CC1=CC=CC=C1`, `C=CC1=CCCCC1` |
| 11 | A Ring of Eight | huckel | choice | `C1=CC=CC=CC=C1` |
| 12 | A Surprising Acid | huckel | pick | `CC1=CCC=C1` |
| 13 | Losing Bromide | huckel | rank | `C1=CC(Br)CCC1`, `C1=CC(Br)C=C1`, `C1=CC=CC=CC1Br` |
| 14 | One Flat, One Folded | chair | pick | `C1COC(OC1)C2=CC=CC=C2` |
| 15 | Does This Pair Count? | lonering | number | `CC1=CC=CN=C1` |
| 16 | Three Rings with Oxygen | lonering | pick | `C1=COC=CC=C1`, `C1C=COC=C1`, `C1=COC=C1` |
| 17 | Two Nitrogens, One Proton | lonering | arrows | `CC1=CNC=N1`, `[OH3+]` |

### 3. Nitrogen Bases and Extraction (7). Words: phenol, extraction

| # | Title | Idea | Question | Form |
| --- | --- | --- | --- | --- |
| 18 | Three Nitrogens, Three Bases | basic | Rank these three from the strongest base to the weakest. | rank |
| 19 | Nitrogen as Part of a Ring | lonering | Rank these four from the strongest base to the weakest. | rank |
| 20 | Two Nitrogens in One Ring | basic | Acid gives this molecule one proton. Draw the arrows at the nitrogen that is the stronger base. | arrows |
| 21 | One Nitrogen Helps Another | basic | This base is ten thousand times stronger than the same ring alone. Which atom takes the proton? | pick |
| 22 | Two Layers in a Funnel | layers | These four are dissolved in ether and shaken with cold, dilute $\ce{HCl}$ in water. Which one goes into the water? | pick |
| 23 | A Weak Base Is Choosy | layers | $\ce{H2CO3}$ has a $\mathrm{p}K_a$ of 6.4. Mark every molecule that $\ce{HCO3-}$ in water takes out of the ether. | pick |
| 24 | Three Medicines and a Solvent | layers | The ether is shaken with $\ce{HCl}$, then $\ce{HCO3-}$, then $\ce{OH-}$. Tap the molecules in the order they leave. One stays, so tap it last. | rank |

### 4. Substitution on Benzene (8)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 25 | Bromine on Benzene | eas | arrows | `C1=CC=CC=C1`, `Br[Br+][Al-](Br)(Br)Br` |
| 26 | A Nitrogen Electrophile | eas | arrows | `CC1=CC=C(C)C=C1`, `O=[N+]=O`, `O` |
| 27 | What the Ion Becomes | huckel | choice | `[CH+]1C=CC=CC1Cl` |
| 28 | A New Bond to Carbon | eas | arrows | `CC1=CC(C)=CC(C)=C1`, `CC(=O)[Cl+][Al-](Cl)(Cl)Cl` |
| 29 | The Way Back | eas | arrows | `CC1=CC=C(C=C1)S(=O)(=O)[O-]`, `[OH3+]` |
| 30 | Once or Many Times | friedel | rank | `CC(=O)C1=CC=CC=C1`, `C1=CC=CC=C1`, `CC(C)C1=CC=CC=C1` |
| 31 | The Chain Changes First | friedel | arrows | `C1=CC=CC=C1`, `CC(C)C[Cl+][Al-](Cl)(Cl)Cl` |
| 32 | Keep the Chain Straight | friedel | choice | `CCCCC1=CC=CC=C1` |

### 5. Directing Groups (10)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 33 | Where Is It Fastest? | donors | pick | `COC1=CC=CC=C1` |
| 34 | Out of Reach | donors | pick | `CC1=CC=C[CH+]C1Br`, `CC1=CC(Br)[CH+]C=C1`, `CC1=C[CH+]C(Br)C=C1` |
| 35 | Three Rates | donors | rank | `ClC1=CC=CC=C1`, `C1=CC=CC=C1`, `CC1=CC=CC=C1` |
| 36 | The Least Slowed | pullers | pick | `O=[N+]([O-])C1=CC=CC=C1` |
| 37 | Follow the Charge | pullers | arrows | `CC(=O)C1=CC=C[CH+]C1Br` |
| 38 | One Group, Two Rings | pullers | pick | `O=C(OC1=CC=CC=C1)C2=CC=CC=C2` |
| 39 | Two Groups That Agree | order | pick | `CC1=CC=C(C=C1)[N+](=O)[O-]` |
| 40 | Two Groups That Disagree | order | pick | `COC1=CC=C(C)C=C1` |
| 41 | A Route of Three | friedel | rank | `CCCC1=CC(N)=CC=C1`, `CCCC1=CC=CC=C1`, `CCC(=O)C1=CC=CC=C1`, `CCC(=O)C1=CC(=CC=C1)[N+](=O)[O-]` |
| 42 | Keep a Place Free | order | rank | `CC1=CC=CC=C1Br`, `CC1=CC=C(Br)C=C1`, `CC1=CC=C(C=C1Br)S(=O)(=O)O`, `CC1=CC=C(C=C1)S(=O)(=O)O` |

### 6. Closing a Ring (7)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 43 | Which Closes Fastest? | closing | pick | `BrCCC(=O)[O-]`, `BrCCCC(=O)[O-]`, `BrCCCCCCC(=O)[O-]` |
| 44 | Two OH Groups Compete | closing | arrows | `OCCC(O)CCC(O)=[OH+]` |
| 45 | Two Ways to Close | closing | arrows | `NCC(CBr)CCBr` |
| 46 | The One That Stays Open | strain | pick | `NCCCCC(=O)O`, `NCCC(=O)O`, `NCCCC(=O)O` |
| 47 | An Enolate Closes a Ring | ends | arrows | `C=C([O-])CCC(C)=O` |
| 48 | Find the Two Ends | ends | pick | `CC(=O)CCCC=O` |
| 49 | Open Chain to Ring | ends | rank | `CC(=O)C1CCCC1O`, `CC(=O)CCCCC=O`, `CC(=O)CCCCC(=O)O`, `CC(O)CCCCCO` |

### 7. The Diels–Alder Reaction (10)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 50 | Six Atoms, Three Pairs | da | arrows | `C=C(C)C(C)=C`, `C=CC=O` |
| 51 | The Diene That Cannot | da | pick | `C=C1CCCCC1=C`, `C=CC(C)=C`, `C=C1CCCC=C1` |
| 52 | Read It Backward | da | pick | `COC(=O)C1CC2CC1C=C2` |
| 53 | Same Side or Opposite? | kept | choice | `C=CC=C`, `COC(=O)/C=C\C(=O)OC` |
| 54 | Groups on the Diene | kept | choice | `C/C=C/C=C/C`, `COC(=O)C#CC(=O)OC` |
| 55 | Which Diene Was It? | kept | pick | `CC/C=C/C=C/CC`, `CC/C=C/C=C\CC`, `CC/C=C\C=C/CC` |
| 56 | What a Diene Gives Up | lonering | rank | `C1=CNC=C1`, `C1=CCC=C1`, `C1=COC=C1` |
| 57 | Folded In or Out | cold | pick | `O=C1OC(=O)[C@H]2[C@@H]1[C@H]1C[C@@H]2C=C1`, `O=C1OC(=O)[C@@H]2[C@H]1[C@H]1C[C@@H]2C=C1` |
| 58 | Set the Temperature | cold | energy | `CN1C(=O)[C@H]2[C@@H](C1=O)[C@H]1O[C@@H]2C=C1`, `CN1C(=O)[C@@H]2[C@H](C1=O)[C@H]1O[C@@H]2C=C1` |
| 59 | Hot Enough to Come Off | cold | pick | `C1=CC=C2C=CC=CC2=C1` |

### 8. The Knot (5)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 60 | Three Groups, One Chair | crowd | pick | `CC(C)[C@@H]1CC[C@@H](C)C[C@@H]1O` |
| 61 | Four Nitrogens, One Proton | basic | pick |  |
| 62 | Three Groups on One Ring | order | rank | `CC(=O)C1=CC=C(Br)C=C1`, `CC(=O)C1=CC=C(Br)C(=C1)[N+](=O)[O-]`, `CC(=O)C1=CC=CC=C1`, `BrC1=CC=CC=C1` |
| 63 | Two Carbonyls in Reach | ends | arrows | `C=C([O-])CCC(=O)CCCC=O` |
| 64 | Between Cold and Hot | cold | energy | `O=C1NC(=O)[C@H]2[C@@H]1[C@]1(C)O[C@H]2C=C1`, `O=C1NC(=O)[C@@H]2[C@H]1[C@]1(C)O[C@H]2C=C1` |

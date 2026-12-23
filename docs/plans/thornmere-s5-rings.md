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
9. **The Root Rings region** is a separate brief (`docs/prompts/thornmere-map-atv.md`) and is not built. The site's stations are reached from the world's quest list.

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

## The photorealistic view

At 3D On (`view3d.js`) the model is glossy plastic balls with worn patches, satin steel rods, and a gel for the charge map, on a dark paper sweep. A small studio of four soft
boxes is blurred once into an environment map, so each highlight is the shape of a lamp, and one key light throws the model's shadow. Phones and machines without shadows keep the
reflections and lose the shadow and the lacquer. At 3D Off (`gloss.js`) the same four lamps are worked out pixel by pixel for one ball of each element, along a rod, and over
the gel. Skeletal drawings and graphs stay flat.

The old charge map was drawn thousands of times over in every frame: `MarchingCubes` keeps its number of points in `count`, which three's WebGPU renderer (and its WebGL fallback) reads as
a number of copies. The chamber now copies the shape into a plain mesh, and `verify:chamber` checks it. `src/learn/table/kits/mo-3d.js` still has the same fault.

## Numbers and where they come from

- Ring strain 115, 110, 26 and 0 kJ/mol: OpenStax *Organic Chemistry* 4.3. Other books give 114, 110, 25 and 0.
- Nitration rates 25, 1 and 0.033 against benzene: the usual textbook table.
- SO3 on two joined rings, near 80 °C beside the join and 160 °C away from it: US patent 4324742 and textbooks.
- Furan with a maleimide, folded in when cool and pointing out when warm: *Molecules* 2020, 25, 243; *Green Chem.* 2021, 23, 5503.
- The energy graphs' heights are fitted so that the temperatures come out near those reports. They are not measured, so the graphs carry no numbers.

## Stages

This table is written from the site's own files. Choice and number together: 7 of 57.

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

### 3. Substitution on Benzene (8)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 18 | Bromine on Benzene | eas | arrows | `C1=CC=CC=C1`, `Br[Br+][Al-](Br)(Br)Br` |
| 19 | A Nitrogen Electrophile | eas | arrows | `CC1=CC=C(C)C=C1`, `O=[N+]=O`, `O` |
| 20 | What the Ion Becomes | huckel | choice | `[CH+]1C=CC=CC1Cl` |
| 21 | A New Bond to Carbon | eas | arrows | `CC1=CC(C)=CC(C)=C1`, `CC(=O)[Cl+][Al-](Cl)(Cl)Cl` |
| 22 | The Way Back | eas | arrows | `CC1=CC=C(C=C1)S(=O)(=O)[O-]`, `[OH3+]` |
| 23 | Once or Many Times | friedel | rank | `CC(=O)C1=CC=CC=C1`, `C1=CC=CC=C1`, `CC(C)C1=CC=CC=C1` |
| 24 | The Chain Changes First | friedel | arrows | `C1=CC=CC=C1`, `CC(C)C[Cl+][Al-](Cl)(Cl)Cl` |
| 25 | Keep the Chain Straight | friedel | choice | `CCCCC1=CC=CC=C1` |

### 4. Directing Groups (10)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 26 | Where Is It Fastest? | donors | pick | `COC1=CC=CC=C1` |
| 27 | Out of Reach | donors | pick | `CC1=CC=C[CH+]C1Br`, `CC1=CC(Br)[CH+]C=C1`, `CC1=C[CH+]C(Br)C=C1` |
| 28 | Three Rates | donors | rank | `ClC1=CC=CC=C1`, `C1=CC=CC=C1`, `CC1=CC=CC=C1` |
| 29 | The Least Slowed | pullers | pick | `O=[N+]([O-])C1=CC=CC=C1` |
| 30 | Follow the Charge | pullers | arrows | `CC(=O)C1=CC=C[CH+]C1Br` |
| 31 | One Group, Two Rings | pullers | pick | `O=C(OC1=CC=CC=C1)C2=CC=CC=C2` |
| 32 | Two Groups That Agree | order | pick | `CC1=CC=C(C=C1)[N+](=O)[O-]` |
| 33 | Two Groups That Disagree | order | pick | `COC1=CC=C(C)C=C1` |
| 34 | A Route of Three | friedel | rank | `CCCC1=CC(N)=CC=C1`, `CCCC1=CC=CC=C1`, `CCC(=O)C1=CC=CC=C1`, `CCC(=O)C1=CC(=CC=C1)[N+](=O)[O-]` |
| 35 | Keep a Place Free | order | rank | `CC1=CC=CC=C1Br`, `CC1=CC=C(Br)C=C1`, `CC1=CC=C(C=C1Br)S(=O)(=O)O`, `CC1=CC=C(C=C1)S(=O)(=O)O` |

### 5. Closing a Ring (7)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 36 | Which Closes Fastest? | closing | pick | `BrCCC(=O)[O-]`, `BrCCCC(=O)[O-]`, `BrCCCCCCC(=O)[O-]` |
| 37 | Two OH Groups Compete | closing | arrows | `OCCC(O)CCC(O)=[OH+]` |
| 38 | Two Ways to Close | closing | arrows | `NCC(CBr)CCBr` |
| 39 | The One That Stays Open | strain | pick | `NCCCCC(=O)O`, `NCCC(=O)O`, `NCCCC(=O)O` |
| 40 | An Enolate Closes a Ring | ends | arrows | `C=C([O-])CCC(C)=O` |
| 41 | Find the Two Ends | ends | pick | `CC(=O)CCCC=O` |
| 42 | Open Chain to Ring | ends | rank | `CC(=O)C1CCCC1O`, `CC(=O)CCCCC=O`, `CC(=O)CCCCC(=O)O`, `CC(O)CCCCCO` |

### 6. The Diels–Alder Reaction (10)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 43 | Six Atoms, Three Pairs | da | arrows | `C=C(C)C(C)=C`, `C=CC=O` |
| 44 | The Diene That Cannot | da | pick | `C=C1CCCCC1=C`, `C=CC(C)=C`, `C=C1CCCC=C1` |
| 45 | Read It Backward | da | pick | `COC(=O)C1CC2CC1C=C2` |
| 46 | Same Side or Opposite? | kept | choice | `C=CC=C`, `COC(=O)/C=C\C(=O)OC` |
| 47 | Groups on the Diene | kept | choice | `C/C=C/C=C/C`, `COC(=O)C#CC(=O)OC` |
| 48 | Which Diene Was It? | kept | pick | `CC/C=C/C=C/CC`, `CC/C=C/C=C\CC`, `CC/C=C\C=C/CC` |
| 49 | What a Diene Gives Up | lonering | rank | `C1=CNC=C1`, `C1=CCC=C1`, `C1=COC=C1` |
| 50 | Folded In or Out | cold | pick | `O=C1OC(=O)[C@H]2[C@@H]1[C@H]1C[C@@H]2C=C1`, `O=C1OC(=O)[C@@H]2[C@H]1[C@H]1C[C@@H]2C=C1` |
| 51 | Set the Temperature | cold | energy | `CN1C(=O)[C@H]2[C@@H](C1=O)[C@H]1O[C@@H]2C=C1`, `CN1C(=O)[C@@H]2[C@H](C1=O)[C@H]1O[C@@H]2C=C1` |
| 52 | Hot Enough to Come Off | cold | pick | `C1=CC=C2C=CC=CC2=C1` |

### 7. The Knot (5)

| # | Title | Idea | Kind | Molecules |
| --- | --- | --- | --- | --- |
| 53 | Three Groups, One Chair | crowd | pick | `CC(C)[C@@H]1CC[C@@H](C)C[C@@H]1O` |
| 54 | Charged Rings | huckel | pick | `C1=C[CH+]1`, `C1=C[CH+]C=C1`, `C1=CC=C[CH+]C=C1`, `C1=CC=C[CH-]C=C1`, `[CH-]1C=CC=C[CH-]C=C1` |
| 55 | Three Groups on One Ring | order | rank | `CC(=O)C1=CC=C(Br)C=C1`, `CC(=O)C1=CC=C(Br)C(=C1)[N+](=O)[O-]`, `CC(=O)C1=CC=CC=C1`, `BrC1=CC=CC=C1` |
| 56 | Two Carbonyls in Reach | ends | arrows | `C=C([O-])CCC(=O)CCCC=O` |
| 57 | Between Cold and Hot | cold | energy | `O=C1NC(=O)[C@H]2[C@@H]1[C@]1(C)O[C@H]2C=C1`, `O=C1NC(=O)[C@@H]2[C@H]1[C@]1(C)O[C@H]2C=C1` |

# Visual audit: what a student still has to picture (2026-12-08)

Every bench stage in the fourteen Learn worlds was read in play order: prompt, briefing, the instruments on the table, the hints, the reward card and any reward model or debrief animation. Each instrument's painter was then checked to see what it actually draws. A stage is listed here when its question depends on something happening at the particle scale (atoms moving, colliding, bonding, gaining or losing electrons, spreading out, sharing charge) and nothing on the bench or in its explainer shows it. The student either reads the mechanism in words or has to picture it.

Two limits, as agreed with the owner:

- **Boss phases and practice banks are out of scope.** They are review, and picturing the mechanism there is intended.
- **Pure arithmetic stays as it is.** A typed stage is listed only when the reasoning depends on a picture of what the numbers mean, and the bench does not draw it. An example is the number of particles in a drum. The goal is the microscopic scene behind the result, not the result itself (atoms colliding, not the explosion).

Reading aid used: `node tools/teaching-report.mjs <unit> --read`, plus a variant that also prints each stage's fixture kinds, reward model, `onClear` and briefing picture (`briefing.see`, `src/learn/concepts/`).

A stage whose briefing picture shows its mechanism counts as covered, even when the picture uses a neighbouring case. Five stages were dropped from the first draft for this reason, after the briefing pictures landed on `3d`:

- Tallow `q2-core` 6 (`electron-transfer`, which also covers the same partner test in `q3-catalogue` 4)
- Tallow `q6-weigh` 4 (`moles-scoops`)
- Tallow `q6-weigh` 7 (`empirical-ratio`, building on `mole-batch` in stage 3)
- Verdigris `q1-handover` 4 (`hydronium`, which shows the acid becoming its conjugate base)

One more was dropped while building: Tallow `q4-ledger` 3. Its specimens already draw both chlorine isotopes with the same shells, and the partner test would print the same "gains an electron" result for sulfur as for chlorine. That would answer the wrong question.

Mirrowen `q2-grip` 9 was dropped as well. Each region card already names its atom groups (N–H···O, –OH, –CH₃), and drawing the contact between them, as the audit proposed, would draw the tray's name: a dashed hydrogen bond is the answer.

Teeter `q8-free` 4 was dropped. It asks which of three salts dissolves; a particle view of each salt in water would show which one dissolves, which is the answer. The bars are the evidence, and stage 5's beaker shows the particles of a salt dissolving right after.

Lanternfall `q9-absorb` 7 was dropped too. It asks only which band each recorded wavelength falls in, read against the visible-light scale. The motion each band causes plays on stage 6's bench immediately before it.

Lodestone `q5-colour` 8 was dropped. A gap view per drum, drawn to the height of the photon each absorbs, would draw the answer: the stage asks which drum has the wider gap. The photon lifting an electron across the gap already plays on stage 3's bench (the `dsplit` ruler) and on stage 7's vial ladder.

## Worlds with no gaps

| World | Why it passes |
| --- | --- |
| Brinewire (`unit10`) | Every stage carries the `cellscene` particle Model (electrons, ions, plating, bridge ions). |
| Cinder Halo (`unit14`) | The counter draws each radiation track: its bend between the plates, where it stops in a shield, and the ion trail it leaves. Decays are shown on `nnuc` and cell damage on `ntissue`. |

Bellows, Ember Reach, Teeter, Quicklight, Lodestone and Thornmere are almost all covered: their vessels, cylinders, phase cards, collision views and electron views draw the particles. Their few gaps are listed below.

## The gaps, by world

Each row gives the stage, what the student has to picture, what the bench shows now, and the visual to build. **P1** marks a stage whose question cannot be reasoned out without the missing picture. **P2** marks a stage where the picture is described in words or can be pieced together from another stage.

### Tallow (`unit01`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q3-catalogue` 7 *Estimating From Neighbours* | Atoms growing by one shell down Group 1 | Cards and a number dial | Lithium and sodium drawn to scale with their shells, and a potassium outline that grows with the dial, its fourth shell drawn | P1 |
| `q6-weigh` 5 *Which Drum Holds the Most* | Many light atoms or few heavy ones | A scale that reads mass only | Scoops on the scale: the drum on the pan is shared out one mole to a scoop, every full scoop holding the same heap of atoms, each scoop's mass printed under it | P1 |

### Lanternfall (`unit02`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q6-filling` 8–9 *Chromium's / Copper's Exception* | Why 4s¹ 3d⁵ and 4s¹ 3d¹⁰ are lower in energy | Arrow boxes only, no Energy test (the energy ladder puts 4s below 3d for every atom, so it cannot show the exception) | An exchange-pair counter beside the boxes that links every pair of same-spin d electrons and counts them, for the aufbau and the actual configuration side by side. Labelled as a simplification and marked beyond AP | P2 |
| `q7-pes` 6–7 *Counting Outer Electrons / Group From IE* | Which shell each removed electron comes from | Plaque and bars | A shell diagram linked to the bars: reading bar n strips the nth electron from the drawn atom, and the jump lands on the first core electron | P1 |
| `q8-trends` 5 *Removing an Electron* | How strongly each outer electron is pulled, and from how far | Scale atom cards, no instrument | The Electron Remover strip on the table, so each removal is drawn and its cost read | P1 |

### Ligar (`unit03`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q2-lattice` 4 *What Breaks When It Melts* | Which links come apart in each solid | Slab pictures, no hotplate | A hotplate on the table: melting each block shows which links break (between molecules only, or bonds everywhere) | P1 |
| `q7-polarity` 1 *How Evenly Is It Shared* | Where the shared pair sits | Cards print electronegativity numbers | The shared pair drawn on each card at the position set by the electronegativity difference: centred for H₂, shifted for HBr and HCl, moved across with charges shown for KF | P1 |

### Bellows (`unit04`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q4-mixtures` 5 *Moles, Not Mass* | The number of particles in each tank | Tank discs with gauges | A particle window on each tank face, with dot count in proportion to moles | P1 |
| `q4-mixtures` 6 *Gas Over Water* | Water vapour mixed into the collected gas | A blue water band | Vapour particles leaving the water surface and mixing with the gas, in a share that matches 24 of 752 mmHg | P2 |

### Ember Reach (`unit05`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q2-calorimetry` 6–7 *Heat With No Rise / Ice to Steam* | Where the heat goes on the flat parts of the curve | The curve only | A particle window synced to the burner dial: vibrating lattice, then lattice breaking up on the flat, then liquid, then particles flying apart on the second flat | P1 |
| `q3-enthalpy` 6 *Ten Grams Each* | 10 g of hydrogen as far more molecules than 10 g of methane | Charges in a cup | Each fuel charge shows its 10 g as a count of molecules in mole batches | P2 |
| `q6-entropy` 3 *Scaling Up to the Real World* | The distribution narrowing as particles are added | A plaque | The two-box chamber with a particle-count dial (4, 10, 20, 100) building its own bar chart | P1 |
| `q6-entropy` 7 *Absolute Zero and the Third Law* | A perfect crystal with one arrangement | Note cards only | A crystal cooled by a dial to 0 K: vibration stops and the arrangement count reads W = 1 | P1 |

### Mirrowen (`unit06`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q2-grip` 9 *Attractions in Biomolecules* | The contacts holding each region together | Note cards only | Region cards drawn as fragments with their contact drawn: a dashed N–H···O hydrogen bond, or packed nonpolar chains | P2 |
| `q3-boil` 6 *Why Boiling Point Drops* | A bubble inside the liquid against outside pressure | Note cards only | A flask cut-away: a vapour bubble in the liquid, vapour molecules pushing out and air molecules hitting the surface; dials for outside pressure (101 / 65 kPa) and temperature; the bubble survives only when its push matches the outside | P1 |
| `q4-solids` 4 *Why Glass Softens Gradually* | All crystal links giving way at once, and glass links one by one | Note cards only | Quartz (regular) beside glass (irregular), warmed by one dial: every quartz link lets go at one temperature, glass links over a range | P1 |
| `q4-solids` 6–7 *Refreshers* | The particle reason behind each solid's behaviour | Note cards only | Each reason card carries its particle picture, animated from the bonds kit's `planSlab`: free electrons drifting, ions freed on melting, layers sliding, like charges meeting | P2 |

### Kettle (`unit07`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q6-stoich` 10 *Run the Furnace* | Why less iron came out than predicted | Furnace and balance; the reason is stated | The furnace particle view leaves some Fe₂O₃ units unreacted and carries some iron off into the slag, counted against the 55.8 g | P1 |
| `q6-stoich` 12–13 *Purity* | The 100 g sample as CaCO₃ units among impurity | Plaque only | The 100 g sample drawn as CaCO₃ formula units (calcium ringed) among impurity grains, and the calcium mass traced back to CaCO₃ units | P2 |
| `q7-titrate` 2 *Indicators and the Burette* | Indicator molecules in the flask and their colour switch (owner feedback 2026-12-08) | Dropping the indicator shows nothing | Indicator molecules appear in the particle view and switch to the pink form once OH⁻ is in excess | P1 |

### Teeter (`unit08`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q8-free` 4–5 *Salts in Water / A Cold Pack* | Ions leaving the lattice (water cools) and spreading out (more arrangements) | Two bars, ΔH and TΔS | A beaker particle view beside the bars: ions break off the lattice while the water particles slow, then spread among the water | P1 |

### Verdigris (`unit09`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q1-handover` 6 *Ions in Pure Water* | Two water molecules swapping a proton | Expression board only | A water window where, now and then, one water passes a proton to another; H₃O⁺ and OH⁻ always appear together, with the scale stated | P1 |
| `q2-scale` 6, 8 *Diluting Again / Warming the Water* | Water's own H₃O⁺ beside the acid's | The flask never draws water's ions | A magnifier with a stated scale (each sphere is N units): H₃O⁺ from water and from acid in two tints. At 10⁻⁹ M the water's own dominate; when warmed, more pairs come apart, always equal | P1 |
| `q4-structure` 2–7 *Proton race* | How the conjugate base holds its − charge | Cards print structure facts | Conjugate-base cards draw the charge as a density cloud: spread out on Br⁻ and tight on F⁻, pulled toward extra oxygens, shared over two oxygens in a carboxylate | P1 |
| `q5-salts` 3–5 *Salt hydrolysis* | Acetate or NH₄⁺ taking or giving a proton with water | Windows of 100 or 200 units cannot show a 10⁻⁵ share | A hydrolysis lens: one ion among water molecules, an animated proton transfer, and the share stated ("about 1 in N at any moment") | P1 |

### Quicklight (`unit11`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q5-steps` 2 *Spotting the Intermediate* | NO₃ forming in step 1 and being used in step 2 | Plaque only | A two-step collision viewer: NO₂ + NO₂ → NO₃ + NO, then NO₃ + CO → NO₂ + CO₂, with NO₃ ringed for as long as it exists | P1 |
| `q6-shortcut` 4 *Catalyst vs Intermediate* | Cl going in and coming out, ClO appearing and vanishing | Plaque only | The same viewer: Cl + O₃ → ClO + O₂, then ClO + O → Cl + O₂, with Cl ringed in and out and ClO ringed while it exists | P1 |

### Lodestone (`unit12`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q2-charges` 4 *Mn²⁺ and Fe²⁺* | Fe²⁺'s sixth d electron paired and pushed by its partner | Ionization-energy strips only | d-orbital ladders for Mn²⁺ (d⁵) and Fe²⁺ (d⁶) beside the strips, with the paired electron marked and the next electron to go lit | P1 |
| `q5-colour` 8 *Two Cobalt Drums* | A photon lifting an electron across the gap | Colour wheel and plaque | A gap view per drum: a photon of the absorbed colour lifts a d electron across a gap of matching height | P2 |

### Thornmere (`unit13`)

| Stage | Must picture | Bench now | Visual to build | P |
| --- | --- | --- | --- | --- |
| `q3-isomers` 3 *The Compact One* | How few contacts the compact isomer makes | No card for 2,2-dimethylpropane | A view-only card that loads the Heat test window and draws its two molecules and their contacts, with no boiling reading | P2 |

## Totals

44 stages in 30 rows across 12 worlds: 33 P1 and 11 P2, counting each stage of a combined row. Build order: world by world, P1 first, with `verify` for each world and `npm run build` before every commit.

## Progress

| World | Built |
| --- | --- |
| Lanternfall | `q8-trends` 5: the pull gauge with a pull picture (`trends` kit `spring`, `show.tug`), the nucleus and the outermost electron at its measured distance joined by one line per unit of charge felt; no energy is printed. In 3D, balls and rods with the electron swinging on its arc. `q7-pes` 6–7: drawing the stage's own atom would print the answer, so the bench gains sodium for comparison (`pes` kit `peel`). A "Removed" dial takes its electrons off one at a time, and each line gives the cost and the shell it came from; in 3D the shells are rings round a nucleus and each electron flies off as it is removed. The briefing also shows the same case as a Tour-card explainer (`successive-ie`). `q6-filling` 8–9: the same-spin pair panel (`shells` kit `pairs`) mirrors the rack's 3d row and links and counts every same-spin pair, stated as simplified and beyond AP; in 3D, spinning electron balls under arches. |
| Bellows | `q4-mixtures` 5: drawing particle counts on the tanks would print the order, so the bench shows the mechanism on a neighbouring case instead (`gas` kit `hits`). Neon and krypton chambers hold the same number of particles at the same temperature, and bars show hits on the wall, push per hit and the equal pressure; in 3D, glass boxes with the particles flying in them. A leak was fixed on the way: a tank with `noGauge` still drew its pressure arc. `q4-mixtures` 6: the jar over water draws a 32-particle crowd in which water vapour takes its share (1 of 32, as 24 of 752 mmHg), above a water layer; in 3D, the water is a translucent layer in the barrel and the vapour flies as H₂O molecules among the N₂. |
| Ligar | `q2-lattice` 4: the hotplate added. Melting a block draws what came apart, flat and in 3D, where the melt is see-through and holds its particles: whole molecules tumbling (molecular), single atoms (network), ions with electrons (metal), free ions (salt). `q7-polarity` 1: molecule cards show the shared pair on the bond, as far toward one atom as Pauling's estimate of its share; in 3D, two electron balls trembling on the bond rod. |
| Ember Reach | `q2-calorimetry` 6–7: already covered by the heating-curve chamber built after the audit (`heat` kit `curve`, `buildCurveChamber3d`), which shows the lattice shaking, breaking up on the flat, flowing, and flying apart on the second flat, all following the burner. `q3-enthalpy` 6: each fuel sample carries its 10 g as batch dots, one per ¼ mol, with a key plaque; in 3D, trembling balls on the sample's lid. `q6-entropy` 3: the spread box (`heat` kit `spread`, `heat-entropy.js`) holds 4, 10, 20 or 200 particles drifting at random past a halfway mark, beside a trace of the share on the left over 12 s, which swings wide for 4 and hugs half for 200. The motion is stated as slowed. In 3D, a glass box of balls, with the trace lying on the plate from the same clock. `q6-entropy` 7: a crystal cooled by a dial from 300 K to 0 K (`heat` kit `freeze`). Each atom shakes about its marked site within a ring that shrinks as the square root of T, and every atom is still at 0 K. The bench states that a real crystal keeps a zero-point quiver. No arrangement count is printed (the audit's "W = 1" would give the answer). In 3D, a three-layer lattice of atoms in translucent shells. |
| Mirrowen | `q3-boil` 6: a cut-away of heated water (`matter` kit `bubble`, `matter-bubble.js`) with dials for the outside air (101 or 65 kPa) and the water temperature. A vapour pocket opens in the water, its molecules flying inside, while air molecules strike the surface above. Bars compare the push out (the water's vapour pressure, from `vaporPressure`) with the push in. The bubble grows and rises only when the first matches the second; otherwise it is crushed shut. In 3D, a glass tank with translucent water, molecule balls, a bubble shell, and air balls above. `q4-solids` 4: quartz and glass side by side (`matter` kit `soften`), the same Si–O–Si links on a regular grid and on an irregular one, warmed by one dial. Each link lets go at a temperature worked out from its own strain, so quartz's 33 links hold until 1713 °C and then all go together, while glass loses them gradually (27, 18, 11, 5, 0). The bench says this is simplified. In 3D, silicon balls with oxygen-centred rods on two plates. `q4-solids` 6–7: reason cards (`reason` piece, `matter-reasons.js`) carry their particle picture above the words: an electron sea, ions locked and then freed, bound molecules, layers sliding, a shifted layer repelling, a bonded network, and loose molecules. No solid type is named. In 3D, balls and rods standing on the card. |
| Kettle | `q6-stoich` 10: the furnace panel (`pot` kit `reactor`, `yieldView`, `pot-yield.js`) shows the ore as ten Fe₂O₃ units. Before the run they are intact. After it, the oxygen leaves as CO₂ and as many iron atoms reach the jar as the measured yield keeps (12 of 20). The rest are lost, drawn split evenly between unreacted ore units and iron in the slag; the bench says that only the size of the loss is measured. In 3D, iron and oxygen balls on the panel, with a slag slab. `q6-stoich` 12–13: a lens of limestone (`pot` kit `grains`) with CaCO₃ units, each calcium ringed, tumbling among impurity grains that hold none, beside a bar of one unit's mass (Ca 40.1 u of 100.1 u). The handful's share is stated not to be the sample's, so it cannot give the answer. In 3D, balls, dodecahedral grains and amber rings. `q7-titrate` 2: a lens on the flask (`pot` kit `indlens`) shows H₃O⁺ and spare OH⁻ to the flask's own amounts, and indicator molecules with their H. Each OH⁻ dripped in meets an H₃O⁺ while any is left; after that it takes the indicator's H, and In⁻ turns pink, following the planner's colour word. The bench says the indicator is drawn larger and in greater numbers than the trace a real flask holds. In 3D, balls in a glass box. |
| Teeter | `q8-free` 5: the cold-pack beaker's crystals and ions now come from one pure function (`packScene`). At 3D On they stand in a real glass beaker of translucent water (`pans-pack-3d.js`): blocks of salt on the floor go into the water as ions over the same 2.2 s the thermometer takes, slowing as it cools. Before this, the 3D view was spheres recorded off the flat drawing, which the plate also still drew. `verify:visuals` gained `later`, to look at a picture once its key has played. |
| Verdigris | `q1-handover` 6: a water close-up under the expression board (`ph` kit `phpairs`, `mode: 'swap'`, `ph-pairs.js`). Forty waters jiggle, and now and then one hands a proton, drawn in flight, to its neighbour; on landing the pair is H₃O⁺ and OH⁻ at once, and a count under the window always reads equal numbers of each. The bench states the view is sped up and crowded, and that really 1 molecule in 5.6 × 10⁸ is H₃O⁺ at 25 °C. `q2-scale` 6 and 8: an ions close-up (`mode: 'count'`) follows the flask's dilutions or temperature dial at a stated scale (one sphere = 1 × 10⁻⁸ mol/L, water molecules not drawn), with the acid's H₃O⁺ and water's own H₃O⁺ in two tints beside the OH⁻. At 10⁻⁸ M HCl it shows 1 acid sphere against 10 of water's; warming takes water's pairs from 10 to 23, still equal. `q4-structure` 2–7: the acid cards already drew the base's charge as a shade; at 3D On the shade now stands up off the card as a see-through cloud round balls for the atoms (`engine/conjbase-3d.js`), small and dense on F⁻, wide and thin on Br⁻, shared over both oxygens of a carboxylate, swelling slowly. `q5-salts` 3–5: a salt-ion close-up (`phhydro`, `ph-hydro.js`): acetate or fluoride takes a proton from a neighbouring water (leaving OH⁻), ammonium gives one (making H₃O⁺), and a spectator ion (Na⁺ or Cl⁻) never does. The bench gives the real share from the planner's pH (1 acetate in 9,500 at 0.050 M). Stage 5 shows sodium fluoride, a flask the meter already reads, so the two unmetered salts are left to reason. Every view stands in the ph kit's 3D glass as real molecules (H₂O, H₃O⁺, OH⁻, CH₃COO⁻, NH₄⁺ and the rest). On the way, `verify:visuals` stopped its stand-in canvas from answering the `__ball` recording hook, which had hidden every ph painter's spheres from the check. |
| Quicklight | `q5-steps` 2 and `q6-shortcut` 4: a step viewer under the plaque (`rate` kit `stepview`, `rate-steps.js`) plays each two-step mechanism as collisions on a 12 s loop. The particles of step 1 meet, and one atom moves across, its old and new bonds dashed while it moves. The products part, the particle step 2 needs comes in, and an atom moves again; the step being played is lit in the list above. Bonds and formula labels are worked out from which atoms are joined at each moment, so NO₃ (or ClO) is labelled exactly while it exists and Cl is seen going in and coming back out. Nothing is ringed or named as intermediate or catalyst, the audit's rings were dropped because they would print the answer. In 3D, balls and rods standing on the window, with the formula labels as small plates that travel with their molecules. |
| Lodestone | `q2-charges` 4: the two ionization strips (`iestrip`, `pairs`) mark the 3d orbital that gives up the next electron (its box lit amber) and draw a pair in one orbital trembling apart, pushed by each other. At 3D On the five 3d orbitals stand over the strip as see-through lobes. Each electron is a ball with a cone for its spin, a lone electron drifts in its lobe, the pair is pushed apart, the next to go carries an amber ring, and the electron that "Remove an Electron" takes rises out of its lobe and away (`lode-pairs-3d.js`). Before this the whole strip was a flat screen at 3D On; the bars and words stay on it. `verify:visuals` gained `notation`, for a flat picture drawn in lines (orbital boxes and arrows) rather than circles. |
| Thornmere | `q3-isomers` 3: the heat test already shows the two molecules of any loaded card and their contacts before it is heated. That includes 2,2-dimethylpropane, which the bench refuses to heat, so the audit's view-only card was already there and no boiling reading is given. What was missing was 3D: the window was a flat screen. Now the two molecules stand up as balls in each atom's colour, with the contacts as thin rods (amber for a hydrogen bond), laid out by the same function as the flat window (`heatLayout`). They tremble at rest, shake harder as the sample heats, and part when it boils (`thorn-heat-3d.js`). This serves every heat-test bench. |
| Tallow | `q3-catalogue` 7: Group 1 atoms to one scale (`cards` kit `sizes`); flat circles with shell rings, 3D glass spheres with an electron circling each shell, amber wire guess that follows the dial. `q6-weigh` 5: scale scoops (`mass` kit `scale`, `scoops: true`); 3D steel bowls of trembling atoms. Explainers already in the briefings (`atomic-radius`, `moles-scoops`). |

## Verdigris "why" pass (2026-12-09)

Owner feedback: the Learn worlds introduce phenomena without letting the student see, at the particle scale, why they happen. Text that states the reason is a textbook, not a bench. Verdigris was audited again, stage by stage (boss phases out of scope, as above), with a stricter question than the first pass: not only "can the stage be solved without the picture?", but also "is every phenomenon the stage shows also shown happening, particle by particle?" Predict stages show nothing to explain and are not listed.

| Stage | Phenomenon | Mechanism on the bench | Status |
| --- | --- | --- | --- |
| `q1-handover` 1, 3, 5 | HCl gives water a proton; ammonia takes one from water; water does both | Pour window: the white hydrogen is followed onto its new particle | Covered |
| `q1-handover` 4 | Conjugate pairs differ by one proton | Briefing picture `hydronium` | Covered |
| `q1-handover` 6 | Kw | Water close-up (`phpairs` swap, 12-08) | Covered |
| `q1-handover` 7 | Lewis acid and base | Pour window, lone pair marked gold and followed | Covered |
| `q2-scale` 1 | Tenfold dilution raises the pH by 1 | H₃O⁺ in a fixed sample, 1000 then 100 then 10 | Covered |
| `q2-scale` 5 | Ba(OH)₂ gives two OH⁻ | Window draws Ba²⁺ with its two OH⁻ | Covered |
| `q2-scale` 6, 8 | Dilution limit; warm water still neutral | Ions close-up (12-08) | Covered |
| `q2-scale` 2–4, 9 | Logs and powers of ten | Arithmetic on readings | Not a mechanism |
| `q3-weak` 2, 4, 7 | Weak acids and bases ionize only in part; the share is steady | Flask windows trade protons all the time at a steady count (`phmotion.js` `windowAt`) | Covered |
| **`q3-weak` 6** | **Diluting raises the share ionized** | Was: the count rises, with no cause shown | **Built: meeting close-up** |
| `q3-weak` 3, 5, 8 | Percent, pH from Ka, Ka × Kb | Arithmetic | Not a mechanism |
| `q4-structure` 2–7 | Structure sets acid strength | Proton race and conjugate-base clouds (12-08) | Covered |
| **`q5-salts` 1, 3, 4** | **Neutralization** | Was: units turn from grey to green as "used up" | **Built: reaction close-up** |
| `q5-salts` 3–5 | Salt hydrolysis | Salt-ion close-up (12-08) | Covered |
| `q5-salts` 6, 7 | Leftover acid; salt pH from Kb | Arithmetic on the flask's own counts | Not a mechanism |
| **`q6-titrate` 1, 3, 4** | **The steep jump at equivalence; weak acid above 7; pH = pKa half way** | Was: 24 dots in the flask in the ratio the pH gives, with no reaction shown | **Built: flask close-up** |
| **`q6-titrate` 5** | **An indicator changes colour** | Was: tubes change colour, and the briefing says "a dye whose color depends on the pH" | **Built: dye close-up** |
| `q6-titrate` 6 | A diprotic acid gives two jumps | None | Dropped: a close-up of H₂SO₃ giving one proton, then a second, would print the answer. Stages 1 and 3 show that a jump comes when the last proton-giver is used up, which is what this stage reasons from |
| `q6-titrate` 7, 8 | Unknown concentration, unknown Ka | Arithmetic on the curve; the dye's change was shown on stage 5 | Not a mechanism |
| **`q7-buffer` 2–4, 7; `q8-capacity` 4–6** | **A buffer absorbs added acid or base** | Was: before and after counts, with caught spheres ringed | **Built: each pour plays in the mixing flask** |
| `q7-buffer` 5, 6, 8 | Henderson–Hasselbalch | Arithmetic on window counts | Not a mechanism |
| `q8-capacity` 2, 3, 7 | Which form dominates at a pH | The strip's row of 40 molecules trading protons at the dial's share | Covered |
| **`q8-capacity` 8** | **Acid dissolves Mg(OH)₂, not AgCl** | Was: the added acid was never drawn, so the AgCl beaker looked as if nothing had been poured | **Built: the beaker draws the acid and plays it** |

What was built (all in the ph kit; each flat at 3D Off and standing up as molecules in the kit's glass at 3D On; each an entry in `verify:visuals`):

- **Meeting close-up** (`phmeet`, `ph-meet.js`), `q3-weak` 6, following the flask's Dilute dial. A seeded simulation of fourteen CH₃COOH molecules moving in a box of water. Any molecule, on its own, now and then hands its proton to a water (shown for that moment) and becomes CH₃COO⁻ and H₃O⁺. An H₃O⁺ that bumps into a CH₃COO⁻ hands the proton back. Each Dilute grows the box so the same molecules end up 10^(1/3) ≈ 2.2 times farther apart, the real spacing ratio for a tenfold dilution. Splits keep their pace and meetings become rarer, so more molecules stay split. Nothing is scripted to a count. Run headless, the split share comes out at 2.7, 4.8 and 8.2 of 14 at the three dilutions, with splits and rejoins matching at each. Tallies under the window count both over the last 10 s, so the moment after a Dilute, when splits run ahead of rejoins, can be read off. The bench says the view is sped up and that water is not drawn. Hint 3 points at the tallies.
- **Reaction close-up** (`phreact`, `ph-react.js`), `q5-salts` 1, 3, 4, following the mixing flask. Ten units of what the flask held, with the ions that never react beside them. Each pour drops in one jug particle for each unit it uses up, and the proton moves: H₃O⁺ + OH⁻ → 2 H₂O, CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O, NH₃ + H₃O⁺ → NH₄⁺ + H₂O. After the last unit has reacted, OH⁻ (or H₃O⁺) falls in and stays. Na⁺ and Cl⁻ arrive or stand by and never change. Counts are rounded down, so a unit is drawn unreacted while any of it is left.
- **Flask close-up** (`phtitr`, `ph-titr.js`), `q6-titrate` 1, 3, 4, one window for each of the burette's flasks. Ten units of the starting acid. Each pour's OH⁻ falls in and takes a proton from H₃O⁺ (two waters) or from HA (A⁻ and a water). Half way there are five HA and five A⁻. Once nothing holds a proton, OH⁻ stays where it falls, which is where the meter jumps. Counts are rounded down: at 24.9 mL of 25.0 one H₃O⁺ is still drawn.
- **Dye close-up** (`phind`, `ph-ind.js`), `q6-titrate` 5, with a Dye dial over the rack's four dyes. Twenty molecules of the dye. HIn holds its proton and In⁻ has given it up. The share without the proton is `indicatorShare` at the flask's pH, and molecules keep trading: one gives its proton to an OH⁻, which becomes water, and another takes one from an H₃O⁺. The swatch mixes the two colours in that share. The bench says the dye is drawn far larger and more plentiful than in a real flask.
- **Mixing flask pours** (`phmix`, `ph-buffer.js`), every buffer stage. After each pour, the poured H₃O⁺ or OH⁻ falls in. Over the buffer, each one reaches an acetate (or an acetic acid), the proton moves, and the poured particle is left as a water. Over plain water it falls and stays free.
- **Beaker** (`phsolid`, `ph-solid.js`), `q8-capacity` 8. The added acid is drawn. Over Mg(OH)₂, each H₃O⁺ falls onto the solid and hands its proton to an OH⁻ there; water forms and the unit's Mg²⁺ goes into solution. Over AgCl, the H₃O⁺ falls in and stays free, and the solid is untouched.

A defect class found on the way: the legends of seven ph painters (8 swatches) drew round swatches, which stayed flat on the plate at 3D On and failed `verify:visuals` once the buffer flask and the beaker were checked. All are now square label swatches, as the close-ups already used.

## Teeter "why" pass (2026-12-09)

The same stricter audit for Teeter (`unit08`), stage by stage, is in `docs/teaching-pass/teeter-why-audit.md`: 47 stages, 24 gaps, all built. In short: the pans, ratio vessels and stress vessels now draw their forward and reverse rates and ring each particle as it reacts, so the student sees equilibrium as two equal rates, not a stopped reaction. A meeting box shows why HI enters K squared, a close-up plays one H₂ + I₂ → 2 HI, an energy hill shows why heating and a catalyst do what they do (q6 5, 6; q8 2), and a crystal face shows ions leaving and landing until the two balance (q7 1, 6). Each picture is in `verify:visuals`, and its rings stand up as 3D rings at 3D On.

## Quicklight "why" pass (2026-12-09)

The same stricter audit for Quicklight (`unit11`), stage by stage, is in `docs/teaching-pass/quicklight-why-audit.md`: 25 gaps, all built. The first pass above had called Quicklight covered because its vessels drew particles; in fact the vessel's dots drifted through each other and were recoloured to the curve, with no collision or reaction anywhere. Now every vessel is a collision simulation following the planner (reactions happen at visible hits, meetings, solid surfaces or catalyst particles), the initial-rates bench shows the mechanism behind its orders, the collision view draws bonds stretching and breaking, the energy-spread box gives each particle its own energy, and every wide energy profile carries a close-up of the molecules at that point on the hill. Each picture is in `verify:visuals`.

## Lodestone "why" pass (2026-12-10)

The same stricter audit for Lodestone (`unit12`), stage by stage, is in `docs/teaching-pass/lodestone-why-audit.md`: 17 gaps, all built. In short: the ladder and the ionization strip now stand beside the atom drawn to scale, with lines for the charge each outer electron feels, so the student sees why 4s leaves first and why 3p costs so much; paired electrons push apart; the spectrometer shows photons taken up by the complex ions, each lifting a d electron across the gap; the magnet's pole gap shows lone electrons as small magnets turning into the field while pairs stay put; six ligands released from a ring push each other into an octahedron; the five d orbitals stand up in 3D with the lone pairs closing in; and Fill Lowest places one electron at a time. The pictures are in `verify:visuals` except the ligand release and the filling (see the audit).

## Lanternfall "why" pass (2026-12-10)

The same stricter audit for Lanternfall (`unit02`), stage by stage, is in `docs/teaching-pass/lanternfall-why-audit.md`: 52 stages, 25 gaps, all built. In short: a close-up of the photocell's plate shows each photon lifting one electron against the climb out of the metal; close-ups of the source show where line colours come from and where the dark lines go; each drop on the ladder sends out a photon; the energy test plays an electron falling to an open orbital and two paired electrons pushing apart; a graph of time spent near the nucleus explains 4s before 3d and 2s before 2p; the PES chamber and the trend benches stand beside the atom, its electrons knocked out, pulled or pushed; and the cuvette shows copper ions taking orange photons and turning them into heat. Each moving picture is in `verify:visuals`.

## Thornmere "why" pass (2026-12-10)

The same stricter audit for Thornmere (`unit13`), stage by stage, is in `docs/teaching-pass/thornmere-why-audit.md`: 48 stages, 8 gaps, all built. In short: the hand-built board draws every outer electron, single on an unused bond and paired on a bond, so four bonds on carbon is seen rather than told; the heat test shows the bare hydrogen of an O–H reaching toward the other oxygen's lone pair, where methoxymethane has only lone pairs facing; the pH window draws the pair that holds ethanol's oxygen to carbon, with none between Na⁺ and OH⁻; and the twist and mirror rigs stand their models up in space at 3D On, where they had been flat. The test rig's other molecule windows now stand their atoms up like the electron views. The moving pictures are in `verify:visuals`.

## Cinder Halo "why" pass (2026-12-10)

The same stricter audit for Cinder Halo (`unit14`), stage by stage, is in `docs/teaching-pass/cinderhalo-why-audit.md`: 45 stages, 15 gaps, 9 fixes, all built. In short: the counter draws the sample's atoms, more grams more atoms, and each track starts at the atom whose nucleus fired; a close-up of hot ore shows atoms bumping more often while their nuclei decay at the same rate; the shield test shows each particle knocking electrons off atoms until its energy runs out; the chart of nuclides shows a lit proton pushed by every other proton but held only by the few it touches; decay grids draw the daughter and what left; a briefing picture shows carbon-14 coming in while a tree lives and only decaying after it is cut; the balance has a close-up of nucleons joining and a gamma ray leaving; the binding curve shows how many neighbours a nucleon touches; and the fission chamber plays a uranium-236 nucleus splitting and its fragments heating the fuel. The moving pictures are in `verify:visuals`.

## Rules every build follows

- Every new view is derived from the stage's own data or its planner; nothing is authored to match an answer, and no view prints the answer.
- 2D/3D parity: a flat painter on the fixture face at 3D Off. At 3D On the same picture stands up as an animated 3D dress (`kit.dress3d`), laid out from the same numbers, and the plate keeps only names and numbers. Each dress moves, holds still under reduced motion, and follows the student's dial or pan.
- At 3D On a picture is never a flat card or screen. The particles, shells, bonds and electrons stand up as animated solids, and the plate keeps only words and numbers. Graphs and notation stay flat, as `CLAUDE.md` requires.
- Every built picture is an entry in `tools/verify-visuals.mjs` (`npm run verify:visuals`). The check paints it flat at both settings and fails if the plate still draws particle shapes at 3D On. It builds the 3D dress or solid headlessly and checks that it moves, holds still under reduced motion, and follows the student's change.
- Explainers: where a stage's briefing picture (`src/learn/concepts/`) does not already show the mechanism, an animated one is added beside the bench picture.
- A simplification is stated on the bench under the view (the Lanternfall exchange count, and the stated scale in the Verdigris magnifiers).
- No new reward card carries the lesson; captions say how to read the view, not what it proves.

## Bellows "why" pass (2026-12-10)

The same stricter audit for Bellows (`unit04`), stage by stage, is in `docs/teaching-pass/bellows-why-audit.md`: 19 gaps, all built. The first pass above had called Bellows almost all covered because its glass holds particles at 3D On; in fact at 3D Off every vessel's dots stood still, and at either setting no strike on a wall was ever drawn. Now the gas moves at both settings, each particle at its own speed, and every strike leaves a mark on the wall sized by its push; cylinders can show strike and push-per-strike bars; a free piston is driven out by the gas; the pinhole chamber has a hole the particles leave through; the vapour over water leaves and returns to it; the diffusion tube shows its molecules and the NH₄Cl specks where they meet; and the real-gas stages draw particles to size, a close-up of the squeezed gas, and the pull of neighbours on a particle about to strike. The moving pictures are in `verify:visuals`.

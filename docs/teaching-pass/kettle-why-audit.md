# Kettle: why-audit (2026-12-09)

The owner's complaint: the benches show *that* something happens but not *why*. A student sees the result and then reads the cause in a reward card, which is how a textbook does it. For each stage, this audit names the microscopic cause the question rests on and checks whether the bench lets the student watch that cause happen.

What the earlier passes left (`worlds/unit07-kettle.md`): every bench has a particle view, but nearly all of them are two still pictures, **before** and **after**. The 3D reaction glass (`engine/vessel3d.js`) plays a reaction by gathering reactant molecules into clumps, fading them out, and fading product molecules in where they met. In neither tier does a student see that the products are the **same atoms**, regrouped. That one missing event is the cause behind most of Kettle:

- **Atoms regroup.** It explains why an equation must balance (q4), why an open vessel gains or loses mass and a sealed one does not (q3), why burning methane gives CO₂ and water (q8), what synthesis and decomposition are (q8), and why grams of water follow the grams of hydrogen fed (q6).
- **Ions meet in the water.** A precipitate forms because, when the solution's ions meet, some pairs lock together and stay locked while other pairs meet and drift apart again. The ionic bench (q5) shows only the result: ions in the water before mixing, and a solid with spectators after.
- **A proton or an electron pair changes hands.** The titration window (q7) counts H⁺ and OH⁻ but never shows them meet. Methyl orange's early change has no cause on screen. The oxidation-number window (q8 6) prints the rule's arithmetic, not the electrons it counts.
- **Gas is mostly empty space.** The molar-volume stage (q6 8) states that one mole of any gas fills 24.5 L at 25 °C and 1 atm, with nothing to show why the molecule's size doesn't matter.

Scope: every stage of the eight benches. The boss (`boss-golem`) re-tests earlier benches and is out of scope, as it was for `visual-audit.md`. It still gets every improvement to a shared instrument.

Verdicts: **gap** means the cause is only in words, or nowhere. **ok** means the cause is visible. **n/a** means there is no microscopic cause to show: notation, arithmetic, or a predict stage, which must not show the result.

## Stage by stage

| Stage | Question rests on | Shown now | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q2 1 predict | – | plate | n/a | – |
| q2 2 Build the Group | The ions' charges add to zero (Ligar teaches why ions carry those charges) | Charge meter sums the tray | ok | – |
| q2 3, 4, 6, 7 naming | notation | – | n/a | – |
| q2 5 Write the Formula | NO₃⁻ stays one unit in water | Particle view, dissolved | ok | – |
| q2 8 The Unmarked Drum | charge counting | Particle view | ok | – |
| q3 1 Same or New | A chemical change regroups atoms into new molecules; a physical change moves whole molecules | Before/after slate; the 3D glass swaps molecules by fading | gap | A1, A2 |
| q3 2 A Sign Is Not Proof | CO₂ molecules leave whole: same molecule, new phase | Slate; 3D phase change | ok | – |
| q3 3 predict | – | plate | n/a | – |
| q3 4 Burn It Open | O atoms from the air's O₂ join the iron and stay in the solid, so the vessel holds more atoms | "O₂ from air" row on the slate; product fades in | gap | A1, A2 |
| q3 5 Heavier or Lighter | Iron and magnesium take O atoms into the solid; wood's C and H leave as CO₂ and H₂O gas | Slate rows; escaping gas | gap | A1, A2 |
| q3 6 A Sealed Vessel | Every atom stays in the vessel, only regrouped | Slate; balance | gap | A1, A2 |
| q4 1 Count the Atoms | A reaction only regroups atoms, so the two sides must hold the same atoms | Still clusters | gap | A2 |
| q4 2 predict | – | plate | n/a | – |
| q4 3 Make Them Agree | A coefficient adds whole molecules; a subscript changes the molecule | Still clusters | gap | A2 |
| q4 4, 5 Worked Example | same as 1 | Still clusters, ledger | gap | A2 |
| q4 6 The Furnace Equation | Leftover CO is not regrouped, so it stays out of the equation | Still clusters | gap | A2 |
| q4 7 Which State | phase arrangement | 3D lattice, liquid, gas, dissolved | ok | – |
| q4 8 Propane | same as 1 | Still clusters | gap | A2 |
| q4 9 Polyatomic Ions | OH and PO₄ move as whole groups | Still clusters | gap | A2 |
| q4 10 Sealed Bags | count atoms on the left and share them out (running it would show the answer) | Still clusters | n/a | – |
| q5 1 Two Clear Solutions | Pb²⁺ and I⁻ lock together when they meet, and the locked pieces grow into a solid | Cloudy glass; ions fade into a lattice | gap | A3 |
| q5 2 predict | – | plate | n/a | – |
| q5 3 Still Dissolved | K⁺ and NO₃⁻ meet too, but drift apart again | Before/after discs | gap | A3 |
| q5 4 Four Mixtures | the same meeting in each mixture | Before/after discs | gap | A3 |
| q5 5 Clear and Still Reacting | H⁺ and OH⁻ that meet join into a water molecule | Before/after discs | gap | A3, A1 |
| q5 6 Complete Ionic Equation | writing what the meetings did | discs | gap | A3 |
| q5 7 Net Ionic Equation | same | discs | gap | A3 |
| q6 1 predict | – | plate | n/a | – |
| q6 2 Weigh the Water | Each H₂ picks up one O atom from the supply, so the water's mass grows in step with the hydrogen | Mole discs; product fades in | gap | A1 |
| q6 3 A Chemical Recipe | molecules counted in a fixed ratio | Molecules in the glass | gap | A1 |
| q6 4 Scaling Up to Moles | crates in the same ratio | crates | ok | – |
| q6 5 Grams to Grams | arithmetic through moles (the mole is Tallow's) | – | n/a | – |
| q6 6 One Reactant Runs Out | the maker builds from atoms until one supply is empty | atoms assembled | ok | – |
| q6 7 What Is Left Over | arithmetic in grams | – | n/a | – |
| q6 8 Gas From Limestone | Gas molecules are tiny compared with the space between them, so a mole of any gas fills the same volume | Number on the plate | gap | A4 |
| q6 9 predict | arithmetic | – | n/a | – |
| q6 10 Run the Furnace | iron atoms lost to slag and unreacted ore | `pot-yield` panel | ok | – |
| q6 11 Percent Yield | arithmetic | – | n/a | – |
| q6 12, 13 Purity | where the calcium sits | `pot-grains` lens | ok | – |
| q7 1 predict | – | plate | n/a | – |
| q7 2 Indicators and the Burette | OH⁻ meets H₃O⁺ first; only spare OH⁻ takes the dye's H | `indlens` | ok | – |
| q7 3 Nothing Left Over | Each OH⁻ that drips in meets one H⁺ and the two become water, so each press removes the same amount | Disc counts shrink | gap | A6 |
| q7 4 The Acid in the Flask | same, with one OH⁻ for each H⁺ | No particle view | gap | A6 |
| q7 5 Sulfuric Acid | Each H₂SO₄ gives two H⁺, so it takes two OH⁻ | No particle view | gap | A6 |
| q7 6 An Early Indicator | Methyl orange gives up its H while H₃O⁺ is still in the flask, because it holds its H more loosely | Disc counts; flask colour | gap | A6 |
| q8 1 Join or Split | Synthesis puts atoms together, decomposition takes a molecule apart | Still before/after | gap | A2 |
| q8 2 Three Gas Jars | observation of tests | rig | n/a | – |
| q8 3 Burn a Fuel | the gas tests are the evidence (showing the atoms would show the answer) | burner, rig | n/a | – |
| q8 4 A Proton Moves | One H⁺ leaves the acid and joins the base | Ringed H in a still picture | gap | A2 |
| q8 5 Zinc in Copper Sulfate | electrons move | dots per atom, before and after | ok | – |
| q8 6 Oxidation Number | Each shared electron pair is counted to the atom that attracts electrons more | A printed sum | gap | A5 |
| q8 7 predict | – | plate | n/a | – |
| q8 8 The Furnace Log | sorting | board | n/a | – |
| q9 1 Hard and Soft | cloud stretches | probe | ok | – |
| q9 2 Which Pairs Make a Solid | the evidence; stage 3 shows what holds each solid | wells | ok | – |
| q9 3 What Holds Each Solid | overlap of soft clouds | bond viewer | ok | – |
| q9 4 predict | – | plate | n/a | – |
| q9 5, 6 | apply | wells | n/a | – |

Tally: 61 stages (boss excluded), **31 gaps**, 13 ok, 17 n/a.

## The fixes

- **A1. Atoms regroup in the reaction glass** (`engine/vessel3d.js`, every world). When a reaction plays, each reactant molecule that is used up swims to where it meets the others, then comes apart into its atoms. Each atom flies to its own place in a product molecule, and the product stands complete where its atoms arrived. Atoms are matched element by element, so the O of a water molecule is an O that came from an O₂. Spectators and ions that only change phase behave as before. Where a glass's drawn counts don't conserve atoms (the counts are rounded to a few particles), the atoms with no place fade and missing atoms grow in, which is today's behaviour.
- **A2. The flat pictures run the regrouping** (`table/kits/regroup-flat.js`, shared). After Run, the reactant molecules on the left come apart and their atoms travel across into the product molecules on the right. Each atom keeps its colour, so a student can follow one. On the balancing board the run uses the board's own coefficients. If they don't balance, the atoms that have no place stay behind, ringed, or a product molecule stands with a hollow place where an atom is missing. The cause behind the atom ledger becomes visible. Used on `eqwindow` (q4) and `kwindow`'s pieces and proton modes (q8 1, 4), where the moving H⁺ is ringed. Kept off q4 10, because running the bags would show the answer.
- **A3. Meetings in the water** (q5 1, 3 to 7; the ionic vessel's AFTER panel, `meetScene` in `pot-ionic.js`). After Mix, every ion starts where it stood in its own solution and swims to a meeting. The ions of each formula unit of the solid meet, stay together (joined by a line while they touch) and sink as one into the solid under the line. Spectator ions meet a partner, touch, and drift apart to where they stay dissolved. An H⁺ and an OH⁻ that meet become one water molecule. The meetings come from the same `mixOutcome` that decides the vessel, and the last frame is the panel's still picture. Stage 1 now has the panel too (the vessel moved left, the filter and bottles right).
- **A4. A mole of two gases** (`gaslens`, q6 8). Two cylinders under pistons at the same temperature and pressure, each holding the same number of molecules: H₂ in one, CO₂ in the other, both drawn to the same scale. CO₂ molecules are bigger and move more slowly, yet the pistons stand at the same place, because the molecules take up almost none of the space. Molecules and gaps are always drawn to one scale (3.4 nm between molecules at 25 °C and 1 atm), so both gases are specks; at 3D On the same crowds move in two glass barrels (`pot-gaslens.js`).
- **A5. Electron pairs counted** (q8 6, `kwindow` numbers mode, `PAIRS` in `pot-kinds.js`). Each worked example (CO₂, NO₃⁻, SO₄²⁻) is drawn with its bonds as shared electron pairs and its oxygens' lone pairs. On a loop, each shared pair slides onto the oxygen (the atom that attracts electrons more), and each atom's oxidation number is its own valence electrons minus the electrons it now holds. The printed rows stay beside the drawing.
- **A6. Titration close-ups** (q7 3 to 6). The titrator's window plays each press: OH⁻ ions drip in, each meets an H⁺ (or H₃O⁺) and the two become water. Once no H⁺ is left, the OH⁻ that drips in stays. For sulfuric acid, the H⁺ circles stand in pairs, each pair beside its SO₄²⁻, which the base never takes. Stages 4 and 5 ask for the acid's concentration, so their window is a close-up of a few ions (`closeUp`): it shows the meetings, never the amount (`kettle-q7-titrate-checks` holds this). On q7 6, a row of methyl orange molecules in the window trades its H with the water: every three seconds one lets its H go and a bare one takes one back. The share without H is 1 / (1 + 10^(pKa − pH)), so it rises while H⁺ circles are still in the window, which is why the colour changes early.

## Progress

| Fix | Built | Stages it reaches |
| --- | --- | --- |
| A1 | done | q3 1, 4, 5, 6; q5 5; q6 2, 3 (and every world's reaction glass) |
| A2 | done | q4 1, 3, 4, 5, 6, 8, 9; q8 1, 4; q3 1, 4, 5, 6 at 3D Off |
| A3 | done | q5 1, 3, 4, 5, 6, 7 |
| A4 | done | q6 8 |
| A5 | done | q8 6 |
| A6 | done | q7 3, 4, 5, 6 |

Found on the way and fixed: the proton window (q8 4) never drew the ring round the moving H⁺; the change slate (q3) drew copies of a molecule on top of each other; the change chamber's 3D glass held counts that did not conserve atoms; the ionic 3D glass made one water per H⁺ + OH⁻ where it draws H₃O⁺ (two).

Checks: `tools/verify-kettle-why.mjs` (spares and hollows match the board's imbalance; every proton-window reaction places every atom; every ion is drawn once and the solid settles under the line; each dripped OH⁻ meets an H⁺ or stays; the close-ups never show the amount; gas atoms stay in their barrels; the electron drawings count to the rules' numbers) and `tools/check-kettle-text.mjs` (printed lines), both run by `verify-kettle`; `verify-vessels` 1b (regrouping in the 3D glass).

# Brinewire: why-audit (2026-12-09)

Owner's complaint: the benches show *that* something happens (a strip gets coated, a needle swings, a current dies, a voltmeter falls to zero) but not *why*. The reason is given in a hint or a reward card, which is how a textbook does it. This audit asks, for every stage, what particle-scale cause the question rests on, and whether the bench lets the student watch that cause happen.

Earlier audits (`Brinewire.md`, `docs/visual-audit.md`) marked the world covered because every stage carries the `cellscene` Model. The Model is one picture used everywhere: ions drift toward a strip, other ions drift away, and amber electrons slide along a wire. It shows what moves, never why it moves. What it cannot show:

- **The hand-off.** A coating forms because, at the strip's surface, a metal atom passes its electrons to an ion that touches it: the atom becomes an ion and leaves, and the ion becomes an atom and stays. When an ion touches a strip and nothing passes, the strip stays clean. The Model draws ions arriving and leaving at the same time, with no contact and no electrons, and it never shows an ion touching a strip and bouncing off.
- **Charge in the beakers.** A current with no salt bridge dies because positive ions pile up in one beaker and negative ions are left unpaired in the other. The leftover charge pulls the electrons back. The Model draws ion counts, but never the leftover charge or the pull.
- **Why electrons go one way, and what a volt is.** Electrons move from the metal where they sit higher in energy to the ions where they sit lower. The voltage is the size of that drop per electron, so doubling the reaction doubles the energy but not the voltage, and a supply must lift electrons higher than the cell drops them. No bench draws an electron's energy.
- **Both directions at once.** A cell runs down to 0 V while both kinds of ion are still in it, because the reverse exchange (product ions taking electrons back) speeds up as product ions build up. The voltage falls to zero when the two directions happen equally often. A concentration cell runs because ions land more often on the strip in the crowded beaker. The Model draws one direction only.
- **One electron per charge.** The mass plated follows the charge because every ion takes a fixed number of electrons (Ag⁺ one, Cu²⁺ two). No bench counts electrons against atoms.

Out of scope, as agreed for `visual-audit.md`: boss phases and the practice bank. A shared instrument that improves still reaches the boss's stages.

Verdicts: **gap** (the cause is only in words, or not shown), **ok** (the cause is visible), **n/a** (no particle-scale cause: notation, arithmetic, or a predict stage that must not show the result).

## Stage by stage

| Stage | Question rests on | Shown now | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 Before and After | A zinc atom at the strip hands two electrons to a Cu²⁺ that touches it; sulfate is never involved | Ions drift to and from a strip; no contact, no electrons | gap | F1 |
| q1 2 predict | (must not show the result) | lead-in | n/a | – |
| q1 3 Writing the Halves | Two electrons leave each zinc atom and two arrive on each copper ion | Wire with electrons | gap | F1 |
| q1 4 Matching the Electrons | Electrons given must all be taken; extra ones have nowhere to go | Extra electrons wait on the wire; the taker is ringed | ok | – |
| q1 5 Who Loses | The particle whose atoms hand electrons over is the reducing agent | Two beakers, ions drift | gap | F1 |
| q1 6 Permanganate in Acid | Each oxygen leaves the manganese only by joining two H⁺ as water; the manganese takes 5 electrons | Ledger rows only | gap | F7 |
| q1 7 Joining Two Halves | as stage 4 | electrons wait on the wire | ok | – |
| q1 8 Four Sealed Reactions | In B and D ions pair up and keep their charges; in A and C a particle's charge changes | B and D drawn as ions standing still | gap | F6 |
| q2 1 Coated or Clean | Atoms hand electrons to ions that touch the strip; the ion becomes the coat | Ions drift; coat grows | gap | F1 |
| q2 2 Ranking Four Metals | the same, in many beakers | as stage 1 | gap | F1 |
| q2 3 predict | – | lead-in | n/a | – |
| q2 4 Copper in Zinc | Zn²⁺ ions touch the copper and bounce off: nothing passes | Ions standing still | gap | F1 |
| q2 5 Hydrogen in the List | An H⁺ takes one electron from a metal atom; two H atoms pair up and leave as an H₂ bubble | Bubbles appear by a strip | gap | F1 |
| q2 6 Iron and a Partner | Rust starts when iron atoms leave as Fe²⁺ and their electrons go to oxygen at the iron's surface. Zinc's electrons come through the wire and oxygen takes those instead | Wire flow; ions leave the partner | gap | F3 |
| q2 7 The Sealed Strip | as stage 1 | as stage 1 | gap | F1 |
| q2 8 Take Out the Copper | Cu²⁺ takes electrons from iron; Fe²⁺ touches iron and bounces | Ion dots disappear | gap | F1 |
| q3 1 predict | – | lead-in | n/a | – |
| q3 2 Keep It Running | Without ions crossing, Zn²⁺ piles up in one beaker and SO₄²⁻ is left unpaired in the other; the leftover charge stops the electrons | Electrons wait on the wire | gap | F2 |
| q3 3 Which Way the Electrons Go | Electrons drop from where they sit higher in energy (the metal with the lower E°) to where they sit lower | Wire flow | gap | F4 |
| q3 4 Atoms Leave, Atoms Join | At the anode atoms leave as ions and their electrons go into the wire; at the cathode ions take electrons from the wire and stay | Ions drift to and from | gap | F3 |
| q3 5 What the Bridge Carries | Negative bridge ions move into the beaker that is gaining positive ions, so no charge is left over | Bridge flow without signs | gap | F2 |
| q3 6 Weighing the Strips | One Fe atom leaves for each Cu atom that lands (both take 2 electrons); a copper atom is heavier | Balance readings | gap | F3 |
| q3 7 Shorthand | notation | – | n/a | – |
| q3 8 The Sealed Cell | reading the ammeter and the balance (stages 3 and 6 again) | – | n/a | – |
| q4 1 Against a Reference | Each metal's electrons sit at their own energy compared with hydrogen's; E° measures that | Signed numbers on a board | gap | F4 |
| q4 2 A Cell Nobody Wired | The voltage is the drop between two levels | Two numbers | gap | F4 |
| q4 3 Which Cells Run | Electrons only drop; a cell wired the other way would need them to climb | Voltmeters and lamps | gap | F4 |
| q4 4 predict | – | lead-in | n/a | – |
| q4 5 Doubling the Equation | Twice as many electrons drop the same height: twice the energy, same volts | Two readings | gap | F4 |
| q4 6 The Energy Released | n moles of electrons each dropping E° volts | Plaque | gap | F4 |
| q4 7 How Far It Goes | arithmetic on a given relation | – | n/a | – |
| q5 1 predict | – | lead-in | n/a | – |
| q5 2 The Cell Runs Down | The reverse exchange grows as Sn²⁺ builds up and the forward one shrinks as Pb²⁺ runs low; they meet with both ions present | One-way flow | gap | F3 |
| q5 3 More Zinc Ions | More Zn²⁺ lands back on the zinc more often, so the reverse direction is less rare and the voltage is lower | Two readings | gap | F3 |
| q5 4 The Balance Point | Forward and reverse equal when Sn²⁺ ÷ Pb²⁺ = K | Counts and a plate | gap | F3 |
| q5 5 Two Copper Beakers | Ions land on a strip in proportion to how many are in its water; more land on the crowded side, so its strip takes electrons | One-way flow | gap | F3 |
| q5 6 typed | arithmetic | – | n/a | – |
| q5 7 Three Prepared Cells | as stage 3 | readings | gap | F3 |
| q6 1 Reversing the Cell | The supply must lift electrons higher than the cell drops them | Reverse flow | gap | F4 |
| q6 2 Molten Salt | Na⁺ takes an electron at the electrode electrons are pushed into; Cl⁻ gives one at the other, and two Cl atoms pair as Cl₂ | Ions drift to strips, bubbles | gap | F3 |
| q6 3 How Much Passed | Each Ag⁺ takes exactly one electron, so atoms plated = electrons passed | Plate grows | gap | F5 |
| q6 4 Plating Copper | Each Cu²⁺ takes two electrons | Plate grows | gap | F5 |
| q6 5 Cells Driving Cells | Each cell in the chain lifts electrons by 1.10 V; water needs a lift of 1.23 V | Total voltage | gap | F4 |
| q6 6 Water and Brine | At the anode Cl⁻ gives up electrons and pairs as Cl₂ faster than water can form O₂ | Gas tubes | gap | F3 |
| q6 7 The Sealed Plate | Each Ni²⁺ takes two electrons; counting back from the atoms gives the charge | Plate grows | gap | F5 |

Tally: 47 stages, **35 gaps**, 2 ok, 10 n/a.

## The fixes

- **F1. The strip face, close up** (`cellface`, mode `swap`). The surface of the strip in the beaker, drawn as a row of its atoms, with the solution's ions moving in the water. An ion that reaches the surface either takes electrons (two amber dots hop from a surface atom to the ion; the ion turns into an atom of its metal and stays on the face as coat, the atom turns into an ion and drifts off) or bounces off with nothing passing. Which one happens comes from the planner (`dipResult`). In acid, an H⁺ takes one electron, and two hydrogen atoms pair up and rise as a bubble. Spectator ions (sulfate, nitrate) move around and never touch anything. A count of electrons passed sits under the view. It follows the dip rack's strip and beaker, or the redox beaker.
- **F2. Charge in the beakers** (`cellcharge`). A close-up of the two beakers of a galvanic rig, with every ion drawn as a positive or negative sphere. When the rig runs, a Zn²⁺ appears in the left beaker for each zinc atom that leaves, and a Cu²⁺ disappears from the right one, leaving its SO₄²⁻ alone. A positive or negative ion with no partner of the opposite charge is ringed, and each beaker shows its leftover charge. With no ion path, each step makes the leftover charge larger, and the electrons on the wire slow to a stop. With the salt tube, NO₃⁻ steps into the left beaker and K⁺ into the right for each exchange, and the leftover charge stays at zero. It follows the rig's run and link.
- **F3. Two faces and a wire** (`cellpair`). The anode's surface and the cathode's surface side by side, joined by the wire. A forward exchange is an atom leaving one face as an ion while an ion lands on the other face, with its electrons travelling along the wire. A reverse exchange is the same thing backwards. Each happens at the rate mass action gives from the planner's concentrations (forward ∝ the ion that lands, reverse ∝ the ion that would land back, ratio K from E°). Two bars give the two rates, and a line gives forward ÷ reverse, which is what the voltmeter reads (E = (0.0592/n) log(forward ÷ reverse)). Variants: atoms counted with their masses (q3 6); a concentration cell (K = 1); the iron nail (oxygen taking electrons at the iron surface); molten NaCl and the water and brine anodes (gas formed at a face).
- **F4. The electron ladder** (`cellladder`). An energy diagram, flat because it is a diagram. Each metal in play is a shelf at the height of its electrons' energy (higher for lower E°), with hydrogen at 0. When a cell runs, electrons drop from the anode's shelf to the cathode's. The drop is the voltage, and an energy counter adds up drop × electrons. A cell wired the other way would need its electrons to climb, so none move. A supply is a lift that raises electrons by its voltage, and cells in a chain stack their lifts. It follows the potential board, a rig, a galvanic cell or the supply bench.
- **F5. Electrons counted against atoms** (`cellface`, mode `plate`). The cathode's surface during a plating run. Electrons arrive along the wire at a rate set by the current, ions land, and each ion waits until it has as many electrons as its charge before it becomes an atom (Ag⁺ one, Cu²⁺ and Ni²⁺ two). Counters give electrons in and atoms plated.
- **F6. Four reactions at the particle scale** (`cellface`, mode `four`). Four small windows play one event each: zinc and Cu²⁺ exchanging, Ag⁺ and Cl⁻ sticking into a solid, magnesium and H⁺ making H₂, and H⁺ joining OH⁻ as water. Every particle carries its charge label, and a label changes only when the particle's charge changes. No electrons are drawn, so the view does not mark which reactions are redox.
- **F7. Permanganate taken apart** (`cellmno4`). One MnO₄⁻ ion and the H⁺ in the acid, played from the student's own dials. Each oxygen can leave the manganese only by joining two H⁺ as a water molecule, and the manganese's charge drops by one for each electron that arrives. When the dials are short, the view shows what is left: an oxygen still bound (ringed), an H⁺ with no oxygen to join, or a manganese short of electrons. When they are right, nothing is left over. The view never shows the counts the stage asks for. It plays only what the dials say.

## Progress

| Fix | Built | Stages it reaches |
| --- | --- | --- |
| F1 | done: `cell-face.js` (swap) | q1 1, 3, 5; q2 1, 2, 4, 5, 7, 8 |
| F2 | done: `cell-charge.js` | q3 2, 5 |
| F3 | done: `cell-pair.js` | q2 6; q3 4, 6; q5 2, 3, 4, 5, 7; q6 2, 6 |
| F4 | done: `cell-ladder.js` | q3 3; q4 1, 2, 3, 5, 6; q6 1, 5 |
| F5 | done: `cell-face.js` (plate) | q6 3, 4, 7 |
| F6 | done: `cell-face.js` (four) | q1 8 |
| F7 | done: `cell-mno4.js` | q1 6 |

All seven live in `src/learn/table/kits/`, are wired by `cell-close.js` (`attachCloseUps`, fixture id `close`) and are 3D-dressed there.

Changes from the plan:
- q5 3 and q5 7: the reverse rate is too rare to draw, so the pair view says so ("1 for every 10^N forward") instead of drawing it.
- q4 2: the ladder draws the arrows but hides the drop in volts, which is the stage's answer.
- q6 7: the plate view hides its coulomb scale, which would print the answer.
- q1 8: the four-panel view shows what each beaker does, with no electrons drawn, so it does not count them for the student.
- q1 6: the permanganate model plays the student's own ledger dials, not the balanced answer.
- Placement (`withClose` in `cell-close.js`): a close-up never widens a table past the width that keeps every drag piece 28 px across on a 340 px plate. It goes to the right of the bench (best for the leaned-in 3D view on a phone), else into empty area inside the table; a shrunk close-up is painted as a scaled copy of the full-size one. Where neither fits at 0.75× or more, a particle close-up takes the place of the stage's generic Model, which shows the same vessel's particles without the cause: q2 5, 7, 8; q3 2; q5 4, 7; q6 6. A Model with dials (q3 6) is answered on, so it stays and the close-up is drawn at 0.61×. q4 2's ladder is tall and narrow to fit the strip beside the bench.

Checks: `verify-visuals.mjs` lists all 35 stages (fixture `close`); `tools/check-brinewire-text.mjs` (in `verify:brinewire`) catches overlapping, squeezed and cut-off text in the close-ups; `verify-teaching.mjs` requires each close-up kind to have a Tour clip.

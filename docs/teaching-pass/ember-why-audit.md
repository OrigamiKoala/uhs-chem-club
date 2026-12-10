# Ember Reach: why-audit (2026-12-09)

The owner's complaint: the benches show *that* something happens but not *why*. A student sees the result (a thermometer rises, a curve goes flat, a bar grows) and then reads the cause in a briefing or reward card, which is how a textbook does it. For each stage, this audit names the particle-scale cause the question rests on and checks whether the bench lets the student watch that cause happen.

Earlier passes (`Ember.md`, `docs/visual-audit.md`) checked that particles are drawn and that they move. They are, and they do. What they never checked is whether the motion shows the cause. Read painter by painter (`heat-motion.js`, `heat-draw.js`, `heat-solids.js`), five causes are missing across the world:

- **Hits pass motion on.** Heat flows from a hot block to a cold one because, where the two touch, fast particles knock slow ones and come away slower. The particle view (q1) shows a block's shake growing from the shared wall, but no particle ever touches a particle of the other block. In the cup, a hot block dropped in is drawn as rings spread *through* the water, which is physically wrong: a metal's atoms stay in the metal and the water molecules strike its surface.
- **Where reaction heat comes from.** A bath warms because the reacting particles end up held more tightly, and the speed they gain on joining is knocked into the water around them. A cold pack cools the bath because pulling its particles apart takes motion from the water molecules that hit them. The cup draws a charge as rings that start hot (or cold) and cool, which shows a hot thing, not a reaction. The bond benches (q4) print Broken and Formed totals with no reaction in sight, so "the extra energy came from the bath" (q4 5's reward) is a sentence, not an event.
- **Where the heat goes on a flat.** On a heating curve the temperature stops rising because the burner's energy goes into tearing particles away from their neighbours instead of making them move faster. The chamber beside the curve draws particles that swap from a grid to a crowd, with no attractions between them to break, so nothing shows why the flat is there, or why boiling's flat is seven times longer than melting's.
- **Energy levels.** q6 5 asks why a warmer sample has more entropy, and its briefing and third hint talk about rungs of a ladder. The bench draws six dots bouncing in a box. There are no rungs on the table at all.
- **Ways in the surroundings.** Why temperature decides whether a change that takes in heat can happen (q7): heat taken from cold surroundings costs them a large share of their arrangements, while the same heat taken from hot surroundings costs them little. The free-energy benches draw a line and two bars, so "TΔS grows with temperature" is something to remember, not something seen.

Found on the way: the reaction views (`rxn`, 2D and 3D) build every molecule as a star around its *first-listed* atom, so H₂O is drawn as H–H–O and the ethanol in q3 5's clip as a carbon with eight atoms round it. The 2D and 3D views each have their own copy of the rule.

Scope: every stage of the seven benches. The boss (`boss-crucible`) re-tests earlier benches and is out of scope, as it was for `visual-audit.md`. It still gets every improvement to a shared instrument.

Verdicts: **gap** means the cause is only in words, or nowhere. **ok** means the cause is visible. **n/a** means there is no particle-scale cause to show: notation, arithmetic, a definition, or a predict stage, which must not show the result.

## Stage by stage

| Stage | Question rests on | Shown now | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 Where Two Blocks Meet | Where the blocks touch, fast atoms knock slow ones and come away slower, until both shake alike | Each block's shake changes from the shared wall; no atom touches the other block's | gap | E1 |
| q1 2 predict | (clip of a neighbouring case) | lead clip | n/a | – |
| q1 3 The Spark and the Tank | The spark's few atoms are slowed after a few hits on the valve; the tank's many molecules keep knocking | Atom counts by mass; no hits | gap | E1 |
| q1 4 Warmers, Packs and Tablets | Exothermic: particles join and fly off faster, knocking the water faster. Endothermic: particles pulled apart take motion from the water that hits them | Rings that start hot or cold and cool | gap | E2 |
| q2 1 predict | – | clip | n/a | – |
| q2 2 Equal Rises | 100 g of water is three times as many particles as 100 g of iron, and each water molecule also spins, so the same heat speeds each one up less | 18 dots in each cup; water drawn as dots that do not spin | gap | E3 |
| q2 3 The Heat Equation | arithmetic (q = m × c × ΔT) | – | n/a | – |
| q2 4 Catching a Reaction | the reaction's heat ends up in the water | Rings that start hot and cool | gap | E2 |
| q2 5 Naming a Metal | The hot fitting's atoms knock the water molecules at its surface | The fitting's atoms drawn mixed through the water (wrong) | gap | E2 |
| q2 6 Heat With No Rise | On the flat, the heat tears particles from their neighbours and does not speed them up | Particles change from grid to crowd; no attractions drawn | gap | E4 |
| q2 7 Ice to Steam | Boiling tears every remaining attraction, melting only a few | Same | gap | E4 |
| q3 1 Heat per Mole | the reaction's heat reaches the bath (as q1 4) | Rings | gap | E2 |
| q3 2 More Powder, More Heat | Twice the moles is twice as many reacting units, each giving the same heat | Ten rings at every setting | gap | E2 |
| q3 3 Predicting a Temperature | Same, into a larger bath | Ten rings | gap | E2 |
| q3 4 ΔH and Its Equation | coefficients count moles (arithmetic) | Atoms regroup; H₂O drawn as H–H–O | n/a (structure bug fixed) | E5 |
| q3 5 predict | – | clip; ethanol drawn wrong | n/a (structure bug fixed) | E5 |
| q3 6 Ten Grams Each | 10 g of hydrogen is many more molecules | batch dots per ¼ mol | ok | – |
| q4 1 predict | – | clip | n/a | – |
| q4 2 Apart and Back Together | atoms pulled apart against their attraction | the well and the atoms | ok | – |
| q4 3 Burning Methane, Bond by Bond | Each bond broken takes motion from the surroundings, each bond formed gives motion to them | A ledger of numbers; no reaction | gap | E5 |
| q4 4 predict | – | clip | n/a | – |
| q4 5 The Bond Table for Air | N≡N and O=O take more from the water to break than the N=O bonds give back, so the water slows | Ledger only | gap | E5 (after the answer is placed: before, it would show the answer) |
| q4 6 Estimating ΔH | Same, net energy out | Ledger only | gap | E5 |
| q5 1 predict | – | clip | n/a | – |
| q5 2 Two Routes, One Total | Both routes end with the same molecules, and the energy belongs to how the atoms are arranged | Energy ladders; coloured dots for species | gap | E8 (no room; ladders only) |
| q5 3 Building Methane | Same; a molecule made in one step is used in the next | Coloured dots | gap | E8 |
| q5 4 Elements in Standard States | definition | – | n/a | – |
| q5 5 Down to the Elements and Back | The compound comes apart into its elements and they are rebuilt | Coloured dots | gap | E8 |
| q5 6 Formation values | arithmetic | – | n/a | – |
| q6 1 predict | – | clip | n/a | – |
| q6 2 Shake and Count | random landings | chamber | ok | – |
| q6 3 Scaling Up | the share narrows | spread box | ok | – |
| q6 4 More Ways or Fewer? | arrangement | moving before/after pictures | ok | – |
| q6 5 Warming and Energy Levels | Warmer particles reach higher rungs, so there are more ways to share the energy | Six dots bouncing; no rungs | gap | E6 |
| q6 6 Phase and Temperature | arrangement and motion | phase cards | ok | – |
| q6 7 Absolute Zero | one arrangement at 0 K | freeze crystal | ok | – |
| q6 8 Down to 0 K and Back | bookkeeping on stage 7's picture | plaque | n/a | – |
| q6 9 Entropy From a Table | arithmetic | atoms regroup | n/a | – |
| q7 1 predict | – | clip | n/a | – |
| q7 2 Gibbs Free Energy | A change happens on its own when it leaves more arrangements in all: the system's own, plus the surroundings', which grow when heat goes out | Plaque | gap | E7 |
| q7 3 Heat Against Entropy | Heat taken from cold water costs it many arrangements; from warm water, few. Above the crossing, the ions' spreading gains more than the water loses | Line and two bars | gap | E7 |
| q7 4 The Four Cases | the same mechanism as stage 3 | ΔG lines on cards | ok (stage 3's view) | – |
| q7 5 Free Energy at 298 K | arithmetic | atoms regroup | n/a | – |
| q7 6 Where Ice Starts to Melt | The same balance for melting ice | Line | gap | E7 |
| q7 7 From Formation | arithmetic | atoms regroup | n/a | – |

Tally: 45 stages (boss excluded), **21 gaps**, 8 ok, 16 n/a.

## The fixes

- **E1. Hits at the shared wall** (`lattice`, q1 1 and 3). Joined blocks' atoms next to the shared wall swing into it and meet their neighbour across it. Each meeting is marked where they touch, by a ring sized to how much faster one is than the other, so the marks shrink to nothing as the two blocks reach one temperature, though the atoms go on meeting. A spark's two atoms meet the valve's many and the spark's shake falls fast. At 3D On the same atoms stand in the glass boxes and the rings stand at the wall.
- **E2. What is in the cup** (`cup`). A block dropped in stays a block: its atoms shake in a lattice at the mouth and the water molecules under it strike its face, picking up its shake. A charge is drawn as reacting units. In an exothermic charge, two particles meet, join, and the joined unit leaves fast, so the water round it speeds up. In an endothermic charge, a unit is pulled apart, and the water molecules that hit it slow down. The number of units follows the moles reacted (q3 2, 3), so a dial at twice the moles shows twice as many reactions.
- **E3. Particles per gram** (q2 2). A metal cup draws as many atoms as its mass holds compared with the same mass of water (moles from c by the Dulong–Petit rule, 25 J/(mol·K)): 100 g of iron is 6 atoms beside water's 18 molecules. Water molecules are drawn as O with two H that spin faster as the water warms, so part of each heat input goes into spinning.
- **E4. Attractions in the heating curve** (`curve`, 2D and 3D, q2 6 and 7). Neighbouring particles are drawn joined by a link. In the solid every neighbour is joined; in the liquid the links break and re-form, with about 87 % present at any moment (the share of the attractions boiling still has to break: 2260 ÷ (334 + 2260)); in the gas there are none. On a slope, the burner's hot floor knocks the bottom particles into a wider shake. On a flat, the shake stays the same and the links come apart instead, so melting's flat breaks a few links and boiling's breaks all the rest.
- **E5. Bonds paid for by the water** (`rxn`, 2D and 3D, every reaction view). Molecules are drawn from their real structures (`heat-mols.js`), with double and triple bonds, so H₂O is H–O–H. Opt-in on the bond benches (q4 3, q4 5 after the answer is placed, q4 6): a row of water molecules under the reaction, one for each bond. Before a bond breaks its water molecule strikes it and comes away slower; when a bond forms, the new molecule recoils into its water molecule, which comes away faster. Each change is sized by that bond's enthalpy, so the row ends warmer or cooler overall, as the ledger's net says.
- **E6. Rungs** (`warm`, q6 5). The warm sample's box gains an energy ladder beside it: evenly spaced rungs, each particle on a rung, hopping between rungs as the particles trade energy. The share on each rung falls off up the ladder as the Boltzmann rule says, so a colder sample crowds the lowest rungs and a warmer one reaches higher. Between 10 °C and 90 °C the real spread changes by under a third, too little to see, so the ladder's spread is stretched by the same factor the bench already uses for motion (`vigour`), and the code says so. The ladder is a diagram and stays flat.
- **E7. Arrangements on both sides** (new `ways` fixture, q7 2, 3 and 6). The system (salt ions leaving a crystal, or ice molecules leaving their lattice) beside its surroundings, drawn as particles on an energy ladder at the dial's temperature. The heat the change takes in leaves the surroundings: particles step down rungs. In cold surroundings that crowds them onto the lowest rungs (many arrangements lost); in warm ones it barely changes the spread. Two bars compare the arrangements the system gains with those the surroundings lose (in units of the Boltzmann constant, from ΔS and ΔH/T), so they cross where ΔG = 0. The view shows no temperature or ΔG figure.
- **E8. Molecules in the Hess stack** (`stack`, q5 3 and 5). Under the stacked cards, a strip draws the starting molecules, the molecules one card makes and the next uses, and the final molecules, each from E5's structures. Each made-and-used molecule is drawn twice, the copy made and the copy used, which slide together and fade, so cancelling reads as "the same molecule is made, then used". q5 2's two route stacks are 27 units tall and hold no strip; there the ladders show both routes starting and ending at the same level, and stages 3 and 5 show the molecules behind it.

## Progress

| Fix | Built | Stages it reaches |
| --- | --- | --- |
| E1 | done | q1 1, 3 |
| E2 | done | q1 4; q2 4, 5; q3 1, 2, 3 (and the boss's jacket) |
| E3 | done | q2 2 |
| E4 | done | q2 6, 7 |
| E5 | done | q4 3, 5, 6; structures on q3 4, q3 5, q6 9, q7 5, q7 7 and the boss |
| E6 | done | q6 5 |
| E7 | done | q7 2, 3, 6 |
| E8 | done | q5 3, 5 (q5 2 has no room; see E8) |

Gaps closed: 20 of 21; q5 2 keeps its ladders only.

Checks: `tools/verify-ember-why.mjs` (run by `verify-ember`) holds each fix: valences of every drawn structure, that the water row's bonds add up to the ledger's broken and formed totals on q4 3, 5 and 6, that q4 5's row stays hidden until the answer is placed, the wall touch on q1 1, iron's 6 atoms against water's 18, unit counts 2/4/8 on q3 2, the block above the water on q2 5, link counts by phase and a constant shake on the flats, the ladder's spread rising with temperature, the ways bars meeting at the crossing on q7 3 and 6, and the Hess strip's species on q5 5.

Found on the way:
- Every reaction view drew its molecules as a star round the first atom, so water read H–H–O and CO₂ read O–C=O as C–O–O. Fixed by E5's structures.
- A dropped block in the cup was drawn sunk through the water's molecules; it now rests at the mouth (E2).
- The free-energy plot's temperature label sat on the same line as its ΔH/TΔS readout and overlapped it whenever the dial was near the middle (q7 6); the readouts moved under the label.
- `paintStackMotion`, `paintShelvesMotion` and `paintPlotMotion` in `heat-motion.js` are never called. Left in place.

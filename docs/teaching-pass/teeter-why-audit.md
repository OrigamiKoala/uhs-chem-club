# Teeter: why-audit (2026-12-09)

Owner's complaint: the benches show *that* something happens (a curve flattens, a bar rises, a marker moves past a line) but not *why*. A student sees the effect and reads the cause in a reward card, which is how a textbook does it. This audit asks, for every stage, what microscopic cause the question rests on, and whether the bench lets the student see that cause happening.

Earlier audits (`Teeter.md`, `docs/visual-audit.md`) checked that particles are drawn. They are: every window shows particles moving. What is missing is the cause behind the result:

- **Rates.** Every result in Teeter comes down to one fact: a reaction settles where the forward changes per second equal the reverse changes per second, and any disturbance works by changing one rate more than the other. No bench draws a rate. The pan prints two numbers in a text line; the stress vessel, the ratio vessels and the test vessel draw none.
- **Meetings.** Why a coefficient becomes a power (HI², NO₂²), why compressing favours the side with fewer molecules, and why argon changes nothing: each one depends on how often molecules meet. No bench shows molecules meeting.
- **The energy hill.** Why heating changes K, why a catalyst does not, and why a more negative ΔG° leaves more product: each one depends on the barrier and the depth of the wells. The only hill is a still picture on one predict clip.
- **The crystal surface.** Why water saturates, why a common ion brings solid out and why a solid is left out of K: ions (or CO₂) leave a surface at a steady rate and come back at a rate set by how crowded they are. The beaker's "leaving / returning" line is a fixed number from a side simulation, the same at every scoop and not tied to the concentration.

Out of scope, as agreed for `visual-audit.md`: boss phases and the practice bank. Improvements to a shared instrument still reach the boss's stages.

Verdicts: **gap** (the cause is only in words, or not at all), **ok** (the cause is visible), **n/a** (no microscopic cause: notation, arithmetic, or a predict stage that must not show the result).

## Stage by stage

| Stage | Question rests on | Shown now | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 Butane Alone | Butane is used up more slowly as there is less of it, and isobutane turns back faster as there is more; the amounts stop changing when the two rates meet | Particles change colour (no mark on most changes); a text line of two counts | gap | R1 |
| q1 2 predict | (must not show the result) | clip | n/a | – |
| q1 3 Ringed Particles | Both changes go on at equal rates | Ringed particles, strip, counts | ok, but the rates are text | R1 |
| q1 4 Isobutane Alone | The rates meet at the same mix from either end, because each particle's chance per second is fixed | Dashed curve of stage 1 | gap | R1 |
| q1 5 Two Vessels | Equal rates, not equal amounts | Two text counts | gap | R1 |
| q1 6 Writing the Vessels | A one-way reaction has no reverse rate | Text counts | gap | R1 |
| q2 1 predict | – | clip | n/a | – |
| q2 2 Ratio Board | A settled vessel has forward = reverse; forward is set by the butane, reverse by the isobutane, so isobutane ÷ butane is fixed whatever the start | Bars glide to their settled heights | gap | R2 |
| q2 3 Two of the Same | Making H₂ + I₂ needs two HI to meet; twice the HI gives four times the HI–HI meetings, so HI is squared | Bars only; the briefing tells the student to try HI² | gap | M1 |
| q2 4 Solids | CO₂ leaves and lands on the solid's surface; more solid has more surface for both, so the CO₂ pressure is the same | Bars only; the reward card says "density" | gap | S1 |
| q2 5 Find K | arithmetic | – | n/a | – |
| q2 6, 7 Nearly All / Hardly Started | Forward = reverse can be reached at nearly all product or nearly all reactant | Bars | gap | R2 |
| q3 1 Already at Equilibrium | A mixture with Q = K already has forward = reverse | Q marker on K line | gap | R2 |
| q3 2 predict | – | clip | n/a | – |
| q3 3 Run It | Q above K: the reverse rate is larger, so the mixture runs back | Q marker | gap | R2 |
| q3 4 Which Makes More Isobutane | same as 3 | Q marker | gap | R2 |
| q3 5 Which Makes More NO₂ | Two NO₂ must meet to make N₂O₄; at high pressure they meet far more often, at low pressure far less | Q marker; the briefing says "squared" | gap | R2 + M1 |
| q3 6 Three Sealed Mixtures | arithmetic | – | n/a | – |
| q4 1 Written Backwards | The vessel does not change; only the fraction is flipped | The same vessel is on the bench | ok | – |
| q4 2 predict | – | – | n/a | – |
| q4 3 Every Coefficient Doubled | notation: nothing in the vessel changes | K reader | n/a | – |
| q4 4 Two Reactions | CO made in one step is used by the next | reaction machine shows cancelling | ok | – |
| q5 1 Change in Each Column | One H₂ and one I₂ meet and their atoms rearrange into two HI: that is why HI changes by 2x | Bars glide | gap | M1 |
| q5 2, 4, 6 typed | arithmetic | – | n/a | – |
| q5 3 predict | – | – | n/a | – |
| q5 5 When Small-x Is Fair | arithmetic on bars | – | n/a | – |
| q6 1 Adding H₂ | More H₂ means more N₂–H₂ meetings: the forward rate jumps, the reverse does not, until they meet again | Spheres added; Q marker; the briefing states the rate in words | gap | V1 |
| q6 2 Compressing | In half the room every molecule meets others more often; joining needs molecules to meet, so it speeds up more than splitting | Spheres crowd; Q marker | gap | V1 |
| q6 3 predict | – | clip | n/a | – |
| q6 4 Argon | Argon does not change how often N₂ meets H₂, nor how often NH₃ splits | Grey spheres; Q marker | gap | V1 |
| q6 5 Heating | Heating speeds both directions, the uphill (heat-absorbing) one more, because its barrier is higher | Curve moves; briefing states the rule | gap | V1 + H1 |
| q6 6 Iron Powder | A catalyst lowers the barrier both ways, so both rates rise by the same factor | Curves arrive sooner (reward card says it) | gap | V1 + H1 |
| q6 7 Taking NH₃ Out | Taking NH₃ out cuts the reverse rate; forward wins until they meet | Spheres removed; Q marker | gap | V1 |
| q6 8 Which Way Will It Shift? | summary of 1, 2, 4, 7 | vessel | gap | V1 |
| q7 1 Adding Solid | Ions leave the surface at a steady rate; ions land back at a rate that grows as the water fills with them; saturated when the two are equal | Ion meters; a fixed "leaving / returning" text line | gap | S1 |
| q7 2 Writing the Expression | notation | – | n/a | – |
| q7 3 typed | arithmetic | – | n/a | – |
| q7 4 predict | – | – | n/a | – |
| q7 5 Two Beakers | reading meters | – | n/a | – |
| q7 6 A Common Ion | Added sulfate lands on the crystal far more often, so landing outruns leaving and solid grows | Meters; Q gauge | gap | S1 |
| q7 7 Mixing Two Solutions | arithmetic (Q against Ksp with the calculator) | – | n/a | – |
| q8 1 predict | – | still wells | n/a | – |
| q8 2 ΔG° and Where Equilibrium Lies | Particles hop over the hill both ways; out of a deeper well fewer have the energy to climb, so more sit in it | Bars | gap | H2 |
| q8 3 K From ΔG° | arithmetic | – | n/a | – |
| q8 4 Salts in Water | dropped by the earlier audit (a particle view per salt would show the answer) | – | n/a | – |
| q8 5 A Cold Pack | ions leave the crystal, spreading out, water cools | `packScene` beaker | ok | – |
| q8 6 ATP | bookkeeping | stack | n/a | – |
| q8 7 Three Reactions | arithmetic on bars | – | n/a | – |

Tally: 47 stages, **24 gaps**, 4 ok, 19 n/a.

## The fixes

- **R1. The pan draws its rates.** Every particle that changes flashes as it changes (not only on the ringed vessel), and under the amount graph a second graph plots changes per 10 s each way against time: the butane→isobutane line falls as butane runs out, the isobutane→butane line climbs from zero, and they meet where the amount curves go flat. The text tally line is kept.
- **R2. The ratio vessels and the test vessel draw their rates.** Each vessel gets two short bars, "forward" and "reverse", in changes per second, worked out from the amounts the bars stand at (mass action with the reaction's coefficients) and gliding with them. At the start they differ; once settled they are equal, in every vessel, at different amounts. On the test vessel they show which rate is larger before Run and how they come together.
- **V1. The stress vessel draws its reactions and its rates.** Inside the window a joining event (reactant molecules meeting) and a splitting event (a product molecule coming apart) each flash where they happen, at the vessel's rates; under the window two bars give the forward and reverse rates now, with a tick at the rate before the change. The rates come from mass action on the vessel's partial pressures, so forward ÷ reverse = K ÷ Q exactly; temperature changes the two rate constants by their own barriers (forward barrier chosen, reverse = forward − ΔH); a catalyst multiplies both by the same factor the vessel already uses.
- **H1. The barrier view** beside the heated and the catalysed vessels: the energy hill of the reaction (flat, it is a diagram), with molecules in each well jiggling at heights spread by the temperature, and the ones that reach the top crossing over. Heating spreads the heights, and more climb the taller side. With iron powder a lower hill is drawn and both sides cross more often by the same factor.
- **H2. The hill clip moves.** The wells' particles hop over the top both ways; out of the deeper well, hops are rarer, which is why it holds more. Placed on q8 stage 2 as a neighbouring case (ΔG° −6 kJ/mol, not one of the cards).
- **M1. The meeting box.** A close-up of a few dozen molecules flying in straight lines and bouncing off the walls, each drawn as its atoms. Meetings of each kind are counted per second. A "Double" key doubles one gas; the meetings that involve it twice (HI with HI, NO₂ with NO₂) go up four times, the ones that involve it once double. In `react` mode (q5 stage 1) some H₂–I₂ meetings rearrange their atoms into two HI.
- **S1. The surface view.** A close-up of a crystal face in water: ions break off at a steady rate set by the surface, and ions that hit the surface stick at a rate set by how many are in the water. The beaker's tally line now reads from this view, so it follows the concentration. Used on q7 1 and 6, and (as CO₂ over CaCO₃/CaO) on q2 4.

## Progress

| Fix | Built | Stages it reaches |
| --- | --- | --- |
| R1 | Done: `pans-pan.js` `rates` (every changed particle rings; "changes per 10 s" graph under the amounts) | q1 1, 3, 4, 5, 6 |
| R2 | Done: `pans-ratio.js` `paintRatePair` on the ratio vessels and the test vessel | q2 2, 3, 6, 7; q3 1, 3, 4, 5; q2 4 (see below) |
| V1 | Done: `pans-stress.js` `rates` (reactions-per-second graph, rings in the window, a window legend) | q6 1, 2, 4, 5, 6, 7 |
| H1 | Done: `pans-hill.js`, linked to a vessel | q6 5 (both vessels), 6 (the catalysed vessel) |
| H2 | Done: `pans-hill.js` in ΔG° mode | q8 2 |
| M1 | Done: `pans-meet.js` `meet` (meeting box with "Double HI") and `swap` (one H₂ + I₂ → 2 HI, close up) | q2 3, q5 1 |
| S1 | Done: `pans-surface.js`, linked to a beaker | q7 1, 6 |

Changes from the plan:

- q6 8 got no rates: it is the summary stage and nothing changes in it.
- q3 5 got the rate bars (R2) only. A meeting box there would repeat q2 3.
- q2 4 is covered by R2 and not S1: the forward bar stays the same whatever the amount of solid, which is the point the stage makes.
- q5 1 got its own small loop (`swap`) and not a `react` mode of the meeting box. The stage needs to show one reaction, not to count meetings.
- The beaker's own tally line is unchanged; the crystal close-up beside it shows ions leaving and landing at the beaker's ion product.
- q6 5 asked which reaction absorbs heat, and the energy hill would draw that answer. It now asks which reaction makes more product when heated (still Vessel 2, same check), and the hill is the evidence for why.
- The meeting box on q2 3 stands to the right of narrower vessels and board, not under them: under them the table was too tall and the tiles fell under finger size on phones (`verify:bench`).

Checks: every new picture is an entry in `verify:visuals`; `tools/check-teeter-text.mjs` (now part of `verify:teeter`) paints every Teeter fixture at phone and desk scale, opening and solved, and fails on overlapping or escaping text. It found 14 text defects that were already there before this pass, plus 10 squeezed labels; all are fixed.

# Lodestone: why-audit (2026-12-10)

Owner's complaint: the benches show *that* something happens (a level flips, a bar jumps, a band goes dark, a vial is pulled) but not *why*, at the particle scale. A student sees the effect and reads the cause in a hint or a reward card, which is how a textbook does it. This audit asks, for every stage, what microscopic cause the question rests on, and whether the bench lets the student see that cause happening.

The first pass (`docs/visual-audit.md`) called Lodestone "almost all covered" because its ladders, strips and models draw electrons and ligands. Reading what each painter does showed that most of the causes are still words:

- **The energy ladder (`dshell`) is notation only.** It draws boxes at heights. Why 4s empties before 3d once the atom is an ion is a level that glides (q1 4, 5); nothing shows that 4s electrons spend most of their time far outside 3d and are held by less of the nucleus's charge. Why electrons fill singly before pairing (q1 1, 2) and why Co³⁺ loses a paired electron (q1 5) is a hint sentence ("electrons in the same orbital repel"); two arrows in one box sit still.
- **The ionization strip (`iestrip`) shows the jump but not its cause** (q2 1, 2). Its bars are coloured by the subshell each electron left. Why the first 3p electron costs four times as much is hint 3's sentence: "Electrons in a full inner shell sit much closer to the nucleus". Nothing shows the distance or the charge the electron feels.
- **The spectrometer (`spec`) shows a band going dark, but no light being absorbed.** A white beam goes in and a strip comes out with colours missing (q5 1, 5; q6 6). No photon meets a complex, and no d electron is lifted. That only happens on stage 3's ruler, a different instrument.
- **The magnet balance (`magnet`) shows a bar.** Why unpaired electrons are pulled and paired ones are not (q6 1, 5, 6, 7) is only the briefing's sentence: "Paired electrons cancel each other out". Nothing in the tube is drawn.
- **The six-ligand release (`cplx` `ring6`, q4 1) is a scripted glide.** Each ligand moves on a straight path from ring to octahedron at the same pace. No push between ligands is drawn, so "they repel" is still the briefing's word.
- **The d orbitals beside the ligands (`cfield`, q5 2) are a flat screen at 3D On.** The lone pairs stand up as balls but the lobes stay painted on the plate, so the spatial point of the stage (which lobes point at the ligands) is flat, against `CLAUDE.md`'s rule for orbitals.
- **The split ladder (`dsplit`) puts its electrons in all at once** (q6 3, 4). "Each new electron either pairs below the gap or crosses it" (q6 4's briefing) is never seen happening, and the pairing cost is a purple bar with no pair being pushed.

Out of scope, as in every why-audit: boss phases and the practice bank. Improvements to a shared instrument still reach the boss's stages.

Verdicts: **gap** (the cause is only in words, or not at all), **ok** (the cause is visible), **n/a** (no microscopic cause: a definition, notation, arithmetic, or a predict stage that must not show the result).

## Stage by stage

| Stage | Question rests on | Shown before | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 Vanadium | Two electrons in one orbital share its space and push each other harder than two in separate orbitals | Boxes; Test Energy draws an arc to an empty box | gap | P |
| q1 2 Iron | Same, at the sixth electron | Boxes | gap | P |
| q1 3 predict | (must not show the result) | clip | n/a | – |
| q1 4 Making Fe²⁺ | 4s electrons spend most of their time far outside 3d, and the inner electrons cancel more of the nucleus's pull on them | The 4s level glides above 3d at +1 | gap | A |
| q1 5 Cobalt(III) | 4s goes first (as 4); then the paired 3d electron is pushed by its partner | Levels glide; boxes still | gap | A + P |
| q1 6 The Sealed Drum | applies 4 and 5 to four metals | ladder | n/a | – (no room; A and P play on 4 and 5 just before, and P reaches it through the ladder) |
| q2 1 Calcium's Costs | The third electron comes from 3p, close to the nucleus, with few electrons inside it to cancel the pull | Bars coloured by subshell; small ladder | gap | A (with pull lines) |
| q2 2 Manganese's Costs | Same, after seven outer electrons | Bars; small ladder | gap | A (with pull lines) |
| q2 3 predict | (must not show the result) | clip | n/a | – |
| q2 4 Mn²⁺ and Fe²⁺ | Fe²⁺'s paired electron is pushed by its partner | Pair trembling apart, 3D lobes (12-08) | ok | – (pull lines left off: Slater's estimate ignores pairing and would show Fe²⁺ holding harder, the reverse of the measurement) |
| q2 5 Transition Metals | definition: an ion with a partly filled 3d subshell | ladder and its ions | n/a | – |
| q2 6 The Sealed Strip | applies 1 and 2 | sealed strip | n/a | – (an atom view would draw the sealed atom's electrons and name it) |
| q3 1 Ammonia on Copper | Ammonia takes water's places on the ion | Window swaps the ligands one a press; 3D flask of ions | ok | – |
| q3 2 predict | (must not show the result) | clip | n/a | – |
| q3 3 Counting Electrons | Both bond electrons come from nitrogen's lone pair | Electrons in their owner's colour, the pair moving into the gap | ok | – |
| q3 4, 5 Water / Chloride | Ligands bond until they crowd each other out; a bigger ligand crowds sooner | Shell of space filling, chloride drawn wider, extras pushed off | ok | – |
| q3 6, 8 Overall Charge, Sealed Drum | arithmetic on charges | meter | n/a | – |
| q3 7 Two Attachment Points | Both nitrogens of en bond at once | Backbone drawn joining two places | ok | – |
| q4 1 Six Around One | The ligands push each other apart until the pushes balance | A scripted glide | gap | R |
| q4 2 Four Around One | which model is flat, seen edge-on | models | n/a | – (the reason Pt²⁺ is square needs the d-orbital gap and pairing of q5 and q6, beyond AP; the reward no longer names a cause the bench does not show) |
| q4 3 predict | (must not show the result) | clip | n/a | – |
| q4 4–6 isomers | geometry, tried by turning | match plays every turn | ok | – |
| q5 1 What Blue Absorbs | Photons of one colour are taken up by the complexes; the rest pass | Strip with dark bands | gap | L |
| q5 2 Ligands Split the d Orbitals | The lone pairs come straight at two orbitals' lobes and between the other three's | Flat lobes and lone pairs; flat at 3D On | gap (3D) | O |
| q5 3 Gap Meets Light | A photon whose energy matches the gap lifts the electron | Ruler; the electron lifts when the matching colour is tapped | ok | – |
| q5 4 predict | (must not show the result) | clip | n/a | – |
| q5 5 The Band Moves | Ammonia widens the gap, so the complexes take up a different colour | Strip and gap line move | gap | L |
| q5 6 The Gap in Kilojoules | arithmetic on a reading | cursor | n/a | – |
| q5 7 No Color | An electron can be lifted only if there is one below and room above | Shine Light lifts it, or says it cannot | ok | – |
| q5 8 Two Cobalt Drums | reading the wheel against photon energy | wheel, plaque | n/a | – (dropped in the first pass: a gap per drum prints the answer) |
| q6 1 Two Iron Drums | Each lone electron is a tiny magnet that turns toward the field; a pair points opposite ways and cancels | A bar | gap | S |
| q6 2 predict | (must not show the result) | clip | n/a | – |
| q6 3 Pairing Against the Gap | Pairing costs energy because the two share one orbital and push each other | A purple bar | gap | P |
| q6 4 Which Counts Change | Each new electron either pairs below or crosses the gap, whichever costs less | The ladder fills at once | gap | F |
| q6 5 Ranking the Pull | More lone electrons, more tiny magnets turned | Bars | gap | S + F |
| q6 6 Cobalt Again | The complex that takes up red has a narrow gap and lone electrons; the field turns them | Strip and bar | gap | L + S |
| q6 7 The Sealed Drum | The pull counts the drum's lone electrons | Bars | gap | S (sealed: one net magnet per ion, no orbitals, which would name it) + F |

17 gap stages. Fixes:

- **A — atom view.** Beside the ladder (q1 4, 5) and the strip (q2 1, 2): the atom drawn to scale round its nucleus. The inner electrons (1s to 3p) are a tight cloud, 3d a band close outside them, 4s a wide shell far out, each a cloud of dots sampled from that subshell's distance spread, as dense as it has electrons. Distances and the charge each electron feels are Slater's estimates for the current ion, so they follow every removal (the clouds shrink as the ion's charge grows). Lines from the nucleus to an electron of each outer subshell, one per unit of charge it feels, show why 4s goes first and why 3p costs so much. The removed electron flies out of its cloud. At 3D On: a nucleus ball, a see-through core, and the clouds as points in 3D (4s round, 3d in the lobes of the orbitals that hold electrons), with the lines as rods.
- **P — pair push.** A pair in one box (`dshell`, `dsplit`) trembles apart, the way the strip's pair already does on q2 4.
- **L — light close-up.** Under the spectrometer's strip: the beam through the sample, magnified. Photons of each colour cross a row of complex ions. A photon of a colour the complex absorbs is taken up by an ion: the ion's d electron jumps its gap, drawn to that photon's energy, and falls back while the ion shakes (the energy becomes heat). Other photons pass on to the prism. "Add Ammonia" swaps each ion's four water ligands for ammonia and changes which photons are taken. At 3D On: ion balls with their ligands, photons as small coloured pulses, the jumping electron as an amber ball.
- **S — spins in the field.** The pole gap of the magnet balance becomes a magnified view of the tube: two complex ions, each lone electron an arrow (a tiny magnet), each pair two opposite arrows locked together. Switched off, the lone arrows point every way; switched on, field lines run across the gap, the lone arrows swing toward them and keep jostling, and the pairs do not turn. A sealed vial shows one net arrow per ion until it has been measured, then the same. The bench states the turn is drawn far stronger than it is. At 3D On: ions as balls, arrows as cones on rods.
- **R — ligands that push.** The release runs a repulsion simulation: six ligands on a sphere round the ion, each pushed by every other (more strongly the closer they are), with a small jostle that tips them out of the flat ring. An arrow on each ligand shows its net push; it shrinks to nothing as they reach the octahedron, where the pushes balance.
- **O — orbitals in 3D.** The five d orbitals stand up as see-through lobes in their real directions (dz² with its ring), each with six lone-pair balls closing in along the axes as the dial turns.
- **F — filling one at a time.** "Fill Lowest" puts the electrons in one by one, each placed by the same cheapest-first rule, so the student sees an electron pair below or cross the gap.

## Progress

All seven fixes are built (2026-12-10), covering the 17 gap stages.

| Fix | Where | Stages | Files |
|---|---|---|---|
| A | atom view beside `dshell` and `iestrip` (`atom: true`) | q1 4, 5; q2 1, 2 | `lode-atom.js`, `lode-shell.js`, `slater()` in `engine/lodedata.js` |
| P | pair push in every two-electron box | q1, q2, q5 3, 7, q6 3–5, 7 | `pairPush()` in `lode-draw.js` |
| L | the sample, magnified, under the strip (`lens`, on unless the spectrometer is fixed or sealed) | q5 1, 5; q6 6 | `lode-lens.js`, `lode-light.js` |
| S | spins in the pole gap | q6 1, 5, 6, 7 | `lode-spins.js`, `lode-magnet.js` |
| R | ligand repulsion on release, with push arrows | q4 1 | `ligandRelax()` in `engine/lodedata.js`, `lode-cplx.js` |
| O | the five d orbitals and six lone pairs standing up at 3D On | q5 2 | `dressCfield` in `lode-light.js` (the `cfield` solids claim is gone) |
| F | Fill Lowest places electrons one at a time, with each choice's price shown | q6 4, 5, 7 | `fillSteps()` in `lode-light.js` |

Also: the q4 2 reward no longer names a d-orbital cause the bench does not show.

Checks: every picture except R and F is in `verify:visuals` (paints at both settings, the plate keeps only words at 3D On, the dress moves, holds still under reduced motion, and follows the student's move). R stands up as the table's own solids (the push arrows are painted on the plate under the balls), and F is orbital-box notation on a live screen, so neither has a dress of its own to check; both were checked by rendering the 3D Off painter frame by frame in node. Not checked: the 3D On views in a browser, and the phone layout of the four widened benches (q1 4, 5; q2 1, 2 now span 146 of the table's 150 units).

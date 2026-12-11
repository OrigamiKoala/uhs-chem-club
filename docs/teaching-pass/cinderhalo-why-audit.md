# Cinder Halo: why-audit (2026-12-10)

The owner's complaint: the benches show *that* something happens but not *why*. The student sees the result, then reads the cause in a briefing, hint or reward card, which is how a textbook does it. For each stage, this audit names the particle-scale cause the question rests on and checks whether the bench lets the student watch that cause happen.

The first pass (`docs/visual-audit.md`, 2026-12-08) found no Cinder Halo gaps. This pass asks the stricter question for every stage: not only "can it be solved without a picture?", but "is the phenomenon also shown happening, particle by particle?"

What the benches did before this pass, by instrument (read from the painters, not the briefings):

- **Counter rig** (`ncount`): a block of grey discs ("Atoms") and tracks streaming from the block's right edge. No atom is ever seen giving off a track. The number of tracks a second was `clamp(rate / 220, 1.5, 12)` of the source's rate *per gram*, so 1 g, 2 g and 3 g of ore drew the same number of tracks: the drawing contradicted the counts on `q1` 6. With a shield in, the track simply ends at the sheet; nothing shows what happens inside it.
- **Nucleus view, following the chart** (`nnuc` `follow`): the picked nucleus and two bars, "Proton repulsion" scaled as Z(Z−1)/(82·81) and "Strong-force hold" as A/208. Both scales were made up, and nothing showed which particles push or hold which. The file's header promised lines for both; they were never drawn.
- **Decaying sample** (`ndecay`): a decayed nucleus turned dark, as if it had vanished. It does not vanish: it becomes another nucleus, and something leaves it.
- **Balance** (`nscale`): two pans and their masses. Nothing shows where the missing mass went.
- **Binding-energy curve** (`ncurve`): the curve only.
- **Splitting chamber** (`nchain` `split`): the uranium disc was replaced by two smaller discs that slid apart at an even pace. Nothing showed the neutron's effect, the push that drives the halves apart, or where their energy goes.

Scope: every stage of the six benches. The boss (`boss-core`) re-tests earlier benches and is out of scope, as in earlier passes; it still gets every change to a shared instrument.

Verdicts: **gap** means the cause is only in words, or nowhere. **ok** means the cause is visible. **n/a** means there is no particle-scale cause to show (arithmetic, a chart reading, or a predict stage, which must not show the result). **dropped** means a picture would print the stage's answer; the reason is given.

## Stage by stage

| Stage | Question rests on | Shown before | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 The Clicking Ore | Some nuclei in ore A throw out a particle on their own; iron ore's never do | Tracks from the edge of a grey block | gap | N1 |
| q1 2 Clicks From Nowhere | Radiation arrives from outside; lead stops it | Tracks from above and below, stopped by the housing | ok | – |
| q1 3 Which Element Now | Two protons leave the nucleus | Nucleus view | ok | – |
| q1 4 predict | – | – | n/a | – |
| q1 5 The Cold Count | Temperature is how fast whole atoms move and bump. A bump presses only the electron clouds; the nucleus deep inside is never reached, so it decays at its own pace | Atoms jiggle slower; the reason is in the reward card | gap | N2 |
| q1 6 Twice the Ore | Every nucleus has the same chance of decaying each second, so twice the nuclei give twice the decays | 2 g and 3 g drew the same number of tracks | gap | N1 |
| q1 7 Where the Warmth Comes From | Radiation stopping in steel shakes its atoms | Drum wall close-up | ok | – |
| q1 8 The Sealed Drums | as stage 1 | rig | gap | N1 |
| q2 1 Between the Plates | A charged particle is pulled toward the opposite plate | Tracks bend | ok | Drawing the particle at the head of each track was dropped: on stage 2 a 2-proton, 2-neutron cluster would print which source is alpha |
| q2 2 Heavy and Positive | as stage 1 | Tracks bend | ok | – |
| q2 3 predict | – | – | n/a | – |
| q2 4 Paper, Aluminum, Lead | Each ion a particle makes costs it energy. Alpha (charge +2, slow) pulls an electron off nearly every atom it passes and is spent within paper; beta does so less often and gets further; gamma, uncharged, passes most atoms untouched | Ion dots in the air; the track ends at the sheet | gap | N3 |
| q2 5 Inside the Body | Dense ionizing breaks many molecules in a few cells | Trails and broken molecules | ok | – |
| q2 6 The Mixed Source | as stage 4 | as stage 4 | gap | N3 |
| q3 1, 3, 4, 5, 6 | The particle that leaves, or the nucleon that changes | Nucleus view plays each decay | ok | – |
| q3 2 predict | – | – | n/a | – |
| q3 7 Uranium to Lead | Steps on the chart | Chart walk | n/a | – |
| q4 1 The Stable Squares | Reading where stable nuclei sit | Chart | n/a | – |
| q4 2 predict | – | – | n/a | – |
| q4 3 Repulsion and the Strong Force | Every proton pushes every other proton, near or far; the strong force holds only touching neighbours. Extra neutrons add hold and spread the protons out, adding no push | Two bars on made-up scales | gap | N4 |
| q4 4, 5, 6 Too Many / Too Few / Past Lead | Which decay moves a nucleus onto the band | Chart arrows | dropped | Playing the decay inside carbon-14, oxygen-15 or polonium-210 would print which decay. The nucleus view plays every decay on q3 1–6 |
| q4 7 The Ratio | arithmetic | – | n/a | – |
| q5 1, 3, 4 | Each nucleus decays at its own random moment and becomes a different nucleus | Dots turn dark, as if gone | gap | N5 |
| q5 2 predict | – | – | n/a | – |
| q5 5 The Rate Constant | arithmetic | – | n/a | – |
| q5 6 The Carbon Clock | A living tree keeps taking in carbon dioxide, some made with carbon-14 in the air, so its share stays steady; after it dies nothing replaces what decays | The briefing says so | gap | N6, and N5 on the grid |
| q5 7 The Unlabelled Vial | reading a half-life | – | n/a (N5 reaches it) | – |
| q6 1 predict | – | – | n/a | – |
| q6 2 The Balance | As the parts are pulled together by the strong force, energy leaves as a gamma ray; the nucleus is lighter by that energy's mass | Two pan masses | gap | N7 |
| q6 3 Mass Into Energy | the same energy, needed to pull the nucleus apart again | Two pan masses | gap | N7, printing no energy (that is the stage's answer) |
| q6 4 Held Tightest | A small nucleus has most of its nucleons at the surface, touching few others. In a large one each proton is pushed by every other proton. Iron sits between | The curve | gap | N8 |
| q6 5 Splitting Uranium | The neutron sets uranium-235 wobbling; once it stretches into two lobes, the push between their protons drives them apart, and their speed becomes heat in the fuel | Two discs slide apart at an even pace | gap | N9 |
| q6 6 The Chain | Rods catch neutrons | Neutron paths stopped at the rods | ok | – |
| q6 7 Joining Hydrogen | Whether joining or splitting releases energy | Balance and curve | dropped | Playing the joining would print which releases energy. The same joining (2 protons and 2 neutrons into helium-4) plays on stages 2–3 (N7) |

Tally: 45 stages (boss excluded), **15 gaps**, 14 ok, 13 n/a, 4 dropped.

## The fixes

Every new view is a pure function of the stage's state and a clock, laid out once in fixture units (`lantern-scene.js`'s scene contract): the flat painter draws it at 3D Off; at 3D On the same layout stands up as balls, rods and see-through spheres while the plate keeps the words. Each follows the student's card, dial or key, and holds still under reduced motion.

- **N1. Atoms that fire** (`ncount`, q1 1, 6, 8, and every rig in q2 and the boss). Each track now leaves from one atom of the sample, which flashes as it does. The sample holds 12 atoms per gram (12, 24, 36), each with the same chance per second, so tracks come in step with the grams: twice the ore, twice the tracks. Iron ore's atoms never fire.
- **N2. Atoms bumping, nuclei decaying** (`nheat`, q1 5). Under the rig, six atoms of the ore, each a see-through electron cloud round its nucleus (stated as drawn about 2,000 times too big). They fly and bump at speeds in step with the square root of the absolute temperature set on the rig; a bump presses the two clouds. Each nucleus decays at moments that do not depend on the temperature at all. Tallies over the last 10 s: bumps rise with temperature, decays do not.
- **N3. Inside the shield** (`nstop`, q2 4, 6). Under the rig, the shield in the slot as columns of atoms (more and larger atoms in lead), not to scale. One particle at a time from the seated source enters with a full energy bar. Each atom it ionizes loses an electron, which flies off, and the bar drops one step. Alpha ionizes at every atom, beta at fewer, gamma almost never; whether each particle gets through follows the counter's own planner (`tracksOf`).
- **N4. Pushes and holds** (`nnuc` `follow`, q4 3). The picked nucleus in 3D, packed nucleon by nucleon. One proton at a time is lit: a thin line to every other proton (the push reaches across the whole nucleus) and a thick link to each nucleon touching it (the strong force reaches only those). Under it, push and hold per nucleon in MeV, from the liquid-drop estimate (stated), with a mark for the push if the nucleus had only as many neutrons as protons.
- **N5. A decay leaves something else** (`ndecay`, q5 1, 3, 4, 6, 7). A decayed nucleus is drawn as the nucleus it became (xenon-131, nitrogen-14, technetium-99), named in a key on the plot; as the clock moves, each one that decays flashes and sends out its beta particle or gamma ray.
- **N6. The carbon clock** (briefing picture `carbon-clock`, q5 6). A living tree takes in carbon dioxide; now and then a carbon-14 atom in the wood decays to nitrogen-14 and a new one arrives from the air, so the count holds. The tree is cut; nothing arrives, and the count falls.
- **N7. Joining and pulling apart** (`njoin`, q6 2, 3). Under the balance: the left pan's protons and neutrons. With two of each, they are pulled together, touching links light, and a gamma ray leaves. Then a gamma ray of the same energy arrives and the nucleus comes apart. No energy is printed.
- **N8. Neighbours and pushes** (`nnbr`, q6 4). Beside the curve, the nucleus of the point tapped, packed in 3D. One nucleon at a time is lit with its touching links. Two readings from the packing itself: the average number of touching neighbours (3 for helium-4, levelling off near 9 for the heaviest) and how many other protons push each proton.
- **N9. The split, as it happens** (`nchain` `split`, q6 5). The neutron enters; the nucleus wobbles, stretches, and pinches into two lobes with push lines between their protons. The lobes fly apart, faster as they go, three neutrons leave, and the fragments stop against the fuel atoms at the window's edges, which shake harder.

## Progress

| Fix | Built | Stages it reaches |
| --- | --- | --- |
| N1 | built: `nuke-count.js` (atoms per gram, each track starts at the atom that fired) | q1 1, 6, 8 |
| N2 | built: `nuke-why.js` `nheat` | q1 5 |
| N3 | built: `nuke-why.js` `nstop` | q2 4, 6 |
| N4 | built: `nuke-nuc.js` (push and hold beside the chart) | q4 3 |
| N5 | built: `nuke-decay.js` (parent, daughter, what leaves) | q5 1, 3, 4, 6, 7 |
| N6 | built: `scenes-matter.js` `carbon-clock` | q5 6 |
| N7 | built: `nuke-why.js` `njoin` | q6 2, 3 |
| N8 | built: `nuke-why.js` `nnbr` | q6 4 |
| N9 | built: `nuke-split.js`, drawn by the chain in `nuke-scale.js` | q6 5 |

All built 2026-12-10. Also fixed while checking the pictures: the balance's difference line sat over the Add keys (q6 2) and over the heavier pan's mass (q6 5); it now sits under the lighter pan. Each moving picture is in `verify:visuals`; `tools/verify-cinderhalo-why.mjs` (run by `verify:cinderhalo`) checks the physics each one shows.

## The older instruments at 3D On (2026-12-10)

Until this change the counter, the decay grid, the balance, the decaying nucleus and the chain chamber were still painted as a flat picture laid on the plate at 3D On (`liveDress`, `lode-3d.js`), which broke `docs/visual-audit.md`'s rule that particles are never a flat card at 3D On. Each now lays its particles out as a scene (`lantern-scene.js`): `paintScene` draws it flat at 3D Off, and at 3D On `sceneDress` stands the same layout up while the plate keeps only words, numbers, keys, the window wells and the fixed apparatus (plates, shield sheet, tube, lead housing, control rods).

| Instrument | What stands up at 3D On | Notes |
| --- | --- | --- |
| `ncount` (`nuke-count.js` `rigShapes`) | the sample's atoms, the ring round an atom as it fires, alpha and beta tracks as rods, their ions as beads, gamma rays and background gamma rays as waves, the tube's counting lamp | A fading track or ring now darkens toward the window's black instead of turning see-through (a scene has no transparency; `fadeTo` in `nuke-draw.js`). Ions behind an alpha track are 1.2 apart, not 0.9, to keep the count of beads down; still many times denser than beta's 4.5. |
| `ndecay` (`nuke-decay.js` `gridShapes`) | every nucleus of the grid, and what each gives off as it decays | The nuclei now shake slightly in place (the atoms of a solid), so the grid is alive between taps. What leaves stops at the grid's edge instead of flying over the plot. The key's colour swatches on the plot are now small squares: the plot is a graph and stays flat. |
| `nscale` (`nuke-scale.js` `scaleShapes`) | the post, beam, hangers and pans as metal rods; free protons and neutrons; helium-4, hydrogen-2, uranium-235, barium-141 and krypton-92 as nuclei packed in 3D, turning slowly | The brown blocks that stood for hydrogen-2, uranium-235 and the fragments are now packed nuclei of their real proton and neutron counts. A light nucleus keeps its nucleons at the free ones' size; a heavy one is drawn shrunk (not to scale; the pan's label names it). |
| `nnuc` decay view (`nuke-nuc.js` `decayShapes`) | the parent nucleus packed in 3D (it was a flat sunflower of discs), turning slowly; the alpha particle, electron, positron (ringed), captured electron and its shell, the gamma ray, and the enlarged, ringed nucleon that changes | What leaves or changes is now the topmost nucleon of its kind, which stays on top as the nucleus turns, so it is in sight from above at both settings. |
| `nchain` chain mode (`nuke-scale.js` `chainShapes`) | each generation's fissions, the neutron paths, and a neutron flying along each path, on to the next column or into the rod that soaks it up | |

The binding-energy curve, the chart of nuclides and the decay plot stay flat: they are graphs. `tools/verify-visuals.mjs` has fifteen new entries (counter with plates, with temperature keys, with a shield; decay grid with one and two samples; balance built, named, with the split and with hydrogen-2; the chain; the decaying nucleus in alpha, beta, positron, capture and gamma). Each passes: paints at both settings, the plate draws no particle arcs at 3D On, the dress moves, holds still under reduced motion and follows the student's change.

Not checked here: how these look in the browser (the owner tests). Look at whether the counter's track rods and ion beads read clearly against the dark window at 3D On, and whether the standing uranium nucleus on q1 3 and q3 hides the plate's words beside it.

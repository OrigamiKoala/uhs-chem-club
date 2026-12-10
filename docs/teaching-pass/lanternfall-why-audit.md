# Lanternfall: why-audit (2026-12-10)

The owner's complaint: the benches show *that* something happens but not *why*. The student sees the result, then reads the cause in a briefing, hint or reward card, which is how a textbook does it. For each stage, this audit names the microscopic cause the question rests on and checks whether the bench lets the student watch that cause happen.

The first pass (`docs/visual-audit.md`, 2026-12-08) closed three Lanternfall gaps: the pull picture on `q8-trends` 5, the comparison atom on `q7-pes` 6–7, and the same-spin pair panel on `q6-filling` 8–9. This pass asks the stricter question for every stage: not only "can it be solved without a picture?", but "is the phenomenon also shown happening, particle by particle?"

What the benches did before this pass, by instrument (read from the painters, not the briefings):

- **Photocell** (`optics` `cell`): photons drawn as coloured bars flying to the plate; a photon either sets one white dot flying or fades on the plate. Nothing shows what holds an electron in the metal, so "too little energy" is a word, not a picture.
- **Prism band** (`optics` `band`): the band only. No atom, no electron, no photon, for a glowing tube, a filament or light through cool gas.
- **Energy ladder** (`optics` `ladder`): rungs and an arrow for the last jump; the line is written on a separate strip. The photon the drop makes is not drawn.
- **Energy test** (`shells` `well`): a fixed basin icon with the verdict in words ("PAIRED ELECTRONS REPEL", "CAN FALL TO 2S").
- **Photoelectron chamber** (`pes` `chamber`): bins fill with dots; the atom's rings are drawn still. Nothing leaves the atom.
- **Ion radius reader and electron adder** (`trends` `sizer`, `gain`): a number and a bar.
- **Pull gauge** (`trends` `spring`): numbers only, except stage 5, which draws the pull picture.
- **Spectrophotometer** (`cuvette` `spectro`): a number, a transmittance bar and the strip of light that gets through. No ion, no photon.

Scope: every stage of the ten benches. The boss (`boss-eater`) re-tests earlier benches and is out of scope, as in the earlier passes; it still gets every change to a shared instrument.

Verdicts: **gap** means the cause is only in words, or nowhere. **ok** means the cause is visible. **n/a** means there is no microscopic cause to show (notation, arithmetic, a pure observation of light as a wave, or a predict stage, which must not show the result). **dropped** means a picture would print the stage's answer; the reason is given.

## Stage by stage

| Stage | Question rests on | Shown before | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 Red to Violet | Crests that move at one speed and stand closer together pass a point more often | Two moving waves at one speed | ok | – |
| q1 2 predict | – | – | n/a | – |
| q1 3 Time a Pulse | measurement | pulse timer | n/a | – |
| q1 4 One Scale | same reasoning as stage 1 | ruler | n/a | – |
| q1 5 typed | arithmetic | – | n/a | – |
| q2 1 Light on Metal | A photon gives its energy to one electron, which climbs out of the metal | Photons and white dots | gap | L1 |
| q2 2 predict | – | – | n/a | – |
| q2 3 Removing Electrons | A red photon lifts an electron less than the climb out of sodium, so it falls back; brightness only sends more such photons | A red bar fades on the plate | gap | L1 |
| q2 4 More Light | More photons each second lift more electrons, each by the same amount | More dots, same speed | gap | L1 |
| q2 5 Three Plates | Each metal's climb out is a different height | Thresholds on the dial | gap, part dropped | L1 without the climb's height: drawing each metal's climb would print the order |
| q2 6 typed | The photon's energy is the climb plus what is left as motion | Plaque | gap | L1 with the photon's lift split into climb and speed |
| q3 1 predict | – | – | n/a | – |
| q3 2 Filament and Tubes | A gas atom's electron drops between fixed levels, so only some colours leave; a hot solid's packed, jostling atoms give every colour | The band | gap | L2 |
| q3 3 Name the Gas | matching lines (each element's own levels) | band, strips | ok (L2 also plays here) | – |
| q3 4 Hydrogen's Red Line | One drop gives one photon carrying the drop's energy | Rungs, arrow, a line on a strip | gap | L3 |
| q3 5 Light Through Cool Gas | An atom takes a photon only when it matches a climb, then sends it off in any direction | Dark lines in the band | gap | L2 |
| q4 1 predict | – | – | n/a | – |
| q4 2 Measuring the Cloud | each measurement is a dot | dots | ok | – |
| q4 3 Particle and Wave | single hits build the ring pattern | dots, shots | ok | – |
| q4 4 Waves That Fit | crests meeting crests or troughs | ring wave | ok | – |
| q4 5, 6 shapes | observation | 3D clouds | ok | – |
| q5 1–5 | notation (addresses, Pauli, capacity) | boxes | n/a | – |
| q6 1 Five for Boron | An electron above an open lower orbital drops into it and gives out light, so that arrangement had energy to spare | Basin icon, words | gap | L4 |
| q6 2 Six for Carbon | Two electrons in one orbital crowd each other and repel; in separate orbitals they are farther apart | "PAIRED ELECTRONS REPEL" in words | gap | L4. The spin half (same spin is lower) is dropped here: the same-spin pair panel would print which spin; it plays on stages 8–9 |
| q6 3 Writing Oxygen | notation | – | n/a | – |
| q6 4 predict | – | – | n/a | – |
| q6 5 Place the Nineteenth | 4s is lower than 3d because a 4s electron spends more time close to the nucleus, inside the inner electrons | Rows drawn at their energies | gap | L4 (the 3d electron drops to 4s) and L5 |
| q6 6 Scandium | same filling rule | Basin icon | gap | L4 |
| q6 7 Chloride | counting electrons | – | n/a | – |
| q6 8, 9 exceptions | same-spin pairs | pair panel (12-08) | ok | – |
| q7 1 predict | – | – | n/a | – |
| q7 2 The Weakest Light | Light removes only electrons held less tightly than its energy; the outer one is held least | Bins fill; atom rings still | gap | L6 |
| q7 3 Name the Specimen | counting peaks | strip | n/a | – |
| q7 4 Oxygen, Fluorine, Neon | More protons pull the same two inner electrons harder | Bins; proton count on cards | gap | L6 with pull lines on the inner shell, one per proton (the count is already printed on each card) |
| q7 5 Subshells | reading peaks | strip | n/a | – |
| q7 6, 7 | where each removed electron comes from | comparison atom (12-08) | ok | – |
| q8 1 Shielding | inner electrons block pull lines | shield picture | ok | – |
| q8 2 predict | – | – | n/a | – |
| q8 3 Across a Period | More charge felt pulls the same shell in harder | Charge felt as a number | gap | L7: the pull picture with the electron at one drawn distance, so the lines show the pull and the cards stay one size until ordered |
| q8 4 Down a Group | Same pull, one more shell each | Number; shells on cards | gap | L7, as stage 3 |
| q8 5 Removing an Electron | pull and distance | pull picture (12-08) | ok | – |
| q8 6 Boron's Dip | Boron's outer electron is in 2p, which spends less time inside the 1s electrons than 2s does, so it is held less tightly | Subshell rows; cost as a number | gap | L5 (2s against 2p) |
| q8 7 Ions | The added electron repels the others; the same nucleus holds more electrons less tightly, and the shell spreads | Radius as a number and a bar | gap | L8 |
| q8 8 Gaining an Electron | The arriving electron is pulled in by the charge it feels, and the energy it loses leaves the atom | A number | gap | L8 (carbon only, the atom the bench measures; drawing N, O and F would answer) |
| q8 9 Pull in a Bond | A shared electron is pulled like an outermost one | Numbers | gap | L7 (the measured pull picture, as stage 5) |
| q9 1 predict | – | – | n/a | – |
| q9 2 Complementary Colour | Copper ions take orange photons out of white light; the rest reaches the eye | Strip with a dark band | gap | L9 |
| q9 3 Peak Absorbance | The ions catch photons of one colour more often than others | A number per wavelength | gap | L9 |
| q9 4 Concentration and Absorbance | More ions in the beam catch more photons; each layer takes the same share, so absorbance adds up in step | A number and a bar | gap | L9 |
| q9 5 Calibration Line | arithmetic on the line (stage 4 shows the cause) | sheet | n/a | – |
| q9 6 What Each Light Does | molecule motion | animated molecule | ok | – |
| q9 7 Three Readings | dropped in the first pass (`visual-audit.md`) | plaque | dropped | – |

Tally: 52 stages (boss excluded), **25 gaps**, 13 ok, 13 n/a, 1 dropped (plus the two part drops noted in q2 5 and q6 2).

## The fixes

Every view is a pure function of the stage's state and a clock (`table/kits/lantern-scene.js` lays it out once; the flat painter draws it at 3D Off, and at 3D On the same layout stands up as balls, rings and rods while the plate keeps the words). Each follows the student's dial, piece or key, holds still under reduced motion, and is an entry in `verify:visuals`.

- **L1. Inside the plate** (`optics` `surface`, q2 1, 3–6). A close-up of the plate's surface beside the photocell. Metal ions in rows hold free electrons among them. Each photon from the lamp (drawn as a short wave in its colour, one for each photon the tube shows) reaches one electron and lifts it by the photon's energy. A dashed line marks the climb out of the metal (the work function) at its true height against the photon's lift, both on one energy scale. An electron lifted past the line leaves, at the drawn speed the meter reads; one lifted less is pulled back among the ions. Brightness sends more photons and lifts no electron higher. On q2 5 the climb's line is left out, because the three heights would print the order; the electrons still leave or fall back. On q2 6 the lift is split: the part that makes the climb, and what is left as motion.
- **L2. Inside the source** (`optics` `inside`, q3 2, 3, 5). Under the band. A tube: a few gas atoms far apart, struck by electrons of the current. A struck atom's electron moves to an outer ring and falls back to an inner one, and a photon leaves in the colour of one of that gas's lines (from `LINES`), so only those colours ever leave. The filament: packed atoms shaking hard, giving off photons of every colour (stated as simplified). A cool cell in the holder: filament photons of every colour cross the gas; a photon in the colour of one of the gas's lines is taken by an atom, whose electron moves out, and the atom then sends a photon of that colour off sideways, out of the beam. Every other photon passes straight through.
- **L3. The drop's photon** (`optics` `ladder`, q3 4). After each drop, a photon leaves the arrow: a wave in the line's colour whose crest spacing grows with the wavelength. The ladder is an energy diagram, so it stays flat at both settings.
- **L4. Inside the atom, on the energy test** (`shells` `well`, q6 1, 2, 5, 6). The basin icon is replaced by the rack's own electrons on rings at each subshell's mean distance (`reachPm`). After Test Energy: an electron above an open lower orbital moves into it and gives out a photon. Two electrons put in one 2p orbital while another is empty tremble and push apart, then one moves to the empty orbital. A lowest-energy arrangement stays as it is.
- **L5. Time near the nucleus** (`shells` / `trends` `reach`, q6 5, q8 6). A flat graph, beside the bench: how often the electron is found at each distance from the nucleus, for 4s and 3d, or 2s and 2p (hydrogen's radial shapes, `r²R²`). The band where the inner electrons sit is shaded, and the part of each curve inside it is drawn ten times taller and filled, with the share of the time spent there (4s 0.59 % against 3d 0.05 %; 2s 3.5 % against 2p 0.41 %). Built as a graph rather than as dot clouds: the claim is a share of time against distance, which a graph shows exactly and a cloud only roughly. An electron inside the band feels nearly the whole nucleus.
- **L6. Electrons leaving the atom** (`pes` `ionize`, q7 2, 4). A close-up beside the chamber of one atom of the specimen last fired, its subshells as rings, most tightly held innermost. Photons arrive one at a time; each knocks out one electron held less tightly than the light's energy, which leaves faster the more energy is left over. Electrons held more tightly are never knocked out. On q7 4 the innermost ring carries one pull line per proton.
- **L7. The pull picture on more stages** (`trends` `spring`, q8 3, 4, 9). Stages 3 and 4 draw the electron at one stated distance, so the lines show the pull and nothing gives the sizes away. Stage 9 draws it at the measured distance, as stage 5.
- **L8. Ions and an arriving electron** (`trends` `swell`, `arrive`, q8 7, 8). Beside the radius reader, the atom to scale with its outer electrons, each pushed by its neighbours; adding an electron sends one more in, and the ring eases out to the measured radius. Beside the adder, one electron arriving: pulled in along the pull lines of the charge it feels, it joins the outer shell, and a photon carries the released energy away.
- **L9. Inside the cuvette** (`cuvette` `beam`, q9 2–4). Beside the spectrometer, a slice of the cuvette between its glass walls holds copper ions, one per 1 mmol/L (water not drawn). Photons cross from the lamp's side to the detector's. Of every ten, the share an ion takes is the share that does not get through: 1 − 10^(−A) at the dial's wavelength (`spectroRead`), or for white light the strip's own share at each photon's colour (`gotThrough`), so orange photons are the ones taken. A taken photon ends at an ion: its electron moves out to a higher level, drops back without sending the light out again, and the ion shakes (the energy is now heat). An empty cuvette takes nothing; more drops put more ions in the beam.

## Progress

| Fix | Built | Stages it reaches |
| --- | --- | --- |
| L1 | built | q2 1, 3, 4, 5, 6 (`optics-surface.js`) |
| L2 | built | q3 2, 3, 5 (`optics-inside.js`) |
| L3 | built | q3 4 (`optics-draw.js` `paintLadder`) |
| L4 | built | q6 1, 2, 5, 6 (`shells-well.js`; the old basin icon and its 3D pillar are in `archive/2026-12-10/shells-well-pillar/`) |
| L5 | built, as a graph | q6 5, q8 6 (`lantern-reach.js`) |
| L6 | built | q7 2, 4 (`pes-ionize.js`) |
| L7 | built | q8 3, 4 (one stated distance, 150 pm), 9 (measured distance) |
| L8 | built | q8 7, 8 (`trends-ions.js`) |
| L9 | built | q9 2, 3, 4 (`cuvette-beam.js`) |

Every moving view (all but L5's graph and L3's flat ladder at 3D On) shares `lantern-scene.js` and is an entry in `verify:visuals`: it paints at both settings, keeps only words on the plate at 3D On, stands up in under 260 meshes, moves, holds still under reduced motion and follows the student's change. Held by `tools/verify-lanternfall-why.mjs` (run by `verify:lanternfall`): every named stage carries its close-up, a tube sends out only its gas's line colours, 2s and 4s spend far more time inside the inner band than 2p and 3d, and the copper ions take the most photons at 630 nm, none from an empty cuvette, and more with more drops. Not yet seen in a browser.

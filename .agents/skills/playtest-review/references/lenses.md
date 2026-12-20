# What the owner notices

Drawn from the owner's audits, 11-01 to 12-16 (open ones in `docs/feedback-*.md`, older ones under
`docs/archive/<date>/`). Each heading is a
kind of problem; each bullet is a real note, shortened. Use these to calibrate what counts as a note. They
are examples, not a checklist to tick: new kinds of problems are welcome.

## 1. Words a beginner cannot follow

- Vague or odd questions: "What does 'resolve' mean?"; "'Where round the nucleus' is so vague."
- Made-up or euphemistic names for real things: "room" for volume, "push" and "gauge" for pressure,
  "needle" for charge, "cutter", "shaker", "reader" (it is a scale), "Relay mast" (say "Radio"),
  "Tray the samples" (say "Sort the samples").
- Jargon in debriefs and warnings: "a charge must give more than the depth", "put in so far: 404",
  a warning that is "all gibberish I can't decipher".
- Terms used before they are introduced: "node", Kelvin, the ideal gas law hinted but never stated,
  "testing with lead", calibration, line of best fit, a "grey powder" never introduced.
- Labels that say nothing: "all solid" vs "hard crust" vs "tiny lump"; "Less time taken by ___" (use
  "Red is faster", "Violet is faster", "Neither is faster"); "Filed" story sections nobody understands.
- The question must follow from the premise: going from cutting basalt to "how much energy does it take
  to pull strong bonds apart?" is a non sequitur. Say "oxygen (8 electrons)" where the count matters.
- Rephrase to the plain version: "Would a triple bond between two carbons be shorter or longer than a
  single bond?"; "KE_electron = E_photon − W"; "If there are 72 grams of water and each mole weighs 18
  grams, then there are 4 moles of water."
- Questions should be short and plain: "How do we separate the ions?"; "How do we measure how reactive
  acids are?"; "When the barrier is removed, where will the four particles end up?"
- Bad grammar and words used in odd senses: "the grammar sucks"; "you can't 'boil much higher', but you
  can 'boil at a higher temperature'"; "measures that count of arrangements" gives a "just trust me bro"
  vibe. Precise does not mean full of jargon.
- Euphemism instead of the real word: "Carry the jar" (say "Heat the water"), "settle" (say "Run"),
  "Larger"/"Smaller" for scaling a reaction (say "Duplicate"/"Remove", or "Double reaction"), "SPREAD"
  for entropy, entropy going "up"/"down" (say "increases"/"decreases"), "balance counts more atoms" (say
  "so the mass increases"), "known base", "reading", "recipe". Don't dance round words everyone knows:
  just say "density".
- Unexplained abbreviations and half-labels: "exp" (say it means $e^x$), "electroneg" (say "EN", and show
  which atom it belongs to), "extra O", "on", "Nearly all ___" (say "Nearly all ionized").
- Never call anything "simple", "easy" or "the simplest case": it discourages a student who is stuck.
- Answer a yes/no question directly: "No, this is not possible."
- The premise must be physically meaningful: samples can't be "exothermic" (dissolving is); there is no
  such thing as "the heat of a shaft"; an opening "contradiction" must puzzle someone who knows no
  chemistry yet. Audit every opening question in a world for this.
- Rename UI to say what it is: "What you may use" became "Helpful Information"; "Case Board" became a
  "Briefing" button in the navbar.

## 2. Cannot operate it

- A piece cannot be picked back up (picking up the lens picks up the sample under it).
- No way to correct a mistake (an O=O bond cannot become O–O).
- No way to pass: no flip button; samples covered so the instrument cannot read them.
- A meter that never moves from 0; clicking does nothing; a dial that only moves in small jumps instead
  of dragging smoothly; a dial with only 200 and 400 when the answer is near 300.
- A control blocked by another piece (cannot turn the dial with the conductivity meter in the way).
- Calculator "Use value" fills "4.8e14" into a "___e14" box instead of "4.8".
- Unclear how to submit; leaving the bench leaves the stage bars on screen and the nav buttons dead.
- A stage that cannot be passed at all (12-15: the second proton-transfer stage).
- The scientific calculator must sit above the 3D bench so dragging it never tilts the bench.
- The tour must name the button to press ("which button releases base?").
- Instruments whose use is a mystery: "I have no clue how to operate it", "I have no clue what the needle
  does", "I can't figure out how to use the protractor intuitively" (clicking three atoms is better).

## 3. Giveaways

- The tour performs the answer ("power 4 is the answer").
- A word on the bench gives it away ("unchanged"); cards say "protons" when that is what is being found;
  the scale shows the element name.
- Matching colours of the plates under the atoms let you sort without thinking.
- Lines turn golden when right ("lines on the strip that fall on the line ___").
- Miss messages that give the answer away ("Please check all error messages").
- A worked case or later stage that reuses a reaction whose K the student already knows.

## 4. Busywork, duplicates, useless tools

- Dragging + to one side of a tray teaches nothing.
- A stage, bench or explainer that repeats an earlier one: "I'm pretty sure we already did it",
  "This bench feels the exact same as the previous bench".
- A tool that does not help solve the stage (the electron remover); a straightedge that shows no slope or
  intercept, or a line through the points without saying what a line of best fit is.
- Several detectors would be simpler than moving one detector around.
- Separate windows where a button beside the existing one would do ("Read element" next to "Tip Sample").
- Irrelevant pieces on the bench: an Argon card, butane, the probe, water and hexane, BaSO₄ in a
  problem about something else, iron in a water stage. Remove what the stage does not use.
- A predict stage the student has no way to predict, or one unrelated to the stage after it.
- A "Check" button where the ledger could update by itself.

## 5. Layout and looks

- Overlaps from the player's point of view; fix by moving objects, not the camera.
- Labels cut off ("Sample A" partly hidden), text under a handle, labels hidden under trays.
- Cards that do not fit their slots, trays or "pulled"/"not pulled" boxes; samples too big for the tray;
  protons and neutrons too big to fit in the nucleus.
- Benches that look randomly dropped: put the workstation nearest the player without falling off the
  bench, reference data above it, operations in a row, fill empty space.
- Too dark to see; concentration labels too small; foreshortened readouts too small to read.
- Z-fighting and glitching edges (door hinge, tube base, tray edges, ship pad, reference strips).
- 2D pictures drawn under the 3D model so both show; weird black lines over cards.
- Realism: crates too new, trays that do not look like trays, a cutter that does not look like a cutter,
  textures that look like cracked earth painted blue instead of snow and ice.
- Superscripts that render oddly ("Mg 2+" should show a real superscript).
- Ordering that fights intuition: sort lowest to highest left to right; a heater dial that gets colder to
  the right.
- Place the dial or slider below the tank or display it drives, never over it.
- A value label should travel with what it labels (the number rides on top of the growing bar; the
  temperature readout slides with the line).
- The selected item gets a full box, four sides, not two lines.
- The bench is too far away and everything is too small; bring it closer rather than shrinking text.
- Scenes too dark to see (every Kettle intro), and corner buttons of different heights.
- Z-fighting keeps returning: the ship pad in every world, jar and bottle bottoms, tray sides, building
  edges, cliff edges. Check each one every audit.

## 6. Nothing visibly happens / the picture is wrong

- The hammer hits and only tiny text changes; the block picture must change.
- Running the tester should show an electron flying out or in, and revert when the sample is removed.
- Electrons leaving the metal should be seen as soon as the threshold is reached, faster with brighter
  light.
- Motion too fast to count electrons.
- The model contradicts the chemistry: steel drawn in neat rows (no interstitial atoms); two nitrogen
  electron pairs overlapping to look like one; red light "getting through" when the spectrum shows none;
  lone pairs that look like atoms; electrons printed on a 2D picture under moving ones.
- Use 3D where the idea is spatial (prediction cards as 3D models in mid-air, standing waves traced in 3D
  round the ring) and keep flat things flat (the Tallow lens display).
- Show the reaction happening, not just its result: powder poured into a flask, ions bumping and some
  settling out, a flame and then CO₂ and water molecules; electrons visibly moving in a redox stage
  instead of "2 electrons moved".
- Lights or labels saying "a reaction happened" are not enough without the 3D reaction itself.

## 7. Explainers (reward animations)

- Animations, not interactives: no buttons, nothing to click.
- No text, labels or numbers inside the animation, except needed values such as bond angles.
- One concept at a time; "information overload" is a failure. Nothing there unless it is necessary.
- Show the actual mechanism close up: high-energy particles flying at an atom, most passing, a few
  bouncing off the nucleus; a proton bending between charge plates while a neutron flies straight;
  electrons filling shells one by one; a tetrahedral model morphing into bent as lone pairs swell.
- Remove a spinning 3D model that adds nothing; remove an explainer that repeats the last one.
- Fit the window without scrolling; slow down and exaggerate the key motion (highlight the moving
  electrons).
- Asked for repeatedly: an explainer for each substance compared (four acids, each with four molecules,
  HCl losing all four protons, HF two, acetic acid one); 3D molecules, not spheres; the same number of
  molecules in each sample; at most one short label ("HCl" and the pHs).
- Explain with the real cause: acid strength through the stabilised conjugate base (resonance, EN of the
  atom holding the H, with an arrow to that atom), not a bare "EN" number.

## 8. Tours

- Text and pointer disagree ("Drag the lens onto a dish" while the pointer puts a sample in the answer
  tray; a step about a lens on a stage with no lens; a step about a pan with no pan).
- Wrong order (drag the plate on first, then turn the dial).
- Steps that are identical, fragmented, or suggest a wrong move (putting the colour card in the cuvette;
  dragging the dropper into the spectrophotometer). The game should also refuse those wrong moves.
- The highlight must include the whole relevant thing (the scale with its reading; both atoms).
- Show the real gesture where it is new (drag the particle in, then press "Switch on"); just highlight
  where a gesture would mislead or give away the answer.
- No "how to submit" tours, and no tour for a gesture already taught; keep tours for the first time a
  student drags a dial, moves a card and so on.
- Explain unfamiliar lab equipment and procedures; never assume lab experience (what phenolphthalein
  does, how to use a burette, what 1 atm is).
- The pointer drags a card that cannot be moved, or the card glitches while dragged.
- A tour that issues commands ("divide by 1000") instead of the reason ("the units must match: put
  TΔS in kJ").
- A tour that crams several new ideas into one step, or leans on an idea not met yet (isomers before
  any molecule was shown converting).
- Fractions in a tour must render as fractions.

## 9. Debriefs and story

- Too much text at once: go one concept at a time, minimum text, with visuals (orbital shapes, real
  arrows rather than lines with balls).
- Remove story asides that confuse ("how chlorine got messed with") or mention a mystery the student has
  not met yet.
- Remove lines that overgeneralise or mislead (every atom forms a set number of bonds).
- The quest must actually resolve its mystery (it never said ionic bonds are much stronger than covalent
  ones, so the mystery made no sense).
- NPC intros that say the same thing twice.
- Math in a debrief laid out with stacked fractions, never division signs.
- The debrief replays the quest's explainer animations (the K rearrangements, Le Chatelier shifts), with
  no text in the visuals; one slide per idea (one per reaction type).

## 10. Order and coverage

- Introduce the idea before the stage that relies on it: a discovery stage for the photoelectric effect
  before measuring it; Kelvin before gas-law proportions; wave-particle duality before the ring stage; a
  methane stage before ammonia so 109.5° has a source; full outer shell explained as s + p = 8 when
  stability is first mentioned.
- Predict stages sit immediately before the stage that tests them.
- Missing content: aufbau exceptions (Cr, Cu); why melting points differ and how to order them; the
  common orbital surface pictures; more stages sorting electrons by quantum numbers.
- Stages that make you guess ("I have no clue at what point each sample becomes molten") need a better
  way in, not a hint.
- Split a stage that does two things (predict a number, then confirm); merge or remove thin ones.
- Every rule needs its why: "if a stage doesn't [explain why], introduce another stage after it that
  does." Amorphous solids softening over a range; why the heating curve is flat; why ions react with
  water.
- Discover, don't be told: theoretical vs actual yield should be predicted, then measured, then turned
  into percent yield in a third stage; the sign of ΔG should come from a bench, not the tour.
- Introduce before use: reverse reactions before equilibrium; "let x react" and each species' change one
  at a time before an ICE stage; what "neutral" means before a stage about it; spectator ions; standard
  state before enthalpy of formation; G before spontaneity; state functions before Hess-style formulas;
  the law of large numbers before claiming entropy never falls.
- Guided worked example first: balancing equations step by step, with rules of thumb, before free
  balancing.
- Ask by factor before by value: "By what factor is the pressure multiplied?" teaches the proportion.

## 11. Screens and chrome

- Remove every line that is not needed to play: legends, "Click or press space to advance", "Avalon
  station, Flight deck directory", "Primary Objective", "Act ___", light-year distances, mastery
  explanations, "unranked" tags, feature lines.
- One skip button and one continue button; text itself should not be a button.
- Clicking a nav button should not change its look.
- Signs and doors must read correctly from the side you see them.
- Worked problems and drills get the whole screen (black backdrop, large text, calculator), not a small
  window over the 3D world.

## 12. Dials and answer inputs

- "I don't like dial inputs." Replace a dial that only picks among options with a direct choice: yes/no
  beside Submit, clicking the option, clicking a panel of labels then the item.
- Numbers: up/down arrows above and below each digit, or a typed short answer; never a crowded dial.
- When the card on the slot is the answer, there should be nothing else to set ("I shouldn't have to move
  a dial and place the card on the slot").
- Remove dials that ask which hydrogen to "Mark"; let the student watch the pair move instead.
- A dial is right for a quantity you sweep and watch (temperature, pH): it must slide smoothly between
  the ends and the model must change as it moves.
- Hold-to-pour buttons, not taps that add a fixed 1 mL; no increment dial.

## 13. Clutter on the bench

- "Six words maximum": remove labels and descriptors, keep the numbers next to bars.
- "Watch first" cards and their tours: always removed.
- Rings, circles and yellow halos round molecules (Mirrowen, Teeter, Kettle): always removed; pulsing
  or doubled rings are worse.
- Motion streaks, trajectory sticks, 2D shadow discs under spheres, 3D projections on bars, dotted 5%
  lines and their labels, unexplained red/green squares, a tiny graph in a corner.
- Duplicate views: three displays where one would do, two containers where one would do, a "close-up"
  beside the real tank, a 2D picture beside the 3D one.
- One number is enough when one number is the point (% ionized).
- Labels on the atoms themselves; no legends.

## 14. Molecules and motion

- Every molecule in 3D, ball-and-stick, never a flat 2D drawing ("NEVER have a 2D molecule
  representation"). Spheres alone are atoms, so don't use them for moles or amounts (use crates, or
  cards reading "[butane]").
- Big enough to read; few enough to follow (four per window); far enough apart that a transferred proton
  is seen crossing, not lost behind an atom.
- Molecules move as one piece: atoms never drift off their bonds, backbones travel with their atoms.
- States of matter readable from motion alone: a solid barely moving, a liquid sliding, a gas flying,
  inside visible container walls; no labels needed.
- Realistic speeds (no whizzing in a liquid), real shapes (water not an upside-down V; OH⁻ as two joined
  spheres), real objects (chromatography inks as bands, a sand heap in the filter funnel).

## 15. Broken animations and state

- Starts too early: things move or appear the moment a card is placed, before Run or Heat.
- Out of order: water appears before the pour; products flash in, vanish, then animate.
- Never ends: a reaction that runs forever; gas that keeps pouring out.
- Undoes itself: H⁺ and OH⁻ merge, then turn back into H⁺ (a console error was behind it).
- Teleporting, vanishing or frozen particles; molecules shrinking into nothing instead of rising as a gas.
- Ends on a broken frame (a half-orange circle left on screen).
- The liquid does not change colour when the indicator does; the glass or liquid cannot be seen.

## 16. Math, notation and derivations

- Show the derivation, step by step, under the reward: pH + pOH = 14; the $K_a$ approximation and what
  was assumed; % ionization falling on dilution; salt pH.
- Animate rearrangements: $\ce{H2 + I2 -> 2HI}$ turning into the K expression term by term, the 2 rising
  to an exponent; K inverted when the reaction is reversed; K squared when coefficients double (with
  friendly numbers, K = 4 and 10).
- Tie each new constant to K: "$K_a$ is the K for this reaction"; $K_b$ likewise.
- LaTeX that did not render, odd-looking exponents, slashed fractions, `÷`: always notes.

## 17. Wrong answers in the content

- Duplicate options: "the first and last answer choices are the same"; "E and D are the same molecule";
  "two of these four options are literally the same".
- A wrong answer key ("the given answer is 'More'").
- A miss message that contradicts the prompt (1 kg vs 2 kg).
- A stage or statement that is scientifically wrong (molarity counting formula units only): remove it.
- Content outside its world or the course: polymers; Kp before it is needed; collision theory before
  Quicklight; K in a reaction-types quest.

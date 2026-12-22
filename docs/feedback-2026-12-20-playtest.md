# Playtest feedback 2026-12-20

Played: Lodestone (unit12), all seven benches (q1-dblock, q2-charges, q3-ligands, q4-geometry, q5-colour, q6-spin, boss-coil), every stage in order with one wrong answer, hints and the solve, rewards and Vess debriefs, 3D On, 1440 x 900, opened by URL as a guest with earlier quests marked complete.

Status, same day: every note below was worked in the same run. These need a look in the browser, because checks cannot judge them: the Coil's new body (`buildCoil` in `src/learn/engine/boss-models.js`) and how it darkens and powers down; the boss plate's footer at bench width; the redesigned q6 s6 (decided from the light, no magnet) and boss phase 5 (two Fe³⁺ ladders, no magnet); the new reward animations (`src/ui/lodestone-anims.js`) and the rewritten debrief pictures (`src/ui/story-scenes-lodestone.js`).
Not checked: 3D Off, phone width, the walk between benches, practice cards. The browser pane was hidden for most of the run, so animation pacing was not judged (clips crawled). `window.__lqStage` was used once, to return to q2 stage 6 after a reload.

## q1-dblock

**q1-dblock, question card.** "The Fifth's manifest calls every drum iron salt, yet one sealed drum holds a 3+ ion with five 3d electrons. Which metal is it?" — "3d electrons" used before taught; card fine as a goal since the quest teaches it, but "3+ ion" for a beginner? Earlier worlds taught ions. OK-ish.

**q1 s1 tour step 1.** Vess text fine. Tour opens automatically on Start (briefing). 

**q1 s1 tour step 2.** "Tap an orbital box to add or remove electrons, then press Test Energy" — no pointer animation tapping a box. Also never says what an arrow is (one electron; paired = opposite arrows). FIX: step text "Each arrow is one electron. Tap a box to add one; ..." + pointer.

**q1 s1 bench.** Result line "2 electrons can move lower (follow arcs)" — odd. Say "2 electrons could sit lower: follow the arcs".

**q1 s1 hints.** Rung 1 "Start with the 4s box below 3d, then place..." is how-to and near-answer. Rung 1 should point to Test Energy. Rung 3 gives the WHY (repulsion) — the why should be seen.

**q1 s1 reward.** No explainer. The why (two electrons in one orbital repel) is only told. ADD anim: two electrons crowd into one orbital vs spread to separate equal orbitals.

**q1 s1 miss.** good.

**q1 s2.** Repeats s1's gesture with 8 electrons; the new idea (6th pairs) is fine. Hints rung1/2 how-to. Reward uses $4s^2\,3d^6$ notation never glossed (superscript = electrons in that level). FIX: gloss in s1 reward: "written $4s^2\,3d^3$: the small number counts the electrons in each level". Bench has empty lower half (fine, energy diagram). No Test Energy here - ok.

**q1 s3 predict.** Clip "Neutral iron / Iron's electrons going in, in order" replays stage 2's filling (repeat, with a subtitle). It is effectively a "Watch first" card - owner removes these. Clip at hidden-pane speed crawled; could not judge pace. Predictable from s2 (student holds LIFO model) - fine. Choice bar ok. FIX: drop the subtitle line "Iron's electrons going in, in order"? Keep clip as it frames LIFO - it is the lead. Keep but trim words.

**q1 s4 bench.** Right panel "Where the electrons are" with legend "4s / 3d / inner", "nucleus +26", "1 line = 1 unit of charge the electron feels" - legend clutter + a concept (charge felt / shielding) never taught; in browser it shows only one stick poking out above the plate. The whole panel is busy text. FIX: remove legend/key text, keep just the clouds; or drop panel. Ladder flip at +1 is clear (good). Answer visible: remove from top box. Reward "...because 3d drops below 4s once iron becomes an ion" - states why without cause. Miss good. Camera farther: plate small (w:146).

**q1 s4 reward.** Needs explainer: animated ladder: remove an electron -> 3d glides below 4s -> next electron leaves from 4s (top).

**q1 s5.** Same mechanic as s4 with one new step (paired electron leaves). Reward doesn't say why the paired one leaves (repulsion, only in hint 3). FIX reward: "...one electron from 3d: the one sharing an orbital, since its partner repels it."  Ladder arrows have small stray dots under them in mid-glide (minor).

**q1 s6 bench.** The ladder's load slot (square between drum plaque and ladder) has NO label, while the miss says 'Test manganese on "Load an atom"' and hint 1 says '"Load an atom"'. FIX: label the slot "Load an atom". Plaque text "A 3 + ion" spaced; write "A 3+ ion". Ladder "No atom loaded" → "Place a metal card on the square". Loading a card after s5: levels glide from the previous stage's ion state (key shared across stages); should start settled.

**q1 s6 cards.** Dropping a card on another card's spot stacks it underneath, invisible (Mn vanished under Fe twice). Engine-level.

**q1 s6.** Solvable by guessing 4 cards with the miss as a meter. Acceptable.

**q1 debrief.** 4 slides: static ladders, no motion (slide 2 should animate 3d gliding below 4s and two 4s electrons leaving). Text inside visuals: "Fe", "Fe²⁺ (3d⁶)", "Fe³⁺ (3d⁵)" - remove. Superscripts in canvas print spaced ("Fe² ⁺", "Fe³ ⁺" in Vess line too). A grey empty band fills the lower quarter of the frame. Ladder small in the big frame. Slide 1 repeats s2 rather than the s1 "why" (pairing repulsion).

## q2-charges

**q2 card.** "Two drums of the same metal are marked +2 and +3. Can one metal form both?" Stage 1 is calcium; the briefing links them ("depends on ionization energy"). OK.

**q2 s1 bench.** Three panels and ~25 words: mini ladder with "inner shell", strip with "kJ/mol"/"electron removed"/"jump", atom panel "Where the electrons are" with legend "4s / inner / nucleus +20 / 1 line = 1 unit of charge the electron feels". Atom panel shows one dot in an empty box (hidden-pane) and the legend teaches nothing. FIX: remove the legend lines from the atom panel (key + "1 line = ..."). 

**q2 s1 miss.** "electron 2 takes 1, 145 kJ/mol" - KaTeX spaces the comma: "1, 145". FIX kj() to use {,}. Same in every Lodestone number with commas in $...$.

**q2 s1 reward.** "from the full inner $3p$ shell" - 3p is a subshell. Why it costs 4x (closer to nucleus) is only told. ADD explainer anim: outer electron far from nucleus leaves easily; inner electron close in is held tightly.

**q2 s1 tour.** step 2 pointer presses Remove (good). Prompt asks "How many" but answer is tapping a gap; tour explains. OK.

**q2 s2 miss — misleading.** Mn bars: 717, 1509, 3248 (×2.15), ..., 11508 → 18770 (×1.63). The gap 2|3 is a bigger *ratio* than the real jump 7|8, yet the miss calls 1,509→3,248 "a steady climb rather than a sharp jump". A student comparing heights by eye could fairly pick 2|3. FIX: miss compares step sizes: "From bar 2 to bar 3 the cost rises by 1,739 kJ/mol; the biggest rise on the strip is 7,262 kJ/mol." and hint should point at the step sizes / colour of the bar (which level it left).

**q2 s2 bench.** Atom panel legend now reads "Drawn to scale" instead of the s1 line - inconsistent; remove both.

**q2 s2 reward.** "oxidation state" defined OK. Why can't Mn reach +1 only?—fine.

**q2 s3 predict.** Clip "Neighboring ions / The third electron of two neighbors / Ti²⁺, 22 protons / V²⁺, 23 protons": wording "third electron" while the prompt says "next electron"; superscripts spaced "Ti² ⁺". Bars without numbers (hidden pane, may be the pace). Trim the subtitle.

**q2 s4 bench.** Title "Manganese, starting as Mn²⁺" overprinted by "kJ/mol" (both strips). The x-axis caption "Mn²⁺ → Mn³⁺" is cut by the Remove button. The 3d row shows electrons as tiny dots with an orange ring marking one: the pair in Fe²⁺ - the whole point - is unreadable. FIX: draw arrows in boxes like the ladder; remove the ring. 

**q2 s4 miss/reward.** fine. ADD explainer: paired electron pushed off by its partner vs lone electron (Fe²⁺ vs Mn²⁺).

**q2 s5.** Tour step 2 "Drag a card onto 'Load an atom'" - no slot carries that label (same as q1 s6). Vess box 1 covers the right tray's corner. Cards in trays poke above the tray's top edge onto its label. Miss names "Load an atom". Otherwise works; the ion rows on the ladder are good evidence.

**q2 s6.** Same ratio trap: Ti bars 1310→2653 (×2.0) vs 4175→9581 (×2.3). Caption "Sealed atom: costs only" - odd words, remove. Cards in slots sit high, poking over the slot's top edge. Load slot unlabeled. Reward fine.

**q2 debrief.** Bars good. Superscripts print spaced in both the canvas and the Vess line ("Mn² ⁺", "Fe² ⁺"): the quest-story beats use Unicode ²⁺ which Quantico lacks. FIX: render beats with LaTeX/\ce or use renderMath. Labels in visual ("Calcium", "Manganese", "Mn²⁺") - keep minimal (names needed).

## q3-ligands

**q3 s1 bench.** Flask stays pale yellow-clear at 0 and 4 of 4: never blue. Story card says pale blue -> deep blue; the tint is the whole evidence of "something happened". Make the 3D liquid visibly blue and deepen.

**q3 s1 window.** Ligands drawn as single spheres (water = one red O ball, ammonia = one olive N ball) with floating "H2O"/"NH3" labels; top label hidden under its ball, bottom label falls outside the window. Use ball-and-stick water/ammonia (as the briefing picture does), no labels.

**q3 s1 window caption.** "One copper ion, magnified" - extra words; remove.

**q3 s1 tour.** Tour step 2 presses Add Ammonia; after closing, the counter says 0 of 4 but one ammonia stays bonded in the window (tour state leaks). Reset the model on tour close.

**q3 s1 miss.** "The window shows 4 NH3 molecules bonded to the copper ion where water molecules used to be." gives the answer. Replace with "Mixing alone would leave the same molecules on the copper ion. Compare the window before and after a press."

**q3 s1 reward.** No explainer; add an animation of ammonia swapping onto the copper ion as water leaves.

**q3 s2 lead clip.** Subtitle "Two hydrogen atoms sharing electrons" - remove (title already says it). Otherwise fine.

**q3 s3 bench.** After "Bond" the pair sits between N and Cu but no bond is drawn; the 2 lone-pair electrons overlap N's sphere. Keep pair visibly between the two, slightly larger.

**q3 s3 miss.** "Copper's 3d count stays at 9 before and after, and both electrons in the bond have nitrogen's color." states the answer. Replace with "Check the bond's two electrons: whose color are they, and did copper's count drop?" (no answer).

**q3 s3 hints.** Rungs 1 and 2 say the same thing; rung 3 "Each electron keeps the color of the atom it came from" is the where-to-look fact. Reorder: 1 = colors show owners; 2 = compare count before/after and bond colors; 3 = a bond with one from each would lower copper's count to 8.

**q3 s3 reward.** Add an explainer: H-H bond (one from each) next to N->Cu bond (both from N), electrons moving in owner's colors.

**q3 s4 bench.** Ion label "Fe 3 +" on the sphere has spaced superscripts and sits under the bonds once waters bond. Waters again single O balls with floating labels.

**q3 s4 bench.** The 7th water just appears in the corner with "No space: not bonded"; nothing shows WHY: the 2D dotted ring doesn't match the 3D octahedron. Make the 7th fly in, bump the bonded waters, and drift back out (no text).

**q3 s4 reward.** No explainer. Add a turning 3D ball-and-stick [Fe(H2O)6]3+ (reward.model) so six around one ion is seen in 3D.

**q3 s5.** Same press-until-full mechanic as s4; chloride labels "Cl–" use a dash, not a superscript minus (canvas label). The "why fewer" is only in text. Reward explainer: [CuCl4]2- next to [Fe(H2O)6]3+ in 3D shows the size difference.

**q3 s6 bench.** Six empty dotted rings, no instruction to click them; tour has only the briefing. Add a tour step "Tap a ring to put water there; tap again for chloride." Rings remain - the owner dislikes rings; acceptable as empty sites? Replace dashed circles with faint ghost spheres.

**q3 s6 reward.** Add reward.math: (+3) + 3(-1) + 3(0) = 0.

**q3 s6 miss.** "The charge meter reads +1, not 0." OK.

**q3 s7 bench.** en drawn as two N balls joined by a flat white arc with an orange "en" label; no carbons; arcs cross through other bonds. The extra (7th) en shows as a single ball labelled "en". Draw each en as a 3D N-C-C-N chain (two grey carbons on a bent tube), no "en" labels.

**q3 s7.** Third press-until-full stage in a row (s4, s5, s7). Acceptable since each teaches a new reason, but the reason must be visible (see s4 note).

**q3 s7 reward.** Add 3D [Ni(en)3]2+ model.

**q3 s8 plaque.** Lines 2-3 start with a stray space (" only", " overall"), misaligned with line 1.

**q3 s8 hints.** Rung 1 "Count how many Cl- ions (-1 each) bring Cr3+ (+3) down to +1" is the how-to-reason rung. Reorder: 1 = the drum card lists each ligand's charge; 2 = start from +3 and add each ligand's charge; 3 = each Cl- lowers the total by 1.

**q3 s8 reward.** Add reward.math: (+3) + 2(-1) + 4(0) = +1.

**q3 debrief slide 3.** Vess speaks of "three two-bond en ligands on Ni2+" while the third picture is the Cr drum labelled "+1"; the numbers under the pictures mix counts (6, 4) with a charge (+1). Show [Ni(en)3] (no labels) or change the line; drop the ligand text labels in the pictures.

**q3 debrief slide 1.** "turning the pale blue solution deep blue" - no colour shown in the picture. Tint the background/solution from pale to deep blue as ammonia swaps on.

**q3 debrief, all slides.** Vess lines print Unicode superscripts spaced ("Fe³ ⁺", "Ni² ⁺"); same as q2. Render the cutscene line through renderMath and use $\ce{}$ in quest-story beats (all Lodestone debriefs).

## q4-geometry

**q4 question card.** Title "COORDINATION ISOMERS" is the wrong term: cis/trans are geometric isomers (coordination isomerism is ligand swapping between a complex cation and anion). Rename to "Shapes and Isomers".

**q4 s1 bench.** No bonds drawn from Co to the six NH3 here (q3 draws them), and each NH3 is a single ball with an "NH3" tag; tags pile on each other edge-on ("NH" cut by its ball). Draw the bonds; drop tags.

**q4 s1 bench.** Caption "Held in a flat ring" - remove; the Release button stays live after release.

**q4 s1 hints.** Rungs 1 and 2 are the same sentence reworded. Rung 1: "Release the ring and turn the view to Edge-on."; rung 2: "Count the ligands in the middle plane, above it, and below it."

**q4 s1 reward.** Add a turning 3D octahedral complex.

**q4 s2 bench.** At the start the dial knob covers the "Turn 15°" title ("Tu" visible). Move the title clear of the knob's travel (same kit in s1 at 45°: knob over the 45° tick).

**q4 s2 bench.** At "Edge-on" the Pt2+ square does not look like a line from the student's seat: it shows as a flattened X, because "edge-on" is relative to the panel, which the bench camera sees from above at a slant. Hint 3 ("looks like a single straight line when viewed edge-on") is then false on screen. Make Edge-on edge-on to the camera.

**q4 s2 answer cards.** "Zn²⁺"/"Pt²⁺" cards hang out below the bottom edge of their panel, and the superscripts are spaced.

**q4 s2 reward.** "as with some d8 ions" brings in an idea never taught; remove. Add 3D tetrahedral vs square planar explainer.

**q4 s2 hints.** Rungs 1/2 duplicate (same as s1).

**q4 s3 predict options.** "Two: the Cl⁻ ions are side by side or across from each other" carries the reasoning while the others are thinner; fine but the clip "Rotating a square" has a subtitle and a caption "turning keeps the same neighbors" printed in the clip. Remove both texts.

**q4 s4 bench.** NH3 and Cl- are both olive balls (Cl only larger); hard to tell apart without the tags. Colour N blue and Cl green (as the debrief does), drop tags.

**q4 s4 bench.** "Different arrangements" panel overlaps the bottom of the "Turn B to Fit A" key and the B result panel's corner. Move the answer row down/left clear of the key.

**q4 s4 bench.** "Press the key below" twice; remove (the key is the only control there).

**q4 s4 reward.** Add an animation: six corner-pairs on six squares; each rotates onto either the cis or the trans square, ending as two stacks.

**q4 s5.** "2" is accepted without building or comparing anything (only one model half-built, key never pressed), while "15" gets "No two models have been compared yet." The answer is guessable from s4. Require a comparison before any answer is judged (same message for right and wrong), same in s4.

**q4 s5 bench.** Ion label "Co³⁺" sits on top of the nearest empty ring.

**q4 s5 reward.** Add a 3D cis vs trans [Co(NH3)4Cl2]+ explainer.

**q4 s6 bench.** Each dial knob covers its "Turn 30°" title (4 times). "Tap to mark" printed four times; keep the word on the first only or move to the tour.

**q4 s6.** At the start angle the cis/trans split is already plain, so the dials are not needed: busywork. Start each sealed model tilted/edge-on so the student has to turn it to read it.

**q4 s6 hints.** Rungs 1/2 duplicate. Rung 2: "Find the two Cl- on each model: is there an NH3 between them?"

**q4 debrief slide 1.** Line names three shapes (octahedron, tetrahedron, flat square), the picture shows only the octahedron. Show the three in turn, or say one.

**q4 debrief slides 2-3.** Same picture twice (labels "A/B" then "cis/trans"). Merge into one slide.

## q5-colour

**q5 question card.** Title "CRYSTAL FIELD COLOR" uses a term not yet taught (glossed only at s2). Use "Color".

**q5 s1 bench.** Caption "absorbs orange and red" appears under the strip once the vial is in: it is the answer to the stage. Remove (all stages using this strip).

**q5 s1 bench.** The "blue copper(II)" vial and the sample read yellow-olive under the bench light, not blue. Make vial tints read true (same as q3 flask).

**q5 s1 bench.** The magnified window's complexes and photon dashes draw over the panel title "Lamp, sample and prism" and over "The sample, magnified". Remove the corner caption; keep the window inside its frame.

**q5 s1 bench.** The Sample holder has no label while briefing and tour say "Drop the vial in Sample". Label it "Sample" (same class as Lodestone "Load an atom").

**q5 s1 tour.** Step 4 "Drag a vial into a Sample slot" repeats step 2. Remove step 4. Step 3 (wheel: absorbed color is directly opposite) belongs to s3/s8, not to this stage where the strip alone answers.

**q5 s1 tour.** Tour demo leaves the vial in the holder and the band dark after closing; reset on close (same as q3 s1).

**q5 s2 bench (BLOCKING for understanding).** At 3D On the orbital lobes and the lone pairs are both olive under the bench light, small, and the neighbouring panels' side lone pairs nearly touch; nothing shows which orbital "rises". The unlabelled ladder on the right has 2 up / 3 down lines not tied to any orbital. A student cannot tell from the bench which two rise; only the hints' rule decides it. Fix: each orbital's own energy bar under it, rising (lobes on the axes) or dropping (lobes between) as the ligands close; lobes blue, lone pairs a distinct colour; remove the separate ladder and "Energy of each orbital".

**q5 s2 dial.** Stops read "Far, Closer, Near, Close, Bonded": Near comes after Closer and before Close. Use "Far, Nearer, Close, Closer, Bonded" or fewer stops ("Far ... Bonded").

**q5 s2 hint 2.** Says "the blue ligand lone pairs" - they are olive on screen (lighting; see world note).

**q5 s2 briefing picture.** Shows the finished split diagram (2 up, 3 down, "gap") before the stage asks which rise. Replace with the ligands-only picture.

**q5 s2 bench text.** "Tap an orbital to mark it" -> keep in tour only.

**WORLD: blue reads olive.** Under Lodestone's warm key (#f0c49a) and red hemisphere light, every blue on a bench turns olive: NH3/N atoms (q3, q4), orbital lobes and lone pairs (q5 s2), the "blue" copper vial (q5 s1) and the copper flask (q3 s1). Colour is the evidence in q5. Give colour-coded bench materials enough self-light (emissive of their own colour) or a neutral bench lamp so hues read true.

**q5 s3 bench.** The dashed gap line runs along the bottom of the blue bar and the top of the green bar at once, so "the bar it hits" is ambiguous. Draw each colour's photon energy as a thin level line (or align the dashed line with the middle of the green bar). Also the "gap" bracket spans from the dashed line down, while the orbital boxes sit at other heights; tie the bracket to the boxes.

**q5 s3 bench.** Tiny "Energy" axis label and "Photon energy by color" caption; the title "Ti3+ in water: its one d electron and the gap" is long. Title: "Ti3+ in water".

**q5 s3 reward.** Add an animation: photons of each colour arrive; only green lifts the d electron from a lower box to an upper box and vanishes; the others pass on.

**q5 s4 clip.** Title "Two metals in water" and subtitle "Two metal ions in water" say the same thing; Ni2+ beaker shows dark grey, not green. Remove subtitle; make Ni green.

**q5 s4 prompt.** "does the d-orbital gap stay the same or widen?" offers only "widen" as the change. Ask "stay the same or change?" and option "Changes (ammonia splits the d orbitals differently)".

**q5 s5 prompt.** "which color is no longer absorbed and lights back up" tells the student something lights back up, settling the prediction. Ask "After adding ammonia, which color does the solution stop absorbing?" Keep the check.

**q5 s5 hint 2.** "...as the gap widens" states the result being tested. Replace with "Look at red and orange before and after."

**q5 s5 reward.** Template gives "Red lights back up while orange stays dark, not the same gap." Reword: "...orange stays dark, so the gap changed (you predicted the same gap)." Add an animation: the gap ladder widening as ammonia replaces water, the absorbed photon moving from red to orange.

**q5 s5 bench.** Vial stays the same colour after ammonia; tiny "the gap" mini-ladder at right is faint and unexplained.

**q5 s6 math (WRONG NUMBERS).** The worked case and reward use 6.626e-34, 2.998e8, 6.022e23 while the plaque and the explainer key show 6.63, 3.00, 6.02. A student using the shown constants gets 3.98e-19 J for 500 nm (explainer shows 3.97) and 3.32e-19 J, 199,560 J/mol -> 200 kJ/mol for 600 nm, but the log and reward say 199. Compute every displayed figure with the shown constants; log "200".

**q5 s6 hint 1.** "Read the wavelength ... then enter your calculated gap" is how-to. Rung 1: "The dark band's middle wavelength is printed under the strip."

**q5 s6 hint 2.** "...the worked 500 nm titanium example above" - the worked case is in the briefing, which may be closed. Say "in the briefing (TOUR)".

**q5 s6 bench.** Constants plaque is cut off at the right ("h = 6.63 x", "N_A = 6.0"), under the camera edge. Move it so it is fully visible.

**q5 s6 bench.** "the gap" mini-ladder with a "?" is faint; caption "middle of the dark band: 600 nm" fine.

**q5 s6 miss 239.** Good.

**q5 s7 miss.** After testing Zn and then putting it in Colored, the miss says "Test [Zn(H2O)6]2+ in Sample with 'Shine Light'..." though it was just tested. Replace with "Put Zn2+ in Sample and press Shine Light: can any of its electrons move up into an empty upper spot?" (in $\ce{}$).

**q5 s7 bench.** "[Zn(H2O)6]2+: 10 d electrons" caption overprints itself (subscripts collide). Render through LaTeX or shorten to "Zn2+: 10 d electrons".

**q5 s7 bench.** "No electron can be lifted: the light passes" result line is fine evidence; for Ti/Cu it should show the electron jumping. Gap "300 kJ/mol" is the same made-up figure for every ion; drop the number (it is not used).

**q5 s7 reward.** Add an animation: the four ladders side by side, a photon arriving at each; Ti and Cu lift one electron, Sc has none, Zn has no empty upper place, the photon passes.

**q5 s7 vials.** Rack labels "Sc3+", "Ti3+" are tiny on the vial tops. Fine as sealed vials, but the label sits on the cap edge.

**q5 s8 bench.** "Drum 1"/"Drum 2" labels are cut off by the vial tops; Drum 2 reads olive, not green (lighting). Wheel caption "opposite colors are complementary" is tiny and runs into the frame: remove (the word was taught at s1).

**q5 s8 bench.** "Photon energy" plaque as three lines of text; replace with a bar from violet (most) to red (least) is better but the plaque is acceptable. Keep.

**q5 s8 reward.** Add an animation: two gap ladders side by side, a blue photon lifting the electron across the wide gap, a red photon across the narrow one.

**q5 s8 miss.** Fine.

**q5 debrief slide 1.** The strip shows orange and red dark, but nothing shows the solution looking blue. Add a vial beside the strip tinted blue. Formula prints as spaced Unicode "[Cu(H 2 O) 6 ] 2 +" (story class).

**q5 debrief slide 3.** "199 kJ/mol" -> 200 (see s6). "NH3" spaced subscript.

**q5 debrief pin.** "d0 and d10 stay colorless" uses notation never taught. Replace with "ions with no d electrons, or a full set, stay colorless."

**q5 card title.** "Crystal field color" uses a term before it is taught; rename "Color From Split Orbitals".

**In general for q5.** Every reward that turns on a d electron crossing the gap (s3, s5, s7, s8) should show it: one shared ladder animation (photon arrives, electron lifts, passing light shown) configured per stage.

## q6-spin

**q6 s1 tour step 2 (GIVEAWAY).** The demo loads the water vial and shows "pull 24, Pulled toward poles": the answer, before the student acts. Demo with no vial (or with an unrelated vial), and reset after.

**q6 s1 bench.** Vial labels "Fe2+ + H2O", "Fe2+ + CN" are cropped at the vial tops. Sample holder unlabeled (same as q5 class).

**q6 s1 bench.** "in the tube, magnified" and "turning drawn far stronger than real" are filler captions. The magnified window shows two spheres with tick marks: unclear what they are. Show the ions as small arrows (electron spins) that line up with the field when pulled and stay paired (up+down) when not.

**q6 s1 miss.** "The cyanide vial showed no magnetic pull." Good.

**q6 s1 hint 1.** "Watch whether each iron(II) vial moves toward the poles" is fine as rung 1.

**q6 s1 reward.** Add an animation: each unpaired electron as a small magnet arrow; in the water complex four arrows line up with the field and the tube swings in; in the cyanide complex the arrows are in up/down pairs that cancel and the tube stays.

**q6 s2 clip.** Title "Five equal orbitals" and subtitle "Six electrons in five equal d orbitals" repeat; remove the subtitle. The clip shows five equal orbitals filling while the question is about a wide gap: show the split ladder (two up, three down) with the six electrons waiting beside it.

**q6 s2 reward.** "Your prediction is saved. Now test how six d electrons arrange themselves across a wide gap." Fine.

**q6 s3 hints.** Rung 2 "Place six electrons in the boxes and press 'Test Energy'..." is a how-to, after the compare rung. Order: 1 "Look at the gap and the purple pairing-cost bar." 2 "Compare the two heights: which costs less, pairing below or crossing the gap?" 3 "Each electron takes the cheaper place, so pairing wins while it costs less than the gap."

**q6 s3 bench.** The pairing-cost bar stands to the side of the gap bracket; put it right beside the bracket, starting from the same lower level, so the two heights compare at a glance. "Electrons: 6 of 6" is hidden under the Vess box while it is open.

**q6 s3 reward.** Add reward.math: pairing costs 210 kJ/mol, crossing costs 300 kJ/mol, 210 < 300, so the 4th, 5th and 6th electrons pair below.

**q6 s3 reward card.** Names "low spin" and "high spin" for the first time; fine as a name for what was just seen.

**q6 s4 bench (STILL from 11-26).** The two dial knobs sit on the tick numbers: the "d electrons" knob covers "3" (then "5"), the Gap knob at Wide covers "8" of the row above. "Gap Narrow" title overprints the "4" tick. Keep knobs and titles off the tick labels.

**q6 s4 bench.** The "pair: 210 kJ/mol / cross: 300 kJ/mol" prices print at the top of the ladder, half under the dial rows.

**q6 s4 dial.** "Gap" is a two-position dial (Narrow / Wide): make it two buttons or a switch.

**q6 s4 hints.** Rungs 1 and 2 say the same thing. 1 "Fill each count at Narrow and at Wide." 2 "Count the single arrows each time and compare the two counts." 3 "A count changes only when the wide gap makes some electrons pair that spread out at the narrow gap."

**q6 s4 miss.** "Check d3 on the ladder at both Narrow and Wide gaps..." fine.

**q6 s4 reward.** Add an animation: d5 at narrow (five single arrows across all five boxes) turning into d5 at wide (two pairs and one single below) side by side, the unpaired arrows counted 5 and 1.

**q6 s5 bench.** The ladder's "d electrons" dial (3, 5, 8) is not tied to any vial; the student is never told which ion has which count, so the ladder cannot be used, and the balance alone answers. Make the ladder fill the electrons of the vial seated in the holder (no dial), so each pull reading sits beside its own arrows.

**q6 s5 bug.** Loading a second vial into the holder sends the first back onto the rail on top of another vial (Mn and Cr stacked at the left end). A vial bumped from the holder must go to a free rail place.

**q6 s5 miss.** "Mn2+ (5 unpaired) is to the left of Cr3+ (3 unpaired)" hands over the counts. Use the measured pulls: "Mn2+ pulled harder than Cr3+ on the balance, so it belongs further right." Only name pulls the student has measured; otherwise "Measure both on the balance."

**q6 s5 hints.** 1 "Compare the magnetic pull bar or unpaired electron count..." 2 "Count how many unpaired electrons..." Rung 1 should be where to look: "Load each vial on the Magnet balance." 2 "Compare the three pull bars." 3 "More unpaired electrons give a stronger pull."

**q6 s5 reward.** Add an animation: the three ions' single arrows (2, 3, 5) turning to line up with the magnet's field, the tube swinging further with more arrows.

**q6 s6 stage (REPEAT).** Same question as s1 ("Which ... complex is pulled by the magnet?") and the magnet alone answers it; the spectrometer is never needed, so the "color meets magnetism" link in the reward is never made. Remove the Magnet balance from this stage and ask "Which cobalt(III) complex will a magnet pull? Decide from the light each one absorbs." The student reads each band, links higher-energy light to a wider gap, and a wide gap to all six paired.

**q6 s6 hints.** 1 and 2 overlap ("Compare the absorbed color and magnetic pull..." / "Compare the color each vial absorbs..."). 1 "Shine light through each vial." 2 "Which one absorbs the higher-energy color, so has the wider gap?" 3 "A wide gap pairs all six electrons, so nothing is left to pull."

**q6 s6 bench.** Vial labels "[Co(NH3)6]", "[CoF6]" cut off at the vial tops; "The sample, magnified" caption filler. Two unlabeled holders (spectrometer and magnet).

**q6 s6 reward.** Add an animation: the two ladders, ammonia's wide gap with three pairs below, fluoride's narrow gap with four single arrows spread across.

**q6 s7 choices.** "Fe2+, narrow gap" ... "Fe3+, wide gap": the student must know Fe2+ has 6 d electrons and Fe3+ has 5, which the bench never shows (s1 said Fe2+ has six; Fe3+ is never counted). Write the count on each choice: "Fe3+ (5 d electrons), wide gap".

**q6 s7 briefing.** "Cu2+ (d9) has 1 unpaired electron": d9 notation never taught. Say "Cu2+ has 9 d electrons and 1 unpaired."

**q6 s7 bench.** Same knob-over-tick defect: "d electrons" knob hides "5"; "Gap" is again a two-position dial. "Cu" and "Sealed" vial labels cut off.

**q6 s7 miss.** "Check on the ladder how many unpaired electrons that iron ion and gap width leave..." Fine.

**q6 s7 hints.** 1 "Compare the sealed drum's pull with Cu2+'s pull" is where-to-look and compare at once; 2 "Use that pull to find how many unpaired electrons..." 3 missing from view (needs 2 misses). Keep 1, 2; make 3 "Fill 5 and 6 electrons at each gap and find the one that leaves a single unpaired electron."

**q6 s7 reward.** Add reward.math for where Fe3+'s 5 d electrons come from: Fe has 26 electrons, [Ar] 4s2 3d6; losing three electrons takes the two 4s first, then one 3d, leaving 3d5.

**q6 debrief slide 1.** Formulas print as spaced Unicode "Fe(H 2 O) 6 2 +" (story class). The magnet poles sit only over the water complex; fine.

**q6 debrief slide 2.** The pairing-cost bar is labelled "P", never used on the bench (the bench says "pairing cost"). Remove the letter; the bar should sit beside the gap at the same scale.

**q6 card.** Fine.

**In general for q6.** Every stage's reward explains unpaired electrons as the cause of pull, but nothing ever shows why an unpaired electron is pulled. One magnet-arrow animation (s1) carried through s5 and s6 would show it.

## boss-coil

**boss opening.** Card: "The sorting magnet sorts every metal drum in the canyon by charge, color, and pull. Can you shut it down?" Fine.

**boss console.** On load: repeated "THREE.TSL: Length of parameters exceeds maximum length of function 'vec4()' type." errors (1600+ messages dropped). Find and fix.

**boss HUD.** "PHASES ● ● ● ● ●INTEGRITY — —": the INTEGRITY label runs into the last dot and its dashes run off the panel's right edge. After clearing phase 1 the integrity bar and the dots do not change, so nothing shows the boss weakening.

**boss model.** The Coil is toy primitives: a flat unlit cream cone for a head, flat white discs for an eye and hands. Give it materials that read as a machine (lit metal, a glowing coil, no flat white).

**boss p1 miss strip.** "Trial missed: the reading does not match what the sorting magnet shows." does not fit this phase (no magnet). Use the stage's own miss in the strip or a neutral "Trial missed."

**boss p1 miss.** "An electron is still in 4s while a 3d orbital is empty. In an ion, 4s is higher in energy than 3d." The second sentence is hint 2 word for word. Drop it from the miss.

**boss p1 bug.** After Restart (charge 0), the 4s level stays drawn above 3d from the last attempt; it should glide back below 3d. Same carry-over as q1 s4.

**boss p1 reward.** The camera swings to the boss and covers the bench while the reward strip is read; the reward has no picture. Fine for a boss, but the bench result is hidden.

**boss p2 bench.** Same plate faults as q2 s6: "kJ/mol" overprints the title, "Sealed atom: costs only" caption, the Remove button is dark with tiny unreadable text. Title "Successive removals (sealed sample)" -> "Sealed sample: energy to remove each electron".

**boss p2 miss.** "Find the sharp jump between bars on the strip and count how many electrons left before it." Fine.

**boss p2 hints.** Rung 1 "Watch for the sharp jump..." and the miss are the same sentence; rung 3 states the rule. Acceptable; rung 1 -> "Remove electrons until one bar is far taller than the one before."

**boss p2 reward.** "jump into the inner 3p shell": 3p is a subshell. Say "into the inner 3p electrons". Add reward.math: compare step sizes, 6,299 / 4,507 = 1.4 but 12,363 / 6,299 = 2.0, so the sixth electron comes from a lower, inner level.

**boss p2 bars.** The fifth step (4,507 -> 6,299) is already large; the jump to 12,363 reads, but the steady rise before it is not "steady steps" as the reward says. Drop "steady".

**boss p3 (fixed since 11-26).** The "Complex charge" box is now in the bottom bar; phase passes.

**boss p3 bench.** Plaque "Type the overall charge below" is filler; remove the line. Show the complex itself (cobalt with five ammonia molecules and one chloride, ball-and-stick) instead of a text card, so the student counts the ligands.

**boss p3 miss.** "Add +3 for Co3+ and -1 for Cl-; the five NH3 ligands are neutral." hands over the sum. Replace with "Count every ligand's charge, including the neutral ones, and add them to cobalt's."

**boss p3 hints.** Rung 3 "Combine +3 from Co3+ with -1 from the single Cl-" is the answer. Use "Overall charge = metal's charge + the sum of the ligands' charges."

**boss p3 reward.** Add reward.math: (+3) + 5(0) + 1(-1) = +2.

**boss p4 bench (GIVEAWAY).** The sample in the lamp picture is drawn yellow-orange, which is the answer to "Which color does it look". Draw the sample sealed (grey) on this phase.

**boss p4 hints.** Rung 2 "The color a solution looks sits directly opposite the color it absorbs" and rung 3 "Look directly across the wheel from the dark color" say the same thing. 2 -> "Find blue on the wheel." 3 keep.

**boss p4 bench.** Wheel caption "opposite colors are complementary" tiny and clipped; remove. Formula under the sample prints with subscripts colliding.

**boss p4 miss.** Fine.

**boss p4 stage.** Repeat of q5 s1 (tap the colour). Acceptable as a boss review.

**boss model.** From phase 3 on the Coil is washed out to a flat milky orange silhouette (looks like fog or a broken material) instead of a damaged machine.

**boss p5 (GIVEAWAY by magnet).** The magnet reads pull 35 for water and pull 3 for cyanide; the question "Which is pulled harder" is answered by reading two numbers. Same problem as q6 s6. Ask instead "Which iron(III) complex will the Coil's magnet pull harder? Decide from the gap each ligand makes." Remove the magnet; give the two Fe3+ ladders (narrow gap with water, wide gap with cyanide) where the student fills 5 electrons into each, and count unpaired.

**boss p5 bench.** Vial labels cropped at the top ("[Fe(H2O)6]" shows as "Fe(H2O)8"-like scribble). Holder unlabeled. "in the tube, magnified" and "turning drawn far stronger than real" captions again. Remove.

**boss p5 bench.** The answer tray sits under the "Answer" label in a separate frame; fine. 

**boss p5 miss.** "Test both vials on the Magnet balance and compare their pull bars." Fine for the current design.

**boss p5 hints.** Rung 1 and the miss are the same; rung 3 "High-spin" is unglossed.

**boss p5 reward.** "cyanide's low-spin complex" uses "low-spin", never glossed in Lodestone. Say "cyanide's complex, where the electrons pair up".

**boss end.** "Dispersed" in the HUD; the Coil model does not change at all when dispersed (no powering down, glow does not fade). Make the coil glow fade and the body settle.

**boss debrief slide 1.** A ring reading "2 / 5" over the text row "Mn2+  V (+5)  +2  orange  Fe3+": a scoreboard, not chemistry. Replace with the quest's pictures: 4s pair leaving Mn, the IE bar jump, the charge sum, the colour wheel pair, the two Fe3+ ladders.

**boss debrief beats.** Unicode formulas print spaced ("Mn² ⁺", "Fe³ ⁺"); "High-spin" and "low-spin" are never taught in Lodestone. Write "[Fe(H2O)6]3+ (five unpaired electrons, narrow gap) pulled far harder than [Fe(CN)6]3- (electrons paired across the wide gap)". Use $\ce{}$.

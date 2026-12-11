# Tallow: why-audit (2026-12-10)

The owner's complaint: the benches show *that* something happens but not *why*. The student sees a result, then reads the cause in a briefing, hint or reward card, which is how a textbook does it. For every stage, this audit names the particle-scale cause the question rests on and checks whether the bench lets the student watch that cause happen.

Tallow is Unit 1: much of it is naming and counting (element, compound, isotope, ion, mass number, mole), which has no hidden cause. The stages that do rest on a cause are the atom's insides (the beam and the plates), why atoms lose or gain electrons, how a spectrometer sorts atoms, and why equal moles weigh differently.

What the instruments drew before this pass (read from the painters, not the briefings):

- **The beam** (`q2` 2). At 3D Off, a dashed line from the source to the foil and dim guides to three detectors; the detectors print counts. No particle is ever seen leaving the source, crossing the foil, bending or coming back. At 3D On the foil stands up with a few nuclei in it, but nothing flies.
- **The charged plates** (`q2` 3). Each particle laid in the bed is stamped `bent` or `straight` and a line of text counts them. Nothing flies between the plates, and nothing shows the pull that bends a charged particle.
- **The electron transfer test** (`q2` 6, `q3` 4). At 3D Off a word ("Loses an electron"). At 3D On the sample's outer electron flies off, or a stray electron flies in, with no partner atom and no pull: nothing shows why lithium lets go and fluorine takes one.
- **The element cards** (`q3` 1, 2). Each card shows its outer electrons as a row of dots. Why the count starts again at one (a new shell has begun) is only in the reward's words.
- **The shells being emptied and filled** (`q4` 5, 6). Rings and electrons, a charge meter and a lamp. Why magnesium stops at two (the next electrons in are held far harder) is a rule the check enforces: "An inner shell has lost electrons, and its lamp is out."
- **The spectrometer** (`q5` 1, and the boss's phase 4). A sample is tipped and piles appear in bins along a ruler of masses. How the instrument sorts atoms by mass is only the briefing's sentence.
- **The balance with atom counters** (`q6` 3, the boss's phase 5). Two numbers and a grey block on each pan whose height is the pan's weight. Why the same number of oxygen atoms weighs more than of carbon atoms is only in the reward.
- **The reward pictures** (`src/ui/tallow-explainers.js`). The Rutherford picture shows the returning particle *hitting* the nucleus and bouncing off like a ball; in fact it never touches it: the nucleus's + charge pushes the + particle away. The magnesium-ion picture puts a smiley face on the nucleus and prints "Magnesium 2+ has a full outer shell, so it is stable", which is a feeling, not a cause, and breaks the bans on text inside explainer animations and on atom motives. Three of the pictures draw particles in cyan (`#7dd3fc`), which the design system bans.

Out of scope, as in every why-audit: the boss and the practice bank. The boss's phases 4 and 5 get fixes F and G because they share the instruments.

Verdicts: **gap** (the cause is only in words, or nowhere), **ok** (the cause is visible), **n/a** (no particle-scale cause: a definition, notation, arithmetic, a reading, or a predict stage, which must not show the result), **dropped** (a picture would print the stage's answer, or would teach a mechanism the course does not have; the reason is given).

## Stage by stage

| Stage | Question rests on | Shown before | Verdict | Fix |
| --- | --- | --- | --- | --- |
| q1 1 Zoom In | matter is made of separate particles | the lens shows them at power 4 | ok | – |
| q1 2 One Kind or Two? | an element has one kind of atom | the lens | ok | – |
| q1 3 Count the Elements | each element's atoms have their own mass | the scale slot | n/a (a measurement; what sets the mass is `q2` and `q4`) | – |
| q1 4 What Cannot Be Split | the tool breaks bonds; a lone atom has none | the dish's molecules come apart into atoms | ok | – |
| q1 5, 6 build molecules | copying what the lens shows | the lens | n/a | – |
| q1 7 Mixture or Compound? | bonded or only side by side | the student's own joins | ok | – |
| q1 8 Sort Them All | review | – | n/a | – |
| q2 1 predict | (must not show the result) | cards | n/a | – |
| q2 2 Fire Through It | most particles cross empty space; a very few are turned or sent back | detector counts only | gap | A, H |
| q2 3 What the Nucleus Holds | a charged particle is pulled toward the opposite plate; an uncharged one feels nothing | a `bent`/`straight` stamp | gap | B |
| q2 4 The Charge Balance | charges add | the meter | n/a | – |
| q2 5 Where the Electrons Sit | shell sizes 2, 8, 8 | the shells | dropped | – (why a shell holds 2 or 8 is orbitals, which Lanternfall teaches; a picture here would have to teach them first) |
| q2 6 The Outer Shell Decides | outer electrons feel the nucleus's charge less the inner electrons' (+1 for lithium, +7 for fluorine); the stronger pull wins | a word; at 3D On an electron leaves or arrives | gap | C |
| q2 7 Same Element | definition | – | n/a | – |
| q3 1 Find the Repeat | the count starts again because a new shell begins | outer-electron dots | gap | D |
| q3 2 Lay the Last Row | as q3 1 | dots | gap | D |
| q3 3 Read Down, Not Along | same outer count | dots | ok | – |
| q3 4 The Ones That Do Not React | a full shell's electrons are held by +8; an extra electron would sit in a new shell that feels no pull | a word on the card | gap | C |
| q3 5 Metals and Nonmetals | the group pattern | tested cards | dropped | – (a pull drawn on each loose card would print the answer; C has already shown the cause) |
| q3 6 The Card That Is Not There | counting | – | n/a | – |
| q3 7 Estimating From Neighbours | each step down a group adds a shell further out | atoms drawn to size with their shells | ok | – |
| q4 1, 2 counting particles | arithmetic | the meters | n/a | – |
| q4 3 Which Ones React Alike | reactions involve the electrons, which isotopes share | each sample's shells drawn | ok | – |
| q4 4 The Meter Is Not on Zero | charge arithmetic | the meter | n/a | – |
| q4 5 Lose the Outer Shell | magnesium's outer two feel +2; the eight beneath feel +10 | rings, meter, lamp | gap | E, H |
| q4 6 Fill It Past Neutral | an electron in chlorine's gap feels +7; a ninth would sit beyond a full shell and feel −1 | rings, meter, lamp | gap | E |
| q4 7 Cancel The Charges | arithmetic | the pad meter | n/a | – |
| q4 8 File Them All | review | – | n/a | – |
| q5 1 Sorted by Mass | every ion gets the same sideways push in the magnet; a heavier one turns less | piles appear in bins | gap | F |
| q5 2 Where the Atoms Balance | a balance point | the beam on its fulcrum | ok | – |
| q5 3–5 averages | arithmetic and reading | – | n/a | – |
| q6 1, 2 formula mass | a sum | plate, scale | n/a | – |
| q6 3 The Same Number of Atoms | equal counts; each oxygen atom has 16/12 the mass of a carbon atom | two counters and a grey block | gap | G |
| q6 4, 6–8 | arithmetic | – | n/a | – |
| q6 5 Which Drum Holds the Most | lighter atoms, more of them per gram | one-mole scoops | ok | – |

## The fixes

- **A. The shots, flying** (`q2` 2). Every firing plays: each of the 40 particles leaves the source, crosses the foil, and goes on to where the planner (`corebench.js` `planBeam`) sent it: straight on to Ahead, turned to Side, or back to Back, leaving a fading track. The foil is drawn as what it is, not as the answer: no nucleus is drawn on the bench, because which picture of the atom fits is the question.
- **B. Particles between the plates** (`q2` 3). Switching on plays each particle in the bed flying between the plates. A charged one carries a pull arrow toward the − plate and curves; an uncharged one has no arrow and goes straight.
- **C. The test, close up** (`q2` 6, `q3` 4). The test holds the sample between a sodium atom and a chlorine atom. Each atom is drawn as a nucleus with its charge, its inner electrons, and its outer electrons; the inner electrons cancel that much of the nucleus's charge, so the core is labelled with what the outer electrons feel (+1 for lithium and sodium, +7 for fluorine and chlorine, +8 for neon). A pull line runs from each core to each outer electron, as thick as that charge. Playing the test: a giver's outer electron is pulled across to chlorine; a taker pulls sodium's electron into its gap; for a full shell, sodium's electron would have to sit in a new shell, which feels no pull (+0), and chlorine cannot take the sample's electrons, which are held by +8. What happens is the planner's (`behaviourOf`, `tradeOf`); the close-up draws it.
- **D. Shell rows on the card** (`q3` 1, 2). The card shows every shell as a row of dots, inner shells dim and the outer one bright. At sodium a new row with one dot appears.
- **E. The pull on each shell** (`q4` 5, 6). A spoke runs from the nucleus to every electron on the rings, as thick as the charge that electron feels: the nucleus's charge less the electrons on rings inside it. Magnesium's outer two hang on thin spokes (+2); the eight beneath on thick ones (+10). An electron past a full shell feels the full shell's charge too, so in chlorine a ninth electron in the third ring is pushed out (−1).
- **F. The spectrometer, sorting** (`q5` 1, boss 4). Tipping a sample plays its atoms, charged, flying in from the left and curving into the bins: each gets the same sideways push, and the heavier ones curve less and land further along. Not to scale: the ruler spreads the masses far apart, and the curves with it.
- **G. Atoms on the pans** (`q6` 3, boss 5). Each pan's load is drawn as a stack of tokens, one per quarter of a mole, each as tall as the mass of one atom. Equal counts make the same number of tokens; oxygen's are taller, so the stack is heavier.
- **H. Reward pictures corrected** (`tallow-explainers.js`). The Rutherford picture traces each particle under the nucleus's push (it slows and turns back before it reaches the nucleus). The magnesium picture shows the pull on each shell, thin on the outer two, thick on the eight beneath, and the outer two leaving; no face, no words. No cyan in any of them.

## Progress

| Fix | Built | Stages it reaches |
| --- | --- | --- |
| A | `core-scenes.js` `beamScene`, painted by `atoms.js` `paintBeam`, dressed by `sceneDress`; the foil's nuclei removed from `lab-props.js` `buildScatterFoil` | q2 2 |
| B | `core-scenes.js` `fieldScene`; the run stamps `flown` (`atoms.js`) | q2 3 |
| C | `test-closeup.js` (`testerPose`, `makeTesterScene`, `paintTesterWindow`), used by `atoms.js` and `cards.js`; tester enlarged in `q2-core.js` 6 and `q3-catalogue.js` 4 | q2 6, q3 4 |
| D | `cards.js` shell rows (`props.rows`); `SHELL_ROWS` in `q3-catalogue.js` | q3 1, 2 |
| E | `atoms.js` `orbitPulls`, `paintOrbit` (called from `table2d.js` on every orbit tray, so 2D and 3D both draw it); `pull` on `q4-ledger.js` `shellOrbit` | q4 5, 6 |
| F | `mass.js` `paintSorting`, piles that grow as atoms land | q5 1, boss 4 |
| G | `mass.js` `panTokens`, `paintTokens` (quarter-mole tokens) | q6 3, boss 5 |
| H | `tallow-explainers.js` `mountRutherfordBeam` (screened push, no contact), `mountMgCation` (pull spokes, no face, no text), 3 cyan colours replaced | q2 2, q2 5, q4 5 rewards |

Other defects found and fixed on the way:

- **The foil gave q2 2's answer away at 3D On.** `buildScatterFoil` set a grid of brass nuclei in the foil, so the student saw the nuclear atom before firing. The foil is now a plain metal sheet.
- **The tester's window was too small to show a close-up** (q2 6, q3 4). It is now a wide window with its own Run key; in q3 4 the recorder strip overlapped it, so the slot and tester were moved (`verify:table` holds the layout).
- **Two briefings ran to three sentences** (q4 5, q6 3) once the new pictures were explained; each is back to two.

Checks: `tools/verify-tallow-why.mjs` (run by `verify:tallow`) holds fixes A–H: every shot reaches the detector its plan names, charged particles bend toward the − plate and neutral ones fly straight, each tester outcome agrees with `tradeOf` for all 18 elements, card rows match the shell filling, the pull on each shell is Z less the inner electrons, heavier atoms land further along, token counts follow moles and heights follow atomic mass, the explainers draw no cyan, and a first press plays. `verify:visuals` holds q2 2, q2 3, q2 6 and q3 4 painting at both settings once their key is pressed and moving in 3D. `npm run verify` passes.

Not seen in a browser (the owner tests): the 3D On close-ups (tester, beam, plates) at real size and lighting, the tester window and card rows on a phone, the timing of each play, and whether the spectrometer arcs read clearly over the ruler.

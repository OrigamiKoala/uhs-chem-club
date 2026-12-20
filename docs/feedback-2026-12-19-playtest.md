# Playtest feedback 2026-12-19

Played: Brinewire (unit10), 3D On, 1440 x 900 desktop pane. Quest 1 (q1-halves): opening card, stage 1 briefing (all 4 slides), stage 1 bench with one wrong answer and its miss message, stage 3 solved with its reward card. The rest of the world (q1 stages 2, 4 to 8; q2 to q6; boss-clamp) was NOT played on screen: editing source reloads the page and a bench takes about 40 s to rebuild, so those stages were audited by reading `src/learn/quests/unit10/*.js` and the kit files, and every fix below was checked with the verify scripts, not by playing the stage. Not checked: 3D Off, phone width, hint rungs on screen, tours (pointer animation), Vess debriefs, the walk to the bench, the arrival cutscene. Practice and worked-problem cards were skipped as out of scope.

This file lists what was found and what was changed in the same pass.

## q1-halves

**Stage 1, briefing slide 1 "Electrons Move".** The first slide said "electrons move from the zinc atoms to the copper ions", which is the answer to the stage 2 prediction ("where do they go?") and to the quest's question. Fixed: replaced by "Zinc in Copper Sulfate", which only says what is in the beaker.

**Stage 1, bench.** Four captions and keys said the same thing three ways: "Solid discs are atoms, rings are ions." under the Before/After windows, "Slowed down and enlarged." under the close-up, and a colour key. Fixed: removed both captions in every kit file that carried them (`cell-redox.js`, `cell-face.js`, `cell-pair.js`: 5 lines). Still open: the close-up's colour key and the Before/After picture beside the 3D beaker show the same thing twice.

**Stage 1, readings.** After tapping a particle its tag read "0→+2 (same)": "(same)" was the unmarked state and contradicted the numbers beside it. Fixed: the tag now shows only the two numbers, and "CHANGED" once marked.

**Stage 1, miss message.** "Zinc reads 0 before and +2 after, so it changed—tap it again to mark CHANGED." told the student what to press. Fixed: "Zinc reads 0 before and +2 after. Compare those two numbers."

**Stage 1, bench (still).** The four particles are tapped twice (read, then mark). The owner dislikes mark dials. Still open: make one tap on a particle mark it as changed, and show its readings beside it all the time.

**Stage 3, bench.** The electron holders (the bowls that count electrons) sat in a tight row and overlapped, so tapping one picked its neighbour. The row for "in" also ran into the row for "out" on the six-electron stage. Fixed: the holders are spaced 50% wider and each side starts clear of the other (`siteSets.ledger`). Still: the whole row only covers half the plate and stays small.

**Stage 3, reward.** Added an atom model: a zinc atom beside a zinc ion that has lost its two outer electrons, with a one-line caption. Checked on screen. Still small in its frame.

**Stage 4, reward.** Added a worked "math" explainer: electrons per run, the smallest shared multiple, then how many times each half runs.

**Stage 6, reward.** Added a worked "math" explainer for balancing permanganate in acid: oxygen with water, hydrogen with $\ce{H+}$, charge with electrons, one line each.

**Stage 7, reward.** Added a worked "math" explainer: why five iron(II) ions match one permanganate ion.

## q2-activity

**Stage 1, reward.** Added an atom model: a copper atom on the strip and the same atom as an ion after it hands electrons to silver ions.

**Stage 4, miss message.** "Choose what happened on the answer dial first." named a dial that is a list. Fixed: "Choose what happened first."

**Stage 6, reward.** Called the partner a "sacrificial anode" before the word "anode" is taught (that is q3, stage 4). Fixed: the card now says the partner is used up in place of the iron and glosses the term in one sentence; added an atom model (magnesium atom, then ion). Still: move the term "anode" before this quest, or teach it here.

## q3-galvanic

**Stage 1, options.** "A steady current" and "A steady current that grows" overlapped in meaning. Fixed: the second now reads "A current that grows stronger".

**Stage 4, reward.** Added an atom model: a copper(II) ion taking two electrons to become an atom.

**Stage 6, reward.** Added a worked "math" explainer: moles of atoms moved per mole of electrons, mass gained by the cathode, mass lost by the anode.

**Stage 7, bench.** The plaque repeated the briefing's sentence about the bars. Fixed: the plaque now keeps the cell description and a short line, "Read it from anode to cathode."

## q4-potential

**Stage 2, reward.** Added a worked "math" explainer: read the two potentials, cathode minus anode, why subtracting a negative adds.

**Stage 5, miss message.** "Choose an answer on the dial first." named a dial that is a list. Fixed: "Choose an answer first."

## q5-load

**Stage 2, hint 3.** "If both ions are still in the beakers at 0 V, tap both on the Model." gave the answer. Fixed: "At 0 V, count how many tin ions and how many lead ions each window still shows."

**Stage 3, miss message.** Same "dial" wording as above. Fixed.

**Stage 4, briefing.** The last sentence ("$K$ is that ratio when the cell has stopped") gave away the answer to "Why does the cell's voltage reach zero?". Fixed: removed.

**Stage 4, reward.** Added a worked "math" explainer: $Q$ from the ion counts, $K$ from the plate, and why $Q = K$ means 0 V.

## q6-electrolysis

**Stage 1, hint 3.** "...the supply must beat 1.10 V and send electrons into zinc." gave the answer. Fixed: now says a supply below 1.10 V cannot reverse the cell and to compare the zinc strip's mass in both directions.

**Stage 1, reward.** Added an atom model: a zinc ion taking two electrons to become an atom.

**Stage 2, reward.** Added an atom model: sodium ion to atom at the cathode, chloride ion to atom at the anode.

**Stage 3, reward.** Added a worked "math" explainer: charge = current × time for each trial.

**Stage 7, reward.** Replaced "overpotential" (never taught) with "chloride ions give up electrons more readily than water does, so chlorine forms instead of oxygen."

**Stage 8, reward.** Added a worked "math" explainer running Faraday's law backwards: grams to moles, moles of electrons, coulombs, current.

## boss-clamp

**Phase 3 and phase 5, rewards.** Added worked "math" explainers for the iron-silver cell voltage and the copper plating mass.

## Second pass: the "not fixed" list

- **q1 stage 1, bench.** Removed the close-up beside the model. It showed the zinc giving electrons to copper, which is the answer to the stage 2 prediction, and repeated the model. The stage now has the Before/After counts and the tappable model only.
- **q1 stage 1, marking.** Each particle always shows its oxidation numbers (before→after); one tap marks it CHANGED, tap again to clear. It was read tap, then mark tap. "Mark" dial labels now read "<particle> changed".
- **q3 stage 4, marking.** The two strips were tapped round "1x anode, 2x cathode". Each strip now has an "Anode" and a "Cathode" choice beside it; one tap sets it. Miss text now reads "Choose anode or cathode for each strip."
- **q1 stage 5, stage 8, q6 stage 2, q2 stage 6.** Checked: each is already one direct tap (a pick or an on/off), so there is no multi-tap dial to remove.
- **Silver atom.** The atom model now draws silver with its real shells (2, 8, 18, 18, 1; `REAL_SHELLS` in `atoms.js`). q2 stage 1's reward shows Ag+ becoming Ag, which matches its text about silver taking the copper or zinc strip's place.

## Still not done

- Everything under "Not checked" at the top (3D Off, phone width, tours, debriefs, rungs 2 and 3 on screen).

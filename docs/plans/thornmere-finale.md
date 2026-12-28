# Thornmere's finale: the Carapace, and the bosses' bodies

Phase 4 of `thornmere-mega-world.md`. Built 2026-12-28. The owner has not played it yet.

## The Carapace

`src/learn/sites/boss-carapace/`, one section of five phases. No lead cards and no practice. Every phase needs an idea from each of its sites at once, on a
molecule no site has shown. Integrity is 3, as in every boss. It opens when all seven sites are done.

| Phase | Joins | The question | Why both sites are needed | Answer |
| --- | --- | --- | --- | --- |
| 1 Two Protons, One Ring | 1 + 2 | Hydroxide closes $\text{HOCH}_2\text{CH(CH}_2\text{SH)CH}_2\text{CH}_2\text{Br}$ into a ring | Either heteroatom would close a ring of five, so ring size cannot decide it. Acidity picks the nucleophile (thiol, pKa about 10.5, against alcohol, about 16), and then it is a substitution from behind | Arrows, 2 steps |
| 2 Which Handedness Is Lost | 3 + 4 | Which of five ketones becomes a mixture of two enantiomers in base | Needs the enolate (which hydrogens can go) and the stereocenter (what the flat ion loses). Decoys: a stereocenter one carbon too far, one with no hydrogen, and one with a second center, which gives diastereomers | Pick molecules |
| 3 Read What the Ring Took | 5 + 6 | Draw the product of an acylation of methylbenzene from its $^{13}$C and $^1$H sheets | Directing rules out meta, the two pairs of ring hydrogens rule out ortho, and only the sheets say which acid chloride it was | Sketch |
| 4 The Sugar of DNA | 7 | An enzyme joins a two-carbon piece on its nitrogen to an aldehyde, and water attacks the ion | Deoxyribose-5-phosphate aldolase. The nitrogen does what oxygen does in an enolate, which no stage of site 7 draws | Arrows, 2 steps |
| 5 Four Flasks to the Gate | all | Plan the route to 2-methyl-5-(prop-2-enyl)cyclopentanone | Start, oxidant, the enolate, the temperature of its flask, and the electrophile. Only the cold flask holds enough of the kinetic enolate | Board (`chamber/route.js`) |

The names above are for us; the stages draw their molecules. In phase 5 the flask is the one of `energy.js`: barriers of 52 and 57 kJ/mol, depths of 20 and 30. They are a
model, not measured values, and at $-78\,^\circ\text{C}$ they give about 95% of the kinetic enolate.

## The bodies

One for each small boss and one for the Carapace, built by `tools/foe-forge/`. What each is made of, how to change one and how to bake it: `tools/foe-forge/README.md`.

| Boss | Body | Loses, phase by phase |
| --- | --- | --- |
| The Bogwalker | A tar still on stilts of peeled trunk, with a cask, kegs, a flue and a lantern | keg, flue, keg, cask |
| The Flanker | A raft of lashed logs on wheels that reaches round with a sluice blade on each side | wheel, wheel, blade, blade |
| The Sorter | A tapped trunk that got up and walked, with six limbs and a pail on every rope | pail, pail, limb, limb |
| The Twin | Two heads on two necks, each the mirror image of the other | wing, wing, head, head |
| The Knot | Three roots grown round one another into a ring and clamped shut | leg, arc, leg, leg |
| The Static | A snag the lightning split, strung with wire and wound with copper | wires, horn, lamp, horn |
| The Weaver | A loom on eight legs that strings links onto one long thread | threads, wheel, threads, feeler |
| The Carapace | Rows of lapped plate over sheet lead, on a crawler with six legs and two shears | four rows of plate |

## Left for the owner

- Play the five phases and each small boss at 3D On and 3D Off. Nobody has played them by hand; the checks work them by touch, and stills of every body and of phases 1, 2, 4 and 5 were looked at.
- `verify:bake` failed on Thornmere before this work began (the scenery is newer than its light bake), and still does. It is not part of the finale.

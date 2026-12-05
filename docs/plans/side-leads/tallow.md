# Tallow (unit01): side leads

Status: **built** (side-leads phase 1, the exemplar; branch `leads/core`). Waiting on the owner's play-test before phase 2.
Lead file: `src/npc/leads/tallow.js`. Field check: `src/npc/checks/tallow-rations.js`. Names and gates: bible §9.

## From the plan

- **Story lead:** Night watch's scorched tarp shows a stencil, DC-7 → the refinery clerk's old Guild register lists Deepcut Seven, struck off thirty years ago → Deepcut Seven
- **Field check:** `q6-weigh` → the raiders' emptied ration crate and one full pack: count by mass how many packs they took → they took ration packs as well as salt → Deepcut Seven
- **Old task it grows from:** `tallow-tarp` (giver `tallow-watch`, item: Scorched Tarp Scrap)

## What was built

**`tallow-story`** (giver Orrin Sabe, night watch; offered from arrival)
1. Talk to Orrin: the two hooded figures and the snagged tarp (the old task's ask, unchanged).
2. Find the Scorched Tarp Scrap by the hauler's tracks (the old task's spot, [-40, 0]).
3. Return it to Orrin: under the soot is a stencil, DC-7; Tomas keeps the old Guild register in the bagging shed.
4. Look at the Guild Register (a records cabinet with the ledger open on it, in the bagging shed): Deepcut Seven, struck off thirty
   years ago on Manifest 30-A and marked "abandoned", with a pencilled margin note, "Crew still aboard."
Files `crew:tallow-tarp` at step 3 (the old note) and `lead:tallow-story` when done. Piece: `tallow-stencil`.

**`tallow-check`** (giver Dario Venn, shift foreman; offered once `unit01/q6-weigh` is cleared)
1. Talk to Dario: the raiders broke open the ration crate; nobody counted the packs.
2. Work at the Ration Crate (a platform scale by the loadout with the crate on it): the field check.
3. Talk to Dario: thirty-six packs is food for a whole crew; whoever raided them was feeding people.
Files `lead:tallow-check`. Piece: `tallow-rations`.

**Field check `tallow-rations`** (mass kit, one stage): the crate (6000 g now) and one pack (350 g) are weighed on the stores scale; the
tally says the crate weighed 18600 g packed full. Answer: (18600 − 6000) ÷ 350 = 36 packs. Misses: 53 (the whole crate), 17 (what is
left), 12600 (a mass, not a count), any other number (what that many packs would weigh). New to `q6-weigh`, whose cases are methane,
oxygen pours, a 72 g water drum, carbon/oxygen/hydrogen drums and formula stages.

**Crew lines:** Jory Pell points to Orrin ("He saw them closer than anyone did"); Rena Kask, after `q6-weigh`, mentions Dario and the
ration crate. Both stay true after the leads are done. Orrin's `task:` field and Tallow's `TASKS` entry are gone (archived).

## Checklist

- [x] Audit: the candidate holds. Counting by mass is `q6-weigh`'s idea (mass ÷ mass of one = how many); the case has no atoms, no
      bench numbers, and no word Tallow's glossary has not earned by `q6-weigh`
- [x] Story lead written from the old task (`fromTask: 'tallow-tarp'`, `taskNote`); a saved task flag carries over
- [x] Field check built from the mass kit: prompt, three hints, grading, reward, a miss reason for every slip
- [x] Crew file: `TASKS` emptied, `task:` removed, pointer lines added
- [x] Props placed with `node tools/npc/pick-lead-spots.mjs tallow --write` (register near `bag-inside`, scale near `loadout`)
- [x] Checks pass: `verify:leads`, `verify:npc tallow`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, `verify:tallow`
- [x] Every line re-read against the pitfalls in the prompt
- [x] Committed on `leads/core`

## Decisions and departures

- **"They took food, not salt" became "ration packs as well as salt".** Tallow's own `q6-weigh` story says the raided salt drums are
  lighter, and Dario already says real salt went missing. The piece and bible §9 now agree with the bench.
- **The register is a prop, not a talk with Tomas,** so the lead shows the `inspect` step the other worlds will copy. Tomas is named as
  its keeper.
- **The ration pack is a "goods" crate in the mass kit** (`props.goods`): weighed in grams, never counted as particles, since a ration
  pack has no formula. It is the kit's only change.

## For phase 3

(none)

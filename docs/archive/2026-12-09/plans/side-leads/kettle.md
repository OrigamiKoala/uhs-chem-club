# Kettle (unit07): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `kettle`, unit `unit07`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/kettle.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The torn log page → the margin carries "A.R." and a Deepcut Seven shift number → Deepcut Seven
- **Field check candidate:** `q6-stoich` → the Council's evacuation sheet: fuel needed versus fuel on hand, from the sheet's own numbers → there was enough → Council
- **Old task it grows from:** `kettle-page` (giver `kettle-clerk`, item: Torn Log Page)

## Pieces this world files (`src/story/threads.js`)

- `kettle-page` (deepcut, filed by `kettle-story`): A log page initialled "A.R." on a Deepcut Seven shift.
- `kettle-fuel` (council, filed by `kettle-check`): The fuel sheet's own numbers say Deepcut Seven could have been lifted.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs kettle --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads kettle`, `verify:npc kettle`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:kettle` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/kettle`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

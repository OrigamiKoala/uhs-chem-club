# Mirrowen (unit06): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `mirrowen`, unit `unit06`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/mirrowen.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The drum seal → its batch number is Dry Basin Twelve's → Dry Basin Twelve
- **Field check candidate:** `q7-separate` → a sample from the Fifth's drum: separate it → fresh water and still waste: they were making drinking water → Dry Basin Twelve
- **Old task it grows from:** `mirrowen-seal` (giver `mirrowen-dockwatch`, item: Drum Seal)

## Pieces this world files (`src/story/threads.js`)

- `mirrowen-seal` (basin, filed by `mirrowen-story`): The drum seal is Dry Basin Twelve's.
- `mirrowen-still` (basin, filed by `mirrowen-check`): The drum held still waste: they were making drinking water.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs mirrowen --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads mirrowen`, `verify:npc mirrowen`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:mirrowen` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/mirrowen`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

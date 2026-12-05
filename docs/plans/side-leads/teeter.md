# Teeter (unit08): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `teeter`, unit `unit08`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/teeter.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** Ezra Pine (the retired raker) asks for the night pumps' operator mark → it is his twin Rin's → he gives the player a message to carry → Dry Basin Twelve
- **Field check candidate:** Story only unless the builder finds an honest case
- **Old task it grows from:** `teeter-filter` (giver `teeter-oldhand`, item: Clogged Pump Filter)

## Pieces this world files (`src/story/threads.js`)

- `teeter-mark` (basin, filed by `teeter-story`): Ezra Pine's twin, Rin, marks the night pumps.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs teeter --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads teeter`, `verify:npc teeter`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:teeter` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/teeter`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

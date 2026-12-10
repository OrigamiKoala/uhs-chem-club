# Lodestone (unit12): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `lodestone`, unit `unit12`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/lodestone.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The torn shipping label → the route code → Guild cargo logs show ships passing the struck-off stations weekly → Council
- **Field check candidate:** `q5-colour` (candidate) → drum paint colours code each drum's sender station → Marcus Teale's drums → Crucible Four
- **Old task it grows from:** `lodestone-label` (giver `lodestone-guard`, item: Torn Shipping Label)

## Pieces this world files (`src/story/threads.js`)

- `lodestone-drums` (crucible, filed by `lodestone-check`): The drums are coded to Marcus Teale's station.
- `lodestone-routes` (council, filed by `lodestone-story`): Guild cargo routes passed the struck-off stations every week.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs lodestone --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads lodestone`, `verify:npc lodestone`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:lodestone` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/lodestone`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

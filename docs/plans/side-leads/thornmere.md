# Thornmere (unit13): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `thornmere`, unit `unit13`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/thornmere.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The cloak thread → the cloaks are cut from Halcyon survey tarps → the patch roster, with the quartermaster's line burned out → Halcyon, Vess
- **Field check candidate:** `q6-polymers` (candidate), or story only
- **Old task it grows from:** `thornmere-thread` (giver `thornmere-lookout`, item: Torn Cloak Thread)

## Pieces this world files (`src/story/threads.js`)

- `thornmere-cloaks` (halcyon, filed by `thornmere-story`): The cloaks are cut from Halcyon survey tarps.
- `thornmere-roster` (vess, filed by `thornmere-story`): The Halcyon roster has the quartermaster's line burned out.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs thornmere --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads thornmere`, `verify:npc thornmere`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:thornmere` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/thornmere`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

# Cinder Halo (unit14): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `cinderhalo`, unit `unit14`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/cinderhalo.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The lost dosimeter badge → "A. Renko" (needs `clue_quicklight_flare`) → Ada Renko is The Catalyst → Deepcut Seven; Marcus Teale's guardian workshop → Crucible Four
- **Field check candidate:** `q5-half-gone` → the badge's reading and its source's half-life: how long has she worked beside the core? → years → Deepcut Seven
- **Old task it grows from:** `cinderhalo-badge` (giver `cinderhalo-ranger`, item: Lost Dosimeter Badge)

## Pieces this world files (`src/story/threads.js`)

- `cinderhalo-badge` (deepcut, filed by `cinderhalo-story`): A lost radiation badge reads "A. Renko". Ada Renko is The Catalyst.
- `cinderhalo-years` (deepcut, filed by `cinderhalo-check`): She has worked beside the core for years.
- `cinderhalo-workshop` (crucible, filed by `cinderhalo-story`): Marcus Teale builds the guardians from station hardware.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs cinderhalo --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads cinderhalo`, `verify:npc cinderhalo`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:cinderhalo` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/cinderhalo`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

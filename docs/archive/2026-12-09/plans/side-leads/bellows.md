# Bellows (unit04): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `bellows`, unit `unit04`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/bellows.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The stamped cylinder tag → the stamp matches Station Nine's mark on Lanternfall → Station Nine
- **Field check candidate:** `q3-ideal` → Station Nine's emergency tank plate (pressure, volume, temperature) against the Guild report's "two days of air" → the report was false → Council
- **Old task it grows from:** `bellows-tag` (giver `bellows-courier`, item: Stamped Cylinder Tag)

## Pieces this world files (`src/story/threads.js`)

- `bellows-stamp` (nine, filed by `bellows-story`): The warm cylinder carries Station Nine's stamp.
- `bellows-tank` (council, filed by `bellows-check`): The report said two days of air. The tank holds weeks.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs bellows --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads bellows`, `verify:npc bellows`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:bellows` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/bellows`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

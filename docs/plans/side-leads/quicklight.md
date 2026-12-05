# Quicklight (unit11): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `quicklight`, unit `unit11`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/quicklight.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The spent flare casing → the radio on the dead emergency carrier → Signe Tarrant answers (needs `clue_quicklight_flare` before she names The Catalyst) and mentions the Halcyon's quartermaster → Station Nine, Vess
- **Field check candidate:** Story only unless the builder finds an honest case
- **Old task it grows from:** `quicklight-casing` (giver `quicklight-radio`, item: Spent Flare Casing)

## Pieces this world files (`src/story/threads.js`)

- `quicklight-carrier` (nine, filed by `quicklight-story`): Signe Tarrant answers on the dead emergency carrier.
- `quicklight-quartermaster` (vess, filed by `quicklight-story`): The Halcyon's quartermaster left on the last shuttle and promised to come back.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs quicklight --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads quicklight`, `verify:npc quicklight`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:quicklight` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/quicklight`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

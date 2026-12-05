# Verdigris (unit09): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `verdigris`, unit `unit09`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/verdigris.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The eaten glove → a Halcyon survey patch inside the cuff → Halcyon
- **Field check candidate:** `q2-scale` → test the two cisterns by the Fifth's camp and mark the unsafe one with a warning → Halcyon
- **Old task it grows from:** `verdigris-glove` (giver `verdigris-sentry`, item: Eaten Work Glove)

## Pieces this world files (`src/story/threads.js`)

- `verdigris-glove` (halcyon, filed by `verdigris-story`): An acid-eaten glove with a Halcyon survey patch.
- `verdigris-cistern` (halcyon, filed by `verdigris-check`): A warning now stands on the cistern below their runoff.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs verdigris --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads verdigris`, `verify:npc verdigris`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:verdigris` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/verdigris`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

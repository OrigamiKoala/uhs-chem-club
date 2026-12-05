# Ember Reach (unit05): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `ember`, unit `unit05`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/ember.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The sheared pipe bolt → its tool marks match a Crucible Four maker's stamp on an old crucible → Crucible Four
- **Field check candidate:** `q2-calorimetry` → water in and out of the tapped line's far end: is that heat enough to keep a shelter warm? → people live underground → Crucible Four
- **Old task it grows from:** `ember-bolt` (giver `ember-pumps`, item: Sheared Pipe Bolt)

## Pieces this world files (`src/story/threads.js`)

- `ember-bolt` (crucible, filed by `ember-story`): The pipe was cut with Crucible Four's tools.
- `ember-shelter` (crucible, filed by `ember-check`): The tapped heat is enough to warm a shelter where people live.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs ember --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads ember`, `verify:npc ember`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:ember` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/ember`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

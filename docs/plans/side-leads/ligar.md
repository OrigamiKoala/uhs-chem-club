# Ligar (unit03): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `ligar`, unit `unit03`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/ligar.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The brass tally tag → its owner is safe and asks to hear the Avalon's radio; he says the voice sounds like someone from the old survey days → Vess
- **Field check candidate:** Story only unless the builder finds an honest case
- **Old task it grows from:** `ligar-tag` (giver `ligar-miner`, item: Brass Tally Tag)

## Pieces this world files (`src/story/threads.js`)

- `ligar-voice` (vess, filed by `ligar-story`): A miner says the Avalon's radio voice sounds like someone from the old survey days.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs ligar --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads ligar`, `verify:npc ligar`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:ligar` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/ligar`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

# Lanternfall (unit02): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `lanternfall`, unit `unit02`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/lanternfall.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The dark glass shard → Ines recognises an old station's lamp pattern: Station Nine went dark thirty years ago and nobody came → Station Nine
- **Field check candidate:** `q3-lines` → a flicker on the far ice: match its line spectrum to the Guild flare chart (an element not used on the bench) → an old distress flare, still fired → Station Nine
- **Old task it grows from:** `lanternfall-shard` (giver `lanternfall-watch`, item: Tinted Glass Shard)

## Pieces this world files (`src/story/threads.js`)

- `lanternfall-glass` (nine, filed by `lanternfall-story`): The dark glass is Station Nine's lamp pattern.
- `lanternfall-flare` (nine, filed by `lanternfall-check`): Someone at Station Nine's old position still fires distress flares.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs lanternfall --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads lanternfall`, `verify:npc lanternfall`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:lanternfall` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/lanternfall`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

# Brinewire (unit10): side leads

Status: **not started** (side-leads phase 2). Prompt: `docs/side-leads-prompt.md` with phase 2, world `brinewire`, unit `unit10`.
Patterns: `docs/plans/side-leads-patterns.md`. Lead file: `src/npc/leads/brinewire.js` (a stub until built). Names and gates: bible §9.

## From the plan

- **Story lead:** The cut clamp jaw → Rin's plating clamp, "D-12" plated into its copper → the player delivers Ezra's message → Dry Basin Twelve
- **Field check candidate:** `q6-electrolysis` → copper mass on a tap's cathode and the current it drew: how long has the tap run? → longer than the Guild says the station has been empty → Dry Basin Twelve
- **Old task it grows from:** `brinewire-jaw` (giver `brinewire-patrol`, item: Cut Clamp Jaw)

## Pieces this world files (`src/story/threads.js`)

- `brinewire-clamp` (basin, filed by `brinewire-story`): The plating clamp is Rin's. Ezra's message is delivered.
- `brinewire-tap` (basin, filed by `brinewire-check`): The tap has run longer than the Guild says the station was empty.

## Checklist

- [ ] Audit: the field-check candidate against its gating bench (new case, no bench value or answer, every word earned); keep, replace from another cleared bench, or make the world story only, and say why below
- [ ] Story lead written from the old task (`fromTask`, `taskNote`; steps 1-3 are its ask, find and return), filing its piece(s)
- [ ] Field check built from the gating bench's kit: prompt, three hints, grading, reward, a miss reason for every slip
- [ ] Crew file: `TASKS` emptied, giver's `task:` removed, pointer lines and `afterBench`/`afterClue` reactions that stay true after the lead
- [ ] Props placed with `node tools/npc/pick-lead-spots.mjs brinewire --write`, each a real look from `three/npc/lead-props.js`
- [ ] Checks pass: `verify:leads brinewire`, `verify:npc brinewire`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and `verify:brinewire` if it exists
- [ ] Every line re-read against the pitfalls in the prompt
- [ ] Committed on `leads/brinewire`

## Decisions and departures

(none yet)

## For phase 3

(none yet)

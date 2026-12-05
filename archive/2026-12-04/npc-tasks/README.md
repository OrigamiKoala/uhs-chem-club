# Crew side tasks (archived 2026-12-04)

Replaced by **side leads** (`docs/plans/side-leads-plan.md`): a step machine (`src/npc/lead-state.js`), per-world
lead files (`src/npc/leads/<world>.js`) and a registry (`src/npc/leads.js`).

- `talk.js` — the old talk module with its ask → remind → thanks task branch. The live `src/npc/talk.js` keeps
  `talkFor`'s line pool and `allLines`, and hands leads to `lead-state.js` `talkAction`.
- `tasks.js` — `CREW_TASKS`, which the lore notebook read for `crew:<task id>`. The notebook now resolves those
  ids through `src/npc/leads.js` (`leadForTask`), so notes already filed keep their words.
- `tallow-tasks.js` — Tallow's `tallow-tarp` task. It is now steps 1–3 of `tallow-story`; a saved
  `npc_task_tallow-tarp` flag carries over (`lead-state.js` `migrateTask`).

The other 13 worlds still declare their task in their crew file; until each world's lead file is built, the
registry runs that task as a three-step lead (`leadFromTask`). Nothing here is imported by live code.

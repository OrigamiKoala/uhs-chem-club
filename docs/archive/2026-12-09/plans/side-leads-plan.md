# Side leads: small quests on every world that advance the story

Status (2026-12-04): **phase 1 built** (branch `leads/core`); waiting on the owner's Tallow play-test before phase 2. Build prompt: `docs/side-leads-prompt.md` (phases 1–3).
Per-world progress lives in `docs/plans/side-leads/<world>.md` (one file per world, so parallel runs never edit the same file).

## Why

The main story answers *what* the Fifth is doing: not alchemy, a nuclear reactor. It barely touches *who* they are. The bible
promises an ending that "exposes corporate abandonment and recovers the stranded crews" (D3), keeps Vess's past open (D3b), and has
the Council order the Avalon to stop looking (`beat_guild_inquiry`). None of that is something the player does in a world. Today
each world has one side task: a crew member asks for an object, the player fetches it, a note is filed. It is chemistry-free, it is a
fetch, and it leads nowhere.

Side leads fix that. Each one is small (3–6 minutes, 2–4 steps), starts from a crew member already walking the world, and files one
**piece** of one of seven story threads. The pieces of a thread are spread over several worlds; when a thread is complete, Vess
says something about it aboard the Avalon, and the Cinder Halo ending names what the player found.

## Decisions in force (owner, 2026-12-04)

| Question | Answer |
|---|---|
| Chemistry or story | **Mixed, per lead.** Some leads are story only (find, inspect, compare, carry). Others are a **field check**: one tabletop stage that applies an idea from a bench the player has already cleared to a new case in the world. |
| Which story | **All three threads:** the abandoned crews (five stations), the Council cover-up, and Vess's past (hinted, never confirmed or denied, per bible D3b). |
| Consequence | **The ending reflects it.** Each completed crew thread is named and shown coming home in the Cinder Halo epilogue; the Council thread adds the exposure; the Vess thread adds one unresolved moment. The main story is complete without any lead. |
| 3D Off | **3D On only**, like the crews. At 3D Off no lead is offered and nothing references them; the epilogue plays its baseline. |
| Rewards | Story only. **No XP**, nothing gated behind a lead, no Standings. Learn-track rules apply (`src/npc/` never calls `session.addXp`, `api.gradeStage`, `api.completeQuest`). |

## Constraints the design must respect

- **Open worlds (bible D4).** A player can visit worlds in any order. Every piece must read correctly on its own; a thread resolves
  when its pieces are all held, in whatever order they arrived.
- **Spoiler and vocabulary gating.** A lead may use only words the player has earned. "Catalyst", the Catalyst's identity,
  "nuclear", "reactor", "radiation", "uranium" and the Act answers appear only in leads whose `requires` include the clue or bench
  that earns them. Chemistry terms follow the world's glossary and `verify:teaching` vocabulary rules. A field check never asks for, or
  states, a value a bench asks for.
- **Copy.** Bible §8 applies: diegetic (no "quest", "level", "button", "game" in narrative strings), at most two sentences per
  transmission, at most 25 words per line, plain names, no route hints toward a bench answer, no anthropomorphic atoms.
- **Tone for 12–17.** Serious, not grim. Nobody in a lead dies or is shown hurt. The abandoned crews survived (bible §4); the stakes
  are that they were left, that some were children then, and that some are sick now.
- **Doctrine for field checks.** Same as a bench stage (`PRODUCT.md` principles 2, 3, 4, 7, 12, 17, 21; `_template.js`): prompt one
  sentence ≤ 25 words stating what to find; one decision; evidence on the table; graded on what is built or measured; two-tap twin for
  every drag; three one-sentence hints (where to look → what to compare → how to reason); reward ≤ 40 words that confirms. A miss is a
  missed trial with a reason; no foe, no Integrity.
- **3D and performance.** Lead props are baked with `mergeStatic` (effect parts `noMerge`), no new `PointLight`s (`lamp-pool.js`),
  no physical overlaps (`tools/lib/overlap.mjs`), spots reachable and off bench bays and the boss arena (same rules as `verify:npc`).

## The story: Manifest 30-A

Thirty years ago the Four Guilds' Council filed **Manifest 30-A**: five stations struck off as *abandoned due to environmental
attrition*. The people on them were alive. They are the Fifth. The player puts a name, a fate and a place to each line of the manifest.

Phase 1 writes this into the bible as a new section (cast, threads, gating table) and the owner approves it before any world is built.
Names below are the approved ones (bible §9, 2026-12-04: Okafor became Renko, Petra Lund became Signe Tarrant, the Sato twins became Ezra and Rin Pine).

### The seven threads

| Thread | Who | What the player learns, piece by piece | Worlds holding pieces |
|---|---|---|---|
| **Deepcut Seven** (Mineral Mining borehole) | Joel Renko, assayer; his daughter Ada, 9 when the station was struck off | The raiders' stencil is a dead station's; they took ration packs as well as salt; a page in the Kettle log carries Ada's initials; on Cinder Halo, Ada Renko is The Catalyst and has worked beside the core for years. | Tallow, Kettle, Cinder Halo |
| **Lamp Station Nine** (Atmospheric Harvesters) | Signe Tarrant, signal keeper | The tinted glass is Station Nine's; someone at Station Nine's old position still fires distress flares; the warm cylinder came from Station Nine; on Quicklight, Signe answers on the dead emergency carrier. | Lanternfall, Bellows, Quicklight |
| **Crucible Four** (Thermal Smelters) | Marcus Teale, furnace engineer, who builds the guardians from station hardware | The pipe was cut with Crucible Four's tools; the stolen heat warms an underground shelter where people live; the drum routes are his. | Ember Reach, Lodestone, Cinder Halo |
| **Dry Basin Twelve** (Moisture Extraction) | Twins Ezra and Rin Pine; Ezra got out and now rakes the Teeter ponds | The drum seal is Dry Basin Twelve's; the drum held still waste, so they were making drinking water; Ezra asks the player to find his twin's mark on the night pumps; the clamp that plates the stolen copper is Rin's. | Mirrowen, Teeter, Brinewire |
| **Survey Barge Halcyon** (the survey crew) | The Halcyon's surveyors | The acid-eaten glove carries a Halcyon patch; their camp drinks from a cistern downstream of their own runoff, and the player leaves a warning; the cloaks are cut from Halcyon survey tarps. | Verdigris, Thornmere |
| **The Council knew** | The Four Guilds' Council | The report said Station Nine's air ran out in two days, and its own tank says weeks; the evacuation sheet said there was not enough fuel to lift Deepcut Seven, and its own numbers say there was; Guild cargo routes passed the struck-off stations every week and never stopped. | Bellows, Kettle, Lodestone |
| **Vess** (never confirmed, bible D3b) | Vess | A Ligar miner hears the Avalon's radio and says the voice sounds like someone he knew; Signe Tarrant mentions the Halcyon's quartermaster, who left on the last shuttle and promised to come back; the Halcyon manifest has the quartermaster's line burned out. | Ligar, Quicklight, Thornmere |

### The leads, world by world

Each world gets one **story lead**, which grows out of its existing side task (the object stays, and becomes step 1), and, where an
honest case exists, one **field check**. Field-check ideas below are **candidates**: the world's builder confirms each against that
world's benches (the case must be new, the bench's own answer must not appear, and every word must be earned by the gating bench) and
replaces or drops it if it fails. Target: at least 10 field checks across the 14 worlds.

| World | Story lead (giver → steps → piece) | Field check candidate (gating bench → new case → piece) |
|---|---|---|
| Tallow `unit01` | Night watch's scorched tarp shows a stencil, DC-7 → the refinery clerk's old Guild register lists Deepcut Seven, struck off thirty years ago → Deepcut Seven | `q6-weigh` → the raiders' emptied ration crate and one full pack: count by mass how many packs they took → they took ration packs as well as salt → Deepcut Seven |
| Lanternfall `unit02` | The dark glass shard → Ines recognises an old station's lamp pattern: Station Nine went dark thirty years ago and nobody came → Station Nine | `q3-lines` → a flicker on the far ice: match its line spectrum to the Guild flare chart (an element not used on the bench) → an old distress flare, still fired → Station Nine |
| Ligar `unit03` | The brass tally tag → its owner is safe and asks to hear the Avalon's radio; he says the voice sounds like someone from the old survey days → Vess | Story only unless the builder finds an honest case |
| Bellows `unit04` | The stamped cylinder tag → the stamp matches Station Nine's mark on Lanternfall → Station Nine | `q3-ideal` → Station Nine's emergency tank plate (pressure, volume, temperature) against the Guild report's "two days of air" → the report was false → Council |
| Ember Reach `unit05` | The sheared pipe bolt → its tool marks match a Crucible Four maker's stamp on an old crucible → Crucible Four | `q2-calorimetry` → water in and out of the tapped line's far end: is that heat enough to keep a shelter warm? → people live underground → Crucible Four |
| Mirrowen `unit06` | The drum seal → its batch number is Dry Basin Twelve's → Dry Basin Twelve | `q7-separate` → a sample from the Fifth's drum: separate it → fresh water and still waste: they were making drinking water → Dry Basin Twelve |
| Kettle `unit07` | The torn log page → the margin carries "A.R." and a Deepcut Seven shift number → Deepcut Seven | `q6-stoich` → the Council's evacuation sheet: fuel needed versus fuel on hand, from the sheet's own numbers → there was enough → Council |
| Teeter `unit08` | Ezra Pine (the retired raker) asks for the night pumps' operator mark → it is his twin Rin's → he gives the player a message to carry → Dry Basin Twelve | Story only unless the builder finds an honest case |
| Verdigris `unit09` | The eaten glove → a Halcyon survey patch inside the cuff → Halcyon | `q2-scale` → test the two cisterns by the Fifth's camp and mark the unsafe one with a warning → Halcyon |
| Brinewire `unit10` | The cut clamp jaw → Rin's plating clamp, "D-12" plated into its copper → the player delivers Ezra's message → Dry Basin Twelve | `q6-electrolysis` → copper mass on a tap's cathode and the current it drew: how long has the tap run? → longer than the Guild says the station has been empty → Dry Basin Twelve |
| Quicklight `unit11` | The spent flare casing → the radio on the dead emergency carrier → Signe Tarrant answers (needs `clue_quicklight_flare` before she names The Catalyst) and mentions the Halcyon's quartermaster → Station Nine, Vess | Story only unless the builder finds an honest case |
| Lodestone `unit12` | The torn shipping label → the route code → Guild cargo logs show ships passing the struck-off stations weekly → Council | `q5-colour` (candidate) → drum paint colours code each drum's sender station → Marcus Teale's drums → Crucible Four |
| Thornmere `unit13` | The cloak thread → the cloaks are cut from Halcyon survey tarps → the patch roster, with the quartermaster's line burned out → Halcyon, Vess | `q6-polymers` (candidate), or story only |
| Cinder Halo `unit14` | The lost dosimeter badge → "A. Renko" (needs `clue_quicklight_flare`) → Ada Renko is The Catalyst → Deepcut Seven; Marcus Teale's guardian workshop → Crucible Four | `q5-half-gone` → the badge's reading and its source's half-life: how long has she worked beside the core? → years → Deepcut Seven |

A world whose story lead needs a later clue (Quicklight, Cinder Halo) offers a first step from arrival and holds the step that needs
the clue until the player has it; the giver says so in one diegetic line ("Come back when you know who signs their messages.").

### How the player finds them

- The giver is a crew member already on the world. Their `[E] TALK` card opens the lead; no floating markers or "!" icons.
- Other crew members' everyday lines may point to the giver by name ("Ask Ines about the night the lamps went out.").
- The Case Board gets a **Manifest 30-A** panel: the manifest page drawn flat (paper is flat), five station lines plus the Council and
  Vess rows. Each piece the player holds stamps its row; a row with pieces still out names the worlds that hold them ("Lanternfall,
  Quicklight"). That is the only directory; it never says how to complete a lead.

### Aboard the Avalon and the ending

- **Thread beats.** When every piece of a thread is held, a short Vess transmission plays aboard the Avalon (≤ 2 sentences, queued
  like `SPINE_BEATS`, order-free). Seven beats.
- **Epilogue, "The Crews Come Home".** After the Cinder Halo boss, a 2D canvas cutscene (`src/ui/cutscene/`, paced Next/Back/Skip,
  reduced motion shows last frames). A baseline always plays: the reactor is safe, the crews of Manifest 30-A are taken aboard and
  given care, the Council is asked to answer for the manifest. Then one shot per completed crew thread, naming them; one for the
  Council thread (the evidence goes to the Guild hearing); one for the Vess thread (Vess stops on the burned line and says nothing
  that confirms it). At 3D Off, or with no threads complete, the baseline alone is a whole ending.

## Engineering shape

- **Data, per world:** `src/npc/leads/<world>.js` exports `LEADS` (lead id → giver, kind `story`|`check`, `requires`
  `{ benches, clues }`, ordered `steps`, the `piece` it files, and its field note). One file per world so parallel builds never collide.
  `src/npc/leads.js` is the registry, written once in phase 1 with all 14 imports pointing at stub files.
- **Threads:** `src/story/threads.js` holds the cast, the seven threads, which lead files each piece, the thread beats and the epilogue
  lines. Written in phase 1; world builders do not edit it (they record any needed change in their progress file for phase 3).
- **Steps:** `talk` (the giver or another crew member speaks), `find` (`[E] TAKE` at a field point, existing carry slot), `inspect`
  (`[E] LOOK` at a prop: one short line card), `deliver` (carry to a named crew member), `choose` (pick one of two or three objects in the
  world on the evidence seen; a wrong pick is a missed trial with a reason), `check` (opens the field check).
- **State:** one session flag per lead, `npc_lead_<id>` = step index or `done` (synced like `npc_task_*`; stays tiny under
  `STATE_MAX_CHARS`). Pure state machine in `src/npc/lead-state.js`, unit-tested headless.
- **Migration:** today's `TASKS` become step 1 of each world's story lead. Existing `npc_task_<id>` = done carries over as step 1 done,
  and `crew:<taskId>` lore ids keep resolving (notebooks store ids). The old task shape is archived, not deleted.
- **Field checks:** one tabletop stage built from an **existing kit** of the gating bench (`src/learn/table/kits/`), mounted in the world
  the way a bench opens, with its own prompt, hints, grading and reward. No new instrument unless no kit fits, and then its smallest
  form. Field checks pass the same `verify:table` and `verify:teaching` rules as bench stages.
- **Talk card:** `src/npc/talk.js` grows from ask → remind → thanks to the step machine; the line card UI (`src/ui/npc-card.js`) is unchanged
  apart from the `choose` step.
- **Placement:** `tools/npc/pick-lead-spots.mjs <world>` proposes lead prop spots (reachable, clear, off bays and the arena) and writes
  only into that world's lead file.
- **Checks:** `tools/verify-leads.mjs` (`verify:leads`, added to `verify-all.mjs`): every giver and deliver target exists on its world;
  every `requires` key is a real quest id or clue; every spot is reachable, off bays and arena, no overlap; every line ≤ 25 words and every
  transmission ≤ 2 sentences; banned diegetic words absent; gated words (`Catalyst`, `Renko` as Catalyst, `nuclear`, `reactor`,
  `radiation`, `uranium`, `fission`) appear only in leads whose `requires` earn them; every thread's pieces are filed by exactly the leads
  `threads.js` names; every thread has a beat and an epilogue shot; the state machine reaches `done` on every lead from every legal
  order; old `npc_task_*` flags migrate; no `addXp`/`gradeStage`/`completeQuest` under `src/npc/` or the field-check code.

## Phases

1. **Exemplar (one strong-model session).** Fix the two spine-beat gating errors found while planning (below). Write the bible section
   for Manifest 30-A. Build the engine, data shapes, registry with 14 stubs, `threads.js`, Case Board panel, migration, `verify:leads`,
   and Tallow's two leads complete. Write `docs/plans/side-leads-patterns.md` (≤ 120 lines): the patterns world builders copy.
   **Owner gate:** the owner reads the bible section and plays Tallow's leads before phase 2 starts.
2. **Worlds (13 sessions, can run in parallel, one world each, own worktree).** Build the world's leads from this table, its
   progress file, and the patterns file. Edit only that world's lead file, crew file, intro props if needed, and its progress file.
3. **Finale (one strong-model session).** Merge-check all worlds; cross-world consistency (names, dates, thirty years, who knows what
   when); thread beats; epilogue cutscene; apply the shared-file changes world builders recorded; full `npm run verify` and build.

## Found while planning (fix in phase 1)

- `beat_the_catalyst` (`src/story/saga.js`) is gated on `clue_kettle_ledger`, but the bible gives the name "The Catalyst" to Quicklight
  (Unit 11) and the vocabulary schedule forbids it earlier. Gate it on `clue_quicklight_flare`.
- `beat_cinder_halo` is gated on the Tallow and Kettle clues but names copper wire, sorted drums, lead plates and a nuclear reactor
  (Brinewire, Lodestone, Thornmere, Cinder Halo). Gate it on the clues it cites.

## Progress

- [x] Phase 1: spine-beat gating fixed (2026-12-04, commit 4266745 on leads/core)
- [x] Phase 1: bible section approved by owner (2026-12-04, bible §9)
- [x] Phase 1: engine, registry, threads, Case Board panel, migration, `verify:leads` (2026-12-04)
- [x] Phase 1: Tallow leads built; patterns file written (2026-12-04; `docs/plans/side-leads/tallow.md`)
- [ ] Owner gate: Tallow played and approved
- [ ] Phase 2: worlds (see `docs/plans/side-leads/<world>.md`)
- [ ] Phase 3: finale, thread beats, epilogue, full verify

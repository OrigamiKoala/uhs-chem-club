{phase} = <fill in: 1 | 2 | 3>
{world} = <phase 2 only: lanternfall | ligar | bellows | ember | mirrowen | kettle | teeter | verdigris | brinewire | quicklight | lodestone | thornmere | cinderhalo>
{unit}  = <phase 2 only: unit02 | unit03 | unit04 | unit05 | unit06 | unit07 | unit08 | unit09 | unit10 | unit11 | unit12 | unit13 | unit14>

# Goal

Build **side leads** in Avalon (repo: `~/chem-3d`), a browser chemistry game for students aged 12 to 17: small quests (3–6 minutes,
2–4 steps) that a crew member already walking each Learn world hands the player, each of which files one piece of a story thread that
runs across the worlds. The plan is `docs/plans/side-leads-plan.md`; it is the spec. You are running **phase {phase}** of it.

When the owner plays a world, they should find leads that are worth doing: each one shows them something about the people behind the
Fifth that the main story does not, the chemistry ones make them use what they just learned on a real problem in that place, and the
Cinder Halo ending changes because of what they found. They should find no fetch-and-return errand that leads nowhere, no line that
gives away a bench answer or spoils a later world, no word a 13-year-old has not been taught yet, no operability bug, no overlapping
text, no prop sunk in the ground or floating, and nothing that pays XP.

**Why this exists.** Every world has one side task today: a crew member asks for an object, the player fetches it, a note is filed. It
is a fetch with no chemistry and no consequence. The story bible promises that the player will expose why the Fifth's crews were
abandoned and bring them home (D3), and keeps Vess's past open (D3b), but nothing in any world lets the player do either. The owner's
words: "little side quests all over the worlds that advance the storyline. Make them meaningful."

**This is one autonomous run.** Do the whole phase without stopping to ask what is next. Stop and ask only if (a) an instruction here
conflicts with `PRODUCT.md`, `CLAUDE.md` or the story bible, (b) a lead in the plan cannot be built honestly (say why and propose the
replacement), or (c) a decision is genuinely the owner's (a change of lore beyond the plan, or of scope). Everything else: decide, do it,
log it in the progress file.

**Be honest about what you cannot verify.** Do not open the game in a browser; the owner play-tests. Every claim about placement,
reachability or overlap comes from a Node check. Every claim about copy comes from a check or a line-by-line read you actually did.

# Owner decisions in force (2026-12-04; do not reopen)

- Leads are **mixed per lead**: story leads (find, inspect, compare, carry, talk) and **field checks** (one tabletop stage that applies an
  idea from a bench the player has already cleared to a new case in the world).
- **All three threads**: the five abandoned stations of Manifest 30-A, the Council cover-up, and Vess's past (hinted, never confirmed or
  denied).
- **The ending reflects them**: completed threads are named in the Cinder Halo epilogue. The main story and the epilogue's baseline are
  complete without any lead.
- **3D On only**: at 3D Off no lead is offered and nothing references one.
- **No XP**, nothing gated behind a lead.

# Authorizations

- **Commit on a branch.** Phase 1: branch `leads/core`. Phase 2: branch `leads/{world}` in your own worktree. Phase 3: branch
  `leads/finale`. Commit your own files only, after each step that passes its checks, with a message saying what changed. **Never push,
  never merge.** Other agents may have uncommitted work in the tree: do not stage, revert or reformat their files.
- Before `npm run build` or `npm run verify`, copy anything in `dist/` that is not build output (the owner keeps reference art in
  `dist/art`) to your scratchpad and put it back after: the build wipes `dist/`. Mid-work, run the single `npm run verify:<name>` scripts.
- **Never delete** code, docs or checks that were once real. Move what you replace under `archive/<date>/` (or `docs/archive/<date>/`)
  with a README saying what replaced it, and disconnect it from live imports.

# Read first, in this order (read large files in chunks; read only what you need)

1. `docs/plans/side-leads-plan.md`, all of it. It is the spec.
2. `docs/story/bible.md`, all of it (178 lines). §8 "Voice and Discipline" governs every line you write.
3. `PRODUCT.md` principles 1–22 (lines 23–51) and section 5, "Pitfalls ledger" (from line 210). Field checks are held to the same
   rules as bench stages.
4. `CLAUDE.md` and `DESIGN.md` (the SCOURED PLATE look; banned: neon, cyan, glassmorphism, rounded corners, emoji, fake status
   indicators, feature-card grids, marketing copy).
5. `docs/plans/npc-plan.md` and the "Crews (NPCs)" and "Quest questions, opening scenes and world troubles" sections of
   `docs/engineering/engine-and-worlds.md` (from about line 710). They say how crews, talk cards, carry slots, field points, scenes and
   props work today.
6. Phase 2 and 3 only: `docs/plans/side-leads-patterns.md` (written by phase 1). Read it **instead of** reading the Tallow lead code
   whole.
7. Phase 2 only: your world's crew file `src/npc/crews/{world}.js`, intro file `src/npc/intros/{world}.js`, its world chart
   `src/learn/worlds/{unit}-*.js`, its glossary `src/learn/glossary/{world}.js`, its episode in `src/story/saga.js` (`EPISODES.{unit}`),
   its entries in `src/story/quest-story.js`, and the bench module of each bench your field check is gated on.

Do not read: `archive/`, `docs/archive/`, old `docs/feedback*.md` files beyond a grep for the world's name, the PNGs in `docs/`.

# Known pitfalls (each was built before and had to be fixed)

- **A fetch that leads nowhere.** An object found and returned with a note that changes nothing. Every lead files a piece that moves
  its thread, and its last line says what the player now knows that they did not.
- **Answers given away.** A line or field check that states an atomic number, mass, ratio, colour, formula or value that a bench asks
  for. A field check uses a different case (a different element, sample or set of numbers) from every stage of its gating bench.
- **Words before they are earned.** A term used before the bench that introduces it, or a story word before its clue ("Catalyst"
  before `clue_quicklight_flare`; "nuclear", "reactor", "radiation", "uranium", "fission" before Cinder Halo's benches). Gate the lead or
  the step with `requires`.
- **Order traps.** Worlds are open in any order. A piece that only makes sense after another world's piece is a defect; each piece
  reads on its own, and the thread resolves whatever order they come in.
- **Text walls and two bad voices.** More than two sentences per transmission or 25 words per line; euphemisms ("push" for pressure,
  "weight" for mass) or textbook density; atoms that "want" or are "happy".
- **Non-diegetic words** in story copy: quest, level, button, game, menu, user, XP, side quest. The in-world word for these is "lead".
- **Route hints** in crew lines toward a bench answer.
- **Crowded field checks.** More than one decision; an extra readout, strip or label the answer does not use; a predict + test +
  choice stacked in one stage (`PRODUCT.md` principle 17). When a field check feels crowded, remove, never explain.
- **Read-off instead of discover** (principle 21): a field check the player can answer by looking at a label.
- **Props in bad places.** Sunk, floating, overlapping a collider, inside a bench bay or the boss arena, unreachable, or visible from
  spawn in a way that clutters the first view.
- **Grim content.** Nobody in a lead dies or is shown hurt. Serious, not grim: the crews were left, some were children then, some are
  sick now.
- **Vess confirmed.** No line confirms or denies that Vess was on a manifest.
- **Dropped work.** Any lead, check or field note listed as "remaining" at the end. Do it.

# Method

## Phase 1: exemplar (core engine, story, Tallow)

1. Fix the two spine-beat gating errors listed in the plan ("Found while planning"). Run `verify:story` and `verify:progression`.
2. Write the **Manifest 30-A** section of `docs/story/bible.md` from the plan's thread table: the five stations, the cast, the Council
   and Vess threads, a gating table (which clue or bench each story word needs), and the epilogue's baseline and per-thread shots. Keep
   it under 120 lines. Then **stop and ask the owner to approve it** (this is the one planned stop in phase 1). Apply their changes.
3. Build the engine as the plan's "Engineering shape" section says: `src/npc/lead-state.js` (pure step machine), lead data shape,
   `src/npc/leads.js` registry with all 14 world imports (13 stub files with an empty `LEADS`), `src/story/threads.js`, the talk card's
   step handling in `src/npc/talk.js` and `src/ui/npc-card.js`, `inspect` and `choose` targets in the world, the field-check mount using
   an existing kit, the Case Board **Manifest 30-A** panel in `src/screens/casefile.js`, lore ids, the `npc_task_*` migration (archive the
   old task shape), `tools/npc/pick-lead-spots.mjs`, and `tools/verify-leads.mjs` (`verify:leads`, added to `verify-all.mjs`) with every
   check the plan lists.
4. Build **Tallow's** two leads complete: data, props, spots, lines, field check, field notes. Make them the example you would want
   copied 13 times.
5. Write `docs/plans/side-leads-patterns.md` (≤ 120 lines): the data shape with one full example, how to gate, how to place props,
   how to mount a field check from a kit, the copy rules with two good and two bad lines, and the checks to run. Create
   `docs/plans/side-leads/<world>.md` for all 14 worlds (Tallow filled in, 13 with the plan's row copied in and an empty checklist).
6. Run `npm run verify` and `npm run build` (rescue `dist/` first). Hand back. The owner plays Tallow before phase 2 starts.

## Phase 2: one world ({world}, {unit})

1. Audit: read your world's row in the plan and your progress file. Check each field-check candidate against its gating bench: is the
   case new, does no value or answer from the bench appear, is every word earned? If a candidate fails, design a replacement from the
   world's other cleared benches, or make the world story only, and log why.
2. Write the leads in `src/npc/leads/{world}.js` following the patterns file. The story lead grows out of the world's existing task
   (its object becomes step 1). Add crew lines that point to the giver and `afterBench`/`afterClue` sets that react to the pieces, in
   `src/npc/crews/{world}.js`.
3. Place props with `node tools/npc/pick-lead-spots.mjs {world}`; give each prop a real, specific look that fits the place (a stamped
   steel tag, a tarp with a stencil, a cistern with a valve), not a coloured box.
4. Build the field check from the gating bench's kit. Prompt, three hints, grading, reward, a miss reason for each wrong answer.
5. Run `verify:leads`, `verify:npc`, `verify:story`, `verify:teaching`, `verify:table`, `verify:intros`, and your world's
   `verify:<world>` if it exists. Fix everything they find, then re-read every line you wrote against the pitfalls above.
6. If you need a change to a shared file (`threads.js`, `talk.js`, the registry, a kit used by another world), **do not make it**:
   record it in your progress file under "For phase 3" with the exact change and why.
7. Update `docs/plans/side-leads/{world}.md`, commit, hand back.

## Phase 3: finale

1. List the `leads/*` branches; for each, read its progress file and diff. Report which worlds are missing; do not build them.
   Tell the owner which branches to merge (by full ref, `refs/heads/leads/<world>`) and wait for them to merge before step 2.
2. Cross-world pass: names, the thirty years, who knows what when, every gate. Every thread's pieces exist exactly once and resolve in
   any order. Apply the "For phase 3" requests from the progress files.
3. Build the seven thread beats aboard the Avalon and the **"The Crews Come Home"** epilogue (2D canvas cutscene in `src/ui/cutscene/`,
   Next/Back/Skip, reduced motion shows last frames): the baseline always, then one shot per completed thread. Each shot shows what its
   line says; explainer animations carry no text beyond Vess's subtitles.
4. Run `npm run verify` and `npm run build` (rescue `dist/` first). Update the plan's progress and
   `docs/engineering/engine-and-worlds.md` with a short "Side leads" section. Hand back.

# Hand back (all phases)

1. What changed, file by file, in a few lines each.
2. Where you departed from the plan and why (each dropped or replaced field check, each changed piece).
3. What scripts verified, with their output summary.
4. What you could not verify, honestly (feel, readability on a phone, whether a line lands).
5. The owner's play list: for each lead, the world, where the giver stands, and what the owner should check (one line each).
6. What is still weak. This should be empty; if it is not, say why you could not fix it.

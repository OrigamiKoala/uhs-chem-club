# Prompt audit: Avalon's agent instructions (2026-12-26)

**Assumptions.** Target model: Claude Opus 5.6, the model that ran this audit. Scope: this project's own instruction files. Your global `~/.claude/CLAUDE.md` and memory files were left out. Edits are proposals in `proposed.patch`; none has been applied. Where two passages conflict, I assumed the newer one (by git blame) is what you want, and each such entry says so. Git history was available and used. Line numbers refer to the working files, including your uncommitted edits.

**Read in full:** `CLAUDE.md`, `AGENTS.md`, `DESIGN.md`, the `quest-builder` and `playtest-review` skills with their references, `docs/prompts/` (3 files), `docs/teaching-pass/README.md` and `BRIEF.md`.
**Read in part:** `PRODUCT.md` (not lines 109-156 or most pitfall tables), `docs/teaching-pass/PROGRESS.md`, `docs/plans/thornmere-map.md`, `thornmere-mega-world.md`, `prompt-lights-particles.md`, `prompt-scenery-bake.md`. `docs/engineering/engine-and-worlds.md` was searched only.
**Not audited:** `.agents/skills/humanizer/` (third-party), `.claude/worktrees/`, archived docs, `docs/story/bible.md`, the rest of `docs/plans/`, and `docs/teaching-pass/PATTERNS.md`, `prompts/` and `worlds/` (pattern search only on `PATTERNS.md` and `prompts/`).

.env files, credential files, private keys, and a coding agent's settings and MCP files are outside this audit, so a prompt or model ID kept in one may not have been checked.

## Highest impact

1. **Three briefs send an agent to do work that is finished** (H1 to H3): the Thornmere map brief, the lights and particles brief, and the teaching-pass guide.
2. **`PRODUCT.md` tells agents to print operating help on the table** (H4), which your 2026-12-16 rule removed. `PRODUCT.md` wins scope disputes, so the old rule can beat the new one.
3. **The side-quest skill describes a live Erebus quest** (H5) whose screen, routes and checks are archived.

## Counts

| Group | Findings |
|---|---|
| 1. Dated prompt text | 2 (both pressure language) |
| 2. Brittle skill and configuration files | 28 (18 with an edit, 10 flagged) |
| 3. Tool descriptions | not applicable |
| 4. Request config and architecture | not applicable |

20 findings have edits: 17 high confidence, 3 medium. They make 43 hunks in 12 files. One hunk (`BRIEF.md` 103-106) carries two findings, H8 and H9, because the lines are too close to split.

This audit did not run your code or prompts, so it has not measured what any change does on your project. Test each change before you rely on it.

## High confidence

All are Group 2, stale fact unless marked "conflict".

### H1. The Thornmere map brief describes solved problems
- **Location:** `docs/prompts/thornmere-map-atv.md:4`, `:40-50`, `:56`, `:99`, `:105`
- **Evidence:** "`{part}` is `core` first"; "What stands in the way today"; "`stage.js` sets every Learn world's bounds and walk grid to 100 m each way"; "Extend `site-plan.js`"
- **Why obsolete:** `docs/plans/thornmere-map.md` records `core` and `s3` as built on 2026-12-22. `stage.js` reads each world's own bounds, and `src/three/thornmere/map-plan.js` exists. The bake command also leaves out the region.
- **Action:** rewrite. Says what exists, points to "What a new region needs", names the remaining regions.

### H2. The lights and particles brief is done
- **Location:** `docs/plans/prompt-lights-particles.md:3`
- **Evidence:** "Send with: `Run docs/plans/prompt-lights-particles.md for {world}`"
- **Why obsolete:** `engine-and-worlds.md:1127`, "Clustered lighting and GPU compute particles (2026-12-13)", records it as built, and `src/three/gpu/compute-particles.js` exists.
- **Action:** add a "Done" note.

### H3. The teaching-pass guide still reads as a plan to run
- **Location:** `docs/teaching-pass/README.md:3-5`; `CLAUDE.md:11`
- **Evidence:** "This folder holds everything for the final teaching pass of the ten live Learn worlds"; "Teaching pass standard and status"
- **Why obsolete:** `PROGRESS.md:115` marks the close-out done on 2026-11-12. The standard itself is in `BRIEF.md`.
- **Action:** rewrite the opening; point `CLAUDE.md` at `BRIEF.md`.

### H4. Where operating help goes (conflict)
- **Location:** `PRODUCT.md:29`, `:54`, `:189`
- **Evidence:** "always given, on the object (captions, notes, legends)"; "Operating help goes on the object"
- **Why obsolete:** `engine-and-worlds.md:202`, "Only necessary words on a table (2026-12-16)", and `bench-cleanup-world.md` quote you: "Anything the user absolutely needs to know feature-wise should go in the tour".
- **Action:** rewrite, following the newer rule. The dated decision row at `:436` stays as history.

### H5. The Erebus wiring list
- **Location:** `quest-builder/references/erebus-anatomy.md:155-161`, `:166-167`, `:171`, `:194`
- **Evidence:** "`screens/quest.js` (`QUEST_ID`), `router.js` (`/quest`, `voyageTargetFor`)"; "Leave Erebus's own files where they are; give it a registry entry"; "`#/quest` stays Erebus"
- **Why obsolete:** the quest was archived on 2026-12-21. `src/router.js:137` sends `/quest` to `#/contracts`; `src/screens/quest.js` is gone.
- **Action:** rewrite to the places that still name `q1`.

### H6. The side-quest skill points at a moved file
- **Location:** `quest-builder/SKILL.md:3`
- **Evidence:** "(those follow docs/world-build-prompt.md)"
- **Why obsolete:** that file is archived; "Building a Learn world" in `PRODUCT.md` is the live source.
- **Action:** rewrite.

### H7. Moved files in the teaching brief
- **Location:** `docs/teaching-pass/BRIEF.md:95`, `:115`
- **Evidence:** "`docs/plans/world-plans.md`", "`docs/AP-coverage-audit.md`", "`docs/general-problems.md`"
- **Why obsolete:** all three are under `docs/archive/`.
- **Action:** rewrite the paths.

### H8. What `npm run verify` does
- **Location:** `BRIEF.md:103`
- **Evidence:** "`npm run verify` stops at the first failure and ends with a build"
- **Why obsolete:** `tools/verify-all.mjs` runs every check, lists all failures, and builds only if all pass.
- **Action:** rewrite.

### H9. Rescuing files from `dist/` (conflict)
- **Location:** `BRIEF.md:106`; `PRODUCT.md:377`
- **Evidence:** "if `dist/art` exists, move it out first and put it back after"; "the owner keeps reference art there"
- **Why obsolete:** the build moves dropped files out itself (`tools/lib/keep-dropped-art.mjs`), and three newer briefs say no rescue is needed.
- **Action:** rewrite.

### H10. Old counts
- **Location:** `PRODUCT.md:34`, `:50`, `:76`, `:96`, `:404`, `:409`, `:414`, `:416`
- **Evidence:** "Only the nine bosses fight"; "Seventy-five are built"; "Kettle (8 benches"; "Verdigris (8"; "107 built Learn quests"; "Counts are 411 stages in 60 quests"
- **Why obsolete:** the facts line (`:73`) says 109 quests, 96 benches, 13 bosses, 904 stages. The folders hold 7 Kettle, 9 Verdigris and 10 Lanternfall benches, and `quest-story.js` has 106 stories, one for each bench and boss outside Thornmere.
- **Action:** rewrite.

### H11. Standings as a screen (conflict)
- **Location:** `PRODUCT.md:60`, `:84`
- **Evidence:** "normalized team leaderboards"; "bridge, Standings, Inventory"
- **Why obsolete:** `PRODUCT.md:19` (2026-12-14, commit "compliance with coppa") says no guild standings are shown. `src/screens/` has no such screen.
- **Action:** rewrite, following the newer line. The server still has a `leaderboard` route; this audit does not touch it.

### H12. "All five world scripts"
- **Location:** `PRODUCT.md:386`
- **Evidence:** "(`tallow`, `lanternfall`, `ligar`, `bellows`, `ember`: ...)"; "run all five world scripts"
- **Why obsolete:** `package.json` now has a check for each world.
- **Action:** rewrite.

### H13. The light count rule
- **Location:** `quest-builder/references/world-build.md:62-63`
- **Evidence:** "`LampPool` with a fixed light count"
- **Why obsolete:** `CLAUDE.md` and `lamp-pool.js` keep the fixed count only on WebGL 2 and phones; desktop WebGPU uses clustered lights.
- **Action:** rewrite the fact. "Never add a `PointLight`" stays.

### H14. The "`verify` chain"
- **Location:** `world-build.md:90`; `erebus-anatomy.md:230-231`
- **Evidence:** "`verify:<world>` and its place in the `verify` chain"
- **Why obsolete:** `verify-all.mjs` finds every `verify:*` script itself; there is no chain to edit.
- **Action:** rewrite.

### H15. Two wrong names in the playtest skill
- **Location:** `playtest-review/SKILL.md:70`, `:145`
- **Evidence:** "`javascript_exec`"; "`docs/feedback-11-21.md`"
- **Why obsolete:** the tool is `javascript_tool` (as `:61` says), and the file is in `docs/archive/2026-12-09/feedback/`.
- **Action:** rewrite.

### H16. A skill missing from the list
- **Location:** `AGENTS.md`, "Skills"
- **Evidence:** the list names only `quest-builder`
- **Why obsolete:** `playtest-review` is also a project skill, listed in `CLAUDE.md`.
- **Action:** add.

### H17. Real terms in side quests (conflict)
- **Location:** `quest-builder/references/game-design.md:25`, `:97`
- **Evidence:** "a side quest lets someone feel it with none"; "less room or more speed means more push"
- **Why obsolete:** the skill's newer wording rule requires real, glossed terms and bans "room" for volume and "push" for pressure.
- **Action:** rewrite, following the newer rule.

## Medium confidence

### M1. Pressure and a note quota in the playtest skill
- **Location:** `playtest-review/SKILL.md:20`, `:22`, `:28`, `:303-304`
- **Evidence:** "Coverage is mandatory: EVERY SINGLE stage"; "a failed review"; "no exceptions"; "If you finish a world with ten, you skimmed"
- **Pattern:** Group 1a, Boosters
- **Why obsolete:** current models over-apply emphasis like this, and a quota invites padded notes.
- **Action:** rewrite at normal volume. Every stage is still required, and the 40 to 80 range stays as a guide.

### M2. A capitalised rule
- **Location:** `PRODUCT.md:45`
- **Evidence:** "**NEVER have too many things going on.**"
- **Pattern:** Group 1a, Boosters
- **Why obsolete:** the sentences after it already state the rule exactly; the capitals only add pressure.
- **Action:** rewrite the heading as "One thing at a time."

### M3. The old play-pass recipe
- **Location:** `PRODUCT.md:390`
- **Evidence:** "`npm run dev -- --port 3011 --strictPort`"; "**reload** (a deep link otherwise flies the ship first)"
- **Pattern:** Group 2, duplicate instructions that have drifted
- **Why obsolete:** the playtest skill has the current set-up and `window.__goDirect`.
- **Action:** rewrite to point there, keeping the two browser-tool limits.

## Flagged, no edit proposed

The first six would change a ban, a limit or a recorded decision, so they are yours to settle.

| # | Location | Evidence | What to settle |
|---|---|---|---|
| F1 | `DESIGN.md:230`, `PRODUCT.md:37` | bans "carbonyl", "carbocation", "nucleophile" | `CLAUDE.md` says big names such as carbocation are taught in Thornmere. Suggested: add "outside Thornmere". |
| F2 | `BRIEF.md:23` | "say 'beyond the exam' nowhere in play text or titles" | `PRODUCT.md:13`, `:118` and `:190` say to label those stages on the bench. |
| F3 | `DESIGN.md:233` | "Don't introduce a border radius above 4px" | `CLAUDE.md` bans rounded corners except `--radius-full`. |
| F4 | `thornmere-site.md:10`, `:66` | "50 to 60" and "between 50 and 62" | Which stage limit holds. |
| F5 | `thornmere-map-atv.md:85` | budget set against what the swamp "has now" | `thornmere-map.md` records actual limits; the brief could name them. |
| F6 | `quest-builder/SKILL.md:35`, `:219` | "feeds Standings" | No Standings screen exists; whether XP totals still need balancing for it. |
| F7 | `DESIGN.md:235-246` | "glassmorphism, candy" | Six "Don't" bullets stop mid-sentence, probably cut when generated. |
| F8 | `DESIGN.md:197` | `rgba(23, 22, 20, 0.95)` | A warm colour, while `tokens.css` uses the cool `rgba(22, 21, 25, 0.94)`. |
| F9 | `world-build.md:17` | "the most recent world built to the current rules" | Not checked that this is still Lodestone. |
| F10 | `thornmere-map-atv.md:36` | `site-plan.js` as "the one plan" | True for the swamp only; the H1 edit says so a few lines later. |

## Checks

- `patch --dry-run` applies cleanly to the working files.
- Full file paths added by the patch exist. No text it changes is matched by a string in `tools/` or `src/` among the phrases searched.
- Not run: `npm run verify`, the build, or a browser.

After applying, run `npm run verify:docs`, which checks `PRODUCT.md`'s counts and paths. For M1, compare a playtest of one quest before and after.

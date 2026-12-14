# Fix Pass Prompt: One Learn World

Replace `<WORLD>` with the world's key (e.g. `kettle`, `teeter`, `verdigris`, `brinewire`, `quicklight`, `lodestone`, `thornmere`, `cinderhalo`, `bellows`, `ember`, `mirrowen`, `tallow`, `lanternfall`, `ligar`) and `<UNIT>` with its unit folder (e.g. `unit03`, `unit08`, `unit09`, `unit10`, `unit11`, `unit12`, `unit13`, `unit14`, `unit04`, `unit05`, `unit06`, `unit01`, `unit02`).

---

You are running a comprehensive **fix pass** on ONE Avalon Learn world: **`<WORLD>` (`<UNIT>`)** in `~/chem-3d`.

Across our playtests and owner reviews, 17 systemic problems keep reappearing across the Learn worlds. Your job is to audit `<WORLD>` against **every single one** of those 17 problems, fix every instance you find in `<WORLD>` (and opt-in/safe shared fixes where a kit or shared UI bug affects `<WORLD>`), and leave `<WORLD>` clean, scientifically accurate, intuitive for a 12–17-year-old who has never taken chemistry, and passing all checks.

**This is one autonomous run.** Do not stop to ask for approval of a plan. Stop and ask the owner ONLY if (a) a fix conflicts with `PRODUCT.md` or `CLAUDE.md`, (b) removing or merging a quest changes `curriculum.js` IDs or story lore in a way the owner should approve, or (c) something is genuinely ambiguous.

**Do NOT test in the browser** unless the owner explicitly says to. Verify with Node scripts, code audits, and `npm run verify:*` / `npm run build` (see dist/ rule below).

---

## Read First (in chunks; only what you need)

1. `CLAUDE.md` — hard engineering rules, teaching doctrine, SCOURED PLATE aesthetic, and commands.
2. `docs/learn-world-recurring-problems.md` — **the 17-item master checklist you are fixing against.** Read it in full.
3. Any existing feedback/audit files for `<WORLD>` in `docs/`:
   - `docs/feedback-*-<WORLD>*.md`, `docs/<WORLD>-audit.md`, and any sections mentioning `<WORLD>` in `docs/feedback-11-*.md`.
4. `<WORLD>`'s quest, kit, debrief, glossary, and 3D world files:
   - `src/learn/quests/<UNIT>/` (all quests + boss)
   - The table kits used by `<UNIT>` in `src/learn/table/kits/` and `src/learn/engine/`
   - `<WORLD>`'s debriefs/explainers, glossary entries (`src/learn/glossary/`), and story entries (`src/story/`)
   - `src/three/<WORLD>.js`, `src/three/<WORLD>/`, and `tools/verify-<WORLD>.mjs`

---

## Phase 0: Audit `<WORLD>` Against All 17 Recurring Problems

Before editing, inspect every quest, stage, boss phase, debrief, explainer, kit, and 3D site file in `<WORLD>` and write a concise audit checklist at `docs/plans/fix-pass-<WORLD>.md` listing every concrete hit for items **#1 through #17** from `docs/learn-world-recurring-problems.md` (with file paths and stage IDs). Update this file as you complete each phase.

---

## Phase 1: Pedagogy, Scientific Accuracy & Stage Flow (#1–#4)

Fix every stage in `src/learn/quests/<UNIT>/`:
- **Explain the "why" (#1):** Ensure no stage asserts a rule or formula without first showing the particle/physical mechanism and letting the student see *why* it happens. Add missing intuitive bridge steps where a concept jumps too abruptly.
- **Fix scientific inaccuracies (#2):** Verify every chemical claim, model, equation, and debrief against real chemistry. Nothing taught on a bench may have to be un-taught later.
- **Vocabulary, notation, primers & math (#3):**
  - Use real chemistry/lab terms glossed once in plain words on first contact; never dump 4–7 new terms in one briefing.
  - Format all equations, fractions/ratios (using `\\frac{a}{b}`, never `÷` or awkward inline slashes like `PV/nT`), scientific notation (`$10^{-34}$`), compound units, chemical formulas, ions (`$\\ce{Pb^{2+}}$`, `$\\ce{N2O2}$`), isotopes, and reactions in LaTeX (`$...$` / `$\\ce{...}$`), which renders seamlessly in Quantico on both DOM and 2D/3D canvas benches (`src/ui/math.js`, `src/ui/math-canvas.js`). Never put `$...$` in IDs, keys, or `check()` comparisons.
  - Verify every attached Primer actually matches the stage's math/topic.
  - Use clean numbers (`300 K`, `600 K`, `900 K`) for proportional discovery. Attach the calculator (`src/ui/calculator.js`) to every multi-step numeric stage and ensure its paste logic matches input format.
- **Cut repetition, busywork & out-of-scope stages (#4):**
  - Merge or trim duplicate stages that repeat the exact same mechanic with no new twist.
  - Eliminate 8–16 click loops (adjust step sizes or controls so testing takes 1–3 actions).
  - Remove or flag out-of-scope content (beyond AP/intro chemistry for `<WORLD>`).

---

## Phase 2: Evidence Integrity, Predict–Test Loop & Feedback (#5–#8)

- **Predict–Test loop & `"Watch first"` (#5):**
  - Remove unwanted/static/unrelated/spoiler `"Watch first"` cards.
  - Ensure test prompts and rewards dynamically read the student's actual stored prediction — never hardcode `"You guessed [correct answer]"` or `"Prediction Confirmed"`.
  - Remove duplicate `"Prediction recorded. Your prediction is recorded..."` strings.
  - Remove concept-spoiling hints and `"after a wrong answer"` locks from ungraded predict stages.
  - Balance distractor lengths, tone, and plausibility so the right option is never guessable by style.
- **Honest, complete bench evidence (#6):**
  - Ensure instruments display live readings *before* Submit, visibly show the physical change when operated, and reset cleanly between samples/stages.
  - Confirm control ranges can actually reach the prompt's target values.
  - Derive bench readouts, miss messages, accepted tolerances, and reward/debrief numbers from one single simulation source so numbers never contradict each other.
- **Remove giveaways & bypasses (#7):**
  - Strip answer-leaking labels/badges/colours/ordered-choice giveaways from cards, charts, and chrome.
  - Ensure stages require using the bench instrument (not solvable by reading a card or fiddling a live net-zero counter), and remove arbitrary gates on unrelated reactions.
- **Miss messages, hints & briefings (#8):**
  - Rewrite miss messages so they name *what the bench currently shows* (never quoting tests the student hasn't run, never leaking the answer, never printing bare unexplained numbers).
  - Enforce the 3-rung hint ladder (**1: where to look** — never how to click a button; **2: what to compare**; **3: how to reason** — never the answer) with consistent timers.
  - Strip rule spoilers and copy-paste worked twins from auto-opened briefings.

---

## Phase 3: Copy, Naming, Story, Debriefs & Explainers (#9–#10)

- **Plain, human, consistent copy (#9):**
  - Replace all weird euphemisms, metaphor apparatus names (`room`, `push`, `knocks`, `pan`, `pot`, `rig`, `crate`, `SPREAD`, etc.), and stiff/ungrammatical prose with clear, natural US English and real lab/chemistry terms.
  - Remove `"simple"`, `"easy"`, `"simplest case"` everywhere.
  - Replace `"What you may use"` with `"Helpful Information"`; remove `"A simulation"`, `"Case Board"` button (where applicable), on-table how-to paragraphs, and all unnecessary/promotional text.
  - Standardize US spelling (`color`, `vapor`, `armor`, `oxidized`, `aluminum`).
- **Story, Case Pins, Debriefs & Explainers (#10):**
  - Ensure every quest's opening question card connects directly to Stage 1 without unexplained lore jargon.
  - Ensure every Case Pin exists and states only conclusions actually proved by `<WORLD>`'s benches.
  - Fix debrief slide backgrounds, stage coverage, data consistency, raw `[object Object]` / plain-text exponent bugs, and tiny captions.
  - **Explainer animations:** make them **passive** (remove buttons/sliders), **one concept per animation**, **animated** (showing the actual mechanism), and **free of text inside the animation** (at most a tiny essential label like an angle or `σ`/`π`).
  - Keep reward cards ≤ 40 words, confirming only what was observed with zero new concepts.

---

## Phase 4: Tabletop Layout, Controls, Tours & State Bugs (#11–#14)

- **Eliminate overlaps & sizing bugs (#11):**
  - Size every slot/tray to fit all assigned cards with no overhang, invisible stacking, or label occlusion; keep card pools fixed-position (no reflow on pickup); return displaced cards to their home row; add explicit numbered slots to ranking rails.
  - Prevent seated cards, jars, meters, and 3D props from covering dials, action keys, legends, or graph axes.
  - Ensure `"Answer"` is printed on every answer slot, graph y-axes are labeled, HUD overlays (boss bar, miss banner, hints, toasts, calculator) never cover prompts/controls or shift bench coordinates, and the calculator sits above the 3D canvas in z-order/pointer events.
- **Fix dials, camera tilt, keys & tap targets (#12):**
  - Replace fiddly/stacked/inverted/clipped dials with clear, well-spaced controls (≥ 28 px hit targets; respond to both knob drag and track tap; no horizontal slider for a vertical list; no stuck orange pop-up labels).
  - Ensure dragging near controls doesn't accidentally tilt/spin the 3D bench camera (or provide a reset).
  - Make primary action keys high-contrast and legible, fix 4–8 px micro-text and truncated decimals (`0.010` → `0.0`), enlarge tiny tap targets (≥ 28 px, visible, aligned with labels), and replace clunky indirect tools with direct clicks/buttons.
- **Fix tours (#13):**
  - Remove ALL tours that merely explain how to submit or drag a card to an answer slot. Auto-open a tour ONLY the first time a genuinely new instrument or control type appears.
  - Verify every remaining tour step matches the exact fixtures and button labels on that stage, has working pointer animations, does not shift the camera off-target, and never spoils the answer or hides essential definitions.
- **Fix softlocks & state bugs (#14):**
  - Fix missing inputs, dead buttons, fighting gates, `Next stage` rebuilds, `3D Off` parity/toggle bugs, typed-input append-on-miss, Restart/Undo cleanup, `FINDINGS` leaks, and excessive bench load times.

---

## Phase 5: 3D Visuals, World Polish & Boss Encounter (#15–#17)

- **3D molecules & honest particle animations (#15):**
  - Replace any 2D molecule representations at 3D On with real 3D models (like Ligar). Remove redundant 2D projections underneath 3D models/spheres/orbitals.
  - Fix broken particle/molecular animations (atoms detaching from bonds, spiraling/freezing/vanishing/unclipped particles, upside-down-V water, lone pairs looking like atoms, stray rings/streaks/squares).
- **World z-fighting, cameras & guest reload (#16):**
  - Fix all z-fighting in `<WORLD>`, especially the **ship landing pad**, building walls/edges, cliffs, and tray/fixture edges.
  - Orient post-bench exit cameras along the path with clear sightlines (never facing a blank wall 1 m away). Verify Sites list stage counts match `curriculum.js`, bench lighting is legible, and guest reload state persists cleanly.
- **Boss encounter (#17):**
  - Ensure boss phases combine/twist `<WORLD>`'s ideas without verbatim-copying earlier stages or introducing new concepts.
  - Replace combat HP damage bars with clean, non-overlapping trial indicators (`CLAUDE.md`: trials, not combat). Keep the bench full-size and legible, remove white-out blooms/camera lurches, and fix premature `"Dispersed"` text.

---

## Hard Rules (Do Not Break)

- **Learn track pays no XP:** Nothing in `src/learn/` may call `session.addXp`, `api.gradeStage`, or `api.completeQuest`.
- **2D/3D Off parity:** Every stage must work and grade identically in 3D On and 3D Off. Every drag has a two-tap twin.
- **SCOURED PLATE aesthetic:** No neon/cyan/glow blooms, glassmorphism, candy gradients, rounded corners (except `--radius-full`), or emoji in markup.
- **3D & perf budgets:** No physical overlaps (`tools/lib/overlap.mjs`, 0.06 m). No pointer lock. Fixed pooled `PointLight`s only. Static props merged; no `backdrop-filter` over live canvas; DPR capped 1.5.
- **Preserve `dist/`:** Before running `npm run build` or full `npm run verify`, back up any non-build files in `dist/` (such as `dist/art`) and restore them afterward.
- **Retire by archiving:** Never delete functional code, docs, or checks; move replaced files to `archive/<date>/` with a README.
- **Shared code caution:** If you fix a shared kit or UI helper, keep it backwards-compatible and run checks for other worlds that use it.

---

## Verification & Close-Out

1. Run the verification suite:
   - `npm run verify:<WORLD>` (if present)
   - `npm run verify:learn`, `npm run verify:table`, `npm run verify:bench`, `npm run verify:story`, `npm run verify:docs`, `npm run verify:normals`
   - Any other affected `verify:*` scripts, and `npm run build` (protecting non-build files in `dist/`).
2. Update `docs/plans/fix-pass-<WORLD>.md` with every item fixed, any item confirmed N/A, and exact verification command outputs.
3. Report to the owner:
   - Summary of fixes grouped by problem #1–#17
   - Exact verification results
   - A short list of **what only the owner can verify in the browser** (visual legibility, drag feel, animation smoothness, and whether any stage's explanation now clicks).

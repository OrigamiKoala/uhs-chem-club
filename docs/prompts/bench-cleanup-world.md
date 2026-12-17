# Prompt: clean up and re-lay out every bench of one world

Send to a fresh agent as: **"Follow `docs/prompts/bench-cleanup-world.md` for world `{world}`."**
(`{world}` is a unit key, `unit01` … `unit14`. The list is in `src/learn/curriculum.js`.)

---

You are cleaning up every Learn bench of world **`{world}`** in this repo (Avalon, a chemistry game for ages 12–17).
Do the whole world in one run. Stop to ask only if a change would alter what a stage teaches or grades.

## Why (the owner's words)

> "Almost all the benches have layout problems: most of the space is empty, objects are arranged arbitrarily, and there is
> far too much going on (too much text, labels, displays). Remove everything that isn't absolutely 100% necessary to
> understanding the concept. No extra details. Remove all advertisements, feature labels, etc. Anything the user
> absolutely needs to know feature-wise should go in the tour. Fix the layouts so they look good, fill the space, and don't
> feel awkwardly placed."

Earlier feedback on Verdigris (`docs/feedback-12-15.md`), which applies everywhere: atoms and ions carry their element written on
them, with no colour legends; the interactive must be big, not a small panel in a corner; a dial sits below the display, never over
it; "Remove the confusing labels around the bench … no other text."

## Done means

The owner opens any stage of `{world}` at 3D On and sees:
- the table filling the screen between the prompt strip and the bottom dock, with no wide bands of empty mat, floor or wall;
- things arranged on purpose: the instrument as the centrepiece, what you act with grouped beside or below it, rows and columns
  lined up, sizes matched;
- only words a student needs to answer: the question (in the prompt strip), answer categories, the readings the question is
  about, and element symbols on atoms. Nothing else;
- the same stage at 3D Off (2D table) laid out just as well;
- every stage still solvable and graded exactly as before.

## Read first (in this order; do not read archives or old feedback files)

1. `CLAUDE.md` (root) — doctrine and hard rules. Note: do not test in the browser yourself, except through `tools/bench-shots.mjs`.
2. `docs/engineering/engine-and-worlds.md` — only the bullets "Only necessary words on a table", "Layout score", "The leaned-in
   camera holds its pose", "Tabletop objects and layout", and your world's own section.
3. The header comment of each quest file in `src/learn/quests/{world}/` before you edit it.
4. `src/learn/table/layout.js` top (`INSTRUMENT_NAMES`, `PLACE_NAMES`): which titles and labels the engine already hides.

## Tools

- Dev server: start one with the Browser `preview_start` (`avalon-nohmr`, port 3013), or if you work in your own worktree, run Vite
  on another port and pass `BASE=http://localhost:<port>/`.
- `node tools/bench-layout-report.mjs {world}` — per stage: **fill** (share of the framed area covered), **screen** (share of the
  screen the table covers; "too wide" means bands of empty floor above and below), **words** painted, and bare tables. Add
  `--text` to list every word the table paints. Start here; it is your to-do list.
- `node tools/bench-shots.mjs <dir> {world}/<quest>[:1,3]` or `--world {world}` — headless screenshots of each stage (1440x900).
  `MODE=off` shoots the 3D Off table. `python3 tools/bench-sheet.py sheet.png <dir>/*.png` makes a contact sheet; use
  `COLS=4 W=360` for a whole world. Look at every stage before and after. Shots taken by jumping (`__lqStage`) skip what earlier
  stages set up, so a stage that depends on a prior one may look emptier than in play: judge layout, not state.

## Method

1. **Audit.** Run the report and shoot the whole world. For each stage write one line in
   `docs/plans/bench-cleanup-{world}.md`: what is filler text, what is badly placed, what is empty. Keep this file current as you
   go; it is how a cut-off session resumes.
2. **Strip text** (fix the class, across every stage of the world, then count what you removed):
   - Instrument names, "close-up" titles, "(not to scale)", "Watch first" and similar: hide them. Generic ones are already in
     `INSTRUMENT_NAMES`; for a kit that paints its own hard-coded title or caption, delete that paint call.
   - Status and placeholder strings painted by kits ("NO SAMPLE IN THE SLOT", "empty", "no sample", "Nothing in the holder",
     "tap a vessel or here"): remove. An empty holder says it is empty by being empty.
   - Colour legends and keys: remove; put the symbol on the atom/ion itself instead (most kits already can; see the Verdigris
     `ph-pour.js` element labels).
   - Explanatory sentences on the plate ("Sped up and crowded. Real pure water…", "ONE LINE PER UNIT OF CHARGE FELT…", stage
     `NOTES` that explain how to read a display): move the how-to into that tool's Tour step (`src/learn/table/tour*.js`,
     `kits/*-tour.js`); drop the rest. Keep a note only if the stage cannot be answered without its data (a constant, a value table).
   - Readouts: keep the reading the question is about; remove extra readouts, units lines and labels that are not used to answer.
   - Content titles stay: which substance is in a flask, which vessel is which, a data card's heading, an axis label, an answer
     category. If two like instruments must be told apart and their generic name is the only difference, opt in with
     `props.showLabel` (fixture) or `showLabel` (zone).
   - The choice bar already drops its heading except for predictions. Answer options themselves: fix duplicates and options that
     differ only in wording (the owner found one stage with two identical options).
3. **Re-lay out every stage.** Tables are declared in table units in each stage's `table` (`bounds { w, h }`, fixture `at`/`size`,
   zone and piece positions). Targets:
   - **Shape:** the framed rectangle near **1.6 : 1** (w : h), or **1.4 : 1** on a stage with a choice bar. The report's shape
     column must read `ok`. Most tables today are too wide (184 x 76 and similar): stack instead of putting things side by side,
     make the instrument deeper, or put the pieces in a row under it.
   - **Fill:** aim for **70 % or more**. Enlarge the instrument (it is the point of the stage), close gaps, shrink `bounds` to what
     is on it. Nothing should float alone in a corner.
   - **Order:** one centrepiece; tools and pieces in a tidy row or column beside or under it; equal sizes for like things; trays in
     one row; a dial under the display it drives, never over it. Same arrangement for the same kind of stage across the world.
   - **Bare tables:** no stage may show an empty table. A predict-only stage shows what the prediction is about (the sample, the
     closed instrument, the before state), or folds into the next stage with `commit-gate.js` (predict first, then the instrument
     opens) if that keeps the same teaching.
   - Keep `layout: 'as-drawn'` only where the engine's automatic swap/balance (`table/near.js`, `table/balance.js`) makes it worse.
4. **Re-audit.** Report and shots again for every stage. Inspect each shot for overlapping or cut-off text, items that don't fit
   their slots, mismatched sizes, a scene too dark to read, things under the prompt strip or the dock. Check a few at 3D Off.

## Constraints

- **Grading must not change.** Do not touch `check()`, `SOLUTIONS`, `MISSES`, or what a stage asks, except to fix a broken or
  duplicated answer option. Moving a piece may break a `free:` point in a solution script: update the script, never the check.
- **Stay in your world.** Edit `src/learn/quests/{world}/` and the kit files only your world uses. `atoms.js` is shared by unit01
  and unit03, `pot.js` by unit07 and unit09: change them only in ways that leave the other world's stages unchanged (check its
  report and verify before and after). Do not edit shared engine files (`src/learn/engine/`, `src/learn/table/*.js` outside
  `kits/`, `src/three/`). If one needs a change, write it under "Engine requests" in your plan file and work around it.
- Parallel agents may be running on other worlds in this same checkout: do not commit, do not switch branches, do not touch other
  worlds' files, and run `--write` for your world only (below).
- Archive, never delete, any whole file you retire (`archive/<date>/`, with a README line). Removing a line of filler text is
  editing, not retiring.
- Text rules: LaTeX for all chemical notation (`$\\ce{...}$`); real terms glossed once; no feature advertising; no personification.
  Tour steps: what it is, what to do, what it shows; never which move solves the stage.
- At 3D On the bench is in a walkable world; you are only moving things on the table, so no pixel-map re-bake is needed. If you do
  touch anything under `src/three/`, follow the pixel-map rule in `CLAUDE.md`.

## Checks

While working: `node tools/bench-layout-report.mjs {world}`, `npm run verify:table`, `npm run verify:choice`,
`npm run verify:learn`, and your world's own `verify:<world>` / `verify:teaching*` script if it has one.
At the end: `node tools/bench-layout-report.mjs --write {world}` (raises your world's floors in `tools/layout-fill.json`; add
`--lower` only if you changed a quest's stage count, since floors are keyed by stage number), then the
full `npm run verify` (it includes `verify:layout`) and `npm run build`. Before any build, move anything that is not build output
out of `dist/` (the owner drops reference art in `dist/art`), and put it back afterwards.

## Hand back

1. Per quest: stages changed, words removed (before → after from the report), score before → after.
2. Anything you departed from in this brief, and why.
3. Engine requests you could not do yourself.
4. What the owner should look at first (the 3–5 stages you are least sure of), with their screenshot paths.
5. One honest line on what you did not see (states only reachable in play, phone layout, 3D Off stages you did not shoot).

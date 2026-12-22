# Bench Cleanup Plan — Unit 10 (Brinewire / Electrochemistry)

Goal: Strip all unnecessary text, colour legends, placeholder strings, and explanatory sentences from the `cell` kit and `unit10` quests; re-lay out all 50 stages across the 7 quests so every stage has `shape: ok` (near 1.6:1, or 1.4–1.8:1 with choice bar), `fill >= 70%` where possible, clean alignment, and zero visual defects at 3D On and 3D Off.

## Kit-level text cleanup (`src/learn/table/kits/cell*.js`) — DONE

- [x] `cell-face.js`: Removed idle placeholders (`"Dip a strip to look at its surface."`, `"No strip."`, `"Run the supply to watch the plate."`), removed colour legend/key (`key(...)`), labelled surface & plated atoms with element symbols instead, removed `"Sped up. One dot stands for..."` (moved to tour) and redundant `"Each ?²⁺ takes 2 electrons..."`.
- [x] `cell-pair.js`: Removed idle placeholders (`"Run the cell..."`, `"Leave the nails..."`, `"Run the supply..."`), removed colour legend/key (`key(...)`), labelled surface atoms with element symbols instead, removed `"Equal rates: no net flow, 0 V."` (moved to tour) and `"Supply"` label.
- [x] `cell-charge.js`: Removed idle placeholder `"Run the cell to watch the ions."` (kept `"Electrons stopped."` when stuck).
- [x] `cell-ladder.js`: Shortened `"Electron energy: higher is up"` -> `"Electron energy"`, removed idle placeholder `"Nothing on the bench yet."`, removed `"Electrons only drop; the drop is the voltage."` and `"To split water, lift electrons from H₂O to H⁺."` (moved to tour).
- [x] `cell-mno4.js`: Shortened `"One permanganate ion in acid, as the card is set"` -> `"Permanganate in acid"`, removed `"The card asks for Mn²⁺ with nothing left over."`.
- [x] `cell-galv.js`: Removed `"Ammeter: the needle points / the way electrons move"` (already in `cell-galv-tour.js`); removed `"Simplified: a real cell's current would / fall to a small trickle, not exactly zero."` (moved to `cell-galv-tour.js`).
- [x] `cell-load.js`: Removed `"Started at 50 dots each..."` and `"Each dot is a group of ions (blue = left, orange = right)"` (moved to `cell-load-tour.js`); removed `"right against left"` (already in `cell-load-tour.js`).
- [x] `cell-rig.js`: Removed `"right against left"` (already in `cell-rig-tour.js`); removed idle `"Lamp"` label (kept `"LIT"` / `"OFF"` after running).
- [x] `cell-dip.js`: Removed `"Each nail is wired to the metal named under its beaker."` and `"Blue spots show where the iron is dissolving."` (already in `cell-dip-tour.js`).
- [x] `cell-supply.js`: Removed `"Model: gas forms once the voltage is high enough"` (moved to `cell-supply-tour.js`).
- [x] `cell-site-sets.js`: Removed unchosen `"tap"`, `"tap if clean"`, `"tap if left"` prompts.
- [x] `cell-attach.js` & `cell-close.js`: Added explicit `rect` / non-ORIGIN `at` placement support so stages can pack fixtures cleanly into 1.6:1 bounds.

## Stage-by-stage status (Before -> After)

- [x] `unit10/q1-halves` (8/8 stages `ok`, avg score 47% -> 71%, words 428 -> 379, 0 failures)
- [x] `unit10/q2-activity` (8/8 stages `ok`, avg score 49% -> 65%, words 264 -> 161, 0 failures; fixed truncated tag on s3)
- [x] `unit10/q3-galvanic` (8/8 stages `ok`, avg score 46% -> 68%, words 526 -> 427, 0 failures)
- [x] `unit10/q4-potential` (7/7 stages `ok`, avg score 47% -> 65%, words 369 -> 271, 0 failures; fixed broken truncated LaTeX tags on s4)
- [x] `unit10/q5-load` (7/7 stages `ok`, avg score 45% -> 68%, words 454 -> 325, 0 failures)
- [x] `unit10/q6-electrolysis` (7/7 stages `ok`, avg score 47% -> 72%, words 371 -> 290, 0 failures)
- [x] `unit10/boss-clamp` (5/5 stages `ok`, avg score 45% -> 64%, words 170 -> 159, 0 failures)

## Remaining steps — DONE
- [x] Visually inspected 3D On contact sheet (`unit10-after-sheet.png`), full-size shots, and 3D Off spot-check sheet (`unit10-after-2d-sheet.png`); fixed `cell-pair.js` `rates` foot clipping (`8.2` -> `9.6`) and tightened `q2-activity s2` above its 65% floor.
- [x] Raised `unit10` floors with `node tools/bench-layout-report.mjs --write unit10` (`verify:layout` passes 50/50 for `unit10`).
- [x] Ran `npm run verify:brinewire`, `verify:table`, `verify:choice`, `verify:learn` (0 `unit10` failures across all checks) and `npm run build` (preserving `dist/art`).

## Engine requests
- `selectorFixture` in `heat-draw.js` prints `"Pick one —"` when idle; removing it globally (shared across units) would trim 2 words on `q2-activity s4`, `q4-potential s5`, `q5-load s3`.
- `bench-layout-report.mjs` calls `createTable(st.table)` without copying `st.choice`, so `viewOf(t)` does not hide choice cards or the `guess` slot during layout scoring on stages where `choice` is declared on `st` rather than `st.table`.

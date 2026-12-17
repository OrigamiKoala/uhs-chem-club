# Bench Cleanup Plan — `unit01` (Tallow)

Baseline: 48 stages across 7 quests (`q1-grain`, `q2-core`, `q3-catalogue`, `q4-ledger`, `q5-assay`, `q6-weigh`, `boss-hopper`).
Baseline report saved in conversation scratch; baseline screenshots captured at 1440x900 (3D On).

## Kit-level text & display cleanup (unit01-only paths)

1. `src/learn/table/kits/atoms.js` (`paintReader`, used only by `unit01/q1-grain` s3): remove `'empty'` placeholder string when slot is empty.
2. `src/learn/table/kits/atoms.js` (`paintTester`, used only by `unit01/q2-core` s6): remove `'no sample'` and `'press the key'` status/placeholder strings.
3. `src/learn/table/kits/test-closeup.js` (`paintTesterWindow`, used only by `unit01`): remove `'NO SAMPLE IN THE SLOT'` placeholder string when slot is empty.
4. `src/learn/table/kits/cards.js` (`paintTester`, used only by `unit01/q3-catalogue` s4): remove `'no card'` and `'press the key'` placeholder strings.
5. `src/learn/table/kits/cards.js` (`paintSizes`, used only by `unit01/q3-catalogue` s7): remove `'set the dial'` instruction caption on the K circle (leave just `'K'`, or the value once set).
6. `src/learn/table/kits/mass.js` (`paintAssay`, `paintCoder`, used only by `unit01`): remove `'chute empty'` and `'nothing tipped'` placeholder strings.
7. `src/learn/table/kits/mass.js` (`paintScale`): check `'WEIGHT 0'` / `'Each full scoop: 6.02 × 10²³ atoms'` (keep `'WEIGHT 0'` as live readout; check whether scoop caption is needed or belongs in tour).
8. `src/learn/table/kits/atoms.js` (`paintPlate`): investigate why `q6-weigh` s4 prints `"Water (H2O)"` twice (probably `table2d.js` + `paintPlate` or KaTeX text extraction).
9. `unit03` safety check: `atoms.js` is shared with `unit03`; verify `node tools/bench-layout-report.mjs unit03` is unchanged before and after.

## Per-stage audit

### `unit01/q1-grain` (8 stages)
- **s1** (score 12%, fill 14%, too wide, 7w): Tiny dish + lens + dial on huge 120x64 table; shrink bounds tightly (~68x40), enlarge scope dial, align dish left and lens+dial right.
- **s2** (score 38%, fill 44%, too wide, 17w): Wide empty strip at bottom and gaps between trays/shelf; tighten bounds (~108x56), deepen trays, close gaps.
- **s3** (score 33%, fill 38%, ok, 1w): Filler `"empty"` in scale; huge dead space in middle; strip `"empty"`, tighten bounds (~108x58), enlarge scale fixture and trays.
- **s4** (score 27%, fill 28%, ok, 17w): Huge empty right and bottom with tiny cutter floating in bottom-right corner; tighten bounds (~94x52), group tray + cutter cleanly below the 4 dishes.
- **s5** (score 20%, fill 23%, too wide, 13w): Huge empty bottom band; tighten bounds (~96x52), group dish + loose atoms left and lens + dial right.
- **s6** (score 23%, fill 26%, too wide, 16w): Huge empty bottom band; tighten bounds (~96x52), group 2 dishes + loose atoms left and lens + dial right.
- **s7** (score 34%, fill 37%, ok, 7w): Empty right third (x 90..120); shrink bounds (~88x50), center 6 atoms over the 2 trays.
- **s8** (score 54%, fill 62%, ok, 18w): Good layout, slight gaps; tighten bounds (~108x58) and widen trays slightly to push fill >70%.

### `unit01/q2-core` (7 stages)
- **s1** (score 25%, fill 26%, ok, 14w): 3 model cards + 1 slot floating on huge 120x64 table; shrink bounds (~84x48), enlarge slot, center cards neatly.
- **s2** (score 49%, fill 56%, ok, 22w): Empty margins right/bottom; tighten bounds (~104x58), enlarge beam and prediction slot.
- **s3** (score 57%, fill 64%, ok, 11w): Good structure; tighten bounds (~104x58), enlarge field and trays slightly.
- **s4** (score 41%, fill 47%, ok, 8w): Empty right side; shrink bounds (~98x56), enlarge charge needle and balance around the centered atom.
- **s5** (score 44%, fill 50%, ok, 10w): Reference specimens scattered with wide empty margins; tighten bounds (~104x58) and align Samples A, B, C cleanly.
- **s6** (score 59%, fill 68%, ok, 27w): Filler `"no sample"` and `"NO SAMPLE IN THE SLOT"`; strip both, tighten bounds (~112x60) to clear >70% fill.
- **s7** (score 35%, fill 41%, too wide, 38w): Empty bottom strip; tighten bounds (~104x56), deepen trays.

### `unit01/q3-catalogue` (7 stages)
- **s1** (score 27%, fill 38%, too wide, 112w): 150x64 too wide; tighten card pitch (13.6) and bounds (~124x66) or 3x6 grid (~90x54) so shape is `ok` and fill >70%.
- **s2** (score 30%, fill 42%, too wide, 116w): 150x64 too wide with empty gap column; tighten pitch/gap (~122x68), keep periodic table shape unmistakable.
- **s3** (score 23%, fill 33%, too wide, 99w): 150x64 too wide; same compact chart grid (~122x68) with 3 loose cards centered below.
- **s4** (score 37%, fill 52%, too wide, 119w): Filler `"no card"` / `"NO SAMPLE IN THE SLOT"`; 150x64 too wide; strip placeholders, use compact chart grid (~124x70), enlarge tester.
- **s5** (score 38%, fill 54%, too wide, 86w): 150x64 too wide; tighten 6-card rows and 4 trays into ~116x64 (`ok`, >70% fill).
- **s6** (score 24%, fill 37%, too wide, 109w): 150x64 too wide; use compact chart grid (~122x68), enlarge Atomic number dial fixture.
- **s7** (score 44%, fill 52%, too wide, 136w): 150x78 too wide; strip `"set the dial"` filler on K; use compact chart grid (~124x76) and enlarge sizes comparison panel.

### `unit01/q4-ledger` (8 stages)
- **s1** (score 31%, fill 35%, ok, 14w): Empty bottom-left and wide gaps; tighten bounds (~102x58), enlarge Charge + Mass meters, compact particle heap.
- **s2** (score 44%, fill 50%, ok, 42w): Gaps around build area and meters; tighten bounds (~106x60), align labels cleanly, enlarge meters.
- **s3** (score 36%, fill 40%, ok, 30w): Empty margins left/right/bottom; shrink bounds (~94x52), deepen trays.
- **s4** (score 38%, fill 43%, ok, 40w): Same as s2; tighten bounds (~106x60), enlarge meters.
- **s5** (score 42%, fill 48%, ok, 14w): Empty margins; tighten bounds (~102x58), enlarge Charge/Mass meters and Taken off tray.
- **s6** (score 41%, fill 47%, ok, 12w): Same as s5; tighten bounds (~102x58), enlarge meters and Spare electrons tray.
- **s7** (score 32%, fill 39%, too wide, 23w): Empty bottom/middle; shrink bounds (~98x52), enlarge Pad charge needle and Pad tray.
- **s8** (score 41%, fill 47%, ok, 45w): Empty bottom strip; tighten bounds (~108x56), deepen trays.

### `unit01/q5-assay` (5 stages)
- **s1** (score 51%, fill 65%, too wide, 17w): Filler `"chute empty"`; 150x72 too wide; strip placeholder, shrink width (~128x72), tighten gaps.
- **s2** (score 41%, fill 58%, too wide, 11w): Filler `"chute empty"`; huge empty bottom band; strip placeholder, enlarge spectrometer vertically (`h: 56`), shrink bounds (~122x66).
- **s3** (score 41%, fill 58%, too wide, 10w): Same as s2; strip `"chute empty"`, enlarge spectrometer, shrink bounds (~122x66).
- **s4** (score 59%, fill 60%, ok, 16w): 150x72 bounds with 100x52 spectrum floating; shrink bounds (~116x66) and enlarge spectrum (~106x58).
- **s5** (score 42%, fill 46%, ok, 41w): Empty gaps around cards and Element slot; tighten bounds (~124x68), enlarge spectrum, align cards and slot neatly.

### `unit01/q6-weigh` (8 stages)
- **s1** (score 15%, fill 23%, too deep, 12w): Tiny molecule + plate on 120x68 table; shrink bounds (~84x48), enlarge plate, place molecule and plate side by side.
- **s2** (score 43%, fill 49%, ok, 14w): Gaps between atoms, plate, scratch corner, scale; tighten bounds (~104x58), enlarge scale & pan.
- **s3** (score 49%, fill 54%, ok, 15w): Balance table has extra margin; tighten bounds (~126x70) and enlarge balance fixture.
- **s4** (score 19%, fill 28%, too wide, 36w): Duplicate `"Water (H2O)"` label; drum + plate floating on 150x72 table; fix label, shrink bounds (~88x50), enlarge plate.
- **s5** (score 42%, fill 48%, ok, 31w): Gaps between rail, plate, scale; tighten bounds (~124x70), enlarge scale & plate.
- **s6** (score 35%, fill 39%, ok, 11w): Empty left/bottom; shrink bounds (~96x54), enlarge scale & pan.
- **s7** (score 15%, fill 24%, too wide, 23w): 2 drums + plate floating on 150x72 table; shrink bounds (~96x54), enlarge plate, align cleanly.
- **s8** (score 44%, fill 51%, ok, 31w): Gaps between atoms, plate, scale; tighten bounds (~106x60), enlarge scale, pan, and plate.

### `unit01/boss-hopper` (5 stages)
- **s1** (score 40%, fill 45%, ok, 60w): Empty bottom strip; tighten bounds (~110x56), deepen trays (keeping top-right clear for foe).
- **s2** (score 29%, fill 33%, ok, 14w): Empty margins and small meters; tighten bounds (~110x60), enlarge Charge/Mass meters (keeping top-right clear for foe).
- **s3** (score 13%, fill 21%, too wide, 61w): Single card row + 3 loose cards on 150x64 table; tighten card pitch and bounds (~116x58, keeping top-right clear for foe).
- **s4** (score 65%, fill 67%, ok, 16w): Filler `"chute empty"`; strip placeholder, tighten bounds slightly (~132x72) to push fill >70%.
- **s5** (score 55%, fill 57%, ok, 11w): Tighten balance bounds (~126x70) and enlarge balance fixture to push fill >70%.

## Engine requests
*(None yet — will note here if any shared engine file needs a change.)*

## Progress
- [x] Audit report & baseline screenshots
- [x] Audit plan written
- [x] Strip filler text (kits + quests) — 34 filler/placeholder words removed across `atoms.js`, `test-closeup.js`, `cards.js`, `mass.js`, and `q3-catalogue.js` (`unit03` layout report verified 100% identical)
- [x] Re-lay out q1–q3 — all 22 stages `shape = ok`, scores raised significantly
- [x] Re-lay out q4–q6 + boss-hopper — all 26 stages `shape = ok`, `verify:table`, `verify:learn`, `verify:choice`, `verify:tallow` all pass
- [x] Updated `tools/layout-fill.json` floors for `unit01` (48 stages)
- [x] Inspect after screenshots (48/48 at 3D On + 8 representative stages at 3D Off), ran full `npm run verify` (59/60 pass; only `verify:pixel` fails due to unrelated edits in `src/three/` by another session) & `npm run build` (passed, `dist/art` preserved)

## Results (before -> after)
- `unit01/q1-grain` (8 stages): words 96 -> 95 (-1), avg score 30.1% -> 55.5% (12%–54% -> 43%–63%), shape ok 4/8 -> 8/8
- `unit01/q2-core` (7 stages): words 130 -> 123 (-7), avg score 44.3% -> 57.7% (25%–59% -> 43%–74%), shape ok 6/7 -> 7/7
- `unit01/q3-catalogue` (7 stages): words 777 -> 759 (-18), avg score 31.9% -> 47.1% (23%–44% -> 33%–62%), shape ok 0/7 -> 7/7
- `unit01/q4-ledger` (8 stages): words 220 -> 220 (0), avg score 38.1% -> 54.4% (31%–44% -> 41%–62%), shape ok 7/8 -> 8/8
- `unit01/q5-assay` (5 stages): words 95 -> 89 (-6), avg score 46.8% -> 66.8% (41%–59% -> 56%–77%), shape ok 2/5 -> 5/5
- `unit01/q6-weigh` (8 stages): words 173 -> 173 (0), avg score 32.8% -> 53.6% (15%–49% -> 35%–65%), shape ok 5/8 -> 8/8
- `unit01/boss-hopper` (5 stages): words 162 -> 160 (-2), avg score 40.4% -> 46.0% (13%–65% -> 22%–64%), shape ok 4/5 -> 5/5

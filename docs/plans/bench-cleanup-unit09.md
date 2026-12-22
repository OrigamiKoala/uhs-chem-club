# Bench Cleanup Plan — Verdigris (`unit09`)

Audit baseline: `node tools/bench-layout-report.mjs unit09 --text` and headless 3D On screenshots (`scratch/shots-before/sheet-before-{1,2}.png`).

## Kit-level text & dial fixes (class-wide across `unit09`)

- `ph-flask.js`: remove `'water not drawn'`, empty-seat `'pH meter'`, meter `'Drag to flask'`, and dead `legendRows` height reservation.
- `ph-scale.js`: remove meter `'Drag to flask'`, empty-seat `'Meter'`, `'Put pH meter on flask to read ion counter'`, `'ion counter'`, and dead `legendRows` height reservation.
- `ph-pairs.js`: remove `'Sped up and crowded. Real pure water...'` and `'One sphere: ... Water molecules not drawn.'` (shrink fixture height accordingly).
- `ph-meet.js`: remove `'The same 14 molecules each time. Each Dilute spreads them 2.2× farther apart. Sped up; water not drawn.'` (shrink height).
- `ph-ind.js`: remove `'HIn: a dye molecule holding its proton...'` and `'Drawn far larger and more plentiful...'`; put `Dye` dial below display (`dialsBelow: true`).
- `ph-titr.js`: remove `'One drawn unit is a tenth of the acid at the start. Na⁺ and the flask's other water not drawn.'` (shrink height).
- `ph-react.js`: remove `'Pour to watch what the jug's particles do.'` / `'One drawn unit is a tenth...'` (shrink height).
- `ph-mix.js`: remove empty-seat `'pH meter'`.
- `ph-buffer.js`: remove `'one sphere is 0.1 mmol'`; put build/reagent dials below display (`dialsBelow: true`).
- `ph-solid.js`: remove `'one sphere is 0.1 mmol'`.
- `ph-race.js`: shorten `'Base it leaves (drop an acid)'` -> `'Base left'` and `'Base (drop a base)'` -> `'Base'`.
- `ph-pour.js`: put `Mark` dial below display (`dialsBelow: true`) when visible.
- `ph-burette.js`: put `Pour size` dial below display (`dialsBelow: true`); drop `dyeNote` filler.
- `ph-strip.js`: put `pH` / `Acid` dials below display (`dialsBelow: true`).
- `pot-titrate.js` & `pot-indlens.js` (used only by `unit09/q9-titrate`): remove `'Burette'`, `'Indicator'`, `'Add indicator to flask'`, `'Close-up of ions'`, `'1 circle = ... mol'`, `'No indicator in the flask yet.'`, `'Indicator drawn large and many...'`.

## Stage-by-stage audit

### `q1-handover`
- s1 (41%, 184x76 too wide): side-by-side pour + transfer bench too wide; make deeper/taller and tighten bounds to ~1.6:1.
- s2 (65%, 164x74 too wide): timeline pour window too wide for choice bar; deepen window & tighten bounds to ~1.4:1.
- s3 (41%, 184x76 too wide): same as s1; deepen pour + transfer and tighten bounds to ~1.6:1.
- s4 (23%, 147x88 ok): 4 pairs + 5 chips spread over huge empty mat; compact rows/columns and enlarge cards/slots for >=70% fill.
- s5 (52%, 186x88 too wide): two pour windows side-by-side too wide for choice bar; make deeper or stack cleanly to ~1.4:1.
- s6 (43%, 196x94 too wide, 60w): remove `ph-pairs` filler sentence; widen/deepen rig + pairs stacked tightly to ~1.6:1.
- s7 (71%, 116x74 ok): move `Mark` dial below display (`dialsBelow`); tighten to ~1.4:1 with choice bar.

### `q2-scale`
- s1 (42%, 112x78 ok, 28w): strip meter/seat filler; enlarge flask and tuck meter neatly beside/below for >=70% fill.
- s2 (30%, 184x56 too wide, 25w): 3 flasks in one wide row -> make flasks deeper (taller window) & tighter width, meter centered below, ~1.6:1.
- s3 (30%, 184x56 too wide, 25w): same as s2.
- s4 (35%, 186x66 too wide, 25w): 3 flasks + 2 meters; deepen flasks and place both meters in a neat row below, ~1.6:1.
- s5 (30%, 184x56 too wide, 24w): same as s2.
- s6 (51%, 191x116 ok, 54w): strip `ph-pairs` + meter/seat filler; stack or pair flask + water close-up tightly for >=70% fill, ~1.4:1.
- s7 (33%, 169x94 ok, 29w): single pure-water flask floating in huge 170x94 table; shrink bounds & enlarge flask to fill ~1.4:1.
- s8 (43%, 182x82 too wide, 52w): strip ion-counter prompt & `ph-pairs` filler; make flask + water close-up deeper and tighter, ~1.4:1.
- s9 (31%, 114x56 too wide, 10w): single sealed flask + meter in wide 124x56; enlarge flask and tighten bounds to ~1.6:1.

### `q3-weak`
- s1 (44%, 169x106 ok, 35w): single pour window in huge 170x106; shrink bounds, enlarge window, move `Mark` dial below, ~1.4:1.
- s2 (54%, 192x88 too wide, 51w): strip `water not drawn`/meter filler; tighten 3 flasks + 2 trays + 3 tags into ~1.6:1.
- s3 (41%, 126x66 too wide, 12w): single flask + meter; enlarge flask and tighten bounds to ~1.6:1.
- s4 (46%, 176x72 too wide, 39w): 3 flasks + rig + 3 tiles; deepen flasks/rig and tighten to ~1.6:1.
- s5 (30%, 140x52 too wide, 16w): flask + plaque too wide; deepen both and tighten bounds to ~1.6:1.
- s6 (38%, 194x72 too wide, 61w): strip `ph-meet` & meter filler; deepen flask + meet window or stack cleanly to ~1.4:1.
- s7 (46%, 176x72 too wide, 36w): same as s4.
- s8 (27%, 176x46 too wide, 39w): rig + 2 tiles in super-wide 176x46; deepen rig and place tiles below/beside for ~1.6:1.

### `q4-structure`
- s1 (22%, 164x68 too wide, 10w): tiny rail + 3 acid cards in 170x68; shrink bounds to fit rail + cards tightly (~1.6:1).
- s2–s6 (73%, 170x104 ok, 52w): shorten `ph-race` "drop an acid/base" labels; check fill/shape (already 73%, ok!).
- s7 (16%, 170x43 too wide, 34w): 5 cards + rail in 170x76 with huge dead bottom; shrink bounds and tighten to ~1.6:1.

### `q5-salts`
- s1 (37%, 184x66 too wide, 30w): strip `ph-react` + meter filler; deepen mix + react windows or stack cleanly to ~1.6:1.
- s2 (39%, 170x114 ok, 29w): single mixing flask in 170x114; shrink bounds around flask to ~1.4:1.
- s3 (51%, 184x100 ok, 35w): strip `ph-react` + `ph-hydro` filler; tighten mix + react + hydro for >=70% fill.
- s4 (51%, 184x100 ok, 34w): same as s3.
- s5 (58%, 196x112 ok, 88w): strip `ph-hydro` filler & redundant note text; tighten 4 flasks + 3 trays + plaque + hydro for >=70% fill.
- s6 (60%, 96x68 too deep, 18w): single mixing flask 76x60 in 104x68; adjust bounds/size so shape is `ok` (~1.6:1).
- s7 (29%, 146x52 too wide, 51w): flask + plaque too wide; deepen flask & plaque, tighten bounds to ~1.6:1.

### `q6-titrate`
- s1 (65%, 156x114 too deep, 72w): strip `ph-titr` filler; put `Pour size` dial below; widen curve/burette or adjust heights so shape is `ok`.
- s2 (22%, 169x52 too wide, 10w): BARE TABLE! Add the acetic acid burette/flask (read-only / before state) so prediction shows what it is about, ~1.4:1.
- s3 (67%, 186x142 too deep, 93w): strip `ph-titr` filler; tighten vertical stack so shape is `ok` (~1.4:1 with choice bar).
- s4 (71%, 200x144 too deep, 129w): strip `ph-titr` filler; tighten vertical stack so shape is `ok` (~1.4:1 with choice bar).
- s5 (65%, 188x102 ok, 85w): strip `ph-ind` filler; move `Pour size` and `Dye` dials below; tighten to >=70% fill.
- s6 (61%, 178x116 too deep, 51w): widen curve/burette or reduce height so shape is `ok` (~1.4:1 with choice bar).
- s7 (21%, 52x100 too deep, 30w): remove `dyeNote` filler; make single burette wider/shorter so shape is `ok` (~1.6:1).
- s8 (63%, 178x100 ok, 42w): move `Pour size` dial below; tighten to >=70% fill.

### `q7-buffer`
- s1 (41%, 172x94 ok, 43w): strip `one sphere is 0.1 mmol`; shrink bounds around the two flasks to >=70% fill (~1.4:1).
- s2 (68%, 104x56 ok, 39w): strip `one sphere is 0.1 mmol`; check choice label typo (`"The acetic acid a acetate flask"`).
- s3 (33%, 76x98 too deep, 23w): build-your-buffer flask too tall/narrow; widen flask, put dials below, shape `ok` (~1.6:1).
- s4 (26%, 196x58 too wide, 18w): mix flask + transfer bench too wide; deepen both and tighten bounds to ~1.6:1.
- s5 (33%, 186x52 too wide, 44w): 3 flasks + plaque in one ultra-wide row; arrange 2x2 or deepen flasks to ~1.6:1.
- s6 (37%, 150x52 too wide, 39w): 2 flasks + plaque too wide; deepen flasks & plaque to ~1.6:1.
- s7 (52%, 78x56 too deep, 25w): single flask too deep for choice bar; widen flask & tighten bounds to ~1.4:1.
- s8 (33%, 124x52 too wide, 41w): flask + plaque too wide; deepen both to ~1.6:1.

### `q8-capacity`
- s1 (18%, 186x48 too wide, 35w): BARE TABLE! Show acetic acid fraction strip (read-only / before state) so prediction is not a bare mat, ~1.4:1.
- s2 (76%, 96x63 ok, 46w): move `pH` dial below display; keep `ok` and >=70% fill.
- s3 (69%, 94x69 too deep, 26w): move `pH` dial below; widen strip slightly so shape is `ok` (~1.6:1).
- s4 (68%, 104x54 too wide, 48w): strip `one sphere is 0.1 mmol`; deepen flasks slightly so shape is `ok` (~1.4:1 with choice bar).
- s5 (78%, 100x58 ok, 26w): already 78% `ok`!
- s6 (50%, 148x54 too wide, 69w): strip `one sphere is 0.1 mmol`; deepen the 3 flasks so shape is `ok` (~1.4:1 with choice bar).
- s7 (65%, 96x75 too deep, 40w): move `pH` & `Acid` dials below; widen strip so shape is `ok` (~1.4:1 with choice bar).
- s8 (57%, 106x48 too wide, 55w): strip `one sphere is 0.1 mmol`; deepen the 2 solid beakers so shape is `ok` (~1.4:1 with choice bar).

### `q9-titrate`
- s1 (23%, 150x64 too wide, 39w): single plaque in 150x64; shrink bounds & enlarge plaque (or show read-only burette/flask) to ~1.4:1.
- s2–s8 (43–48%, 150x64 too wide, 33–60w): strip `pot-titrate` & `pot-indlens` filler; tighten table bounds from 150x64 to match actual glassware + lens/card (~1.5:1–1.6:1) for >=70% fill and `ok` shape.

### `boss-leach`
- s1 (34%, 184x68 too wide, 60w): strip ion-counter prompt + meter/seat filler; deepen flasks and tighten around foe pad for ~1.4:1 `ok`.
- s2 (40%, 184x108 ok, 44w): strip `water not drawn` + meter/seat filler; tighten 3 flasks + rail + meter for >=70% fill.
- s3 (45%, 192x104 ok, 52w): strip meter/seat filler; tighten 3 flasks + 3 trays + plaque + meter for >=70% fill.
- s4 (53%, 180x96 ok, 49w): put `Pour size` dial below; enlarge burette/rack and tighten around foe pad for >=70% fill.
- s5 (34%, 161x52 too wide, 51w): strip `one sphere is 0.1 mmol`; deepen the 2 flasks + plaque and tighten around foe pad for ~1.6:1 `ok`.

## Engine requests
(None so far.)

## Progress
- [x] Audit & before-shots complete
- [x] Kit-level text & dial cleanup (all `ph-*.js` + `pot-titrate.js` + `pot-indlens.js`)
- [x] Re-lay out q1–q5 (all 38 stages `shape: ok`)
- [x] Re-lay out q6–q9 & boss-leach (all 37 stages `shape: ok`, 0 bare tables)
- [x] After-shots & visual inspection (3D On all 75 stages + 17-stage 3D Off sample)
- [x] Layout floors, verify suite, build
- [x] Playtest pass 2026-12-21 (`docs/feedback-2026-12-21-playtest.md`): molecule windows redrawn, dials replaced by choices, math and animation explainers on every quest, debriefs rebuilt
- [x] Post-playtest re-layout pass 2026-12-21: restored all 74 stages of `unit09` to `shape: ok` (0 `too wide`, 0 `too deep`, 0 bare tables), added `w` override to `ph-buffer.js`, `h`/`rackBelow` to `ph-burette.js`, `pour`/`winW`/`h` to `pot-titrate.js`, and fixed all 39 stages whose layout regressed after the playtest pass (q1 s4,s6; q2 s1,s4,s6,s8; q3 s3,s4,s5,s7,s8; q4 s1,s7; q5 s2,s5,s6,s7; q6 s5–s8; q7 s3,s4,s6,s7,s8; q8 s1,s4–s8; q9 s1–s8; boss s2–s4).
- [x] Post-playtest after-shots inspection, layout floor update, full verify & build

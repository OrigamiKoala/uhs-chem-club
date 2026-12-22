# Bench Cleanup Plan — `unit06` (Mirrowen)

Baseline: `node tools/bench-layout-report.mjs unit06` (61 stages across 8 quests).
Before screenshots: `/Users/carlliu/.gemini/antigravity/brain/6b922bcd-f4c8-4033-ad81-705fb0e8c880/scratch/before/`.

## Kit-level filler text to strip (across all unit06 stages)

1. `matter-window.js`:
   - Remove `'ANALYZER'` instrument name label in `paintWindow`.
   - Remove `'0 g'` placeholder in `paintScale` when `!r.weighed` (show blank until weighed).
2. `matter-draw.js`:
   - Remove `'—'` placeholder in `paintProbe` when `r.item && !r.pulled`.
3. `matter-bubble.js`:
   - Remove explanatory sentence `'Both pushes act on the bubble wall.'` in `paintBubble`.
4. `matter-soften.js`:
   - Remove explanatory sentence `'Simplified: each Si–O–Si link drawn letting go at one temperature.'` in `paintSoften`.
   - Hide generic fixture title `'Quartz and glass, warmed together'` (or set `props.hideLabel: true`; panels already say `QUARTZ` and `GLASS`).
5. `matter-tester.js`:
   - Remove `'CONDUCTIVITY TEST'` bottom note (`note` in `solidTestFixture` / `paintTester` when mode is current) and `'—'` status placeholders when untested in `paintCurrent`.
   - Remove `'HEATED 0 TO 2000 °C'` bottom note when x-axis already shows `0 1000 2000 °C`.
6. `matter-curve.js`:
   - Remove `'—'` placeholder in `paintCooler` when `r.item && !r.cooled`.
   - Remove `'none yet'` placeholder and `'LAST SWEEP'` header when no sweep has run yet in `paintPhaseMap` (only show sweep phases once a sweep has been made), and remove redundant `'SET'` word (`${pressureText(r.pressure)}` is already on the dial).
   - Hide `'Cooler: to 37 °C'` generic title or shorten to content `'To 37 °C'`? Keep `'To 37 °C'` since 37 °C is body temperature data needed by the stage.
7. `matter-flask.js`:
   - Remove `'BALANCE'` instrument label and `'—'` placeholder when unweighed in `paintFlask`.
8. `matter-strip.js`:
   - Remove `'VAPOR —'` placeholder in `paintStill` when `!last` (only print `VAPOR ${last.T.toFixed(1)} °C` once collected).
   - Remove `'Order the steps on the rail, then press Submit.'` how-to line in `paintPlan` (if used).
9. `matter-lead.js`:
   - Remove explanatory sentence `'Pulling two molecules apart takes energy'` in `pull` scene (visual shows it; no text in lead-in animation).
   - Remove `'FILTER PAPER'` / `'CLEAN CUP'` / `'500 mL WATER'` if unnecessary, or keep minimal labels only if needed; add `'crystal-glass'` scene for `q4-solids s2` and `'ice-melt'` scene for `q5-crossing s2`.
10. Quest-level filler text:
    - `q2-grip s5`: change `title: 'Probe: ion in water'` to `title: 'Probe'` (hidden by `INSTRUMENT_NAMES`).
    - `q5-crossing s7`: remove `"Water's states"` plaque (`"Phase diagrams map state by pressure & temperature."` — pure explanatory note).
    - `q1-states s3`: hide `'Water heating'` title on `mleadFixture` (use default `'Watch first'`, hidden by `INSTRUMENT_NAMES`).

## Stage-by-stage audit (61 stages)

### `q1-states` (7 stages)
- **s1** (55%, fill 61%, screen 90%, ok, 23w): Empty bottom-right next to press. Tighten bounds and enlarge/center press + trays + jars.
- **s2** (62%, fill 71%, screen 86%, too wide, 24w): 164x86 too wide. Tighten width so shape is ok and fill >= 70%.
- **s3** (28%, fill 40%, screen 70%, too wide, 34w): Lead-in clip off-center right, huge empty left; title `'Water heating'` is filler. Center big lead-in clip in tight bounds (choice bar stage).
- **s4** (55%, fill 68%, screen 81%, too wide, 26w): `'ANALYZER'` label; 150x74 too wide. Strip label, tighten width.
- **s5** (42%, fill 51%, screen 81%, too wide, 30w): `'ANALYZER'` label; huge empty right (hidden choice cards). Strip label, tighten bounds around window + ice jar.
- **s6** (28%, fill 42%, screen 68%, too wide, 18w): `'0 g'` placeholder; 150x62 too wide, empty gaps. Stack rail under balance, shrink bounds.
- **s7** (24%, fill 35%, screen 68%, too wide, 11w): `'0 g'` placeholder; 146x60 too wide, huge empty right. Group balance + 2 jars tightly.

### `q2-grip` (9 stages)
- **s1** (29%, fill 43%, screen 66%, too wide, 20w): Probe + rail side by side on 150x61. Stack rail under probe, shrink bounds.
- **s2** (35%, fill 50%, screen 70%, too wide, 37w): Choice stage with empty right. Tighten bounds around probe + 2 cards.
- **s3** (21%, fill 34%, screen 62%, too wide, 13w): **BARE TABLE** at runtime! Add `mleadFixture` (`scene: 'pull'`) large and centered.
- **s4** (51%, fill 62%, screen 81%, too wide, 31w): 150x74 too wide. Tighten width and gaps.
- **s5** (29%, fill 43%, screen 66%, too wide, 21w): `'Probe: ion in water'` title; 150x61 too wide. Use generic `'Probe'`, stack rail under probe.
- **s6** (37%, fill 45%, screen 81%, too wide, 22w): 148x67 too wide, big gaps. Tighten bounds around probe + 2 cards + slot + `'The same'`.
- **s7** (48%, fill 61%, screen 79%, too wide, 35w): 164x72 too wide (bond well + probe + H2O). Tighten bounds and align cleanly.
- **s8** (56%, fill 68%, screen 83%, too wide, 21w): 158x80 too wide. Tighten width to ~134x80.
- **s9** (49%, fill 57%, screen 86%, too wide, 47w): 150x78 too wide, gaps around trays/cards. Tighten bounds.

### `q3-boil` (8 stages)
- **s1** (42%, fill 53%, screen 79%, too wide, 31w): Choice stage, huge empty right. Tighten bounds around flask + ether card.
- **s2** (46%, fill 50%, screen 93%, ok, 24w): Big empty gap beside flask. Close gaps and tighten bounds.
- **s3** (46%, fill 52%, screen 88%, ok, 24w): Big empty gap beside flask. Close gaps and tighten bounds.
- **s4** (21%, fill 34%, screen 62%, too wide, 18w): **BARE TABLE** at runtime! Add `mleadFixture` (`scene: 'sealed'`) large and centered.
- **s5** (43%, fill 61%, screen 70%, too wide, 35w): 150x64 too wide. Snug water card under/beside flask, tighten bounds.
- **s6** (45%, fill 56%, screen 81%, too wide, 84w): Filler sentence `'Both pushes act on the bubble wall.'`; empty right (hidden choice). Strip sentence, enlarge bubble fixture in tight bounds.
- **s7** (36%, fill 40%, screen 89%, ok, 32w): Empty right next to probe. Stack/tighten bounds around probe + 4 cards + rail.
- **s8** (37%, fill 46%, screen 81%, too wide, 26w): Big gaps around surface plate + selector + 3 cards. Tighten bounds and align.

### `q4-solids` (10 stages)
- **s1** (60%, fill 75%, screen 79%, too wide, 22w): `'CONDUCTIVITY TEST'` & `'—'` placeholders; 150x72 too wide. Strip text, tighten width.
- **s2** (21%, fill 34%, screen 62%, too wide, 21w): **BARE TABLE** at runtime! Add `mleadFixture` (`scene: 'crystal-glass'`) large and centered.
- **s3** (66%, fill 83%, screen 79%, too wide, 24w): `'HEATED 0 TO 2000 °C'` redundant; 150x72 too wide. Strip note, tighten width.
- **s4** (45%, fill 54%, screen 82%, too wide, 86w): Filler sentence `'Simplified: each Si–O–Si link...'`; empty space (hidden choice). Strip sentence, enlarge soften fixture in tight bounds.
- **s5** (53%, fill 65%, screen 82%, too wide, 18w): 150x69 too wide. Tighten bounds.
- **s6** (50%, fill 62%, screen 80%, too wide, 68w): 152x74 too wide. Tighten width/gaps.
- **s7** (58%, fill 61%, screen 94%, ok, 71w): Gaps between trays and cards. Tighten gaps to push fill >= 70%.
- **s8** (58%, fill 74%, screen 79%, too wide, 24w): 150x72 too wide. Tighten width.
- **s9** (61%, fill 78%, screen 79%, too wide, 57w): 150x72 too wide. Tighten width.
- **s10** (57%, fill 71%, screen 79%, too wide, 20w): 150x72 too wide. Tighten width.

### `q5-crossing` (7 stages)
- **s1** (40%, fill 57%, screen 70%, too wide, 50w): 150x64 too wide, big empty space under Answer dial. Stack Answer dial under curve or tighten bounds.
- **s2** (21%, fill 34%, screen 62%, too wide, 27w): **BARE TABLE** at runtime! Add `mleadFixture` (`scene: 'ice-melt'`) large and centered.
- **s3** (57%, fill 64%, screen 89%, ok, 49w): Extra mat margin around heat curve. Tighten bounds to curve.
- **s4** (40%, fill 57%, screen 70%, too wide, 61w): 150x64 too wide, empty space under plaque. Stack plaque under curve or tighten bounds.
- **s5** (42%, fill 59%, screen 70%, too wide, 71w): 150x64 too wide, empty space under plaque. Stack plaque under curve or tighten bounds.
- **s6** (51%, fill 65%, screen 79%, too wide, 51w): `'—'` placeholder; 150x72 too wide (hidden choice cards). Strip placeholder, tighten bounds around cooler + 2 cards.
- **s7** (44%, fill 63%, screen 70%, too wide, 57w): Filler plaque `"Water's states"` + `"LAST SWEEP"` / `"none yet"`; 150x64 too wide. Remove plaque & placeholder, center phase map in tight bounds.

### `q6-solution` (7 stages)
- **s1** (58%, fill 66%, screen 88%, ok, 23w): Close gaps to push fill >= 70%.
- **s2** (44%, fill 46%, screen 94%, ok, 23w): `'BALANCE'` / `'—'` placeholder; huge empty bottom-right. Strip text, tighten bounds around flask + plaque + salt card.
- **s3** (29%, fill 37%, screen 79%, too wide, 24w): Huge empty bottom and right. Tighten bounds around flask + Target plaque.
- **s4** (26%, fill 42%, screen 62%, too wide, 31w): **BARE TABLE** at runtime! Add `mleadFixture` (`scene: 'water'`) large and centered.
- **s5** (39%, fill 44%, screen 89%, ok, 14w): Empty margins around flask + 3 cards. Tighten bounds.
- **s6** (61%, fill 65%, screen 94%, ok, 15w): Close gaps to push fill >= 70%.
- **s7** (31%, fill 42%, screen 74%, too wide, 22w): Flask + rail side by side on 150x67. Stack rail under flask or tighten bounds.

### `q7-separate` (8 stages)
- **s1** (21%, fill 34%, screen 62%, too wide, 25w): **BARE TABLE** at runtime! Add `mleadFixture` (`scene: 'sieve'`) large and centered.
- **s2** (67%, fill 72%, screen 93%, ok, 24w): Already strong (72% fill, ok). Check small polish.
- **s3** (34%, fill 41%, screen 82%, too wide, 20w): Strip + 1 ink card on 129x64. Tighten bounds around strip + ink card.
- **s4** (37%, fill 53%, screen 70%, too wide, 39w): Strip + rail on 150x64. Stack rail under strip or tighten bounds.
- **s5** (37%, fill 53%, screen 70%, too wide, 39w): Strip + rail on 150x64. Stack rail under strip or tighten bounds.
- **s6** (39%, fill 56%, screen 70%, too wide, 23w): `'VAPOR —'` placeholder; Still + rail on 150x64. Strip placeholder, stack/tighten bounds.
- **s7** (43%, fill 57%, screen 76%, too wide, 24w): Boiler + 3 cards on 139x64. Tighten bounds.
- **s8** (23%, fill 29%, screen 80%, too wide, 12w): Rail + 3 step cards on 132x64 (huge empty space). Tighten bounds to ~96x56.

### `boss-undertow` (5 stages)
- **s1** (61%, fill 77%, screen 79%, too wide, 18w): 150x72 too wide (keep FOE_PAD clear). Tighten width/height ratio so shape is ok.
- **s2** (29%, fill 43%, screen 66%, too wide, 62w): Probe + rail on 150x61. Stack rail under probe, keep FOE_PAD clear.
- **s3** (50%, fill 66%, screen 76%, too wide, 32w): Vapour flask + ethanol card on 139x64. Tighten bounds, keep FOE_PAD clear.
- **s4** (42%, fill 59%, screen 70%, too wide, 74w): Heat curve + plaque on 150x64. Stack/tighten bounds, keep FOE_PAD clear.
- **s5** (30%, fill 38%, screen 79%, too wide, 25w): Solution flask + Target plaque + stock card on 150x72. Tighten bounds, keep FOE_PAD clear.

## Progress
- [x] Step 1: Audit and before-screenshots
- [x] Step 2: Strip filler text from matter kits
- [x] Step 3: Re-lay out q1–q4
- [x] Step 4: Re-lay out q5–boss
- [x] Step 5: Re-audit and inspect after-screenshots (3D On + 3D Off)
- [x] Step 6: Update `tools/layout-fill.json` for `unit06` and run verification + `npm run build`

## Engine requests
- `bench-layout-report.mjs` calls `MODEL.createTable(spec, st.title)` without copying `stage.choice` onto `t.choice`, so `viewOf(t)` does not hide choice cards/slots during layout scoring (it only hides them at runtime in `stagerunner.js`). Passing `stage.choice` into `bench-layout-report.mjs` would let the report catch bare predict-only tables directly and score `choice` stages on what the player actually sees.

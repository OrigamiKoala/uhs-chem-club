# Bench cleanup plan — `unit03` (Ligar)

Baseline report (`node tools/bench-layout-report.mjs unit03`): 74 stages across 10 quests.
Target: every stage `shape: ok` (~1.6:1, or ~1.4:1 with choice bar), `fill >= 70%`, no bare tables, only necessary words, clean alignment at 3D On and 3D Off.

## Shared kit & helper text/layout cleanup (unit03-only files)

1. `src/learn/table/kits/atoms-join.js` (only used by `unit03/q1-joins`):
   - Remove placeholder `"PRESS TWO ATOMS TOGETHER"` when `!sub`.
   - Remove `"DOTS: OUTER ELECTRONS. NOT TO SCALE"` caption at bottom of window.
2. `src/learn/table/kits/bonds.js` (only used by `unit03`):
   - `paintSlab`: remove redundant `"SOLID"` state line (only show `"MOLTEN"` when melted, or keep clean; `"IONIC SOLID / SOLID"` repeats "SOLID").
   - `paintGrid` (`q2-lattice` s5): remove hard-coded `"Salt crystal"`, `"Each ion touches only opposite charges"`, and `"Press \"Slide a Layer\""` instruction lines.
   - `paintWells`: remove `"0 = atoms apart"` explanatory caption (axis already shows `0`).
   - `hotplate` / `slabPiece` / `leads` / `hammer`: drop how-to captions (`"Tests current"`, `"Strikes a block"`) from quest declarations.
3. `src/learn/table/kits/domain-field.js` (only used by `unit03`):
   - `paintMolCard`: remove `"SHARED PAIR"` repeated label on `q7-polarity` s1 (the pair dot between atoms is visual; Tour explains it).
   - `paintPlates`: remove `"FIELD OFF"` placeholder text when field is off (keep `"FIELD ON"` or glow only).
4. `src/learn/table/kits/domain-hub.js` (only used by `unit03`):
   - `paintOrbit` / `paintView`: remove `"3D VIEW"` label on the trackball (it's a generic control name; Tour explains it).
5. `src/learn/table/kits/domain-orbitals.js` (only used by `unit03`):
   - `paintBowl`: remove `"NOTHING MIXED"` placeholder string; fix fixture label `"mx-bowl"` (set `hideLabel: true` or proper generic title in `INSTRUMENT_NAMES` / `hideLabel`).
6. `src/learn/table/kits/mo.js` (only used by `unit03`):
   - `paintMagnet`: remove `"PUT GAS IN SLOT"` and `"NOT TESTED"` placeholder strings.
7. `src/learn/quests/unit03/_ligar.js`:
   - `predictStage`: support optional `scene` (`pieces`, `fixtures`, `bounds`, `kit`) so predict stages are never bare tables and frame tightly at ~1.4:1 with `fill >= 70%` (respecting `verify:table` Predict-first: no runnable/dial fixtures, no tools).

## Stage-by-stage audit

### `q1-joins` (6 stages)
- **s1** (18%, 21% fill, too wide, 24w): bare predict table (`150x72`). Add two H atoms on a compact table (`~76x54`) so the prediction is grounded visually.
- **s2** (59%, 75% fill, too wide, 30w): `150x72` too wide; `"0 = atoms apart"` filler. Shrink width to `~116x72` (`ok` shape, fill ~80%+).
- **s3** (43%, 49% fill, ok, 58w): huge duplicated note (`"A ring lights on an atom..."`), `"PRESS TWO ATOMS TOGETHER"`, tiny joinView leaving right-bottom empty. Remove note (move rule to Tour/already visible), enlarge joinView, tighten layout to `>= 70%` fill.
- **s4** (43%, 49% fill, ok, 32w): note `"The number on each atom is its electronegativity."`, `"PRESS TWO ATOMS TOGETHER"`, empty bottom-right. Drop note (numbers are self-evident / in Tour), enlarge joinView, tighten layout.
- **s5** (21%, 24% fill, ok, 15w): note `"Atoms keep bonding until every outer shell is full."`, `"PRESS TWO ATOMS TOGETHER"`, 4 atoms + tiny joinView on `120x64`. Drop note, enlarge joinView, shrink bounds tightly around atoms + joinView.
- **s6** (43%, 49% fill, ok, 14w): `"PRESS TWO ATOMS TOGETHER"`, empty bottom-right. Enlarge joinView, balance 3 trays + 4 pairs tightly.

### `q2-lattice` (8 stages)
- **s1** (18%, 21% fill, too wide, 29w): bare predict table. Show cold ionic salt block on compact table (`~76x54`).
- **s2** (52%, 66% fill, too wide, 33w): `150x72` too wide; note `"A streak behind a particle..."`, `"Tests current"` caption, repeated `"SOLID"`. Drop note & caption, re-lay out `~126x76` with hotplate + 4 blocks + leads + 3 aligned trays.
- **s3** (48%, 50% fill, ok, 17w): hotplate left, empty right side; repeated `"SOLID"`. Expand hotplate across width (`~118x72`), align 4-block rail above it.
- **s4** (52%, 65% fill, too wide, 24w): `150x72` too wide; repeated `"SOLID"`. Compact to `~126x76` matching s2.
- **s5** (38%, 48% fill, too wide, 58w): `150x72` too wide; `"Salt crystal"`, `"Each ion touches only opposite charges"`, `"Press 'Slide a Layer'"`. Strip hardcoded text, compact table around grid + slide button (`~100x70`).
- **s6** (37%, 46% fill, too wide, 20w): `150x72` too wide; `"Tests current"`, repeated `"SOLID"`, empty bottom-left. Compact to `~120x72`, enlarge hotplate, tuck leads & answer tray cleanly.
- **s7** (28%, 36% fill, too wide, 22w): `150x72` too wide; `"Strikes a block"`, repeated `"SOLID"`, huge empty left. Compact to `~112x68`, align 3 blocks + hammer on left and 3 trays on right (or top/bottom).
- **s8** (25%, 31% fill, too wide, 8w): `150x72` too wide; repeated `"SOLID"`, huge empty space. Compact to `~104x64`, 3 alloy blocks + 2 wide trays.

### `q3-distance` (5 stages)
- **s1** (61%, 77% fill, too wide, 45w): `150x72` too wide; note `"Energy is in kilojoules..."` (axes already show kJ/mol and pm!), `"0 = atoms apart"`. Remove note, shrink width to `~118x72`.
- **s2** (18%, 21% fill, too wide, 22w): bare predict table. Show C–C single and triple pair tags on compact table (`~76x54`).
- **s3** (62%, 66% fill, ok, 52w): `150x77` ok shape; slightly low fill (66%). Enlarge wells slightly and tighten bounds to `~136x80` (`>= 70%` fill).
- **s4** (50%, 51% fill, ok, 24w): hotplate leaves right side empty. Widen hotplate and tighten bounds to `~116x70`.
- **s5** (16%, 36% fill, too wide, 28w): `150x40` framed, rail labels overlap spheres! Tighten width and give rail proper vertical room (`~108x64` or stack salts above rail so labels sit clear and fill >= 70%).

### `q4-dots` (10 stages)
- **s1** (24%, 30% fill, too wide, 5w): 1 shell specimen + 1 dial on `120x64` (`110x52` framed). Tighten bounds to `~86x52`, enlarge dial/specimen.
- **s2** (27%, 30% fill, ok, 19w): 5 small specimens + dial on `120x64`. Tighten bounds to `~104x62`, align reference row cleanly above Sulfur + dial.
- **s3** (32%, 34% fill, ok, 6w): 3 specimens + dial on `120x64`. Tighten bounds to `~96x58`.
- **s4** (68%, 78% fill, ok, 20w): good layout! Strip tool captions (`"Two electrons"`, `"Takes one back"`).
- **s5** (18%, 21% fill, too wide, 26w): bare predict table. Show C and O atoms (or CO₂ atoms) on compact table (`~76x54`).
- **s6–s10** (68–69%, 78–79% fill, ok, 20–24w): good layouts! Strip tool captions (`"Two electrons"`, `"One electron"`, `"Takes one back"`).

### `q5-resonance` (8 stages)
- **s1** (18%, 21% fill, too wide, 24w): bare predict table. Show O₃ atoms/slate preview on compact table (`~76x54`).
- **s2** (31%, 35% fill, ok, 21w): small O₃ slate + dial + Length Meter (`"Measures a bond"`) on `120x64`. Strip caption, enlarge slate, tighten bounds to `~104x62`.
- **s3** (47%, 52% fill, ok, 31w): two O₃ slates + tools (`"Adds a pair"`, `"Takes one back"`) on `120x64`. Strip captions, enlarge slates, tighten bounds to `~108x64`.
- **s4** (15%, 18% fill, too deep, 17w): tiny CO slate at top, huge empty space below, note `"Carbon brings 4 valence electrons; oxygen brings 6."`. Keep compact data note (`"Valence: C 4, O 6"`), enlarge CO slate, tighten bounds to `~88x56`.
- **s5** (33%, 37% fill, ok, 16w): small O₃ slate + formal charge dial on `120x64`. Enlarge slate, tighten bounds to `~100x60`.
- **s6** (30%, 34% fill, ok, 26w): two small CO₂ slates + Charge Reader (`"Formal charge"`) on `120x64`. Strip caption, enlarge slates, tighten bounds to `~108x64`.
- **s7** (27%, 29% fill, ok, 33w): small SCN⁻ slate + 3 tools (`"Adds a pair"`, `"Takes one back"`, `"Formal charge"`) + EN note on `120x64`. Keep EN data note, strip tool captions, enlarge slate, tighten bounds to `~96x60`.
- **s8** (38%, 41% fill, ok, 26w): small NO₃⁻ slate + dial + Length Meter (`"Measures a bond"`) on `120x64`. Strip caption, enlarge slate, tighten bounds to `~104x62`.

### `q6-shape` (11 stages)
- **s1, s3–s10** (39–41%, 56–59% fill, too wide, 10–11w): `150x64` too wide; tiny `"3D VIEW"` trackball in empty bottom-right. Strip `"3D VIEW"` label, compact bounds to `~116x68`, enlarge hub and stack domains tray + trackball neatly on the right.
- **s2** (18%, 21% fill, too wide, 2w): 3D model predict stage on `150x72`. Compact bounds to `~108x64` so the 3 models and prediction slot fill the screen.
- **s11** (19%, 19% fill, ok, 4w): single `SF₄` card on `150x64` (`70x42` framed). Shrink bounds tightly around the card (`~54x34`) or enlarge card so fill >= 70%.

### `q7-polarity` (5 stages)
- **s1** (44%, 63% fill, too wide, 41w): `150x64` too wide; `"SHARED PAIR"` x4. Strip `"SHARED PAIR"`, compact to `~122x72`.
- **s2** (55%, 56% fill, ok, 17w): `"FIELD OFF"` placeholder. Strip `"FIELD OFF"`, tighten bounds to `~112x68` so plates + HCl fill >= 70%.
- **s3** (20%, 25% fill, too deep, 18w): bare predict table. Show CO₂ molecule card on compact table (`~76x54`).
- **s4** (58%, 63% fill, ok, 36w): `158x88` with staggered Polar/Nonpolar trays and empty space; `"FIELD OFF"`. Strip `"FIELD OFF"`, align Polar/Nonpolar trays cleanly in one column beside plates, 5 molecule cards in a tidy row below, compact to `~136x80`.
- **s5** (15%, 26% fill, too wide, 16w): `150x64` (`119x42` framed) with 1 card + 1 dial. Compact to `~86x52`.

### `q8-hybrid` (9 stages)
- **s1** (18%, 21% fill, too wide, 22w): bare predict table. Show carbon orbitals on compact table (`~76x54`).
- **s2** (35%, 50% fill, too wide, 11w): `150x64` too wide. Compact to `~114x68`, enlarge orbital board.
- **s3, s8, s9** (41%, 53% fill, too wide, 17w): `150x64` too wide; `"mx-bowl"` raw ID printed, `"NOTHING MIXED"` placeholder. Hide `"mx-bowl"` label, remove `"NOTHING MIXED"`, compact to `~116x68`.
- **s4** (64%, 91% fill, too wide, 19w): `150x64` too wide. Adjust to `~120x70` (`ok` shape, fill ~85%+).
- **s5** (18%, 21% fill, too wide, 25w): bare predict table. Show C₂H₆ and C₂H₄ cards on compact table (`~76x54`).
- **s6** (45%, 65% fill, too wide, 16w): `150x64` too wide. Deepen/compact to `~122x72`.
- **s7** (14%, 25% fill, too wide, 9w): `150x64` (`121x42` framed) with 1 card + 1 dial. Compact to `~86x52`.

### `q9-orbitals` (7 stages)
- **s1** (18%, 21% fill, too wide, 19w): bare predict table. Show O₂ card on compact table (`~76x54`).
- **s2** (34%, 45% fill, too wide, 13w): `150x68` too wide; `"PUT GAS IN SLOT"`. Strip placeholder, compact to `~114x68`, align slot + magnet + trays + 4 gas cards cleanly.
- **s3–s5** (47%, 67% fill, too wide, 16–20w): `150x64` too wide. Enlarge overlap track and compact to `~122x72` (stack or align answer dial neatly).
- **s6–s7** (47–50%, 67–71% fill, too wide, 22–23w): `150x64` too wide; `"NOT TESTED"` placeholder on s7. Strip `"NOT TESTED"`, compact to `~122x72`.

### `boss-warden` (5 stages)
- **s1** (38%, 39% fill, ok, 22w): hotplate + 3 salts + tray on `150x82` with empty bottom-right. Enlarge hotplate, compact to `~118x72` (keeping `FOE_PAD` clear).
- **s2** (34%, 36% fill, ok, 20w): small HCN slate + tool captions (`"Adds a pair"`, `"Takes one back"`). Strip captions, enlarge slate, compact to `~104x64`.
- **s3** (47%, 67% fill, too wide, 15w): **OVERLAP BUG** — Angle dial overlaps `Electron domains` tray and Protractor! Fix layout completely on `~122x72` (keeping `FOE_PAD` clear).
- **s4** (46%, 65% fill, too wide, 21w): `150x64` too wide; `"FIELD OFF"`, Dipole Arrows floating in empty corner. Strip `"FIELD OFF"`, compact to `~120x72`.
- **s5** (24%, 34% fill, too wide, 10w): `150x64` too wide; `"PUT GAS IN SLOT"`. Strip placeholder, compact to `~108x66`.

## Engine requests

1. **`tools/verify-learn.mjs` predict-stage visual preview support:** Lines 1861–1862 (`q3-distance` s2), 1938–1939 (`q4-dots` s5), 2011–2012 (`q5-resonance` s1), 2130 (`q7-polarity` s3), 2258–2259 (`q9-orbitals` s1), 3452–3453 (`q1-joins` s1), and 3550–3551 (`q2-lattice` s1) assert `!Object.values(t0.fixtures).length && Object.keys(t0.pieces).length === 3` (or `2`). Because `choice.js` hides the guess cards and prediction slot in the live browser, those 9 choice-bar predict stages still render an empty mat at 3D On/Off. `bonds.js` already has `paintPreview` and `previewBox(id, kind, at)` implemented (fixed, non-joinable display piece, zero instruments) and every quest already passes its `preview` key to `predictStage` in `_ligar.js`. Once `verify-learn.mjs` allows a `kind === 'preview'` fixed piece on predict stages, uncommenting `previewBox` in `_ligar.js` immediately populates all 9 predict tables.

## Progress

- [x] Baseline report + before screenshots captured
- [x] Kit & helper text cleanup (`atoms-join.js`, `bonds.js`, `domain-*.js`, `mo.js`, `_ligar.js`)
- [x] `q1-joins`
- [x] `q2-lattice`
- [x] `q3-distance`
- [x] `q4-dots`
- [x] `q5-resonance`
- [x] `q6-shape`
- [x] `q7-polarity`
- [x] `q8-hybrid`
- [x] `q9-orbitals`
- [x] `boss-warden`
- [x] `verify:table`, `verify:choice`, `verify:learn` passing
- [x] After screenshots (3D On + 3D Off spot-check) & visual inspection
- [x] `--write unit03` + `npm run verify` + `npm run build`

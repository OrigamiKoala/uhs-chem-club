# Bench Cleanup Plan — `unit05` (Ember Reach)

Baseline measured with `node tools/bench-layout-report.mjs unit05` and headless screenshots (`scratch/before/`).

## Kit-level text & layout fixes (`src/learn/table/kits/heat*.js`, unit05-only)

1. **`heat.js` `heatTable`**: Default `HEAT_BOUNDS` is `150x64` (2.34:1, `too wide` on 46/50 stages) and `HEAT_RECORDER` is hardcoded at `(147.4, 61.6)`. Update `heatTable(spec, { w, h, recorder })` so `recorder` parks at `(bw - 2.6, bh - 2.4)` of the stage's `bounds`.
2. **`heat.js` fixture defaults**:
   - `latticeFixture`: default `title: 'Particles in the blocks'` → hide label (`hideLabel: true`).
   - `rxnFixture`: default `title: 'Reaction, atom by atom'` → hide label (`hideLabel: true`). Also hide `'The reaction in water'` in `q4-bonds`.
   - `waysFixture`: default `title: 'Arrangements on both sides'` → hide label (`hideLabel: true`).
   - `stackFixture`: when `title === ''`, set `hideLabel: true` so the engine doesn't fall back to printing the fixture id (`'wanted'`).
   - `shelvesFixture`, `wellFixture`, `plotFixture`, `warmFixture`, `chamberFixture`, `plaqueFixture`: allow optional `h` parameter so fixtures can scale deeper to fill compact ~1.6:1 tables.
3. **`heat-draw.js` painted filler text**:
   - `paintStack`: remove `if (r.empty) say(ctx, 'nothing stacked', ...)` (empty status placeholder).
   - `paintGCard` (`gcard` piece): remove `'ΔG against T'` repeated on all 4 cards in `q7-gibbs s4` (the briefing and curve already show it).
4. **`heat-entropy.js` painted filler text**:
   - `paintSpread`: remove `'Motion slowed so it can be followed.'` (explanatory sentence on the plate; move note to `heat-tour-min.js` if needed).
   - `paintFreeze`: remove `'EACH ATOM SHAKES / ABOUT ITS OWN SITE; / RING: HOW FAR IT GOES'` and `'Drawn still at 0 K: a real crystal keeps a tiny / zero-point quiver, in its one lowest state.'` (explanatory sentences on the plate; already covered by tour/briefing). Expand `freezeLayout` crystal area so the crystal fills the fixture cleanly with just the temperature readout.

---

## Stage-by-stage audit (50 stages)

### `q1-flow` (4 stages)
- **s1** (`27%`, fill 40%, screen 67%, `too wide`, 40w): Hide `"Particles in the blocks"` title; tighten `bounds` (`114x66`), bring 4 blocks closer and enlarge `latticeFixture` (`106x32`) so it fills the table.
- **s2** (`37%`, fill 53%, screen 70%, `too wide`, 30w, predict): Enlarge `leadFixture` (`72x44`), tighten `bounds` (`116x68`) with choice cards/slot arranged neatly beside/above.
- **s3** (`30%`, fill 41%, screen 74%, `too wide`, 38w, choice): Hide `"Particles in the blocks"`; bottom half was empty in 3D because of hidden choice cards; tighten `bounds` (`112x66`), enlarge `latticeFixture` (`102x28`).
- **s4** (`37%`, fill 52%, screen 70%, `too wide`, 17w): Tighten `bounds` (`116x66`), line up 4 tins in a neat 2x2 grid beside the cup and two trays on the right.

### `q2-calorimetry` (7 stages)
- **s1** (`37%`, fill 53%, screen 70%, `too wide`, 19w, predict): Enlarge `leadFixture` (`72x44`), tighten `bounds` (`116x68`).
- **s2** (`45%`, fill 52%, screen 86%, `too wide`, 34w): Two cups on `150x64` leave wide empty right margin; tighten `bounds` (`102x56`) to frame both cups tightly.
- **s3** (`28%`, fill 40%, screen 70%, `too wide`, 57w): Trim `"Reference"` plaque (drop `"Reference"` title via `hideLabel`, keep formula + `c` of water); tighten `bounds` (`112x60`), match plaque height to cup.
- **s4** (`26%`, fill 36%, screen 70%, `too wide`, 48w): Drop `"Reference"` title, keep formula + `c` of water; center `Acid and base mix` tin cleanly; tighten `bounds` (`108x58`).
- **s5** (`41%`, fill 58%, screen 70%, `too wide`, 72w, choice): Drop `"Reference"` title; bottom half was empty in 3D from hidden choice tags; tighten `bounds` (`116x66`), center `Pipe fitting` and Reference plaque cleanly beside cup.
- **s6** (`50%`, fill 57%, screen 88%, `ok`, 24w): Enlarge `curveFixture` (`102x52`) in `bounds` (`108x58`) to push fill >80%.
- **s7** (`36%`, fill 52%, screen 68%, `too wide`, 61w): Drop `"Reference"` title; enlarge `curveFixture` (`74x52`) beside compact data plaque (`46x40`) in `bounds` (`126x64` → `ok`).

### `q3-enthalpy` (6 stages)
- **s1** (`28%`, fill 40%, screen 70%, `too wide`, 23w): Cup + powder + shelves on `150x64` leaves empty middle-bottom; enlarge `shelvesFixture` (`h: 43.5` to match cup), tighten `bounds` (`118x58`).
- **s2** (`34%`, fill 36%, screen 93%, `ok`, 33w): Cup + powder on `150x64` leaves empty right half; tighten `bounds` (`84x52`).
- **s3** (`28%`, fill 39%, screen 70%, `too wide`, 66w): Drop `"Reference"` title and redundant `"Bath starts at 20.0 °C"` / `"ΔH = -160 kJ/mol"` (already on cup and powder); tighten `bounds` (`116x58`).
- **s4** (`27%`, fill 46%, screen 59%, `too wide`, 52w): Hide `"Reaction, atom by atom"`; enlarge `rxnFixture` (`56x44`) and plaque (`64x44`) in `bounds` (`126x60`) or stack in `96x58`.
- **s5** (`35%`, fill 50%, screen 70%, `too wide`, 25w, predict): Enlarge `leadFixture` (`70x44`), tighten `bounds` (`116x68`).
- **s6** (`32%`, fill 46%, screen 70%, `too wide`, 61w): Trim `"Dots on each sample"` plaque to concise `"1 dot = 1/4 mol"` (hide generic title); tighten `bounds` (`134x70`) so cup, rail, and tins fill cleanly.

### `q4-bonds` (6 stages)
- **s1** (`37%`, fill 53%, screen 70%, `too wide`, 13w, predict): Enlarge `leadFixture` (`72x44`), tighten `bounds` (`116x68`).
- **s2** (`25%`, fill 41%, screen 61%, `too wide`, 34w): Enlarge `wellFixture` (`54x46`) and `selectorFixture` (`56` wide), tighten `bounds` (`116x60`).
- **s3** (`52%`, fill 74%, screen 70%, `too wide`, 65w): Hide `"The reaction in water"`; tighten `bounds` (`138x72`), enlarge `rxnFixture` (`48x44`) and trays slightly.
- **s4** (`37%`, fill 53%, screen 70%, `too wide`, 17w, predict): Enlarge `leadFixture` (`72x44`), tighten `bounds` (`116x68`).
- **s5** (`50%`, fill 71%, screen 70%, `too wide`, 56w, choice): Hide `"The reaction in water"`; bottom-middle empty in 3D from hidden choice tags; tighten `bounds` (`132x70`), enlarge `ledger` & `rxnFixture`.
- **s6** (`50%`, fill 71%, screen 70%, `too wide`, 47w): Hide `"The reaction in water"`; match s3 layout in `bounds` (`138x72`).

### `q5-hess` (6 stages)
- **s1** (`37%`, fill 53%, screen 70%, `too wide`, 24w, predict): Enlarge `leadFixture` (`72x44`), tighten `bounds` (`116x68`).
- **s2** (`45%`, fill 65%, screen 70%, `too wide`, 54w): Remove `"nothing stacked"`; tighten `bounds` (`144x76`), make stacks and trays slightly deeper so shape is `ok`.
- **s3** (`46%`, fill 65%, screen 70%, `too wide`, 38w): Remove `"nothing stacked"`, hide `"wanted"` id-title; tighten `bounds` (`144x76`), enlarge stack (`h: 56`).
- **s4** (`37%`, fill 50%, screen 73%, `too wide`, 61w): Tighten `bounds` (`124x66`), align 6 cards in 2x3 grid beside the 2 trays.
- **s5** (`46%`, fill 65%, screen 70%, `too wide`, 36w): Same as s3 (`144x76`, stack `h: 56`, hide `"wanted"`, no `"nothing stacked"`).
- **s6** (`19%`, fill 40%, screen 48%, `too wide`, 126w): Two wide plaques side-by-side in `150x64`; stack them vertically in `bounds` (`96x56`), trim redundant wording.

### `q6-entropy` (9 stages)
- **s1** (`37%`, fill 53%, screen 70%, `too wide`, 16w, predict): Enlarge `leadFixture` (`72x44`), tighten `bounds` (`116x68`).
- **s2** (`37%`, fill 46%, screen 79%, `too wide`, 38w, choice): Enlarge `chamberFixture` (`80x48`), tighten `bounds` (`126x70`).
- **s3** (`57%`, fill 61%, screen 92%, `ok`, 96w, choice): Remove `"Motion slowed so it can be followed."` from `heat-entropy.js`; tighten `bounds` (`126x76`).
- **s4** (`45%`, fill 64%, screen 70%, `too wide`, 34w): Tighten `bounds` (`136x72`) or stack 2x2? Keep 4 cards in 1 row over 2 trays in `bounds` (`142x74` → `ok`, fill >65%).
- **s5** (`39%`, fill 54%, screen 72%, `too wide`, 48w, choice): Enlarge `warmFixture` (`68x42`), tighten `bounds` (`120x68`).
- **s6** (`26%`, fill 47%, screen 55%, `too wide`, 22w): Tighten rail (`114x28`) and `bounds` (`120x62` — wait: check aspect, `120x50` or `116x60` so shape `ok` and fill >60%).
- **s7** (`47%`, fill 68%, screen 70%, `too wide`, 65w, choice): Remove 5 lines of explanatory text from `paintFreeze` in `heat-entropy.js`; enlarge crystal in `freezeFixture` (`72x46`), tighten `bounds` (`126x72`).
- **s8** (`32%`, fill 46%, screen 70%, `too wide`, 66w, choice): Tighten `bounds` (`124x68`), enlarge plaque (`72x30`).
- **s9** (`23%`, fill 40%, screen 59%, `too wide`, 41w): Hide `"Reaction, atom by atom"`; enlarge `rxnFixture` (`56x44`) and plaque (`58x36`) in `bounds` (`120x58`).

### `q7-gibbs` (7 stages)
- **s1** (`37%`, fill 53%, screen 70%, `too wide`, 13w, predict): Enlarge `leadFixture` (`72x44`), tighten `bounds` (`116x68`).
- **s2** (`43%`, fill 61%, screen 70%, `too wide`, 74w, choice): Trim redundant explanatory lines on `gdef` plaque (already in briefing), enlarge `waysFixture` (`72x34`), tighten `bounds` (`126x72`).
- **s3** (`44%`, fill 63%, screen 70%, `too wide`, 73w): Hide `"Arrangements on both sides"`; trim `Free energy balance` plaque; enlarge `plotFixture` (`66x56`) to match right column; tighten `bounds` (`130x68`).
- **s4** (`42%`, fill 60%, screen 70%, `too wide`, 40w): Remove `"ΔG against T"` from `gCard` in `heat-draw.js`; tighten `bounds` (`134x70` → `ok`, fill >65%).
- **s5** (`23%`, fill 39%, screen 59%, `too wide`, 48w): Hide `"Reaction, atom by atom"`; enlarge `rxnFixture` (`54x44`) and plaque (`58x34`) in `bounds` (`118x58`).
- **s6** (`40%`, fill 56%, screen 70%, `too wide`, 63w): Hide `"Arrangements on both sides"`; enlarge `plotFixture` (`66x56`) beside plaque + `waysFixture`; tighten `bounds` (`130x68`).
- **s7** (`29%`, fill 50%, screen 59%, `too wide`, 85w): Hide `"Reaction, atom by atom"`; stack or tighten `bounds` (`126x64`), enlarge `rxnFixture` (`50x44`) and plaque (`70x44`).

### `boss-crucible` (5 stages; keep top-right `FOE_PAD` clear)
- **s1** (`31%`, fill 38%, screen 82%, `too wide`, 41w): Drop `"Reference"` title; put cup on left, compact plaque at bottom-right below `FOE_PAD` in `bounds` (`110x60`).
- **s2** (`37%`, fill 37%, screen 99%, `ok`, 48w): Enlarge `ledgerFixture` (`52x34`) below `FOE_PAD`, tighten `bounds` (`102x58`).
- **s3** (`32%`, fill 46%, screen 70%, `too wide`, 43w): Remove `"nothing stacked"`, hide `"wanted"`; tighten `bounds` (`140x74`), enlarge tray and stack (`h: 42`) below `FOE_PAD`.
- **s4** (`24%`, fill 40%, screen 59%, `too wide`, 39w): Hide `"Reaction, atom by atom"`; plaque on left, enlarged `rxnFixture` (`52x38`) below `FOE_PAD` in `bounds` (`118x64`).
- **s5** (`34%`, fill 47%, screen 72%, `too wide`, 73w): Enlarge `plotFixture` (`64x52`) on left, plaque (`52x34`) below `FOE_PAD` in `bounds` (`122x66`).

## Engine requests
1. `tools/bench-layout-report.mjs` calls `MODEL.createTable(spec, st.title)` without calling `attachChoice(t, st.choice)`, so choice cards and choice slots (which `viewOf(t)` hides in play and in `bench-shots.mjs`) are still counted in `usedRect`, `fill`, `screen`, and `words` during layout reporting. Calling `attachChoice(t, st.choice)` before `viewOf(t)` would let the report measure the exact table the player sees.

## Final status
- All 50 stages across all 8 `unit05` quests now report `shape: ok` (up from 4/50 `ok` before).
- `tools/layout-fill.json` floors updated for all 50 `unit05` stages via `node tools/bench-layout-report.mjs --write unit05`.
- Verified: `verify:layout` (0 `unit05` failures), `verify:table` (0 `unit05` failures), `verify:choice` (ok), `verify:learn` (Ember Reach ok), `verify-teaching-ember.mjs` (ok), `verify-ember.mjs` (ok), `npm run build` (ok).


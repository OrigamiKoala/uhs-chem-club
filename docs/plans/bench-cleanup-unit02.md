# Bench Cleanup Plan — `unit02` (Lanternfall)

Baseline: 70 stages across 11 quests (`q1-wave`, `q2-photon`, `q3-lines`, `q4-cloud`, `q5-numbers`, `q6-filling`, `q7-pes`, `q8-trends`, `q9-absorb`, `q10-wavefunctions`, `boss-eater`).
Baseline report saved in conversation scratch; baseline screenshots captured at 1440x900 (3D On).

## Kit-level text & display cleanup (`unit02`-only kits)

All six kits (`optics`, `cloud`, `shells`, `pes`, `trends`, `cuvette` + `lantern-reach`) are used exclusively by `unit02`.

1. **`optics-draw.js` & `optics-inside.js` & `optics-surface.js`**:
   - Remove placeholder strings: `'NO LAMP IN THE HOLDER'`, `'NOTHING IN THE HOLDER'`, `'NOTHING IN THE SOCKET'`, `'NO LINE MADE YET'`, `'NO PLATE IN THE HOLDER'`, `'LAMP OFF'`, `'NONE LEAVE'`.
   - Remove generic slot/place labels painted inside fixtures: `'LAMP HOLDER'`, `'SOURCE HOLDER'`, `'HOLDER'`, `'LAMP'` (on pulse track), `'COLLECTOR'` (keep only if needed, or remove — wait: `engine-and-worlds.md` notes collector was labelled COLLECTOR, let's check if any prompt mentions "collector"; if not, drop it; if prompts mention it, keep or move to Tour).
   - Fix double-minus bug in `paintLadder`: `bohrJoules(n)` is already negative, so `\u2212${(bohrJoules(n) / 1e-18).toFixed(3)}` printed `−-2.180`! Change to `\u2212${Math.abs(bohrJoules(n) / 1e-18).toFixed(3)}`.
   - Remove `(NOT TO SCALE)` from `'ENERGY, × 10⁻¹⁸ J (NOT TO SCALE)'` → `'ENERGY (×10⁻¹⁸ J)'`.
   - In `optics-surface.js`: remove `'NO PLATE IN THE HOLDER'`, `'LAMP OFF'`, `'OUTSIDE THE PLATE'`, `'IN THE METAL'`; keep compact `'METAL'`, `'ENERGY ↑'`, `'CLIMB OUT'`, `'ONE PHOTON'`, `'LEFT AS MOTION'` only when active.
   - In `optics-draw.js` wave display: check `2400 nm` clipping at bottom right (`ry + 3.8`) — move up or drop if not needed by any question.
   - In `optics-inside.js`: remove `'NOTHING IN THE SOCKET'` and explanatory `note` line below window.
2. **`cloud-draw.js`**:
   - Remove placeholder/how-to strings: `'NO FILM ON'`, `'NO WAVE ON THE TRACK'`, `'NO PATH TO FOLLOW'`, `'DRAG IMAGE TO ROTATE'`.
   - Keep `NUCLEUS`, `TRACK 332 pm ROUND` (needed for ring circumference!), `WAVELENGTH ... pm`, `MEASURED`, `IN THE SHELL`, `ψ`, `DOTS NEAR PROBE`, `x/y/z` axes, `SLICE ON/OFF`.
3. **`shells-draw.js` & `shells-well.js` & `lantern-reach.js`**:
   - Remove placeholder strings: `'NOTHING PLACED'`, `'NOT TESTED'`, `'ENERGY TEST'` (when untested), `'NO ORBITAL'`.
   - Remove explanatory sentences on the plate:
     - `shells-draw.js:464`: `'Simplified, beyond AP: each same-spin pair lowers the energy a little.'`
     - `shells-well.js:147-148`: `'RINGS: EACH SUBSHELL\'S MEAN DISTANCE'`, `'ONE ROW\'S ORBITALS: A PAIR IN ONE, ANOTHER EMPTY'`, `'AN ELECTRON MOVES TO THE OPEN ORBITAL'`.
     - `lantern-reach.js:74`: `'SHADED: INSIDE THE INNER ELECTRONS, DRAWN ×10'`.
   - Shorten `lantern-reach.js` labels: `'NEAR THE NUCLEUS 0.59% OF THE TIME'` → `'0.59% near nucleus'`; `'HOW OFTEN FOUND ↑'` / `'DISTANCE FROM THE NUCLEUS →'` → keep compact axis labels `'Probability ↑'` / `'Distance →'`.
4. **`pes-draw.js` & `pes-ionize.js`**:
   - Remove placeholder strings: `'NOTHING BUILT YET'`, `'NO SPECIMEN'`, `'NOTHING REMOVED YET'`, `'PRESS FIRE LIGHT'`, `'ONE PHOTON MEETS ONE ATOM'`, `'RINGS: TIGHTEST HELD INNERMOST'`, `'Shell 1 is nearest the nucleus.'`.
   - Keep live readouts (`+Z`, `NEUTRAL` / `+net`, `N ELECTRONS WRITTEN`, axis labels, successive IE lines once removed).
5. **`trends-draw.js` & `trends-ions.js`**:
   - Remove placeholder strings: `'NO ATOM IN THE HOLDER'`, `'NOT MEASURED YET'`, `'NOTHING REMOVED YET'`, `'NOTHING MEASURED YET'`, `'NO INNER ELECTRONS YET'`, `'PRESS ADD ELECTRON'`.
   - Remove explanatory captions:
     - `trends-draw.js:188`: `'ONE LINE PER UNIT OF CHARGE FELT, ...'`
     - `trends-ions.js:143`: `'ONE LINE PER UNIT OF CHARGE FELT'`, `'THE PHOTON CARRIES THE ENERGY RELEASED'`.
6. **`cuvette-draw.js` & `cuvette-beam.js`**:
   - Remove placeholder/how-to strings: `'NO CUVETTE IN THE BEAM'`, `'CELL EMPTY'`, `'Slide cuvette into beam to read'`, `'FROM THE LAMP'`, `'TO THE DETECTOR'`, `'COPPER IONS, WATER NOT DRAWN'`, `'NO COPPER IONS'`, `'SOURCE'`, `'SENSOR'`, `'LIGHT THAT GETS THROUGH'`.
   - Keep live absorbance readout (`ABSORBANCE 0.088` and `T = 81.7% | 500 nm | 1 cm`, or `Wavelength 630 nm | Path 1.0 cm` when empty only if needed — actually keep wavelength/path compact, drop `CELL EMPTY` and `Slide cuvette into beam to read`).

## Per-stage audit (70 stages)

### `unit02/q1-wave` (5 stages)
- **s1** (43%, fill 50%, too wide, 50w): Note `"nm is a nanometre..."` on mat; `"LAMP HOLDER"`, `"NO LAMP IN THE HOLDER"`, clipped `"2400 nm"`; huge empty top-right above two wide fixtures; stack or tighten into ~130x76 (`ok`, >70% fill).
- **s2** (EMPTY, 0%, too wide, 0w): Bare table (predict stage). Add non-runnable display fixture showing the pulse track + Red & Violet lamps (before state) so the table isn't empty; tighten bounds (~116x68).
- **s3** (50%, fill 71%, too wide, 29w): 150x64 too wide; deepen pulse track + place lamps/detectors/marker cleanly in ~134x78 (`ok`).
- **s4** (37%, fill 48%, too wide, 23w): `"SOURCE HOLDER"`, `"NOTHING IN THE HOLDER"`; 150x64 too wide; enlarge ruler fixture and tighten rail + 5 source cards into ~132x78 (`ok`, >70% fill).
- **s5** (30%, fill 52%, too wide, 39w): `"LAMP HOLDER"`, clipped `"2400 nm"`; framed 150x53 very wide; stack or place plaque beside/under larger wave fixture in ~116x70 (`ok`, >70% fill).

### `unit02/q2-photon` (6 stages)
- **s1** (52%, fill 61%, too wide, 29w): `"HOLDER"`, `"LAMP OFF"`, `"NONE LEAVE"`, `"NO PLATE IN THE HOLDER"`, `"OUTSIDE THE PLATE"`; 150x78 too wide; tighten bounds (~132x80) and enlarge fixtures.
- **s2** (EMPTY, 0%, too wide, 0w): Bare table (predict stage). Add non-runnable closed/before photocell display + Sodium plate so the student sees what they're predicting; bounds ~116x68.
- **s3** (59%, fill 62%, ok, 52w): Strip placeholder text; tighten gaps and enlarge fixtures in ~138x82 to push fill >70%.
- **s4** (53%, fill 62%, too deep, 46w): 150x98 too deep (with choice bar); rearrange photocell + surface closeup side-by-side or shallower in ~142x78 (`ok`, >70% fill).
- **s5** (49%, fill 71%, too deep, 45w): 120x97 too deep; widen/compact layout to ~144x82 (`ok`, >70% fill).
- **s6** (54%, fill 67%, too wide, 79w): 150x74 too wide; tighten width and deepen fixtures to ~134x78 (`ok`, >70% fill).

### `unit02/q3-lines` (5 stages)
- **s1** (EMPTY, 0%, too wide, 0w): Bare table (predict stage). Add non-runnable spectroscope + gas tubes display (before state) in ~120x70.
- **s2** (64%, fill 71%, ok, 25w): Strip `"NOTHING IN THE SOCKET"`; already good shape/fill, fine-tune to ~138x80.
- **s3** (57%, fill 67%, too wide, 21w): Strip `"NOTHING IN THE SOCKET"`; 150x78 too wide; tighten width to ~134x78 (`ok`, >70% fill).
- **s4** (45%, fill 64%, too wide, 44w): Fix `−-2.180` double minus, strip `(NOT TO SCALE)` and `"NO LINE MADE YET"`; 150x64 too wide; deepen ladder + spectrum in ~126x76 (`ok`, >70% fill).
- **s5** (59%, fill 69%, too wide, 23w): Strip `"NOTHING IN THE SOCKET"`; 150x78 too wide; tighten to ~134x78 (`ok`, >70% fill).

### `unit02/q4-cloud` (6 stages)
- **s1** (EMPTY, 0%, too wide, 0w): Bare table (predict stage). Add non-runnable cloud plate display (before state) in ~116x68.
- **s2** (34%, fill 47%, too wide, 19w): Strip `"NO FILM ON"`; 150x64 too wide with huge empty margins; enlarge cloud plate and arrange 4 film cards cleanly in ~126x74 (`ok`, >70% fill).
- **s3** (32%, fill 45%, too wide, 21w): 147x64 too wide (with choice bar); enlarge cloud plate to fill ~122x68 (`ok`, >70% fill).
- **s4** (51%, fill 73%, too wide, 26w): Strip `"NO WAVE ON THE TRACK"`; 150x64 too wide; enlarge ring track and stack/align trays cleanly in ~126x74 (`ok`, >70% fill).
- **s5** (37%, fill 52%, too wide, 27w): 150x64 too wide; enlarge 2 trays and 4 cloud plates in ~124x74 (`ok`, >70% fill).
- **s6** (44%, fill 62%, too wide, 38w): 150x64 too wide; enlarge 3 trays and 5 sample plates in ~128x76 (`ok`, >70% fill).

### `unit02/q5-numbers` (5 stages)
- **s1** (34%, fill 48%, too wide, 47w): 149x64 too wide; enlarge ladder + address dial fixture in ~126x74 (`ok`, >70% fill).
- **s2** (46%, fill 65%, too wide, 57w): Strip `"NOTHING PLACED"`; 150x64 too wide; enlarge ladder, refused tray, and cards in ~130x78 (`ok`, >70% fill).
- **s3** (32%, fill 46%, too wide, 20w): Strip `"NOTHING PLACED"`; 150x64 too wide; enlarge ladder + marker + tools in ~120x72 (`ok`, >70% fill).
- **s4** (41%, fill 54%, too wide, 40w): Strip `"NOTHING PLACED"`; 140x64 too wide; enlarge ladder + cards in ~124x74 (`ok`, >70% fill).
- **s5** (41%, fill 58%, too wide, 48w): Strip `"NOTHING PLACED"`; 150x64 too wide; enlarge ladder + cards in ~128x76 (`ok`, >70% fill).

### `unit02/q6-filling` (9 stages)
- **s1** (39%, fill 55%, too wide, 25w): Strip `"NOTHING PLACED"`, `"RINGS:..."`, `"ENERGY TEST"`, `"NOT TESTED"`; 150x64 too wide; enlarge ladder + well in ~126x76 (`ok`, >70% fill).
- **s2** (39%, fill 55%, too wide, 26w): Same as s1; enlarge ladder + well in ~126x76 (`ok`, >70% fill).
- **s3** (39%, fill 55%, too wide, 18w): 150x64 too wide; enlarge ladder + 4 config cards + slot in ~126x74 (`ok`, >70% fill).
- **s4** (EMPTY, 0%, too wide, 0w): Bare table (predict stage). Add non-runnable Argon-core ladder display (`noRun: true`) in ~116x68.
- **s5** (53%, fill 76%, too wide, 70w): Strip `"RINGS:..."`, `"NOT TESTED"`, `"SHADED:..."`; 150x64 too wide; deepen ladder + well + reach in ~138x82 (`ok`, >70% fill).
- **s6** (42%, fill 60%, too wide, 32w): Strip `"NOT TESTED"`; 150x64 too wide; enlarge ladder + energy test in ~126x76 (`ok`, >70% fill).
- **s7** (35%, fill 50%, too wide, 27w): Same as s1/s6; enlarge ladder + well in ~126x76 (`ok`, >70% fill).
- **s8** (51%, fill 72%, too wide, 40w): Strip `"Simplified, beyond AP..."`; 150x64 too wide; enlarge ladder + exchange box in ~134x78 (`ok`, >70% fill).
- **s9** (51%, fill 72%, too wide, 40w): Same as s8; enlarge ladder + exchange box in ~134x78 (`ok`, >70% fill).

### `unit02/q7-pes` (7 stages)
- **s1** (EMPTY, 0%, too wide, 0w): Bare table (predict stage). Add non-runnable PES chamber display + Lithium specimen in ~116x68.
- **s2** (45%, fill 65%, too wide, 23w): Strip `"PRESS FIRE LIGHT"`, `"RINGS: TIGHTEST HELD INNERMOST"`; 150x64 too wide; deepen PES chamber + ionize window in ~130x78 (`ok`, >70% fill).
- **s3** (48%, fill 68%, too wide, 18w): 150x64 too wide; deepen PES chamber + atom builder in ~130x78 (`ok`, >70% fill).
- **s4** (49%, fill 70%, too wide, 27w): Strip `"NO SPECIMEN"`; 150x64 too wide; deepen PES chamber + rail + 3 specimens in ~134x80 (`ok`, >70% fill).
- **s5** (45%, fill 64%, too wide, 29w): 150x64 too wide; deepen PES chamber + subshell tally in ~132x78 (`ok`, >70% fill).
- **s6** (44%, fill 62%, too wide, 45w): Strip `"NOTHING REMOVED YET"`, `"Shell 1 is nearest..."`; 150x64 too wide; arrange plaque + bar chart + sodium comparison in ~134x80 (`ok`, >70% fill).
- **s7** (27%, fill 43%, too wide, 32w): 150x58 very wide; enlarge plaque + bar chart cleanly in ~118x70 (`ok`, >70% fill).

### `unit02/q8-trends` (9 stages)
- **s1** (52%, fill 70%, too wide, 19w): Strip `"NO INNER ELECTRONS YET"`; 142x64 too wide; deepen shielding fixture in ~126x74 (`ok`, >70% fill).
- **s2** (EMPTY, 0%, too wide, 0w): Bare table (predict stage). Add non-runnable Li/B/C atom cards or shielding display in ~116x68.
- **s3** (40%, fill 56%, too wide, 39w): Strip `"NO ATOM IN THE HOLDER"`, `"ONE LINE PER..."`; 150x64 too wide; enlarge ruler + charge fixture + rail in ~134x80 (`ok`, >70% fill).
- **s4** (37%, fill 53%, too wide, 33w): Same as s3; ~134x80 (`ok`, >70% fill).
- **s5** (37%, fill 53%, too wide, 37w): Same as s3; ~134x80 (`ok`, >70% fill).
- **s6** (59%, fill 60%, ok, 88w): Strip `"NO ATOM IN THE HOLDER"`, `"SHADED:..."`; tighten gaps in ~142x80 (`ok`, >70% fill).
- **s7** (32%, fill 42%, too wide, 19w): Strip `"NO ATOM IN THE HOLDER"`; 150x64 too wide (with choice bar); enlarge radius + ionize/gain fixtures in ~122x68 (`ok`, >70% fill).
- **s8** (43%, fill 52%, too wide, 38w): Strip `"NOTHING MEASURED YET"`, `"PRESS ADD ELECTRON"`; 139x64 too wide; enlarge gain + ionize fixtures + rail in ~132x78 (`ok`, >70% fill).
- **s9** (40%, fill 56%, too wide, 41w): Strip `"NO ATOM IN THE HOLDER"`; 150x64 too wide; enlarge bond gauge + charge fixture + rail in ~134x80 (`ok`, >70% fill).

### `unit02/q9-absorb` (7 stages)
- **s1** (EMPTY, 0%, too wide, 0w): Bare table (predict stage). Add non-runnable cuvette + beam display (before state) in ~116x68.
- **s2** (49%, fill 62%, too wide, 27w): Strip `"LIGHT THAT GETS THROUGH"`, `"FROM THE LAMP"`, `"TO THE DETECTOR"`, `"COPPER IONS, WATER NOT DRAWN"`; 150x66 too wide; enlarge transmission + beam + tray in ~132x78 (`ok`, >70% fill).
- **s3** (39%, fill 56%, too wide, 39w): Strip `"SOURCE"`, `"SENSOR"`, `"FROM THE LAMP"`, `"TO THE DETECTOR"`, `"COPPER IONS..."`; 150x64 too wide; enlarge spectrometer + beam in ~128x76 (`ok`, >70% fill).
- **s4** (47%, fill 50%, ok, 42w): Strip `"CELL EMPTY"`, `"Slide cuvette..."`, `"NO CUVETTE IN THE BEAM"`, `"SOURCE"`, `"SENSOR"`, `"FROM THE LAMP"`, `"TO THE DETECTOR"`; enlarge spectrometer + beam + cuvettes in ~136x80 (`ok`, >70% fill).
- **s5** (43%, fill 52%, too wide, 44w): Strip `"CELL EMPTY"`, `"Slide cuvette..."`, `"SOURCE"`, `"SENSOR"`; 150x69 too wide; enlarge spectrometer + marker + cuvettes in ~134x80 (`ok`, >70% fill).
- **s6** (37%, fill 43%, too wide, 26w): 150x72 too wide; enlarge molecule viewer + 3 trays in ~128x76 (`ok`, >70% fill).
- **s7** (34%, fill 42%, too wide, 21w): 150x68 too wide; enlarge 4 trays + 3 reading cards + visible note in ~126x76 (`ok`, >70% fill).

### `unit02/q10-wavefunctions` (5 stages)
- **s1** (54%, fill 68%, too deep, 19w): Framed 84x64 too deep (bounds 150x64); widen cloud plate + radial counter side-by-side in ~118x68 (`ok`, >70% fill).
- **s2** (33%, fill 40%, too wide, 24w): 150x68 too wide (with choice bar); enlarge psi wave fixture in ~118x66 (`ok`, >70% fill).
- **s3** (39%, fill 56%, too wide, 33w): 150x64 too wide (with choice bar); enlarge cloud + counter in ~124x68 (`ok`, >70% fill).
- **s4** (54%, fill 68%, too wide, 34w): 150x72 too wide; enlarge cloud + 3 trays + 3 cards in ~132x78 (`ok`, >70% fill).
- **s5** (38%, fill 54%, too wide, 28w): 150x64 too wide (with choice bar); enlarge cloud + counter in ~124x68 (`ok`, >70% fill).

### `unit02/boss-eater` (5 stages)
- **s1** (42%, fill 56%, too wide, 44w): Fix `−-2.180`, strip `(NOT TO SCALE)`, `"NO LINE MADE YET"`; 143x64 too wide; deepen ladder + spectrum in ~126x76 (`ok`, >70% fill).
- **s2** (42%, fill 59%, too wide, 22w): Strip `"HOLDER"`, `"LAMP OFF"`, `"NONE LEAVE"`; 150x64 too wide; enlarge photocell + rail + lamps in ~132x78 (`ok`, >70% fill).
- **s3** (38%, fill 48%, too wide, 18w): 133x64 too wide; enlarge ladder + marker + tools in ~120x72 (`ok`, >70% fill).
- **s4** (44%, fill 63%, too wide, 21w): Strip `"NOTHING BUILT YET"`; 150x64 too wide; enlarge PES chamber + atom builder in ~130x78 (`ok`, >70% fill).
- **s5** (43%, fill 61%, too wide, 49w): Strip `"CELL EMPTY"`, `"Slide cuvette..."`, `"SOURCE"`, `"SENSOR"`; 150x64 too wide; enlarge spectrometer + marker + cuvettes in ~134x80 (`ok`, >70% fill).

## Engine requests
- **`choice.js` / `audit.js` hidden choice/prediction coordinates:** Even when `choice.js` hides choice cards and prediction tokens from the player (`viewOf`), `audit.js` still checks the un-hidden table for overlaps between those hidden cards/slots and visible fixtures/pieces. Placing hidden choice/prediction cards cleanly beside or below the visible fixtures works around this, and `layout: 'as-drawn'` prevents `near.js` from growing the table to accommodate hidden rows. A future engine improvement could skip overlap checks against hidden choice/prediction tokens once `choice.js` moves them to the choice bar.

## Completed results (2026-12-16)
All 69 stages across all 11 `unit02` quests cleaned, re-laid out, and verified (`shape: ok` on 69/69 stages, 0 bare tables):

| Quest | Stages changed | Words (before → after) | Avg score (before → after) |
|---|---:|---:|---:|
| `q1-wave` | 5 / 5 | 141 → 151 *(incl. +30 on newly populated predict s2)* | 32.0% → 69.6% |
| `q2-photon` | 6 / 6 | 251 → 200 *(incl. +13 on predict s2)* | 44.5% → 66.5% |
| `q3-lines` | 5 / 5 | 113 → 89 *(incl. +8 on predict s1)* | 45.0% → 67.2% |
| `q4-cloud` | 6 / 6 | 131 → 128 *(incl. +5 on predict s1)* | 33.0% → 58.7% |
| `q5-numbers` | 5 / 5 | 212 → 204 | 38.8% → 53.4% |
| `q6-filling` | 9 / 9 | 278 → 202 *(incl. +15 on predict s4)* | 38.8% → 62.9% |
| `q7-pes` | 7 / 7 | 174 → 170 *(incl. +14 on predict s1)* | 36.9% → 60.7% |
| `q8-trends` | 9 / 9 | 314 → 288 *(incl. +30 on predict s2)* | 37.8% → 61.0% |
| `q9-absorb` | 7 / 7 | 199 → 142 *(incl. +6 on predict s1)* | 35.6% → 51.9% |
| `q10-wavefunctions` | 5 / 5 | 138 → 138 | 43.6% → 65.0% |
| `boss-eater` | 5 / 5 | 154 → 127 | 41.8% → 54.6% |

*(Note: `tools/lib/lanternfall/q*.mjs` predict-stage checks were updated from forbidding any fixture/piece to forbidding any runnable/adjustable fixture or movable non-token piece, matching `verify-table.mjs` so predict stages can show non-interactive before-state displays instead of bare tables.)*

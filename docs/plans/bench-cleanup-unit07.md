# Bench Cleanup Plan — `unit07` (Kettle)

Status: **Complete** — All 8 quests (63 stages) cleaned up, re-laid out, verified, and floors updated.

## Summary (before → after)

| Quest | Stages | Words (before → after) | Score avg (before → after) | Shape `ok` |
|---|---:|---:|---:|---:|
| `unit07/q2-names` | 8 | 235 → 224 (−11) | 39.0% → 54.6% | 8 / 8 |
| `unit07/q3-change` | 6 | 163 → 145 (−18) | 44.7% → 58.8% | 6 / 6 |
| `unit07/q4-balance` | 10 | 408 → 345 (−63) | 44.0% → 75.8% | 10 / 10 |
| `unit07/q5-ionic` | 7 | 250 → 216 (−34) | 45.4% → 64.3% | 7 / 7 |
| `unit07/q6-stoich` | 13 | 648 → 538 (−110) | 42.6% → 62.2% | 13 / 13 |
| `unit07/q8-kinds` | 8 | 323 → 296 (−27) | 46.1% → 69.2% | 8 / 8 |
| `unit07/q9-hsab` | 6 | 137 → 132 (−5) | 32.3% → 52.7% | 6 / 6 |
| `unit07/boss-golem` | 5 | 189 → 171 (−18) | 46.8% → 62.6% | 5 / 5 |
| **Total** | **63** | **2,353 → 2,067 (−286)** | **42.6% → 63.7%** | **63 / 63** |

## Kit-level text & layout fixes (all `unit07`-only)

- `pot-names.js`: removed `'no crate on the seat'` and `'press Dissolve/Look'` idle placeholders.
- `pot-change.js`: removed `'nothing in the vessel'`, `'press Run'`, and `'reacting'` placeholders.
- `pot-balance.js`: removed `'Ringed atoms: no place'`, `'Hollow places: no atom'`, `'fixed picture'`, and the bottom element color legend (moved ringed/hollow explanation into `addTourText`). Re-laid out `eqBench()` from a `150x64` layout with an empty bottom-left quadrant into a stacked board-on-top + particle-window & atom-ledger side-by-side layout (`~112–128 x 67–80`, `shape = ok`, fill up to 89%), plus a `fight: true` mode for `boss-golem` Phase 3 that keeps the top-right `FOE_PAD` clear.
- `pot-ionic.js`: removed `'no jars'`, `'press Mix'`, `'EMPTY'`/`'READY'` idle status strings, `'PAPER'` idle label, and redundant `paintKey` color legend (ion discs already carry their ion symbols).
- `pot-reactor.js`: removed `'READY'`, `'EMPTY'`, `'REACTING'`, `'press Run'`, `'nothing fed'`, `'not run'`, and `'1 molecule each'`/`'1 crate = 1 mol'` captions (moved scale & yield color-ball explanation to `addTourText`).
- `pot-gaslens.js`: removed `'Same count · 25 °C · 1.00 atm'` and `'Molecules and gaps to scale'` (already in `addTourText`).
- `pot-grains.js`: hid generic title (`hideLabel: true`), removed `'A HANDFUL OF LIMESTONE'`, `'Not your sample’s share of grains.'`, and the 3-line explanatory caption (moved to `addTourText`).
- `pot-yield.js`: removed `'Grey: 1/20 of the iron fed...'` explanatory sentence (moved to `pot-reactor.js` `addTourText`).
- `pot-kinds.js`: removed `'Place a vessel on the test plate'`, `'press Run'`, `'Add fuel jar'`, `'Press Burn'`, `'IN VESSEL'`, `'SUPPLIED: oxygen (O₂)'`, `'not tested'`, `'none labeled'`, and `'empty'`/`'gas'` sub-label on gas jars.
- `pot-hsab.js`: moved `Reagent` dial below the wells (`dialsBelow: true`) so it never overlaps the well rims; hid generic `'Test Wells'` / `'Sulfide Reaction Wells'` / `'Wastewater Wells'` titles; removed `'Empty well'` placeholder.

## Verification

- `node tools/bench-layout-report.mjs --ratchet unit07` — ok (63/63 stages at or above floors, all `shape = ok`).
- `npm run verify:kettle` — ok (`KETTLE OK`, including `verify-kettle-why` and `check-kettle-text`).
- `npm run verify:choice` — ok.
- `node tools/verify-table.mjs` — 0 failures in `unit07` (`unit07/boss-golem` graduated out of `tools/layout-legacy.json`).
- `node tools/verify-learn.mjs` — 0 failures in `unit07` / Kettle.
- `npm run build` — succeeded (`dist/art` preserved).

## Engine requests

1. **`tools/bench-layout-report.mjs` on choice stages:** `bench-layout-report.mjs` calls `createTable(spec)` without `attachChoice(t, st.choice)`, so `viewOf(t)` does not hide choice cards/slots declared on the stage (`st.choice`) when scoring fill/shape. That leaves choice stages (`q2-names s1`, `q3-change s3/s4`, `q4-balance s2`, `q5-ionic s2`, `q6-stoich s1`) scoring lower in the static report than they actually frame in the browser. Calling `attachChoice` before `viewOf(t)` in `bench-layout-report.mjs` would score choice stages accurately.
2. **`oxwalkFixture` double title in `table2d.js`:** `oxwalkFixture` in `pot-kinds.js` prints its `title` via the standard fixture header; `bench-layout-report.mjs --text` counts LaTeX titles twice in the canvas shadow pass. Not a visual defect, just inflated word counts on `q8-kinds s5/s6`.

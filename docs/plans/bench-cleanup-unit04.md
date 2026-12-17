# Bench Cleanup Plan — `unit04` (Bellows)

Audit date: 2026-12-17. Kit: `src/learn/table/kits/gas.js` (exclusive to `unit04`).

## Baseline Summary

- 42 stages across 7 quests (`q1-knocks` 7, `q2-laws` 6, `q3-ideal` 6, `q4-mixtures` 6, `q5-speed` 8, `q6-real` 4, `boss-compressor` 5).
- 33 of 42 stages report `too wide` (`150x64` default `GAS_BOUNDS`).
- 8 predict stages are completely bare mats in the live browser (choice cards + slot hidden by `choice.js`, no props on the table).
- **Major kit layout bug found in screenshots:** `dialsBelow: true` in `gas.js` (`rig`, `pinhole`, `tube`) under-allocates vertical height for the dials (`6.8` vs `bottomPad: 7.8`) and uses `rowPitch: 7.2` with `tickLabels: true`, causing dial knobs/labels to overlap readout text and second-dial labels to overlap first-dial tick labels across ~20 stages.
- **Major text clutter found:**
  - `gas-draw.js`: `'DROP TANKS HERE'` (placeholder), `'NOTHING ON THE PAN'` (placeholder), `'NO RING YET'` (placeholder), `'Same number of particles, same temperature'` (explanatory sentence already in Tour), `'WATER · N OF M MOLECULES ABOVE IT ARE WATER VAPOUR'` (explanatory sentence), `'0.06 L OF THE GAS, ENLARGED'` ("enlarged" close-up caption), `'NH₃  FROM THIS END'` / `'HCl  FROM THIS END'` (wordy end labels), `'PRESSURE OF EACH GAS'` (redundant with kPa values), `'WEIGHS'` (redundant with g reading on scale).
  - `gas-tube-lens.js`: `'NH₄Cl SOLID'` -> `'NH₄Cl'` (concise).
  - Unused readouts on `rig` stages (e.g. `KELVIN` + `TEMPERATURE` + `AMOUNT` + `SPEED` shown when only 2–3 readings are needed to answer).

## Stage-by-Stage Audit (Before)

### `q1-knocks` (7 stages)
- **s1** (score 19%, fill 24%, too wide, 22w): Bare mat in live browser (predict stage); `150x64` bounds. Add sealed `N2` tank (`fixed: true`, `noGauge: true`) and tighten bounds.
- **s2** (score 38%, fill 54%, too wide, 48w): `150x64` too wide; `box` has `Heater` dial above vessel while choice cards stretch table right. Enlarge `box`, pack hidden choice column neatly, shrink bounds.
- **s3** (score 30%, fill 42%, too wide, 32w): `150x64` too wide; `box` left, recorder top-right, marker bottom-right with large gaps. Tighten bounds (~116x68), enlarge `box` and recorder/marker.
- **s4** (score 34%, fill 38%, ok, 51w): `Piston` dial overlaps `KELVIN`/`SPEED` readouts; extra unused readouts (`TEMPERATURE`, `KELVIN`, `AMOUNT`, `SPEED`); `150x76` sparse. Fix `dialsBelow` height, trim readouts to `PRESSURE`, `VOLUME`, `COLLISIONS`, tighten bounds.
- **s5** (score 48%, fill 51%, ok, 32w): `Piston` dial overlaps `VOLUME`/`AMOUNT` readouts; unused `TEMPERATURE`/`KELVIN`/`AMOUNT`; `150x64` with huge empty margins. Fix `dialsBelow`, trim readouts to `PRESSURE`, `VOLUME`, enlarge rig and tighten bounds.
- **s6** (score 30%, fill 43%, too wide, 55w): `150x63` too wide with empty space above rail; `Heater` dial overlaps readouts; unused `PRESSURE`/`VOLUME`/`KELVIN` (prompt uses °C). Stack rig + rail (lets `near.js` put rig in front), trim readouts to `TEMPERATURE`, tighten bounds.
- **s7** (score 36%, fill 43%, too wide, 47w): `150x61` too wide; `Heater` dial on Cylinder B overlaps `SPEED`/`KINETIC ENERGY`; unused `TEMPERATURE` (°C) and `AMOUNT`. Fix `dialsBelow`, trim to `KELVIN`, `SPEED`, `KINETIC ENERGY`, enlarge both cylinders and tighten bounds.

### `q2-laws` (6 stages)
- **s1** (score 16%, fill 22%, too wide, 9w): Bare mat in live browser (predict stage); `150x64`. Add `He` tank (`fixed: true`, `noGauge: true`) and tighten bounds.
- **s2** (score 29%, fill 40%, too wide, 33w): `150x64` too wide; `Heater` dial overlaps `TEMPERATURE` on Cylinder B; redundant `TEMPERATURE` (°C) alongside `KELVIN`. Trim to `VOLUME`, `KELVIN`, enlarge both cylinders, tighten bounds.
- **s3** (score 44%, fill 49%, ok, 22w): `Heater` dial overlaps `VOLUME`/`KELVIN`; `150x64` with empty sides. Fix `dialsBelow`, keep `VOLUME`, `KELVIN`, `TEMPERATURE` (prompt asks 327 °C), enlarge rig and tighten bounds.
- **s4** (score 16%, fill 22%, too wide, 14w): Bare mat in live browser (predict stage); `150x64`. Add sealed `N2` tank (`fixed: true`, `noGauge: true`) and tighten bounds.
- **s5** (score 28%, fill 40%, too wide, 45w): `150x64` too wide; `Heater` dial overlaps `TEMPERATURE`/`PUSH PER HIT`; redundant `TEMPERATURE` (°C) alongside `KELVIN`. Fix `dialsBelow`, trim °C, enlarge rig, pack choice column tightly, shrink bounds.
- **s6** (score 51%, fill 53%, ok, 36w): `Piston` dial overlaps `VOLUME`/`TEMPERATURE`, `Heater` overlaps `Piston` ticks; redundant °C alongside `KELVIN`; `150x64` sparse. Fix `dialsBelow` + `rowPitch`, trim °C, enlarge rig and tighten bounds.

### `q3-ideal` (6 stages)
- **s1** (score 16%, fill 22%, too wide, 13w): Bare mat in live browser (predict stage); `150x64`. Add `He` (1 mol) and `CO2` (1 mol) tanks (`fixed: true`, `noGauge: true`) and tighten bounds.
- **s2** (score 41%, fill 47%, ok, 56w): `Gas in` dial overlaps `WALL HITS`/`PUSH PER HIT`; 7 readouts per cylinder (redundant `KELVIN` + `TEMPERATURE`). Fix `dialsBelow`, drop redundant °C, enlarge both cylinders, tighten bounds.
- **s3** (score 29%, fill 41%, too wide, 43w): `Heater` and `Gas in` dials overlap readouts/ticks; recorder at `x=112` is framed OFF-SCREEN in live browser because `usedRect` excludes `recorder` and `choice.js` hides the cards/slot! Fix `dialsBelow` + `rowPitch`, tighten bounds, note `usedRect` recorder issue in Engine requests.
- **s4** (score 38%, fill 46%, too wide, 11w): `150x64` too wide (`framed 96x48` too wide); lone Tank X rig has huge empty mat around it. Enlarge rig and shrink bounds to ~`88x54`.
- **s5** (score 27%, fill 38%, too wide, 32w): `150x64` too wide; `'NOTHING ON THE PAN'` placeholder on scale; scale + tank far apart from hidden choice cards. Remove placeholder, enlarge scale, group tank right beside scale, pack choice column tightly, shrink bounds.
- **s6** (score 21%, fill 40%, too wide, 44w): `150x64` very wide (`screen 54%`); Tank Y rig + Constants plaque side by side with huge empty bands top/bottom. Stack or enlarge both in tighter bounds (~`96x60`).

### `q4-mixtures` (6 stages)
- **s1** (score 16%, fill 22%, too wide, 5w): Bare mat in live browser (predict stage); `150x64`. Add `He` and `Ne` tanks (`fixed: true`, `noGauge: true`) and tighten bounds.
- **s2** (score 34%, fill 49%, too wide, 34w): `150x64` too wide; `'DROP TANKS HERE'` placeholder; `'PRESSURE OF EACH GAS'` wordy header; tanks + choice cards spread out. Strip placeholder/header, tighten common tank + 2 tanks + hidden choice column in ~`110x64`.
- **s3** (score 37%, fill 52%, too wide, 52w): `150x64` too wide; `'DROP TANKS HERE'`, `'PRESSURE OF EACH GAS'`. Strip placeholder/header, tighten common tank + 2 tanks + hidden choice column in ~`110x66`.
- **s4** (score 28%, fill 40%, too wide, 32w): `150x64` too wide; `'DROP TANKS HERE'`; 4 tanks loosely spaced on right. Strip placeholder, enlarge common tank, pack 2x2 tanks tightly beside it in ~`106x64`.
- **s5** (score 35%, fill 50%, too wide, 71w): `150x64` too wide; `'Same number of particles, same temperature'` explanatory sentence on `hits` fixture; rail labels overlap tank tags/hits. Strip sentence, stack Molar masses + rail + hits cleanly in ~`108x70`.
- **s6** (score 38%, fill 46%, too wide, 28w): `150x64` too wide; `'WATER · 1 OF 32 MOLECULES ABOVE IT ARE WATER VAPOUR'` explanatory sentence on water band. Shorten to `'H₂O'`, enlarge rig, shrink bounds to ~`88x54`.

### `q5-speed` (8 stages)
- **s1** (score 16%, fill 22%, too wide, 13w): Bare mat in live browser (predict stage); `150x64`. Add `He` and `N2` tanks (`fixed: true`, `noGauge: true`) and tighten bounds.
- **s2** (score 56%, fill 60%, ok, 57w): `Stopwatch` dial overlaps `LEFT 100 %` on all 4 chambers; `150x65` has empty side margins. Fix `pinhole` `dialsBelow` height, shrink bounds to ~`112x68`.
- **s3** (score 53%, fill 56%, ok, 43w): `Stopwatch` overlaps `HALF EMPTY AFTER`, `Gas` overlaps `Stopwatch` ticks; `150x64` has empty side margins. Fix `pinhole` `dialsBelow` + `rowPitch`, enlarge and shrink bounds to ~`96x64`.
- **s4** (score 16%, fill 22%, too wide, 11w): Bare mat in live browser (predict stage); `150x64`. Add `NH3` and `HCl` tanks (`fixed: true`, `noGauge: true`) and tighten bounds.
- **s5** (score 36%, fill 51%, too wide, 46w): `150x64` too wide; `'NO RING YET'` placeholder; `'NH₃  FROM THIS END'` / `'HCl  FROM THIS END'` wordy; `Stopwatch` overlaps lens legend; `Check` overlaps `60 s 75 s` ticks. Strip placeholder/wordy labels, fix `tube` `dialsBelow` height, pack choice column tightly, shrink bounds.
- **s6** (score 35%, fill 49%, too wide, 61w): `150x64` too wide; `Stopwatch`/`Gas` overlap readouts and ticks. Fix `pinhole` height + `rowPitch`, pack choice column tightly, shrink bounds.
- **s7** (score 53%, fill 56%, ok, 44w): `Stopwatch`/`Gas` overlap readouts and ticks; `150x64` has empty sides. Fix `pinhole` height + `rowPitch`, enlarge and shrink bounds to ~`96x64`.
- **s8** (score 29%, fill 47%, too wide, 43w): `150x64` too wide (`screen 62%`); `Gas` dial overlaps `KELVIN`; empty space above rail. Fix `dialsBelow`, stack rig + rail cleanly (lets `near.js` place rig in front), shrink bounds to ~`106x68`.

### `q6-real` (4 stages)
- **s1** (score 16%, fill 22%, too wide, 19w): Bare mat in live browser (predict stage); `150x64`. Add `He` tank (`fixed: true`, `noGauge: true`) and tighten bounds.
- **s2** (score 29%, fill 41%, too wide, 50w): `150x64` too wide; `Piston` dial overlaps `VOLUME`; `'0.06 L OF THE GAS, ENLARGED'` close-up caption. Shorten caption to `'0.06 L'`, fix `dialsBelow`, pack choice column tightly, shrink bounds.
- **s3** (score 25%, fill 35%, too wide, 44w): `150x64` too wide; `Heater` dial overlaps `PRESSURE`/`IDEAL LAW`. Fix `dialsBelow`, enlarge rig, pack choice column tightly, shrink bounds.
- **s4** (score 34%, fill 48%, too wide, 42w): `150x64` too wide; `Heater` dial overlaps Cylinder C's `DIFFERENCE`; empty space above/below rail. Fix `dialsBelow`, tighten rig + rail + Cold Draw-off fetch plate in ~`112x68`.

### `boss-compressor` (5 stages)
*(Note: keep top-right `FOE_PAD` clear: `x` from `bounds.w - 23.5`, `y` to `23.5`.)*
- **s1** (score 25%, fill 37%, too wide, 38w): `150x64` too wide; `Piston`/`Heater` overlap readouts and ticks; plaque floats on right. Fix `dialsBelow` + `rowPitch`, tighten rig + plaque below foe pad in ~`110x66`.
- **s2** (score 27%, fill 38%, too wide, 37w): `150x64` too wide; `'DROP TANKS HERE'`, `'PRESSURE OF EACH GAS'`; 4 tanks below foe pad with gaps. Strip placeholder/header, tighten common tank + 2x2 tanks in ~`108x66`.
- **s3** (score 27%, fill 27%, ok, 45w): `150x64` sparse (fill 27%); lone rig + `NOTES` for $R$. Enlarge rig, move $R$ note close below it, shrink bounds to ~`98x62`.
- **s4** (score 25%, fill 35%, too wide, 43w): `150x64` too wide; `Heater` overlaps `PRESSURE`/`IDEAL LAW`. Fix `dialsBelow`, enlarge rig, pack hidden choice column below foe pad, shrink bounds to ~`112x68`.
- **s5** (score 53%, fill 56%, ok, 47w): `Stopwatch`/`Gas` overlap readouts and ticks; `150x64` empty margins. Fix `pinhole` height + `rowPitch`, enlarge and shrink bounds to ~`104x64`.

## Engine Requests

1. **`tools/bench-layout-report.mjs` does not call `attachChoice(t, st.choice)`** before `viewOf(t)`, so stages with `choice: { slot, options }` have their hidden choice cards and slot counted in `framed`, `fill`, `words`, and `score` (and `predictStage` tables aren't flagged as `EMPTY`).
2. **`src/learn/table/audit.js` `usedRect()` does not include an active `state.recorder`** (non-parked recorder strip). On `unit04/q3-ideal s3`, because `viewOf` hides the choice cards/slot on the right, `usedRect()` frames only the cylinder on the left and leaves the recorder graph off-screen in 3D On.
3. **`src/learn/table/layout.js` `INSTRUMENT_NAMES`:** `'Cylinder and piston'` and `'One particle'` and `'Reference gauge'` are not in `INSTRUMENT_NAMES` (though `rig` sets `hideLabel: true` when `titled`, multi-cylinder rigs print `'Cylinder and piston'` if not hidden).

## Progress

- [x] Step 1: Baseline report, before screenshots, contact sheets, and audit plan
- [x] Step 2: Strip filler text & fix `dialsBelow` overlap bug in `gas.js`, `gas-draw.js`, `gas-tube-lens.js`
- [x] Step 3: Re-lay out `_shared.js` and all 7 quests (`q1`–`q6`, `boss-compressor`) — all 42/42 stages `shape: ok`
- [x] Step 4: Re-audit report, capture after screenshots (3D On all stages + 3D Off sample), visually inspect
- [x] Step 5: Raise floors (`--write unit04`), run full `npm run verify` and `npm run build`

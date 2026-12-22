# Bench Cleanup Plan — `unit14` (Cinder Halo)

Baseline audit from `node tools/bench-layout-report.mjs unit14 --text` and headless 3D On screenshots (`sheet-before.png`, 47 stages).

## Class-wide text issues (kits)

- **Generic instrument titles** (`nuke-draw.js`): `Counter`, `Counter, with charged plates`, `Counter, with a shield slot`, `Chart of nuclides`, `Chain chamber`, `Balance (ready to weigh)`, `The curve`, `Inside the shield`, `Left pan, close up`, `Inside the nucleus`, `Ore atoms, close up`, `Repulsion and hold`, `Binding energy per nucleon` (axes already say `MeV per nucleon` / `Mass number`). Suppress via `NUKE_INSTRUMENT_NAMES` in `nuke-draw.js` (respecting `props.showLabel`).
- **Status / placeholder / how-to strings**:
  - `nuke-count.js`: `"No sample"`, `"Press \"Count\" to count for one minute"`, `"Lay a sample card in the Sample slot"`, `"Press \"Run\""`, `"Watch where the tracks go between the plates"`, `"Tap a drum to look inside its wall"`, `"Pick a radiation to see its trail"`.
  - `nuke-nuc.js`: `"Tap an element on the chart"`.
  - `nuke-chart.js`: `"Moves on the chart"`.
  - `nuke-decay.js`: `"Clock: ${clock}. With only a few nuclei, the numbers would jump around."` → `"${clock}"` (move scatter note to Tour).
  - `nuke-scale.js`: `"tilt not to scale"` (already in Tour), `"empty"`, `"? (fire neutron)"`, `"Tap a point to read it"`, `"Press \"Fire Neutron\""`, `"Set the rods, then press \"Fire Neutron\""`, duplicate `"Fuel atoms"` label.
  - `nuke-why.js`: `"nuclei ~2,000× too big; sped up"` (move to Tour), `"Lay the ore in the counter's Sample slot"`, `"not to scale"` (move to Tour), `"Lay a source in the Sample slot"`, `"Lay a shield in the Shield slot"`, `"The left pan is empty"`, `"Tap a point on the curve"`.
  - `nuke-choice.js` / `q1-still-warm.js` s4: remove `caption` `"A chemical reaction slows down in the cold. Does radioactive ore do the same?"` (repeats prompt).
  - `nuke-tour.js`: add tour entries for `nheat`, `nstop`, `njoin`, `nnbr` carrying the scale/sped-up notes moved off the plate.

## Stage-by-stage audit (47 stages)

### `q1-still-warm` (8 stages)
- **s1** (score 43%, fill 61%, screen 70%, too wide, 20 words): Filler `"Counter"`, `"No sample"`, `"Press \"Count\"..."`; `150x64` too wide with empty bottom-right; re-lay out in ~`116x70` with larger counter on top-right, sample slot beside it, 3 ore cards + answer slot neatly aligned.
- **s2** (score 42%, fill 60%, screen 70%, too wide, 32 words): Filler `"Counter"`, `"No sample"`, `"Press \"Count\"..."`; `150x64` too wide; enlarge counter and stack or pair tightly with `ans` in ~`116x70`.
- **s3** (score 49%, fill 69%, screen 70%, too wide, 34 words): `150x64` too wide; tighten to ~`120x72` with larger nucleus view on left and stacked `Atomic numbers` + `ans` matched in height on right.
- **s4** (score 40%, fill 57%, screen 70%, too wide, 36 words): Filler `caption` repeating prompt; predict fixture floating in `150x64`; enlarge `nleadFixture` to fill ~`104x64` with hidden choice cards/slot compactly placed.
- **s5** (score 46%, fill 66%, screen 70%, too wide, 46 words): Filler `"Counter"`, `"No sample"`, `"Press \"Count\"..."`, `"Ore atoms, close up"`, `"nuclei ~2,000× too big; sped up"`, `"Lay the ore..."`; `150x64` too wide; tighten to ~`122x74` with counter + close-up stacked on right, ore card + slot + `ans` cleanly aligned on left.
- **s6** (score 38%, fill 55%, screen 70%, too wide, 21 words): Filler `"Counter"`, `"No sample"`, `"Press \"Count\"..."`; `150x64` too wide with empty bottom; enlarge counter + neat left column of 3 ore cards + slot in ~`112x68`.
- **s7** (score 43%, fill 61%, screen 70%, too wide, 59 words): Filler `"Tap a drum to look inside its wall"`; `150x64` too wide; enlarge `ndrum` and stack `ans` cleanly below (or match height beside) in ~`118x72`.
- **s8** (score 41%, fill 58%, screen 70%, too wide, 32 words): Filler `"Counter"`, `"No sample"`, `"Press \"Count\"..."`; `150x64` too wide; match s1 layout in ~`116x70`.

### `q2-what-comes-off` (6 stages)
- **s1** (score 41%, fill 58%, screen 70%, too wide, 29 words): Filler `"Counter, with charged plates"`, `"No sample"`, `"Lay a sample card..."`; `150x64` too wide; re-lay out in ~`118x72` with larger counter and tidy bottom row for the two answer slots.
- **s2** (score 41%, fill 58%, screen 70%, too wide, 27 words): Same filler as s1; re-lay out in ~`116x70` matching s1/q1-s1.
- **s3** (score 27%, fill 36%, screen 74%, too wide, 24 words): Predict stage with only two small shield cards in `150x64`; add a compact read-only preview or tighten bounds to ~`96x60` with larger visual context so the table feels purposeful and filled.
- **s4** (score 44%, fill 62%, screen 70%, too wide, 49 words): Filler `"Counter, with a shield slot"`, `"No sample"`, `"Press \"Count\"..."`, `"Inside the shield"`, `"not to scale"`, `"Lay a source..."`; `150x64` too wide; re-lay out in ~`126x76` with counter + shield close-up cleanly sized and source/shield cards + answer slot aligned.
- **s5** (score 44%, fill 62%, screen 70%, too wide, 22 words): Filler `"Pick a radiation to see its trail"`; `150x64` too wide; enlarge tissue strip and place `ans` cleanly below in ~`112x68`.
- **s6** (score 43%, fill 62%, screen 70%, too wide, 58 words): Same filler as s4 + `"Reference"` plaque heading; `150x64` too wide; re-lay out in ~`126x76` with counter + close-up stacked center, cards left, `Background` + `ans` right.

### `q3-equations` (7 stages)
- **s1** (score 60%, fill 86%, screen 70%, too wide, 91 words): Filler `"Chart of nuclides"`; `150x64` too wide; tighten `decayTable` to ~`126x76` (`nuc` `54x70`, `chart` `68x70`).
- **s2** (score 34%, fill 49%, screen 70%, too wide, 23 words): Predict `nnucFixture` floating in `150x64`; enlarge to fill ~`100x62`.
- **s3** (score 60%, fill 86%, screen 70%, too wide, 103 words): Same `decayTable` as s1 → ~`126x76`.
- **s4** (score 60%, fill 86%, screen 70%, too wide, 81 words): Same `decayTable` as s1 → ~`126x76`.
- **s5** (score 60%, fill 86%, screen 70%, too wide, 81 words): Same `decayTable` as s1 → ~`126x76`.
- **s6** (score 60%, fill 86%, screen 70%, too wide, 83 words): Same `decayTable` as s1 → ~`126x76`.
- **s7** (score 65%, fill 93%, screen 70%, too wide, 31 words): Filler `"Chart of nuclides"`; `144x62` chart in `150x64` is too wide; make `112x68` chart in `116x72`.

### `q4-stability` (7 stages)
- **s1** (score 53%, fill 75%, screen 70%, too wide, 29 words): Filler `"Chart of nuclides"`; `150x64` too wide; re-lay out in ~`120x72` (`chart` `74x68`, `ans` `40x30` centered/aligned).
- **s2** (score 24%, fill 32%, screen 74%, too wide, 11 words): **BARE TABLE** at 3D On (all 3 pieces + guess slot hidden by choice bar, `fixtures: []`); add the light-elements band chart (`z: [1, 20], n: [0, 28], band: true, line: true, reading: false`) as the before-state visual in ~`104x64`.
- **s3** (score 63%, fill 90%, screen 70%, too wide, 38 words): Filler `"Chart of nuclides"`, `"Repulsion and hold"`, `"Tap an element on the chart"`; `150x64` too wide; re-lay out in ~`124x74` (`chart` `74x70`, `nuc` `44x36` + `ans` `44x30` stacked cleanly on right).
- **s4** (score 62%, fill 89%, screen 70%, too wide, 27 words): Filler `"Chart of nuclides"`, `"Moves on the chart"`; `moveStage` `142x60` in `150x64` too wide; make `112x68` in `116x72`.
- **s5** (score 62%, fill 89%, screen 70%, too wide, 27 words): Same `moveStage` → `112x68` in `116x72`.
- **s6** (score 62%, fill 89%, screen 70%, too wide, 28 words): Same `moveStage` → `112x68` in `116x72`.
- **s7** (score 62%, fill 88%, screen 70%, too wide, 18 words): Filler `"Chart of nuclides"`; `140x60` in `150x64` too wide; make `112x68` in `116x72`.

### `q5-half-gone` (7 stages)
- **s1** (score 60%, fill 77%, screen 78%, too wide, 33 words): Filler `"With only a few nuclei, the numbers would jump around."`; `116x58` fixture sits left of huge empty right gap in `150x64`; center `112x66` fixture in `116x70`.
- **s2** (score 24%, fill 32%, screen 74%, too wide, 7 words): **BARE TABLE** at 3D On (`fixtures: []`); add static preview of iodine-131 at 0 days (or non-interactive `ndecayFixture` / `nleadFixture` showing half decayed at day 8) in ~`104x64`.
- **s3** (score 53%, fill 76%, screen 70%, too wide, 50 words): Same decay clock filler; `150x64` too wide; stack `ndecay` (`114x48`) over `ans` or pair cleanly in ~`122x74`.
- **s4** (score 55%, fill 79%, screen 70%, too wide, 55 words): Same decay clock filler; `150x64` too wide; tighten to ~`122x74`.
- **s5** (score 50%, fill 71%, screen 70%, too wide, 46 words): Same decay clock filler; small plaque floating right in `150x64`; stack wide plaque cleanly below `ndecay` in ~`116x72`.
- **s6** (score 51%, fill 73%, screen 70%, too wide, 56 words): `150x64` too wide; stack/align `Crater wood` plaque cleanly with `ndecay` in ~`118x72`.
- **s7** (score 57%, fill 81%, screen 70%, too wide, 47 words): `150x64` too wide; tighten `ndecay` on left (`78x70`) + stacked `Half-lives` & `ans` (`40x...`) on right in ~`124x74`.

### `q6-shortfall` (7 stages)
- **s1** (score 36%, fill 52%, screen 70%, too wide, 32 words): Filler `"Balance (ready to weigh)"`, `"tilt not to scale"`, `"empty"` (×2); `66x32` balance floating in `150x64`; enlarge balance to `98x58` in `104x64`.
- **s2** (score 54%, fill 76%, screen 70%, too wide, 35 words): Filler `"tilt not to scale"`, `"empty"`, `"Left pan, close up"`, `"The left pan is empty"`; `150x64` too wide; tighten to ~`122x74` (`scale` `72x68`, `join` `44x34` + `ans` `44x30`).
- **s3** (score 47%, fill 67%, screen 70%, too wide, 48 words): Filler `"tilt not to scale"`, `"Left pan, close up"`; `150x64` too wide; tighten to ~`122x74` (`scale` `72x68`, `join` `44x44` + `ref` `44x20`).
- **s4** (score 60%, fill 86%, screen 70%, too wide, 33 words): Filler `"Binding energy per nucleon"` (y-axis already says `MeV per nucleon`), `"Tap a point to read it"`, `"Inside the nucleus"`, `"Tap a point on the curve"`; `150x64` too wide; tighten to ~`120x72` (`curve` `74x68`, `inside` `40x68`).
- **s5** (score 45%, fill 64%, screen 70%, too wide, 27 words): Filler `"Press \"Fire Neutron\""`, `"tilt not to scale"`, `"? (fire neutron)"`, duplicate `"Fuel atoms"`; `150x64` too wide; tighten to ~`122x74` (`chamber` `74x34` + `scale` `74x34`, `ans` `42x24` centered right).
- **s6** (score 54%, fill 77%, screen 70%, too wide, 26 words): Filler `"Chain chamber"`, `"Set the rods, then press \"Fire Neutron\""`; `150x64` too wide; tighten to ~`120x72` (`chamber` `84x68`, `ans` `30x38` on right).
- **s7** (score 45%, fill 64%, screen 70%, too wide, 51 words): Filler `"tilt not to scale"`, `"The curve"`, `"Tap a point to read it"`; `150x64` too wide; tighten to ~`122x74` (`scale` `74x34` + `curve` `74x34`, `ans` `42x24` on right).

### `boss-core` (5 stages, keep top-right foe pad clear: `x ≥ w - 23.5, y ≤ 23.5`)
- **s1** (score 36%, fill 49%, screen 73%, too wide, 26 words): Filler `"Counter"`, `"No sample"`, `"Press \"Count\"..."`; `150x64` too wide; re-lay out in ~`120x72` keeping top-right corner clear for the Core.
- **s2** (score 33%, fill 47%, screen 70%, too wide, 36 words): Filler `"Counter"`, `"No sample"`, `"Press \"Count\"..."`; `150x64` too wide; re-lay out in ~`122x74` keeping top-right corner clear.
- **s3** (score 48%, fill 65%, screen 74%, too wide, 103 words): Filler `"Chart of nuclides"`; `150x64` too wide; re-lay out in ~`120x72` keeping top-right corner clear.
- **s4** (score 47%, fill 67%, screen 70%, too wide, 38 words): `150x64` too wide; re-lay out in ~`120x72` (`grid` `92x68` left, `ref` `24x20` lower-right below foe pad).
- **s5** (score 39%, fill 55%, screen 70%, too wide, 36 words): Filler `"tilt not to scale"`; `150x64` too wide; re-lay out in ~`120x72` (`scale` `92x66` left, `ref` `24x20` lower-right below foe pad).

## Engine requests

None so far.

## Progress

- [x] Baseline report and before screenshots (`sheet-before.png`)
- [x] Strip filler text in `nuke-*.js` kits and `nuke-tour.js`
- [x] Re-lay out `q1-still-warm`, `q2-what-comes-off`, `q3-equations`, `q4-stability`, `q5-half-gone`, `q6-shortfall`, `boss-core`
- [x] Re-audit report and after screenshots (3D On + 3D Off) + 4-stage polish pass (`sheet-polish2.png`)
- [x] Update `tools/layout-fill.json` (`--write unit14`), run `verify:cinderhalo`, `verify:table` (0 unit14 failures), `verify:choice`, `verify:learn`, `verify:layout`, `verify:math`, `verify:mathx`, and `npm run build`
- [x] 2026-12-21 playtest and fixes (`docs/feedback-2026-12-21-playtest-2.md`): work lamps, larger clips and nuclei, chart and balance labels, an animation or worked math under every graded stage (`src/ui/cinderhalo-anims.js`), debriefs that replay them, new checks in `verify:cinderhalo`

## Final summary (before → after)

| Quest | Stages changed | Words (before → after) | Score range (before → after) | Shape |
|---|---:|---:|---:|---|
| `q1-still-warm` | 8 / 8 | 280 → 187 (−93) | 38–49% → 62–88% | 8/8 ok |
| `q2-what-comes-off` | 6 / 6 | 209 → 122 (−87) | 27–44% → 60–88% | 6/6 ok |
| `q3-equations` | 7 / 7 | 493 → 488 (−5) | 34–65% → 82–89% | 7/7 ok |
| `q4-stability` | 7 / 7 | 177 → 157 (−20) | 24–63% → 70–89% | 7/7 ok |
| `q5-half-gone` | 7 / 7 | 294 → 255 (−39) | 24–60% → 79–89% | 7/7 ok |
| `q6-shortfall` | 7 / 7 | 252 → 170 (−82) | 36–60% → 66–87% | 7/7 ok |
| `boss-core` | 5 / 5 | 239 → 210 (−29) | 33–48% → 47–71% | 5/5 ok |
| **Total** | **47 / 47** | **1,944 → 1,589 (−355)** | **avg 47% → 79%** | **47/47 ok** |

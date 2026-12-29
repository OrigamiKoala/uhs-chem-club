# Teaching Overhaul Plan: Unit 04 — Bellows (Gases)

Plan and progress log following `docs/prompts/teach-world.md` for `unit04`.

## 1. Chain of Ideas (Before → After)

### Before
- **q1-knocks** (7 stages): jumps from pressure on all walls (`s2`) to absolute zero/kelvin (`s3`), then suddenly switches to Boyle's law (`s4`–`s5`), then goes back to temperature and speed snapshots (`s6`), then kinetic energy (`s7`). `s5` has no `briefing.worked` and no `reward.math`. There is no expansion case turning Boyle's law around to solve for $P_2$.
- **q2-laws** (6 stages): `s3` has a run-on briefing with no reason why kelvin is required and leaks the answer (`600 K (twice as hot)`) in the miss message; no worked examples or `reward.math`; Gay-Lussac's law has no calculation stage; `s6` (combined gas law) puts `2 L` and `900 K` right on the dials so the answer can be read off.
- **q3-ideal** (6 stages): `s3` hints mention a "Calc button" that is not a bench button and has no `reward.math` showing $\frac{PV}{nT} = R$ and multiplying out to $PV = nRT$; `s4`–`s6` have no `briefing.worked` or `reward.math`; `s6` never explains where `0.0821` comes from; no stage solves $PV = nRT$ for pressure $P$.
- **q4-mixtures** (6 stages): no bridges between stages; `s3` reward uses forbidden/awkward `exerts`; `s4`–`s6` have no `briefing.worked` or `reward.math`; `s6` prompt gives the numbers from the flask and its miss message says `subtract 24` / `check 752 − 24`.
- **q5-speed** (8 stages): `vacuum` is never glossed; white solid ring ($\ce{NH4Cl}$) is never explained before asking where it forms; `s5` check lets you answer without running the stopwatch and leaks `closer to the HCl end` in the miss message; `s6` never explains *why* Graham's law has a square root (kinetic energy $\propto mv^2$) and uses raw `√4`; `s7` reuses `CH4` (`16 g/mol`, `2.82 s`), the exact gas already measured in `s6`.
- **q6-real** (4 stages): ideal-gas assumptions aren't named before `s1`; `s3` briefing and miss message give away the answer and use British `neighbours` and banned `Deviations`; no stage lets the student discover that real gases act most ideal at **low pressure (large volume) and high temperature**.
- **boss-compressor** (5 phases): phases 2–4 have no briefing; phase 4 repeats `q6-real` `s3`'s exact question about cold gas; phase 5 gives no recap of effusion even though `q5-speed` is optional.
- **Supporting files**: `quest-story.js` uses banned `gauge needle`, awkward `has a mass of eleven times as much`, and stray `No. ` in `q6-real` pin; `tour-bellows.js` says `partial pressures` before it's taught; `glossary/bellows.js` has empty `NEEDS` and outdated stage numbers; `field-manual-terms.js` has British spellings, `exert`, and outdated stage mappings; `bank/unit04.json` has broken LaTeX (`$\frac{1}{p}$ressure`, `\ce{P1V1}`), raw `x`/`/` math, and untaught jargon (`KMT`, `root-mean-square speed`, `van der Waals equation`).

### After
- **q1-knocks** (8 stages): `s1` predict equal wall pressure → `s2` test (kPa, collisions) → `s3` speed distribution when heated (moved from `s6`) → `s4` cool to zero pressure (absolute zero, kelvin) → `s5` mass & kinetic energy at 300 K (moved from `s7`; names `kinetic energy` & `kinetic molecular theory`) → `s6` halve volume at constant T (Boyle's law) → `s7` Boyle factor with `briefing.worked` + `reward.math` → `s8` NEW expanding $\ce{N2}$ solving for $P_2$ in kPa.
- **q2-laws** (7 stages): `s1`–`s2` Charles's law discovery (free piston) → `s3` using Charles's law with `briefing.worked` + `reward.math` and why kelvin starts at absolute zero → `s4`–`s5` Gay-Lussac discovery (rigid tank) → `s6` NEW using Gay-Lussac's law (`227 °C = 500 K` → `300 kPa`) → `s7` combined gas law with dials capped at `3 L` and `600 K` (cannot read off `2 L`/`900 K`).
- **q3-ideal** (7 stages): `s1` predict with `mole-batch` → `s2` Avogadro's law (hit frequency vs hit force) → `s3` derive $\frac{PV}{nT} = R$ & $PV = nRT$ with `reward.math` → `s4` solve for $n$ in kPa with `briefing.worked` + `reward.math` → `s5` molar mass from a sealed tank on the balance → `s6` derive $R = 0.0821$ from $8.314 / 101.3$ and solve in atm/°C → `s7` NEW solve for pressure $P$ in kPa.
- **q4-mixtures** (6 stages): `s1`–`s2` Dalton's law & partial pressure → `s3` 75% moles = 75% pressure (fixed `exerts`) → `s4` mole fraction with `briefing.worked` + `reward.math` → `s5` moles vs grams with `briefing.worked` + `reward.math` → `s6` gas over water with `vapor-surface` picture, non-leaking miss, `briefing.worked` + `reward.math`.
- **q5-speed** (8 stages): `s1`–`s2` effusion (glosses vacuum; moves `leak-race` model here) → `s3` match unknown by half-empty time → `s4`–`s5` diffusion ($\ce{NH4Cl}$ ring explained before test; check requires meeting; non-leaking miss) → `s6` derive $\sqrt{M}$ from kinetic energy ($mv^2$) with `speed-sqrt` + `reward.math` → `s7` unknown changed to `O2` (`32 g/mol`, `3.98 s`) with `briefing.worked` + `reward.math` → `s8` speed distribution by mass at 300 K.
- **q6-real** (5 stages): `s1` ideal-gas assumptions upfront → `s2` high-pressure compression (names ideal/real gas) → `s3` cold $\ce{CO2}$ attractions (no leak, American English) → `s4` comparing cold gases → `s5` NEW find conditions where $\ce{NH3}$ acts closest to ideal (`20 L`, `800 K`).
- **boss-compressor** (5 phases): briefings + `reward.math` on phases 1–3; Celsius slip catch on phase 3; phase 4 redesigned around the 300 K → 2000 K crossover; phase 5 recaps effusion in place.

## 2. Knowledge Table (Play Order)

| Stage | Uses | Teaches | Where Taught / Fix |
| --- | --- | --- | --- |
| `q1-knocks` s1 | gas particles, moving, pressure meter | pressure idea | Card 1–2 on s1 |
| `q1-knocks` s2 | kPa, nitrogen ($\ce{N2}$), collisions | kPa unit, equal wall pressure | Card 1–2 on s2; reward confirms |
| `q1-knocks` s3 | speed bar graph (m/s), temperature | Maxwell–Boltzmann shift with T | Card 1–2 on s3; moved before s4/s5 |
| `q1-knocks` s4 | cooling, straight line, straightedge | absolute zero ($-273\,^\circ\text{C}$), kelvin | Card 1–2 on s4; reward gives $\text{K} = {}^\circ\text{C} + 273$ |
| `q1-knocks` s5 | kelvin, zJ ($10^{-21}\text{ J}$), powers of ten | kinetic energy, KMT | `NEEDS: ['tens']`; Card 1–2 on s5 |
| `q1-knocks` s6 | constant T, piston, collisions/s | Boyle's law | Card 1–2 on s6; reward model `boyle` |
| `q1-knocks` s7 | factor, $P_1 V_1 = P_2 V_2$, ratio | solving Boyle factor | `NEEDS: ['ratio']`; `briefing.worked` + `reward.math` |
| `q1-knocks` s8 | $P_1 V_1 = P_2 V_2$ rearranged | solving for $P_2$ on expansion | `briefing.worked` + `reward.math` |
| `q2-laws` s1–s2 | kelvin, free piston, constant P | Charles's law | Card 1–2 on s1–s2; reward model `charles` |
| `q2-laws` s3 | $\frac{V_1}{T_1} = \frac{V_2}{T_2}$, why kelvin | Charles calculation | Card 1–2 + `briefing.worked` + `reward.math` |
| `q2-laws` s4–s5 | rigid tank, constant V, hit frequency/force | Gay-Lussac's law | Card 1–2 on s4–s5 |
| `q2-laws` s6 | $\frac{P_1}{T_1} = \frac{P_2}{T_2}$, °C → K | Gay-Lussac calculation | Card 1–2 + `briefing.worked` + `reward.math` |
| `q2-laws` s7 | Boyle + Charles + Gay-Lussac | combined gas law | Card 1–2 + `briefing.worked` + `reward.math`; dials capped |
| `q3-ideal` s1 | mole ($6.02 \times 10^{23}$), KE | predicting equal volumes | `NEEDS: ['mole']`; `see: 'mole-batch'` |
| `q3-ideal` s2 | mole, STP ($273\text{ K}, 101.3\text{ kPa}$) | Avogadro's law (22.4 L/mol) | Card 1–2 on s2 |
| `q3-ideal` s3 | all four laws combined, calculator | $R = 8.31$, $PV = nRT$ | Card 1–2 + `reward.math` |
| `q3-ideal` s4 | $n = \frac{PV}{RT}$, unit cancellation | solving for moles (kPa) | `briefing.worked` + `reward.math` |
| `q3-ideal` s5 | molar mass (g/mol), balance | naming a gas from $PV = nRT$ | `NEEDS: ['mole']`; `briefing.worked` + `reward.math` |
| `q3-ideal` s6 | atm ($101.3\text{ kPa}$), $R = 0.0821$, °C → K | ideal gas law in atm & °C | derives `0.0821` in Card 1; `briefing.worked` + `reward.math` |
| `q3-ideal` s7 | $P = \frac{nRT}{V}$, °C → K | solving for pressure (kPa) | `briefing.worked` + `reward.math` |
| `q4-mixtures` s1–s2 | independent particle motion | partial pressure, Dalton's law | Card 1–2; reward model `mix-share` |
| `q4-mixtures` s3 | percent share, mole count | pressure share = mole share | Card 1–2 on s3 |
| `q4-mixtures` s4 | ratio, $X_A = \frac{n_A}{n_{\text{total}}}$ | mole fraction calculation | `NEEDS: ['ratio']`; `briefing.worked` + `reward.math` |
| `q4-mixtures` s5 | mass ÷ molar mass = moles | ranking tanks by moles, not grams | `NEEDS: ['mole']`; `briefing.worked` + `reward.math` |
| `q4-mixtures` s6 | evaporation, mmHg ($760 = 1\text{ atm}$) | vapor pressure, gas over water | `see: 'vapor-surface'`; `briefing.worked` + `reward.math` |
| `q5-speed` s1–s2 | lighter = faster at same T, vacuum | effusion | glosses vacuum; reward model `leak-race` |
| `q5-speed` s3 | half-empty time | matching unknown gas leak | Card 1 on s3 |
| `q5-speed` s4–s5 | air collisions, $\ce{NH3} + \ce{HCl} \to \ce{NH4Cl}$ | diffusion | Card 1–2 on s4; check requires `met` |
| `q5-speed` s6 | KE $\propto m v^2$, square root | Graham's law | `see: 'speed-sqrt'`; `reward.math` derivation |
| `q5-speed` s7 | $M_2 = M_1 (t_2 / t_1)^2$ | unknown molar mass (`O2`, 32 g/mol) | `briefing.worked` + `reward.math` |
| `q5-speed` s8 | speed distribution curve at 300 K | mass effect on speed distribution | Card 1–2 on s8 |
| `q6-real` s1 | ideal gas assumptions (0 size, 0 pull) | predicting compression deviation | Card 1–2 on s1 |
| `q6-real` s2 | scaled particles, close-up view | particle volume, ideal vs real gas | Card 1–2 on s2 |
| `q6-real` s3 | attraction dashed lines, heating | cold attractions lower pressure | Card 1–2 on s3; non-leaking miss |
| `q6-real` s4 | condensation temperature (Cold Draw-off) | stronger attractions deviate more | Card 1–2 on s4 |
| `q6-real` s5 | both size & attraction effects | ideal conditions (large V, high T) | NEW interactive dial stage |
| `boss-compressor` p1–p5 | all 6 benches (effusion recapped in p5) | combined application | p1–p3 `reward.math`; p4 crossover; p5 recap |

## 3. Stage Count Summary

| Quest | Before | After | Change |
| --- | --- | --- | --- |
| `q1-knocks` | 7 | 8 | Reordered s3↔s6, s5↔s7; added s8 `Expanding a Gas` |
| `q2-laws` | 6 | 7 | Added s6 `Using Gay-Lussac's Law`; capped s7 dials |
| `q3-ideal` | 6 | 7 | Added s7 `Finding Pressure from Moles` |
| `q4-mixtures` | 6 | 6 | Rebuilt briefings, worked cases, `reward.math`, s6 check |
| `q5-speed` | 8 | 8 | Glossed vacuum, fixed s5 check, changed s7 unknown to `O2` |
| `q6-real` | 4 | 5 | Added s5 `When Gases Act Ideal`; fixed s3 leak |
| `boss-compressor` | 5 | 5 | Added briefings & `reward.math`; redesigned p4; recapped p5 |
| **Total** | **42** | **46** | **+4 stages** (`1146` → `1150` total game stages) |

## 4. Progress Checklist
- [x] Step 1: Plan & audit notes created
- [x] Step 2.1: `q1-knocks.js` (7 → 8 stages; reordered s3↔s6, s5↔s7; added s8 `Expanding a Gas`)
- [x] Step 2.2: `q2-laws.js` (6 → 7 stages; added s6 `Using Gay-Lussac's Law`; capped s7 dials)
- [x] Step 2.3: `q3-ideal.js` (6 → 7 stages; added s7 `Finding Pressure from Moles`)
- [x] Step 2.4: `q4-mixtures.js` (6 stages; briefings, worked examples, `reward.math`, s6 check/miss)
- [x] Step 2.5: `q5-speed.js` (8 stages; vacuum gloss, s5 check/miss, s6 KE→√M math, s7 unknown `O2`)
- [x] Step 2.6: `q6-real.js` (4 → 5 stages; s1 ideal assumptions, s3 non-leaking cards, s5 `When Gases Act Ideal`)
- [x] Step 2.7: `boss-compressor.js` (5 phases; p1–p3 `reward.math`, p4 crossover, p5 effusion recap)
- [x] Step 3: Supporting files (`unit04-gases.js`, `glossary/bellows.js`, `tour-bellows.js`, `quest-story.js`, `field-manual-terms.js`, `bank/unit04.json`, `PRODUCT.md`)
- [x] Step 4: Verify scripts (`verify-learn.mjs`, `verify-bellows-why.mjs`, `verify-visuals.mjs`)
- [x] Step 5: Pass-1 & Pass-2 beginner subagent read-throughs + desktop 3D On & 3D Off screenshots inspected (phone sideways capture timed out/canceled)
- [x] Step 6: Layout baseline (`bench-layout-report.mjs --write --lower unit04`), `verify:bellows`, `npm run verify`, and production build

## 5. Verification Summary
- `npm run verify:bellows` (including `tools/verify-bellows-why.mjs`): OK
- `node tools/bench-layout-report.mjs --write --lower unit04`: wrote floors for 46 stages
- `npm run verify:design`: OK (`27 stylesheets, 1371 script/markup files`) after replacing 17 off-palette UI colors with `tokens.css` variables (`chamber.css`, `learn.css`, `tokens.css`, `bond-overlap-animator.js`, `ionic-radius-animator.js`, `orbital-3d-viewer.js`, `shielding-explainer.js`) and waiving 14 drawn-object canvas/3D colors in `.impeccable/config.json` (`assay.js`, `bench3d.js`, `bubble-3d.js`, `cellscene.js`, `corebench.js`, `joinbench.js`, `scope.js`).
- `tools/verify-all.mjs`: moved `verify:thornmere#5` (`node tools/verify-thornmere.mjs cost`) into a solo queue after the parallel workers so wall-clock frame-step timing isn't starved by concurrent workers (without changing `STEP_MS`).
- `npm run verify` (79 checks + production build, 13m02s / 782.18s): **ALL 79 CHECKS + BUILD OK** (exit 0), including `verify:design` (`4.03s`), `verify:thornmere#5` (`21.05s`), and `build` (`16.51s`).
- Pass-1 & Pass-2 beginner reviews completed by fresh `research` subagents; remaining stumbles fixed (`q6` s3 choice cards, `q1` s2 `N2` gloss, `q2` s1 early `ideal gas` removal, `q4` s6 `dry gas` gloss).
- Screenshots inspected: 3D On desktop (`q1:8`, `q2:6,7`, `q3:7`, `q5:7`, `q6:5`, `boss:4`) and 3D Off desktop (`q1:8`, `q2:6,7`, `q3:7`, `q6:5`). All clean and legible; no overlaps, clipping, or unreadable gauges. Phone sideways capture was canceled before finishing and remains uninspected visually.

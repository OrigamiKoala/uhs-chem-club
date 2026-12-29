# Teaching Overhaul Plan: Unit 02 — Lanternfall (Light and Electrons)

Plan following `docs/prompts/teach-world.md`. Live tracker updated as work progresses.

## 1. Chain of Ideas (Before → After)

### Before (69 stages)
- **q1-wave** (5 stages): Good core sequence, but `s1` packs wavelength + frequency on one card without defining `nm` or `Hz`; `s2`–`s4` lack causal bridges and `s4` never explains the ruler's units (`µm`, `mm`, `m`); all predict stages carry filler Hint 3 ("A prediction is not graded…"); no reverse `frequency → wavelength` calculation stage after `s5`.
- **q2-photon** (6 stages): `s1` prompt is an instruction rather than an objective; `s6` introduces BOTH $E_{\text{photon}} = h f$ AND $KE = E_{\text{photon}} - W$ in one stage with no standalone photon-energy calculation first; colons break `s2` prompt; mixed `each second` vs `Hz`.
- **q3-lines** (5 stages): `s4` drops the student onto a negative-energy ladder without explaining what zero and negative energies mean; no second ladder stage connecting a bigger energy drop to a shorter wavelength (`5 → 2`, `434 nm`) before the boss (`4 → 2`, `486 nm`).
- **q4-cloud** (6 stages): Uses banned `shots`, `detections`, `exposure`, and `strings` in play text and Tour; `s3` Hint 3 leaks the answer; `s4` never connects standing waves back to *why* Bench 3 allowed only fixed energy levels; `s6` prompt is operational ("Rotate the clouds…"); joystick title clipped on `s5`.
- **q5-numbers** (5 stages, optional): `s2` overloads spin + Pauli into one card and spoils "duplicate" in its prompt; `s3`–`s5` lack inter-stage bridges; `s4` Hint 3 is UI text.
- **q6-filling** (9 stages): Assumes optional `q5-numbers` was played; `s5` shows `Time near the nucleus` with zero briefing; `s6`, `s9`, `s10` use `[Ar]` shorthand never defined; `s7` prints `−0 (no charge)` on neutral Cl; no cation counterpart ($\ce{Na+}$) to teach losing from highest shell first; `s9`–`s10` Tour text prints `"beyond AP"`; misleading half-filled wording.
- **q7-pes** (7 stages): Never defines `MJ/mol`, `kJ/mol`, or `valence electrons`; `s6` never explains why successive IEs rise; `s7` Hint 3 and miss message directly leak the answer (`Group 13`, `IE₃ / IE₄`); missing Tour entry for `iebars`.
- **q8-trends** (9 stages): `s1` gives `10` in the prompt so the student copies instead of reading sodium's configuration, and has no Tour entry for `shield`; `s2` gives no basis for comparing Li vs C; `s6` never explains `Time near the nucleus`; old `s7` only tests $\ce{Cl-}$ yet its reward claims positive ions shrink; two stages share titles around "Gaining an Electron"; British spellings.
- **q9-absorb** (7 stages): `s4` prompt asks "What concentration…" while grading filling Cuvette B; no path-length stage to earn $A = \varepsilon b c$ (Beer-Lambert law) before `bank/unit02.json` tests it; `s5` (`Calibration Line`) has no `briefing.worked` or `reward.math` and uses broken colons; `s6` Hint 3 leaks all three matches; `s7` uses `µm`/`cm` and UV/IR boundaries never taught; mixes "spectrometer" and "spectrophotometer", "concentration" and "strength".
- **q10-wavefunctions** (5 stages, optional): `s2` briefing has broken colons and gives away the answer, and its miss message leaks the answer; `s5` miss message leaks the answer; uses `shots`.
- **boss-eater** (5 phases): Bare parts-inventory Hint 1s; Phase 3 accepts paired $2p$ electrons if the dial reads `2`; Phase 5 recorder plot is cramped (`34 × 22`).
- **Bank, Glossary & Story**: Raw Unicode/broken LaTeX in `unit02.json`; `eV` instead of `MJ/mol`; "row" for subshell; untaught "Balmer series", "Coulombic attraction", "Born interpretation"; British spellings; empty `NEEDS` in `glossary/lanternfall.js`; `q3-lines` debrief mentions "ring model".

### After (75 stages — every link connected by **because** or **so**)
1. **Light as a Wave (`q1-wave`, 6 stages):** Light is a wave with **wavelength** ($\lambda$, in $\text{nm}$) and **frequency** ($f$, in $\text{Hz}$) → as crests pack closer, frequency rises → predict & test whether red or violet travels faster → **because** both cross the same gap in the same time, all light shares one **speed of light** ($c = 3.00 \times 10^8\text{ m/s}$) → **so** every wave from radio to X-ray sits on one **electromagnetic spectrum** → **so** $f = \frac{c}{\lambda}$ (`s5`, worked blue $\to$ orange) and reversed $\lambda = \frac{c}{f}$ (`s6` NEW, worked red $\to$ blue-green).
2. **Photons (`q2-photon`, 7 stages):** Wave light hits metal and ejects electrons (**photoelectric effect**) → predict & test bright red on sodium → **because** dim violet succeeds where bright red fails, light must arrive in **photons** whose energy rises with frequency → brightness changes photon count, not energy per photon → **so** each metal has a minimum **work function** ($W$) → **so** $E_{\text{photon}} = h f$ (`s6` NEW, worked red $\to$ green) → **and** leftover photon energy becomes **kinetic energy**, $KE = E_{\text{photon}} - W$ (`s7`, worked cesium $\to$ sodium).
3. **Line Spectra (`q3-lines`, 6 stages):** If light comes in packets set by frequency, what does glowing hydrogen emit? → predict & test hot filament (**continuous spectrum**) vs gases (**line spectrum**) → match unique **emission spectrum** lines → **because** atoms only emit certain energies, electrons sit at fixed **energy levels** (negative = bound, zero = free; `s4`: $3 \to 2$, $656\text{ nm}$ red) → **so** a bigger energy drop emits a shorter-wavelength photon (`s5` NEW: $5 \to 2$, $434\text{ nm}$ violet) → **and** climbing absorbs the exact same wavelengths (**absorption spectrum**, `s6`).
4. **Orbitals (`q4-cloud`, 6 stages):** If electrons live only at fixed energies, where are they? → predict & test 500 position measurements (dense ball, **orbital** / $s$ orbital, not a ring) → single hits are dots while 500 form rings (**wave-particle duality**) → **because** an electron behaves as a wave around the nucleus, only whole-number **standing waves** reinforce, explaining why Bench 3 allowed only fixed energy levels → in 3D, standing waves form $s$ (sphere), $p$ (two lobes + flat **node**), and $d$ (four-lobed or ringed) orbitals.
5. **Quantum Numbers (`q5-numbers`, 5 stages, optional):** Three numbers $(n, \ell, m_\ell)$ address each orbital box → **spin** ($m_s$) and **Pauli exclusion principle** cap each orbital at 2 opposite-spin electrons → **so** shell $n$ holds $n^2$ orbitals and $2n^2$ electrons → practice sorting into shells 1–2 and shell 3.
6. **Electron Configuration (`q6-filling`, 10 stages):** Recaps orbital boxes and spin for players skipping optional `q5` → fills **subshells** lowest energy first (**aufbau principle**, boron) → separates electrons with matching spins before pairing (**Hund's rule**, carbon) → writes **electron configuration** (oxygen) → predicts & tests why $4s$ fills before $3d$ (`reachView` shows $4s$ spends more time near the nucleus) → scandium introduces $[\text{Ar}]$ shorthand → chloride ($\ce{Cl-}$) anion configuration → **sodium ($\ce{Na+}$) cation configuration** (`s8` NEW, losing from highest shell first) → chromium & copper close-energy exceptions (without "beyond AP").
7. **Photoelectron Spectroscopy (`q7-pes`, 7 stages):** Uses Bench 2's photoelectric effect with high-energy light to test Bench 6's subshells → predict & measure lithium's **binding energy** (in $\text{MJ/mol}$) → read a **photoelectron spectrum** (height = electrons, position = binding energy; oxygen) → more protons pull $1s$ tighter (O, F, Ne) → match peaks to subshells (nitrogen) → successive **ionization energies** (in $\text{kJ/mol}$) show outer vs core jump (Mg) → count **valence electrons** to find periodic-table group without leaks.
8. **Periodic Trends (`q8-trends`, 10 stages):** Inner electrons cancel part of the nuclear pull (**shielding**, **effective nuclear charge** from sodium's configuration) → predict & rank Period 2 **atomic radius** → rank Group 1 atomic radius → combine charge felt and distance for **ionization energy** → explain boron's dip using `Time near the nucleus` → **sodium losing an electron ($\ce{Na+}$, `s7` NEW)** shrinks → chlorine gaining an electron ($\ce{Cl-}$, `s8`) expands (**ionic radius**) → **electron affinity** (`s9`) → **electronegativity** (`s10`).
9. **Absorption Spectroscopy (`q9-absorb`, 8 stages):** Predict & test why a copper solution looks blue (**complementary color**) → find peak **absorbance** ($630\text{ nm}$) → double **concentration** (`mmol/L`) doubles absorbance → **double path length (`s5` NEW)** doubles absorbance (**Beer-Lambert law**, $A = \varepsilon b c$) → **calibration line** (`s6`, with `briefing.worked` & `reward.math`) → **molecular spectroscopy** (microwave/IR/UV-visible, `s7`) → classify wavelengths with explicit unit conversions (`s8`).
10. **Wavefunctions (`q10-wavefunctions`, 5 stages, optional):** Find empty shell (**node**) in $2s$ → probe $+$ and $-$ sides of **wavefunction** ($\psi$) to discover **probability density** ($\psi^2$) without spoilers → count **radial nodes** ($1s, 2s, 3s$) → count **angular nodes** ($2s, 2p, 3d$) → combine total nodes $= n - 1$ for $3d$.
11. **Mastery Boss (`boss-eater`, 5 phases):** Fresh tests of energy ladder (`486 nm`), photocell speed (`Cs`), unpaired electrons (`O`, now enforcing Hund's rule on the rack), PES identification (`Ne`), and calibration line (`7.0 mmol/L`, enlarged recorder plot).

## 2. Stage-by-Stage Student-Knowledge Table (Target: 75 Stages)

| Bench / Stage | Uses (Prior Knowledge / Skills) | Teaches | Where Taught |
| --- | --- | --- | --- |
| q1 s1 `Red to Violet` | basic waves | wavelength (nm), frequency (Hz, $\text{s}^{-1}$), inverse trend | q1 s1 Parts 1–2 (`wave-freq`) |
| q1 s2 `Race Red and Violet` [predict] | wavelength, frequency | predict light speed comparison | q1 s1 + s2 Card 1 |
| q1 s3 `Time a Pulse` | prediction, distance/time | ns, speed of light ($3.00 \times 10^8\text{ m/s}$) | q1 s2 + s3 Card 1 + pulse rail |
| q1 s4 `One Scale` | speed of light, wavelength/frequency | EM spectrum, ruler units (`nm`, `µm`, `mm`, `m`) | q1 s1–s3 + s4 Parts 1–2 |
| q1 s5 `Wavelength to Frequency` [typed] | $c$, $\lambda$, scientific notation | $f = c/\lambda$ (worked 470 nm → 625 nm) | q1 s4 + s5 Parts 1–2 (`sci-notation`) + worked |
| q1 s6 `Frequency to Wavelength` [NEW, typed] | $c = \lambda f$, nm/m | $\lambda = c/f$ (worked $4.00 \to 750\text{ nm}$; asked $6.25 \to 480\text{ nm}$) | q1 s5 + s6 Card 1 + worked |
| q2 s1 `Light on Metal` | wave frequency, electrons | photoelectric effect | q1 + q2 s1 Parts 1–2 + photocell |
| q2 s2 `Bright Red on Sodium` [predict] | wave picture of brightness | predict bright red outcome | q2 s1 + s2 Card 1 |
| q2 s3 `Removing Electrons` | prediction, frequency/brightness | threshold frequency | q2 s2 + s3 Card 1 + photocell |
| q2 s4 `More Light` | threshold frequency | photons; brightness = count, not energy | q2 s3 + s4 Parts 1–2 (`photon-packets`) |
| q2 s5 `Three Plates` | photon energy vs frequency | work function ($W$) | q2 s4 + s5 Card 1 + photocell |
| q2 s6 `Energy of One Photon` [NEW, typed] | frequency, scientific notation | $E = h f$, joules, Planck's constant (worked red → green) | q2 s5 + s6 Parts 1–2 + worked |
| q2 s7 `Energy of the Electron` [typed] | $E = h f$, $W$ | kinetic energy, $KE = E - W$ (worked Cs → Na) | q2 s6 + s7 Parts 1–2 + worked |
| q3 s1 `An Excited Gas Tube` [predict] | photons, prism, white light | predict gas spectrum | q2 + q3 s1 Parts 1–2 |
| q3 s2 `Filament and Tubes` | prediction, prism | continuous vs line spectrum | q3 s1 + s2 Card 1 |
| q3 s3 `Name the Gas` | line spectrum | emission spectrum fingerprint | q3 s2 + s3 Card 1 |
| q3 s4 `Hydrogen's Red Line` | photons, wavelength/energy | energy levels (bound < 0, free = 0), ground/excited state ($3 \to 2$) | q1–q2 + q3 s4 Parts 1–2 |
| q3 s5 `Bigger Drop, Shorter Wave` [NEW] | energy levels, $\lambda$ vs $E$ | larger drop = shorter wavelength ($5 \to 2$, $434\text{ nm}$) | q3 s4 + s5 Card 1 |
| q3 s6 `Light Through Cool Gas` | emission drops = photon energies | absorption spectrum | q3 s4–s5 + s6 Card 1 |
| q4 s1 `Where Is the Electron?` [predict] | energy levels, nucleus | predict position-measurement pattern | q3 + q4 s1 Parts 1–2 |
| q4 s2 `Measuring the Cloud` | prediction, equal-area films | probability, orbital ($s$ orbital) | q4 s1 + s2 Card 1 |
| q4 s3 `Particle and Wave` | orbital, single vs many dots | wave-particle duality ($2s$ rings) | q4 s2 + s3 Parts 1–2 |
| q4 s4 `Waves That Fit` | wave behavior, wavelength | standing waves, pm; why energy levels are fixed | q3 + q4 s3 + s4 Parts 1–2 (`standing-ring`) |
| q4 s5 `s and p Orbitals` | orbitals, standing waves | $p$ orbitals, nodal plane (node) | q4 s4 + s5 Parts 1–2 |
| q4 s6 `d Orbitals` | $s$, $p$ shapes | four-lobed and ringed $d$ orbitals | q4 s5 + s6 Card 1 |
| q5 s1 `An Orbital's Address` [opt] | shells, $s/p/d$ shapes | $(n, \ell, m_\ell)$ | q4 + q5 s1 Parts 1–2 (`orbital-boxes`) |
| q5 s2 `The Pauli Principle` [opt] | $(n, \ell, m_\ell)$ | spin ($m_s$), Pauli exclusion principle | q5 s1 + s2 Parts 1–2 |
| q5 s3 `Shell Capacity` [opt] | Pauli, 2 per orbital | shell capacity ($2n^2$: 2, 8, 18) | q5 s1–s2 + s3 Card 1 |
| q5 s4 `Sort Into Shell 1 and 2` [opt] | all 4 quantum numbers | practice shells 1–2 | q5 s1–s3 + s4 Card 1 |
| q5 s5 `Sort Into Shell 3` [opt] | $\ell = 2$, $m_\ell = -2..+2$ | practice shell 3 | q5 s1–s4 + s5 Card 1 |
| q6 s1 `Five for Boron` | orbitals (self-contained spin recap) | subshell, $Z$, aufbau principle | q4 + q6 s1 Parts 1–2 |
| q6 s2 `Six for Carbon` | aufbau, spin | Hund's rule | q6 s1 + s2 Card 1 |
| q6 s3 `Writing Oxygen` | orbital diagrams | electron configuration notation | q6 s1–s2 + s3 Card 1 |
| q6 s4 `Potassium's Last` [predict] | config, shell 3 vs 4 | predict 4s vs 3d | q6 s3 + s4 Card 1 |
| q6 s5 `Place the Nineteenth` | prediction, nuclear attraction | $4s$ below $3d$ (`reachView`) | q6 s4 + s5 Parts 1–2 |
| q6 s6 `Scandium's Twenty-First` | $4s < 3d$ | $[\text{Ar}]$ shorthand, filling $3d$ | q6 s5 + s6 Card 1 |
| q6 s7 `A Chloride Ion` | ions (charge recap), aufbau | anion configuration ($\ce{Cl-}$) | q6 s6 + s7 Parts 1–2 |
| q6 s8 `A Sodium Ion` [NEW] | ions, highest shell loses first | cation configuration ($\ce{Na+}$), transition metal $4s$ loss note | q6 s7 + s8 Parts 1–2 |
| q6 s9 `Chromium's Exception` | $[\text{Ar}]$, $4s$/$3d$ close, Hund | half-filled $3d^5$ stability | q6 s6–s8 + s9 Parts 1–2 |
| q6 s10 `Copper's Exception` | chromium pattern | full $3d^{10}$ stability | q6 s9 + s10 Card 1 |
| q7 s1 `Lithium's Three` [predict] | photoelectric effect, shells | predict weakest-light ejection | q2 + q6 + q7 s1 Parts 1–2 |
| q7 s2 `The Weakest Light` | prediction, mole recap | binding energy, `MJ/mol` | q7 s1 + s2 Parts 1–2 + primer `mole` |
| q7 s3 `Name the Specimen` | binding energy | photoelectron spectrum (height = count) | q7 s2 + s3 Parts 1–2 |
| q7 s4 `Oxygen, Fluorine, Neon` | PES, protons | more protons = tighter $1s$ binding | q7 s3 + s4 Card 1 |
| q7 s5 `The Sealed Specimen's Subshells` | PES + subshell order | PES directly maps configuration | q6 + q7 s3–s4 + s5 Card 1 |
| q7 s6 `Counting Outer Electrons` [typed] | shells, binding energy | ionization energy, `kJ/mol`, successive jump | q7 s5 + s6 Parts 1–2 (`successive-ie`) |
| q7 s7 `Group From Ionization Energies` [typed] | successive IE jump | valence electrons & Groups 1, 2, 13, 14 | q7 s6 + s7 Parts 1–2 |
| q8 s1 `Electron Shielding` | shells, config, nuclear pull | shielding, effective nuclear charge | q6–q7 + q8 s1 Parts 1–2 (`shielding-pull`) |
| q8 s2 `Bigger Atoms` [predict] | $Z_{\text{eff}}$, same shell | predict Li vs C size | q8 s1 + s2 Card 1 |
| q8 s3 `Across a Period` | $Z_{\text{eff}}$, prediction | atomic radius (pm), period trend | q8 s2 + s3 Parts 1–2 |
| q8 s4 `Down a Group` | same $Z_{\text{eff}}$, extra shells | group radius trend | q8 s3 + s4 Card 1 |
| q8 s5 `Removing an Electron` | $Z_{\text{eff}}$, radius, IE | IE periodic trend | q7 s6 + q8 s3–s4 + s5 Parts 1–2 |
| q8 s6 `Boron's Dip` | subshells, `reachView` | $2p$ above $2s$ causes Be→B dip | q6 s5 + q8 s5 + s6 Parts 1–2 |
| q8 s7 `Losing an Electron` [NEW] | ions, shells, radius | ionic radius shrinks for cations ($\ce{Na+}$) | q6 s8 + q8 s4–s6 + s7 Parts 1–2 |
| q8 s8 `Adding an Electron` | cation result, repulsion | ionic radius grows for anions ($\ce{Cl-}$) | q8 s7 + s8 Card 1 |
| q8 s9 `Electron Affinity` | $Z_{\text{eff}}$, radius, gaining $e^-$ | electron affinity | q8 s8 + s9 Card 1 |
| q8 s10 `Pull in a Bond` | $Z_{\text{eff}}$, radius | electronegativity | q8 s9 + s10 Card 1 |
| q9 s1 `A Blue Solution` [predict] | white light, visible colors | predict absorbed color | q1 + q9 s1 Card 1 |
| q9 s2 `Complementary Color` | prediction, spectrum strip | complementary color | q9 s1 + s2 Card 1 |
| q9 s3 `Peak Absorbance` | wavelength, complementary | absorbance ($A$), transmittance ($T$) | q9 s2 + s3 Parts 1–2 |
| q9 s4 `Concentration and Absorbance` | peak $A$, mole | concentration (`mmol/L`, `M`), $A \propto c$ | q9 s3 + s4 Parts 1–2 + primer `amount` |
| q9 s5 `Path Length and Absorbance` [NEW] | $A \propto c$ | path length ($b$), Beer-Lambert $A = \varepsilon b c$ | q9 s4 + s5 Parts 1–2 + primer `ratio` |
| q9 s6 `Calibration Line` | $A = \varepsilon b c$, standards | calibration line (worked + reward math) | q9 s5 + s6 Parts 1–3 + worked |
| q9 s7 `What Each Light Does` | EM spectrum | molecular spectroscopy (rotation, vibration, electron) | q1 s4 + q9 s6 + s7 Parts 1–2 |
| q9 s8 `Three Readings` | EM order, unit conversions | classify microwave, IR, UV (`µm`, `cm` → `nm`) | q1 s4 + q9 s7 + s8 Parts 1–2 |
| q10 s1 `A Gap in the Cloud` [opt] | orbitals, $2s$ rings | node (empty shell, pm) | q4 + q10 s1 Parts 1–2 |
| q10 s2 `The Wave Behind the Cloud` [opt] | standing waves | wavefunction ($\psi$), probability density ($\psi^2$) | q10 s1 + s2 Parts 1–2 |
| q10 s3 `Counting Radial Nodes` [opt] | node, $1s/2s/3s$ | radial nodes ($0, 1, 2$) | q10 s2 + s3 Parts 1–2 |
| q10 s4 `Nodes That Are Planes` [opt] | $p/d$ shapes, slice | angular nodes ($0, 1, 2$) | q4 + q10 s3 + s4 Parts 1–2 |
| q10 s5 `All the Nodes` [opt] | radial + angular nodes | total nodes $= n - 1$ ($3d \to 0$ radial) | q10 s3–s4 + s5 Card 1 |
| boss-eater p1–p5 | all core benches | fresh combined checks (`486 nm`, Cs, O, Ne, `7.0 mmol/L`) | q1–q3, q6–q7, q9 |

## 3. Twelve-Fault Tracker

| # | Fault Type | Found | Fixed | Notes |
| --- | --- | --- | --- | --- |
| 1 | Needs something never taught | 18 | 18 | `nm`/`Hz`/`ns`/`µm`/`mm`/`pm`/`J`/`J·s`/`MJ/mol`/`kJ/mol`/`mmol/L`/`M`, `mole`, `solute`, `cuvette`, `chemical bond`, `nucleus`, `spin`/`Z`/`shell` skip-`q5` recap in `q6`, `[Ar]` core, `reachView`, negative energy levels, IR/UV/microwave bounds (`1 mm = 1,000 µm`), `ψ` pronunciation (`"sigh"`), bank Balmer/Born/Coulombic |
| 2 | Facts with no thread | 12 | 12 | Inter-stage & inter-bench bridges across all 11 modules; `q4 s4` links standing waves back to `q3` fixed levels; `q7 s4`/`s6` bridge height→position and PES (`MJ/mol`)→IE (`kJ/mol`); `q8 s7` bridges IE→ionic radius |
| 3 | Rule or formula with no reason | 9 | 9 | $c=\lambda f$, $E=hf$, $KE=E-W$, $4s<3d$, successive IE rise, shielding, $A=\varepsilon b c$ & zero intercept, Cr/Cu repulsion vs. matching spins, energy released on electron gain |
| 4 | Too much on one card | 5 | 5 | `q1 s1`, `q2 s7`, `q5 s2`, `q8 s1`, `q9 s6` split into `briefing.parts` |
| 5 | Idea used once, then dropped | 6 | 6 | Added `q1 s6` ($\lambda=c/f$), `q2 s6` ($E=hf$), `q3 s5` ($5\to 2$, $434\text{ nm}$), `q6 s8` ($\ce{Na+}$), `q8 s7` ($\ce{Na+}$ size), `q9 s5` (path length / Beer-Lambert) |
| 6 | Prediction with nothing to reason from | 8 | 8 | All 8 predict stages replaced filler Hint 3 ("not graded") with reasoning prompts and clear context |
| 7 | Typed number with no example first | 3 | 3 | `q1 s6` ($\lambda=c/f$), `q2 s6` ($E=hf$), and `q9 s6` (calibration line) all have `briefing.worked` + `reward.math`; `q2 s7` worked case normalized to Cs at $7.0 \times 10^{14}\text{ Hz}$ ($4.6 - 3.4 = 1.2 \times 10^{-19}\text{ J}$) |
| 8 | One word, several meanings | 7 | 7 | "row" (subshell vs period), "shots"/"detections"/"exposure" → measurements, "strings" → waves, "pair" vs "same-spin pairs" (`q6 s9`), "ladder" → diagram (`tour-lanternfall`), "spectrometer"/"spectrophotometer", "strength"/"concentration" |
| 9 | Question, action and answer mismatch | 6 | 6 | `q2 s1`, `q4 s6`, `q6 s7–s8`, `q8 s1`, `q9 s4`/`s7–s8`, `boss-eater p3` (`ruleHolds`) & `p4` ("neutral atom") |
| 10 | Card/table/hint/miss/mystery leaks answer | 13 | 13 | `quest-story.js` mysteries (`q2`, `q3`, `q4`), `q2 s4` (removed partial leak & packet telegraph), `q4 s3` H3, `q6 s5`/`s9`/`s10` briefings, `q7 s7` H3 & miss, `q8 s6` briefing, `q9 s5`/`s7`, `q10 s2` briefing & miss, `q10 s5` miss |
| 11 | Unhelpful hints/errors/text/punctuation/visuals | 22+ | 22+ | Broken colons, US English (`canceling`, `color`, `aluminum`, `neighboring`, `picometer`), `−0 (no charge)`, `"beyond AP"` in Tour, missing/awkward Tour entries (`iebars`, `shield`, `reach`, `optics:strip`, `shells:well`), `q9 s5` spectrometer LCD overlap (`cuvette-draw.js`), `q9 s5` `beamView` path scaling (`cuvette-beam.js`), `q2 s6–s7` `"ONE PHOTON"` clip (`optics-surface.js`), `q4 s5` joystick bezel clip (`cloud.js`), `boss-eater p5` plot enlargement, `q7-pes` story beat premature term, bank LaTeX |
| 12 | Wrong or misleading chemistry | 4 | 4 | `q6 s9` Cr/Cu wording, `q8 s8` claiming cations shrink without testing one, `q8 s1` "each blocks 1" overstatement, `q7-pes#b2` `eV`→`MJ/mol` / `q3-lines` debrief "ring model" |

**Feedback items (`docs/feedback-12-29.md`):**
- Addressed all Lanternfall-relevant classes: causal bridges, plain-word glosses with interactive primers (`NEEDS` in `glossary/lanternfall.js`), prediction framing with real reasoning Hint 3s, discovery-led briefings without spoilers, consistent US English, and visual layout checks on new/edited stages.

## 4. Progress Checklist

- [x] Read docs, unit02 extract, layout text, glossary, bank, story, verify scripts
- [x] Create `docs/plans/teach-unit02.md`
- [x] Step 2: Update Lanternfall-only kits (`optics.js`, `optics-draw.js`, `optics-surface.js`, `cloud.js`, `cloud-draw.js`, `cuvette-draw.js`, `cuvette-beam.js`) and `tour-lanternfall.js`
- [x] Step 3a: Rewrite `q1-wave.js`, `q2-photon.js`, `q3-lines.js`, `q4-cloud.js`, `q5-numbers.js`
- [x] Step 3b: Rewrite `q6-filling.js`, `q7-pes.js`, `q8-trends.js`, `q9-absorb.js`, `q10-wavefunctions.js`, `boss-eater.js`
- [x] Step 4: Update `unit02-quantum.js`, `glossary/lanternfall.js`, `quest-story.js`, `bank/unit02.json`, `PRODUCT.md`, and verify scripts (`verify-lanternfall-learn.mjs`, `tools/lib/lanternfall/*.mjs`, `verify-lanternfall-why.mjs`, `verify-visuals.mjs`)
- [x] Step 5: Beginner verification pass with 4 fresh subagents + 1 re-check subagent and all real stumbles fixed
- [x] Step 6: Screenshot changed stages (`tools/bench-shots.mjs`), inspect PNGs, fix clipping (`optics-surface.js`, `cloud.js`), update `tools/layout-fill.json` (75 stages), run final checks (`npm run verify`, `npm run build`)

## 5. Verification & Visual Notes

- **Targeted verifiers passing:** `verify:concepts`, `verify:math` (8,494 expressions), `verify:mathx`, `verify:story`, `verify:words` (739 stages), `verify:visuals` (`all pictures stand`), `verify:lanternfall` (`LANTERNFALL OK`), `verify:table` (`TABLETOP OK`), `verify:choice` (185 stages), `verify:learn` (`LEARN TRACK OK`).
- **Out-of-scope verifier delta:** `verify:docs` reports `PRODUCT.md` `stages=1146` vs registry `1149` (pre-existing +3 from another session's uncommitted `unit03` edits; `unit03` left untouched).
- **Visual inspection (`tools/bench-shots.mjs` at 1440×900, 3D On):** Inspected `q1-wave:6`, `q2-photon:6,7`, `q3-lines:5`, `q4-cloud:5`, `q6-filling:8`, `q8-trends:1,7,8`, `q9-absorb:5,6`, `boss-eater:5`. Fixed `"ONE PHOTON"` clip on `q2-photon:6,7` and joystick bezel clip on `q4-cloud:5`; re-shot and confirmed clean. Remaining pre-existing shared-3D observations noted for the owner: 3D perspective left brass rail overlap on `n = 1..6` / `top` labels on `q3-lines:5`, `q8-trends:1` `Inner electrons shielding 0` knob close to left edge/label, and `q8-trends:7` seated `SODIUM` card partially covering `Radius meter` title.

# Teaching Overhaul Plan: Unit 03 — Ligar (Bonding)

Plan following `docs/prompts/teach-world.md`. Live tracker updated as work progresses.

## 1. Chain of Ideas (Before → After)

### Before
- **q1-joins** (6 stages): `s1` lacks a briefing bridging from atom structure and has filler Hints 1 & 3 ("Read all three predictions...", "Predictions are never graded..."); `s2` doesn't define pm or potential-energy zero; `s3` jumps to outer-shell rings without briefly explaining shells/valence; `s4` packs ionic/covalent + electronegativity into two cards; `s5` and `s6` lack clear bridges; `DEBRIEF` mentions "full s and p subshells" before orbitals are ever introduced.
- **q2-lattice** (8 stages): `s1` lacks briefing and has filler predict hints; `s2` asks to sort 4 solids (`IONIC SOLID`, `MOLECULAR SOLID`, `METAL`, `NETWORK SOLID`) before `s3` defines them; `s4` hints leak the tray mapping; `s5` has a wide empty left margin (`bounds: 138x74`, `fill: 31%`), British `grey`/error messaging, and misses explain the cause; `s6` prints `Block c` lowercase; `s7` and `s8` miss messages leak reasoning/answers.
- **q3-distance** (5 stages): `s1` lacks bridge from Bench 1 H–H curve; `s2` lacks briefing and has filler predict hints; `s3` lacks explicit definition of bond order before naming it in reward; no stage shows atom size affecting bond length at the same bond order (even though bank `q3-distance#1` asks about H–H vs Cl–Cl!); `s4` and `s5` use British `centres`; `s5` lacks `reward.math` showing Coulomb ratios.
- **q4-dots** (10 stages): `s1`–`s4` lack bridges connecting back to Benches 1–3; `s2` mentions periodic table columns without glossing periodic table; `s5` has filler predict hints; `s7` asks which atom bonds to both without explaining why H and F make only 1 bond; no stage builds a polyatomic ion (`NH4+`) adjusting the electron budget for ion charge (even though bank `q4-dots#2`, `q4-dots#b1`, and `q4-dots#w` ask about it!); `s10` uses "row 3" while `s9` says "row 3" without glossing period.
- **q5-resonance** (8 stages): `s1` lacks bridge and uses broken colon + filler predict hints; `s3` doesn't clarify that ozone is a static average, not flipping back and forth; `s5` lacks briefing and `reward.math`; `s6` miss message leaks the other structure's formal charges; `s7` doesn't bridge from `q4-dots` polyatomic ions or explain why negative formal charge sits on the more electronegative atom.
- **q6-shape** (11 stages): `s1` doesn't state that single/double/triple bonds each count as 1 electron domain; skips building **3 domains** (goes straight from 2 to predict 4, naming trigonal planar in a briefing!); `s3` and `s4` are duplicate 4-domain stages (`Leaving the Plane` and `Methane` both ask for 109.5°); `s5` doesn't explain why lone pairs repel harder than bonding pairs; `s11` lacks a worked example and `reward.math`.
- **q7-polarity** (5 stages): `s1` doesn't bridge from Bench 1 electronegativity or explain the shared-pair dots; `s2` miss message tells the player to rotate negative end to + plate; `s3` has broken colon and filler predict hints; `s4` doesn't explicitly connect back to Bench 6's 3D shapes; `s5` could define debye and full-transfer dipole more clearly.
- **q8-hybrid** (9 stages): Stages are **out of causal order** (`s3` sp³ → `s4` ethene σ/π → `s5` twist predict → `s6` twist → `s7` HCN π count → `s8` BF₃ sp² → `s9` CO₂ sp), teaching ethene's sp² orbitals before `BF3` introduces sp², and HCN's sp triple bond before `CO2` introduces sp! Predict stages have filler hints; `s2` prompt is an imperative instead of a question; `s1` doesn't explain 2s/2p shapes clearly enough before carbon's electrons.
- **q9-orbitals** (7 stages): `s1` lacks briefing and has filler predict hints; `s3`–`s5` need stronger links back to Bench 8; `s7` doesn't explain *why* electrons avoid pairing in equal-energy orbitals; `B2` is tested by magnet in `s2` and asked about in bank `q9-orbitals#4`, yet no stage lets the student fill `B2` to discover the `π2p` below `σ2p` order.
- **boss-warden** (5 phases): Phases 2–5 lack 1-sentence briefings; Phase 5 uses `paramagnetic` without glossing it for players who skipped optional `q9-orbitals`.
- **Kits, Tour, Glossary, Story & Bank**: `tour-ligar.js` says "Drag an Electron pair..." even on completed read-only slates, says "Drag a salt card onto the hotplate..." on `q3-distance` s6 (no hotplate), and uses "Pauling's estimate" / `centre` / missing leading space on `domain:mol`; `bonds.js` paints `centres`; `glossary/ligar.js` `NEEDS` maps `q3-distance:1` to `amount` (molarity!) instead of `mole`; `unit03.json` uses British spellings, plain-text formulas, untaught `cation`/`anion` in `q1-joins#4`, untaught formal charge in `q4-dots#w` step 5, and unglossed `cis`/`trans` in `q8-hybrid#5`.

### After (Every link connected by **because** or **so**) — 77 stages across 10 benches
1. **Chemical Bonds (`q1-joins`, 6 stages):** Opposite charges attract and like charges repel → two H atoms settle at the potential-energy minimum (**chemical bond**) → atoms with full outer shells do not bond → **electronegativity** difference splits bonds into electron transfer (**ionic bond** between ions) vs sharing (**covalent bond**) → electron counts fix ionic ratios ($\ce{MgCl2}$) and covalent single, double, and triple sharing.
2. **Lattices and Alloys (`q2-lattice`, 8 stages):** Billions of bonds build four solid structures (**molecular solid**, **ionic solid**, **metal**, **covalent network solid**) → electric current requires free-moving charges, **so** metals **conduct** cold, ionic solids conduct only when molten, and molecular/network solids never conduct → melting breaks whatever holds neighbors together (weak intermolecular forces vs strong ionic/metallic/covalent-network bonds), **so** melting points vary widely → sliding an ionic **lattice** aligns like charges so salt is **brittle**, whereas metal rows slide easily until foreign atoms in an **alloy** (**substitutional** or **interstitial**) block them.
3. **Bond Energy (`q3-distance`, 6 stages):** Energy curves quantify **bond length** (minimum position) and **bond energy** (depth below zero, in $\text{kJ/mol}$) → higher **bond order** (more shared pairs) pulls carbon atoms closer and deeper → at the same bond order, smaller atoms (fewer shells) also form shorter, stronger single bonds ($\ce{H-H}$ vs $\ce{H-Cl}$ vs $\ce{Cl-Cl}$, new s4) → for ionic solids, **Coulomb's law** ($\propto \frac{|q_1 q_2|}{r}$) governs **lattice energy** and melting point from ion charges and center-to-center distance.
4. **Lewis Structures (`q4-dots`, 11 stages):** Outer-shell (**valence**) electrons follow periodic-table columns → summing valence electrons across a molecule gives the budget for a **Lewis structure** of bonds and **lone pairs** ($\ce{H2O}$) → when single bonds leave an atom short, neighbors share extra pairs ($\ce{CO2}$) → the atom needing the most bonds sits in the middle as the **central atom** ($\ce{HOF}$) → ion charge adjusts the electron budget ($\ce{NH4+}$, new s8) → octet exceptions: **incomplete octet** ($\ce{BF3}$), **expanded octet** in period 3+ ($\ce{SF4}$), and odd-electron **free radicals** ($\ce{NO}$).
5. **Resonance (`q5-resonance`, 8 stages):** Real ozone's two bonds measure equal ($128\text{ pm}$), **so** one Lewis structure is not enough → ozone has two equivalent **resonance structures** and the real molecule is their static average (**resonance hybrid**) → when candidate structures differ, **formal charge** compares brought vs assigned electrons ($\ce{CO}$, $\ce{O3}$) → formal charges closest to zero ($\ce{CO2}$) and negative formal charge on the more electronegative atom ($\ce{SCN-}$) select the most stable structure → equivalent resonance spreads shared pairs evenly, giving fractional bond order ($\ce{NO3-}$, $\frac{4}{3}$).
6. **Molecular Shape (`q6-shape`, 11 stages):** Flat Lewis structures become 3D shapes **because** negative **electron domains** (each bond—single, double, or triple—or lone pair = 1 domain) repel → 2 domains = **linear** ($180^\circ$) and 3 domains = **trigonal planar** ($120^\circ$, new s2 replacing duplicate 4-domain stage) both lie flat → 4 domains leave the plane into 3D **tetrahedral** ($109.5^\circ$, $\ce{CH4}$, **VSEPR**) → wider lone pairs repel harder, narrowing bond angles to **trigonal pyramidal** ($\ce{NH3}$, $107^\circ$) and **bent** ($\ce{H2O}$, $104.5^\circ$) → expanded octets give 6 domains (**octahedral** $90^\circ$, **square planar** $90^\circ$) and 5 domains (**trigonal bipyramidal** $120^\circ/90^\circ$, linear $180^\circ$ with 3 equatorial lone pairs) → counting domains from Lewis valence electrons predicts shape ($\ce{SF4}$, 5 domains, seesaw).
7. **Polarity (`q7-polarity`, 5 stages):** Electronegativity differences create a continuous spectrum from equal sharing to unequal sharing to transfer → unequal sharing produces **partial charges** ($\delta^+, \delta^-$) and a bond **dipole** that aligns in an electric field ($\ce{HCl}$) → whole-molecule polarity depends on 3D shape from Bench 6: symmetric bond dipoles cancel ($\ce{CO2}$, $\ce{CCl4}$ **nonpolar**) while asymmetric ones add ($\ce{H2O}$, $\ce{NH3}$, $\ce{CHCl3}$ **polar**) → comparing measured dipole to full-transfer dipole quantifies **percent ionic character** ($\ce{HCl}$, $18\%$).
8. **Hybridization (`q8-hybrid`, 9 stages — reordered):** Carbon's unmixed $2s$ and $2p$ orbitals form only 2 bonds at $90^\circ$, contradicting tetrahedral $\ce{CH4}$ → mixing $n$ atomic orbitals produces $n$ identical **hybrid orbitals** matching VSEPR domains: $sp^3$ (4 domains, $\ce{CH4}$), $sp^2$ (3 domains + 1 leftover $p$, $\ce{BF3}$), $sp$ (2 domains + 2 leftover $p$, $\ce{CO2}$) → in ethene ($\ce{C2H4}$), $sp^2$ hybrids overlap head-on (**sigma bond**) while leftover $p$ orbitals overlap side-by-side (**pi bond**) → single sigma bonds rotate freely while double bonds lock because twisting breaks pi overlap → triple bonds ($\ce{H-C#N}$, $sp$ carbon) have 1 sigma and 2 pi bonds.
9. **Molecular Orbitals (`q9-orbitals`, 8 stages):** $\ce{O2}$ and $\ce{B2}$ are attracted to a magnet (**paramagnetic**), proving unpaired electrons that Lewis structures miss → atomic orbitals act as waves with $+$ and $-$ signs that combine into **molecular orbitals**: same signs add between nuclei and lower energy (**bonding**, $\sigma$), opposite signs cancel at a **node** and raise energy (**antibonding**, $\sigma^*$), and side-by-side $p$ orbitals form $\pi$/$\pi^*$ → filling levels gives bond order $\frac{\text{bonding } e^- - \text{antibonding } e^-}{2}$ ($\ce{He2} = 0$) → electron repulsion puts one electron in each equal-energy orbital before pairing, giving 2 unpaired electrons in $\ce{O2}$ ($\pi^*_{2p}$) and 2 unpaired electrons in $\ce{B2}$ ($\pi_{2p}$ below $\sigma_{2p}$, new s8).
10. **Basalt Warden (`boss-warden`, 5 phases):** Combines lattice energy ($\ce{MgO}$), Lewis triple bonding ($\ce{HCN}$), 3D VSEPR bond angle ($\ce{NH3}$, $107^\circ$), molecular polarity ($\ce{CO2}$/$\ce{BF3}$/$\ce{NH3}$), and paramagnetism ($\ce{O2}$).

## 2. Stage-by-Stage Student-Knowledge Table (Target Design — 77 Stages)

| Bench / Stage | Uses | Teaches | Where Taught |
| --- | --- | --- | --- |
| q1 s1 `Two of the Same` [predict] | atoms, +/− charges | predict H–H encounter | q1 s1 Card 1–2 |
| q1 s2 `What Holds Two Atoms` | attraction/repulsion, curve | bond length (pm), chemical bond | q1 s1 + s2 Card 1–3 |
| q1 s3 `Press Them Together` | shells, bond | full outer shell rule (2 or 8) | q1 s2 + s3 Card 1–2 (`shells-fill`) |
| q1 s4 `Where the Electron Went` | outer shells, ions | electronegativity, ionic vs covalent bond | q1 s3 + s4 Card 1–3 (`ionic-covalent`) |
| q1 s5 `How Many It Takes` | ionic transfer, full shell | electron count fixes ratio ($\ce{MgCl2}$) | q1 s4 + s5 Card 1–2 |
| q1 s6 `Multiple Bonds` | covalent sharing | single, double, triple bonds | q1 s4–s5 + s6 Card 1–2 |
| q2 s1 `Salt and the Lamp` [predict] | ionic bonds, charged ions | predict solid salt conduction | q1 s4 + q2 s1 Card 1–2 |
| q2 s2 `Wire Each Block` | charges, molten | conduct; 4 solid types | q2 s1 + s2 Card 1–3 (`four-solids`) |
| q2 s3 `Heat All Four` | 4 solid types, heat | melting point order | q2 s2 + s3 Card 1–2 |
| q2 s4 `What Breaks When It Melts` | melting point, bonds | intermolecular forces vs bonds | q2 s3 + s4 Card 1–2 (`imf-bond`) |
| q2 s5 `Slide a Layer` | ionic solid, repulsion | lattice, why salt is brittle | q2 s3–s4 + s5 Card 1–2 |
| q2 s6 `Solid at 900 °C` | conduct, melting point | applying 4 solid types (network) | q2 s2–s4 + s6 Card 1 |
| q2 s7 `Hammer the Metals` | metal rows, electrons | alloy (blocks row sliding) | q2 s2, s5 + s7 Card 1–2 |
| q2 s8 `Where the Atoms Go` | alloy, atom size | substitutional vs interstitial | q2 s7 + s8 Card 1–2 |
| q3 s1 `Pulling Apart` | energy curve, mole | bond energy ($\text{kJ/mol}$), bond length | q1 s2 + q3 s1 Card 1–2 + primer `mole` |
| q3 s2 `More Pairs` [predict] | single/double/triple | predict C–C bond length order | q1 s6 + q3 s1 + s2 Card 1 |
| q3 s3 `Three Curves` | energy curve, bond order | bond order vs length & energy | q3 s1–s2 + s3 Card 1–2 |
| q3 s4 `Atom Size and Bond Length` [NEW] | bond order 1, shells | smaller atoms → shorter/stronger bonds | q1 s3 + q3 s3 + s4 Card 1–2 |
| q3 s5 `Ionic Lattice Energy` | ionic lattice, melting point | lattice energy, Coulomb's law | q2 s3, s5 + q3 s4 + s5 Card 1–3 (`coulomb-pull`) |
| q3 s6 `A Salt Not Yet Heated` | ion charges, centers (pm) | ranking by $\frac{\|q_1 q_2\|}{r}$ | q3 s5 + s6 Card 1 + `reward.math` |
| q4 s1 `The Outer Shell` | shells | valence electrons | q1 s3 + q4 s1 Card 1 |
| q4 s2 `Read the Column` | valence electrons | periodic table columns → valence count | q4 s1 + s2 Card 1–2 |
| q4 s3 `Water's Electrons` | valence count | summing valence electrons in a molecule | q4 s2 + s3 Card 1 |
| q4 s4 `Bonds and Lone Pairs` | shared pair, sum | Lewis structure, lone pair, octet | q4 s3 + s4 Card 1–4 |
| q4 s5 `Carbon Dioxide` [predict] | octet, 16 valence e⁻ | predict double bonds in $\ce{CO2}$ | q4 s4 + s5 Card 1 |
| q4 s6 `More Than One Pair` | Lewis structure, lone pairs | sharing lone pairs → double bonds | q4 s4–s5 + s6 Card 1–2 |
| q4 s7 `The Middle` | bonds needed to fill shell | central atom ($\ce{HOF}$) | q4 s4–s6 + s7 Card 1–2 |
| q4 s8 `Charged Ions` [NEW] | ion charge, valence sum | polyatomic ion budget ($\ce{NH4+}$, worked $\ce{OH-}$) | q1 s4 + q4 s3–s7 + s8 Card 1–2 + worked |
| q4 s9 `Fewer Than Eight` | electronegativity, F=1 bond | incomplete octet ($\ce{BF3}$) | q1 s4 + q4 s6–s8 + s9 Card 1–2 |
| q4 s10 `More Than Eight` | period (row) 3+ | expanded octet ($\ce{SF4}$) | q4 s2, s9 + s10 Card 1–2 |
| q4 s11 `One Left Over` | odd electron count, EN | free radical ($\ce{NO}$) | q4 s4–s10 + s11 Card 1–2 |
| q5 s1 `Drawn Two Ways` [predict] | bond length vs order, Lewis | predict $\ce{O3}$ bond lengths | q3 s3 + q4 s6 + q5 s1 Card 1 |
| q5 s2 `Same Length` | length meter, $\ce{O3}$ | one drawing cannot match $\ce{O3}$ | q5 s1 + s2 Card 1–2 |
| q5 s3 `Both Ways` | Lewis structures | resonance structures, resonance hybrid | q5 s2 + s3 Card 1–2 |
| q5 s4 `Formal Charge` | valence vs assigned e⁻ | formal charge (worked $\ce{H2O}$ → $\ce{CO}$) | q4 s1–s6 + q5 s4 Card 1–2 + worked |
| q5 s5 `Do the Count` | formal charge | counting $\ce{O3}$ middle O (+1) | q5 s4 + s5 Card 1 + `reward.math` |
| q5 s6 `Two Structures` | formal charge | closest to 0 is most stable ($\ce{CO2}$) | q5 s4–s5 + s6 Card 1–2 |
| q5 s7 `Where the Minus Goes` | ion charge, EN, formal charge | minus on most EN atom ($\ce{SCN-}$) | q1 s4 + q4 s8 + q5 s6 + s7 Card 1–2 |
| q5 s8 `A Bond Order Between` | resonance hybrid, bond order | fractional bond order (worked $\ce{O3}$ → $\ce{NO3-}$) | q3 s3 + q5 s3 + s8 Card 1–2 + worked |
| q6 s1 `Two Domains` | Lewis, repulsion | electron domain, linear ($180^\circ$), bond angle | q4 s4 + q6 s1 Card 1–2 |
| q6 s2 `Three Domains` [NEW] | electron domain, repulsion | trigonal planar ($120^\circ$, $\ce{BF3}$) | q6 s1 + s2 Card 1 |
| q6 s3 `Four Domains` [predict] | linear, trigonal planar | predict 3D vs flat cross | q6 s1–s2 + s3 Card 1 |
| q6 s4 `Methane` [merged s3+s4] | prediction, 4 domains | tetrahedral ($109.5^\circ$), VSEPR ($\ce{CH4}$) | q6 s3 + s4 Card 1 |
| q6 s5 `A Lone Pair` | 4 domains, lone pair | trigonal pyramidal ($107^\circ$, $\ce{NH3}$) | q6 s4 + s5 Card 1–2 |
| q6 s6 `Two Lone Pairs` | lone-pair repulsion | bent ($104.5^\circ$, $\ce{H2O}$) | q6 s5 + s6 Card 1 |
| q6 s7 `Six Domains` | expanded octets | octahedral ($90^\circ$, $\ce{SF6}$) | q4 s10 + q6 s4 + s7 Card 1 |
| q6 s8 `Four Bonds, Two Lone Pairs` | 6 domains, lone pairs | square planar ($90^\circ$, $\ce{XeF4}$) | q6 s5, s7 + s8 Card 1 |
| q6 s9 `Five Domains` | 6 domains, axial/equatorial | trigonal bipyramidal ($120^\circ/90^\circ$, $\ce{PCl5}$) | q6 s7–s8 + s9 Card 1 |
| q6 s10 `Two Bonds, Three Lone Pairs` | 5 domains, lone pairs | linear ($180^\circ$, $\ce{XeF2}$) | q6 s9 + s10 Card 1 |
| q6 s11 `Count the Domains` | valence e⁻, lone pairs | domain counting (worked $\ce{NH3}$ → $\ce{SF4}$) | q4 s10 + q6 s1–s10 + s11 Card 1–2 + worked |
| q7 s1 `How Evenly Is It Shared` | electronegativity | spectrum: nonpolar → polar → ionic | q1 s4 + q7 s1 Card 1–2 |
| q7 s2 `Which End` | unequal sharing, +/− plates | partial charges ($\delta^+/\delta^-$), polar bond, dipole | q7 s1 + s2 Card 1–2 (`dipole-line`) |
| q7 s3 `Two Bond Dipoles` [predict] | bond dipole, linear shape | predict $\ce{CO2}$ in electric field | q6 s1 + q7 s2 + s3 Card 1 |
| q7 s4 `Five Molecules` | 3D shapes, dipoles | polar vs nonpolar molecules | q6 s4–s6 + q7 s3 + s4 Card 1–2 |
| q7 s5 `How Ionic Is It` | dipole (D), ratio | percent ionic character (worked $\ce{HF}$ → $\ce{HCl}$) | q7 s1–s2 + s5 Card 1–2 + worked + primer `ratio` |
| q8 s1 `Carbon as It Stands` [predict] | s/p orbitals, $\ce{CH4}$ 109.5° | predict unmixed C bonds | q6 s4 + q8 s1 Card 1–2 (`orbital-shapes`) |
| q8 s2 `The Puzzle` | unpaired e⁻ overlap | unmixed C forms only 2 bonds at $90^\circ$ | q8 s1 + s2 Card 1 |
| q8 s3 `Four Hybrids` | 4 domains, orbital mixing | hybrid orbitals, $sp^3$ ($\ce{CH4}$) | q6 s4 + q8 s2 + s3 Card 1–2 |
| q8 s4 `Three Hybrids` [moved s8] | 3 domains, orbital mixing | $sp^2$ + 1 leftover $p$ ($\ce{BF3}$) | q6 s2 + q8 s3 + s4 Card 1 |
| q8 s5 `Two Hybrids` [moved s9] | 2 domains, orbital mixing | $sp$ + 2 leftover $p$ ($\ce{CO2}$) | q6 s1 + q8 s4 + s5 Card 1 |
| q8 s6 `The Second Bond` [moved s4] | $sp^2$ + leftover $p$ | sigma ($\sigma$) and pi ($\pi$) bonds ($\ce{C2H4}$) | q8 s4 + s6 Card 1–2 |
| q8 s7 `Which Bond Turns` [predict, moved s5] | $\sigma$ vs $\pi$ overlap | predict bond rotation | q8 s6 + s7 Card 1 |
| q8 s8 `Twisting` [moved s6] | $\sigma$ vs $\pi$ overlap | single rotates, double locks | q8 s7 + s8 Card 1 |
| q8 s9 `Counting Pi Bonds` [moved s7] | $sp$, $\sigma$ & $\pi$ | counting $\pi$ in $\ce{H-C#N}$ | q8 s5–s6 + s9 Card 1 |
| q9 s1 `A Magnet and a Gas` [predict] | $\ce{O2}$ Lewis (all paired) | predict $\ce{O2}$ magnetism | q4 s6 + q9 s1 Card 1–2 |
| q9 s2 `Four Gases` | unpaired e⁻, magnet | paramagnetic ($\ce{O2}$, $\ce{B2}$) | q9 s1 + s2 Card 1 |
| q9 s3 `Two Orbitals Add` | wave sign (+/−) | molecular orbital, bonding orbital ($\sigma$) | q9 s2 + s3 Card 1–2 |
| q9 s4 `Two Orbitals Cancel` | opposite wave signs | antibonding orbital ($\sigma^*$), node | q9 s3 + s4 Card 1 |
| q9 s5 `Side by Side` | p orbital lobes | $\pi$ vs $\sigma$ molecular orbitals | q8 s6 + q9 s3–s4 + s5 Card 1 |
| q9 s6 `Filling the Levels` | $\sigma$/$\sigma^*$, filling order | MO bond order (worked $\ce{H2}$ → $\ce{He2}$) | q3 s3 + q9 s3–s5 + s6 Card 1–2 + worked |
| q9 s7 `Oxygen's Last Two` | 2p MO levels, repulsion | $\ce{O2}$ unpaired in $\pi^*_{2p}$ | q9 s2, s6 + s7 Card 1–2 |
| q9 s8 `Boron's Six Electrons` [NEW] | $\pi_{2p}$ below $\sigma_{2p}$ | $\ce{B2}$ unpaired in $\pi_{2p}$, bond order 1 | q9 s2, s7 + s8 Card 1–2 |
| boss-warden p1–p5 | all unit03 benches | combined fresh cases (with p5 recap) | q1–q9 |

## 3. Twelve-Fault Tracker

| # | Fault Type | Found | Fixed | Notes |
| --- | --- | --- | --- | --- |
| 1 | Needs something never taught | 0 | 0 | Updating as edits land |
| 2 | Facts with no thread | 0 | 0 | Updating as edits land |
| 3 | Rule or formula with no reason | 0 | 0 | Updating as edits land |
| 4 | Too much on one card | 0 | 0 | Updating as edits land |
| 5 | Idea used once, then dropped | 0 | 0 | Updating as edits land |
| 6 | Prediction with nothing to reason from | 0 | 0 | Updating as edits land |
| 7 | Typed number with no example first | 0 | 0 | Updating as edits land |
| 8 | One word, several meanings | 0 | 0 | Updating as edits land |
| 9 | Question, action and answer mismatch | 0 | 0 | Updating as edits land |
| 10 | Card/table gives answer away or only asks reading | 0 | 0 | Updating as edits land |
| 11 | Unhelpful hints/errors/text/LaTeX | 0 | 0 | Updating as edits land |
| 12 | Wrong or misleading chemistry | 0 | 0 | Updating as edits land |

## 4. Progress Checklist

- [x] Read docs, extract unit03 text & layout, read all 10 quest files, glossary, story, bank, and verify scripts
- [x] Step 1: Create `docs/plans/teach-unit03.md`
- [ ] Step 2: Fix `tour-ligar.js`, `bonds.js`, `lewis.js`
- [ ] Step 3a: Rewrite `q1-joins`, `q2-lattice`, `q3-distance`
- [ ] Step 3b: Rewrite `q4-dots`, `q5-resonance`, `q6-shape`
- [ ] Step 3c: Rewrite `q7-polarity`, `q8-hybrid`, `q9-orbitals`, `boss-warden`
- [ ] Step 4: Update `unit03-bonding.js`, `glossary/ligar.js`, `quest-story.js`, `stage-story.js`, `bank/unit03.json`, `verify-visuals.mjs`, `verify-learn.mjs`
- [ ] Step 5: Beginner verification pass (3 fresh subagents) and fix any stumbles
- [ ] Step 6: Screenshots, layout report, targeted checks, `npm run verify`, `npm run build`

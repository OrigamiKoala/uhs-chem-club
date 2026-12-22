# Bench Cleanup Plan — `unit12` (Lodestone)

Baseline audit from `node tools/bench-layout-report.mjs unit12 --text` and headless 3D On screenshots (`before-a.png`, `before-b.png`).

## Kit-level text to strip (`src/learn/table/kits/lode*.js`)

1. **Generic instrument titles (`lode-draw.js` `title()`):** Hide `LODE_GENERIC_TITLES` unless `props.showLabel`: `'Ladder'`, `'Atom'`, `'Atom and its ions'`, `'Lamp, sample and prism'`, `'Color wheel'`, `'d electrons and the light'`, `'Magnet balance'`, `'Fill Lowest'`, `'Test arrangements'`, `'Neighboring ions'`, `'Rotating a square'`, `'Two metal ions in water'`, `'Energy ladder'`, `'d orbitals split by six ligands'`.
2. **Empty-holder placeholders:**
   - `lode-shell.js`: remove `'Place a metal card on the square at left'`
   - `lode-light.js`: remove `'Put a sample in the holder'`, `'Place a vial on the magnet balance'`, `'Place a vial in the holder at left'`
   - `lode-lens.js`: remove `'No sample'`
   - `lode-magnet.js`: remove `'Load a vial'`
3. **How-to / explanatory plate strings:**
   - `lode-shell.js`: remove `'Press "Remove an Electron"'` and `'Tap your choice'`; show `'inner shell'` only when `p.n > 1`; shorten `'Electrons: 0 of 5'` → `'0 of 5'` and `'Iron: charge 0'` → `'Charge: 0'` (element name is already the title).
   - `lode-cplx.js`: remove `'Arrows: each ligand\'s push from the other five'` (move to `lode-tour.js`); remove static `'Model B against model A'` header in `paintMatch` (button already says `'Turn B to Fit A'`).
   - `lode-light.js`: remove `'white lamp'`, `'white light through the sample'`, `'Press "Fill Lowest"'`; shorten `'Photon energy by color'` → `'Photon energy'`.
   - `lode-magnet.js`: remove `'Press "Switch On"'`.
   - `lode-lead.js`: remove `'Iron\'s electrons going in, in order'` subtitle in `fill-fe`.
4. **Redundant slot labels in quests:** Replace `'Answer: drum metal'` → `'Drum metal'`, `'Answer: sealed metal'` → `'Sealed metal'`, `'Answer: wider gap'` → `'Wider gap'`, `'Answer: pulled'` → `'Pulled'`, `'Answer: sealed drum'` → `'Sealed drum'`, `'Answer: highest state'` → `'Highest state'`, `'Answer: pulled harder'` → `'Pulled harder'` (since empty `answer` slots already print `'Answer'`).

## Stage-by-stage audit (44 stages)

### `q1-dblock` (6 stages)
- **s1** (score 59%, fill 68%, screen 88%, ok, 10 words): Shorten `'Electrons: 0 of 5'` → `'0 of 5'`; enlarge ladder to `112x64` in `122x72`.
- **s2** (score 59%, fill 68%, screen 88%, ok, 8 words): Shorten `'Electrons: 0 of 8'` → `'0 of 8'`; enlarge ladder to `112x64` in `122x72`.
- **s3** (score 37%, fill 53%, screen 70%, too wide, 34 words): Remove `"Iron's electrons going in, in order"`; enlarge `lead` to `112x48` centered on top, pack hidden choice cards + slot neatly underneath in `122x74`.
- **s4** (score 66%, fill 76%, screen 88%, ok, 11 words): Shorten title `'Iron, losing electrons'` → `'Iron'` and readout `'Charge: 0'`; enlarge ladder to `112x64` in `122x72`.
- **s5** (score 66%, fill 76%, screen 88%, ok, 9 words): Shorten title `'Cobalt, losing electrons'` → `'Cobalt'` and readout `'Charge: 0'`; enlarge ladder to `112x64` in `122x72`.
- **s6** (score 42%, fill 51%, screen 84%, too wide, 32 words): Hide `'Ladder'`, remove placeholder, rename `'Answer: drum metal'` → `'Drum metal'`; re-lay out in `126x76` with larger ladder (`80x50`) on right, drum plaque + answer slot aligned on left, 4 metal cards in a neat row across top/bottom.

### `q2-charges` (6 stages)
- **s1** (score 50%, fill 67%, screen 75%, too wide, 16 words): Remove `'Press "Remove an Electron"'`; enlarge strip to `112x64` in `122x72`.
- **s2** (score 50%, fill 67%, screen 75%, too wide, 16 words): Remove `'Press "Remove an Electron"'`; enlarge strip to `112x64` in `122x72`.
- **s3** (score 37%, fill 53%, screen 70%, too wide, 39 words): Hide `'Neighboring ions'`; enlarge `lead` to `112x48` on top, pack hidden choice cards + slot cleanly below in `122x74`.
- **s4** (score 45%, fill 64%, screen 70%, too wide, 39 words): Remove `'Press "Remove an Electron"'` (×2) and `'inner shell'` (×2, unused here); shorten titles to `'Mn²⁺'` / `'Fe²⁺'`; enlarge both strips to `60x54` side by side with `lchoice` centered below in `130x76`.
- **s5** (score 51%, fill 63%, screen 80%, too wide, 25 words): Hide `'Atom and its ions'`, remove placeholder; re-lay out in `128x76` with larger ladder (`104x46`) + load slot on left, 4 cards + 2 trays neatly aligned in one row.
- **s6** (score 54%, fill 69%, screen 78%, too wide, 34 words): Hide `'Atom'`, remove placeholders, rename `'Answer: sealed metal'` → `'Sealed metal'`; re-lay out in `130x76` with `strip` (`60x48`) + `ladder` (`62x48`) side by side and cards + load slot + answer slot aligned in one row.

### `q3-complex` (8 stages)
- **s1** (score 46%, fill 65%, screen 70%, too wide, 30 words): `150x64` too wide; enlarge `beaker` (`114x48`) on top and `lchoice` (`114x22` list or side-by-side in `132x76`) so shape is `ok` and fill ≥75%.
- **s2** (score 37%, fill 53%, screen 70%, too wide, 21 words): Enlarge `lead` (`112x48`) on top, pack hidden choice cards + slot neatly below in `122x74`.
- **s3** (score 46%, fill 65%, screen 70%, too wide, 28 words): `150x64` too wide; stack `cplx` (`114x48`) over `lchoice` (`114x22`) or compact side-by-side in `132x76`.
- **s4** (score 65%, fill 69%, screen 94%, ok, 10 words): Enlarge `cplx` to `112x64` in `122x72`.
- **s5** (score 65%, fill 69%, screen 94%, ok, 11 words): Enlarge `cplx` to `112x64` in `122x72`.
- **s6** (score 65%, fill 69%, screen 94%, ok, 11 words): Enlarge `cplx` to `112x64` in `122x72`.
- **s7** (score 65%, fill 69%, screen 94%, ok, 8 words): Enlarge `cplx` to `112x64` in `122x72`.
- **s8** (score 41%, fill 58%, screen 70%, too wide, 35 words): `150x64` too wide with floating plaque; enlarge `cplx` (`84x64`) on left + `drum` plaque (`42w`) centered vertically on right (or full-width plaque below) in `132x74`.

### `q4-shapes` (6 stages)
- **s1** (score 47%, fill 67%, screen 70%, too wide, 39 words): Remove `'Arrows: each ligand\'s push...'`; re-lay out `cplx` (`78x64`) + `lchoice` (`46w`) in `130x74`.
- **s2** (score 50%, fill 72%, screen 70%, too wide, 37 words): `150x64` too wide; enlarge `zn` and `pt` to `60x54` side by side with `lchoice` centered below in `128x76`.
- **s3** (score 37%, fill 53%, screen 70%, too wide, 36 words): Hide `'Rotating a square'`; enlarge `lead` (`112x48`) on top, hidden choice cards + slot below in `122x74`.
- **s4** (score 49%, fill 70%, screen 70%, too wide, 38 words): Remove static `'Model B against model A'` headers; re-lay out 3 models (`40x40`) across top, `mAB` + `mAC` (`58x13`) in middle, `lchoice` (`118x13`) full width at bottom in `130x78`.
- **s5** (score 51%, fill 73%, screen 70%, too wide, 24 words): Remove static `'Model B against model A'` header; enlarge models A and B (`60x48`) on top, `mAB` (`60x14`) + `lchoice` (`60x14`) aligned underneath in `128x74`.
- **s6** (score 53%, fill 76%, screen 70%, too wide, 40 words): 4 models in one ultra-wide row (`150x64`) are narrow and squished; arrange as a clean **2×2 grid** of `60x36` models in `128x78`!

### `q5-colour` (8 stages)
- **s1** (score 41%, fill 58%, screen 70%, too wide, 43 words): Hide `'Lamp, sample and prism'` and `'Color wheel'`, remove `'No sample'` and `'Put a sample in the holder'`; enlarge `spec` (`94x56`) + `wheel` (`28`) + `vial` & `slot` cleanly aligned in `130x76`.
- **s2** (score 60%, fill 85%, screen 70%, too wide, 26 words): `146x56` is `2.6:1` (too wide); make `cfield` taller (`132x72`) in `140x80` so aspect is `ok` (~1.75:1) and 3D orbitals have more room!
- **s3** (score 56%, fill 75%, screen 74%, too wide, 16 words): Shorten `'Photon energy by color'` → `'Photon energy'`; enlarge `dsplit` to `116x66` in `124x74`.
- **s4** (score 32%, fill 45%, screen 70%, too wide, 29 words): Hide `'Two metal ions in water'`; enlarge `lead` (`112x48`) on top, hidden choice cards + slot below in `122x74`.
- **s5** (score 47%, fill 66%, screen 70%, too wide, 37 words): Hide `'Lamp, sample and prism'`, remove `'No sample'` & `'Put a sample in the holder'`; enlarge `spec` (`108x58`) + `slot` + `vial` in `128x74`.
- **s6** (score 41%, fill 58%, screen 70%, too wide, 92 words): Remove `'white lamp'`; stack `spec` (`112x50`) over full-width `Constants` plaque (`112w`) in `120x74` (or `spec` `90x56` + `Constants` `36w` in `132x72`).
- **s7** (score 44%, fill 55%, screen 80%, too wide, 25 words): Hide `'d electrons and the light'`, remove placeholder; re-lay out in `128x76` with larger `dsplit` (`102x46`) + slot on left, 4 vials + 2 trays neatly aligned in one row.
- **s8** (score 21%, fill 29%, screen 72%, too wide, 28 words): Worst stage in `unit12`! Hide `'Color wheel'`, rename `'Answer: wider gap'` → `'Wider gap'`; tighten bounds to `106x64` with `wheel` (`42`) + `Photon energy` plaque (`42w`) on top/right, 2 drums + answer slot neatly grouped beside/below.

### `q6-spin` (7 stages)
- **s1** (score 35%, fill 38%, screen 91%, ok, 25 words): Hide `'Magnet balance'`, remove `'Load a vial'` & `'Press "Switch On"'`, rename `'Answer: pulled'` → `'Pulled'`; enlarge `mag` (`86x48`) + slot, align 2 vials + answer slot neatly in `114x72`.
- **s2** (score 32%, fill 45%, screen 70%, too wide, 21 words): Enlarge `lead` (`112x48`) on top, hidden choice cards + slot below in `122x74`.
- **s3** (score 52%, fill 70%, screen 74%, too wide, 19 words): Enlarge `dsplit` to `116x64` in `124x72`.
- **s4** (score 45%, fill 54%, screen 82%, too wide, 36 words): Hide `'Fill Lowest'`, remove `'Press "Fill Lowest"'`; enlarge `dsplit` (`116x50`) and align 3 cards + 2 trays in one neat row across `116` in `126x76`.
- **s5** (score 52%, fill 66%, screen 79%, too wide, 35 words): Hide `'Magnet balance'`, remove placeholders; enlarge `dsplit` (`56x48`) + `mag` (`56x48`) + slot, with 3-vial rail neatly aligned across full width in `132x78`.
- **s6** (score 40%, fill 49%, screen 81%, too wide, 56 words): Hide `'Lamp, sample and prism'`, remove `'No sample'` & `'Put a sample in the holder'`, rename `'Answer: pulled'` → `'Pulled'`; enlarge `spec` (`86x48`) + `Photon energy` plaque (`36w`) + vials/answer neatly aligned in `132x76`.
- **s7** (score 50%, fill 64%, screen 79%, too wide, 65 words): Hide `'Magnet balance'` & `'Test arrangements'`, remove placeholders, rename `'Answer: sealed drum'` → `'Sealed drum'`; enlarge `mag` (`56x48`) + `dsplit` (`60x48`) + 2 vials neatly grouped, hidden choice cards + slot packed below in `136x78`.

### `boss-coil` (5 stages; keep top-right `FOE_PAD` clear)
- **s1** (score 57%, fill 62%, screen 93%, ok, 11 words): Shorten title `'Manganese, losing electrons'` → `'Manganese'` and readout `'Charge: 0'`; enlarge ladder to `96x62` on left of foe pad in `124x70`.
- **s2** (score 39%, fill 53%, screen 74%, too wide, 25 words): Remove `'Press "Remove an Electron"'`, rename `'Answer: highest state'` → `'Highest state'`; enlarge `iestrip` (`98x50`) left of foe pad, pack hidden choice cards + slot cleanly below in `126x74`.
- **s3** (score 37%, fill 46%, screen 80%, too wide, 31 words): Enlarge `cplx` (`84x62`) left of foe pad, `Charges` plaque (`34w`) neatly below foe pad on right in `124x72`.
- **s4** (score 40%, fill 53%, screen 74%, too wide, 37 words): Hide `'Lamp, sample and prism'` & `'Color wheel'`, remove `'white lamp'`; enlarge `spec` (`86x52`) left of foe pad + `wheel` (`34`) below foe pad on right in `126x72`.
- **s5** (score 46%, fill 51%, screen 90%, ok, 53 words): Remove `'Press "Fill Lowest"'` (×2), rename `'Answer: pulled harder'` → `'Pulled harder'`; enlarge both ladders (`50x48` each) left of foe pad, pack hidden vials + slot cleanly below in `128x74`.

## Results (completed)

| Quest | Stages | Words (before → after) | Mean score (before → after) | Shape (before → after) |
| --- | --- | --- | --- | --- |
| `q1-dblock` | 6/6 changed | 104 → 79 (−25) | 55% → 74% | 2 too wide → 6/6 ok |
| `q2-charges` | 6/6 changed | 169 → 113 (−56) | 48% → 69% | 6 too wide → 6/6 ok |
| `q3-complex` | 8/8 changed | 154 → 154 (0) | 54% → 75% | 4 too wide → 8/8 ok |
| `q4-shapes` | 6/6 changed | 214 → 212 (−2)* | 48% → 73% | 6 too wide → 6/6 ok |
| `q5-colour` | 8/8 changed | 296 → 248 (−48) | 43% → 67% | 8 too wide → 8/8 ok |
| `q6-spin` | 7/7 changed | 257 → 210 (−47) | 44% → 64% | 6 too wide → 7/7 ok |
| `boss-coil` | 5/5 changed | 157 → 134 (−23) | 44% → 63% | 3 too wide → 5/5 ok |
| **Total** | **44/44** | **1,351 → 1,150 (−201)** | **48% → 69%** | **35 too wide → 44/44 ok** |

\* In `q4-shapes`, s3/s4/s5 dropped 18 filler words, while s6's wider 2×2 models gave the Turn dial room to render its intermediate angle ticks (`30°`, `60°`).

## Engine requests

- `tools/bench-layout-report.mjs`: passes `MODEL.createTable(spec, st.title)` without copying `st.choice` onto the table, so `viewOf(t)` does not hide choice-bar cards/slots when computing layout scores for `choice` stages (unlike runtime). Passing `st.choice` (or letting `createTable` mirror it) would make `bench-layout-report` measure the exact table the player sees on choice-bar stages.
- `src/learn/table/layout.js` (`INSTRUMENT_NAMES`): adding Lodestone's generic titles (`'Lamp, sample and prism'`, `'Color wheel'`, `'Magnet balance'`, `'Fill Lowest'`, `'Test arrangements'`, `'Atom and its ions'`, `'d electrons and the light'`, etc.) would allow removing the local `LODE_GENERIC_TITLES` filter in `kits/lode-draw.js`.

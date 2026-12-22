# Bench Cleanup Plan — `unit08` (Teeter)

Baseline report (`node tools/bench-layout-report.mjs unit08`): 58 stages across 9 quests (`q1-both` … `q8-free`, `boss-tipper`).
- 36 stages flagged `too wide` (default `PANS_BOUNDS` 150×64 is ~2.86 apparent aspect vs ~1.65 target).
- Average fill ~58%, many stages 35%–55% due to small fixtures, wide gaps, or choice-stage slots/cards sitting in `150`-wide tables.
- Kit-level filler text: `pans-choice.js` placeholder strings (`"tap a vessel"`, `"tap a beaker"`, `"tap a salt"`, `"tap a reaction"`), `pans-cards.js` `"no reading yet"`, `pans-clips.js` `"time 36"` / `"grey gas added: 10"` / `"same volume"` + generic clip titles, `pans-pan.js` `"dashed: Stage 1"` (should be `"dashed: Stage 2"`).

## Stage-by-stage audit

### `q1-both` (7 stages)
- **s1** (59%, ok, 21w): Choice stage; `pan` at x=52 leaves empty right side when `ans` hidden; tighten bounds & enlarge `pan`, shorten title to `Isobutane (47 °C)`.
- **s2** (59%, ok, 22w): Choice stage; same as s1; enlarge `pan`, shorten title to `Butane (47 °C)`.
- **s3** (37%, too wide, 43w): Predict stage; `clip` has filler title `"A reaction starting"` and `"time 36"`; enlarge `clip`, tighten bounds to ~1.5:1.
- **s4** (60%, ok, 28w): Choice stage; enlarge `pan`, shorten title to `Settled (8 starred)`.
- **s5** (65%, ok, 29w): Choice stage; fix `"dashed: Stage 1"` → `"dashed: Stage 2"`, enlarge `pan`, shorten title to `Isobutane (47 °C)`.
- **s6** (60%, ok, 76w): Choice stage with two compact pans (`p1`, `p2`); enlarge both pans to fill width nicely when `false` slot is hidden; tighten bounds.
- **s7** (52%, ok, 60w): Two pans + 2 slots below + 2 arrow cards right; enlarge pans, align slots directly under pans and stack arrow cards cleanly in right column, tighten bounds.

### `q2-k` (7 stages)
- **s1** (40%, too wide, 60w): Predict stage; `"Vessel 3: equal butane & isobutane"` clips to `"equal b"`; `clip` has filler title + `"time 36"`; widen tag or shorten to `"Vessel 3: equal mix"`, enlarge `clip`, tighten bounds to ~1.5:1.
- **s2** (60%, ok, 34w): Vessels + rig + 2 tiles; enlarge/tighten bounds (`w: 140, h: 78` or taller vessels/rig) to push fill ≥70%.
- **s3** (62%, ok, 45w): Vessels + rig + 4 tiles; tighten bounds and align tiles neatly in right column to push fill ≥70%.
- **s4** (61%, ok, 43w): Vessels + rig + 3 tiles; same tidy alignment as s2/s3.
- **s5** (57%, too wide, 12w): Single settled vessel (`w: 70`) in `150x46` bounds; shrink bounds (`w: 96, h: 58`) and enlarge vessel (`w: 88, h: 50`) to fill screen cleanly.
- **s6** (46%, too wide, 31w): 4 vessels + choice bar (`"tap a vessel"` placeholder); strip placeholder, enlarge vessels (`w: 126, h: 50`), tighten bounds (`w: 132, h: 76`).
- **s7** (46%, too wide, 46w): 4 vessels with K + choice bar (`"tap a vessel"`); same as s6.

### `q3-q` (6 stages)
- **s1** (54%, ok, 23w): Test vessel (`118x40`) + 3 mixture cards below in `150x72`; shrink `bounds.w` to `126`, center vessel and 3 cards in a tidy row under it.
- **s2** (37%, ok, 43w): Predict stage; `clip` filler title `"Settling vessel"` + `"time 30"`; arrange Starting Mixture card, `K = 2.0` plaque, and larger `clip` cleanly; tighten bounds.
- **s3** (56%, ok, 32w): Test vessel + `wayDial` below (`"Pick one —"` from `heat-draw.js`); shrink `bounds.w` to `126`, widen/center `wayDial` under vessel.
- **s4** (54%, ok, 22w): Same as s1 (`noRun`); shrink `bounds.w` to `126`, center vessel + 3 cards.
- **s5** (54%, ok, 23w): Same as s1; shrink `bounds.w` to `126`, center vessel + 3 cards.
- **s6** (36%, ok, 48w): Plaque + 3 cards on left, 3 slots on right, huge empty space; tighten bounds (`w: 132, h: 76`), enlarge plaque & align 3 cards under plaque next to 3 stacked slots.

### `q4-properties` (4 stages)
- **s1** (63%, ok, 50w): Choice stage; vessels + rig + 3 tiles (`t1..t4` hidden by choice); tighten bounds and align tiles neatly beside vessel/rig.
- **s2** (37%, too wide, 23w): Predict stage; `clip` filler title + `"time 146"`; enlarge `clip`, tighten bounds to ~1.5:1.
- **s3** (39%, too wide, 65w): Choice stage; `kcheck` prints `"no reading yet"` (strip), tray `"On the K reader"` + 2 rxn cards left; enlarge `kcheck` and stack cleanly in tighter bounds (`w: 128, h: 78`).
- **s4** (58%, ok, 55w): Choice stage; vessels + rig + 5 tiles (`t1..t4` hidden by choice); tighten bounds (`h: 82`) and arrange 5 tiles neatly in right column.

### `q5-ice` (7 stages)
- **s1** (49%, ok, 30w): Choice stage; `bars` at x=54 in `150x92`; enlarge `bars`, tighten bounds so `bars` is centerpiece.
- **s2** (57%, ok, 24w): ICE board + `bars` + 5 chips below; widen/deepen `bars`, center 5 chips in one tidy row below, tighten bounds (`w: 144, h: 78`).
- **s3** (65%, too wide, 96w): ICE board + `bars` + 2 plaques below in `150x78`; increase height slightly (`h: 84`) and enlarge `bars`/plaques so shape is `ok` and fill ≥70%.
- **s4** (37%, too wide, 24w): Predict stage; `clip` filler title + `"time 36"`; enlarge `clip`, tighten bounds to ~1.5:1.
- **s5** (49%, too wide, 57w): 2-col ICE board + `bars` + plaque; narrow board leaves gap; tighten bounds (`w: 124, h: 74`), enlarge `bars` and plaque.
- **s6** (48%, too wide, 47w): 3 `bars` + `choiceFixture` (`"tap a vessel"` placeholder); strip placeholder, make `bars` taller (`h: 52`), tighten bounds (`w: 148, h: 80`).
- **s7** (54%, too wide, 46w): 3-col ICE board + `bars` + plaque; tighten bounds (`w: 144, h: 82`), enlarge `bars` and plaque.

### `q6-lean` (8 stages)
- **s1** (46%, too wide, 66w): Vessel + `choiceFixture` on right in `150x68`; stack `choiceFixture` below vessel (wider, cleaner) and enlarge vessel in `w: 126, h: 78` bounds.
- **s2** (52%, too wide, 65w): Vessel + `selectorFixture` on right in `150x68`; stack `selectorFixture` below vessel in `w: 126, h: 84` bounds.
- **s3** (31%, too wide, 47w): Predict stage; `clip` filler title + `"grey gas added: 10"` + `"same volume"`; strip clip text, enlarge `clip`, tighten bounds to ~1.5:1.
- **s4** (46%, too wide, 70w): Vessel + `choiceFixture` on right; same stacked layout as s1 (`w: 126, h: 78`).
- **s5** (66%, too wide, 112w): 2 vessels + `choiceFixture` below in `150x78`; deepen bounds to `h: 86` and make vessels slightly taller/wider so shape is `ok` and fill ≥70%.
- **s6** (65%, ok, 78w): 2 vessels + `selectorFixture` below in `150x96`; widen `selectorFixture` and tighten vertical gaps so fill ≥70%.
- **s7** (46%, too wide, 68w): Vessel + `choiceFixture` on right; same stacked layout as s1 (`w: 126, h: 78`).
- **s8** (45%, too wide, 80w): Vessel on left, 4 chips top-right, 3 trays bottom-right in `150x64` (`too wide`); deepen to `146x82`, enlarge vessel and trays, align 4 chips in one neat row over 3 trays.

### `q7-dissolve` (7 stages)
- **s1** (44%, too wide, 16w): Beaker + surface close-up side by side in `150x64`; tighten bounds (`w: 146, h: 76`) and enlarge both fixtures (`w: 68, h: 64`).
- **s2** (44%, too wide, 37w): Beaker + `kspform` side by side in `150x64` (also `"[Ag₂CrO₄(s)]"` squeezed warning); widen `kspform` (`w: 76`) and deepen both fixtures in `w: 148, h: 76` bounds.
- **s3** (22%, too wide, 34w): Single `ksp` plaque (`w: 72`) in `150x64`! Shrink bounds (`w: 92, h: 52`) and enlarge plaque (`w: 80`) so it fills the screen cleanly.
- **s4** (35%, too wide, 43w): Predict stage; `clip` filler title; stack/pair `ksp` plaque + `clip` cleanly in tighter bounds (`w: 126, h: 74`).
- **s5** (47%, too wide, 40w): 2 beakers + `choiceFixture` (`"tap a beaker"` placeholder) in `150x70`; strip placeholder, deepen beakers and tighten bounds (`w: 144, h: 78`).
- **s6** (60%, ok, 44w): Choice stage; beaker + surface stacked on left, choice on right; enlarge beaker + surface so left column fills cleanly when choice is hidden.
- **s7** (44%, ok, 51w): 3 compact beakers + `ksp` plaque + `choiceFixture` (`"tap a beaker"`); strip placeholder, enlarge beakers and plaque, tighten vertical gaps (`w: 146, h: 82`).

### `q8-free` (7 stages)
- **s1** (37%, too wide, 40w): Predict stage; `clip` filler title; enlarge `clip`, tighten bounds to ~1.5:1.
- **s2** (60%, ok, 42w): 3 `kbars` + 3 slots + 3 tags in `150x76`; deepen `kbars` (`h: 46`) and tighten gaps (`w: 144, h: 80`) to hit ≥70% fill.
- **s3** (35%, too wide, 47w): 2 `kbars` + `given` plaque in `150x64`; enlarge `kbars` (`w: 48, h: 52`) and `given` plaque (`w: 46`), tighten bounds (`w: 144, h: 76` or stack `given` below in `w: 112, h: 70`).
- **s4** (38%, too wide, 55w): 3 `pulls` + `choiceFixture` (`"tap a salt"`) in `150x64`; strip placeholder, deepen `pulls` (`h: 44`), tighten bounds (`w: 146, h: 76` or 2+1 / taller).
- **s5** (47%, too wide, 44w): Choice stage; `pulls` with water at x=42 in `150x72`; enlarge `pulls` (`w: 92, h: 46`), tighten bounds (`w: 138, h: 78`).
- **s6** (53%, too wide, 61w): 3 eqn cards + plaque left, stack tray middle, `stackFixture` right in `150x78`; deepen to `h: 84` and tighten horizontal gaps so shape is `ok` and fill ≥70%.
- **s7** (38%, too wide, 29w): 3 `pulls` + `choiceFixture` (`"tap a reaction"`) in `150x64`; strip placeholder, same cleaner layout as s4.

### `boss-tipper` (5 stages)
(Note: top-right corner `x >= 126.5, y <= 23.5` on 150-wide table is reserved for The Tipper.)
- **s1** (42%, too wide, 56w): 3 pans + `choiceFixture` (`"tap a vessel"`) in `150x74`; strip placeholder, enlarge pans (`h: 52`), deepen bounds (`h: 84`).
- **s2** (57%, too wide, 17w): Single settled `ratioVessel` (`w: 70`) in `150x46`; shrink bounds (`w: 118, h: 66` leaving foe corner clear) and enlarge vessel (`w: 86, h: 48`).
- **s3** (50%, too wide, 22w): `testVessel` + 3 mixture cards in `150x72`; tighten bounds (`w: 136, h: 78`), center vessel and 3 cards cleanly while keeping foe corner clear.
- **s4** (46%, too wide, 56w): `stressVessel` + `choiceFixture` in `150x64`; stack `choiceFixture` below `stressVessel` in `w: 126, h: 76` (keeping foe corner clear).
- **s5** (28%, too wide, 38w): `bars` + `plate` in `150x64`; enlarge both (`bars` `w: 66, h: 52`, `plate` `w: 58`), tighten bounds (`w: 138, h: 74`, keeping foe corner clear).

## Engine requests
- `src/learn/table/kits/heat-draw.js` (shared with `unit05`): `selectorFixture` paints `"Pick one —"` when its dial is at the unset position (`q3-q s3`, `q6-lean s2`, `q6-lean s6`). Removing that placeholder string from `heat-draw.js` (leaving the readout blank until chosen, matching `pans-choice.js`) would strip the last placeholder text from those three stages.
- `tools/bench-layout-report.mjs`: `createTable(spec, st.title)` is called without `attachChoice(t, st.choice)` so stages with `choice:` are scored with their hidden option cards and answer slot still counted in `usedRect` and `words`. Attaching `st.choice` in the report would make its scores match what the player sees.

## Final status
- All 58 stages of `unit08` updated and verified: 0 `too wide` / `too deep` (was 36 `too wide`), 0 `auditTable` overlaps, 0 `check-teeter-text` warnings, `verify:choice`, `verify:teeter`, and `verify-teaching-teeter` green.
- Kit-level text stripped: `pans-choice.js` placeholder strings (`"tap a vessel"`, `"tap a beaker"`, `"tap a salt"`, `"tap a reaction"`), `pans-cards.js` `"no reading yet"`, `pans-clips.js` `"time ..."`, `"grey gas added: ..."`, `"same volume"`, and generic clip titles (`hideLabel: true`), `pans-pan.js` fixed `"dashed: Stage 1"` → `"dashed: Stage 2"`.


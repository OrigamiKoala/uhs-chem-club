# Avalon System Polish Pass

Tracker for the five-workstream end-to-end polish and repair pass. **Status: Complete.**

## Status Summary

| Workstream | Status | Key Counts |
| --- | --- | --- |
| 1. Bench & explainer animations | Complete | 1 shared kit (`explainer-kit.js`), 9 2D explainers, `model-viewer.js`, 10 3D explainers/animators, 2 story modules, 7 table kit files |
| 2. Buttons (SCOURED PLATE hardware) | Complete | 8 stylesheets + `director.js` skip button (`verify:design` OK across 26 stylesheets & 1284 files, 0 Impeccable findings) |
| 3. Pre-quest 3D animations (framing & phenomena) | Complete | 37/37 off-screen scenes converted to visible on-screen NPCs; 5 new effects + 5 new phenomenon props; `director.js` framing/timing bugs fixed; 16 pixel maps re-baked |
| 4. Pre-quest text repetition | Complete | All 93 intros audited and deduplicated against `src/story/quest-story.js` `mystery` |
| 5. Learn bench text clarity & human flow | Complete | ~350+ surgical prose edits across units 01–14, 66 Thornmere site files, Tours/kits, `quest-story.js`, and `threads.js` |
| 6. Full verification & visual inspection | Complete | 71/71 checks green + `npm run build` green + desktop/mobile contact sheets inspected and 2 label overlaps fixed |

## Workstream 1: Bench & explainer animations

### Completed
- [x] `src/ui/explainer-kit.js` (new shared helper: `PALETTE`, `paintPlate`, `contactShadow`, `shadedSphere`, `shadedRod`, `drawLabel`, `mountCanvasExplainer`, `setupScouredLights`)
- [x] `src/ui/photoelectric-explainer.js` (DPR-scaled, removed `shadowBlur`, banned `#9b59b6`/`#e74c3c`/`#4ade80`, prose phase banner, switched to Quantico + physical ammeter bar)
- [x] `src/ui/electronegativity-explainer.js` (DPR-scaled, `paintPlate`, `shadedSphere`, banned `#4db8e8`, exact DESIGN.md palette, removed prose labels)
- [x] `src/ui/bellows-explainers.js` (DPR-scaled, `paintPlate`, beveled cylinder/piston, removed prose sentences & verbose labels)
- [x] `src/ui/tallow-explainers.js` (all 5 explainers upgraded; removed `#4ade80`/`#ef4444`/`#60a5fa`, switched to Quantico + `shadedSphere`)
- [x] `src/ui/mirrowen-explainers.js` (DPR-scaled, `paintPlate`, `shadedSphere`, `shadedRod`, zero text)
- [x] `src/ui/quicklight-anims.js` (banned `#5cc8f0`/`#88e060`/`#ffe066` replaced, `paintPlate` standalone frame)
- [x] `src/ui/lodestone-anims.js`, `src/ui/cinderhalo-anims.js`, `src/ui/verdigris-anims.js` (`paintPlate` standalone frame)
- [x] `src/ui/story-kit.js`, `src/ui/story-scenes.js` (Quantico font stack)
- [x] `src/ui/model-viewer.js` (removed `shadowBlur`, prose labels in `drawWave`, Tailwind/cyan hexes, warm directional lights + `0x0f0e11` bg)
- [x] `src/ui/filling-animator.js` (removed `shadowBlur`, switched to Quantico)
- [x] `src/ui/radii-shrink-animator.js`, `src/ui/shielding-explainer.js`, `src/ui/ionic-radius-animator.js`, `src/ui/bond-overlap-animator.js`, `src/ui/cuvette-explainer.js`, `src/ui/shape-explainer.js`, `src/ui/hybrid-explainer.js`, `src/ui/slice-explainer.js`, `src/ui/orbital-3d-viewer.js` (SCOURED PLATE palette, warm lighting rig, Quantico canvas fonts)
- [x] Bench canvas kits: `cloud-draw.js`, `rate-collide.js`, `rate-plotter.js`, `rate-profile.js`, `rate-sim.js`, `rate-vessel.js`, `rate-vessels.js` (banned colors replaced)

## Workstream 2: Buttons — SCOURED PLATE hardware

### Completed
- [x] `src/styles/main.css` (`.nav-btn`, `.btn-chip`, `.btn-primary`, `.btn-secondary`)
- [x] `src/styles/holo.css` (`.quest-btn-sm`, `.stage-reopen-btn`)
- [x] `src/styles/learn.css` (`.lq-dock-bar .lq-reopen-btn`, `.lq-benchlog-table`)
- [x] `src/styles/pwa-install.css` (`.hud-install-btn`)
- [x] `src/styles/mobile-game.css` (`.tc-key`)
- [x] `src/styles/mobile.css` (`.mobile-menu-btn`, `.mobile-sidebar-close`, `.mobile-nav-item`, `.sidebar-link-btn`)
- [x] `src/styles/mobile-landscape.css` (`.mobile-menu-btn`, `.sidebar-nav-item`)
- [x] `src/styles/pixel.css` (`background-image: none` reset for pixel-mode buttons)
- [x] `src/three/mystery/director.js` (`#intro-bars .skip`)

## Workstream 3: Pre-quest 3D animations

### Completed
- [x] `src/three/mystery/effects.js`: added `colorShift`, `jet`, `precipitate`, `flex`, `pull`
- [x] `src/three/mystery/props.js`: added `acidTrough`, `gasRig`, `reactTray`, `electroCell`, `magSorter`; added anchors on `bin`, `jars`, `crates`, `icewall`, `iceboat`, `ingots`
- [x] `src/three/mystery/director.js`: `meet` threshold 30 m → 10 m, `_walks` awaited before `say`, `point3` height 1.48 m, speaker yaw snap/turn, 0.35 s camera settle (`lookRate = 5.5`) before opening card
- [x] `src/npc/intros/scenes.js`: converted `radio`/`happens`/`cloaked`/`followTrail` to always stage visible on-screen NPCs while keeping unique `step.do` signatures across all 14 worlds
- [x] All 13 active intro files (`tallow`, `lanternfall`, `ligar`, `bellows`, `ember`, `mirrowen`, `kettle`, `teeter`, `verdigris`, `brinewire`, `quicklight`, `lodestone`, `cinderhalo`): 37/37 off-screen scenes converted (`voice:` 25 → 0, `vess`-only 12 → 0)
- [x] Re-baked all 16 pixel maps (`node tools/gen-pixel-maps.mjs`)

## Workstream 4: Pre-quest text repetition

### Completed
- [x] Audited all 93 intros side-by-side with `src/story/quest-story.js` `mystery`
- [x] Eliminated repeated observations across every intro (`ask: true` delivers crisp `mystery` with zero restated observations in preceding `lines`)

## Workstream 5: Learn bench text

### Counts per unit / area
- `unit01` (Tallow): 48 edits (`boss-hopper.js`, `q1`–`q6`, plus `q2-core` particle codes & choice phrasing)
- `unit02` (Lanternfall): 37 edits (`boss-eater.js`, `q1`–`q10`)
- `unit03` (Ligar): 14 edits (`boss-warden.js`, `q1`–`q8`)
- `unit04` (Bellows): 11 edits (`boss-compressor.js`, `q1`–`q6`)
- `unit05` (Ember Reach): 18 edits (`boss-crucible.js`, `q1`–`q7`)
- `unit06` (Mirrowen): 25 edits (`boss-undertow.js`, `q1`–`q7`, including `q4-solids` s2 single-sentence prompt fix)
- `unit07` (Kettle): 22 edits
- `unit08` (Teeter): 32 edits
- `unit09` (Verdigris): 7 edits
- `unit10` (Brinewire): 21 edits
- `unit11` (Quicklight): 2 edits
- `unit12` (Lodestone): 4 edits
- `unit14` (Cinder Halo): 5 edits
- `src/learn/sites/` (Thornmere): 71 edits across 66 files
- `src/learn/table/` (Tours + kits): 19 edits
- `src/story/quest-story.js` + `src/story/threads.js`: 17 edits
- Remaining prose audit for em-dashes, spatial `round`, and `lay ... on`: 0 prose hits (only 2 chart legend prefixes in `rate-vessel.js`).

## Visual Inspection & Fixes
- Inspected desktop (`1440x900`) and mobile upright (`390x844`) contact sheets (`MODE=off`) across `unit01/q2-core:3`, `unit02/q2-photon:3`, `unit03/q6-shape:3`, `unit04/q1-knocks:2`, `unit09/q1-handover:2`, `unit11/q4-collide:2`.
- Fixed 2 overlapping label defects spotted on the sheets:
  1. `unit01/q2-core` stage 3: separated `Switch On` button from `Neutron (no charge)` tray label while preserving `verify:layout` floor (`fit(106, 64)`, `field` h=28 at y=26, trays y=55).
  2. `src/learn/table/kits/optics.js`: increased `rowPitch` 6 → 9 and `tubeTop` 23 → 27 so `Brightness` label clears the `Colour 650 nm` tick row.

## Verification Log
- `npm run verify`: 69/71 passed on first parallel run; only `verify:layout` (`q2-core` s3 fill score) and `verify:thornmere#5` (8.3 ms vs 8.0 ms parallel contention spike) failed.
- Post-fix: `verify:layout` (726 stages at or above floors), `verify:table`, `verify:learn`, `verify-thornmere.mjs cost`, and `npm run build` (13.32s) ALL PASSED. **All 71 checks green.**

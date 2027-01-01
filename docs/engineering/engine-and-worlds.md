# Engineering reference: architecture, Learn engine, worlds

Moved out of `CLAUDE.md` on 2026-10-22 (the original is in `docs/archive/2026-10-22/CLAUDE.md`). `CLAUDE.md` keeps the
teaching doctrine, the hard rules and the commands; this file holds how things are built, per-world notes and
layout details. Some notes here still name instruments that were retired (`archive/retired-2026-10-22/`); where a
note and the code disagree, the code wins and this file should be fixed.

## Architecture

**Client (`src/`):** `main.js` boots stage/HUD/router immediately, fetches `bootstrap` in background.
`router.js` hash router (`ROUTES` gating, `ROUTE_NAV`, `PARAM_ROUTES` for `/learn/:worldId[/:questId]`,
`tryVoyage`; leaving a quest calls `disposeLearnQuest()`). `session.js` (token, guest mode, player, XP, flags, learn
state; the only XP curve: 45·(N−1)², cap level 12). `guest.js` (intercepts calls in guest mode, mocks account routes locally from localStorage without Sheet traffic). `api.js` thin POST wrapper. `sync.js` +
`shared/statemerge.js`. `ui/` (`layout.js` `pageHeader` — every screen builds its header from it, with a `scene` (pixels, 3D Off) and a `loop` (`loop-video.js`, a video rendered in Blender, 3D On);
`modal.js`, `toast.js`, `transmission.js`, `galaxy-map.js`). `story/` (`saga.js`, `lore.js`, `story-modal.js`). `screens/` one render function per
route. `three/` persistent WebGL stage (`stage.js`; modes `ship|world|quest`), ship, worlds, voyage.
`fallback2d/` DOM-only Tier 1. `learn/` the Learn track.

**The chamber (`src/learn/chamber/`, 2026-12-21).** Thornmere's sites and `#/demo` are played in it. A stage names its molecules in SMILES;
`chem.js` works out hydrogens, lone pairs, formal charges and what an arrow does to the bonds, `shape.js` relaxes a 3D shape, `scene.js`
stands molecules against each other, `grade.js` compares answers through the molecule's symmetry. One `eye.js` projection serves the 3D view
(`view3d.js`), the 3D Off painter (`view2d.js`) and touch (`touch.js`), so what is drawn is what is graded. `chamber.js` runs the stages;
`stations.js` cuts a site into sections worked at stations (`s1-basics@3`). A new answer form is added with `addKind` and `addPanel`.
A stage can leave out what it asks about (`hide: ['hydrogens', 'pairs', 'charges', 'map']`, shown again once it is answered), take whole molecules
as picks (`touch: ['molecule']`), stand them one above another (`stack`), print a value beside each (`tags`, `tagsAfter`), draw pi bonds as lobes
(`lobes`) and give a molecule its own opening view (`{ smiles, folds, tilt }`).
Site 4 added: `energy` (`energy.js`, one graph with a start, two barriers and two products, and a flask with a thermometer whose mix is worked out from the
barriers), `twist` (turn one single bond; its energy curve is drawn once the stage is answered), `mirror` (a molecule and its image with the mirror between),
`loose` and `turns` (each molecule turned by itself) and `aim` (the lowest group pointed away). `fitPanel()` fits a tall panel between the HUD and the card on a phone.
Site 5 added: `ring.js` (holds a ring of six in the chair a stage asks for and measures which places are axial), `{ become }` steps in `play` (changes a shape without touching a
bond, for a chair flip), `place: { with, under | clear }` (lays two molecules face to face). Never give a mesh a `count`
(or add a `MarchingCubes` to a scene): the renderer reads it as a number of copies to draw.
Site 6 added: `spectrum` (`spectrum.js` on the chart paper of `paper.js`: mass, infrared, carbon and hydrogen sheets and range tables in tabs; a peak is marked or a line set). A stage gives measured numbers and
the atoms each signal comes from; `spectra.js` works out masses, isotope pairs, matching atoms and line counts from the drawing, and `spectrumFaults` fails a sheet that does not fit its molecule. `panel: 'spectrum'` stands the sheets
beside another kind, `panelAfter` shows them once the stage is answered. `sketch` (`sketch.js`): the student draws the molecule, compared as a structure, and a wrong one is answered by `disagree`. `vibrate.js` moves bonds
at rates worked out from mass and strength. `stack: 'fit'` picks the number of columns that keeps the molecules largest (`columnsFor`). `fitPanel()` now follows the card, so a panel also fits beside a card docked at the right.
Site 7 added: `ph` (`ph.js`: the student sets the pH and the drawing loses or takes protons; shares are worked out from pKa values and shown as the check). `chain.js`: `{ smiles, wind }` winds a chain by its measured angles
(`COIL`, `STRAND`), `holdsOf` finds which hydrogen meets which oxygen on it, `straight` stretches a carbon chain out. `place: { holds }` stands two molecules where two or three hydrogen bonds hold at once, `links` and
`linksAfter` draw those bonds dashed, and `trim: true` leaves the hydrogens on carbon out.
`verify:chamber` plays every stage by touch; `verify:sites` opens, saves and reopens a site through the game's own pages.
The finale added: `route` (`route.js`, a synthesis planned on one board: places for the start, what is added and the ion, and the flask of `energy.js` in one of them) and bodies.

**Bodies in the chamber (2026-12-28, `tools/foe-forge/README.md`).** Each boss section stands a body behind the molecules (`FOES` in `foe.js`, by section title).
`tools/foe-forge/` builds one in Blender from CC0 scans, unwraps it to a 2048 atlas and path-traces the light onto it, once for the lights outside and once for its own lamps.
`foe3d.js` draws that with one unlit material and works out only the shine, from the same lights (`LIGHTS`), so a body costs no lamp and no shadow map and looks the same on WebGL 2.
`foe.js` is pure: rigid parts on pivots that sway, lunge on a miss, reel and lose a part on a cleared phase (`shed`), and go down into the tar on the last. `foe2d.js` shows stills of the same body at 3D Off
(`node tools/foe-forge/stills.mjs`). A body that does not arrive holds nothing up (`FOE_PATIENCE`). `verify:foes` holds files, rig, motion, fit and lights.
**The Carapace** keeps `arena: 'boss'`, so it opens when all seven sites are done, and has `play: 'chamber'`, so `learn-quest.js` mounts the chamber and stands no arena table. It has one section and no station: its key is its plain id.

**API proxy (`api/[...route].js`):** scrypt derivation, rate limits, salt cache, 60 s public cache, and
`localDevHandler` (full in-memory mock when `APPS_SCRIPT_URL` unset; `localTotalXp` must match
`Scoring.computePlayerTotalXp`).

**Backend (`apps-script/`):** `Db`, `Auth`, `Players`, `Quests`, `Scoring`, `Items`, `Events`, `Main`
(`setup()`), `PlayerState`. Sheet tabs: `Config, Players, Progress, LearnProgress, PlayerState,
Submissions, Inventory`; the rest are code constants. `Db.getAll` memoizes per execution; sessions cached
180 s. Deploy = `deploy:backend` + redeploy a Web-app version.

## Learn track

Fifteen worlds in road order (`unit01`…`unit15`): Tallow (atoms, table, mole), Lanternfall (light,
orbitals, trends), Ligar (bonding), Bellows (gases), Ember Reach, Mirrowen, Kettle, Teeter, Verdigris,
Brinewire, Quicklight, Lodestone, Thornmere, Cinder Halo, Touchstone (laboratories, no boss). Built: Tallow (6 benches + `boss-hopper`),
Lanternfall (12 + `boss-eater`), Ligar (14 + `boss-warden`), Bellows (6 + `boss-compressor`), Ember Reach
(9 + `boss-crucible`), Mirrowen (11 + `boss-undertow`), Kettle (14 + `boss-golem`); later worlds are listed in `PRODUCT.md` (Thornmere, organic chemistry, is seven chamber sites + `boss-carapace`, also in the chamber; Cinder Halo, nuclear chemistry, 6 benches + `boss-core`, on the nuke kit). Tallow, Lanternfall, Ligar, Bellows and Ember Reach are walkable at T4 (`learn/worlds3d.js`). **Every built world is open from the start**; inside a world quest N opens
when N−1 is complete; charted (unbuilt) quests don't hold anything shut. World `status` is derived (`live`
iff a quest has a module). Plans: `docs/archive/2026-11-26/plans/learn-track.md`, `learn-quests.md`, `docs/archive/2026-12-09/plans/world-plans.md`, and per-world records.
`docs/archive/2026-11-06/passes/bench-integration.md` (benches fold into each world's equipment, Ligar gets a mine) is complete across all five walkable worlds: P0 (shared groundwork), P1 (Tallow re-laid, six hosts), P2/P3 (Ligar: four surface hosts, two hills, a mine of five chambers), P4 (Lanternfall: nine hosts in an aurora expedition's camp), P5 (Bellows: six hosts on the plant, the ring gantries gone), P6 (Ember Reach: seven hosts in the geothermal field, the shelters gone), and P7/T7 (records and retirement of all legacy 3D instruments). `docs/archive/2026-11-06/passes/bench-tabletop.md` is complete: every quest across all units is an open tabletop (drag, snap, pour, arrange, predict-then-test, T4 field fetches) graded on what is on the table, leaning in over the plate in 3D.

- **Registry** `learn/curriculum.js` (pure data/functions, no DOM), `progress.js`, `worlds/unitNN-*.js`,
  `quests/<world>/<quest>.js`. **Quest contract** (`quests/_template.js`): export `mount(container, ctx)`
  → `{dispose}`, `meta.stageCount`, `STAGES`, `SOLUTIONS`, `MISSES`, `stateFor`,
  `VOCABULARY`, `BUILDS_ON` (must name real built quests). To build one: copy the template, point the
  chart's `module` at it, set `status:'live'`, fix `stageCount`, add the bench's entry to `learn/bank/<world>.json`, run
  `npm run verify`. Endpoints `learn/progress|stage|complete` return no XP.
- **Question bank** (`learn/bank/<worldId>.json`, loader `learn/bank.js`, checker `tools/lib/bank-check.mjs`, run by
  `verify:learn`): one JSON file per world holds every practice problem. `end` is the world's closing set (optional per
  quest, fewer is fine); `bench.<questId>.problems` is exactly two problems asked after that bench's debrief
  (`ui/bench-practice.js`, hooked in `stagerunner.js` `next()`, skippable, skipped under `__LQ_TEST__`); `bench.<questId>.worked`
  is an optional guided problem for computational benches: 4 to 8 steps, each a choice or a typed number
  (`learn/worked.js` parses and judges, `ui/worked-problem.js` renders, tolerance default 1%), a hint on a miss, the step
  shown after two misses, nothing locked. Every number step carries a hidden `calc` expression that the checker recomputes,
  so a hand-typed answer cannot be wrong. Ids: `<questId>#<n>` (end), `<questId>#b1|#b2` (bench), `<questId>#w` (worked);
  **never reuse or renumber an id**, mastery is stored by it. Quest modules export no `PRACTICE`.
- **LaTeX & chemistry rendering** (`src/ui/math.js`, `src/styles/math.css`, `src/ui/math-canvas.js`): all Learn UI renderers (`frame.js`, `stagerunner.js`, `railview.js`, `slate.js`, `trendplot.js`, `benchlog.js`, `primers.js`, `transmission.js`, `worked-problem.js`, `bench-practice.js`, `field-manual.js`, `screens/learn*.js`, `screens/drills.js`) render inline `$...$` and display `$$...$$` LaTeX (including `\ce{...}` via `katex/contrib/mhchem`) with `renderMath()`, styled in `math.css` to inherit Quantico, `1em` size, `currentColor`, and transparent background. All 2D/3D canvas benches (`plates.js` `plateText`, `table-surface.js` `paintStencil`, all kit `*-draw.js` `say()` helpers, and `story-kit.js` `text()`) paint `$...$` via `drawMathText()` with stacked fractions and sub/superscripts. `stripMath()` provides plain-text widths for `table/layout.js` (`textUnits`, `cardHalf`) and text checks in `verify:learn`/`verify:table`/`verify:choice`. Never put `$...$` inside IDs, data keys, `check()` string comparisons, or `SOLUTIONS`/`MISSES`, and always double backslashes in JS/JSON string literals (`\\frac`, `\\ce`).
- **Drill Deck** (`#/drills[/:worldId]`, `screens/drills.js` over `learn/drills.js`): pools each world's bench pairs and end
  set from the bank, asked in one place; open from the start; Daily Set, Quick Run, Timed Round, Weak Spots, mastery map,
  streak, 5 cosmetic commendations, and a Worked Problems list that reopens every guided problem.
- **Engine** (`learn/engine/`): `Tabletop` (`table2d.js` canvas twin, `table3d.js` built twin leaning in over the plate), `stagerunner.js`
  (shared stage loop and answer widgets), `frame.js` (prompt strip, foot dock, comms panel, Submit, hints, rewards; one exit = host bar
  `Leave Bench`; `setStage` resets all stage leftovers; desktop tabletop places progress lamps horizontally), `foes.js`/`encounter.js`, `benchlog.js`,
  `trendplot.js`, `visual-devices.js`, `instruments.js` (tier dispatcher: `Tabletop` returning `Table3D` at T4 or `Table2D` below T4).
  Every pure planner (`planSettle`, `planBeam`, `planJoin`, `planCurve`, `planLewis`, `planDomains`,
  `planPhotocell`, `planGas`, `planMixture`, `thermodata.js` planners, …) is the single implementation shared by drawn and built twins.
- **Built twin at T4** (`table3d.js`, a subclass of `BenchViewer3D` in `bench3d.js`): leans the camera in over the bench plate
  (`leanIn({ instant: true, zones })`, solved in `lean.js`) to frame the used area (`usedRect`) of the table (solved once per stage/rebuild, and again only when the set of visible pieces changes, so lifting or moving a piece never moves the camera); `addGrabbable`
  hands presses to pieces and controls before the view; foes are `FoeLayer3D` bodies (`foebody.js`, `encounter3d.js`) standing in the table's corner that only observe.
  Deployed benches are aimed into the glass (`fitDeployedAim`), stop aiming when the player walks
  (`playerWalked`, `walkOwnsHeight`, `mouseLookLocked`, `walkKeysAtBench`), and the briefing docks left
  (`body.bench-deployed`). In-world bench viewports listen on `#webgl-canvas` directly when instrument hosts are hidden; camera setups sync FPS pose (`fpsControls.syncFromCamera()`). Built tabletops lean in instantly on stage entry or stage switch as a camera setting framing the table (`leanIn({ instant: true, zones })`); `enterLearnWorld` spawns directly in front of bench anchors; walking checks query `fpsControls` directly and looking around in world or walking (WASD / `Escape`) hands control immediately to the player with unrestricted movement and view (`leaveLean({ walked: true })`). A **drawn** bench calls `stage.setWalkSuspended(true)`; a built one doesn't.
  On tabletops (`table3d.js`), players interact with `[E]` to lean in: in a world, lean-in only flies the camera to the framing pose, then (`lean.released`) the camera belongs to the player again — look drags, WASD and R/F height all work and nothing re-snaps it (`writeLean` then only layers the boss gaze and arena shake);
  dormant bench tool rail and extras (tool rail, weld bead, swarf, vice in `bench-bay.js`) are parented to `dormant` so they hide cleanly on deployment;
  scratch corners (H, O, Na+, Cl-) display only when required (`spec.scratch === true`) with staggered bins (`scr-bin` at y:55, atoms at y:50/58.5) clear of trays;
  sample trays use height 20 and cell 19 at y:33 with scope fixtures and initial sample dishes elevated (y:11-16) to prevent any label or dish overlaps;
  sorting trays on Tallow (`q1-grain` stage 3) stand at y:48 (h:16) clear of 2-row ore tokens (y:10/21) and reader slot (y:16);
  reader fixture (`atoms.js` `paintReader`) uses scaled offsets (`b.sc`) and centered empty text to prevent clipping against the bottom 3D rim;
  tabletop prompt strip (`.lq-tstrip`) enforces `flex: 1 1 auto !important` on `.lq-prompt`, and `margin-left: auto !important; align-self: center !important;` on `.lq-rail` so stage squares stay right-aligned and vertically centered;
  lens rendering uses elevated base over dishes, polygon offset, and 384px canvas textures to eliminate z-fighting, with rest:{x:0,y:0} for concentric centered snapping;
  table gestures use strict closer distance (`d < best.d`) so sample dishes and centered resting tools resolve properly on drag/tap.
- **Tabletop objects and layout (the 2026-10 audit).** A built table is not boxes with textures: `engine/table-props.js` builds
  every solid (rounded slabs with a broken edge, lathed dishes/beads/pucks/knobs, an assembled lens and cutter, trays with walls and a
  lining), `engine/table-surface.js` paints the worn mat (the plate's ground, `drawTable` `look: 'mat'`) and weathers faces; shared
  materials are `tableOwned` + `shared`. The mat stands 6 mm proud: pointer rays cast onto `bench.groundY`, never the plate. **Words are
  paint on the table with a strip of their own** (`table/layout.js` `LABEL`, `labelLines`, `fitSize`: shrunk to the zone, never below
  `LABEL.min`; stage `notes` and a tool's `caption` are printed there too) and `table/audit.js` (run by `verify:table`, ratchet
  `tools/layout-legacy.json`: new quests get no line) fails any overlap of a zone, label, note, fixture or piece. Tallow (`unit01`) and
  Lanternfall (`unit02`) are clean.
  **The instrument stands nearest the player** (2026-11-21, `table/near.js`, called by `createTable` after the kit settles, so the drawn
  and built table match): a table drawn with every fixture along the far edge and the options (trays, slots, rail, loose pieces) under it
  has its two bands swapped. Options go to the far edge, the instrument to the near edge with a clear margin (`NEAR`, at least
  `NEAR_MIN`), the table's how-to lines are re-set on one line where they fit, centred in the gap between the bands, and a rail on the
  far side prints its end words under its pieces (`layout.js` `labelsBelow`). A table too full for that is made up to `GROW` units deeper.
  A tray at the near edge that could be given more pieces than it holds fills upward (`snap.js` `growUp`); a piece's `home` moves with
  the band it stands in. It leaves a table as drawn when it is laid out side by side (most options beside the instrument), when a set of
  like pieces or a row of trays would be split, or (fights only, `markFights` in every boss file) when the options cannot be kept out of
  the foe's corner, even slid left. A stage opts out with `table.layout: 'as-drawn'`. `notes.js` and `cell-room.js` place things on the
  as-drawn table so the swap moves them with their band. The built table leans in at `LEAN.nearPitchDeg` (63 degrees) on a swapped
  table so the far words keep more of their height. Scripts that drop pieces at `free:` points on an instrument read where the built
  table puts it (`q2-lattice` `plateDy`, `q7-polarity` `rigDy`). Dev only: `window.__lqStage(n)` opens stage n of the open bench.
  **Benches look laid out, not dropped** (2026-11-21). `table/balance.js` (`balanceRows`, called by `createTable` after the
  near swap, skipped by `layout: 'as-drawn'`): a row of two or more loose pieces (or rows stacked within `STACK`) with bare
  table on one side of its own line slides sideways to the middle of that bare run, and a single row whose pieces touch is
  opened to `SPACE` (2.5 units) between them where the run has the room. It leaves a row whose pieces stand on a fixture,
  and a row with two pieces lined up on zone or fixture middles (a drawn column). It never makes a table deeper: the
  built table frames what is on it, and a deeper table slides the far words under the bench's back rim. `table/notes.js`
  places a how-to line on a strip at least `WORD_GAP` (6 units) from any other printed word on its line (beside a tray's
  label it reads as part of it), preferring a line with no other words, then the lowest, then the strip nearest the
  middle of what is on the table; the line-by-line fallback still packs lowest and left-most. Card plaques
  (`table3d.js` `plaque`) keep a margin of 14% of the face and start at 30% of its height; every canvas face is Quantico or
  JetBrains Mono (`main.js` asks the browser for both at boot, since a canvas never loads a font and a texture painted in
  the fallback keeps it). A dial's name on the built table starts 3.2 units in, past the knob resting on the track's low end.
  The `matter`/`heat` note card sets its words at 2.5 units, 24 to a line, when they fit in three lines.
  **Kits build their own solids** (Lanternfall, 2026-10-22): `engine/lab-props.js` builds the lamp housings, discharge tubes, bulbs,
  gas cells, metal coupons, detector heads, cuvettes, droppers, sockets, instrument cases, the photocell's glass dome and the pulse
  track; `Table3D` calls the kit's optional hooks `piece3d(p, state, ctx)` (a solid for a piece, `null` for the card), `slot3d(zone, state)`
  (what socket a slot is: `lamp holder cradle rung well chamber mark`), `deckStyle(f)` (`'instrument'`: a cast bezel, screws and a pane of
  glass over the flat picture), `dress3d(f, state, ctx)` (solid parts over a fixture's picture), `restHeight(p, state, at)` (a tool laid
  over a cuvette rests on its rim) and `pilesOf` (the cloud plates' dots are real beads at their depth, so the view dials turn a solid).
  A stage's how-to lines are `applyNotes(STAGES, {n: [lines]})` (`table/notes.js`): it finds a clear strip (smaller type, then line by
  line) and `verify:table` fails on any line left without one. Lanternfall reads in real terms (shell, subshell, orbital, spin), never
  floors and bunks, and every stage-one briefing ends "Press Submit when the table shows your answer."
  A tray or container for wide, flat cards declares a row pitch (`cellH`) as well as its square pitch (`cell`).
  Interaction: a lens lying on a dish is on top (`kinds.x.onTop`); tapping the gap between joined atoms breaks the join
  (`gestures.linkAt`, `kinds.x.split`); `props.markable` pieces are flipped (ringed) by one tap, not carried; a beam fixture may list
  fixed `detectors` and a `run` may return several `rows`. Tallow stage 1 hangs the lens, power dial and cutter on a right-hand shelf with
  captions; stage 7 is "make a mixture and a compound" (the shaker is gone); `q2-core` stage 1 has three fixed detectors, a
  prediction slot (what will the Back detector count?, never graded) and model cards for solid / soft-and-even / tiny dense center.
  **Detectors keep every hit:** `atoms.js` `run()` adds each firing's pass to the detector's `count` and `shots`, so the rare rebound builds
  up over firings. At `3D On` the beam bench is dressed in solid parts (`atoms.js` `dress3d`: `lab-props.js` `buildScatterFoil` /
  `buildBeamSource`). A mass-kit sample's bins may carry their own `code`, so one sample can read two elements.
  **Tallow rollout record (2026-10-22):** fetches that carried a copy of the bench's own sample were cut (q1-grain scoop, q4-ledger cooler
  draw, q5-assay hopper draw, and their Tallow field points); only q6-weigh's counted sack remains. Stages cut as repeats: q2-core "take
  electrons off" (q4-ledger stage 5 teaches it; "ion" is earned by the last stage), q3-catalogue "fill the chart", q5-assay "name three
  samples" (the Hopper's slag phase asks it). Guessable sorts gained cases (q1-grain stage 2: four samples, one with two hidden atoms;
  q2-core stage 6: five suspects; stage 7: a gained electron; q5-assay stage 1: a two-element sample). Miss messages name what the table
  shows that disagrees and no longer give the reasoning; hint rung 1 names the control and no longer explains how to operate it.
  **Charged plates (`q2-core` stage 3):** `speck` pieces carry only a hidden `props.charge`; the `field` fixture (a backdrop with a bed tray
  and a "Switch On" key) tags each speck in the bed `bent` or `straight` from that charge (`atoms.js` `run()`), draws the two paths with their
  counts (`paintField`) and stands two plates in 3D (`dress3d`, `lab-props.js` `buildChargePlate`). Stage briefings were removed from the Tallow
  benches: the Tour (`table/tour.js`) explains every tool, now also the drum and the pan counters.
  **Predict first (2026-10-23):** `q2-core` stage 1 is a predict stage (three model cards and a "My prediction" slot, no instrument) and stage 2
  fires the beam; `q5-assay` stage 5 predicts the one-bin balance and stage 6 tests it. The guess rides `engine/predict.js` (a synced session
  flag), and the test stage's `prompt` and `reward` are getters that read it. `q3-catalogue` stage 7 lost its behaviour token (no instrument
  tests it). Stage totals are now 330. **Reward models:** `reward.model` specs on `q1-grain` 5-6, `q2-core` 2/3/5/7, `q4-ledger` 2/5 and
  `q6-weigh` 2/5; geometry in `engine/model-parts.js`, viewer `ui/model-viewer.js`.
  **Math explainers (2026-12-17):** a stage's reward explainer is one of `reward.model`, `reward.anim` or `reward.math` (never two).
  `reward.math` and `briefing.worked` share one spec, `{ find, key?: [[symbolTeX, words]], steps: [{ tex, say }] }`, rendered by
  `ui/math-explainer.js` (`mountMathExplainer`; `mathText` gives plain text for checks). Steps appear one per click ("Next step", then
  "Start over"); earlier steps stay on screen dimmed; `\hl{...}` in a step's `tex` marks what changed in that step and is lit amber only on
  the newest step. `tex` is raw LaTeX (no `$`, doubled backslashes in JS); `say` is one or two plain sentences, what was done and why.
  The briefing case is mounted in the tour card (`frame.js` `.lq-mathx-slot`), the reward case in `frame.clear()`. `verify:mathx`
  checks the shape (find ≤16 words, 2–7 steps, every step after the first has `\hl{}`, `say` ≤32 words, no `÷`), that every one renders
  in KaTeX, that a stage with a briefing case has a reward explainer, and that no quest still uses the old `worked: [` list.
  **The Tour** (`Tour` key, and stage-one briefings) is built from the table, not the viewer: `table/tour.js` `tourSteps(table, {intro})`
  gives one step per fixture and per kind of piece on the stage, `frame.setTourSteps` holds them, and `frame.showBriefing` runs them (bare:
  unmet ones only, flags `tour_<kit>_<what>`; `force`: all). It works at `3D Off` too.
  **Story animations (Vess's debrief, folded in):** `src/story/quest-story.js` (data: a scene, 3 to 5 `beats` of `{to, say}`, and a `filed` line),
  `src/ui/story-scenes.js` (2D painters, pure functions of `t` and an ambient `clock`, built on `src/ui/story-kit.js`: shaded balls, hard shadows, tags,
  leaders, brackets, a beam balance) and `src/ui/story-anim.js` (the player) end each Tallow quest, hooked in `stagerunner.js` `next()` in place of
  `frame.showDebrief`; a quest with no entry still ends on its `DEBRIEF` card. A beat's `to` is the scene time its picture ends on, so each line of Vess is
  said over the phase of the scene that shows it; the player moves `t` from one `to` to the next, prints the line through `createTransmissionElement`, and
  steps on Next/Back/Enter/Space/arrows (a printing line finishes first), Skip/Esc leaves. `kit.setLabelScale` grows printed labels on a small canvas (a
  phone); `verify:story` paints every scene at every beat. The Tallow painters (`story-scenes.js`) and the boss finales and two benches
  (`story-scenes-finales.js`) are authored in 1280 x 720 units with one phase for each line of Vess; the other worlds' painters
  (`story-scenes-ligar.js`, `-bellows.js`, `-ember.js`, `-lanternfall.js`) were drawn on 960 x 540, so `legacy()` in `story-scenes.js` runs them in those
  units scaled to the canvas, and their `beats` are spaced evenly over the scene's one sweep of `t`. Their helpers (`disc`, `line`, `text`, `ground`) are the kit's,
  so every scene shares the plate, the shaded matter and the hard shadows. A new boss follows the finale shape (lit bench by bench .0-.25, settles .25-.5, gives up
  its find .5-.75, into the Case File .75-.92, brackets to the end). The pre-rework player, painters and data are in `archive/2026-10-25/`. `Table3D.dispose()` must flag itself disposed before `unmountScene(this)` (the stage disposes its active viewer: infinite
  recursion otherwise, leaving the stage UI up and the router dead); `disposeLearnQuest` and `LearnFrame.dispose` guard every step.
  The star map draws planets, names and rings only (no acts, no light-years, scattered positions); Tallow's crates are chipped, rusted
  and rounded (`createSalvageCrateTexture`, `boxUVs`).
  **Ligar's tables are dressed in the mine's own gear** (2026-10-22 audit; Ligar is off `tools/layout-legacy.json`): `engine/ligar-props.js`
  builds the model atom (a polished ball in an iron collar, its painted face printed on the crown), the ore block (a rough-hewn body of its own
  rock with a sawn, glazed face carrying the kit's picture), the salt specimen, the pair tag, a club hammer, clip leads, tongs, the stamped
  tool caps, the hub and its arms, the enamel tiles that molecules, streams and orbital cards stand on, and the frames instruments are set in
  (`buildBoardDeck` a timber survey board, `buildHotplateDeck` a cast-iron plate). `Table3D` asks for them only when its `skin` is the world's id
  (`stagerunner` passes `ctx.world.id`), through the same optional kit hooks as Lanternfall plus `deck3d(f, {w, d, mats, skin})`, and `piece3d`'s
  context carries `skin` and `faceInfo()` (the face and the colour it carries). A piece's group may set `userData.joinY` and a join is then a
  steel rod between the middles of two solids. The mat runs the length of the bench and is lit a little from within (`emissive`, so a mine at dusk
  does not print black on black); the lean-in frames `usedRect` (`table/audit.js`: what is on the table plus room to work), not the whole mat.
  **The orbital kit's overlap track stands its combined orbital up in 3D** (`kits/mo-3d.js`, `dress3d`, 2026-11-20): two marching-cubes surfaces
  per sign of `blendAt` (faint edge |ψ| 0.15, solid core 0.45; bone +, green −), p lobes up and down, sign markers beside each lobe on the outer side, level with it, drawn at
  0.45 of the flat picture's scale so the Distance dial behind stays visible. It eases to a new distance and passes through zero as the Signs
  dial turns one orbital over, re-cut (`blendGrid`) at most 30 times a second and only while moving. At `3D On` the flat cloud is not painted
  (`b.bodies`), leaving the energy level; `3D Off` paints the flat cloud as before.
  **Every table has Undo and Start Over** in the foot dock (`stagerunner.js`: `history`, `holdBase`; one move is a whole drag or two taps, a dial
  dragged is one step, Start Over is itself undoable); `verify:table` replays it. A tool laid on a block is on top (`onTop`) and can always be
  lifted off. **Words:** the trays are *sorted into* ("Sort each pair into a tray by ..."), never "trayed"; the Lewis slate says "N OF M LEFT",
  not "TRAY"; a bond sits in "the gap between two atoms", never a "joint"; a loose tool carries no how-to caption (the Tour says what it
  does; a caption is kept only for data the stage needs, such as a dropper's "+2.0 mmol/L") and every
  stage-one briefing ends "Press Submit when the table shows your answer."
- **Only necessary words on a table (2026-12-16).** An instrument's title that only names the instrument is not printed
  (`table/layout.js` `INSTRUMENT_NAMES`, `printsTitle`; kits that print their own title ask `printsTitle(f, { own: true })`); a title
  that carries content (the substance in a flask, which vessel is which, a data card's heading, an axis) is. A tray or slot label that
  only names the place ("Sample", "Holder", "Tray 2") is not printed either (`PLACE_NAMES`, `printsZoneLabel`). Opt back in with
  `props.showLabel` on a fixture or `showLabel` on a zone, only where two like things must be told apart. The choice bar prints a
  heading only for a prediction. How to use a tool belongs in the Tour, never on the plate.
- **Layout score (2026-12-16).** `node tools/bench-layout-report.mjs [unitNN[/quest]] [--text]` scores each stage: fill (share of the
  framed rectangle covered by zones, fixtures and pieces), screen (share of the free glass the frame covers: a table much wider than
  about 1.6 : 1 leaves bands of floor above and below at the 55 degree lean), words painted, and bare tables. `npm run verify:layout`
  ratchets each stage against `tools/layout-fill.json`; raise the floors with `--write` after re-laying a world.
  `node tools/bench-shots.mjs <dir> <unit/quest[:stages]>` screenshots benches headless; `tools/bench-sheet.py` makes contact sheets.
- **The leaned-in camera holds its pose** until the player turns, hovers or steps (`bench3d.js` `writeLean`, `L.hold`): in a walkable
  world the walk's colliders and head-height easing used to push it down and sideways, tilting the table so its far edge slid under
  the prompt strip. The table frames from no closer than 1 m (`table3d.js` `leanMinDist`, was 1.6 m, which left small tables small).
- **Tabletop layout:** Prompt strip (`.lq-tstrip`) pinned at top, foot dock (`.lq-table-dock`: Undo, Start Over, Hint,
  Submit) pinned bottom; sorting answers are trays or rails arranged by dragging into place; in 3D the camera leans in
  over the plate framing `usedRect`. Overworld card (`.learn-quest-overworld .lq-body`) is flat prose: prompt, reading,
  keys, run-in reward; `Hide Panel` folds to a `Stage Panel`/`Submit` dock; containers are `pointer-events:none`.
- **Tour:** no Vess modal opens on a stage. Quests call `showBriefing()` on stage 1.
- **Per-world notes:** Tallow `q1-grain` … `q6-weigh` (atoms/elements/mixtures; inside an atom — the
  clip-on charge needle stays on; periodic table; isotopes/ions; atomic mass — a balance weighs, it
  never divides; counting by weight — the mole is *discovered*). Tallow is one process line walked from the
  pad inward (`tools/gen-tallow-layout.mjs`: brine pans, evaporator row, cracking towers, pipe bridges,
  the 22 m conveyor tail-east/head-west, weigh hopper and bagging line, loadout scale beside the hauler)
  and each bench stands at its quest's step, inside one of the plant's buildings (site rebuild 2026-11-19, see
  the **Tallow** entry below): 1 sample point at the conveyor tail in the evaporator hall, 2 instrument room under
  the row (the sub-level: floor -5.6, roof -0.85, two evaporators stand on its roof on girders and columns
  inside; stair between them, z -31…-22), 3 control house (desk in front of the relay room's glass and the record
  wall), 4 a cracking tower with its sample-cooler skid in the tower's base house (the tower is part of the host),
  5 weigh hopper hung under the belt's discharge (`CONVEYOR.outlet` in `plant.js`) in the head house, 6 sack scale
  + bucket elevator in the bagging shed. Hosts are `tallow/stations.js`
  builders; `site.pos` is the bench centre, every facing is cardinal, a host's landmark carries `host:
  <siteId>` (a bench is inside its host's footprint; the data check exempts only that pair); the cased
  instrument is the one unsalted, less rough thing on the machine. `t1.siteDescriptions` is gone (nothing
  read it). Lanternfall `q1-wave` … `q9-absorb`
  (plain labels until the word is earned; honest plates; box rack magnet measures the REAL sample;
  `q5-numbers`/`q9-orbitals` are beyond the exam, which the play text never says). Lanternfall's site (rebuilt 2026-11-18, `docs/archive/2026-11-26/plans/lanternfall-world.md` "Site rebuild") is a glacier tongue
  ending in an ice cliff on a frozen lake. `lanternfall/glacier-plan.js` (pure) declares the walk on `lib/workings.js`: a
  loop of open volumes round the lake (the south yard, the east ablation valley in grades and landings, a crossing over
  the glacier at 14 m, the west valley), spurs down to two caves on the lake ice and down a crevasse ramp, the crawler's
  tailgate, and ten rooms each behind a door volume; the one height field (`height`); the mesh's `surface` (the land over
  a room buried in it, less the band on its door's side, so the terrain never skins a doorway); `cutFaces()` and
  `shoreEdges()` found from the walls; `coverSpec()` (one box per room). `lanternfall/ground.js` draws the terrain, the
  lake's ice (its own level mesh, the walk and the cave floors cut out of it), the cut faces in section, the shore's
  pressure-ridge slabs, the snout, the crevasse field (drawn, since a crack is narrower than the 3 m grid) and the far
  country. `lanternfall/stations.js` builds each host as its room's shell (`phys: 'ground'`, merged per material by
  `lanternfall/kit.js`) plus machinery plus `buildBayBench`: 1 flume cave and 9 ice-hole cave under pressure ridges on the
  lake ice, 2 crib-and-set vault in the moraine under an aurora mast, 3 meltwater barrel in the glacier's margin, 4 the
  drilling crawler's hall up its tailgate, 5 the records tent in a crevasse and 6 its annexe cut in the ice, 7 a chamber in
  the nunatak's rock, 8 dry-stone walls under an erratic, 10 the dome on its platform. A buried room draws a portal: the
  land's face at the outer plane with the door cut through it and a lined passage. `host-plan.js` holds only structure,
  kind, skin and plate. The Lantern-Eater's ground (`BOSS_ARENA_SPOTS['boss-eater']`, the yard's west end) is
  `glacier-plan.js` `ARENA`; `verify:lanternfall` holds the two together, every reachable cell inside the walk, nobody on
  the open lake, and every host's machinery inside its room. Traps met: a lift term `max(y, k * v)` whose mask is nought
  clamps ground below 0 m up to 0; a rack bench at heading pi missed one drag in `q5-numbers` stage 5, because `snap.js`
  `pointFor` aimed at a point equidistant from two boxes and float drift from the turn broke the tie (fixed: a spoke must
  win by `DROP_MARGIN`); Bench 5 still faces west. Ligar `q1-joins` … `q9-orbitals` (Lewis
  board has one rule: H and F share one pair; domain rig puts every angle behind a protractor; formula
  unit earned in `q2-lattice`). Ligar's benches are built INTO its workings (`ligar/hosts.js`, nine hosts
  returning `{group, bench, benchLocal, colliders}`): 1 slab-dressing yard at the quarry's west face, 3 crusher
  inspection deck and 4 scale-house desk on the east deck, 5 mine substation at hill A's main portal, and
  underground 2 ore drift (the forge is here; the lava tube is an empty quarry feature), 6 drill chamber,
  8 survey station at the junction of three drifts (all hill A), 7 sump and 9 hoist chamber down hill B's
  decline. **Hills are not climbed** (`ligar/mine-plan.js`, pure data shared by generator, world, guide and
  verifiers): a hill is a rounded block added to the height field in two steps, closed by a ring of colliders
  except at its cuttings (terrain holes dug back to a portal); a working is an axis-aligned volume with a floor
  (flat or graded ≤ 6°), roof 4.4 m, openings that meet their neighbour on one plane at one height; so
  `getTerrainHeight` stays single-layer (`mine.floorAt`) and no call site takes a height. Chambers are 11.2 × 11 m
  (back wall 3.1 m behind the plate, front 7.9 m before it; wall faces stand ≤ 0.3 m proud, columns cut flat).
  Walls/floors/roofs are `phys: 'ground'` (`ligar/mine.js`); sets, rail, duct, cable and lamps are bodies. **Under a
  hill only lamps light**: `setLigarCover` + `applyLigarAir` take the sun and the sky's fill out of every fragment
  in a working's box (8 roofed volumes per hill, 2 hills; falloff at portals), so a phone with no shadow map is as
  dark as a desktop with one. `LigarWorld.routeTo(siteId, from)` is the guide's way in (portal, doorways); the
  waypoint carries `siteId`. Generator: `tools/gen-ligar-layout.mjs` (JS: floors are laid from the real height
  field). Bellows `q1-knocks` … `q6-real` + `boss-compressor` are tables on the gas kit
  (`table/kits/gas.js`: cylinder rigs, tanks and a common tank, a scale, a pinhole, a tube, a walk; every reading goes
  through `gasdata.js`'s planners); knock counter is the real impact rate; sealed tanks print no gas; words plain until earned.
  The benches are rooms inside the works' structures (`bellows/stations.js`, footprints in `bellows/host-plan.js`, site rebuilt 2026-11-18,
  see the Bellows entry below): 1 inside the sphere's skirt, 2 the Compressor tower's base hall, 3 the meter house inside the piston holder,
  4 the gondola under the moored bladder, 5 under the bladder on its cradle, 6 the cold box's foot; field point `drawoff` only (`gauge` and `bleed` were retired 2026-10-23, the first a copy of what the bench held and the second a lock); the Compressor's arena is kept on open ground. `GasRig` is retired. Ember Reach `q1-flow` … `q7-gibbs` + `boss-crucible` are tables on the heat kit
  (`table/kits/heat.js`, with `heat-read.js`, `heat-draw.js` and `engine/heat-props.js`): blocks that touch and settle on one temperature
  (the only join), a lagged cup with a mouth (a slot) for a hot block or a charge of chemicals and dials for heat, water, moles and the
  lid, energy shelves (built by a dial, reversed by a dial, or drawn on a card), a bond crank, a ledger of bond chips lying in the
  Broken and Formed trays, equation cards turned (Flip) and scaled (Larger, Smaller) in a stack tray whose fixture prints the equation
  they leave, cells for particles with a Log key, a chamber that is Shaken, free-energy plots walked by a temperature dial; every
  reading goes through `thermodata.js`'s planners, and a plate prints what the instrument reads (`hideHeat`, `hideDG`,
  `hideSum`, `hideNet`, `hideCrossing`, `hideTug` and `hideCost` on the fixture whenever the stage asks for that reading).
  Numbers are markers on the old grids, cards in a slot, or a `selector` dial of four real slips; "why" stages are predictions (Run
  tests it) or marked statements (`note` cards). `Calorimeter` and `thermomount.js` are retired. A control that does
  nothing fails `verify:learn`. The hosts are the field's working points (`ember/stations.js`, footprints in `ember/host-plan.js`):
  1 the heat-exchanger plates on a wellhead, 2 a railed sampling shelf at the spring's edge (facing out, the spring behind the plate),
  3 the habitat's boiler room, 4 a sampling coil over a fumarole, 5 the separator and its two routes, 6 the silencer bay, 7 the turbine
  hall's control room; no field points (`flowline`, `edge` and `coil` were retired 2026-10-23: each carried a copy of what the bench held). Record in `docs/archive/2026-11-26/plans/ember-reach-world.md`.
  Its world is a hydrothermal shelf in a caldera under sulphur haze: a banded hot spring at the middle, the
  seven hosts on a 54 m ring (the spring shelf at 24.5 m), a vent field (fumaroles,
  a geyser, mud pots, sinter terraces), the geothermal plant, and the caldera main (an elevated pipe walked
  under, lifted into an expansion loop over the lane north) to a railed rim over a lava lake. The Crucible is
  fought in front of the loop (`BOSS_ARENA_SPOTS` = the JSON's `arena`). Round props are never turned as a
  group (`SELF_TURNED`); the lava lake (`M.magma`) is the one emissive surface that is not a lamp.
- **Gating of copy:** the guide modal (`quest-guide.js`, `QUEST_GUIDE`/`getQuestScience`) is archived in `archive/retired-2026-10-22/` and nothing reads it; don't duplicate its copy into prompts.

**Mirrowen's kit and benches (2026-10-30; spec and build record `docs/archive/2026-11-26/plans/mirrowen-world.md`, audit `docs/archive/2026-12-13/mirrowen-audit.md`).** The matter kit (`table/kits/matter.js`) extends the heat kit (`...HEAT_KIT`, so the cup, plaque, marker, selector, phase box, rail and the note, tag, stmt, num, chip, shift cards are the heat kit's) and adds the molecule card `mol` and the probe in `matter-draw.js`; every other instrument is registered by its bench's own file through `matter-registry.js` (`registerFixture(kind, {paint, run, dress3d, settle})`, `registerPiece(kind, {kind, paint, faceKey, piece3d, printed})`): `matter-window.js` (press and tank, window, balance, jars, molecule boxes: q1), `matter-vapour.js` (flask, surface plate, equal boxes, jar: q3), `matter-tester.js` (solid tester, solids: q4), `matter-curve.js` (heating curve, cooler, phase map: q5), `matter-flask.js` (the flask bench and `sample` card: q6), `matter-strip.js` (strip, filter, still, boiler, plan: q7). Data is `engine/matterdata.js` (the CRC enthalpies of vaporization, hydration enthalpies, Antoine fits, water's phase data, the chromatography model) and one `matterdata-<name>.js` per bench. `q2-grip` stages and `boss-undertow` are the only places the probe is used; the boss phases rebuild a bench's table with a new case. `table3d.js` gives Mirrowen's mat (skin `unit06`) more of its own light (0.62 against 0.34), because its hosts stand in a cold grey light. Traps: a card prints one row per line of text (name, mass, reading); a tray's `cellH` must be a card tall and the table taller where it is not (`bounds: { w: 150, h: 72 }`); a rail beside a tall fixture lies a label below it; add an epsilon before `toFixed` on a value ending in 5; `LEAKS` in `tools/lib/mirrowen/<quest>.mjs` are 1-based and apply to every refusal, and a tray label quoted in a refusal is not a leak. Both the chromatography strip and the still are simulations and say so on the bench.

### The choice bar: multiple-choice answers (2026-12-10)

A stage whose answer is one plain-text card dropped into one slot (a prediction, "which explanation", "which number") is answered from the **choice bar**, a row of keys over Submit, not by dragging. `src/learn/table/choice.js` holds it: the stage declares `choice: { slot, options }` (a `prediction` table is always one), the table state is unchanged (the cards still go in the slot, so every `check()`, SOLUTION and MISS is as before), and a pick is the ordinary `place` / `predict` action. The views draw `viewOf(table)`: the option cards hidden and the slot gone; `commit-gate.js` reads through the copy to the real table. In the deck the bar sits between the banner and the keys; leaned in at a built table it rides in the foot dock, and `bench3d.js` `measureLeanReserve` frames the bench above it.

Cards that do anything else on the bench (go in an instrument, get tested, complete an equation) and options that are 3D models, specimens, vials or colours stay as cards. `npm run verify:choice` (`tools/verify-choice.mjs`, scan in `tools/lib/choice-scan.mjs`) fails on a card-in-slot stage that neither declares `choice` nor is listed in `tools/choice-exempt.json` with its reason, and on any wording on a choice stage that still says to drag a card or use a slot.

## Worlds, ship, voyage (3D)

- **The walk meets what is drawn (2026-12-06).** `fps-controls.js` holds the player off the listed colliders AND
  `walk-grid.js`'s map of the drawn scene: every opaque triangle between knee (0.4 m) and head (1.85 m) above the
  walking height marks its 0.1 m cell solid; a surface under the knee (pad, grating, brine) lifts the feet
  (`floorAt`). Built per world and for the ship in 6 ms slices on entry (`stage.walkGridFor`); colliders alone
  until it is ready. Not solid: `phys: 'ambient'`, `userData.walkThrough`, crew, ship doors (`name 'door'`),
  see-through/glow materials, and the terrain mesh (read as floor only: its hole rims would wall off cave mouths).
  Moves are sub-stepped at 8 cm so a slow frame cannot step over a thin wall. A shell tagged `phys: 'ground'` is
  still read: its rails and hoppers are solid. `verify:walk` holds the walk on test scenes and every spawn,
  approach mark and ship station as standable and reachable; `world-shape-checks.flood` reads the grid too.
  Traps met: Lanternfall's records-tent annexe door had its span on the wrong axis, so no hole was cut and
  ice was drawn across an open doorway; the quarters nav station stood 0.2 m off the bunk.
- **Every bench is part of its host and is checked from the lean-in view (§2.6).** Benches are built into their world's machinery, clear the bay envelope, and frame their active pieces inside the free glass at all supported aspects.
- **Graphics:** `3D On` (T4, default) and `3D Off` (T1, DOM-only). A phone is not disqualified from T4
  (`isT4Capable`); DPR capped 1.5 everywhere (a Retina Mac too: with MSAA, 2x costs 1.8x the pixels for no
  visible gain) and no shadow map on handsets. **A measured tier is never written down,
  only a chosen one** (`gfxTierPref`); the tier is decided once at page open. Resolution is paced on
  planets only (`paceResolution`, `res-pace.js`: a window of 60 frames with more than a fifth of them late steps
  down a quarter; one-off spikes never count, since every step reallocates the canvas
  and the post-effect buffers, a freeze in itself). On a phone the step comes during the first visit and is kept for the next. **On a computer it never comes in sight**: it is noted
  and put on behind the loading plate of the next visit to that world, for as long as the page is open (`newDeskPace`), and a dense screen never goes below one pixel to a CSS pixel. `verify:pacing` holds it. The live sun shadow counts only casters
  in or near its box (`castersMoved`). In the dev build `hitch-log.js` prints `[hitch]` lines naming what happened
  around any frame gap over 80 ms.
  Shaders compile and textures upload when a world is built (`warmWorld`), during the flight. Loop capped at 60 fps.
  The sun's shadow map is re-drawn only when its box moves, on a slow safety tick, or while an open bench is
  moving: `warmWorld` marks the scene's children as the world's own (`markWorldOwn`), and each frame at a bench
  `visitorsMoving` fingerprints everything else in the scene (the pose of each node over a visible shadow caster,
  the caster's geometry and instance buffer) and answers true while it changes and for 0.3 s after
  (`world.benchMoving`). Nothing that stays over the live canvas carries a `backdrop-filter`.
  After `mergeStatic` has baked each prop, a world that has a renderer runs `consolidateStatic(scene)` (pbr-kit.js):
  baked meshes with no `noMerge`, `mover` or hidden ancestor are moved into the scene's frame and merged per material
  per 40 m square (the squares keep frustum and shadow-box culling), as top-level meshes named `static:<material>`.
  The props' groups, `partBoxes` and colliders stay. Node checks build worlds with no renderer and see them unmerged.
  `tools/perf-worlds.mjs` and `tools/perf-bench-rest.mjs` report the cost headlessly.
- **Worlds** (Erebus `world.js`+`erebus/`, Tallow `tallow.js`+`tallow/`, Lanternfall, Ligar, Bellows,
  Ember Reach `ember.js`+`ember/`, Mirrowen `mirrowen.js`+`mirrowen/`, each laid out by `tools/gen-<world>-layout.*` into `world-data/*.json`):
  each is one analytic height field + one grid to the horizon, ONE sky function that is also its fog and
  its PMREM environment map, a PBR kit (`materials/pbr-kit.js`: maps agree; OpenGL-style normals —
  never compensate per material, `verify:normals`; `aoMap` uses uv2; `mergeStatic` bakes props, keep
  `noMerge` for anything addressable). The five Learn worlds share one arrival/render path
  (`enterLearnWorld`, `isLearnWorld`; a `worlds3d.js` entry's `key` is its voyage/`worldFor` name); a site faces its `approachPos`; a site's data `label` is `Bench N - <topic>`,
  ≤6 words, sharing a word with its quest title (Star Map, guide and `[E]` prompt read it; **no sign stands
  in any world**). **Every bench is built by `buildBayBench`** (`three/bench-bay.js`): the 4.8 × 1.3 m plate at
  0.95 m, a frame `skin` (`shelf`, `desk`, `deck`, `ledge`; dress only, never size or anchor), the cased
  instrument slot each world dresses itself, the key rail and one indicator. `BENCH_BAY`/`bayBoxes()` are the
  clearance volumes (plate, work = measured instrument reach, panels, behind, approach) in the bench frame;
  `verify:bench` fails any world body inside one except what `tools/bay-legacy.json` still waives (a
  ratchet: a rebuilt bench's line must be deleted, and new hosts get none; the file is empty now). A host leaves the bay empty by standing machinery to the
  sides (|x| > 2.8), behind the plate (z < -2) or above 2.4 m. **Only lamps are lit**; a lamp is a `lampMark` in a
  `LampPool` (fixed light count — a changed count recompiles every material), never a `PointLight` outside it.
  Shadows are re-drawn only when something moves (`shadow-pace.js`); sky is drawn last of the opaques
  (`SKY_RENDER_ORDER`; a world's opaque material must not set `depthWrite:false`).
- **Shared site layers (world-distinction groundwork, 2026-11-13):** three modules a rebuilt world's site stands on; every option is opt-in and the defaults are Ligar's.
  `three/lib/workings.js` (`makeWorkings(volumes, opts)`, pure data, no THREE): rooms as axis-aligned volumes with flat or graded floors that meet at doorways; it derives wall
  segments, wall colliders, terrain holes, cover boxes and the guide's door-by-door route. It is the world-neutral half of `ligar/mine-plan.js`, which now builds from it and keeps
  the hills, the ring colliders and the basalt constants. Opt-ins: a per-volume `roof`, `openKinds`, `outdoorDoors` (a door in a building's wall is a way in from open ground), and an
  opening with `pass: false` (a railing over a drop or a window: no wall drawn, the walk still held out, never routed through).
  `three/lib/cover.js`: `coverLightChunks` is Ligar's sun-and-sky removal, lifted (Ligar's shader text is unchanged); `makeCover({ sun, boxes, openings })` is the same mask for stock
  materials and `THREE.Fog`, with a per-box `sky` residual, a normal `push` so the outside face of a wall on a box's own plane stays lit, and `openings` (roof slots, windows, doorways)
  through which the sun still reaches a covered fragment: a light shaft with no shadow map. Call `cover.applyTo(scene)` after the build and again for late materials (a deployed
  instrument). The mask holds 20 boxes and 9 openings (8 until Teeter's ninth room needed its door, 2026-12-31); the counts size shader arrays, so they are fixed (about 80 uniform vectors: a handset's fragment shader has few to spare). Since the WebGPU port (2026-12-11) the mask is a TSL patch (`gpu/patch.js`), built for both backends by `npm run verify:shaders` (the old GLSL checker is archived under `archive/2026-12-11/tools/`).
  `tools/lib/world-shape-checks.mjs`: bench ground span, housing, shared layouts, one circle, two columns, plates in view, the flood fill, and low bodies over walkable cells
  (single floor). `tools/world-shape.mjs` prints through it; a rebuilt world's `verify-<world>.mjs` calls it as checks. Traps: the cover test at a wall's own plane reads covered
  without `push`; a shaft needs a real hole in the roof or wall as well, or a desktop's shadow map closes it.
- **Tallow** (`unit01`, `three/tallow.js` + `tallow/`, `tools/gen-tallow-layout.mjs`, `tools/verify-tallow.mjs`; site rehoused 2026-11-19, `docs/archive/2026-11-26/plans/tallow-ligar-world.md`
  section 5): THE PLANT'S BUILDINGS ON A FLAT PAN. The ground, sky, plant and pit are as before; five benches moved indoors. `tallow/hall-plan.js` (pure data, no THREE; the
  one declaration the world, the generator and the checks read) declares each building in its site's host frame (`room` inside faces, `roof` gable-x/gable-z/mono-x/mono-z/flat
  with `low`/`high`, `doors`, `slots` (a belt's way through a wall, closed to the walk), `windows`, `lamps`, `kind` clad/block/plinth, `sky`, `shed` for rooms of one building) and
  derives wall strips with sloped tops (`wallPieces`), colliders less doors (`hallColliders`), door points, cover boxes (a second, narrower box under a pitched roof so the roof's
  underside is covered and its top stays lit) and the door-by-door route (`routeTo`; `tallow.js` walks each blocked leg round on a 1 m grid A*). `tallow/halls.js` builds a
  building into its host's group (one object with the machinery): slab (`phys: 'ground'`), walls (profiled sheet over a kerb or plinth, its trapezoid ribs every 0.3 m drawn by `wallSheetMat`, or blockwork), H columns,
  rafters and purlins, corrugated roof at 0.2 m pitch, shutter boxes, luminaires on rods. Inside a building's slab `getTerrainHeight` is its floor (the highest crust under it +
  2 cm; the head house and bagging shed share one). `makeCover` is applied after the salt and air patches (10 boxes). Traps met: the belt's tail hood stands 3.7 m high and
  1 m to the side of the belt's line, so anything over the tail must clear it; raising a host 5 cm onto a slab pushed the weigh hopper's lamp into the belt head (the lamps moved
  off the belt's line, which crosses the whole head house); a host that is baked loses its parts' names, so the extent check builds a second, unbaked world; the old pad, belt
  tail and pit gauge board had low bodies over walkable ground that the single-floor check found, now collided.
  **Big works (2026-12-27):** the salt dome, stacker, crystalliser house, tanks, railway, pipe racks, vehicles and yard gear are in `tallow/works/`, placed by
  `works/works-plan.js` and joined up in `works/index.js` (record: `docs/plans/tallow-structures.md`). To add one: a builder on the `Works` kit, its place in the plan,
  a `put` in the index; colliders are read off its parts. `node tools/blender-stills.mjs <outdir> name:x,z,h,tx,tz,ty` renders Tallow with no browser (`--world=kettle` another world, `--near=16` only what stands that close, `--set=file.mjs` a scene of your own in that world's surfaces).
- **Tallow realism pass (2026-11-26, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-tallow.md`).** Photographed CC0 surfaces through a shared,
  opt-in loader: `materials/texture-pack.js` (`loadTexturePack` / `dressFromPack`) fetches `public/textures/<world>/<name>_{diff,nor,arm}.jpg`
  after the world is built and swaps them into the map slots the procedural materials already hold (same program, no
  recompile), uploading each with `renderer.initTexture` during the flight; nothing is fetched with no renderer (Node
  checks), no DOM or below T4, and a failed file leaves the procedural map. `arm` is R=AO, G=roughness, B=metalness,
  three's own channel order. Two opt-in `pbr-kit.js` patches came with it: `addWorldVariation` (world-space tone and
  roughness drift, anti-tile second sample, optional run streaks) and `addWorldBoxUV` (box-projected world uvs for
  stock boxes). Tallow's ground shader takes contact occlusion as distance fields (`setTallowContacts`) and a
  photographed grain (`setTallowGrain`); salt drifts at hall feet are `phys: 'ground'` and stay within 0.5 m of the wall.
  Its packs, crust and grain were retired by the pass below.
- **Tallow photographed (2026-12-23, `docs/plans/tallow-photoreal.md`).** Every surface, the sky and the loose props are scans. `tallow/pictures.js`
  holds one texture object a picture, filled in `prepare()` before the world is shown (`stage.js`); phones fetch `real/small/`. `tallow/skin.js`
  (`userData.skin`, `skinMean`) lays them by world metres: a material's `color` is only a tint, so anything that wants its colour must
  multiply by `skinMean` (the light bake and the pixel map do). A hall's `roofLights` in `hall-plan.js` move its roof sheets, its cover openings, its sun shafts
  and the light on its floor together. `world.eye` scales the exposure of the world's own draw (halls 1.7, pit 2.1, more on the pooled lamp tier).
- **Lanternfall photographed (2026-12-23, `docs/plans/lanternfall-photoreal.md`).** Tallow's method, now shared in `src/three/materials/` (`pictures.js`, `skin.js`,
  `pieces.js`). The far country is measured elevation as a polar map from the lake (`vista.js`; its box is `vistaMesh.userData.box`). `glacier-plan.js` lifts are blends, so
  two slopes never meet in a crease. `kit.js` `Buckets.build` takes `cell` (split by map square) and a shadow test. `lookIn` in `lanternfall.js` draws a room only from inside
  or in front of its door: anything new in a room must be a child of its host group to be hidden with it. Snow and ice give the 3D Off map their night colours in
  `userData.onMap`. The pass below is retired but for its `plate` pack (Thornmere) and `chunkGeometry`.
- **Lanternfall's grand works (2026-12-27, `docs/plans/lanternfall-grand-works.md`).** `lanternfall/works/`: lighthouse, ropeway, wind towers, airship wreck, dish,
  winter camp, lake works, summit station and room fittings, on `works/kit.js` (`Works` extends Teeter's `Assembly`; `solid()` makes a mesh from a
  field). To add one: a builder in `works/index.js` `BUILDERS` that returns `{ groups, update?, light? }`; a new outdoor material goes in
  `WORK_MATERIALS` (and in `stations.js` `WORKS_OUT` if a room wears it outside). Keep clear of the ship's berth (x 4..39, z 49..67). `verify:lanternfall` holds that nothing floats.
- **Ember Reach's grand works (2026-12-27, `docs/plans/ember-grand-works.md`).** `ember/works/`: a drilling rig, wells and steam lines, separators and a steam
  bridge, condenser, two cooling towers, switchyard, a cable-stayed station over the lava lake, a ropeway, sulphur works, terrace yards, a lava river and
  basalt columns, gallery fronts, and one large machine a room. `works/kit.js` (`EmberWorks`, on Lanternfall's `Works`) has the plant's parts: pipes, valves,
  vessels, pumps. A new work needs a rectangle in `FOOTPRINTS` (`works/index.js`). Art only: the walk is unchanged.
- **Ember Reach photographed (2026-12-23, `docs/plans/ember-photoreal.md`).** Every surface, the sky, the rock and the loose props are scans. The parts
  Tallow made first are now shared in `src/three/scan/`: `store.js` `pictureStore` (which pictures a world waits for, and phone sizes), `skin.js`
  `wardrobe` (skins laid by world metres; `shift`, `panels` and `pitch` for sheet goods, whose second reading must be moved and never turned) and
  `pieces.js` `pieceStore` (packed models). Ember's own: `land.js` (the ground, whose far country is weathered offline into `real/land.bin`), `ground-real.js`,
  `scarps.js` (cliff scans along each road cut), `air.js`, `lake.js`, `door-light.js`. A change to the land in `caldera-plan.js` means remaking the
  land files, `ember.json`, the lightmaps and the pixel map, in that order (the plan lists the commands).
- **Lanternfall realism pass (2026-11-27, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-lanternfall.md`).** Second user of `texture-pack.js`
  (six packs in `public/textures/lanternfall/`, 2.8 MB, T4 only, graded by `tools/textures/prep_lanternfall.py`).
  Lanternfall calls `loadTexturePack` + `dressFromPack` itself so a pack can be used for its relief
  only (`{ diff: null, nor, arm: null }`: the ice faces take the rock photo's normal and keep their own colour) and so
  a metal's paint can move into `color` when its neutral photo lands. Three reusable things, all in Lanternfall's own
  files: `lanternfall/kit.js` `chunkGeometry` / `Buckets.chunk` (a seeded, rounded, worn, chipped block that only ever
  loses material inside the box it replaces, so swapping a box for one cannot open an overlap or reach a bay);
  `lanternfall/ground.js` `bakeContactShade` (contact darkening baked into a ground mesh's vertex colour from cut faces,
  footprint boxes and circles, no per-frame cost); and the `initSurfaces` pattern: shader patches (`addWorldBoxUV`,
  `addWorldVariation`) go on AFTER the build, on the material and its kit-made `__vc` twin, because `Material.clone`
  copies `userData` (the patch flags) but not `onBeforeCompile`. A material that had no maps is given a neutral
  procedural set (`grainSurface`) graded to the photo's mean, so the slot exists to swap into and the tone holds.
- **Bellows photographed (2026-12-23, `docs/plans/bellows-photoreal.md`; replaces the realism pass of 2026-11-27).** Every surface, the sky and the loose
  props are scans, and the cloud sea is rendered offline (`tools/scans/clouds/clouds.cpp`): a panorama with its distances, a near relief and cards for the
  great heads, drawn by `bellows/atmosphere.js` as light only, taking none. `bellows/parts.js` holds the sections and fittings everything is built from
  (`bucketer`, `flush`, `chamferBox`, `turned`, `tube`); `flush` merges them per material and cell and records each piece's own box in
  `userData.partBoxes`, which `tools/lib/overlap.mjs` reads. `skin.js` and `pictures.js` are thin files over `materials/scan-skin.js`, `scan-pictures.js`
  and `scan-props.js`. The bench plate keeps its own plain material (`M.benchTop`), so no photo reaches it. `cullFar` in
  `bellows.js` hides a room's machinery past 55 m and a cell of clutter past 60 m.
- **Ember Reach realism pass (2026-11-27, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-ember.md`; its ground, packs and sky were replaced on 2026-12-23, see "Ember Reach photographed", and its `ember/ground.js` is in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/cinderhalo-procedural/shared/`).** Fourth user of `texture-pack.js`, through
  `loadTexturePack` + `dressFromPack` (`EmberReachWorld.initPacks`): five Poly Haven packs in `public/textures/ember/`
  (2.7 MB, T4 only, graded by `prep_ember.py`; both now in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-23/ember-procedural/`). Reusable pieces, all in Ember's own files:
  `ember/ground.js` `patchEmberGround` (a terrain material samples photographs in WORLD METRES: one pack projected
  from above for level ground, one triplanar for steep ground, blended by slope with a frayed edge, anti-tile and far
  samples, each divided by its own mean so the vertex paint still sets the colour; the patch compiles at build with
  1×1 stand-ins and `uEGOn` 0, and the packs arrive as uniforms, so nothing recompiles) and `setEmberContacts`
  (contact darkening as box and circle distance fields, also in the procedural fallback). `caldera-plan.js`
  `bankGalleries` / `buriedRooms`: the land height is banked round a gallery's sides and back to just over its roof and
  the terrain runs on over the roof (only the doorway's front cell stays cut), so a gallery reads as cut into the cliff;
  `height()` never reads it inside a walk volume, so the walk and every check are unchanged. `ember/terrain.js`:
  `addRockBox` (subdivided box pushed inward by noise, tapered at the edges, never past 45% of the half-thickness),
  `ROUND` (concrete and brick shells become `RoundedBoxGeometry` within their own bounds), `addTube` (round rail and
  posts), `axisLines({ growth, bands })` (denser far grid plus an even band over the cone). The shells draw with their
  own clones (`SHELL_MAT` -> `M.shell*`, world box uvs and world variation), so plant props and hosts keep theirs.
- **Kettle's grand works (2026-12-27, `docs/plans/kettle-grand-works.md`).** Everything big round the shed is in `kettle/grand/`: `kit.js` (`Rig` on Teeter's
  `Assembly`: rolled sections, lattice, riveted plate, piping, arches; parts file themselves into bold / thin / fine tiers by size, and `solidsOf` reads the
  colliders off the triangles) and one file per part of the works, set down by `index.js`. `kettle/sight.js` bakes the fixed scenery per room (in place of a plain
  `consolidateStatic` of the scene) and draws only what the doorways and louvred bands let one see from the eye; the groups it hides carry `userData.baked`, so the
  static sun map and the light bake still count them. `new KettleWorld(null, { drawn: true })` gives a check that drawn world without a renderer.
  `verify:kettle` holds the dearest view to 500 draws and 1.3M triangles.
- **Kettle photographed (2026-12-23, `docs/plans/kettle-photoreal.md`).** Every surface, the sky and the loose things are scans; it replaces the pass below
  except for the kit, the grime's vertex colours and the contact map. `kettle/skin.js` + `pictures.js` are instances of the shared `materials/skin.js`,
  `materials/pictures.js` and `materials/pieces.js` (as Tallow's). A material that wears a skin keeps `vertexColors` for the pixel map and the light bake and divides
  the colour out again in its patch, because three multiplies it in after the colour hook. `kettle/gear.js` holds machinery made of the kit (`lathe`, `run`,
  `gallery`, `heap`, `strew`, scanned `piece`); `roof-plan.js` says where the gables and the windows are; a new window needs no other list.
- **Kettle realism pass (2026-11-27, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-kettle.md`).** Fifth user of `texture-pack.js` (`KettleWorld.initPacks`):
  six Poly Haven packs (since archived but for Thornmere's `concrete`; 2.9 MB, T4 only, graded by `tools/textures/prep_kettle.py`), each
  building material re-tinted to its old paint (old colour over the pack's linear mean). Reusable pieces:
  `kettle/kit.js` BUILT SHAPES, opt-in per world (`w.builtKit = true`; Verdigris, Brinewire, Lodestone, Quicklight and
  Teeter share the kit and get the old stock geometry): `chamferBoxGeometry` (44 triangles, chamfered edges, flat
  shaded) and `turnedGeometry` (cylinders and cones as profile bands with bevelled rims), both with uvs in METRES and a
  seeded offset per part, so a material's repeat is 1 / its tile everywhere. `kettle/grime.js`: `wallGeometry` (a wall
  slab in world coordinates with rows packed at the floor and the roof and its grime in vertex colour: a damp band
  from the floor on each face's own side, soot under the roof), `wallMaterial` (the vertex-coloured clone), and
  `buildContactMap` / `addContact` (one baked R8 map at 0.25 m of every wall, column and host footprint, blurred at two
  radii, multiplied into the floors' and the ground's albedo in world x, z: contact shadow in rooms the sun never
  reaches, no per-fragment loops). `pbr-kit.js` `mergeStatic(group, { keep })` / `consolidateStatic(scene, { keep })`:
  opt-in extra attributes (Kettle passes `['color']`) carried through the bake; the default is unchanged.
  `kettle/terrain.js` `patchKettleGround`: a `kheap` vertex attribute flattens the crust's relief on the heaps and,
  once the `slag` pack lands (`setKettleSlag`, a uniform), draws them in clinker in world metres.
- **Mirrowen realism pass (2026-11-27, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-mirrowen.md`).** Sixth user of `texture-pack.js`, through
  `loadTexturePack` + `dressFromPack` (`MirrowenWorld.initPacks`): ten Poly Haven packs in `public/textures/mirrowen/`
  (4.0 MB, T4 only, graded by `prep_mirrowen.py`, archived 2026-12-26, which prints each albedo's linear mean; `tintTo` sets a
  material's colour to its old paint over that mean when the pack lands). The bench plate is its own clone
  (`M.benchTop`, passed as `mats.top`). Reusable pieces: the ground split into material index groups on the one
  terrain mesh (`terrain.js` `groundSurface`: snow, setts, dock concrete, each with vertex colour) instead of one
  material for all ground; `terrain.js` `bucketer` now normalises every piece to position/normal/uv so chunks,
  crystals, lathes and extrusions merge with boxes, and adds `chunk` (Lanternfall's `chunkGeometry` with box uvs) and
  `tube`; `stoneCourse` (a coping or kerb course cut into chunked stones along a wall segment); `hipRoof` (a hipped roof
  as one closed solid); `kit.js` `boxUv` / `blockGeometry`. Trap: `addWorldVariation`'s anti-tile blends in a rotated
  second sample, so on boards, coursed stone, brick, corrugation or plate seams it draws them crossed (boards read as
  blockwork); Mirrowen sets `antiTile: 0` on every directional map. A mover's material is copied before the world-uv
  patch (`initSurfaces`), since a projection in the world's frame swims on a moving part.
- **Teeter photographed and rebuilt (2026-12-27, `docs/plans/teeter-photoreal.md`; the packs and shaders of the pass below are in
  `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/teeter-procedural/`).** The walk, rooms and benches are unchanged (`terrace-plan.js`). `teeter/pictures.js` `prepare()` fetches the pictures, scans and
  surveyed heights; `skin.js`, `wardrobe.js` dress the materials; `ground.js` lays clay, crust and marl; `pans.js` the pans' banks and brine, `salt.js` heaps and
  curtains, `water.js` the brine (a `LevelMirror` that takes the level of the terrace the player looks over), `far.js` the Urubamba, `things.js` the scanned props.
  - *Cost* (`economy.js`): `Assembly` parts stay loose (`w.loose`) and carry a `plain` maker, so the near and far copies are built straight from them, never cut out of
    a merged mesh. `new TeeterWorld(null, { drawn: true })` builds it so without a renderer. An `Assembly` that moves is made with `{ whole: true }`.
- **Teeter realism pass (2026-11-27, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-teeter.md`).** Seventh user of `texture-pack.js`
  (`TeeterWorld.initPacks`, six Poly Haven packs in `public/textures/teeter/`, 2.9 MB, T4 only, graded by
  `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/teeter-procedural/prep_teeter.py`), and the second world on Kettle's opt-in built kit (`builtKit = true`; `ctx` carries
  the flag so `kitFor(ctx)` works from helpers handed only the context). Reusable pieces: masonry blocks whose uvs are
  laid from their FINAL world position in metres on each face's plane (`teeter/terrain.js` `finish`), so courses run on
  across blocks and through rotations; `stoneRun` (a seeded coping or kerb cut into stones); foot grime as a per-block
  vertex attribute (`ttFoot`, the ground's height in front) read by a shader patch on cloned materials
  (`teeter/grime.js` `grimed`: damp band plus salt tide line; lift `userData` before `clone()`, which JSON-serialises
  it and every canvas map listed there); the ramps split off the ground mesh as their own mesh sharing its vertices;
  far-land erosion in the drawn mesh only (`relief`), faded round anything built out there, the walked height untouched.
- **Brinewire photographed and rebuilt (2026-12-26, `docs/plans/brinewire-photoreal.md`).** Built as Verdigris was (`brinewire/pictures.js` `prepare()`, `skin.js`, two
  `LevelMirror`s in `water.js`, `BrinewireWorld.showRooms`). `build.js` is the kit (`bucketer()`: boxes, beams, arches and tubes gathered per material and drawn as one by
  `gather`); each structure has its own module, listed in `plant.js` `PLANT_BUILDERS`. The land's shape was weathered offline (`tools/scans/prep_brinewire_land.py`). The pass
  below is retired: seven of its packs and `prep_brinewire.py` are in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/brinewire-before-photoreal/`; the eighth, `roof`, is Thornmere's sheet iron.
- **A phone's lamps do not fade each other out (2026-12-26, `three/lamp-pool.js`).** Off desktop WebGPU a world lights its 2 to 4 nearest lamps. They used to be weighed by distance against the
  first lamp left out, so wherever one lamp too many stood about equally near, all of them went dark: at their benches Tallow, Quicklight and Cinder Halo kept a fraction of one lamp.
  Now a light keeps its lamp at full strength and changes lamps over time (`HOLD`, `FADE`). `verify:lite` walks an eye through it.
- **The light version of Mirrowen and Brinewire (`three/lib/lite.js`).** A renderer that is not desktop WebGPU (every phone, and any browser on WebGL 2) gets the same places,
  walk and colliders with fewer faces: `kit.lite` is set at the top of the world's constructor and cleared at its end, and each kit's own primitives read it (plain edges, fewer
  sides, coarser snow; `thin()` for the large scans, `landLines()` for the ground away from the walk). It has no mirror. Node checks and the bakes pass no renderer and always get
  the full version. A builder must draw the same random numbers in both, or the two differ in more than detail; `verify:lite` holds the colliders, the floors and the budget.
- **Brinewire realism pass (2026-11-27, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-brinewire.md`).** A user of `texture-pack.js`
  (`BrinewireWorld.initPacks`, eight Poly Haven packs in `public/textures/brinewire/`, 3.0 MB, T4 only, graded by
  `prep_brinewire.py`, archived 2026-12-26) and of Kettle's opt-in built kit (`builtKit = true`). Every material's repeat is
  1 / its tile in metres; the bench keeps stock-box materials at the old repeat (`M.benchTop`, `M.benchDark`). In
  `brinewire/terrain.js`: `block` is a chamfered box with uvs laid in metres from its FINAL world position on each face's
  plane (`metricUV`), so the barrage's concrete runs on from piece to piece; `liftSpan` casts a face in 1.5 m lifts on
  levels shared by the whole wall (each lift joint a V groove); `copingUnits` lays a coping in seeded precast units that
  only ever dip below the old top; `tideStrip` draws the water's line as a ragged sheet in the old band's skin; the
  paving darkens over the last half metre before every wall (`contact`, from `plan.work.walls`). A pack's maps can be
  turned (`texture.rotation`) after `dressFromPack` when the photograph's direction is wrong for the world (the board
  marks are laid level).
- **Ligar photographed and rebuilt (2026-12-27, `docs/plans/ligar-photoreal.md`).** The walk, the benches and the workings are unchanged. `ligar/pictures.js` `prepare()`,
  `skin.js`, `wardrobe.js`; `works.js`, `machines.js` and `hosts.js` are built with Mirrowen's `Forge`; `basalt.js` lays every column. `economy.js` joins the coats, draws the
  quarry in 32 m squares with a near and a plain copy, and draws the mine only from where a portal can be looked into. It runs only when the world is built for
  drawing (a renderer, or `{ drawn: true }`); the checks read the world as it was laid out. `scan/pile.js` is what Ligar's and Quicklight's economies are laid with.
- **Quicklight photographed and rebuilt (2026-12-26, `docs/plans/quicklight-photoreal.md`; replaces the realism pass of 2026-11-27).** Built as Mirrowen was
  (`quicklight/pictures.js` `prepare()`, `skin.js`, `wardrobe.js`, a `LevelMirror` for the puddles, `showRooms`). Every unit is made with `mirrowen/forge.js` from `parts.js`
  (vessels, pipes, valves, stairs, pumps): `units.js` the nine kinds the packer stands between the alleys, `works.js` the named structures and their plots (`WORKS`), `props.js`
  the scanned things and the rooms' fittings, `effects.js` steam, drizzle and the two flames. `economy.js` cuts the plant into 40 m squares, each drawn as built within 40 m
  and from a plain copy past it, with small parts coming in at 31 and 21 m, and joins materials that share a picture into one with the tint in the vertices
  (`makeCoats`). It needs `ctx.keepParts` before anything is built. What must be shown and hidden but never moves is tagged `userData.baked`, so the light bake and the baked
  sun map keep it although it is `noMerge` (`bake/static-set.js`). `skin.js` `roomShade` darkens a room over its lamp shades and into its corners, only while the player
  is under a roof (`roomU`). Traps: a sheet laid in strips must carry its uv on from strip to strip; the terrain's normals point up on a bank, so `ground.js` takes the
  face's own (`facing`); things in the laydown yard must leave the ship its ground (`verify:voyage`) and the crew their posts (`verify:npc`).
- `kettle/kit.js` has two more OPT-IN kit values, for a world near the triangle budget: `builtKit: 'metric'` (uvs in metres with a seeded offset, no
  chamfer or bevel, the stock triangle count) and `'edges'` (boxes chamfered, cylinders plain metric); a world passes them per part with
  `kitFor(Object.create(w, { builtKit: { value: 'metric' } }))`. `true` and unset are unchanged.
- **Mirrowen photographed and rebuilt (2026-12-26, `docs/plans/mirrowen-photoreal.md`).** Built as Verdigris was (`mirrowen/pictures.js` `prepare()`, `skin.js`,
  `wardrobe.js`, a `LevelMirror` in `water.js`, `MirrowenWorld.showRooms`). Every ship, shed, crane and house is made with `mirrowen/forge.js` (`structure()`: merged per
  material, `far` for what stands a hundred metres off, `own` for what is hidden as one); `ships.js`, `works.js`, `town.js`, `props.js` hold them. `wearSkin` takes `soft` and
  `upright` (opt-in). Trap: a mesh that is `phys: 'ground'` reads the ground's lightmap, and so does all else in its material; `userData.probed` makes it read the probes
  (`bake/static-set.js` `isGround`, kept apart by `consolidateStatic`). The realism pass below is retired: its packs and `prep_mirrowen.py` are in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/mirrowen-procedural/`.
- **Verdigris, the grand works (2026-12-27, `docs/plans/verdigris-grand-works.md`).** `verdigris/works/` (`index.js` `buildWorks`): gate drums, tower crowns, engine
  house, belfry, noria, mill, yards, ruins, the copper giant, the marsh's craft, the walk's dressing, and one machine in each room (`fittings.js`, part of its host).
  Plots in `works-plan.js`. Small parts are meshes of their own (`renderOrder` `FINE_ORDER`), drawn only within `REACH` metres and never in the mirror (`thinWorks`). `userData.grained` keeps `grainTimber` off timber whose grain is laid. Budget 860 draws, 1950k triangles.
- **Verdigris photographed (2026-12-24, `docs/plans/verdigris-photoreal.md`).** Built as Tallow was: `verdigris/pictures.js` (`prepare()`, phones take
  `real/small/`), `verdigris/skin.js` (`skinMean`), `world.eye`. The swamp is a `LevelMirror` (`verdigris/water.js`), drawn every other frame at half size and not
  at all from a room or a stair; `skinDetail` is 0 while it is drawn. The reeds are cards and straps listed afresh as the eye turns (`Reeds.fill`, `thornmere/cull.js`
  `Sight`). `VerdigrisWorld.showRooms` hides a host unless the eye is in its room, door or stair, or can see in from outside. Traps: a mirror's material must
  switch off the sky's own reflection (`indirect`), or the two add up and the water goes pale; a cut-out's alpha is raised by the level it is read at (`keepThin`), or
  reeds vanish with distance; `STATIC_MERGE` is what both the world and `verify:verdigris` merge by. The pass below built the masonry; its packs and `grime.js` are retired.
- **Verdigris realism pass (2026-11-27, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-verdigris.md`).** A user of `texture-pack.js`
  (`VerdigrisWorld.initPacks`, four Poly Haven packs in `public/textures/verdigris/`, 1.9 MB, T4 only, graded by
  `tools/textures/prep_verdigris.py`, which can also turn a photo a quarter turn with its normals turned to match) and
  of Kettle's built kit (`builtKit = true`). In `verdigris/terrain.js`: every masonry and deck block is the kit's
  chamfered box, `finish`ed with uvs in world metres and a `vdOut` vertex attribute (1 on a face whose point 15 cm in
  front is outside every roofed volume); `stoneRun` copings, seeded `battlements`, `battered` footings, ragged breaches
  with `rubbleStone`s; `grainAlong` cuts a post, rail or pile from one board of the plank photo (`BOARD_MID`, read off
  the photo's gap rows) so no board gap crosses it; far-land erosion in the drawn mesh only (`relief`). `grime.js`
  `grimed`: a waterline patch measured from the one water height (`WATER`): algae band, damp, an old high-water line,
  on cloned materials, only where `vdOut` is 1. Water trap: a normal map derived from an 8-bit height draws the
  height's contour lines as bright rims under a sharp sky reflection; `marshWater` returns `normalCanvas`, normals
  worked from its tiling sine ripples, and the world swaps it in at a low `normalScale`.
- **Thornmere realism pass (2026-11-28, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-thornmere.md`).** A user of `texture-pack.js`
  (`ThornmereWorld.initPacks`, six Poly Haven packs in `public/textures/thornmere/`, 2.5 MB, T4 only, graded by
  `tools/textures/prep_thornmere.py`). Thornmere keeps its own `stations.js` kit, now building with Kettle's
  `chamferBoxGeometry` / `turnedGeometry` (uvs in metres); the bench, lamp posts and pad wear stock-repeat twins
  (`M.benchDark`, `M.*Stock`). Wood is `thornmere/trunk.js`: `stumpWall`, `trunkGeometry`, `rootGeometry`,
  `furrowCylinder`, each baking vertex colour, drawn with `…V` material twins. Traps: `mergeStatic` and
  `consolidateStatic` drop every attribute not in `keep`, so a vertex-coloured material draws black after the merge
  unless both are called with `{ keep: ['color'] }`; a square cover box round a round room blacks out the outside of
  its wall (`thornmere/cover.js` `set` takes an opt-in `round` radius per box). `thornmere/grime.js` `tarLine` is a
  band on world height from `TAR_LEVEL` (black, glossy where the tar meets the mounds and creeps up the snags); the
  ground's colour bakes contact shade at the rooms' walls (`terrain.js` `contactShade`).
- **Thornmere's larger map (2026-12-22, `docs/plans/thornmere-map.md`).** The one world that is not 200 m square: `world.bounds` is ±262 m, and
  `world.offLimits(x, z, r)` says where a body may not be. `thornmere/map-plan.js` (pure data) declares regions, tracks, gates and ways;
  the ground, walk, ATV, guide, pixel map and checks all read it. `thornmere/country.js` lays a finished region in steps of a few
  milliseconds once the player is near enough, has its shaders built (`world.warmPart`, set by `stage.warmWorld`), then lets it
  stand in full within 84 m of the player and as its outline beyond (`WHOLE`, `ring.js`), and frees it past 215 m. On a computer regions are begun from 200 m, nearest first and one at a time (`build`), so that they are ready long before they are reached; on a phone from 140 m. Traps: a region's group is `walkThrough`, because its own walk grid is read against its
  own ground and the world's grid would take that ground for a wall; a region's lamps go into slots the pool holds from the start, since
  the light count may not change. `thornmere/atv.js` is the ATV: `fps-controls.js` hands it the keys, sticks and camera while it is ridden.
  The bars set its rate of turn (`turnRate`), nearly the same at any speed; 24 m/s on a track, 15 off it (`RIDE`). It waits straight ahead of
  the ship's ramp (`ATV_PARK`), is put back there each time the player walks down (`goHome`, from `voyage.js`), and a player who enters the
  world for no bench stands at the ramp's foot (`world.arrival`, `ARRIVAL`).
- **The Still Pools (2026-12-23, site 4's region).** `regions/pools-plan.js` cuts five pools below the lake's level, so the one tar surface and its one mirror fill them;
  `tar-look.js` calms that surface there (`still`). `regions/pools.js` builds the rooms, each with a left and a right that mirror each other; `regions/parts.js` holds the
  helpers both regions share (`bentBoard`, `bentBeam`, `mirrored`, `ropeGeometry`). A plan's `TREES` are stood by the forest from the start, not with the region, because
  `Forest.plant()` runs once. A leaning tree needs extra solids on the side it leans to.
- **The Root Rings (2026-12-23, site 5's region).** `regions/rings-plan.js` holds three broken walls of root, one inside another, as arcs (`WALLS`, cut by the lists
  of gaps `GATES_MID` and `GATES_OUT`); ground, rooms, outline and checks read them. `regions/roots.js` has the shapes: `sinew` (a root that bends, blades and breaks), `sheet` (bark or a stave
  bent to any curve), `hoop`. `regions/rings.js` builds the rooms and walls. A tree with its own `y` in `TREES` stands on what a room builds, not on the ground. Trap: each part of a round wall is turned
  into a frame along its own radius (`put`), or its box is far larger than the part and the overlap check reports clashes that are not there.
- **The High Snags (2026-12-23, site 6's region).** `regions/snags-plan.js` stretches the hill between the floors, tracks and shore, then breaks it into steps of old flows; `TOO_STEEP`
  there stops a body at a face nobody could climb, and a track point's fourth number marks a climb. `burnt.js` grows the lightning-killed trunks and paints burned wood: a `burn` vertex
  attribute, 0 bare to 1 char, broken up at the size of the bark's plates. `regions/snags.js` holds the rooms; the wires, bands and perch find a trunk by `stemOf`, the same line the forest
  puts it on. Traps: a stock cylinder with bevelled ends costs 120 triangles, so thin rods go through that file's `light` kit; anything wide and round in a turned room needs its box square to
  the world (`hoop`) or in pieces (`studWall`), or it clashes with what stands outside.
- **The Green Mire (2026-12-23, site 7's region).** `regions/mire-plan.js` lists the fallen trunks (`GIANTS`, their middle line from `along`), and ground, rooms, outline and plants read them. `regions/moss.js` has the
  shapes: `quilt` (moss on a surface; where `cover` runs out it sinks under it, so its edge is ragged), `turf` (a wall of cut sods), `bracket` (a shelf of fungus), `stick` (a thin rod, five sides). `growth-look.js` has the looks.
  A plan may give `lushAt(u, v)` (more moss, less litter, `terrain.js`), `perchedIn(u, v, size)` (plants off the ground, `undergrowth.js`) and `ROOF_SKIN`. `userData.detail = { zone, within }` marks what is drawn only from close by.
  Traps: a trunk is made where it lies and then put in a frame along itself, or its box covers the rooms beside it; a `quilt`'s `cover` must reach 0 at its own border, or it ends in a cut sheet.
- **The tar works (2026-12-22, `thornmere/works/`).** One plant built round the six rooms: six yards on shoulders of the mounds (`site-plan.js` `YARDS`;
  two of them hold halls to walk into, `HALLS`), seven galleries over the ridges, and towers, tanks, a dredger, a cableway and pipe bridges out on the tar.
  `works/kit.js` is the builder: `Piece` holds a body (`g`), its small parts (`d`), what moves and its colliders, all discs. `gatherWorks` merges the
  bodies and the small parts into a north and a south half; `country.js` draws the small parts within 34 m, the beam engine within 45 m, and the whole as one
  outline from 122 m of its middle, changing over from 98 m. The limit is 290 draws and 850k triangles for the swamp and 250 and 580k for a region (the owner raised the triangles for the photoreal forest). Traps: textures are laid in metres, so
  a ring or a ball needs its uvs scaled (`inMetres`) and horizontal timber its grain turned (`grain.js`); a hall needs its cover box turned with it
  (`cover.js` takes a yaw); a slanted leg needs a collider along its low part or a player stands under it; the overlap check needs
  `turned: true` for parts set at an angle, or their upright boxes clash. Four photo packs are borrowed from other worlds (listed in
  `public/textures/thornmere/LICENSE.md`).
- **The Channels' works (2026-12-22, `thornmere/regions/channels-works.js`).** A scoop wheel, a flume on trestles, a settling house, a gate yard, drying racks
  and log booms round site 2's rooms. `FOOTPRINTS` keeps trees, plants and rooms off them and `worksTar()` gives the region the tar they carry. A region's small
  parts are kept in 14 m lots and drawn only near the player (`region-kit.js` `SMALL`, `mergeSteps` `lots`, `drawLots`): one mesh whose index is rewritten and
  whose draw range shrinks, so it costs no extra draw. A mesh with nothing to draw is hidden, because WebGPU warns about an empty draw.
- **The Tapped Grove (2026-12-22, `thornmere/regions/grove*.js`).** `grove-plan.js` places 41 living trees, the rooms and the works between them;
  `grove-trunks.js` fits iron, cuts, cups and high floors to the trunks; `grove-rooms.js` has the first six rooms (`later-rooms.js` has the seven that came later in five of the regions); `grove.js` puts it together. The trees always
  stand: a plan's `standing(x, z)` is planted with the rest of the forest by `country.js`, whether the region is built or not. What is fitted to a trunk is
  shaped by the drawn stem itself (`Stem.skin(angle, height)`, read from the tree's own mesh, the light one on phones), so hoops and cuts lie on the bark. A
  thing hung from another names it in `userData.joins`, and the overlap check lets that one pair touch.
- **Two regions at once.** Where two finished regions are both built, the nearer one has the lamps and the cover masks (`Country.lightUp`).
- **Trees on the pixel map.** `forest` trunks carry `userData.onMap`, so the bake draws each trunk a player has to walk round and leaves out the crown.
- **Blobs (`gpu/blobs.js`).** three's `MarchingCubes` keeps its corner tally in `count`, which the WebGPU renderer reads as a number of copies. Use `Blobs`,
  never `MarchingCubes` (`verify:shaders`).
- **Thornmere, photoreal (2026-12-22, `docs/plans/thornmere-photoreal.md`).** The look is "just after rain". The mirrors, the plants and the trees' shadows are for the desktop WebGPU
  tier (`world.mirror` is set); phones and WebGL 2 keep the ground, sky and trees, with full trees only within 35 m.
  - *Pictures:* `public/textures/thornmere/real/` (22 MB, CC0 Poly Haven, `LICENSE.md` there), packed by `tools/scans/`. Sky, leaves and the
    ground load with the world; plants and stones follow (`Undergrowth.ready`).
  - *Ground* (`ground-look.js`): mud, fallen leaves and moss, laid by height and by where feet go (`groundCover`, `wearAt` in `terrain.js`), with puddles where
    no roof is. Each layer is read once a pixel at one of two turns and scales, dealt out by screen noise that TRAA averages.
  - *Trees* (`trees.js`): five kinds and the giant, each with a near and a far copy. `stand()` only notes where a tree goes; `plant()` makes one instanced mesh per
    kind, copy and part for the whole world, and `update()` fills it. A stand's group draws nothing, but hiding it hides its trees.
  - *Plants* (`undergrowth.js`): scans set out in 6 m squares round the player from the same ground rules, never on a bench, path or room floor.
  - *Culling* (`cull.js`): the GPU cannot leave out the instances behind the player, so the lists are made again on the CPU when the eye has turned 2.6 degrees or
    moved 0.8 m. A tree within 85 m is always kept, because its shadow may fall into the view; anything whose image shows in the tar is kept too. `listed()` makes
    an instanced mesh's previous places equal its present ones: its list is reordered, and TRAA would read that as motion.
  - *Mirrors* (`gpu/mirror.js`): `LevelMirror` draws the tar's reflection at 0.42 scale every second frame, without plants, crew or anything too small to
    make out; surfaces read it by their place in the world, so a picture one frame old lies still. `StillMirror` is the mirror vault's plates: one cube, drawn once,
    between frames (three cannot build a PMREM inside a frame's pass).
  - *Wear* (`worn-look.js`, `wood-look.js`): rust, grime and rain on painted things, moss and runs on wood.
- **Cinder Halo photographed and rebuilt (2026-12-27, `docs/plans/cinderhalo-photoreal.md`; replaces the realism pass of 2026-11-28, kept in
  `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/cinderhalo-procedural/`).** The walk, the cells' rooms and the benches are unchanged (`site-plan.js`). `cinderhalo/pictures.js` `prepare()`
  fetches the pictures and scans (phones take `real/small/`), `skin.js` and `wardrobe.js` dress the materials, `terrain.js` lays the ground from one height field
  on a grid fine only near the walk (`lib/quad-ground.js`). `Plant` (`build.js`) is Lodestone's `Works` with this world's concrete; what stands is in
  `stations.js` (the cells), `core.js`, `arch.js`, `yards.js`, `crossings.js`, `field.js`, `far.js`, gathered in `works.js`, whose `FOOTINGS` shade the ground.
  - *Cost* (`economy.js`): one mesh per coat in squares of 40 m with a near and a far copy, small things shown only from close by, a square behind a crater rim
    put away by line of sight (`Sight`), and everything out of doors put away at a bench. `new CinderHaloWorld(null, { drawn: true })` builds it so without a
    renderer; `verify:cinderhalo` holds the meshes and triangles from five spots on it, and `verify:lite` the phone version.
  - *Traps*: `scan/laid.js` blends a rock's picture down three axes, and the shares must never all reach zero (such faces were drawn black; also in Lodestone,
    fixed there too). Nothing may hang lower than 2.4 m over ground the player can reach. A scan made of thin tube is never thinned (`SPINDLY`).
- **Lodestone photographed and rebuilt (2026-12-26, `docs/plans/lodestone-photoreal.md`).** The walk, its colliders and the benches' places are unchanged
  (`canyon-plan.js`, `host-plan.js`). The walls are a carved mesh (`real/rock.bin`, made offline by `tools/scans/gen_lodestone_rock.py`, read by `rock-mesh.js`);
  if `canyon-plan.js` moves, carve it again. `rockProbe(rock, plan)` measures to the rock (`wall`, `roof`, `down`), and everything bolted to it asks first.
  `Works` (`build.js`) is Mirrowen's `Forge` with girders, trusses, track and sheds; a structure's footings go to a `<name>-base` mesh that is `phys: 'ground'`
  (`F.foot`, `F.sunk`). Structures: `plant.js` (lamps, cable, wall services, crossings), `stations.js` (hosts), `works.js` (railway, headframe, mill, ropeway),
  `pothole.js`, `camp.js`, `far.js`, `growth.js`. To keep it cheap: the ground is squares from 1 m by the walk to 32 m at the horizon, joined without cracks
  (`groundCells`); `lib/gather.js` draws one mesh per material a square; `showRooms` puts away the alcoves and the pothole where rock hides them, which
  `verify:lodestone` holds; `lib/lite.js` gives phones and WebGL a lighter build (`verify:lite`). `node tools/lodestone-cost.mjs [--lite]` lists what each body costs, with
  the scanned pieces read off the disk: a plain Node build stands a box in for each and hides their triangles. Where only three lamps are real lights, `setLsGlow`
  lays the alcoves' lamplight on what stands in them.
  Traps met: a picture asked for only inside a shader never loads (ask when the material is made); `Forge` owns a field called `stack`; a tussock over 0.35 m
  on the walk counts as a low body. The next entry describes the world before this.
- **Lodestone realism pass (2026-11-28, `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/realism-lodestone.md`).** A user of `texture-pack.js`
  (`LodestoneWorld.initPacks`, three Poly Haven packs in `public/textures/lodestone/`, 1.4 MB, T4 only, graded by
  `tools/textures/prep_lodestone.py`, which prints each photo's mean linear luminance) and of Kettle's built kit. Reuse
  pattern for a colour drawn procedurally over a photo: the banded rock (`lodestone/rock.js` `bandRock`) takes its
  grain from the map divided by a `grainMean` uniform, so the photo (graded near-grey) supplies grain, joints and relief
  and the beds keep their colour; `grainMean`, `faceGrain` and `floorTint` are uniforms set when the pack lands (no new
  program). The thin beds are a box-filtered pulse train (`fwidth`), not a `step`, so they do not alias into hairlines
  far off. The bed noise uses a sin-free hash, mirrored in JS (`bedHardness`, `bedY`), so `terrain.js` builds the faces
  with ledges exactly where the iron-rich beds are drawn. `lsFoot` (1 + metres from the wall-floor crease, 0 for none)
  drives a flood line on faces and a dark crease on the ground. Talus is one `InstancedMesh` (`phys: 'ground'`) between
  the walk's edge and the faces; the far tableland's breakaways are in the drawn mesh only (`makeDrawnHeight`).
- **Bellows** (`unit04`, `three/bellows.js` + `bellows/`, `tools/gen-bellows-layout.mjs`, `tools/verify-bellows.mjs`; site rebuilt 2026-11-18, `docs/archive/2026-11-26/plans/bellows-world.md`
  "Site rebuild (2026-11-18)"): A GAS WORKS OVER THE CLOUD, NO GROUND. `bellows/works-plan.js` (pure data on `lib/workings.js`) declares the floor levels (`LEVEL`: stage and
  apron 0, sphere +8, tower hall -4, holder -8, mooring deck +4, cradle -5, cold deck +12), the structures (`PLINTH`, `SPHERE`, `HOLDER`, `COLDBOX`, `BAGS` with `bagBelly`),
  six rooms (`ROOMS`) and 23 volumes: open `deck`, `catwalk` and `ramp` kinds and roofed `room` and `passage` kinds. The height field is a volume's floor, else the cloud sea
  (`SEA` -46), so every edge must be closed: `withRails` looks 0.6 m past every side of every open volume a quarter metre at a time and turns any span with the drop behind it into
  a `pass: false` rail; a span against a room or a structure stays a wall. `decks.js` builds everything the walk stands on or in (`phys: 'ground'`, merged per material, uvs laid
  in metres from each face's facing): the deck plate as one vertex-coloured tread-plate mesh worn bright on the lines between doorways, slabs and beam grids, catwalk trusses,
  four-chord lattice legs down into the cloud, railings with a pooled lamp every 12 m, the gas mains, the plinth cast round the hall, the sphere and its skirt, the drum with its
  door slot and the parked piston (Bench 3's roof), the cold box's casing, the gondola hung from its bag (no legs), the cradle and its curtain under the other bag (Bench 5's roof
  is the bag's belly, `bagBelly`). `plant.js` keeps the Compressor (on the plinth at (0, 2, -10); its rod and wheel are the movers) and the pad; `props.js` stands the loose gear; `vista.js` is
  the far country. Cover: `lib/cover.js`, 9 boxes, one of them the drum's whole foot (seen over the meter house's 2.6 m partitions). The Compressor is fought on the apron
  (`BOSS_ARENA_SPOTS['boss-compressor']` unchanged at `[0, 0, 20]`, player `[0, 1.6, 34]`). Traps met: a round structure round a rectangular room leaves a ring between them
  that is seen from inside, so cover the whole structure; a host's forward lamps hang past 3 m in front of the plate, so the extents run to 6 m.
  Round the walk stand the yards (2026-12-27, `bellows/yards.js`, table and costs in `docs/plans/bellows-photoreal.md`): each builder returns a group finished by
  `frames.js` `stand` (baked, small parts drawn from near by) with its movers from `moving` (`userData.mover.kind` `'run'`, a function of the clock), its
  `userData.vents` and `userData.colliders`. Add one to `BUILDERS`, then re-bake the pixel map. Phones get the light version (`lib/lite.js`).
- **Ember Reach** (`unit05`, `three/ember.js` + `ember/`, `tools/gen-ember-layout.mjs`, `tools/verify-ember.mjs`; site rebuilt 2026-11-18, `docs/archive/2026-11-26/plans/ember-reach-world.md` "Site rebuild (2026-11-18)"): THE INSIDE WALL OF A CALDERA.
  `ember/caldera-plan.js` (pure data on `lib/workings.js`) declares five levels 6 m apart (`LEVEL = [24, 18, 12, 6, 0]`), four 1-in-5 westbound/eastbound switchback ramps between four hairpin turns, seven rock-cut galleries/hall (`room-1..7`) with their doorways (`door-1..7`), and `arena-deck` on Level 4 overlooking the 20 m drop to the lava lake (`y = -20.25 m`). Every lake-facing drop is closed by a `pass: false` open steel railing (1.05 m, below eye height). `terrain.js` snaps grid lines onto every volume boundary, cuts holes over every roofed room, builds the seven distinct room shells (`ribs`, `sinterArch`, `brickVault`, `overhang`, `gantry`, `baffle`, `turbineHall`), retaining walls, railings and four-quarter volcanic vista (`phys: 'ground'` / `'ambient'`, merged by material), and retains `{ fbm2, buildRibbon, buildDisc }` exports for Mirrowen. `stations.js` builds all seven hosts inside their declared `host-plan.js` extents with pooled pendant lamps (`LampPool`, 3 real lights) and zero bay intrusions. Cover: `lib/cover.js` covers all 14 roofed volumes (`sky` 0.20–0.42). The Crucible is fought on `arena-deck` (`BOSS_ARENA_SPOTS['boss-crucible']` at `[0, 0, -58]`, player `[0, 1.6, -42]`), entered under the caldera main's 7.4 m expansion loop. Traps met: a 5 m terrace step let gallery roof slabs rise above the upper terrace's rail (fixed by 6 m steps and 0.45 m slabs); `mirrowen/terrain.js` imports `{ fbm2, buildRibbon, buildDisc }` from `ember/terrain.js`; horizontal host pipes running at 1.2–1.5 m need a back-wall collider or `lowBodies` flags them.
- **Mirrowen** (`unit06`, `three/mirrowen.js` + `mirrowen/`, `tools/gen-mirrowen-layout.mjs`, `tools/verify-mirrowen.mjs`; site rebuilt 2026-11-18, `docs/archive/2026-11-26/plans/mirrowen-world.md`,
  "Site rebuild"): A HARBOUR. `mirrowen/harbour-plan.js` (pure data on `lib/workings.js`) declares the levels (terrace +5, quays 0, water -2.6, ice -2.3, dry dock -7, sea bed -10),
  three hulls (`HULLS`: a rect for the parallel body, a bow beyond it, a deck height), eight rooms (`ROOMS`) and 32 volumes in four kinds: GROUND volumes (`yard`, `quay`, `ramp`,
  `dock`) whose floor the terrain mesh draws, DECK volumes (`deck`, `gangway`, `pier`, `gate`) the terrain is cut away under and `terrain.js` builds, and ROOFED rooms and
  passages (the companionways down into the hulls). The one height field is a volume's floor, the floor held `EDGE` (0.2 m) past a ground volume's side so the step hides in
  the wall on its plane, else the land (`landHeight`: the town bank, the warehouse ground, the canal and sea ice, the dock pit, the sea bed); `surfaceHeight` is what the
  terrain mesh draws and `isOpenWater` where the water sheet goes (never in a hull's body or the dock). `terrain.js` draws the ground (grid lines snapped onto every plane
  and the band either side of it), the water, and the shells (`phys: 'ground'`, merged per material): quay walls from the sea bed with their coping, retaining walls, yard
  walls, railings, bulwarks, decks, piles, the two gates' leaves, the hulls (side plating, a bow prism, deck plate over every closed cell of the hull, the superstructure),
  eight room shells (the eighth, 2026-12-30, is `waterLab`: `q11-measure`'s brick laboratory on the main quay, Bench 7), the passages (a roof that follows the floor and then runs flat under the deck), the dock's tug and the pump house; and the far country (`phys: 'ambient'`).
  `stations.js` keeps the bench builder and parts kit and builds the hosts (deckhouse, pump room, pump well, hold, thaw shed, salt store, evaporator flat; the water laboratory is `water-lab.js`), each facing
  along an axis so its box colliders stay exact; `host-plan.js` derives each extent from its room. Cover: `lib/cover.js`, 10 boxes. The Undertow is fought on the mole head
  (`BOSS_ARENA_SPOTS['boss-undertow']` at `[62, 0, -84]`, player `[62, 1.6, -70]`). The radar scanner on the deckhouse is the one mover. Traps met: a crystal leaning in from a
  wall puts its head over walkable floor (cover its plan with the collider); a host that sets `side` on `M.steel` changes every steel body; the water sheet is a grid that must skip
  every hull's body, because a hold's floor is below the water.
- **Kettle** (`unit07`, `three/kettle.js` + `kettle/`, `tools/gen-kettle-layout.mjs`, `tools/verify-kettle.mjs`; site rebuilt 2026-11-13, `docs/archive/2026-11-26/plans/kettle-world.md` section 11): ONE IRONWORKS BUILDING.
  `kettle/works-plan.js` (pure data on `lib/workings.js`) declares 23 rooms on a 2 m grid, the doors between them and two heaps outside; `terrain.js` is the one height field (a room's floor inside, the soda
  flat and the heaps outside; the terrain mesh is cut away under every room); `works.js` builds the shell (floors, walls `WALL_T` thick standing inside their own room, door headers, kerbs and railings, roofs;
  `phys: 'ground'`) and the fittings (stanchions, trusses, the crane, aisle lamps); `stations.js` furnishes one bay per bench (`host-plan.js` names the room, the plate and its facing; a builder is handed its room
  in the host frame); `plant.js` is the furnace behind the cast house, the track, and the stack's smoke (the heaps' plant and the far country are `kettle/grand/`'s). Floors: charge bank +3.2 m, control cabin +1.2, works floor 0, tapping
  pit -2.2, sump cellar -2.4. A door with `pass: false` is a railing over a drop (`rail`) or a window. The Golem is fought on the cast house floor (`BOSS_ARENA_SPOTS['boss-golem']`). Light: the cover mask
  (`lib/cover.js`) covers every room with a per-room sky residual; the sun comes in through the charge door and three louvred bands (`CLERESTORY`), which are real holes in the walls too; the iron in the runner
  (`M.iron`) is the one fire, a source in the three-light pool. Traps met: a ramp is entered only at its ends (a side door onto a graded floor is a ledge); a stanchion must not stand in a doorway (the frames'
  positions are listed, not stepped); the arena's 7 m ring must clear the spout's collider under the tap hole; the bench's own parts read as bay intrusions unless `bakeStatics` is stubbed as `verify:bench` does.
  Fourteen benches, four of them in `kettle/ion-rooms.js` (phase 6, at the end of this file). `q12-predict` in the pickling room, `q11-leftover` in the filter house (`filter`, off the cast house, not the nave: a door there put the whole room in the view from the
  gate) and `q10-formula` in the `laboratory` east of pickling. `kettle/sight.js` also puts away the benches of rooms that cannot be seen, and each host's glass is merged (`pourGlass`, `bay-parts.js`). The acid stand, the filter house and the laboratory are
  in `kettle/chemists.js`. A room's small parts (`userData.near`) are merged apart from its great ones and come in at a ring of 28 m (`comesAt`), so a doorway across the yard does not draw every bottle.
- **Labware** (`three/labware.js`): bottles, open glass, burettes, balances, burners, stands, cupboards, tile, gas cylinders, spills and hung cloths, each made of its real parts at real size, in metres. A world gives
  it surfaces and an `emit`; everything put down in one `L.at(...)` is one mesh a material. Used by Kettle's hosts and benches, Mirrowen's water laboratory (`mirrowen/water-lab.js`) and benches, and the 3D On
  instruments of `kits/pot-weigh.js` and `kits/matter-glass.js` (through `kits/rig3d.js`). `verify:labware` builds every piece and keeps bare boxes and tubes out of those files.
- **Teeter** (`unit08`, `three/teeter.js` + `teeter/`, `tools/gen-teeter-layout.mjs`, `tools/verify-teeter.mjs`; site rebuilt 2026-11-16, `docs/archive/2026-11-26/plans/teeter-world.md` section 9): A HILLSIDE OF SALT
  TERRACES. `teeter/terrace-plan.js` (pure data on `lib/workings.js`) declares five terrace levels 5.5 m apart (`LEVEL`), the wall faces (`FACE`), and the walk as volumes: the shelf, four ramps on one
  line at the south edge (the stair, 1 in 4), three dikes and the drying floor (open kinds `dike`, `ramp`), and eight rooms with their passages (roofed). `height(x, z)` is a volume's floor, or within
  `EDGE` (0.3 m) of an open volume's closed side the same floor (the step hides inside the wall or kerb there), else `land` (the terraces, the hill east of the shelf, the spurs past |z| 128, the valley).
  `terrain.js` draws the ground on a grid with a vertex row on every step line, leaves a hole over every roofed volume (a vertex on a hole's rim takes the land's height), and builds the masonry
  (terrace walls, kerbs, the stair's walls, the pans' bunds, every room's floor, walls and roof by `shell`) as `phys: 'ground'` meshes merged by material per 40 m square. A room's roof top is the
  pans' floor above it; the two weir houses (`gable`, `mono`) stand up through the pans. `stations.js` furnishes one room per bench (`host-plan.js` derives the plate from the room, facing west);
  `plant.js` holds the beam pumps (one over room 6's shaft, its rod working the barrel in the room), the spring house and lade, the stair's lamps, the brine falls and the far
  country. Cover: every room and passage is a box (`sky` 0.3 and 0.45 kept), a weir house's stopping at its eaves with a narrower one in the roof space, the sun comes in through each door's first 2.5 m (`openings`). The Tipper is fought on the drying floor
  (`BOSS_ARENA_SPOTS['boss-tipper']`). Traps met: a fixture placed from the room's middle (the pump shaft) landed over the plate, which also stands across the middle; a pan test in plan view counted
  the rooms under the pans as brine; a low sun cannot come down a roof shaft (it lands 17 m away), so rooms take their sun through the door.
  **The grand works (2026-12-21, `docs/plans/teeter-grand-works.md`):** art only, no change to the walk. `teeter/assembly.js` (`Assembly`) merges a structure's parts to one mesh per material per square and keeps
  each part's box for the overlap check; `cell` of 1000 or more is one square (a cell line through the origin split small things in four), and `ground` drops parts wholly under the drawn hill. Files: `aqueduct.js`,
  `thornworks.js` (the graduation tower, its overshot wheel), `incline.js` (viaduct, winding house, salt barn, two cars that pass), `mills.js` (`MILLS` in the plan; each stands on a pier cut out of the pans),
  `cascade.js` (flowstone pools in the gully behind the shelf), `dressing.js` (portals, buttresses, salt, tiled weir roofs), `valley.js` (the horizon), `fittings.js` (each room's own back-wall piece). Drawn ground
  is `land + relief`: anything set on the hill uses both. Brine takes its colour from `ripeness` (vertex colours; `onMap` lets the pixel bake draw it). **The Avalon's berth:** nothing with a collider in x 70 to 88,
  z -19 to 28, or `solveLanding` parks the ship elsewhere. `verify:teeter` holds the berth, that every part is held up from the ground, and that no cover box reaches a house's tiles (that drew them black).
- **Verdigris** (`unit09`, `three/verdigris.js` + `verdigris/`, `tools/gen-verdigris-layout.mjs`, `tools/verify-verdigris.mjs`; site rebuilt 2026-11-16, `docs/archive/2026-11-26/plans/verdigris-world.md` section 8): A DROWNED
  FORT IN A REED SWAMP. `verdigris/fort-plan.js` (pure data on `lib/workings.js`) declares the walk as volumes and the doorways as LINKED PAIRS (`link(a, b, ...)`): two linked volumes must share a wall and
  the opening is the span they share, so a declaration that does not meet fails `problems()`. Kinds: `deck` (open: the landing stage, every plank run and junction, the ramps up to tower doors, the bridge,
  the pump stage), `gate` (the vaulted gate passage, roofed), `door`, `stair` (a roofed, graded way down into a cistern) and `room`. `structures()` lists the masonry masses (the curtain with one breach
  per wall, three towers, the keep and its plinth, the gatehouse, three cistern heads with their stairs and the twin cell beside room 3). `height(x, z)` is a volume's floor, or within `EDGE` of a deck's
  closed side the same floor, else `land` (the swamp's bed under `WATER` -0.55, the moat deeper, reed-bed mud, wooded rises past 300 m). `terrain.js` draws the land on a grid with holes under every
  roofed volume, ONE water sheet cut away over every structure hollow below it (`dryRects`; the gate channel and the twin cell's water are drawn on their own), every deck (planks across the line of
  travel, fascia, piles, rails on each closed side), and the masonry and each room's roof by `shell` (`groin`, `joists`, `vault`, `corbel`, `pillars`, `hall`, `pointed`, `arches`), merged by material per
  40 m square. `stations.js` furnishes one room per bench (`host-plan.js` derives the plate from the room and its `face`); `plant.js` holds the boardwalk lamps (a post bolted to a deck's fascia every ten
  metres), the passage and stair lamps, the gate's sluices, the pump's discharge pouring over the north breach (the one mover), the reed beds (one-triangle blades merged per 90 m square, ambient) and
  the far country. Levels: cisterns -3.6, -2.8, -2.0; the winch chamber and the decks 0; towers 1.2, 2.0, 2.8; the keep's hall 4.4. Fog 4 to 220 m. The Leach is fought on the pump stage
  (`BOSS_ARENA_SPOTS['boss-leach']`). Cover: a box per room, door, stair, the gate passage and the twin cell (18); the sun comes in only at doors that face it AND open onto a deck (three).
  `routeTo` passes every doorway square (a point up to a metre either side of it). Traps met: the old water sheet ran through anything sunk below it; a sun opening at a stair's foot is under a
  roof; the strip behind a plate set 3 m from the wall is 0.65 m deep, so a big tank goes above 2.4 m forward over the plate; a stain on a wall is a decal, not a body leaving its room.
- **Brinewire** (`unit10`, `three/brinewire.js` + `brinewire/`, `tools/gen-brinewire-layout.mjs`, `tools/verify-brinewire.mjs`; site rebuilt 2026-11-17, `docs/archive/2026-11-26/plans/brinewire-world.md` section 9): A TIDAL
  BARRAGE. `brinewire/barrage-plan.js` (pure data on `lib/workings.js`, `outdoorDoors: true`) declares the wall (west face x -34.6, the crest road x -34 to -24, the deck to the east face at x 4, `DECK`
  12.6, never walked), and the walk as volumes: open kinds `yard` (the north yard runs the wall's full width, the south yard), `road`, `ramp` (two flights graded along z down the east face), `landing`,
  `apron` (the foot, three rectangles round the cage); roofed kinds `passage` (a door through a wall), `adit`, `gallery` and `room` (`ROOMS`: two gate houses on piers over the lagoon, three chambers off
  the gallery at 6.0 under the deck, the switchyard's cage at the foot). Every door is in a room's east side. `height(x, z)` is a volume's floor, within `EDGE` of an open volume's closed side the same floor,
  else `land` (crest and deck on the wall, the lagoon's bed west, the basin and the tidal flats east, the two headlands). `terrain.js` holes the ground mesh under the whole wall and every volume and BUILDS
  the barrage: the deck slab, the east face with the adit's mouth and a railing on its kerb, every open volume's closed side as a wall chosen by what lies a metre beyond it (a parapet; a retaining wall
  under higher land; a kerb and railing over the tailwater side, so the drop is seen; half a metre over the deck so it is seen across), the water's line on every face in brine, the walks' paving
  (one vertex-coloured mesh: joints, wear, salt), and each roofed volume's shell by kind and `shell` (`gable`, `mono`, `vault`, `beams`, `hall`, `cage` with alpha-tested expanded-metal mesh). Two water
  sheets, the lagoon at 10.2 and the tailwater at -1.6, each a mirror. `stations.js` furnishes one room per bench and draws each host's glass as one mesh. On the wall stand a turbine hall
  (`hall.js`) and a control tower (`tower.js`), both walked into, a goliath crane, transformers and hatches (`deck.js`) and a railway on the road (`road.js`); off it a walked pier to a cell
  platform (`pier.js`), four arched outfalls and a stepped spillway (`spillway.js`), a dredger (`dredger.js`), pylons and their lines (`lines.js`), and penstocks, a ruined copper works and an
  intake tower on the headlands (`far.js`). `plant.js` holds the lamps and the list of builders. Cover: a box per room, passage, the adit and the gallery (14); the sun stands 36 degrees up in the east-south-east, on the tall east face, and falls through the turbine
  hall's windows. `routeTo` stands off every doorway square to it. The Clamp is fought on the apron (`BOSS_ARENA_SPOTS['boss-clamp']`). Traps met: a parapet on a raised walk that
  reaches eye height (the deck's, at 13.7 over a crest at 12) hides the whole far side; a solid 0.6 m parapet hides a 12 m drop from someone standing at it, a kerb and railing does not.
- **Quicklight** (`unit11`, `three/quicklight.js` + `quicklight/`, `tools/gen-quicklight-layout.mjs`, `tools/verify-quicklight.mjs`; site rebuilt 2026-11-17, `docs/archive/2026-11-26/plans/quicklight-world.md` section 7):
  A REFINERY ON TWO LAVA FLOWS. `quicklight/refinery-plan.js` (pure data on `lib/workings.js`, `outdoorDoors: true`) declares the levels (`GRADE` 0, `PLOT` 5 south of the upper flow's front at
  z 7 to 9, sunk floors -3.5, -4 and +2), the walk as volumes (open kinds `yard`, `alley`, `ramp`, `court`: two grids of alleys joined by the `rise` ramp through the front; a ramp and a court down to
  each sunk room) joined by a `LINKS` table, and `ROOMS` (shells `arch`, `block`, `cellar`, `skirt`, `table`, `magazine`); `problems()` holds the plan to itself (room sizes, doors with a metre each
  side, ramps no steeper than 1 in 6, every opening answered). `height(x, z)` is a volume's floor, within `EDGE` of an open side the same floor, else `land` (the plant's hardstanding on each flow,
  the front between them, the tank bund at -4, the earth banked over the two bunkers, the lava field outside the fence). The ground mesh runs over the bunkers (their rooms are under it) and is holed
  under every other volume and the control block. `terrain.js` builds every open side as a kerb and handrail (a fence round the yards and at the plant's edge), a parapet over a drop or a retaining wall
  under higher land, the bund's wall, each room's shell, the control block, the cracking reactor on its round skirt and the reactor train on its table. `plant.js`: a rack of steel bents every 6 m over
  every alley (a bent's leg stands on higher land behind a retaining wall, or its beam sits in a shoe on a building's face), a lamp on a bent every 9 m or so, standards on the ramps' walls, a packer
  that fills every block with whole units (eight kinds) nearest the walk first and then on a finer pass, the bund's tanks, the feed heater, the flare stack, rod pylons and the far country. The
  lightning (`atmosphere.js` `buildLightning`) is the one declared light source besides the lamps: unlit bolt meshes, a sky flash uniform and the hemisphere's intensity, no PointLight. Cover: a box
  per room and passage (12), no sun openings. The Flare is fought in the flare yard (`BOSS_ARENA_SPOTS['boss-flare']`). Traps met: the cellar's beams at 4.5 m across the plate's line stood in the
  lean-in box (to 4.6 m), so its clear height is 4.7; `verify:arena` measures the arena table's collider as an axis-aligned box 4.8 m wide in x, so a boss mark must face along z; a guide leg that
  runs exactly along a shared plane belongs to neither volume, so `routeTo` nudges its test point off the plane.
- **Lodestone** (`unit12`, `three/lodestone.js` + `lodestone/`, `tools/gen-lodestone-layout.mjs`, `tools/verify-lodestone.mjs`; walls, sky and structures since replaced, see "Lodestone photographed and rebuilt"; site rebuilt 2026-11-14, `docs/archive/2026-11-26/plans/lodestone-world.md` section 7): A SLOT
  CANYON IN BANDED IRON. `lodestone/canyon-plan.js` (pure data) declares the hollow, eleven runs along a centre line (`LINE`: floor level over a landing at each bend, graded between), six alcoves (shared-layer
  volumes with one `to: null` mouth) and the pothole; `sample(x, z)` is the walk as a union with an inside depth, and everything is read off it: the height field (`height`: the floor inside; outside, held at
  the floor for 1.6 m, then up to the `tableland` by 3.6 m), `edgeColliders` (a box on every 0.5 m cell along the edge, merged), `edgeLoops` (the edge traced by marching squares), `coverSpec` (a box per run
  and the pothole below the rims, plus the alcoves), `routeTo` (centre line bend by bend, in by the mouth). `terrain.js` draws the ground mesh, a rock-face sheet along the edge loops (courses set back by bed,
  never over the walk) and the overhanging roofs (blocks; stepped or split by a chimney); all `phys: 'ground'`. `rock.js` colours rock by height in the world (beds run level across ground, faces and roofs) and
  carries an `lsStain` attribute for seams, seep stains and the trodden way. `stations.js` furnishes one alcove per bench (`host-plan.js` derives the plate from the alcove); a host faces along an axis, so
  `lodestone.js` turns its box colliders as boxes. The Coil is fought in the pothole (`BOSS_ARENA_SPOTS['boss-coil']`). Traps met: a rock fin under 7 m thick put the faces' top lips in the next part of
  the walk; a 0.4 to 1 m jog where an alcove's side wall met the canyon's wall put face vertices into the walk; a contour simplified against its original neighbours drew a 54 m chord across the rock;
  `lowBodies` reads the ground mesh itself near a wall foot (skip `terrainMesh`); an air hose's bounding box reached 2 cm into a bay.
- **Avalon ship** (`three/ship.js` over `three/ship/`, `ship-rooms.js`, `ship-graph.js`): built from a
  shared kit; doors open as you approach, portals are arches; `SHIP_ANCHORS` derived from the graph and
  must stand on clear deck; every doorway names its destination on both faces. `[E]` acts on what the camera is pointed at
  (`aim-target.js`), never what is nearest. Photographed 2026-12-28 (`docs/plans/ship-photoreal.md`; before it: `archive/2026-12-28/ship/`):
  every surface is a `coat` (`ship/skins.js`), a scanned skin in a paint, laid in the part's own metres; the mesh's uv carries two facts about the
  part (broken edge, part number). Loose things are scans (`ship/props.js`, placed in `ship/stowage.js`), controls are modelled (`ship/controls.js`).
  **No live lights.** `ship/light.js` reads a path-traced bake (`node tools/bake-ship.mjs`, about 7 minutes; needs g++, python3 with Pillow and numpy)
  from `public/textures/ship/light/`: a sheet for flat faces, a volume for everything else, a reflection probe a room. The bake is stamped with a
  fingerprint of the build (`ship/charts.js`): **re-bake after any change to the ship's shape, paint or lamps** (`verify:ship` fails when they part; the
  game then falls back to the volume alone). Lamps and their strengths are in `ship/light-plan.js`, read by both. `ship.addLight` only declares.
  `showRooms` hides what stands in any room behind a shut door. `node tools/ship-stills.mjs <dir> [view]` takes stills. Seams and fasteners are modelled
  parts, never drawn on a texture; only hazard stripes use `userData.worldUV`.
- **Voyage** (`three/voyage.js`, `ship-exterior.js`, `guide-arrow.js`, `screens/voyage.js`): at T4 a world
  is flown to, never stepped into; two passes with one camera; the only cut is inside a full cloud deck.
  Stepping off must not change a world's light count (`hatchLamp` descriptor into the `LampPool`). Stands
  down for T3 and below, first route of a page load, signed-out and reduced motion.
- **Hologram/terminals:** holos always display by default, dismissal is session-scoped; a press closes only
  via the "Close [X]" badge (`closeRect`). T4 terminals are `.in-world-terminal` overlays with `CLOSE`.
- **Boss arenas (the fight is seen):** `BOSS_ARENA_SPOTS` in `boss-arena.js` puts the player and the boss on open ground.
  A boss has no site, so `learn-quest.js` calls `stage.setArenaBench(questId, spot)`: `three/arena-table.js` stands a real
  bay bench (plate, steel deck, hazard-striped firing line, a box collider) 2.2 m in front of `playerPos` toward the boss and
  registers it in `world.benchAnchors` like a host's, so the tabletop **deploys onto it with the world behind it** and the boss
  in the glass (no private room); `disposeLearnQuest` takes it down. The player keeps their feet (walk is not suspended). The
  table's corner toy foe stands down in an arena (`viewer.arenaFight`). `BossArena` asks the leaned-in view to **look up at the
  boss** for each beat (`bench-host.js` `requestGaze`: arrival, a missed trial's blow, the
  collapse; `BenchViewer3D.gaze` turns the camera, never moves it; presses on the plate are ignored while it is away; reduced
  motion never moves the camera), and the arena's shake is applied by the leaned-in view (`setShakeSource`). It smokes and
  scorches more with every phase behind it. `verify:arena` holds the table's ground, the size of the bodies, the open line in front of
  each boss, the gaze and the shake.
- **Boss assaults (`src/learn/fight/`):** after each solved phase, already recorded, the boss comes at the player in real time, then the
  table comes back. `sim.js` is the rules (pure: a line to run on, blows with a wind-up, integrity, strain, parry, charge) and `bosses.js`
  every boss's moves; both are the same for all views. `assault.js` runs one: it steps the rules at 120 Hz, reads `input.js`, and tells the
  view, `hud.js` and `score.js` (music and sound, synthesised, in the boss's own tempo) what happened. The views:
  - `arena3d.js`: first person, in the world. `BossArena` owns it; `stage.fight = { update, scene?, camera? }` hands the stage's frame to
    it (the walk and the bench viewer rest, nothing else is drawn over). The line is `ground.js` `lineOf`, measured from the world's colliders.
  - `bog3d.js`: Thornmere's bosses, in their own scene, since the chamber has no ground. `chamber.js` `comeAt` starts it.
  - `view2d.js` with `flat.js`: 3D Off, in pixels. `FlatArena` stands in for `BossArena`; the chamber calls `fightFlat`.
  A body is rigid parts (`body3d.js`) posed by `pose.js` from the channels of `motion.js`; the pixel body is the same parts cut into
  pictures and hung by the same pose, so a wind-up is the same at 3D On and Off. Effects are pooled and built before the first fight
  (`fx3d.js` `warm`); fire and flashes borrow `world.lampPool`, no light is added. Everything under the page's body but the canvas and the
  fight is hidden while `body.fight-on` is set (`fight.css`).
  The player's blasts leave from the `orb` (`orbOf` in `body3d.js`; at 3D Off `view2d.js` `me`): a glowing sphere turning in brass rings.
  Never give the player anything shaped like a gun, or call it one.
  Reduced motion, the pause card and Settings (`known.js`) turn assaults off; then a solved phase plays the old volley.
  To work on one alone (dev server): `/src/learn/fight/lab/lab.html?boss=the%20hopper&phase=2`, `lab/bog.html?boss=bogwalker`,
  `lab/flat.html?boss=hopper`; Enter starts the first, `&hand=1` stops the clock until `lab.run(seconds, true)` lets the bot play.
  **After a change to `sim.js` or `bosses.js` run `npm run verify:fights`**: it plays every phase of every boss as a fair player, a
  fumbling one and an idle one. New boss: `bosses.js`, `names.js`, a body in `tools/foe-forge/`, `sprites.mjs`, and a place in `view2d.js` `PLACES`.
- **Mobile:** twin sticks (`three/touch-controls.js`, `syncTouchControls` in `stage.js`) show whenever the
  walk is the foreground — on planets and at a built bench (`bench-deployed`) — and hide for modals,
  sidebar/dropdown, terminals, cinematics, full-page `.screen-container`/`.lq` pages and the chamber; an
  element counts as blocking only if it is actually laid out (`getClientRects`). Game mode
  (`game-mode.js`): Fullscreen API inside a gesture, installed Home Screen, or full-bleed `100dvh`;
  `autoEnter()` is called synchronously before awaits. Nothing locks the way a phone is held: held
  upright, the first loading screen suggests sideways for the best view (`ui/loading-screen.js`), and every screen works both ways.
  Benches on a phone, both ways up, are laid out in `mobile-bench.css`, whose two media queries match `ui/phone-view.js`: nothing stands
  on the table or the molecule; sideways, the answers, messages and tour cards take a right-hand column, upright they stack on the
  dock; stage lamps, Tour, Findings, Primer and Calculator sit behind More. `node tools/phone-fit.mjs` measures it (3D Off: `MODE=off`),
  and `VIEW=390x844 node tools/bench-shots.mjs` photographs it. Other phone CSS lives in `mobile*.css` (≤768 px; `mobile-game.css` not width-scoped);
  hooks `m-screen m-<name>`, `m-grid-1`, `m-head`, `m-tap`, etc. Canvas sizes from `visualViewport`.
  In-world terminals (Star Map, Inventory, …) take the glass edge to edge below the HUD on a
  phone in both portrait and landscape; they are never docked to one side.

## Atoms and molecules stand up at 3D On (2026-11-22)

From Ligar (unit03) to Cinder Halo (unit14), every bench picture of atoms, ions or molecules is a solid at `3D On`; Tallow and
Lanternfall are left as they were. `src/learn/table/solids.js` runs a kit's own flat painter twice: once against a recording context
(filled circles in the claimed size range are atoms, stroked lines joining two of them are bonds, a short word on one is its symbol or
charge; transforms are followed) and once on the real canvas through a context that skips exactly those draws. The atoms become
ball-and-stick solids (instanced spheres in the painter's colours, a rod per bond, two or three for a double or triple bond, the symbol on
a tag on top of the ball); circles drawn touching are bonded where a claim says `bonds: 'touch'` (Kettle's space-filling equation
windows). Molecules lie level, each at the height of its biggest ball.

- **Claims:** `src/learn/table/kits/solid-claims.js` lists the fixture and piece kinds per kit (size range, `bonds`, `live` for a moving
  picture re-read at 30 Hz, `build: false` where the kit's own dress already stands the atoms up: Teeter's crowds, the heat kit's well).
  Left flat on purpose: notation (the Lewis slate, skeletal formulas, formula cards), graph markers, lamps, gauges and glass.
- **Wiring:** `table2d.js` paints a claimed fixture through `paintStripped` only when `view.solids` says so, which only the built table
  passes (`table3d.js` `repaintGround`), so `3D Off` keeps every flat atom. `table3d.js` joins `fixtureSolids` to the kit's `dress3d`
  (`joinDress`), strips a claimed piece's face in `faceMaterial` and stands its atoms on it (`standSolids`; a piece the kit builds with
  `piece3d` is left alone). Live screens (`lode-3d.js` `liveDress`: Lodestone, Thornmere, Cinder Halo) paint without the atoms too.
- **Check:** `verify:solids` (`tools/verify-solids.mjs`) reads every claimed fixture and piece on every live stage: the painter draws
  the same draws twice (so the skip indexes hold), the stripped picture keeps no atom, the solids hold one ball per atom read, and
  Tallow/Lanternfall claim nothing.

## The 3D reaction kit: glassware with molecules in it (2026-12-01)

Where a bench draws a container of particles (a reaction pot, a beaker, a flask, a window onto a sample), `3D On` stands real glass on
the plate with ball-and-stick molecules inside that move by phase. Plan and status: `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/reaction-kit-3d.md`.

- **Shapes** (`src/learn/engine/molecules3d.js`, pure): `molecule(text)` gives a species in three dimensions with bond orders: hand-written
  shapes for the common species (water bent, CO2 linear, NH3 pyramidal, CH4 tetrahedral, nitrate planar, sugar rings), VSEPR for one centre
  with atoms round it (oxyacids put their H on O), a zigzag chain with hydrogens filled to valence for the rest. `ionsOf` splits an ionic
  formula into its ions (`Fe2O3` → 2 Fe³⁺ + 3 O²⁻); a salt is never drawn as a molecule. `roomPhase` is a species' phase when a bench's
  equation gives none.
- **Glass** (`src/learn/engine/vessel3d.js`): `beaker`, `flask`, `round`, `tube`, `jar`, `tank`; liquid to a level, lid or stopper.
  `real: true` on a vessel (`vessel-dress.js`, `vessel-drive.js`) makes it heavy laboratory glass from `engine/lab-glass.js` (a wall with two faces, a
  rolled lip, ground joints, metal and rubber fittings); the optional olympiad benches use it, the older benches keep the plain glass.
  Solids pack into a lattice on the floor and shake (a 1:1 salt alternates its ions); liquids drift slowly under the surface and push
  apart; dissolved particles spread through the water with water molecules among them; gases fly and bounce, and a gas marked `escape`
  leaves an open glass. `tempC` speeds everything up when warmer. A reaction is played from `before` to `contents`: particles in both
  stay (an ion that ends in a solid travels to its lattice place), used particles meet in groups, products appear where they met. The
  same set-up with new contents (a burette press) keeps what it can and fades or grows the rest; a change of phase moves the same molecule.
  Instanced balls and sticks, no lights, glass `depthWrite: false`. Reduced motion shows the end state.
- **Wiring** (`src/learn/table/kits/vessel-dress.js`): a kit writes `vessels(f, state)` from its own planner reading and registers
  `dress3d: vesselDress(fn)`; the vessel runs its own motion. The flat crowd under the glass is stripped by the kit's claim
  (`build: false`) or by the painter checking `b.bodies` (and `b.scope === '3d-live'` on a live screen). Wired this way: Kettle `changepot`,
  `eqwindow` (with `phases`), `reactor` (no window, no syringe), `ionpot` (no window), `titrator` (ions only where the stage has the particle
  window), `hsabwells`; Mirrowen `window`, `vapour`, `heatcurve` (with `window`), `cooler` (`matter-vessels.js`); Lodestone `beaker` (a flask
  of copper complexes, `Cu(NH3)k(H2O)6-k 2+`, beside its live screen); Thornmere `ttest` bromine (a tube of bromine water, Br₂ gone when the
  colour goes; the sample's molecules are never drawn); Lanternfall's cuvette piece (one coloured ion per drop, none in a sealed cuvette).
- **Pouring, slowly (2026-12-07)** (`engine/pour-timeline.js`, `table/kits/pour-show.js`): a played set-up may give `pours`
  (`[{ kind: 'powder'|'liquid'|'gas', tint, piece?: id, proxy?: { name, shape, side } }]`); a `before` entry with `via: k` arrives with
  pour k, the solvent's water with `solventVia`, anything else is in the glass from the start. Before the key the glass holds only that;
  on the key each container in turn opens, rises, moves over the glass, tips about its pouring lip (held high enough that no shoulder dips
  below the lip) and empties (powder as falling grains, liquid as a stream, a gas jar mouth to mouth), then goes back; a `proxy` (water for a
  solution, the pot's own supply, a reagent bottle) is set down beside the glass first and taken away after. A liquid pour raises the
  level by its share; a sealed glass's lid comes off for the pours. The reaction plays after the last pour (meet 1.2 s, grow 0.35 s, settle
  1.0 s); a powder then its water is poured within about 6.5 s (a set-down container gets ready while the last one pours). Both sides read one clock (the glass's `showClock` and the shared timeline). A jar that poured stays empty while its glass shows
  that run (`pourable(container, pieceId)` on the piece's `buildLabContainer3d`). While a glass is busy, `pourBusy(fid)` holds the
  fixture's after readings (slate, lamps, balance after, lamp bulbs) and the pot kit's `live` repaints the plate until it ends. Wired:
  `changepot` (sample jar, then a Water bottle when the change is in water), `reactor` (seated jars, then the dial's supply; crates are
  not poured), `ionpot` (both solution jars, or two bottles for a dial of mixtures), `hsabwells` (a reagent bottle per well).
  `verify-vessels.mjs` seats a jar where a stage leaves a seat empty and checks the order and pace of every pour.
- **Driven mode** (`src/learn/table/kits/vessel-drive.js`, `vessel.drive`): where a bench's painter moves its own particles and the bench
  counts that motion, the painter keeps every particle. `drivenDress` re-reads the painter each frame and stands each dot inside a WINDOW in
  glass, as its species' molecule where the kit maps the ink (else a plain ball); side view (down the picture is down the glass) or top view;
  depth from the particle's index. Windows are given by the kit or found (`findWindows`: dark panels that hold dots). Rings round a dot are
  kept as an amber ring (a tracer); a window may take hollow rings as particles, add particles the picture draws as squares (`extra`), tint
  molecules by the dot's colour (temperature), stand a piston, or leave out the glass where the bench builds its own container. Dots outside
  the windows keep the fixture's own dress (`rest`; `pans-3d.js` `keep`, `ph-3d.js` `keep`, `solids.js` claim `keepAt`). Wired: Teeter `pan`
  (glass tray, A and B plain), `vessel` (gas molecules under a piston), `beaker` (the salt's ions; the heap a lattice of them)
  (`pans-vessels.js`); Verdigris `phflask` (species from its legend), `phmix`, `phneut`, `phrace`, `phscale`, `phsolid` (`ph.js`
  `GLASS_KINDS`); Ember Reach `cup` (water molecules tinted by temperature inside the lagged cup, the sample's rings as atoms) and `lattice`
  (`heat.js`); Brinewire `celldip`, `cellgalv`, `cellredox`, `cellloadrun` (metal ions by ink; `cell-vessels.js`); Quicklight `kvessel` and
  `lead` (the equation's first reactant and product; `rate-vessels.js`).
- **Bellows** keeps its own planner-driven particle field (`engine/gas-particles.js`); a kind that names its gas (`species`) is drawn as that
  molecule, and the mixture tank's legend shows the molecule (`engine/molglyph.js`) at 3D On instead of the bead shape.
- **Shapes added for these:** a salt's formula unit is an ion cluster with no bonds (`ionCluster`), octahedral and square metal complexes
  (`complexOf`), acetone and diethyl ether.
- **Not wired, and why:** Kettle's gas jars (a 3D jar would show the gas the bench asks you to test for); counting windows graded by disc
  count; Teeter's clips and bar instruments; Verdigris `phpour`, `phtransfer` (their balls are the atoms of one drawn molecule) and strip,
  burette and rig marks; Brinewire `cellscene` (already a 3D model of glass, liquid, strips and ions); Quicklight `collview`; Tallow (piles
  on balance pans and sealed crates, no container of particles); Ligar (blocks on a hotplate and a lattice grid built from pieces); Cinder
  Halo (its decay grids are counted); Mirrowen's press, solution drop and solid tester.
- **Check:** `verify:vessels` (`tools/verify-vessels.mjs`): every species' shape is sound and matches its formula; every glass on every
  live stage (a dress's own or nested in it) builds, syncs and ticks with every particle finite and inside, the key is pressed where it
  can be and the reaction played, and a settled solid stands still under reduced motion; Bellows' gases stand as their molecules; the
  cuvette holds one ion per drop and a sealed one none. `verify:solids` counts a `keepAt` claim's atoms; `verify:teaching-teeter` walks
  nested instanced meshes.

## Quest questions, opening scenes and world troubles (2026-11-20)

Plan and status: `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/mystery-walkup-plan.md`. Every non-Toolkit quest opens on a question (`quest-story.js` `mystery`) and its
debrief's Case Pin answers it; the debrief (`ui/story-anim.js`) and the Case Board show the question above the pin.

- **Asking.** On foot, 3D On or Off, `[E]` at a bench plays its quest's opening scene (`stage.playIntro`; `pixel/world-walk.js` `open`), then the
  bench opens and skips its question card (`story/intro-shown.js`). Reached any other way, the bench opens on the question card
  (`ui/case-open.js`). Stage 1's lead line is the question (`frame.js`), else its `stage-story.js` line.
- **A scene** (rebuilt 2026-12-30; the step-list scenes before it are in `archive/2026-12-30/intro-scenes/`) shows what happened, what it left and the person it
  happened to. Data: `src/npc/intros/<world>.js` `INTROS`: `event` (a kind and its options), `when` (a flashback's caption; none means it happens
  live in front of the player), `who`, `tell` (their two or three lines: what they saw, then what it costs them), `deed` (the Fifth's figure is there).
  `who` is the person who writes the email after the quest. `intros/scene-plan.js` turns that into the same four shots everywhere (`event`, `after`
  for a flashback, `tell`, `ask`, where Vess puts the question) and holds every length (`EVENTS`).
- **No travelling.** Shots are cut together through black; each camera is already where it can see and only drifts up to 0.35 m. People are put on
  their marks in the black, walk at their own pace in view, and stay until the next cut. Crew on their round nearby are sent to another post in the
  black, and anyone who comes near while it plays waits.
- **One player, two games.** `ui/scene-player.js` has the order, cuts, caption, line card, keys and SKIP. `three/mystery/director.js` stages a shot in 3D and
  `pixel/intro-scene.js` in pixels, where `game.js` `opts.view` moves the picture in close.
- **Events.** A kind is drawn twice: `three/mystery/events.js` (from `event-kit.js`: sheets, debris, jets, plumes) and `pixel/intro-events.js` (about 8 pixels a
  metre). Both are functions of `p` (0 before, 1 done) and a clock, so an event can be shown at any moment. A new kind needs a length in `EVENTS` and
  both drawings.
- **What it leaves** stands in the world until the quest is solved, then goes over 3 seconds (`mystery/site.js`, `PixelDamage`). In 3D it is built by
  `attachCrew` before the crew's walk grid, so its solid part (`foot`) is a wall to crew and player. Nothing is hidden and brought back: a part that is
  not there yet is a point too small to see. A scene has one light from the world's `LampPool` (`site.light`), on only while it plays. The world's own trouble (`SYMPTOM`) stays until its
  boss is beaten: `lamps: 'sputter'` drives every `LampPool` source out of step, `'dim'` sags them together, and both restore the world's intensities.
- **Placing.** `node tools/npc/pick-spots.mjs [world ...] [--quest id]` stands each event near its bench and finds cameras that can see it
  (`tools/lib/scene-sight.mjs`), into `intros/spots.js`. Run it for a quest whose event changed size, or a world whose layout moved near one.
  An event can say it belongs under the sky (`outdoors`) and where nobody would stand (`wet`); no post, rail or tree may cross a camera's view of it.
- **Materials** come from the world the scene stands in (`mystery/coats.js`: its `propCoats()`, else its own timber, steel, brick... by name).
  What moves casts no shadow; `Build.shade()` lays a soft dark patch under whatever has come to rest, by itself. `rest` in an event's `done()` is what the
  question's camera looks at: change it and pick the spot again (the check says so if you forget).
- **Checking.** `verify:intros` holds all of the above and plays every scene in both games, failing if anyone is seen to jump, appear or vanish.
  To look: `node tools/intro-shots.mjs <outdir> <world>[/quest] [--flat] [--phone]` photographs each scene's moments.

## Crews (NPCs) — every Learn world (2026-11-19)

Plan and status: `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/npc-plan.md`. Every Learn world has six people walking their rounds: Tallow (`unit01`, the pilot) and the
thirteen after it (`unit02`–`unit14`), 84 in all, each world with one side task.

- **Bodies** are Microsoft Rocketbox avatars (MIT; notice in `public/models/npc/LICENSE-rocketbox.txt`), 28 listed in `src/npc/models.js`
  (construction, fire, medical/lab, pilot, security, delivery, gardener and everyday clothes; `group: 'Adults'` for the everyday ones).
  No body is used twice on one world; a world loads only its own six. `tools/npc/build-models.mjs --src <Rocketbox root> [--missing]`
  converts them (needs Blender 4.4+ and Python with Pillow; the sources are not in the repo: a sparse checkout of the needed avatars
  and clips lives in git-ignored `assets-src/rocketbox/`; `--missing` builds only bodies or clip files `public/models/npc` lacks and
  merges the manifest): `prep_textures.py` turns each colour/normal/specular TGA set into glTF colour, normal and metal/rough maps
  (roughness from specular; a part with only colour gets a flat normal and matt roughness; a colour shipped only as a variant, e.g.
  `_color_blue`, is used as the colour), `build_glb.py` rebuilds the materials and exports `<id>.glb` (desktop: ~10k triangles, 2048
  colour on body and head) and `<id>.lite.glb` (handset: decimated to half, 512 textures), and one clip file per skeleton
  (`clips-m.glb`, `clips-f.glb`). The walks were captured moving: the build takes the travel off the root and writes each walk's ground
  speed into `manifest.json`, and the runtime scales the clip to the walker's speed so feet do not slide. `slim-clips.mjs` keeps only bone
  ROTATIONS (plus the root's position) as 16-bit quaternions, so a clip plays on any body of its skeleton without stretching limbs, and
  drops Biped's `Nub` end-markers.
- **Data** (pure, no THREE): `src/npc/tallow-crew.js` and `src/npc/crews/<world>.js` each declare `POSTS` (world `[x, z]` + a `look`
  point), `CREW` (name, role, model, looping `schedule` of `{ post, act, for: [min, max] }`, `talk.default` line sets plus `afterBench` /
  `afterClue` sets) and `TASKS` (one per world; `item.kind` is tarp, cloth, glove, paper, glass, metal or bolt). `src/npc/crews.js`
  registers every world (`CREW_WORLDS`: key, world id, module, class, its crew, posts and tasks) and gives `walkFor(key, world)` (the walk
  grid options) and `keepOffFor(world)` (the boss arena from `data.arena`: discs round the boss, the player's mark and between).
  `src/npc/talk.js` picks a line set (a side lead's step first, then unlocked sets, then everyday ones, moving on each talk).
- **Posts** for the thirteen later worlds were proposed by `tools/npc/pick-posts.mjs <world>` (reachable from the spawn, clear by 0.8 m,
  7 m from every bench approach and every other post, off the arena; by landmarks first, then spread over ground within 24 m of a
  bench or landmark; dealt into six rounds of three neighbouring posts, plus a task item spot) and pasted into the crew files.
  `tools/npc/scout.mjs <world>` prints a world's walkable area, ground heights and landmark-side spots. Both are authoring aids;
  `verify:npc` is the check.
- **Simulation** (`src/npc/crew-sim.js`, pure): a 0.5 m walk grid closed by the world's colliders (bucketed on a 4 m lattice), every bench's
  bay (`bench-bay.js` `bayBoxes`, less the lean air), the `keepOff` discs, ground outside the `floor` heights, and (with `maxStep`) ground
  that changes more than 0.3 m across a cell, so terraced and hilly worlds are walked by their ramps and slopes. Tallow keeps the pilot's
  settings (±72 m, one flat level, its pit closed); the others use ±96 m (the player's walk is held to ±100 m), a wide floor and the step
  rule. A* per schedule leg, string-pulled, cached. Members stop for the player standing in the next 1.6 m of their way, give way to each
  other by roster order, step aside after 2.5 s, and stop and turn to the player while talked to.
- **Runtime**: every Learn world calls `attachCrew(this, '<key>')` (`three/npc/attach.js`) at the end of its constructor (3D On with a
  renderer only; no crew in node checks or 3D Off), `this.crew?.update(delta, cameraPos)` first in `update`, and `this.crew?.dispose()`
  in `dispose`. `three/npc/crew.js` (`Crew`) fills the walk grid 3 ms a frame (up to ~0.75 s of work on the busiest worlds, so it is
  never one stall) and starts the crew when it is done. A body is shown only once warmed (`Crew.warm`): its materials compiled with
  `compileAsync` and its textures sent up with `initTexture` about 2.2 Mpx a frame (a desktop body has 15 textures, two at 2048²;
  uploading six bodies on one frame was the freeze on landing). The stage calls `warm()` on the voyage destination's crew every frame
  of the flight, so grid and bodies are ready before the ramp opens; `three/npc/figures.js` loads and clones bodies (`SkeletonUtils.clone`), switches
  alpha parts to alpha-test, and plays clips through `src/npc/gait.js` (pure): `Gait` picks the clip (a body that arrives or is
  spoken to stops at once; one held up on its way leaves its walk only after standing still 0.2 s; any movement walks at once, so
  feet never slide), and `ClipPlayer` times them (each clip's time and rate, and `Blend`'s weights: every clip but the current one
  fades at its own rate and the current one takes the rest, so the weights sum to one and the bind pose never leaks in; a clip still
  fading carries on rather than restarting). A stop plays the walk on to its next feet-together frame (`NPC_STRIDE` in
  `npc/models.js`) and fades it out exactly there (`stopPlan`), and a walk starts on such a frame; the figure's actions only sample
  the player's times and weights. The crew sim eases walkers off over 0.4 s and into their posts over the last third of a metre,
  and opening scenes (`mystery/director.js`) ease the same way and hold the crew under 1.6 m/s, the fastest the walk shows without
  sliding. `verify:npc` runs `Gait` and `ClipPlayer` on its ten simulated minutes per world and measures the feet where every stop ends. Bodies come in round 70 m, over 9 m either side; past 30 m animation steps at 10 Hz; real shadows only
  within 40 m (a blob decal further off, fading out by 28 m, and always on a handset); a handset draws at most four. The crew group is part of the world
  (`markWorldOwn`) so walking crews do not hold an open bench's shadow live. The cover mask is applied to each body as it arrives.
- **Stage wiring** (`stage.js`): `aimedInteraction` adds `crew.aimTargets()` to the Learn world's targets (`[E] TALK TO <NAME>`, `[E] TAKE <ITEM>`);
  `onInteract` advances the open talk card first; `worldColliders` appends the crew's moving discs (updated in place, so the player cannot walk
  through a person); `syncCrew` switches the standing world's crew on and the rest off; `setArenaBench` hides the crew during a boss fight.
- **Talk card and carry chip**: `src/ui/npc-card.js` (bottom card, name + role, one line per [E]/click/tap, Esc or walking 4 m away closes).
- **Side leads** replace the old side tasks (plan `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/side-leads-plan.md`, patterns `/Volumes/hard-drive/Builds/avalon-archive/docs/archive/2026-12-09/plans/side-leads-patterns.md`):
  a step machine (`src/npc/lead-state.js`, flag `npc_lead_<id>`), per-world data (`src/npc/leads/<world>.js`, registry
  `src/npc/leads.js`; a world not yet given leads runs its old `TASKS` entry as a three-step lead), props (`three/npc/lead-props.js`),
  field checks (`src/npc/checks/`, opened over the world by `ui/field-check.js`), and the Manifest 30-A story (`src/story/threads.js`).
  A finished lead files `lead:<id>` (an old task's return still files `crew:<task id>`). No XP and nothing gated; 3D Off has no leads.
  Checked by `verify:leads`; the task code is archived in `archive/2026-12-04/npc-tasks/`.
- **Checks**: `verify:npc` (`tools/verify-npc.mjs [world]`, starts first in `npm run verify`; loads glTF headlessly through
  `tools/lib/npc-gltf.mjs`), per world: posts clear, reachable, off bays and the arena; every leg walks clear; ten simulated minutes with a
  wandering player (no wall, bay, arena or person overlap, no ground steeper than the walk allows plus 0.15 m, no wait over 12 s, every stop
  reached); line rules (≤25 words, no digits, banned narrative words); tasks and unlocks name that world's benches and real clues, no body
  twice on a world. Across worlds: unique member ids, names and task ids, one task per world; no XP calls; every body 1.5–2.0 m, binding
  every clip it plays with its ankles on the ground through a walk.

## Briefing films

The campaign opening and each world's arrival are videos (`public/briefings/<id>.mp4`, 1280 x 720, 24 fps, silent, with a poster `.jpg`), filmed
in Blender on the game's own worlds by `tools/briefing-films/` (its `README.md` is the guide to remaking one). `src/ui/cutscene/films.json` is read
by both sides: the film maker takes each shot's length from it, and `src/ui/cutscene/index.js` pairs the shots with the lines in
`src/story/saga.js`. `src/ui/cutscene-player.js` plays a film, holds just before the end of any shot that has a line, and starts each shot on a key
frame so Back and Next land at once. The place name over the first shot is page text, not part of the video. With reduced motion only the last frame of each spoken shot is
shown; if the video cannot load, the poster stands in and the lines still run. `films.lock.json` records the world shape (the light bake's
fingerprint), shot file and shot lengths each film was made from; `verify:films` compares them with the code.

## Erebus

The Charge Gardens quest was archived on 2026-12-21 (`archive/2026-12-21/README.md`). Its world, baked light, pixel map, briefing
and briefing film stay in the code for a future side quest; no route leads there. `#/quest` goes to `#/contracts`. The server and the proxy still
hold Quest 1's stage data and XP, so players keep what they earned.

## Player journey

`#/` landing (Try Demo, Play; the ship's flight as it is scrolled, `src/landing/`) → `#/demo` (two stages, no account) → `#/register` or `#/login` ("Continue as Guest" for local-only play) → `#/onboarding` (a player with a guild slot
never sees the picker) → `#/bridge` → `#/inventory`, `#/quarters`,
`#/settings`, `#/admin`, `#/learn…`, `#/drills`, `#/casefile`, `#/contracts`, `#/crew/:id`. Nav labels
match page titles: BRIDGE, STAR MAP, LEARN, INVENTORY, CREW. The Star Map is the galaxy chart
(`ui/galaxy-map.js`, draws only what it's handed) with links to Practice, Briefing, Contracts and the Prologue. A world's plate and list row carry
one key, `Enter` (no world name, Briefing, Drills, Zoom To or Whole Map; those live inside the world).

## Progression and story

Levels 1–12 table-driven (`progression/levels.js`); requisitions, commendations (~40, zero XP), marks,
Field Manual, weekly watch, contracts, public profiles
(which omit failure stats) — all cosmetic, verified by `verify:progression`.
Story: 4 acts, enemy = the Fifth Guild, all copy as Quartermaster Vess transmissions (≤2 sentences,
diegetic, withheld vocabulary, never states a stage's route, never between a miss and its message).
Opening a briefing files it in the Case File notebook (`recordNotebook`, ids only); `verify:story`.


## World-by-world rollout (2026-10-23)

Lanternfall, Ligar, Bellows and Ember Reach were reworked to the Tallow pattern (T1 to T8, U1 to U5 of `docs/archive/2026-10-29/Avalon problems and clashing rules.md`).
Each world's build record is in its plan file (`docs/archive/2026-11-26/plans/lanternfall-world.md`, `docs/archive/2026-11-26/plans/tallow-ligar-world.md`, `docs/archive/2026-11-26/plans/bellows-world.md`, `docs/archive/2026-11-26/plans/ember-reach-world.md`).
Registry after the pass: 44 quest modules, 38 benches, 6 bosses, 223 stages. Every reworked bench is cut to 3 to 5 stages, has one
`predict: true` click stage whose guess the next stage quotes, a lead line (never on a boss), Tour steps for every tool and no briefing; bosses
keep five distinct phases. Lanternfall 50 stages, Ligar 45, Bellows 33, Ember Reach 33. Field points that only carried a copy of the bench
(Lanternfall `flume`, ice hole; Ligar `chip`, `sump`; Bellows `gauge`, `bleed`; Ember `flowline`, `edge`, `coil`) or acted as a lock are
retired; the hardware stays as scenery and each `verify:<world>` expects the new list. 34 story animations exist (Tallow 7, Lanternfall 10,
Ligar 6, Bellows 7, Ember Reach 4); painters live in `ui/story-scenes-<world>.js`, merged into `SCENES`.

**Shared hooks the passes added**
- `table/tour.js`: `registerTour(kitId, {fixtures, pieces, dials})` and `addTourText` for a kit's own words; per-world files `tour-ligar.js`, `tour-lanternfall.js`, `tour-bellows.js`, `heat-tour.js`. A `<kit>:<kind>` entry is looked up before the generic one.
- `engine/table3d.js`: a `dress3d` group may carry `userData.sync(fixture, state)` (called from `syncFixtures`), `userData.update(fixture, state)` (state-following dress) and `userData.tick(dt, still)` (every frame, `still` for reduced motion).
- `engine/model-parts.js` + `ui/model-viewer.js`: reward model types `gas` (Bellows), shapes/crystals/lobes (`model-parts-ligar.js`), wave/photons/ladder/orbital/rack/radii/cuvette (`model-parts-lanternfall.js`), molecules and boxes (`model-parts-ember.js`). A wave is the exception: it is a flat trace on the desk, never turned, animated from its first wavelength to its last and back so its crest rate and colour follow. Bond rods take `order` (up to 3), `r` and `thin`.
- Per-world solids: `gas-particles.js` and `kits/gas-3d.js` (a sealed box and cylinders with moving particles), `ligar-mol3d.js` (molecule cards stood up as solids at `3D On`), `lab-props-lanternfall.js`, `heat-solids.js` and `heat-parts.js` (bath, bond, phase box, cells, chamber).
- `verify:table` "Predict first" holds `unit01`, `unit02` and `unit03`; Bellows and Ember Reach hold the same rule in `verify:learn` and `verify:ember` (`tools/lib/ember-learn-checks.mjs`). Lanternfall's per-quest checks are in `tools/lib/verify-lanternfall-learn.mjs` and `tools/lib/lanternfall/`.
- `verify:story` requires an animation for every quest of Tallow, Lanternfall and Bellows.

**Not done / open**: the owner has not played any of the four worlds (nothing was browser-tested). Lanternfall's `src/ui/field-manual.js` was re-pointed to the new stage indexes. The cut stages are in git history (`6628c43`); only Lanternfall's old verify block was archived (`archive/2026-10-23/`). Ligar `q8-hybrid` has no lead line (it is in `NO_LEAD`).

## Per-bench build notes (moved from CLAUDE.md, 2026-10-29)

These were the long per-bench paragraphs inside CLAUDE.md's doctrine. The rule each one illustrates is in `PRODUCT.md` ("Building a Learn world"). They are kept verbatim as build records; where a note and the code disagree, the code wins.

### Table piece geometry (formerly a CLAUDE.md doctrine bullet)

- **Table piece geometry (`table-props.js` / `table3d.js` / `atom3d.js` / `ligar-props.js` / `orbital-props.js`):** Cards are rounded slabs, tokens are pucks, subatomic particles (protons, neutrons, electrons, specks) are rendered as solid 3D spheres resting on the tabletop with mapped signs/labels, prediction models (`buildModel3D`: Dalton solid billiard ball, Thomson plum pudding with embedded electron spheres, Rutherford tiny dense center with outer orbit ring), nuclei (`buildNucleus3D`: central dishes with planar/tilted non-overlapping layouts ensuring all protons and neutrons are completely visible from default view without occlusion for exact counting), specimens (`buildSpecimen3D`: 3D atom displays with concentric orbit rings, continuously orbiting electrons, charge needle gauges, and protective cage domes), and atoms (`buildAtom3D`: 3D clustered nucleus with tilted orbital rings and continuously spinning electrons), grounded by a contact base pedestal on the tabletop plate (unless disabled via `opts: { atom3d: false }` or `diskAtoms` on specific stages such as Tallow site 1 stages 5–7 and Tallow site 4 stage 7, where atoms/ions revert to the drawn disk/bead version). On Ligar molecular geometry benches (`domain.js` / `domain-hub.js`, `q6-shape`, `boss-warden`), the VSEPR atom kit renders in authentic 3D: the central hub atom floats elevated above the table plate on an emitter base pedestal (`floatY = HUB_R * c.s * 2.4`) with equatorial socket rings removed, while attached peripheral atoms and lone pair lobes branch in true 3D space according to their VSEPR spatial vectors (tetrahedral 109.5°, trigonal pyramidal 107°, bent 104.5°, linear 180°), revolving in 3D with the Turn dial. Tabletop lathe stands are hidden on joined atoms (`baseMesh.visible = false`) with 3D angled steel bond rods connecting the floating hub ball directly to each arm ball in 3D space (`Table3D.layJoins`). Lone pairs render as clean translucent balloon lobes attached directly to the hub ball surface along domain vectors without detached gaps, floating lathe stands, or interior rods. Protractor tools interact with elevated 3D floating arms via direct mesh raycasting in `Table3D.unitsAtRay`, enabling immediate angle measurements across non-coplanar 3D geometries. All materials across orbital and domain props are table-owned (`c.own(...)`). Orbital pieces (`p.kind === 'orb'`, `orbital-props.js` `buildOrbitalPiece3D`) render across all quest benches as authentic 3D spatial models mounted on turned metal tabletop pedestals with front identification plaques: spherical s clouds with inner core density shells, dumbbell px/py/pz orbitals with dual lobes and quantum wave phase coloring (amber + phase, cyan - phase), directional hybrid lobes (sp, sp², sp³), and visible live electrons inside the clouds (unpaired single electron or opposite-spin paired electron spheres) with quantum circulation and breathing animations. On hybrid orbital mixer benches (`q8-hybrid` `mixbowl`, `buildMixer3D`), the mixing apparatus physically mixes the orbitals in 3D space: a swirling vortex in the mixing basin on the left, an energy conduit bridge across the center, and a reactor plinth on the right where hybrid orbitals blossom in 3D space above the central carbon atom (e.g. four tetrahedral sp³ lobes revolving in 3D space with electrons inside each hybrid cloud). Mounted specimens with electron rings (`atoms.js` `paintSpecimen`) draw distinct concentric track bands and high-contrast solid orbit rings (plus dashed empty-shell guides when `maxRings` is configured) so shell separations and electron counts remain distinct at a glance. Plaque legends (`bench3d.js` `engravedPlaque`) scale font size to fit width and height down to minFont, clamping offsets to padding to prevent clipping on single-word tokens ('Together', 'Rainbow'). Emitter piece tags (`lab-props.js` `buildEmitter`) sit clear of heat fins along +X so ribs do not occlude labels ('Relay mast', 'Galley oven', 'Medic X-ray'). Ruler start ticks (`optics-draw.js` `paintRuler`) left-align LO marks to avoid socket bezel overlap ('0.1 nm'). Pieces seated in holder sockets (`buildSocket` 'holder', including `cloud.js` films/tiles) elevate to rest atop the socket's 0.010 m rubber pad, and well sockets (`buildSocket` 'well') elevate cuvettes by 0.022 m (`table3d.js` `placePieces`), preventing pieces from sinking inside the socket base. Cuvettes (`lab-props.js` `buildCuvette`, `cuvette-draw.js` `paintCuvette`, `cuvette.js` `dress3d`) render authentic spectrophotometer proportions (~3.3:1 slender height-to-width ratio, 30 mm square profile), hollow cell geometry with a thick optical glass floor, polished clear optical windows along the beam axis (X), frosted/ground handling faces front and back (Z), open top rim with bevel edge (no steel collars), etched orientation triangle mark ("▽") and 10 mm path mark, liquid column with curved concave meniscus, and aligned beam pass-through (ground + 0.048). Spectrometer fixtures with a slot omit glass instrument case glazing (`deckStyle` null) to keep the sample well open. In 2D (`cuvette-draw.js`), the transmission strip and label start right of the slot (X=24) without overlapping the slot rectangle, and `gotThrough` uses an effective visual absorption path to clearly extinguish orange light at ~630 nm. The orbital cloud view fixture uses an enlarged, interactive continuous 2D/3D joystick viewer (`props: { joystick: true }`) for azimuth (`turn`) and polar tilt control, continuous rotation via joystick drag or plate drag, and clean slice toggle button without competing nodal slice overlays or jump snapping.

### Per-bench wording and layout decisions (formerly the tail of the "Plain labels" bullet)

Across Tallow benches (`q2-core`, `q4-ledger`, `boss-hopper`), needle fixtures are labelled "Charge" (not "Needle"). Atom-building stages in `q4-ledger` and `boss-hopper` phase 2 use a central nucleus dish (`tray:core` with `spot: true`), concentric electron orbit rings (`tray:out` with `orbit`), and live Charge needle plus Mass counter fixtures (`kind: 'mass'`). Across all Tallow quests (`q1-grain` through `q6-weigh`, `boss-hopper`, `unit01-atoms.js`), all extraneous text, feature advertisements, placeholder copy, cheerleading fluff ('Nice job!', 'Great work!'), and gratuitous fantasy metaphors are stripped in favor of concise, chemically accurate prompts and reward bodies (all reward cards <= 45 words, compliant with `VOCABULARY` gates and 1-sentence prompt rules). On Lanternfall bench two (`q2-photon`), the phototube collector is labelled "COLLECTOR" (not "CUP"), the plate slot is labelled "HOLDER", the fixture header "Photocell" is hidden, and prompts, hints, notes and diagnostics refer to electrons freed and "Electrons Per Second" rather than an ambiguous "cup" or "Freed Per Second". On Lanternfall bench one (`q1-wave`), vertical wave ribbons are removed so waves lie flat in the table plane, pulse timer marker reads "Speed _ x 10^8 m/s" with the selected value filled into the blank, the wave explanation 3D viewer directly labels the wavelength on the wave, and the ruler bench removes "EACH TICK TEN TIMES THE LAST". On Lanternfall bench three (`q3-lines`), the Bohr ladder model viewer removes redundant titles and light given out banners, and the stage 5 note is clarified to finding which element is in the cell. On Lanternfall bench four (`q4-cloud`), the orbital cloud bench is reworked for intuitive control: vertical slabs and competing slice buttons are removed, the joystick is enlarged and supports continuous rotation (as does dragging directly on the plate), exposure terminology is replaced with "Number of shots: 1/50/500", and slice toggling is handled cleanly on the joystick fixture. On Lanternfall bench five (`q5-numbers`), the orbital ladder shows subshell row labels and ml values, the energy axis has sufficient left margin to prevent 'ENERGY' clipping, target orbitals render an inner amber ring and brackets with a TARGET header, electron dispensers are labeled Add tools ('Add ↑', 'Add ↓', 'Remove'), 3D vertical arrow rods on orbital boxes are removed to avoid cluttering the drawn green arrows, and unnecessary rotating 3D reward models are removed. The rejected electron tray ("Cannot be placed") on stage 4 is sized with matching cell pitch (`cell: 40, cellH: 14`) so snapped cards sit centered inside the tray. On Lanternfall bench six (`q6-filling`), the bench is dedicated to the aufbau principle and electron configurations: paramagnetism and diamagnetism are removed (deferred to molecular orbitals). The energy ladder board shows the potential energy gradient with electrons filling lowest rows first, and reads out Ground State vs Excited State. The Energy Well fixture (`energyWell`, `shells-3d.js` `dressWell`) models potential wells in 2D and 3D, where electrons in higher rows physically fall down with gravity/spring dynamics into empty lower tiers when tested or excited. All stages (carbon ground state, oxygen configuration card, potassium 19th electron predict/test 4s below 3d, scandium 21st electron in 3d) strip all feature advertisements, extra text, and fluff in favor of concise, chemically accurate prompts and rewards. In explanation reward cards and debriefs, generic rotating 3D stick models and plain line dots are replaced with interactive concept-driven filling animations (`filling-animator.js` `mountFilling`, `story-scenes-lanternfall.js` `rackFill`): visual energy ladder axes with subshell rungs, boxes, and animated spin arrows (↑ amber, ↓ pale) demonstrating Aufbau bottom-up filling, Hund's rule degenerate orbital spreading with parallel spins before pairing (Carbon, Oxygen), energy order vs shell order with 4s sitting below 3d (Potassium), and filling of the 3d transition metal subshell (Scandium), with bottom flashing rule banner text removed. On Lanternfall bench seven (`q7-pes`), stage 2's explanation 3D model animates an incoming light ray hitting the outermost electron and ejecting it away from the atom, while the two inner electrons remain tightly bound. Across all Lanternfall benches (`q1-wave` through `q9-absorb`, `boss-eater`, `unit02-quantum.js`), all extraneous feature advertisements ('3D', '(Beyond the exam.)', 'using the Add tools') and vague or poetic metaphors ('moths drink violet', 'where it wakes', 'weigh each shell', 'bead on a rung', 'costs the table a point of Integrity') are stripped in favor of precise physical and chemical concepts. Across all Ligar quests (`_ligar.js`, `q1-joins` through `q9-orbitals`, `boss-warden`, `unit03-bonding.js`), all extraneous text, feature advertisements ('Drag to turn it.', 'Not to scale.', 'as a ball-and-stick model', 'A Guess Comes First', 'Your guess is locked in, and the next bench tests it', 'a miss costs a point of Integrity'), anthropomorphic phrasing ('atoms are happiest', 'refuse to give one up', 'content with eight', 'arms push each other'), and fantasy metaphors are stripped in favor of direct, chemically accurate scientific descriptions (compliant with `VOCABULARY` gates, reward card constraints >= 40 chars and <= 3 sentences, and 1-sentence prompt rules). On Ligar bench two (`q2-lattice`), stage 4 renders ions as discrete 3D beads (`buildBead`, `disk: true`), avoiding overlapping Rutherford electron clouds. The grid fixture animates physical shear displacement and electrostatic repulsion: pressing "Slide a Layer" physically shifts row 0 (`slideDx: 14, slideDy: -2.5`), aligns like charges (Na⁺ over Na⁺, Cl⁻ over Cl⁻), opens a visible cleavage fracture plane with repulsion markers, and displays explicit electrostatic diagnostic readouts. Explanation animations across the bench reveal the underlying atomic structures and their physical mechanisms: the debrief story animation (`linerHeat`) simulates all four structural classes (discrete molecules with weak intermolecular forces separating at 115 °C with zero current; ionic lattice of alternating Na⁺/Cl⁻ ions locked solid until melting at 801 °C frees mobile charges; metallic cation lattice with delocalized mobile electron sea conducting cold and molten; and continuous covalent network holding intact at 900 °C without mobile charges as the vessel liner); the stage 4 reward model animates 3D shear displacement, like-charge alignment, and cleavage plane fracture; and the stages are refactored to reveal structural causes (charge mobility and bond strength) rather than superficial behavior, with all feature advertisements and extra text stripped. On Ligar bench three (`q3-distance`), stage 5 ordering rail ends are labelled "Highest" and "Lowest" (ranking ionic compounds by melting point). On Lewis slate benches across Ligar (`q4-dots`, `q5-resonance`, `boss-warden`), electron lone pairs and single electrons are drawn as dots on the slate around the central and peripheral atom chips instead of on the chips themselves, and bonds are represented as clean lines fully connecting the two atoms (single bond = 1 line, double bond = 2 parallel lines, triple bond = 3 parallel lines) without circular turned brass rings or equal signs in rings, matching authentic Lewis diagrams. Slate boundaries (`atoms.js` `slateParts`) maintain sufficient margins (`SLATE_R + 5.5` on horizontal edges and `SLATE_R + 6` on the bottom) so that lone pairs and single electrons remain fully visible on the slate face and clear of the 3D timber frame, inner steel lip, and corner iron straps.

### Reward-model and explainer notes per bench (formerly the tail of the reward-card bullet)

`unit02/q4-cloud` stage 3 uses `type: 'standing-wave'` to demonstrate why non-integer laps cancel out via destructive interference (Lap 1 crest vs Lap 2 trough) while whole numbers reinforce, paired with `dress3d` on `wavering` fixtures (`cloud.js`). Stage 4 provides an interactive continuous joystick and cloud plate dragging for azimuth and polar tilt without 30° jump snapping, clean [ SLICE ON ] / [ SLICE OFF ] toggle button, with extraneous fancy terminology ('Nodal slice', '3D slice demo', 'Slice Guide') removed in favor of direct intuitive control. Stage 5 reward model uses `type: 'd-orbitals'` (`src/ui/orbital-3d-viewer.js`) presenting five distinct 3D d-orbital animations ($3d_{z^2}, 3d_{xy}, 3d_{xz}, 3d_{yz}, 3d_{x^2-y^2}$) with tab switching, phase coloring, rotating lobes, and an "All 5" comparison. The post-quest debrief features an interactive 3D orbital viewer (`mountDebriefOrbitalViewer`) comparing $s, p$, and $d$ orbital geometries and nodal topologies. Lanternfall bench eight (`unit02/q8-trends`) stage 2's explanation reward model uses `mountRadiiShrink` (`src/ui/radii-shrink-animator.js`) to animate atomic radius contraction across Period 2 (Li → Be → B → C): sequentially adding protons to the nucleus and electrons to the outer valence shell with nuclear attraction pulses, while the outer shell and electrons smoothly shrink inward, with a faint ghost boundary at the initial Lithium radius for scale, and no text anywhere in the animation. Stage 3 uses an interactive 3D shielding and effective nuclear charge animation explainer (`src/ui/shielding-explainer.js`, `mountShieldingExplainer`, model `type: 'shielding'`): visualizes central nucleus protons (+Z), inner core electron shells with negative shielding cloud cancelling positive charges, valence shell with net effective attraction pull ($Z_{eff} = Z - S$), force ray cancellation, and comparison across elements (Na, Mg, Li) and modes (Shielded vs Unshielded). Stage 5 uses an interactive 3D ionic radius animation explainer (`src/ui/ionic-radius-animator.js`, `mountIonicRadius`, model `type: 'ionic-radius'` / `type: 'radii'` with ions): visualizes how removing an electron (Na → Na⁺) strips the outer n=3 shell and contracts the atom by −45% under the unshielded pull of 11 protons, how adding an electron (Cl → Cl⁻) spikes electron-electron repulsion and swells the n=3 shell by +83% with no extra protons, and provides an interactive scale comparison (Na⁺ < Cl⁻ < Na) with live metric badges, replay actions, and 3D drag rotation. Lanternfall bench nine (`unit02/q9-absorb`) explanation reward models use an interactive 3D cuvette explainer (`src/ui/cuvette-explainer.js`, `mountCuvetteExplainer`, model `type: 'cuvette'`): visualizes an optical glass cuvette containing hydrated Cu²⁺ ions in translucent copper(II) sulfate blue liquid; mode 1 demonstrates Complementary Colour with polychromatic white light entering, Cu²⁺ ions selectively absorbing orange photons (~630 nm) with excitation pulses, and blue light emerging; mode 2 demonstrates the Beer-Lambert law ($A = \epsilon b c$) with a monochromatic 630 nm orange beam attenuating exponentially across path length $b$, live $I_0$, $A$, and $I$ metrics, stable lab orientation without idle auto-rotation, and concentration presets (2.0, 4.0, 8.0 mmol/L) illustrating $A \propto c$. The spectrometer reading and vocab adhere to standard spectrophotometry terminology: displays and defaults use "ABSORBANCE" (never "DIMMING"), stage 3 prompt asks for "wavelength of maximum absorbance", stage 4 relates concentration directly to absorbance, and the recorder Y-axis is "Absorbance". In 3D (`cuvette.js` `dress3d`), the beam passes directly through the cuvette liquid at `{ x: slot.at.x, y: slot.at.y - (RECTS.cuvette?.hh || 10) * 0.22 }` (ground + 0.048) and terminates cleanly into the photodetector housing at the well edge, completely clear of the digital display and Record button, with physical source, sensor, and display bezel casing hardware. Cuvettes consistently maintain standard optical fill height (0.82) with tint depth scaling with concentration, displaying concentration in mmol/L rather than misleading drop counts. Solute tools are labeled `Cu²⁺ Stock` (+2.0 mmol/L) and `Rinse` (Reset to 0.0 mmol/L). All feature advertisements, promotional copy, and fancy filler text are stripped across the bench in favor of concise, scientifically clear descriptions. On stages 4 and 5, the stripper fixture is named "Electron Remover", its action button is "Remove Electron", readout displays print "___ electrons taken off" and "Required ___ kJ/mol", and the stage 4 ordering rail ends are "Requires least energy" and "Requires most energy". Across Ember Reach benches (`unit05/q1-flow` through `q7-gibbs` and `boss-crucible`), all feature advertisements, integrity briefing modals, redundant prediction prefixes/verdict fluff, and colloquial metaphors are removed in favor of concise, rigorous thermodynamic definitions and single-section debriefs; heat transfer variables ($q$, $m$, $c$, $\Delta T$) and the heat equation $q = mc\Delta T$ are explicitly taught across `q1-flow` and a dedicated stage 3 in `q2-calorimetry` prior to metal identification and reaction calorimetry. Across Bellows benches (`unit04/q1-knocks` through `q6-real` and `boss-compressor`), all feature advertisements, meta tutorial text, redundant prediction prefixes, verdict fluff, and informal metaphors are stripped in favor of concise, chemically accurate gas law explanations, single-section debriefs, and factual story beats.

### Per-world records and traps (formerly "Where the rest lives")

Ligar's teaching audit (AP Unit 2 coverage, per-bench intuition and busywork review, open defects, the fix list) is `docs/archive/2026-10-29/Ligar-audit.md`.

Ligar now holds: `q2-lattice` 9 stages (alloys melt lower; rank unheated blocks from pictures), `q3-distance` 6 stages (Coulomb's law on an unheated salt; 2 mol of bonds), `q4-dots` 10 (rebuilt 2026-11-21 to teach from nothing: stages 1-3 count valence electrons off shell pictures (`specimen` pieces; oxygen's outer ring, sulfur's covered rings read from its column under oxygen, water's total); stage 4 builds water on the LOOSE slate (`atoms.js` `looseSlateParts`: the atoms start apart in a row, dragging one atom onto another shares a pair through the kit's `planAtomDrop`, which writes the joint with the model's `plan.setPieces`; the kit's `settle` (`settleLooseSlates`) re-poses the board after every action from `lewis.js` `poseDrawing`, which spaces each atom's bonds and lone pairs evenly and parks unbonded atoms along the far edge; an empty joint is hidden; bonds paint as thick lines and lone pairs as large dots at the pose's directions); predict and build CO₂, HOF's central atom, BF₃, SF₄ (ten on sulfur), NO (the Single piece). The electron pieces stand in a column on the left so the board uses the table's full depth; atoms are r ≥ 5 for touch. The Tour shows the board being used (`kits/atoms-tour-demos.js`, `fx_slateloose` / `pc_pairsloose`; `stageDemo` plays `join` actions from where each piece stands at that moment); `ligarFixture`/`ligarPiece` may name their own step key. The old fixed slate is unchanged for `q5-resonance` and `boss-warden`), `q5-resonance` 8 (formal charge, hand-counted; bond order 4/3), `q8-hybrid` 9 (predict which bond turns; sigma and pi counted; sp² and sp mixed from a formula card), `q6-shape` 10 (count domains from a formula; five domains: axis and ring; three lone pairs leave XeF₂ linear; six domains), `q7-polarity` 7 (electronegativity first; subtract printed pulls; stage 7 percent ionic character from a card's printed dipole and bond length, `vsepr.js` `BOND_DIPOLE`), `q1-joins` 5 (stage 3 prints each atom's pull via `opts.pull`), `q8-hybrid` stage 4 builds ethene's two carbons as SEATED atoms: every orbital (`orbital(..., { seat, apart, nucleus })`, `domain-orbitals.js`) belongs to its atom, so it cannot be carried off (`settleSeated`, run by the kit's `settle`, sends it back to its seat), and overlapping two moves both atoms together until the nuclei stand `apart` units apart; at 3D On each atom is one floating nucleus on a brass stem with its sp² lobes drawn from the nucleus and the p orbital standing through it (`orbital-props.js` `buildSeatedOrbital3D`, posed by `piecePose3d`; bonded lobes swell, turn green and share a cloud), and its reward model `{ type: 'sigma-pi' }` is `ui/bond-overlap-animator.js` (ray-marched sum of the two atoms' orbitals as the nuclei approach, σ / π / both). `verify:bench` aims a press at a floating piece where it stands, not at the plate point under it. `q9-orbitals` 3 (optional; seats ten electrons, two are poured; flat boxes omit lining plate so painted spin arrows are visible at 3D On). Table nameplates are sized in metres (`c.label(text, w, h)`). Traps: a stamped slate atom prints its charge in place of the electron count (the shoulder is off the puck's face at 3D On); a tool or ring drawn outside an atom's disc is invisible at 3D On; in `q6` the protractor is read on two arms and an arm behind a balloon needs the Turn dial (set it in the solution script or `verify:bench` hits the balloon). Ligar's per-stage play record and the stages only a person can judge are in `docs/archive/2026-10-29/Ligar-audit.md`.

Bellows (`docs/archive/2026-10-29/Bellows-audit.md`: per-stage verdicts, AP coverage, what was and was not played) now holds: `q1-knocks` 8 stages (Boyle as a target, six times the gauge, then the gauge at 1.5 L past the dial; the energy-match target; a mercury U-tube read in atm, a plaque with `manometer: { h }`; the slope of gauge against 1 ÷ room from recorded points), `q2-laws` 7 (the temperature that doubles the room, typed; a worked room at 327 °C; a squeeze and a heating together), `q3-ideal` 9 (moles from a plate, molar mass from a sealed tank, a plate in atm and °C, density d = PM/RT, the percentage error from a thermometer that reads low), `q4-mixtures` 8 (nitrogen's share of four open tanks, typed; the height where oxygen's own push has halved, oxygen's own push from moles, a gas over water in mmHg; the percentage error of leaving the vapour in), `q5-speed` 8 (molar mass from a half-empty time, the reference masses printed on the Gas dial, root-mean-square speed, four 300 K speed snapshots ranked by molar mass), `q6-real` 4 (stage 3 warms cramped CO₂ until its gauge crosses the gas law), `boss-compressor` 5 (the piston and heater together with the gauge hidden, nitrogen's 60 kPa from four tanks, the mass of gas from a plate, the cold box, the seals; a boss answer slot must sit clear of the foe's corner, x from 126.5, y to 23.5). A **worked-figure stage** has no way to read the answer off the bench: the figure is asked for beyond the dial's range, or off a printed `plaqueFixture`, and is typed in the stage's number field (`entry: { id, label, unit }`, `entryNumber` from `stagerunner.js`, `typed('ans', '1660')` in a script; `entrySigned` in `_shared.js` for a percentage error that may be negative). The `*_CARDS` lists (`[id, label, value]`) are kept as the slips a student makes (Celsius as kelvin, a factor of ten, the nearest reference), which `verify:learn` checks the stage refuses; `answerCards` and `answerSlot` remain for q3's gas-naming card stage. Traps: a 3D glass body leans over whatever is printed behind it, so nothing is painted within 7 units behind a cylinder tube, 18 behind the sealed box, or 7 behind a pinhole chamber (`rigGeometry`, `boxGeometry`, `paintPinhole`), and a lone cylinder names itself in its panel title (`titled`); a tank's lid legend lies under its valve, so its figures are repeated on a tag (`paintTag`); the recorder strip paints its figures at `fontPx` 20 (`trendplot.js`); a reward's second sentence is clamped by `frame.js` `clampSentences`, which splits only at a stop followed by a space; a drop whose pointer is over a place but whose piece centre is not goes in that place (`gestures.js`); a refusal may not contain words like `moles`, `mass`, `kelvin` or `heavier` (`verify:learn` T4); an `unit04` stage count lives in the quest's `meta.stageCount`, `worlds/unit04-gases.js`, PRODUCT.md and the hard-coded stage indices in `tools/verify-learn.mjs`.

Lanternfall (`docs/archive/2026-10-29/Lanternfall-audit.md`: per-stage verdicts, AP coverage, what was and was not played) now holds: `q1-wave` 6 stages (stage 6 types the oven's crests a second, in units of 10^9, from a plaque with a worked mast to scale from), `q2-photon` 6 (stage 6 types the energy a freed electron keeps, photon energy minus work function, in units of 10^-19 J), `q3-lines` 5, `q4-cloud` 5, `q5-numbers` 5, `q6-filling` 6 (stage 6 builds Cl⁻ on a rack with the neon core locked; Fe³⁺ is stated in the reward, not built), `q7-pes` 6 (stage 6 types the outer-shell electron count from four successive ionization energies on a plaque), `q8-trends` 7 (stages 6 and 7 use the trends kit's `gainFixture`: an Electron Adder reading electron affinity and a Bond Gauge reading Pauling electronegativity, from `electrons.js` `ELECTRON_AFFINITY` and `ELECTRONEGATIVITY`; each is ranked on the rail), `q9-absorb` 5, `boss-eater` 5. The new typed stages use `entry` / `entryNumber` as on Bellows; the optics kit plaque is `plaque()` and the PES kit's is `plaqueFixture()` (the trends kit has neither). Traps: the energy ladder (`optics-draw.js` `paintLadder`) paints its labels outside the 3D rail posts or the numbers vanish under them; a stage count lives in the quest's `meta.stageCount`, `worlds/unit02-quantum.js` and PRODUCT.md; a Lanternfall bench may now hold up to 7 stages (`tools/lib/verify-lanternfall-learn.mjs`); a rail zone takes `labelLift` (units) to stand its end words above thick cards without moving every other world's labels; a PES `chamber(...)` takes `h` (stage 4 of `q7-pes` uses 38 so its rail's end labels clear it) and drops its holder when it has an energy dial, or the holder covers the dial's track; the spectrometer's 3D screen bezel must stay a frame (`cuvette.js` `dress3d`) or it hides the painted absorbance readout.

Ember Reach particle rework (2026-11-12): `heat-motion.js` no longer has a `packets` painter (cup, lattice, rxn, energy diagram, plot and lead clips all used it). Heat is drawn as a change in motion that starts at the place of contact and spreads (`spreadT`, `progressOf`; `glide` takes a duration, `BLOCK_GLIDE_S`, `CUP_GLIDE_S`). `latticeLayout` places a named box under each block (joined blocks wall to wall); `heat-draw.js` `paintLatticeFace` prints the boxes and names, `paintLeadFace` names the things in the `meet` and `heater` clips, and the cup prints a ring key (`cupParts`: sample rings under the mouth, heater rings on the floor; the dashed system line now encloses the sample band). `vigour(T)` is the stretched display scale of motion. The plot shows only its ball; the energy diagram only its marble.

Ember Reach teaching pass (2026-11-06, `docs/teaching-pass/Ember.md`): the heat kit gained a clock. `kits/heat-motion.js` holds the moving models (cup molecules and energy packets, `lattice`, `rxn`, `curve`, `lead`, energy-diagram marble, plot ball, stack cancelling) as pure painters of state and clock; `HEAT_KIT.live`, `onMiss` (restarts the glides) and `tapZones` (drag the atoms apart, the products level, the ball, the burner; `tapDrag` takes `axis: 'x'`) wire them in; `heat.js` merges a recorded 3D crowd (`pans-3d.js` `dressRecorded`) with the solid dresses; `table2d.js` passes the clock to piece painters. Glossary `glossary/ember.js`; Tour `heat-tour-min.js`; checks `verify-teaching-ember.mjs`. Ember Reach (`docs/archive/2026-10-29/Ember-audit.md`: per-stage verdicts, AP coverage, what was and was not played) now holds: `q1-flow` 4 stages, `q2-calorimetry` 8 (stage 8 types the heat given out when 10.0 g of steam at 100 °C becomes 25 °C water; stage 4 melts 20 g of ice in a 100 g bath: a block with `latent` J/g in `heat.js` `block()`, read by `cupRead` in `heat-read.js`, which returns `melted`), `q3-enthalpy` 8 (stage 8 reads a reaction-progress diagram, `shelvesFixture({ levels: {r, p, peak} })` draws the curve over the barrier, and types the reverse activation energy; the cup's Moles dial at 0.05, 0.10, 0.20 mol then 0.30 mol past it; ΔH read beside an equation for 6.0 g of hydrogen), `q4-bonds` 6 (stage 6: chips not pre-placed, the player sums the ledger for H₂ + Cl₂ → 2 HCl), `q5-hess` 4, `q6-entropy` 5 (stage 5: ΔS from a table of entropies, the skill the Crucible's phase 4 uses), `q7-gibbs` 6 (stage 4: ΔG at 298 K from ΔH in kJ and ΔS in J, the slips are dial options; stage 6: ΔG° of CaCO₃ → CaO + CO₂ from a plate of ΔGf° values, typed), `boss-crucible` 5. Traps: `selectorFixture` answers need a trailing blank option as the start (the start position reads as "not set"); an index-based check lives in `tools/lib/ember-learn-checks.mjs` and `LEAKS` there is keyed by 1-based stage, so inserting a stage means moving both; `verify:ember` allows 3 to 8 stages per quest; bond chips are scalable (`Larger` on a held chip, `maxScale` 4 on the heat kit; `ledgerRead` multiplies `count × scale`, `faceKey` and `printed` carry the scale); `shiftCard` (kind `shift`, `paintShift`) draws a change as dots before and after (q6 stage 3); `ledgerFixture({ hideTotals })` hides the kJ totals; a card dropped beside the cup's mouth lies over the cup and hides its RISE readout.

Mirrowen teaching pass (2026-11-06, `docs/teaching-pass/Mirrowen.md`): the matter kit gained a clock. `kits/matter-motion.js` says where a particle of a state stands at a clock time (`placeIn`, `gasAt`, `shakeAt`, `slideAt`; speed goes as the square root of the kelvin temperature) and holds `glide`, a value that moves to a new target over a couple of seconds, and `replayMatter()`. The existing painters in `matter-window.js`, `matter-vapour.js`, `matter-curve.js`, `matter-flask.js`, `matter-tester.js`, `matter-strip.js` and `matter-draw.js` draw moving particles from `b.clock` in place (no second painter), and `matter.js` supplies `live`, `onMiss` (restarts every glide), `tapZones` (the piston of the press: `drag.invert`) and a 3D dress that runs the same painter through `pans-3d.js` `dressRecorded`, merged with the heat kit's motion for the cup, the bond and the lead-in clips. `matter-lead.js` adds the `mlead` fixture (clips `pull`, `sealed`, `sieve`) for the predict stages. Piece Tour words are keyed `matter:<kind>` because the Kettle kit registers `jar` and `sample` of its own. `src/learn/glossary/mirrowen.js` is the world's glossary; `tools/verify-teaching-mirrowen.mjs` holds the standard (ratchet `tools/teaching-ratchet-mirrowen.json`). `tools/lib/rewrite-mirrowen-text.py` rewrites play-text words in string literals only.

Tallow (`docs/archive/2026-10-29/Tallow-audit.md`: per-stage verdicts, AP Unit 1 coverage, what was and was not played) now holds: `q1-grain` 8 stages, `q2-core` 8, `q3-catalogue` 7, `q4-ledger` 8, `q5-assay` 10 (stage 3's fulcrum hunt and the one-pile case no longer print the listed mass on a plate; stages 4 and 9 type the weighted average of two and of three isotope piles, the beam is the check; stage 10 types the share of heavy atoms from a printed average), `q6-weigh` 12 (stages 9 to 12 are typed worked figures: percent by mass in a water molecule built on the scale, hydrogen atoms in 36 g of water in units of 10²³, hydrogen atoms per carbon from pouring the compound's 6 g of hydrogen against 24 g of carbon with both atom counters, carbon atoms in one molecule from trial molecules on a scale; stage 7's left counter is hidden (`counters.L.hidden`) so the target is worked out; `q5` stage 10 weighs a sealed lithium canister against a mix; `entry` and `entryNumber` as on Bellows), `boss-hopper` 5. Traps: a lens's 3D face depends on the dish under it, so `table3d.js` `tickPieces` rechecks every lens signature until the piece has stopped easing (otherwise it keeps the old picture); the proton and neutron heap lies at y 49 and 59, so the build gauges (`q4-ledger` `BUILD`, Hopper phase 2) sit at y 29 to 31 or the heap covers their scales (the Hopper's must also stay out of the foe's corner); a stage count for `q5-assay` and `q6-weigh` lives in the quest's `meta.stageCount`, `worlds/unit01-atoms.js`, PRODUCT.md and the recomputations in `tools/verify-learn.mjs` (the mass-table block).


## Verdigris mechanism views (2026-11-06)

`engine/phmotion.js` is the pure motion of the ph kit's particle windows: `windowAt(units, ionized, seed, t)` gives each cell's wobble, whether it has
handed a proton over, and how far a hand-over or take-back in progress has got. Every `PERIOD` (2.6 s) a quarter of the smaller group swaps, so in
a weak solution the ionized units change while their count stays the planner's (`ionCount` is `ionized` at every frame; a fully ionized or untouched
window does not swap). `wobble`, `ionDots` (H₃O⁺ : OH⁻ dots in the pH's ratio), `dropAt` and `scratch` (painter memory kept off the fixture, because
`verify:table` compares two builds) live there too. Kit fixtures declare `live: () => true` (`phflask`, `phpour`, `phscale`, `phrace`, `phneut`, `phmix`,
`phsolid`, `phburette`, `phstrip`) and `PH_KIT.live` asks them, so the 2D table keeps its loop running and passes `b.clock` (shared change from the Brinewire pass,
`table2d.js`). At `3D On`, `kits/ph-3d.js` (`bodiesDress`) records the flat painter's spheres and stands them up as one InstancedMesh (a fixture names `bodies3d`; the plate skips its spheres through `ctx.__skip`), so flat and 3D cannot differ. Checks: `tools/verify-teaching-verdigris.mjs`. Record and open work: `docs/teaching-pass/Verdigris.md`.

## Teeter mechanism views (2026-11-06)

The pans kit (`table/kits/pans.js`) declares `live(state)`: true while any fixture handler's `live(f, state)` is true, which keeps the 2D loop running and passes `b.clock` to painters (the Brinewire change in `table2d.js`). `pans-pan.js` exports `driftOf(i, clock, speed)`, the drift of particle `i` about its own patch; `pan` also keeps a per-fixture shown tick (`shownTick`) that climbs to the planner's tick after Run so colour changes play out in time. `pans-ratio.js` (`glided`, `crowd`), `pans-ice.js` (`settleProgress`) and `pans-free.js` glide bars from the starting to the settled amount. Positions are decoration; every colour, count and printed figure is the planner's. `verify-teaching-teeter.mjs` steps them. Not done: `dress3d` versions (the 3D table shows the flat plate), `q4-properties`.

Second round (2026-11-06): `pans-3d.js` gives every live pans fixture a `dress3d` by recording the fixture's own painter (`readPainter`) and drawing its circles as instanced spheres, ringed circles as rings and coloured rectangles as glass columns; painters take `b.scope` so the 2D and 3D copies keep separate glide state. `pans-clips.js` holds the predict-stage `clip` fixtures and `pgas`; `pans-cards.js` holds `paintMachine`.

Third round (2026-11-06): `table/gestures.js` `fixtureHit` returns `{kind:'pick'}` for a fixture with `props.pick` (a tap sets the named choice dial; verify:table and verify:bench tap it in `pickSpot`); `Table2D/Table3D.replay()` call `kit.replay(state)`, which `stagerunner.js` triggers on a miss; Tour steps may carry `demo` (`table/tour-demo.js`: `addTourDemo`, `stageDemo`, `playTourDemo`), rendered by `frame.js runTour` into a canvas. `drawTable` passes `view.scope` to painters so a film and the bench behind it keep separate motion state.

Fourth round (2026-11-06): `gestures.js` has a `tap` hit for TAP ZONES (`props.taps` and `kit.tapZones(f, state)`): a zone sets a dial to a `value`, moves it a `step` (wrapping with `wrap`), or follows a drag (`drag: {y0, y1, scale}`). The stress vessel's `touch: true` mode builds its zones in `pans-stress.js` (`controlsOf`, `tapZones`, `paintTouch`). Test harnesses play such dials with `pickSpot` / `touchSpots`.

## Quicklight notes

- `src/learn/table/kits/rate-3d.js` dresses `kvessel`, `lead` and `collview` at 3D On (glass tanks, swimming spheres, collision spheres). Graphs, plots and energy profiles stay flat on the plate by owner decision; do not stand them up. `q1-watch` has 7 stages, `q3-time` 7, `q4-collide` 9. New fixture `arrplot` (ln k against 1/T). Dialled vessels keep the window below the dial row (`topY` 16.5) or the knob hides under the glass. At 3D On the flat window and particles are skipped (`b.bodies`) so only the 3D tank shows.
- Traps: world-data roads use `w`, not `width`; the flat run clocks are keyed per scope (`b.scope === '3d'`).

## Lodestone notes

- `unit12` (Transition Metals, 6 benches + `boss-coil`, 44 stages) runs on the `lode` kit (`src/learn/table/kits/lode.js`, `lode-shell.js`, `lode-cplx.js`, `lode-light.js`, `lode-magnet.js`, `lode-lead.js`, `lode-tour.js`, `lode-3d.js`) backed by `src/learn/engine/lodedata.js`.
- Every live Lodestone fixture uses `live: () => true` and receives a `liveDress` screen in `lode-3d.js` starting below its dial rows so animated clips, gliding levels, and magnet pulls stay live at `3D On`.
- Traps: `dsplitRead` / `dshellRead` / `wheelRead` take `state.table` inside `check(state)`; `iestripFixture` returns the fixture directly (not `{ fixture, slot }`); `q6-spin` stage 5 reads rail order from `state.table.zones.rail.order`; `boss-coil` uses `the coil` in `foes.js`, `foebody.js`, `boss-models.js`, and `boss-arena.js` (`clue_lodestone_coil` in `saga.js`).


## Cinder Halo notes

- `unit14` (Nuclear Chemistry, 6 benches + `boss-core`, 47 stages) runs on the `nuke` kit (`src/learn/table/kits/nuke*.js`): a registry (`nuke-registry.js`, kinds prefixed `n`), one file per instrument family (`nuke-count.js` counter rig, drums, tissue strip; `nuke-nuc.js` nucleus view; `nuke-chart.js` + `nuke-chart-read.js` chart of nuclides; `nuke-decay.js` decaying sample; `nuke-scale.js` balance, binding-energy curve, chain chamber; `nuke-choice.js` answer list and lead clips) and Thornmere's drawing helpers (`nuke-draw.js` re-exports `thorn-draw.js`). Every number comes from `src/learn/engine/nucdata.js`, held to source values by `tools/lib/cinderhalo/data-checks.mjs`. Every fixture gets `liveDress` at 3D On. Rewards play wordless animations from `src/ui/cinderhalo-anims.js` (`reward.model: { type: 'cinderhalo-scene', scene }`), and the Vess debriefs replay the same ones (`src/ui/story-scenes-cinderhalo.js`).
- Site: `src/three/cinderhalo.js` and `cinderhalo/` (`site-plan.js` is the one declaration: crater floors, cuttings, the min-of-walls height field, wall colliders on every cell touching the walk, the six cells, cover boxes, routes through each dog-leg). Layout from `tools/gen-cinderhalo-layout.mjs`; checks `tools/verify-cinderhalo.mjs` on the shared `tools/lib/world-shape-checks.mjs`; cover from the shared `src/three/lib/cover.js`. Cells face along the axes so their box colliders stay boxes and their cover boxes are exact.
- Traps: a rig with a shield slot stacks two slots, which need 19 units between centres for the first label; the counter's scatter is seeded by the run number, so two counts of one setting differ and a miss must quote the card's kept count, never a fixed number; `nchartFixture` `columns` mode picks an element and reports its heaviest stable nucleus; a partial `TorusGeometry` reports a bounding box far larger than its arc (use an open cylinder segment); the world's `spawn` is `{ pos, lookAt }` as `stage.js` reads it (Thornmere's JSON holds a bare array).

## World themes on the flat screens (2026-12-08)

The 2D bench (`.learn-quest-2d`) and the world screen (`.m-learn-world`) take each world's colours from `src/learn/world-themes.js`, set inline as tokens on the screen container (`worldThemeStyle(id)`), so any rule that reads `--plate-*`, `--border-durasteel`, `--seam-light` or `--text-muted` is tinted without being restated. `src/styles/learn-worlds.css` adds what the plain look has no slot for: the backdrop, the world accent (story line, current stage lamp, stage count, eyebrow) and slightly see-through panel edges.

- **Backdrop:** a static SVG of the world's horizon. Sky and ground colours are the ones in `three/<world>/atmosphere.js`, dimmed toward obsidian and under a CSS scrim; the skyline is what the story puts there (Lanternfall's dark glacier lighthouses, Kettle's foundry, Cinder Halo's reactor). On the world screen it replaces the page top and only fills the page at 3D Off.
- **Drawn instrument glass:** a `mix-blend-mode: lighten` layer lifts only the near-black plate toward the world hue, leaving the instrument's lines and spectral colours as drawn.
- **Amber stays the signal colour:** keys, selections and hover stay amber in every world.
- `npm run verify:themes` (`tools/verify-world-themes.mjs`): every world has a theme, text and accent reach contrast on every tinted plate (including over the see-through edge), no cyan accent, accents differ, backdrops stay dark and still, and both screens carry the theme.

## Baked lighting (2026-12-11)

Every world's fixed scenery is lit partly from a bake, so the sun's live shadow map holds only what moves. Plan and measurements: `docs/plans/webgpu-bake.md`.

- **What is baked and what stays live** is one definition, `src/three/bake/static-set.js` (`isLive`), read by the bake, the game and the check. Live, never baked: anything under a bench (`buildBayBench` sets `userData.bench`; `consolidateStatic` merges a bench's parts only with the same bench's and marks the result a bench's), `mover`, `noMerge`, `noBake` or hidden nodes, instanced, skinned (crew), sprites and point sprites, transparent materials and the sky. Everything else is static; the static meshes with `phys: 'ground'` are the baked ground.
- **The bake**: `node tools/bake-lightmaps.mjs [world ...]` (`npm run bake`; no world means all fifteen: Erebus and the fourteen Learn worlds). It builds the world headlessly and ray traces (three-mesh-bvh, worker threads) a 1024² map over the walked square `BAKE_SQUARE` (x and z from -110 to 110 m, 21 cm a texel), looking down onto the top ground surface: R sun visibility (soft shadow, from rays spread over the sun's disc), G sky visibility (ambient occlusion), B light bounced from nearby static surfaces as a share of the open sky. Ground inside one of the world's cover boxes (`lib/cover.js` and kin) is left neutral, because the cover mask already takes the sun and sky away there and the two would darken it twice. Output: `public/lightmaps/<world>/ground.webp` (8-bit RGB, 0.6–1 MB) and `manifest.json` (the square, the sun direction, mean values, and fingerprints of the static triangles and of the ground). About 40 s a world on 8 cores.
- **In the game** (`src/three/bake/runtime.js`, `installBake`, called from `stage.warmWorld` before compiling): (1) at desktop T4, where shadow maps exist, the static casters are drawn once from the sun into a 2048² depth map covering the square, and stop casting into the live map; every lit material (scenery, benches, crew, instruments; late materials are patched within a second) reads that map through a `direct` patch on the sun, so a bench under an awning is still shaded by it. (2) The ground's material gets the lightmap: its sky plus bounce (capped at 1, open ground's level, since the live sky light already carries ground bounce) scales the indirect light; below T4 its sun channel also shades the ground, which had no shadows there before. The sun's direction, colour and strength stay live, so bench and ground are lit by the same light.
- **The scenery's probe grid** (2026-12-12, the fourteen Learn worlds, `PROBE_WORLDS` in `src/three/bake/probes.js`): the same bake also writes `probes.webp`, light probes every 1.5 m over the square in 9 layers following the ground (0.4 to 12.9 m above it). Each probe holds, for the six axis directions, the light a surface facing that way gets there (open sky, plus one bounce off the static scenery, sun and sky lit) as a ratio of what it would get alone on an open sunlit plain of that ground, and one colour tint (from the sides and below). Every lit material but the ground's multiplies its indirect light (sky, environment) by the grid's ratio, read 0.8 m off its surface along its normal (`runtime.js`, `probeRatio`; `sampleProbes` is the same reading on the CPU). Benches and crew read it, never cast into it. Ratios are held to 0.2–1.6 (floor: one bounce only is traced; cap: surface colours come from materials, so nothing may glow). Where a probe's ray along an axis meets a roof or slab before the next probe, that facing is traced from beyond it, so a roof's top reads the sky. Probes inside cover boxes or solid geometry, and the outer rind of shut-in air (a tank's inside), are filled from their open neighbours, each facing from the open probe on that facing's side, so a wall's outside never reads a building's dark inside and a slab's underside never reads its sunlit top. Look at a grid with `node tools/inspect-probes.mjs <world>` (pictures in `tools/bake-previews/`, numbers against light traced at real surface points). Cost: 7 texture reads per lit fragment, 0.36 to 0.86 MB a world, fetched with the ground map.
- **Soft sun-map shadows** (2026-12-12): the five filtered taps (three in the far map, which only matters 30 m and more away) sit on a circle turned by a different angle at every pixel and every frame (interleaved gradient noise) while TRAA is drawing (`setSunNoise`, set in `stage.draw`; off for plain draws), so the frames average to a smooth penumbra. A fixed pattern left a stepped edge that TRAA's jitter made crawl. The near map's redraws reuse one depth material per renderer (`depthMaterial`): a new one each time rebuilt its shader and pipelines on the main thread every 20 m of a walk.
- **Live shadow pacing** (`shadow-pace.js`, `castersMoved`): with the scenery in the static map, the live map holds only what moves, so it is re-drawn on any frame a live caster moved, appeared or went, and every other frame while a skinned body (crew) casts. Before, most worlds re-drew it one frame in 30 while the player stood still, and a crew member's shadow jumped twice a second.
- **Failure is never dark**: until the lightmap loads, or if it fails, the ground reads a neutral texel (lit, full sky, no bounce), which is the live lighting it had before; the probe grid reads 1 until it loads, outside the square and above its top; if the static map cannot be drawn, the scenery keeps casting live.
- **A second page** (2026-12-22): a world with a `country` (Thornmere) also has one bake per finished region, `public/lightmaps/thornmere-<key>/`,
  over the region's own square. The runtime loads it as the player nears the region and blends it with the world's own over the ground between.
- **Staleness**: `npm run verify:bake` (in `npm run verify`) rebuilds each world, recomputes the fingerprints and fails on any difference, naming `node tools/bake-lightmaps.mjs <world>` (it checks the probe grid's fingerprint, version, layout, size and floor too, and that it reads 1 where it does not reach). `--only probes` re-bakes only the grids. The fingerprint is order-independent and rounds to 5 mm, so merging or reordering meshes does not trip it. It proves on every run that adding or moving a bench leaves the fingerprint unchanged and that moving scenery 10 cm changes it. It also fails a map over 2 MB.
- **Re-bake when** you move, add or reshape static scenery or terrain in any world, or change a sun's direction (the manifest records it). Benches, crew, movers and anything marked `noMerge` never need a re-bake.
- **Traps**: a new prop that should stay live (it animates, is hidden then shown, or is moved by code) must be under `mover`/`noMerge` or carry `noBake`, or it will be drawn into the static map where it stood at build time.

## Daylight balance (2026-12-12)

`src/three/daylight.js`, run once per world from `stage.warmWorld`. Every world lit its scenery from the sky twice: by its environment map (its own sky dome in a cube) and by a HemisphereLight whose sky colour stood for the same sky, so a face in shade got nearly as much light as a face in sun (a sun-to-sky ratio of about 1 to 2; a clear day outdoors is about 5). That is why faces in sun and shade read as one flat tone however the single numbers were nudged.

- **Measured, not guessed:** a white matte upward square lit by the environment map alone is drawn into a 4x4 float target and read back (`measureSky`): the map's share of the sky light. The hemisphere's and the sun's shares come from their colours and intensities.
- **The double is taken out of the hemisphere's sky colour** until the sun-to-sky ratio (a face square to the sun against a face looking up) meets the world's `RATIO` (by weather: 4 to 5 clear, 3 to 3.5 hazy or veiled, 1.5 Ligar's dusk, 1.9 Thornmere under broken cloud; Lanternfall has no sun and is left as built). Its ground colour, the bounce off sunlit ground, is kept. If the map alone is still too bright, the sun is raised (at most 1.6 times) rather than the map dimmed, so metal still reflects the sky the player sees.
- **Exposure:** `world.daylight.gain` (read by `stage.exposureFor` and `enterLearnWorld`) gives back part of what shade lost, and lowers the exposure where a raised sun would make a sunlit face more than 10% brighter than before. Only light intensities and colours change (uniforms): nothing is rebuilt. Failure leaves the lights as built.
- **Checked by `verify:daylight`:** every world but Lanternfall has a ratio; built headlessly with the map's share at 0.12, 0.3 and 0.6, each reaches its ratio (or the sun's cap with the hemisphere's sky at its floor), keeps its ground colour, has a gain in [0.75, 1.3] and a sunlit face no more than 10% brighter; stage.js applies the gain. `--plant` (balance skipped) fails it.

- **Ligar and Thornmere relit (2026-12-22):** Ligar was an amber sun at ratio 5 on stone that is already warm: shade went black and the rest
  orange. Its sun is now a pale warm white, its sky and dust greyer, its fill cool. Thornmere's overcast was lit like dusk: sky, sun, fill, bounce,
  exposure and every room lamp (`LAMP_GAIN`, `thornmere/stations.js`) are up. In `thornmere/cover.js` a roofed room keeps 22% of the sky, the outside
  of a square mask's walls keeps the day, and the fallen trunk's and plate works' masks are turned to their rooms.

## Shader builds under WebGPURenderer (2026-12-11)

`WebGPURenderer` turns each material's node graph into shader code in JavaScript, on the main thread (about 10 ms a material), once per program key; WebGL compiled one shared program per set of settings, in parallel in the driver. Two rules keep loading close to what it was:

- **Materials share builds.** A patched material (`gpu/patch.js`) keys its build on its patches' `key` and `share`, not on its own uuid, when every patch names a `share`: a string saying what its nodes depend on. A patch whose uniforms are made per call makes them with `sharedUniforms(name, params, make)` so materials patched with the same parameters hold the same nodes; one whose nodes belong to one world-wide object (a cover mask, a bake) uses that object's id. A patch without `share` makes its material build alone (always correct, costs a build). Each hook runs inside a TSL `Fn`, so its `.assign()`s land in a stack (since r18x one made outside a function is dropped with a warning). `verify:shaders` builds every pair that would share and fails unless they build the same code and hold the same plain uniforms and textures (a map's transform counts as following the material only when three re-reads it per object, as it does since r18x); it reports the builds per world (all places: 1452 material kinds in 510 builds; before: 1452).
- **Warm-up builds everything.** `warmCompile` (`gpu/renderer.js`) is the one way to pre-build: three's `compileAsync` builds only what the camera sees, and given anything but the scene it builds against an empty scene (no fog, no environment), which the draw does not reuse. It builds every visible object under a root as part of the scene, 32 at a time, each slice's compile finished before the next starts, and warm-ups queue one behind another on their renderer. Each `compileAsync` keeps up to 16 GPU pipelines compiling: run side by side (every slice of a world at once, plus the ship's shell and crew bodies) Tallow had 18 compiles and 40 pipelines in flight together, and the browser's GPU process froze the whole computer; one at a time it holds 5 and loads faster (5.3 s against 7.5 s, measured 2026-12-12). `stage.warmWorld`, the voyage's ship shell and each crew body use it; `verify:shaders` checks it reaches every object, puts the scene back and never runs two compiles at once.
- **Textures go up a few a frame.** `uploadTextures` (`gpu/renderer.js`) sends a world's textures to the GPU about four million texels a frame while the ship is in space. `warmWorld` used to send them all in one task (a hundred or more maps up to 2048²), which filled the GPU queue at once and stopped the Mac's whole screen during the flight.
- **No target left bound between frames.** r187's `compileAsync` works in slices over later frames and, after each, re-binds the target that was bound when the whole compile started. `warmCompile` starts its compiles with the post pass's target bound, so that target stayed bound and every later draw went offscreen: the screen kept its last frame (the voyage frozen on the helm, stars still up after landing). `createRendererNow` wraps the animation loop so each frame starts with `releaseLeftoverTarget` (`gpu/renderer.js`); `verify:shaders` checks it.
- **A pipeline that fails is built again** (2026-12-22, `installSmoothDraws`). Now and then three's asynchronous pipeline build fails validation (a bind group layout
  that does not match) and three never tries it again: a wall was missing until the world was left. Such a pipeline is now dropped from three's cache and every
  material using it is rebuilt, three tries at most (`renderer.userData.smooth.remade` counts them, and the console says so). What set it off here was a one-pixel stand-in
  texture left at the nearest filter: WebGPU builds that without a sampler, so the photograph that took its place did not fit. `verify:shaders` refuses such a stand-in.
  `node tools/world-stills.mjs <dir> gate --break=3,9` makes the 3rd and 9th fail on purpose; `verify:pacing` holds the recovery.
- **A program is not deleted while it links** (2026-12-26, `keepLinkingPrograms`, `gpu/renderer.js`). On WebGL 2 three polls a program's link in the background. If the material
  was dropped meanwhile, three deleted the program and went on polling it: `getProgramParameter: attempt to use a deleted object`, and the loader waited a minute for a shader that
  would never come. A program let go while linking is now kept until the link reports, then deleted. `verify:pacing` runs three's own loop on it.
- **No frame waits for a shader** (2026-12-12, `installSmoothDraws`, `gpu/renderer.js`). Left alone, three builds a material's shader and creates its GPU pipeline on the first frame it is drawn, with the blocking `createRenderPipeline`: the draw is submitted before the GPU process has compiled it, and that process (which on a Mac also draws every other window) stopped until it had. A bench being laid out, a crew member coming into view, a boss, an opening scene: each froze the whole computer. On the stage's renderer, for draws to the screen or the post pass, pipelines are now made with `createRenderPipelineAsync` (at most 4 compiling at once) and shader builds share 4 ms a frame; something never drawn before that is over either limit is drawn a frame or a few later instead. Something already drawn is never held back (a rebuild would make it blink out), and draws into any other target (shadow maps, the bake's sun maps, environment maps, measurements) are left as three makes them, because they are drawn once and kept. The loading plate waits for frames drawn whole (`drawsSettled`, `noteStageFrame(whole)`), so a scene never fills in after the plate lifts; the ship is warmed under the plate before the loop starts, and a bench is warmed when it opens (`stage.setQuestScene`). `verify:shaders` checks the behaviour on a stand-in renderer (planted faults: blocking pipelines, no budget, the shown-before guard removed).
- **Explainer viewers draw on the WebGL 2 backend.** `createRendererNow` without `forceWebGL` (every viewer in `src/ui/`) makes a WebGL 2 renderer: on WebGPU each opened a second GPU device beside the stage's and compiled every pipeline from nothing while a modal was open over a world. Only the stage has a WebGPU device; `verify:shaders` fails on any other `new WebGPURenderer` in `src/`.
- **Traps:** never use `onFrameUpdate`/`onRenderUpdate` in src (a shared build would apply one material's value to all; `verify:shaders` fails on them); never write a value into a `sharedUniforms` set for one material. Never change a node three made for a material property (a map's texture node, say): `MaterialNode` keeps ONE node per property for every material, so a change made for one build reaches every later one.
- **WebGPU vs. WebGL 2 tier selection (`gpu/renderer.js`).** One codebase serves both tiers via `WebGPURenderer`. Before constructing the stage renderer, `probePreferWebGPU()` checks synchronous signals (`shouldForceWebGLSync`: missing `navigator.gpu`, `isTouchPrimary()`, ChromeOS `/\bCrOS\b/`, or `navigator.deviceMemory <= 4`) and then inspects `navigator.gpu.requestAdapter()` (`isWeakWebGPUAdapter`: software/fallback adapters, weak legacy Intel HD/UHD or entry mobile GPUs, or limits below `maxVertexBuffers: 8`, `maxStorageBuffersPerShaderStage: 4`, `maxComputeWorkgroupStorageSize: 16384`, `maxTextureDimension2D: 4096`). Machines where WebGL 2 is better get `forceWebGL: true`; capable desktops/laptops get native WebGPU. `isWebGPUTier(renderer)` (`backendOf(renderer) === 'webgpu' && !isTouchPrimary()`) gates WebGPU-only extras (clustered lights, compute particles, optional post effects), while non-touch WebGL 2 desktops and Chromebooks keep dynamic shadows (`tierAtLeast("T4") && !isTouchPrimary()`).
- **three r187 (2026-12-12, from r174).** Names that changed meaning: r174's `normalView` is r187's `normalViewGeometry` (the surface's own normal), and r187's `normalView`/`normalWorld` are the normal after the normal map. `verify:shaders` fails on a bare `normalView` unless the line carries a `// mapped normal` comment. `THREE.Clock` is deprecated (the stage uses `THREE.Timer`, stepped once a frame); `PCFSoftShadowMap` is gone from `WebGPURenderer` (`PCFShadowMap`, softened by each light's `shadow.radius`); `directionToColor`/`colorToDirection` are `packNormalToRGB`/`unpackRGBToNormal`. The per-material output patch also keeps three's premultiplied-alpha step. `verify:shaders` installs that patch (`installMaterialOutput`) so it compiles each material's real output.

## Post effects: TRAA and GTAO (2026-12-12)

`gpu/post.js`, switched on in `stage.applyTierSettings` for the shadows' group: desktop T4 (`tierAtLeast("T4") && !isTouchPrimary()`). It draws the learn worlds, Erebus, the ship walk and the Charge Gardens chamber; the voyage's fly-down (several scenes over one another) is drawn into the same pass's targets and copied to the screen as it is, with no occlusion and no TRAA (`PostEffects.through`), so that it needs no shaders of its own.
TRAA jitters the camera through its view offset, so it puts back one the caller had set (`camera.setViewOffset`: the chamber shifts its molecule clear of the panel with it); `verify:shaders` holds that.

- **On by default where it can run.** `applyTierSettings` turns the chain on at 3D On on a desktop WebGPU machine (`this.post` exists only on the WebGPU tier). It was switched off on 2026-12-12 for its cost and switched back on the same day with that cost cut: what is slow is made cheaper here, not turned off. `verify:shaders` fails if the stage sets it off.
- **One scene pass, one draw of the scene, three targets:** colour, the view-space normal after the normal map (8 bits a channel), and each pixel's motion (velocity). No MSAA in the pass (TRAA replaces it); the renderer keeps MSAA for the plain draws. Transparent things must not overwrite the solid surface's normal and motion behind them; until 2026-12-12 the pass drew the whole scene a second time for them (a second walk of every object and a second load and store of every full-screen target, each frame). Now the normal and motion targets blend as each material does (`MaterialBlending` on the MRT), and a material that blends writes zero, alpha zero, to them (`blendsInto`, `gpu/post.js`), which normal, additive and premultiplied blending all turn into "keep what is there". No material in `src/` uses multiply, subtractive or custom blending, which would not.
- **GTAO** (ground-truth ambient occlusion: how much of the sky each point can see, from the depth and normal buffers) at half resolution, 8 samples a pixel (three's default 16; its directions turn every frame and TRAA blends the frames), radius 0.45 m. It darkens contact creases the ground bake's texels are too coarse to hold.
- **Occlusion dims only ambient light** (2026-12-12). A crease in full sun is lit by the sun as fully as the face beside it; only the sky's and nearby surfaces' light is blocked. The occlusion used to multiply the finished picture, which darkened sunlit creases and the sunlit ground under every rail (the grimy "game" look). Now the scene pass gives every material three's `getAO` context (`builtinAOContext`), which multiplies only the indirect light. With no depth pre-pass, the value read is the one GTAO worked out from the frame before, at where the fragment was on that frame (its velocity); the first frame after a cut reads none (`aoOn`). GTAO's result is kept in the last draw's graph by one texel times zero, so it is worked out each frame.
- **TRAA** (temporal reprojection anti-aliasing): the camera moves by under a pixel each frame and frames are blended, following moving things by their velocity.
- **Colour stays as it was.** The pass is a display target (`markDisplayTarget`, `gpu/renderer.js`): each material tone maps and encodes into it exactly as onto the screen, so `toneMapped: false` lamps and screens keep their colour; the colour background is encoded as for the screen. The last full-screen draw copies TRAA's output untouched (`rawOutput`).
- **Materials with their own `fragmentNode`** (sky, stars, holograms, smoke) skip three's MRT step, so they would write only the first target, which is a WebGPU validation error. The output patch adds it (`setupOutput`, `gpu/renderer.js`).
- **One chain for every scene and camera** (`PostEffects.getChain`). Its scene pass is pointed at the scene being drawn, and it draws through a camera of its own that copies the drawing camera each frame. One chain per scene used to be kept and never freed: about 70 MB of full-screen targets per world visited, enough by the fifth world to fill the GPU's memory and make the whole machine page. Keeping one set of targets also keeps every material's build (a build is keyed on the targets it draws into).
- **Warm-up** builds each scene's materials for the pass when the effects are on (`renderer.userData.enterPostPass`, read by `warmCompile`; it binds the pass's target, MRT and occlusion context, `enterScenePass`): a pass build is not a screen build. Every scene is drawn through the pass, the voyage's too, so there is one build for the picture and one for a mirror. Until 2026-12-30 the voyage drew plainly to the screen and every shader was built once more for it, a third of the wait for a first flight. Never draw a world straight to the screen while the effects are on.
- **Cost** (2026-12-12, ship, 1191x1170, Apple GPU, GPU time per frame, before GTAO went to 8 samples): 5.0 ms plain, 7.3 ms with both; GTAO about 1.05 ms, TRAA about 0.6 ms. A two-channel velocity target saved nothing measurable; GTAO at a third of the resolution saves about 0.8 ms but softens it.
- **Eight vertex buffers at most.** WebGPU rejects a pipeline that binds more than 8 (`maxVertexBuffers`, 8 on every adapter seen), and three then skips the object every frame with one console error. The pass's motion output gives an instanced mesh one more buffer (the previous instance matrices; matrices too big for a 64 KB uniform buffer, about 1000 instances, are vertex buffers). Ligar's scrub used 8 and vanished only with the effects on. Per-instance data goes in ONE interleaved buffer (`instanceColumns`, `gpu/patch.js`).
- **TRAA history is dropped on a cut** (`keepHistoryHonest`, `gpu/post.js`): when the chain was not drawn on the frame before (a world after the voyage), it is drawing a new scene (back to the ship after a trip), or the camera moved more than 1.5 m or 0.6 rad in a frame. Otherwise the first frames blended a view from minutes before into the new one.
- **Standing still means still** (2026-12-16): the jitter stops and GTAO rests once the camera has moved less than `STILL_STEP_M` / `STILL_TURN_RAD` (0.1 mm, 10 µrad) a frame for 8 frames. The walk camera has no idle sway: its old "breathing" (3.5 mm lift, 1.6 mrad pitch) slid the picture about 1.5 px up and down at rest, so thin edges landed on new pixels every frame and shimmered. Raising the thresholds to call that sway still made it worse (jitter off and GTAO resting while the picture moved). `verify:walk` fails if a standing view drifts at all.
- **No relief thinner than a pixel** (2026-12-16): TRAA cannot hold a line that some frames miss: its history is clipped to the current frame's 3x3 neighbourhood, so a rib that a frame's sample falls beside is erased from history. Tallow's halls had a 6 cm box rib every 0.3 m and the corrugated roofs (Tallow, Ligar) rippled their vertices; from 15 m on, every rib flickered on every wall. Profiled and corrugated sheet is now a flat slab whose profile is drawn in the shading (first by `sheet-profile.js`, now in `/Volumes/hard-drive/Builds/avalon-archive/src/three/materials/`, `addSheetProfile` with `TRAPEZOID_RIB` or `corrugation(pitch, amp)`). The profile's slope is averaged over the pixel's footprint (`fwidth` of uv x, laid 2 m a unit), so a rib is sharp up close and fades smoothly to flat sheet as it shrinks toward a pixel. Build fine repeated surface relief the same way, never as geometry.
- **Checked by `verify:shaders`:** the pass draws the scene once a frame and its normal and motion targets follow the material's blending; every material of every world and the ship built into the pass on both backends (GLSL compiled), each writing all three targets and binding no more than 8 vertex buffers, and the last draw neither tone mapping nor encoding a second time; a lit material built in the pass samples one texture more than without the pass's context (the occlusion). Planted faults (MRT step removed; `rawOutput` off; four separate `iCol` buffers; the occlusion context left off) fail it.

## Clustered lighting and GPU compute particles (2026-12-13)

Both extras are gated behind the desktop WebGPU tier (`tierAtLeast("T4") && isWebGPUTier(renderer)`). WebGL 2 machines (Chromebooks, `<= 4 GB` or weak-iGPU laptops, software adapters, browsers without WebGPU), phones/tablets, and T3 stay on the fixed 2–3 light `LampPool` and CPU `PointSprites` fallback; 3D Off is unchanged.

- **Clustered lights (`stage.js`, `src/three/lamp-pool.js`):** `stage.js` installs `new ClusteredLighting(256, 32, 24, 32)` (`CLUSTERED_LIMITS`) on `this.renderer` when `this.isWebGPUTier` is true. Every world passes `{ renderer: this.renderer }` into `new LampPool(...)`. In clustered mode, every declared lamp (`lampPool.add`) owns a real unshadowed `PointLight` (`castShadow = false`, `distance = Math.max(s.distance || 8, 0.01)`). `lampPool.update` toggles `light.visible` and `light.intensity` directly — `ClusteredLightsNode.customCacheKey()` hashes only non-clustered `materialLights`, so toggling lamps on/off or adding/removing the voyage hatch lamp triggers zero shader rebuilds.
- **GPU compute particles (`src/three/gpu/compute-particles.js`, `*/effects.js`):** Four reusable `instancedArray` + `Fn(...).compute(count)` kernels drive all 7 worlds that have scenery particle systems (`erebus`, `lanternfall`, `tallow`, `ligar`, `bellows`, `ember`, `mirrowen`):
  - `createComputeAirField`: eye-wrapped dust, salt motes, falling ash, diamond dust, spindrift, and sulphur motes (4,000–12,000 particles) with wind, gusts, curl swirl, gravity/settling, and radial parting around the player.
  - `createComputePlumes`: buoyant steam, smoke, lava fume, and sea smoke (160–320 puffs per vent in one draw) with updraft, wind drag, turbulent spread, and world-tuned lighting.
  - `createComputeVortex`: dust/salt/ash devil funnels (1,200–1,500 per devil) with spiral updraft and downwind lean.
  - `createComputeBallistic`: Ligar's forge embers (600, buoyant thermal curl) and Ember Reach's geyser spray (3,200, real `-9.8 m/s²` gravity, wind drift, and sinter ground bounce).
  - Worlds without scenery particle systems (`kettle`, `teeter`, `verdigris`, `brinewire`, `lodestone`, `thornmere`, `cinderhalo`) and tiny localized `mystery/effects.js` prop emitters keep no compute shaders.
- **Pitfalls:**
  - Never pass `distance <= 0` on a clustered `PointLight`: `ClusteredLightsNode._getBoundingSphereRadius` returns `-1` (unbounded), putting the light in every cluster.
  - Never add `castShadow = true` on clustered lights (`shadow-pace.js` keeps shadows resting).
  - Every compute particle mesh uses a 2-buffer (`position`, `uv`) `InstancedBufferGeometry` (`<= 8` vertex buffers) and `transparent: true, depthWrite: false`, so `gpu/post.js`'s `unlessBlended` preserves the solid surface's normal and velocity targets behind particles under TRAA + GTAO.
  - In headless shader verification, pre-initialize `ClusteredLightsNode._initGrid(renderer)` before the first material build so function-cache emission order stays deterministic across shared materials.
- **Checked by `verify:shaders`:** `ClusteredLighting` active on the WebGPU builder for all 15 worlds; every world's lamp count `<= 256` and densest-spot overlap `<= 32`; toggling lamps leaves `LightsNode.customCacheKey()` identical; all 22 compute WGSL shaders and their MRT render shaders compile with `<= 8` vertex buffers, `<= 16` textures, and 3 MRT outputs; 300-frame CPU reference simulations (`stepAirFieldCPU`, `stepPlumesCPU`, `stepVortexCPU`, `stepBallisticCPU`) verify bounds, wind drift, player wake parting, and floor bounce/settle.

## Loading plate (no visible freezes)

Building or entering a 3D scene blocks the main thread. Every such step runs under the loading plate (`src/ui/loading-screen.js`): the plate goes up, the browser paints it, and only then does the work run. It lifts once every hold has ended (shader compiles via `warmWorld`, a bench's module download) and the stage has drawn a few whole frames of the new scene (nothing in them still waiting for its shader: `noteStageFrame(whole)`).

- **The wait is behind the plate, never in the flight** (2026-12-28). From space, the plate stays up until the whole world ahead is ready (`voyage.js` `_readyAll`), then the trip plays. From a world, the lift-off plays at once, since that world is there already; out in space (the spool's `enter`, `_makeAhead`) the plate comes up, the world left behind is taken down and the next is built, then the jump. Two worlds together measured 2.7 GB of graphics memory (Quicklight to Thornmere), about where the browser closes the tab; this way it is 1.6 GB. An earlier version built the world during the trip and stretched the jump until it was done: the two shared one machine and the ship hung in its tunnel. `verify:voyage-load` flies the real voyage on a clock of its own and fails if the ship stands still, if a shader is built on the way, if anything is drawn unbuilt, or if two worlds' pictures stand together. `node tools/perf-load.mjs --guest --route=#/starmap --fly=tallow,ligar` measures real ones.
- **What makes a world quick to build** (2026-12-28), all in `gpu/renderer.js` and `gpu/patch.js`:
  - *A shader is written the same way every time* (`installSteadyUniforms`). A browser finds a shader it has compiled before by its exact text. three wrote the shared uniforms in the order of node numbers, which change with every release and with the road taken to a world, so nearly all were compiled again.
  - *Numbers are not shaders* (`ownNumbers(material, key, values)`). Materials that differ only in a number (how worn, where a fade starts) read it as a uniform and share one shader. Do not write a per-material number into a node as a constant.
  - *No waiting for frames nobody sees* (`hurryNextYield`): three pauses for a display refresh every 8 ms of building; behind the plate it goes on at once.
  - *One shader for a material, however it is shown* (2026-12-30). The wait is close to the number of different shaders, whatever else is done: about 13 are compiled a second. What changes with distance is cut by the graphics card (`ring.js`), so it needs no second one; the voyage and the walk draw through one pass.
  - *Taking the live shadow is a number, not a shader* (`installOneShadow`, `gpu/renderer.js`, 2026-12-30). three builds a second shader for a thing whose `receiveShadow` is off; here such a thing's place is put beyond the shadow map, where three's own test answers "lit" without reading it. 189 materials in the 14 worlds had been built twice for it, and again for a mirror. On WebGPU only, and only where a shader may read more than 16 textures.
  - *The shadow map is drawn in the plain context* (`installCalmShadow`). three leaves on the context of whichever picture asked for the map. When a mirror and the scene pass asked by turns, every caster's shader was built anew twice a frame: 12 ms of script.
  - `tools/perf-shaders.mjs thornmere` counts what a first flight waits for, and for which picture.
  - *The second sweep skips what has not changed* (`{ fresh: true }`), and pictures go up while shaders are built.
  - `perf-load.mjs --cold` changes every shader by a hair, so it measures a first visit; without it, a return.
- Routes: `router.js` `routeNeedsLoading` decides; `_drawRoute` runs after the paint. Boot holds the plate from `index.html` until the first route is drawn.
- Anything else that builds a scene wraps it in `runWithLoading(fn)` (chamber deploy, voyage launch to an unbuilt world, turning 3D on).
- **What it shows** (2026-12-26): a rock salt crystal growing from its melt, ion by ion, which rubbing heats and takes
  apart (`public/loading/crystal.js`: `Crystal` the model, `Painter` the drawing). It runs in a worker on an
  `OffscreenCanvas`, because the main thread is what a load blocks. A short script in `index.html` starts it before the
  game's code arrives and follows the plate by its `is-active` class. It imports nothing and is served unbundled. The
  crystal carries on from one load to the next (`sessionStorage`) and starts again from a seed once full; it is not a
  progress bar. 3D Off draws it as pixel art, reduced motion shows it still, and where a worker cannot draw the old bar shows.
  Look at frames with no browser: `node tools/crystal-stills.mjs <outdir> [--pixel] [--size=390x844] [--rub=2]`.
  `npm run verify:crystal` holds the chemistry, the framing and the wiring.
- `npm run verify:loading` keeps a ledger of every scene-building call; a new one fails the check until it is covered and listed.

## What stands in memory, and nothing changing in view (2026-12-28)

Three complaints led here: worlds were heavy and crashed phones, trunks and leaves arrived after the player did, and benches were built in front of
them. Record and numbers: `docs/plans/smooth-loading.md`. The rules that came of it:

- **Everything a world asks for is counted.** `arrivals.js`: a picture, a model or a shader build is given to `expect(promise)`, and the plate waits for
  `allArrived()`. Pictures go through `materials/image-texture.js`, never `THREE.TextureLoader`. A few are decoded at a time, so a phone never holds
  them all twice.
- **One picture, one place** (`gpu/shared-textures.js`). WebGPURenderer sent a photograph once for each texture wearing it. Textures of one picture now
  share a place; its decoded copy is let go once sent and fetched again if wanted.
- **A phone takes half-size pictures** (`small/` beside each, folders in `materials/halved.json`, made by `tools/scans/half_pictures.py`).
- **A world left behind is freed** (`free-scene.js`, `freeWorld` in `stage.js`). Pictures it lends stay while the borrower stands: `BORROWS` says who wears whose.
- **Sharp near the player, plain beyond** (`ring.js`, 2026-12-30). `comesAt(o, { at, band })` when the world is built, `standAt(o, eye)` as the player moves. There is an edge, a circle
  round the player at `at + band` metres that goes where they go: inside it the full copy is drawn, outside it the plain one (`side: -1`), and a thing the edge runs across is part one and
  part the other. The graphics card cuts it, by one clip distance a corner, so nothing is mixed, nothing is drawn twice but a 1.5 m overlap, and a material has one shader. (Before, the two
  were mixed dot by dot over up to 48 m and seen through each other.) Where a card cannot cut, a thing changes whole. Never `o.visible = distance < N`: `verify:appear` fails on it. Name
  every ring before the world is warmed, or its shader is built again. Rooms with doors and windows go by sight, not distance (`touchstone/sight.js`: which rooms a straight line reaches). A thing hidden by a wall passes `seen = false`. Lists of trees and plants use `cutList` and `copiesAt`.
- **What is ready late has a dial** (`makeDial`, `turnDial`). A region of Thornmere stands behind its outline until its shapes, shaders and baked light are there; if the player is near
  by then, the edge runs out from them to its place at 45 m a second.
- **Only what can be seen is kept.** On foot the ship's rooms are out of sight, so their pictures (about 245 MB) are freed (`stowShip`) and brought back behind the plate on boarding (`unstowShip`). A crew
  member's skin (up to 60 MB) is held only within 110 m, freed past 140, and nobody is drawn past 70 (`dressNear`, `npc/crew.js`). Any picture's decoded copy goes once it has been sent; one
  that came out of a larger file says how to get it again (`rememberPicture`).
- **Shadows.** The sharp sun map fades by the distance from the player and not from where it was drawn, so redrawing it changes nothing in view. The live shadow map eases out
  over the outer 12 % of its box. A caster whose shader was not ready has the map drawn again on the next frame. What is hidden by its distance still casts into the sharp map.
  On landing the ambient occlusion comes up over 1.8 s, because the voyage's picture has none.
- **Late materials are dressed before they are built.** A world that lays cover, air or wet on materials arriving after it (a bench's, the crew's) does it in
  `dressLate(root)`; `warmCompile` runs it first.
- **A bench's next table is made behind the one on show** (`learn/engine/table3d.js` `setAside`, `stage.warmBench`) and changed over in one frame. Its shaders go
  ahead of the world's own background builds (`warmCompile`'s `priority`). Mirrors' own versions of the shaders are built under the plate too.
- **Surfaces in one plane** change places as the player walks, because the last one drawn shows. `materials/flush.js` `setBehind(material)` sets the wall back a hair in
  depth, so its trim always shows.
- **Near things first** (`installNearFirst`). three orders solid things by where their middles land in clip space, which puts a large merged piece
  whose middle is behind the player last. They are ordered by distance.
- **Sent when changed** (`installSendOnChange`). three re-sends an attribute marked `DynamicDrawUsage` at every draw. One that has been marked `needsUpdate` goes only when
  its version moves, so always mark it. A `uniformArray` the whole world shares takes `.setGroup(renderGroup)`, or it is sent for every object.

`npm run verify:residency` and `npm run verify:appear` hold what can be held without a picture. The rest is measured, in a headless browser on a build of its own (`--build` after a change):

| Tool | What it says |
|---|---|
| `node tools/pop-meter.mjs unit13 [--phone] [--max=0.3]` | how much of the picture changes at once on a walk to every bench; `--flush` finds surfaces in one plane |
| `node tools/walk-in.mjs unit15 [x,z ...] [--open=questId]` | walks a world in real time and lists every room, prop or shader that arrives after the plate has lifted |
| `node tools/perf-arrive.mjs unit13 [--phone]` | how long the plate is up, what is fetched, memory; `--stages=n` opens benches and counts frames with parts missing |
| `node tools/perf-frame.mjs unit13 [--passes]` | what a frame costs; `--ab="..."` compares two ways by turns, since the machine's own speed drifts |

## First load, idle cost and machine load (2026-12-16)

A first visit used to download and run about 7.3 MB of script (every world, every screen, the bench engine, KaTeX)
before the ship appeared, and the main thread then spent 2.6 to 3.5 s building textures. On a fresh profile the plate
stayed up for up to 10 s.

- **Worlds load on demand.** `stage.js` `WORLD_MODULES` maps each of the fifteen worlds (Erebus and the fourteen Learn
  worlds, all alike) to a dynamic `import()`. `stage.loadWorld(key)` fetches one (cached promise, retried after a
  failure), and `worldFor(key)` builds only a world whose code has arrived. Without it, `worldFor` returns null and
  starts the fetch. The router waits for it under the loading plate: `_routeNeeds` loads the world for a walkable
  `#/learn/...` route at 3D On. A voyage starts fetching its destination when the
  briefing opens and launches after it arrives (`tryVoyage`). Worlds are never fetched ahead.
- **Screens load on demand** through `screen()` in `router.js`; `_drawRoute` waits for the module under the plate.
  Exceptions: the star map is in the first script so it never waits, and so is the voyage HUD. A signed-in player's other
  ship screens are fetched one per idle moment from 1.5 s after the first screen is up, never while the plate is up
  (`prefetchScreens`), the bench engine last, so moving between screens shows no plate. The star map fetches the story modal only when a briefing opens.
- **KaTeX is out of the first load.** The commendations read the field manual's counts from `ui/field-manual-terms.js`
  (data and stats), not from the overlay (`ui/field-manual.js`, which typesets and re-exports the data).
- `npm run verify:split` walks the static imports from `src/main.js` and fails on any world, bench engine, kit, quest,
  KaTeX, story modal, cutscene player or screen (but the star map and voyage HUD) reached from it.
- **Textures.** The procedural generators in `materials/pbr-kit.js` run about 2.5 times faster with byte-identical
  output (integer lattice wrap, the bytes of a height field kept instead of read back with `getImageData`, `heightToAO`
  without its canvas round trip). Image textures (`texture-pack.js`, baked lighting in `bake/runtime.js`) decode off the
  main thread through `materials/image-texture.js` (`ImageBitmapLoader`; flip is applied at decode).
- **Audio** opens its device only after the first click or key (`soundscape.initContext`): opening it before that
  blocked the page for up to 1 s and produced a context the browser keeps suspended anyway.
- **Idle.** The stage runs at full rate only while the player acts on it: moving the pointer over a panel no longer
  counts (pointer moves wake it only over the canvas or with a button held). Deep idle (15 fps) starts after 8 s instead
  of 15 s (`res-pace.js` `IDLE_DEEP_MS`).
- **Verify and headless runs keep the machine usable.** `tools/verify-all.mjs` lowers its own priority (nice 10, which
  its children inherit) and runs half the cores' worth of checks at once (`VERIFY_JOBS=n` overrides).
  `tools/bench-shots.mjs` and `tools/perf-load.mjs` run at low priority as well.
- **Measuring.** `node tools/perf-load.mjs --build [--route=#/] [--guest] [--walk=5] [--webgl]` serves a production
  build, opens it in a fresh headless Chrome and reports bytes, when the plate came down, main-thread time by source
  file, and idle frames and draw calls. GPU time per pass cannot be read on Apple GPUs (timestamp queries there report
  impossible values), so the tool does not try.

## The pixel game at 3D Off (2026-12-08)

At 3D Off (tier `T1`) the ship, the star map and every Learn world are a top-down pixel game instead of pages and lists. The WebGL stage draws nothing there. Each screen is one low-resolution canvas scaled up by a whole number with `image-rendering: pixelated`; a frame is one `drawImage` of the pre-painted map plus a handful of small sprites and names, drawn at most 60 times a second (30 made walking judder at large scales), and the loop stops when the tab is hidden or the screen is left. `tier.js` sets `body.pixel-mode`, and `src/styles/pixel.css` restyles the rest of the app to match (pixel stars instead of the photo backdrop, Silkscreen headings at `--fs-pixel` / `--fs-pixel-lg`, 2px edges with hard offset shadows, flat bevelled keys). Benches keep their own 2D layout under that restyle.

- **Thornmere is larger** (1048 cells square). `map-data.js` `mapPicture` paints a map over 640 cells wide in pieces, as they come into view.
  It is baked with the gates of finished regions open; `src/pixel/thornmere.js` closes the shut ones when it is entered, and holds the ATV
  (`ride` in `game.js`), the poles and the chevron that follows the tracks. Its speeds are the 3D ATV's (`RIDE` in `map-plan.js`).
- **Maps are baked from the 3D worlds, not drawn by hand.** `node tools/gen-pixel-maps.mjs [key] [--png]` builds each 3D world headlessly in Node (the same DOM shim as `verify:walk`) and rasterises a top-down cutaway: the highest surface below a cut height (2.3 m on worlds, 1.3 m on the ship), lit from the north-west, coloured from material colours and texture means. The walk mask is the 3D walk's own flood fill from the spawn, so the pixel map is walkable exactly where the 3D world is. The output is `src/pixel/maps/<key>.json`: a 40-colour palette plus run-length cells (worlds 0.5 m per cell, ship 0.25 m) and a hash of every `src/three/` file the place is built from, following its imports (`tools/lib/pixel-source.mjs`). `--png` writes previews to `tools/pixel-previews/` (git-ignored). **Re-bake after changing a world's layout or `world-data/*.json`**; `verify:pixel` fails on a stale hash.
- **Readable at a glance** (`map-data.js` `paintPixels`, at runtime, so no re-bake): what you can stand on is drawn as clean floor (aboard: titanium plates with a seam every metre), anything that blocks you is darker (darkened further where needed so the floor is at least 1.5 times as bright), wall faces north of the floor are lit and other edges get a dark rim. Names are drawn in the 3 × 5 font: consoles and compartments aboard, short bench names (`Bench 7`, full name in the prompt), pylon numbers, the Avalon on its pad. `font.js` `placeLabels` nudges names up or down so none overlap each other or a console. When something is in reach, the prompt at the bottom names it.
- **Text the old way:** the font is a strip of glyph tiles painted once per colour (a few hundred pixels each), and a word is one `drawImage` per letter from it, as consoles stamped font tiles from video memory. The map itself is painted once into an offscreen canvas (ship 200 × 304 px; a world 800 × 800 px, about 2.5 MB), the same idea as a console's background layer, which is then only scrolled.
- **The Avalon is the 3D ship** (2027-01-01). `src/pixel/avalon.json` holds its pictures, drawn from `ship-exterior.js` by `node tools/gen-avalon-sprites.mjs`
  (from above at the map's 4 px a metre, small for the star map, from the side for the page headers), and where the voyage's `solveLanding` stands it on each world.
  `src/pixel/avalon.js` turns it, takes its ground off the walk and puts the way aboard at the foot of the stair. `verify:avalon` holds the pictures, `verify:voyage` the
  spots, `verify:pixel` that nothing is shut off behind it.
- **No blur when walking:** the camera centres on the player's *rounded* map pixel (`cameraFor`), so the player holds one screen pixel while the map scrolls; the zoom is a whole number of device pixels (`pixelScale`), so 125 % or 150 % display scaling does not make pixels alternate widths; leg poses are timed (`STRIDE_MS`, 140 ms walking, 110 ms running), not tied to distance, so a fast walk does not flicker. `verify:pixel` checks all three.
- **Walking speed:** 6.75 m/s on a world (11.25 running), 3.2 m/s aboard (5.1); the 3D walk's `walkSpeed` is 5.7 (9.45 sprinting), which its damping makes 4.6 m/s over the ground (7.6). Slowed to three quarters on 2026-12-27; `verify:pixel` holds them within a tenth, and the ATV well above them.
- **Modules** (`src/pixel/`, none import three.js): `places.js` (what is baked), `map-data.js` (decode, walk test, paint), `map-load.js` (one lazy chunk per map via `import.meta.glob`; imported dynamically so Node checks can load the rest), `path.js` (8-way A* plus string-pull), `sprites.js` (character-grid sprites with an auto outline), `font.js` (3×5 bitmap font for the chart), `game.js` (the walk loop: keys, touch stick, tap-to-walk, the use prompt, the edge arrow toward the next goal), `crew.js` (the same crews, schedules, talk and leads as `three/npc/crew.js`), `world-walk.js` (Learn worlds and the Erebus ring), `ship-deck.js` (the Avalon's deck and its stations), `star-map.js` (the chart and ship flight).
- **Wiring:** `screens/learn-world.js`, `bridge.js`, `starmap.js` and `quest.js` mount the pixel screen when `tierManager.is3D()` is false; `main.js` redraws those routes (never a bench) when the tier changes.
- `npm run verify:pixel` (`tools/verify-pixel.mjs`): maps fresh; spawn on the walk; every bench, boss arena, pylon, lander, the Avalon's stair, crew post and lead spot reachable; every crew leg has a path that keeps off the benches; ship stations match the 3D terminals and can be walked to with room to spare; on every map the floor is clearly lighter than what blocks it; every name is in the font and no two overlap (nor a console); walking speeds and the 60 fps draw hold; the star chart's layout is stable and planets and names fit at 320, 360 and 480 px; every world name is in the bitmap font; nothing the pixel code reads imports three.js; sprite grids are rectangular; the screens are wired.

## The olympiad benches (phase 2 of the coverage plan, 2026-12-31)

Four benches after their worlds' last required ones, each `optional: true` and `beyondAp: true` in its chart entry, so `questUnlocked` and the boss
skip them. Plan: `docs/plans/usnco-coverage-and-quest-plan.md`.

- **Benches and numbers.** Mirrowen `q10-closed` (vapor pressure, Clausius-Clapeyron, phase diagrams: `kits/matter-closed.js`, `engine/matterdata-closed.js`);
  Teeter `q9-slope` ($\Delta G$ on the way, van 't Hoff: `kits/pans-slope.js`, `engine/eqdata-slope.js`); Quicklight `q7-orders` (pseudo-order, rate against
  pH: `kits/rate-orders.js`, `engine/ratedata-orders.js`) and `q9-paths` (competing paths, consecutive steps, isotope effect: `kits/rate-paths.js`,
  `engine/ratedata-paths.js`). Every number on a bench, in its story scene (`ui/story-scenes-past-ap.js`) and in its checks comes from those data files.
- **Shared tools.** `kits/graph-draw.js` draws every graph; `kits/line-tool.js` is the straight-line graph read by tapping two points, registered as
  `lineplot` in both the matter and pans kits; `quests/bench-shapes.js` lays out a typed or a chosen answer.
- **Rooms.** Mirrowen's gas house (room 9, `mirrowen/gas-house.js`: a brick house on the quay with a riveted receiver, a compressor and cylinders),
  Teeter's lime-burner's kiln room (room 9, shell `groin`: a brick groin vault, a banded kiln, five iron pots on mercury gauges) and Quicklight's
  laboratory and pilot plant (rooms 7 and 8). All wear the worlds' photographed coats (`wardrobe.js`).
- **Traps met.** A room's cover box stops at its eaves, so a gabled room needs narrower boxes in its loft or the gable is lit as if outdoors.
  Mirrowen's frost keeps its own list of roofs (`skin.js` `setShelter`): a room open to its rafters gives a `pitch`, or rime lies on its gable in steps.
  A new room changes the baked ground light too: run `node tools/bake-lightmaps.mjs <world>` (needs `cwebp` and `dwebp`; about 4 minutes a world).
  `teeter/economy.js` `into()` measured distance along one axis only and kept far rooms standing. Teeter is within five draws of its budget
  (455 of 460), so the next thing built there must first save some.

### The other nine (phase 3, 2027-01-01)

Nine benches of nine stages, each with one prediction stage placed just before the stage that tests it, in five worlds; and seven single stages on benches that existed.

- **Benches and numbers.** Ember Reach `q8-work` (work, heat, state functions, bomb, adiabatic: `kits/heat-work.js`, `engine/thermodata-work.js`) and
  `q9-lattice` (Born-Haber cycles, hydration, oil in water: `kits/heat-cycle.js`, `engine/thermodata-cycle.js`); Mirrowen `q8-fraction`
  (`kits/matter-fraction.js`) and `q9-particles` (`kits/matter-osmosis.js`); Brinewire `q7-agents` (`kits/cell-agents.js`) and `q8-compete`
  (`kits/cell-power.js`); Quicklight `q8-steady` (`kits/rate-steady.js`); Lodestone `q7-isomers` (`kits/lode-isomers.js`) and `q8-field`
  (`kits/lode-field.js`). The single stages are in `kits/heat-gases.js` (Bellows `q3-ideal` 8, `q6-real` 6 to 8) and `kits/nuke-more.js` (Cinder Halo
  `q5-half-gone` 8 and 9, `q4-stability` 8).
- **One panel for all of them.** `kits/panel-draw.js`: `panelFixture` and `panelHandler` take a plain description (`glass`, `rows`, `graph`, `bars`, `lines`, `cells`) and draw
  it at 3D Off; at 3D On the `glass` entries are stood up as real vessels with the molecules in them (`engine/bomb3d.js`, `engine/utube3d.js` for the two instruments with parts of their own).
- **Rooms.** `src/three/olympiad-rooms.js` furnishes one room a bench from the labware library: `furnish(kind, ...)` with a kind for each. The worlds build the shells
  (`quicklight`, `mirrowen`, `ember`, `brinewire`, `lodestone`) and pass their own photographed timber, steel and stone. Everything small is one mesh with its paint, roughness and metalness carried by
  its corners (`coat`), and everything clear is another (`tint`).
- **Lodestone was carved again** for its two alcoves, `sample-house` and `assay-alcove`: `tools/scans/gen_lodestone_rock.py` (Python with `bpy`, numpy and scipy: carve, thin, pack), same seed, so
  the beds did not move. The ropeway's towers moved off the sample house.
- **Traps met.** `mergeStatic` throws away every attribute but position, normal and uv, so a material that reads its own (`coat`) came out pure white in the world though every check passed: such a
  material names them in `userData.keep`. The canyon's arch is carved before the alcoves, or its foot hangs into the sample house. Brinewire's and Lodestone's new
  rooms are drawn only from near by, so their checks hold each room to its own budget (about 60 draws, 130 thousand triangles), not the world's.

### The equilibria benches (phase 4, 2026-12-31)

Six more, 8 stages each, two after the last bench of each of three worlds.

- **Benches and numbers.** Teeter `q10-pressure` ($K_P$, percent split, solids and gases: `kits/pans-pressure.js`, `engine/eqdata-pressure.js`) and `q11-select`
  (which solid forms first, ligands: `kits/pans-select.js`, `engine/eqdata-select.js`); Verdigris `q10-polyprotic` (`kits/ph-forms.js`, `engine/phdata-forms.js`)
  and `q11-solids` (solids that answer to pH: `kits/ph-solids.js`, `engine/phdata-solids.js`); Brinewire `q9-ladder` (Latimer, Frost and Pourbaix diagrams:
  `kits/cell-states.js`, `engine/celldata-ladder.js`) and `q10-meter` (a voltmeter as an analyst: `kits/cell-meter.js`, `engine/celldata-meter.js`).
- **One way to build a bench** (`kits/instrument.js`, `kits/instrument-rigs.js`). `defineInstrument` takes a fixture's tap cells (`rows`), its glasses (`glass`: contents,
  liquid, piston) and its flat drawing (`draw`), and makes both games from them: molecules in real glass at 3D On, the same window flat at 3D Off. `rig` adds solid parts
  (burettes, electrodes, probes, metal strips, a meter) from `labware.js`. A glass stands at `standAt(g)`, so its front edge never covers the words under its window.
- **Tap cells need the kit's `tapZones`.** A kit that does not pass a fixture's `tapZones` on draws the cells and ignores every tap; `verify:table` catches it.
- **Rooms.** Teeter's rooms 10 and 11 (shells `sail` and `ribs`); Verdigris's two cisterns by the landing stage (room 10 under a groined brick vault, shell `cloister`; room 11 under brick
  jack arches on iron girders, shell `jack`); two of Brinewire's gate houses on the crest (room 9, by the pier, under a round copper roof on tied ribs, shell `bow`; room 10 under a
  hipped roof with a glazed lantern, shell `lantern`). `src/three/lib/lab-table.js` gathers a table of labware into one body for each material.
- **Budgets.** Verdigris is allowed 970 draws and 2.1M triangles, Brinewire 720 and 1.33M with the four houses past AP left out: they come in at 30 m (`roomSeen`) and have 60 draws and 130k triangles each.
- **Cover.** The mask holds twenty boxes and eleven openings: in Verdigris and Brinewire a room and its door share one box, and Brinewire's rooms 7 to 10 let the sun in by their windows only.
  Brinewire now uses all twenty and all eleven, so its next room needs a box given up first.

### The descriptive chemistry benches (phase 6, 2027-01-01)

Four in Kettle, 8 stages each, optional and past AP.

- **Benches.** `q13-colors` (flames, ions in water, powders: `kits/pot-colors.js`, `engine/reactdata-colors.js`), `q14-tests` (one reagent at a time, groups, gas tests:
  `kits/pot-tests.js`, `engine/reactdata-tests.js`), `q15-metals` (what the metals make with oxygen, water and base, and how they are won: `kits/pot-metals.js`,
  `engine/reactdata-metals.js`) and `q16-nonmetals` (halogens, ammonia, nitric acid, sulfur, bleach: `kits/pot-nonmetals.js`, `engine/reactdata-nonmetals.js`).
  Every color, precipitate and product is a line of the data file; a kit only shows what the data says, and a check plays each bench against it (`tools/lib/kettle-ion-bench.mjs`).
- **Parts.** `kits/lab-rigs.js` (racks, burners, flasks at 3D On, from `labware.js`), `kits/flame3d.js` (a burner's flame, colored by the metal in it), `kits/desc-parts.js`
  (their flat drawings), `gasMaterial` in `engine/lab-glass.js` (a colored gas that fills its glass).
- **Rooms** (`kettle/ion-rooms.js`): the flame room off the pickling hall, the analysis room off the stores and the gas room beyond it, the metal store off the filter house. The fume cupboard
  and the sink are shared with the laboratory (`fumeCupboard`, `sinkBench` in `bay-parts.js`). `h.F` is a second set of labware with fewer faces, for what stands on shelves by the hundred; it has
  its own frame, so it is placed by its own `F.at`.
- **Cover.** 23 rooms in the mask's twenty boxes: `joined()` in `works-plan.js` makes one box of two neighbors with the same floor, roof and share of sky and a whole side between them.
- **Moved to make room:** the lime kilns, now between the scrap yard and the landing pad (`KILNS_AT`), the firebrick and barrels, and the fans on the east wall.
- **Budget.** The heaviest view costs 1,295k triangles of 1,300k. The next room in Kettle has to take something out of the yard first.

### The structure benches (phase 5, 2027-01-01)

Eight more, 65 stages, after the last bench of three worlds: Lanternfall `q11-hydrogen` and `q12-exceptions`, Ligar `q10-angles` to `q14-ionic`, Lodestone `q9-bands`.

- **One kit, `form`** (`kits/form.js`), with a file of instruments for each bench (`form-hydrogen.js`, `form-exceptions.js`, `form-angles.js`, `form-deficient.js`, `form-unlike.js`,
  `form-cells.js`, `form-ionic.js`, `form-bands.js`). `defineForm` (`form-parts.js`) is `defineInstrument` with `models`: a list of solids, each given once and shown twice. At 3D On a
  model stands on a turned wooden base (`model-stand.js`); at 3D Off the same model is a shaded picture ray-cast on the CPU (`engine/solid-model.js`), with the same turn and the same
  cut faces, so what is counted is the same in both games. `form-draw.js` holds the flat figures (levels, boxes, Lewis structures, bars) with nothing of three.js in it, so the story
  pictures (`ui/story-scenes-structure.js`) can use them.
- **Cells** (`engine/crystal-cells.js`). A cell is a list of elements on sites (corner, edge, face, middle, quarter). Its contents, its neighbor counts and its model all come from that list.
  Nothing about a cell is typed into a stage.
- **Numbers.** `engine/structdata-{hydrogen,exceptions,shapes,mo,cells,bands}.js` work out every answer from constants and measured values; `structdata-solids.js` holds directions in space.
- **Rooms.** Ligar's assay level, five rooms on one drift under hill C (`ligar/lab-rooms.js`); Lanternfall's spectrum vault and element store (`lanternfall/lab-rooms.js`); Lodestone's lamp
  room, a ninth alcove with a crystal puller and a solar panel under heat lamps (`lodestone/lamp-room.js`). The alcove was carved into the canyon's rock again with
  `tools/scans/gen_lodestone_rock.py`, which needs Blender's `bpy`.
  Rooms of the assay level share their walls: `columnWall`'s `hollow` cuts each wall's rock at the shared plane, so no column stands in the next room, and lays a slab behind the
  outer walls, so no joint shows the sky. `verify:walk` holds the way in. Its lamps reach 10 to 11.5 m, since 16 may overlap. `keepOut` in `npc/intros/ligar.js` keeps opening scenes out of the drift.
- **Budgets.** Ligar is allowed 1.1M triangles and Lodestone 700 draws (its three rooms past AP left out: each has 62 draws and 130k triangles of its own).

## The laboratory bench (Touchstone, 2027-01-01)

A lab is a quest with `play: 'lab'` and `arena: 'lab'`. Its module exports `LAB` (the experiment), `STAGES` and `BUILDS_ON`, and `mount` hands them to `lab/mount.js`. It has
no tabletop, no `SOLUTIONS` and no lead line, and the checks that expect those skip it: `verify:labs` is the one that holds labs.

- **One state, one way to change it.** `lab/bench.js`: `createBench(spec, seed)` and `act(state, { do, a, b, n })`, pure. A finger, two taps, an introduction, a replay and the
  check's hands all go through `act`. `keysFor(s, a, b)` and `keysOn(s, id)` say what is offered; `verify:labs` fails when a lab's careful script does something they do not offer.
- **The chemistry is worked out, not scripted.** `lab/engine.js` keeps what is in a vessel and asks the engine (`public/lab/engine.wasm`, 1.1 MB compressed, fetched when a lab
  opens; `tools/lab-engine/`). `reagents.js` registers what it lacks, each constant with its source. Organic layers and crystals are `organics.js`.
- **Hands.** `gesture.js`: drag to carry; over something it can pour into, a vessel locks on and dragging up tips it farther. A buret's tap is a lever, a balance's ZERO is a
  key on its front, a flask is shaken to swirl it. Two taps and a held key do the same. `lesson.js` is the practice bench before the first lab: a thing
  stands on it from the step that first needs it (`point`).
- **Carrying.** `carry.js`: what is held is put under the finger in every picture, from where on it the finger took hold, and the view keeps still meanwhile. Whatever else changes
  place (let go, moved by taps, taken home) goes there in an arc (`Glides`, asked first by `standing()` through `hand.moving`). A thermometer, a pH probe and a strip of pH paper are
  carried by the part that is dipped (`WAND` in `layout.js`).
- **Corners.** `marks()` in `mount.js` puts green corners round what a step needs and amber round what the hand is on, over the built bench and the drawn one alike.
- **Told once, and again when asked.** `tour.js`: a tour of the screen over the student's first lab, then the practice bench, then the lab. Help, on every card, opens the tour, any
  instrument's introduction, the practice, the movements and the words. In a guided lab a step's `rows` come out with the step, and Submit appears when every step is done.
  A script sees the tour only with `avalon_lab_tour` set to `show`.
- **Drawn sharp.** The lab bench is the one scene drawn with four samples a pixel and no TRAA or GTAO (`scene.userData.crisp`; `enterCrisp` in `gpu/post.js`, `crispDpr` in `res-pace.js`, `sharpen` in `stage.js`):
  TRAA cannot follow clear glass, and the owner chose this for the lab benches alone. Its pictures carry `userData.keep`: two of them share an address with the ship's, whose
  housekeeping threw them away every two seconds, and the bench flickered.
- **Introductions.** `introduce.js` has one entry for each kind of instrument: a name, a use, and a pair of hands that use it on a bench of its own. Shown one at a time, once (kept in
  `store.js`): in a guided lab when its step comes, in the others before the work begins.
- **Labels.** `sticker.js` prints what is in a bottle or a jar on its glass. Working glass has no label. `mark: '1'` puts a wax-pencil mark on a flask, only where a lab has to
  tell two alike ones apart.
- **What a lab must have.** `sample(seed)`, `bench(sample)`, `rows` (what is recorded, with `check` for a reading taken in the wrong state), `steps` with `done`, `calc` from the
  student's own rows, `result` and `truth`, and `run(h, { fault })`: a careful pair of hands and one that makes the stage's mistake. `tools/lib/lab-notebooks.mjs` needs a
  notebook for it, worked by hand.
- **Traps.** A boat of an organic solid is not empty (`isEmpty` counts `org`). The pH of a buffer shifts with ionic strength, so `l12` aims by the meter and not by the
  tabled p$K_a$ alone. `l13`'s careless run names the bottles right for some samples: judge a fault over several.
- **Looking.** `node tools/lab-shots.mjs` for stills; `MODE=off node tools/lab-hands.mjs` makes every movement with real pointer events and goes through the tour and the introductions
  (`LAST=5` and `FROM=6` are its two halves, for running side by side). `node tools/lab-still.mjs` leaves a bench alone and fails if the picture changes or a picture in use is thrown away.

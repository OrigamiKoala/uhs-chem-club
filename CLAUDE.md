# Avalon — Engineering Reference

Avalon is an interactive chemistry learning game and molecular simulator for middle- and high-school students (ages 12–17). Core doctrine: **teach chemistry clearly, intuitively, and hands-on, without giving away answers.**

## Key Docs

- `PRODUCT.md` — Scope, audience, pitfall ledger, and 22 teaching principles (wins any scope dispute).
- `DESIGN.md` & `src/styles/tokens.css` — SCOURED PLATE visual system and tokens.
- `docs/engineering/engine-and-worlds.md` — Engine architecture, per-world notes, and tabletop layout rules.
- `docs/archive/2026-12-09/plans/world-plans.md` — World plans, CED maps, and tabletop kits (archived).
- `docs/teaching-pass/BRIEF.md` — Teaching standard and text rules (the pass itself finished 2026-11-12; its record is `PROGRESS.md`).
- `.agents/skills/quest-builder/SKILL.md` — Side quest (Contract) builder (`docs/quests/`).
- `.agents/skills/playtest-review/SKILL.md` — Browser playtest audit workflow (`docs/feedback*.md`).
- `docs/prompts/` — Briefs for a fresh agent: one Thornmere site (`thornmere-site.md`), its map and ATV (`thornmere-map-atv.md`), stripping filler text from a world's benches (`bench-cleanup-world.md`), and making a world teach clearly (`teach-world.md`).
- `docs/story/bible.md` & `docs/archive/2026-12-13/AP-coverage-audit.md` — Lore and AP Chemistry alignment.

## Codebase Map

- `src/main.js` — App bootstrapper (stage, HUD, hash router).
- `src/learn/` — Learn track: `curriculum.js`, quests, tabletop engine (`engine/`, `table/`, `table/kits/`), glossary (`glossary/`), and practice banks (`bank/`).
- `src/learn/fight/` — Boss assaults: the real-time fight after each solved phase, in the world, in Thornmere's bog and in pixels at 3D Off. Rules in `sim.js`, moves in `bosses.js`, playable alone in `lab/`; `verify:fights` plays every one. Details: engine-and-worlds.md.
- `src/learn/chamber/` & `src/learn/sites/` — The chamber (molecules worked by hand: arrows, picks, ranks) and Thornmere's sites, one folder each (`_template/` shows every stage kind). Plan: `docs/plans/thornmere-mega-world.md`. Its finale is `sites/boss-carapace/`.
- `src/learn/lab/` & `src/learn/quests/unit15/` — The laboratory bench and Touchstone's sixteen labs (`play: 'lab'`, no boss): `bench.js` (state and every act), `engine.js` (the chemistry, `public/lab/engine.wasm`, built by `tools/lab-engine/`), `gesture.js` (drag and two-tap hands), `carry.js` (what is held follows the finger), `tour.js` (the tour of the screen), `introduce.js` (each instrument shown once), `view2d.js`/`view3d.js`. Labels: a sticker on what comes filled, none on the student's own glass. **After any edit to the lab, run `npm run verify:labs` (every lab worked, about 2 minutes) and `npm run verify:labview` (the 3D bench draws every state of them);** neither is part of `npm run verify`. `tools/lab-hands.mjs` makes every movement in a browser. Details: engine-and-worlds.md.
- `tools/foe-forge/` & `public/foes/` — The bosses' bodies, built from scans in Blender and baked (`README.md` there); after a new bake run `node tools/foe-forge/sprites.mjs` for the pixel fights and, for Thornmere's or after a change to `foe3d.js`, `stills.mjs` too.
- `src/three/` — Persistent WebGL stage (`stage.js`), 3D worlds, NPC runtime (`npc/`), and mystery intros (`mystery/`).
- `src/three/scan/` — Shared library for the photographed worlds (Tallow, Ligar, Ember Reach, Mirrowen, Brinewire, Quicklight, Touchstone and others): picture store, world-metre skins, packed scan models. Records: `docs/plans/<world>-photoreal.md`.
- `src/three/labware.js` — Laboratory things (glass, balances, burners, cupboards, tile, clutter) made of their real parts, for any world's rooms and the benches' 3D On instruments. Furnish a laboratory from it, never from bare boxes and tubes; `verify:labware` holds it.
- `build/slim.mjs` — What keeps the deployed site small without touching quality: shape files (`.bin`, `.glb`) packed at build time, files under `public/` the game never asks for left out (`NOT_SERVED`). Read a `.bin` or `.glb` with `unpacked(response)` (`src/shared/packed-file.js`), never `response.arrayBuffer()`. A picture two worlds share is stored once and named in `src/three/scan/shared-pictures.js`. `verify:deploy` and `verify:pictures` hold it.
- `build/pages.mjs` — The pages search engines read: `/topics`, one per unit, `/about` and `sitemap.xml`, made at build time from the glossary, the question bank and `README.md`. **A new unit needs an entry in `build/topics.mjs`** (the build stops without it). The title and tagline in `index.html`'s `#app` repeat `landing.js`: change both. `verify:seo` holds it.
- `src/three/ship/` — The Avalon's interior: photographed coats, scanned props, and light baked by a path tracer (`tools/bake-ship.mjs`; no live lights aboard). **After any change to the ship's shape, paint or lamps, run `node tools/bake-ship.mjs`** (about 7 minutes) and commit `public/textures/ship/light/`; `verify:ship` fails until you do. Record: `docs/plans/ship-photoreal.md`.
- `src/shared/avalon-shape.js` — The outside of the Avalon, part by part: the 3D ship (`src/three/ship-exterior.js`), the landing page's and, drawn from the 3D one, the pixel game's are all built from it. There are two ships, the Avalon and its survey lander (`src/three/erebus/lander.js`), and only the landing page's has the name on its side. **After a change to either run `node tools/gen-avalon-sprites.mjs`**; look with `node tools/avalon-views.mjs <dir>`. `verify:avalon` holds it.
- `src/npc/` — Pure NPC crew data, sim, talk, and world intro/symptom definitions. A quest's opening scene (`intros/`) is drawn twice, in 3D (`src/three/mystery/events.js`) and in pixels (`src/pixel/intro-events.js`): change both. `verify:intros` plays all of them; look with `node tools/intro-shots.mjs`.
- `src/story/` — Fifth Guild mystery data (`saga.js`, `quest-story.js`, `lore.js`, `story-modal.js`).
- `src/screens/` & `src/ui/` — DOM screens, route views, shared UI, explainers, and the briefing films' shot list (`ui/cutscene/films.json`; the player is `ui/cutscene-player.js`).
- `src/landing/` — The landing page: a night sky and the Avalon's flight through six scenes, drawn in plain WebGL 2 in a worker and written whole into `index.html` (`build/landing-inline.mjs`), so it is up before any of the game's files. It loads no assets and must stay small; `src/ui/landing-sky.js` is the app's hold on it. Same page at 3D On and Off. One phrase a scene (`PHRASES` in `journey.js`). `verify:landing` holds it.
- `src/pixel/` — The 3D Off pixel game: ship deck, star map, world and Erebus walks, on maps baked from the 3D worlds by `tools/gen-pixel-maps.mjs` (re-bake after a layout change; `verify:pixel` catches stale maps).
- `tools/briefing-films/` & `public/briefings/` — The videos before each world and at the campaign's start: Blender scripts that film the game's own 3D worlds, and what they made.
- `api/[...route].js` & `apps-script/` — Vercel serverless proxy and Google Sheets backend.

## Teaching Doctrine (Learn Track)

Full rules in `PRODUCT.md`. Non-negotiables:
- **Question upfront & focused:** Prompt states what to find (≤25 words, no how-to instructions). One decision per stage; solvable from bench evidence alone.
- **Visible cause & real terms:** Models respond directly to student action (heat via particle motion, never as a particle). Use real terms glossed on first use (`src/learn/glossary/`); no euphemisms or anthropomorphic atom motives ("happy", "wants").
- **LaTeX for all math & chemical notation:** Write every equation, fraction/ratio (never `÷` or awkward inline `a/(b×c)`), scientific notation, compound unit, chemical formula, ion, isotope, and reaction equation in LaTeX (`$...$` inline, `$$...$$` display, `\ce{...}` via KaTeX + `mhchem`). Both DOM (`src/ui/math.js` `renderMath`, styled in `src/styles/math.css` to match Quantico/size/color/background) and 2D/3D canvas benches (`src/ui/math-canvas.js` `drawMathText` via `plateText`, `paintStencil`, kit `say()`, and `story-kit.js`) render `$...$` seamlessly. Never put `$...$` inside IDs, lookup keys, `check()` comparisons, or `SOLUTIONS`/`MISSES`; double backslashes in JS/JSON string literals (`\\frac`, `\\ce`).
- **Tabletop as the answer:** Constructed on the table with 2D/3D Off parity, not MCQs (unless reading-only). Every drag has a two-tap twin. A single pick among plain-text cards (a prediction, a reason) is given from the choice bar over Submit (`src/learn/table/choice.js`), never by dragging a card into a slot; `verify:choice` holds it.
- **Predict first, test second:** Commit hypothesis before revealing instruments (`commit-gate.js`); predictions are never graded.
- **Hints & rewards:** 3 one-sentence hint rungs (where to look → what to compare → how to reason; never the answer). Reward card (≤40 words) confirms what was seen; never introduces new concepts. Under the reward card sits at most one explainer: a 3D model (`reward.model`), an animation (`reward.anim`), or a math explainer (`reward.math`, `src/ui/math-explainer.js`: a Find line, an optional symbol key, then 2–7 steps revealed one per click, each one LaTeX line plus one plain sentence of what was done and why). A briefing worked case (`briefing.worked`) uses the same format on a neighbouring case, never the stage's own numbers; a stage with one also gets `reward.math` on its own numbers. `verify:mathx` holds it.
- **Trials, not combat:** Misses are "missed trials" with reasons. Foes are dispersed, never killed; only bosses fight, in real time, after a phase is solved and recorded. The chemistry is never timed and an assault never costs a solved phase.

## Hard Engineering Rules

- **Learn track pays no XP:** `src/learn/` never calls `session.addXp`, `api.gradeStage`, or `api.completeQuest`. Practice gates nothing and pays no XP.
- **Persistence & guest mode:** Google Sheets is master; `localStorage` is cache (`src/shared/statemerge.js`). Sync failures throw `BACKEND_BUSY` without logging out. Use `session.startGuest()` for local/automated checks.
- **Physical honesty & 2D/3D parity:** Flat things (spectra, graphs, Lewis/skeletal notation) stay flat; spatial concepts (orbitals, lattices, molecules) use 3D at 3D On and fall back cleanly in `.learn-quest-2d` at 3D Off. What is drawn is what is graded.
- **3D & performance:** No physical overlaps (`tools/lib/overlap.mjs`, 0.06 m tolerance). Pointer lock in walkable 3D worlds (ship, Learn worlds); never lock pointer on Learn benches, fights, or overlays. Clustered lighting (`ClusteredLighting`, `src/three/lamp-pool.js`) on the desktop WebGPU tier (`tierAtLeast("T4") && isWebGPUTier(renderer)`); fixed pooled `PointLight`s only on WebGL 2 and phones. Merge static props; keep shadows resting when idle (`shadow-pace.js`); no `backdrop-filter` over live canvas; DPR capped 1.5; warm worlds/crews before first frame.
- **First load:** worlds and screens load on demand (`stage.loadWorld`, `WORLD_MODULES`; router `screen()`); only the star map and voyage HUD ship in the first script. `verify:split` holds it. Measure with `node tools/perf-load.mjs --build`.
- **One shader a material, one resolution a visit:** a first visit waits about as long as it has different shaders (13 a second). Near and far copies meet at a hard edge round the player (`src/three/ring.js`), never mixed or faded, and the voyage draws through the post effects' pass (`PostEffects.through`). A desktop's resolution changes only behind a loading plate. What is out of sight gives its pictures back (`stowShip`, the crew's `dressNear`). `verify:appear`, `verify:residency` and `verify:pacing` hold it; `node tools/perf-shaders.mjs <world>` times a first flight.
- **WebGPU smoothness:** No frame waits for a shader: the stage renderer goes through `installSmoothDraws` (`gpu/renderer.js`) and new scenes are pre-built with `warmCompile`. TRAA + GTAO stay on at desktop WebGPU; make them cheaper, never switch them off (one exception, the owner's choice: the laboratory benches, `scene.userData.crisp`, drawn with four samples a pixel because TRAA blurs clear glass). Only the stage owns a WebGPU device (viewers use `createRendererNow`). `verify:shaders` holds all three.
- **Chamber sites:** a stage names its molecules in SMILES and everything else is worked out from them; never script a product or a shape. Most stages are practice: each idea is worked at least three times on different molecules, never the same one twice. Big names (enolate, carbocation, ketone) are taught, up to three a section (`BIG_NAMES`); single molecules are drawn and rarely named (`tools/lib/site-rules.mjs`). In a site's text and practice, describe a molecule or a piece of one with `$\\smiles{CC(=O)C}$` or `$\\smiles{*C(=O)O*}$`, which shows as a small drawing in the line (`src/ui/molecule-text.js`). `verify:chamber` plays every stage, `verify:sites` opens and saves a site.

## Keeping the 3D Off pixel game in step

At 3D Off the ship, star map, and Learn worlds are a pixel game (Erebus has a map too, unused while no side quest is open) (`src/pixel/`, details in `docs/engineering/engine-and-worlds.md`). Its maps are baked from the 3D code, so **every change to the 3D game must be carried over in the same change**:

- **Any edit to a world, the ship or Erebus under `src/three/`** (layout, props, terrain, materials, `world-data/*.json`, a bench's position): re-bake with `node tools/gen-pixel-maps.mjs <key>` (all places: no key; `--png` writes previews to `tools/pixel-previews/` to look at). Keys are in `src/pixel/places.js`. Commit the changed `src/pixel/maps/*.json`.
- **Walking speed:** the 3D walk (`fps-controls.js`) and the pixel walks (`ship-deck.js`, `world-walk.js`) move together; `verify:pixel` holds both speeds.
- **Thornmere's tracks, gates and ATV:** both games read `src/three/thornmere/map-plan.js`; a new region or a moved track needs only a re-bake.
- **New Learn world:** add it to `PLACES` in `src/pixel/places.js` (`worldId`, `module`, `className`, `sources`), bake it, and make sure its name only uses letters in `src/pixel/font.js`. Benches, the boss arena, the landing pad, the crew and the planet's look are read from the world's own data; nothing else needs listing.
- **New or moved bench, crew member, post or lead:** nothing to add by hand. Re-bake if the 3D layout moved, then run the check below; it fails if a bench or crew spot can't be walked to or a crew route has no path.
- **New or moved ship terminal:** update `STATIONS` in `src/pixel/ship-deck.js` (spot, route, prompt label and the short name drawn on the deck) to match `interactiveTerminals` in `src/three/ship.js`, then re-bake `ship`.
- **New screen that has a 3D view:** give it a pixel counterpart when `!tierManager.is3D()`, and add its route to the redraw list in `src/main.js` if it should switch live when 3D is toggled. Plain DOM screens need nothing: `body.pixel-mode` restyles them through `src/styles/pixel.css`.
- **Check:** `npm run verify:pixel` (part of `npm run verify`). It fails when a map is older than any `src/three/` file it is baked from, and names the re-bake command.

## Keeping the briefing films in step

Each world's briefing is a video filmed on that world's 3D code, so it goes out of date when the world changes. Full guide: `tools/briefing-films/README.md`.
- **When a world is finished changing:** run `node tools/briefing-films/make.mjs --stale` (needs Blender and ffmpeg; about 15 minutes a film, in the background), check them (`python3 tools/briefing-films/check-film.py <id>` writes a contact sheet and lists sudden jumps), and commit `public/briefings/`. Not after every edit.
- **To change a shot:** edit `tools/briefing-films/films/<id>.py`, look at `--stills` first, then make the film. Editing only the story's words needs no new film.
- **Page loops:** the top of Learn and Practice and Vess's portrait are videos at 3D On (`public/loops/`, `src/ui/loop-video.js`, listed in `src/ui/loops.json`, made by `node tools/briefing-films/make-loops.mjs <id>`) and pixel scenes at 3D Off (`src/pixel/page-scenes.js`, `vess-portrait.js`). `pageHeader` takes a `scene` and a `loop`, never a still; `verify:media` and `verify:films` hold it.
- **New world:** add it to `src/ui/cutscene/films.json` and write its `films/<id>.py`.
- **Not made yet:** a film marked `"toMake": true` in `films.json` (none now) shows as a text card; `verify:films` says so on every run.
- **The reel:** the film under the README's title, on `/about` and on the Info page is cut from these films, one scene a world: `node tools/landing-media/make-reel.mjs` after a film it uses is remade. It also writes the moving picture GitHub shows (`docs/media/landing-reel.webp`).
- **Check:** `npm run verify:films` (part of `npm run verify`) fails on a missing film, a wrong length or an edited shot file, and warns when a world, or the ship in the film, has changed since it was filmed.

## Aesthetic — "SCOURED PLATE"

- **Look:** Obsidian/titanium (`--plate-000...600`), warm filament light, amber as signal only, Quantico (JetBrains Mono fallback), 1px bezel seams.
- **Banned:** Neon/LED blooms (`box-shadow: 0 0 20px` except true indicator lamps), cyan, glassmorphism, candy gradients, rounded corners (except `--radius-full`), emoji in markup, fake status indicators, feature-card grids.
- **Copy:** No marketing or promotional text; only necessary labels, rules, errors, instruction, and debriefs.

## Commands & Hygiene

- `npm run dev` — Local Vite dev server (`:3000`) with API proxy.
- `npm run build` — Production build into `dist/`.
- `npm run verify` — Full verification suite (`tools/verify-all.mjs`) + build.
- **Testing:** Do not test in the browser unless the user asks (`playtest-review` counts); verify via `npm run verify` and `npm run build`. Dev helper: `window.__lqStage(n)` opens stage `n` of an open bench.
- **Looking at every other page:** `node tools/page-shots.mjs <outdir> [page ...]` screenshots each page that is not a bench at 3D On and Off, laptop and both phone holds (same dev server), and lists cut-off text, overlaps and anything off the glass. `DETECT=1` also runs the Impeccable checker on the drawn page. `MODES`, `VIEWS` and `DEPTH` narrow it; the header has the options.
- **Words on the benches:** `npm run verify:words` fails when any stage's table prints words over words, squashes them or runs them off the glass. Fit a line into a space with `fillFit`/`fitText` (`src/learn/engine/plates.js`), never `fillText`'s own max width.
- **Looking at benches:** `node tools/bench-shots.mjs <outdir> unit09/q1-handover[:1,3] | --world unit09 | --all` screenshots benches stage by stage in a headless browser (dev server on `:3013`, the `avalon-nohmr` launch entry); `python3 tools/bench-sheet.py sheet.png <outdir>/*.png` makes a contact sheet. Header of each file has the options. Phones: `VIEW=390x844` or `844x390` with `bench-shots`, and `node tools/phone-fit.mjs unit09/q1-handover` measures that nothing covers the table or runs off the glass, both ways up (`src/styles/mobile-bench.css`).
- **Retire by archiving:** Never delete functional code, docs, or checks; move to `archive/<date>/` or `docs/archive/<date>/` and disconnect live wiring. The large finished parts (the worlds before their photographs, old plans) are off the repository, in `/Volumes/hard-drive/Builds/avalon-archive/` with the same paths inside. Feedback notes and their screenshots stay in `docs/` on this Mac, untracked.

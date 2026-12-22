# Retired in the Verdigris playtest pass (2026-12-21)

- `src/learn/table/kits/ph-react.js` (reaction close-up) and `src/learn/table/kits/ph-hydro.js` (hydrolysis close-up): second and
  third windows that followed the mixing flask of `q5-salts` stages 1, 3 and 4. The same flask was shown three times with molecules too
  small to read. The mixing flask (`ph-mix.js`) now holds the reaction itself, atom by atom, in its one window, and what the leftover
  ion does to water is the reward animation (`acetate-water`, `ammonium-water` in `src/ui/verdigris-anims.js`). Nothing imports them.
- `src/learn/table/kits/ph-titr.js`, `ph-ind.js`, `pot-indlens.js` (old titration bench, indicator dial and indicator lens): replaced by
  `pot-titrate.js`, where the burette is held to pour, the flask's window shows each H⁺ handed over, and the indicator is a dye in the flask.
- `src/learn/table/kits/ph-buffer.js`, `ph-solid.js`, `ph-strip.js` (old versions): windows of 100 to 200 dots. The live `ph-mix.js` and the new
  `ph-solid.js` show a few labelled molecules reacting one at a time.
- `src/ui/story-scenes-verdigris-titrate.js`, `-buffer.js`, `-capacity.js` and `src/ui/story-scenes-kettle-q7.js`: debrief scenes of the same dots
  and captions. The debriefs now replay the reward animations of their own quest (`src/ui/verdigris-flask-anims.js`).
- `tools/lib/*-checks.mjs`: the checks of those benches. New ones with the same names check the new benches.

# Retired when Teeter's great works were built (2026-12-21)

- `src/three/teeter/plant.js`: the whole file as it stood. Its box-beam pumps, flat-roofed spring house, three-rock drying floor, and the far
  graduation tower and cistern house (both floated over the drawn hill) are replaced by the live `plant.js`, `thornworks.js`, `cascade.js`,
  `dressing.js` and `valley.js` in `src/three/teeter/`. Nothing imports this copy.

# Retired in the Cinder Halo playtest (2026-12-21)

- `src/ui/story-scenes-cinderhalo.js`: the seven debrief painters with captions and readings drawn inside the pictures. The debriefs now
  replay the reward animations of their own quest (`src/ui/cinderhalo-anims.js`).

# Retired when Thornmere was planned as seven sites (2026-12-21)

- `thornmere-quests/`: the six old benches, the Carapace, their kits, scenes, question bank, glossary, checks and teaching notes, at their
  original paths. Thornmere's world stays live, and its six rooms are now the stations of the first new site. `src/learn/table/kits/thorn-draw.js`
  and `src/learn/engine/thorndata.js` were not moved, because Cinder Halo uses them. `as-it-stood/` holds shared files as they were before the
  old quests were taken out of them. The new plan is `docs/plans/thornmere-mega-world.md`.

# Retired: the Charge Gardens of Erebus (2026-12-21)

- `erebus-quest/`: Quest 1's game (`src/quest3d/`), its screen, story, pylon map, arrow and orbit controls, styles and three checks, at their
  original paths. `as-it-stood/` holds the shared files as they were with the quest wired in. Two notes for whoever brings it back:
  `showCompletionModal` in `src/screens/quest.js` uses a variable `item` that is never declared, and the copies in `as-it-stood/src/router.js`
  and `src/story/saga.js` already carry the first Thornmere edits.
- Still live, for a future side quest: Erebus's world (`src/three/world.js`, `src/three/erebus/`), its baked light and pixel map, its briefing in
  `saga.js` and its cutscene. No route leads there.
- Unchanged: the server and the proxy (`apps-script/`, `api/`) with Quest 1's stage data, so XP, levels, items and badges already earned stay.
  A player who found the triangle mark, a campaign badge or a campaign term still sees it; nobody new can earn them.


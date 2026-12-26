# Retired when the briefings became films (2026-12-22)

- `src/ui/cutscene/`: the painters that drew the campaign opening and every world's arrival live on a 2D canvas (skies, props, figures and each
  world's shots), with the `index.js` that put them together. The briefings are now videos in `public/briefings/`, filmed in Blender on the
  game's own 3D worlds by `tools/briefing-films/` (its `README.md` says how to remake one). The live `src/ui/cutscene/index.js` only pairs a
  film's shots with the story's lines.
- `src/ui/cutscene-player.js`: the player as it was, painting to a canvas. The live one plays the video with the same keys and subtitles.
- `tools/verify-story-cutscenes.mjs.txt`: section 10 of `tools/verify-story.mjs` as it was, which painted every frame against a stub canvas.

Nothing imports these copies.

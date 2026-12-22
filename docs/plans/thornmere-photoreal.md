# Thornmere, photoreal: plan and record

Asked for 2026-12-22: "Make Thornmere completely photorealistic. Don't worry about rendering limits as you build; at the very end, optimize the rendering."
Worked in a worktree of its own (`.claude/worktrees/thornmere-photoreal`, branch `thornmere-photoreal`). A session that is cut off resumes here.

**What the owner decided**

| Question | Decision |
| --- | --- |
| Other session building the tar works (`works/`, `grain.js`) | Work in a separate copy; bring its finished files in at the end, dress them, merge back when the owner says so |
| Looking at it | Short headless stills are allowed (`node tools/world-stills.mjs`). The owner does the playtest |
| Scans | CC0 from Poly Haven, about 40 MB shipped, fetched only when Thornmere is entered at 3D On |
| Look | Just after rain: bright broken overcast, soft sun, wet black mud, puddles, moss and ferns, mist on the tar, clear reflections, shade readable |

Kept as they are: the walk, the doors, the benches, the plan files, 3D Off.

**What made it look like a game** (stills of 2026-12-22)

1. One cracked-mud photo at one scale over all the ground, pale and dry beside a lake of tar.
2. Stumps corrugated like card; standing trees are plain tapered cylinders with a ball of leaves; the giant is a pole with six cones.
3. The tar reflects the sky and nothing else.
4. Nothing small: no plants, litter, roots, stones.
5. A painted sky, and a hard line where the tar meets it.
6. Rooms lit from nowhere, with bare walls.

**Steps**

- [x] Baseline stills and costs, still tool with its own server
- [x] Assets: pick, fetch, cut down, licence record
- [x] Sky and light: photographed sky, sun and fog matched to it
- [x] Ground: wet mud, litter, moss, puddles, shore
- [x] Tar: reflections, skin, floating litter, mist
- [x] Wood: bark, stumps, dead trees, living giants, far tree line
- [x] Undergrowth and debris
- [x] Rooms, pad, ATV, gate, tracks, Channels
- [x] The tar works brought in and dressed
- [x] Optimize; measure against the baseline
- [x] Bakes, pixel map, docs, checks (one failure left, see Open)
- [ ] Merge back: waits for the owner

## Measured (2026-12-22, this Mac, desktop WebGPU)

The player turns once round where they stand, in six seconds. "Before" is the world this branch started from.

| Place | Screen | Before | Now |
| --- | --- | --- | --- |
| Gate | 1600 x 900 | 360 frames, 95% under 18.6 ms | 360, 21.0 ms |
| Shore of site 1 | 1600 x 900 | 354, 23.7 ms | 351, 24.3 ms |
| Landing pad | 1600 x 900 | 359, 18.6 ms | 359, 20.7 ms |
| Gate | 2592 x 1500 | 344, 26.4 ms | 356, 22.3 ms |
| Shore of site 1 | 2592 x 1500 | 352, 22.4 ms | 344, 27.0 ms |

The frame rate is held, but there is less to spare: on the GPU's own clock a frame at 1600 x 900 is about 14 ms at the gate and 16.5 at the shore, against 11.6 and 13.4
before, and the script's share is 4 to 7 ms against 2 to 5. A view draws 230 to 490 objects and 1.0 to 2.4 million triangles, against 200 to 390 and 0.5 to 0.95 million: over the
owner's limit of 260 and 600k (213 and 307k in a region), which was set before this look was asked for. A slower computer than this one has not been tried.

How to measure again: `node tools/world-stills.mjs <dir> gate shore --ms` (frames while turning), `--passes` (GPU time of each pass), `--cost` (frames back to back).

**What the optimizing took out:** instances out of view, detail in far trees and grass, half the ground's texture readings, every second drawing of the
tar's reflection, and from the reflection whatever would be a few dots in it. First working version: up to 677 draws and 6.2 million triangles a view.

**Phones and browsers without WebGPU** get the ground, sky, trees and rooms, but no reflections in the tar, no plants or stones, no tree shadows, and full trees only within
35 m. From the spawn: 238 draws and 734k triangles (313 and 571k before the pass). Seen in phone-sized stills; not tried on a real phone.

## Open

- `verify:thornmere` (cost) fails on the triangle limits: 806k in the swamp (limit 600k) and 501k in the Channels (limit 307k). Draws are within them. The owner decides:
  raise the limits, or thin the forest. The limits in `tools/lib/thornmere/country-checks.mjs` were left alone.
- `verify:docs` and `verify:design` fail in this worktree for reasons outside it: `PRODUCT.md`'s counts (already corrected in the main copy), and files git does not track.
- Not merged into `3d`: waits for the owner.

# Clean-up checklist (2026-12-28)

Carried out on 2026-12-28. An `x` marks what is done; the notes below cover the rest.

- **Delete** items are in `to-delete/`, and **archive** items in `avalon-archive/`, both in the project folder and ignored by git. Files keep their old paths inside.
- References to archived files read `/Volumes/hard-drive/Builds/avalon-archive/<old path>`.
- **B1 to B7** (feedback) were not archived: they are where they were, and git no longer tracks them. So is `erebus-feedback.md` with its pictures, from B9.
- **A4 and D9** wait until the "Learn worlds performance optimization" session is finished.
- **B12, C6 and C7** are kept, as suggested. **D5** is kept because it was left to you.
- **F2**: the six branches were already gone from GitHub; only this Mac's records of them were left, and those are cleared.
- **F3** is not done.

## A. Large files that only take up space on this Mac (git ignores them): about 5.3 GB

| | # | What | Size | Suggested | Why |
|---|---|---|---|---|---|
| [x] | A1 | `tools/briefing-films/.work/glb/` | 2.8 GB | Delete | Exports of the worlds used to make the briefing films. The films' README says this folder can be deleted at any time; the next film exports again (slower the first time). |
| [x] | A2 | `tools/briefing-films/.work/frames/`, `stills/`, `sheets/`, `probe.mjs` | 1.5 GB | Delete | Single frames of films that are already finished and in `public/briefings/`, and a small screenshot script. |
| [x] | A3 | `.claude/vite-cache*` (24 folders) | 265 MB | Delete | Leftover dev-server caches from headless screenshot runs. They are made again when needed. |
| [ ] | A4 | `avalon-perf-dist` in the Mac's temporary folder | 764 MB | Delete, once the "Learn worlds performance optimization" session is finished | That session's test build. |
| [x] | A5 | `.DS_Store` files | tiny | Delete | Made by Finder; git already ignores them. |

## B. Tracked files to archive: about 1.4 GB

These are why the repository is so large. No code reads them.

| | # | What | Size | Suggested | Why |
|---|---|---|---|---|---|
| [x] | B1 | `docs/archive/2026-12-09/feedback/` | 1,025 MB | Untracked, not archived | Your feedback notes from November to 10 December, with 423 screenshots. Finished. |
| [x] | B2 | `docs/archive/2026-12-14/feedback-12-10-3/` | 112 MB | Untracked, not archived | One feedback round, 54 screenshots. |
| [x] | B3 | `docs/archive/2026-12-27/feedback-12-27/` | 29 MB | Untracked, not archived | One feedback round, 12 screenshots. |
| [x] | B4 | `docs/archive/2026-12-10/feedback-12-10-2/` | 21 MB | Untracked, not archived | One feedback round, 9 screenshots. |
| [x] | B5 | `docs/images/image*.png` | 86 MB | Untracked, not archived | 44 screenshots (`image.png` included), shown by `feedback-12-15.md` and `feedback-12-16.md`. |
| [x] | B6 | `docs/image.png`, `docs/image-1.png` to `image-15.png` | 33 MB | Untracked, not archived | Screenshots shown by `feedback-12-27-2.md` and `feedback-12-27-3.md`. |
| [x] | B7 | `docs/feedback-*.md` (9 files) | 0.1 MB | Untracked, not archived | The notes that go with B5 and B6, and the December playtests. I did not check whether every point in them was fixed. |
| [x] | B8 | `docs/images/realism-*/` and `shimmer-before-after.png` | 19 MB | Archive | Before and after pictures of the realism passes. Only archived plans mention them. |
| [x] | B9 | `docs/archive/2026-12-09/plans/` | 9 MB | Archive | Old plans. **`CLAUDE.md` links to `world-plans.md` in here**, so I would keep that file and archive the rest. |
| [x] | B10 | `docs/ap-chemistry-course-and-exam-description.pdf` | 8 MB | Archive | The College Board's own PDF, free on their site. It is their copyright, which is another reason to keep it out of the repository. |
| [x] | B11 | `archive/2026-12-23`, `2026-12-26`, `2026-12-27` | 43 MB | Archive | The worlds as they were before the photographs, and unused artwork. Some code comments name these folders as history; nothing loads them. |
| [ ] | B12 | All the other folders in `archive/` | 8 MB | Keep, or archive with B11 | Old code, small. `2026-12-28` in here is from today: the boss bodies that were just replaced. Many comments point here for "how it was before". |

## C. Tracked files to untrack or delete: small

| | # | What | Size | Suggested | Why |
|---|---|---|---|---|---|
| [x] | C1 | `.nanocoder/tasks.json` | 1 KB | Delete | Another coding tool's to-do list from September. |
| [x] | C2 | `scratch/check_dom.mjs`, `run_test.mjs`, `test_frame_dom.mjs` | 4 KB | Delete | One-off tests from October. |
| [x] | C3 | `scratch/prompt-audit/` | 60 KB | Archive | A review of Claude's instruction files (26 December) with a proposed patch. Look at it first if you have not yet. |
| [x] | C4 | `.impeccable/design.json` | 40 KB | Untrack | Made by the Impeccable tool. The rest of its folder is already ignored. |
| [x] | C5 | `docs/plans/bench-cleanup-unit*.md` (13 files) | 148 KB | Archive | Logs of the finished text clean-up. |
| [ ] | C6 | `docs/plans/*-grand-works.md`, `tallow-structures.md` (6 files) | 26 KB | Keep for now | `verdigris-grand-works.md` still has a "Not done" section. |
| [ ] | C7 | `docs/teaching-pass/*-why-audit.md` (11 files) and the world notes beside them | 0.2 MB | Keep | Finished, but 44 files of code and checks point to them as the reason a bench works the way it does. |

## D. Unused code

| | # | What | Size | Suggested | Why |
|---|---|---|---|---|---|
| [x] | D1 | `src/three/materials/teeter-textures.js`, `lanternfall-textures.js`, `brinewire-textures.js` | 30 KB | Archive in `archive/` | They drew textures before the photographs replaced them. Nothing imports them. |
| [x] | D2 | `src/three/materials/sheet-profile.js` | 4 KB | Archive in `archive/` | Nothing imports it. Three comments and `engine-and-worlds.md` still mention it; I would correct them. |
| [x] | D3 | `src/ui/cinematic.js` | 4 KB | Archive in `archive/` | A pixel-art film player that nothing opens. |
| [x] | D4 | `dressWorld()` in `src/three/materials/texture-pack.js` | 1 KB | Delete | No world calls it any more. `engine-and-worlds.md` mentions it twice; I would correct that. |
| [ ] | D5 | `src/progression/watch.js`, `contracts.js`, `marks.js` | 10 KB | Your call | Weekly streaks, weekly contracts and stage marks. Only a check uses them: a feature that was never connected. Keep them if you still plan to add it. |
| [x] | D6 | `tools/tmp-probe-door.mjs`, `tmp-probe-holo.mjs` | 3 KB | Delete | One-off probes for ship fixes. |
| [x] | D7 | `tools/density/` | 4 KB | Archive in `archive/` | A Python experiment from September that nothing uses. |
| [x] | D8 | `tools/test-calculator.mjs` | 3 KB | Keep, and add it to `npm run verify` | A real test of the calculator (51 checks, all passing) that nothing runs. |
| [ ] | D9 | `tools/_*.mjs` (11 files, not in git) | 25 KB | Delete, once the "Learn worlds performance optimization" session is finished | That session's temporary probes. |

## E. Pictures in `public/` that the game never loads: 8 MB

The build already leaves these out, so this only tidies the repository.

| | # | What | Size | Suggested | Why |
|---|---|---|---|---|---|
| [x] | E1 | `public/art/durasteel_plate.jpg` | 0.8 MB | Delete | Only a comment mentions it. |
| [x] | E2 | In `public/textures/`: `thornmere/ground_*`, `thornmere/real/mossbark_nor` and `_arm`, `lodestone/real/slab_*`, `ligar/real/moss_n` and `mud_*`, `mirrowen/real/forms_*` and `snow_c`, `brinewire/real/mud_n`, with their `small/` copies | 5 MB | Delete | No world asks for them. |
| [x] | E3 | `public/textures/lodestone/face_*`, `floor_*`, `rust_*` and `public/textures/cinderhalo/concrete_*` | 2 MB | Move to `tools/briefing-films/pictures/` | Only the briefing films use `face`, `rust` and `concrete`, and the film scripts already look in that folder first. Nothing uses `floor`. |

## F. Git itself: `.git` is 2.2 GB

| | # | What | Suggested | Why |
|---|---|---|---|---|
| [x] | F1 | 18 local branches: `leads/core`, `site/*`, `world/*` | Delete | All their work is already in `3d`. |
| [x] | F2 | 6 branches on GitHub: `claude/*` | Delete | All their work is already in `3d`. This changes the repository on GitHub. |
| [ ] | F3 | Rewrite the history without the screenshots in section B | Only if the download size bothers you | **Removing files does not make `.git` smaller; only this does** (by about 1.3 GB). It changes every commit's id, needs a force push, and every other copy must be cloned again. I would do it last, on its own, after a full backup. |

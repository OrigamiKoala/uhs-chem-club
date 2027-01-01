# Briefing films

The videos that play before a world and at the start of the campaign. Every frame is rendered by code: Blender opens the
game's own 3D world, puts the lander, the crew and a few built props in it, and films four shots. Nothing is drawn by
hand and no outside service is used, so a film can be made again whenever its world changes.

## When a world has changed

```bash
node tools/briefing-films/make.mjs --stale
```

This remakes every film whose world, ship, shot file or shot lengths changed since it was filmed, and leaves the rest alone.
One film takes about 40 minutes on an M2, so all sixteen take a night. `npm run verify:films` lists which films are out of date without making them.
It only warns about a changed world or ship, because a film is best made once the world is finished; `node tools/verify-films.mjs --strict` fails on it.

"Changed" means the world's shape: the fingerprint of its static triangles that the light bake keeps in
`public/lightmaps/<world>/manifest.json`. A retuned colour or texture does not count. The ships are the game's two: the Avalon
(`src/three/ship-exterior.js`) and its survey lander (`src/three/erebus/lander.js`); any edit to one marks the films it flies in.
To remake for a colour, name the
film and add `--fresh-world`:

```bash
node tools/briefing-films/make.mjs unit07 --fresh-world
```

Then check the film. This writes a contact sheet to look at, lists frames where the picture jumps, and fails a film that
flashes too often to be safe for people with epilepsy (needs Python with `numpy`):

```bash
python3 tools/briefing-films/check-film.py unit07
```

Lightning, sparks and somebody crossing the lens are listed too, and are fine. Shots stand at fixed spots, so a building moved into one will be filmed from the inside. If that
happened, follow "Changing a shot". To find out before filming, stand in every shot of a film with the checker. It lists people off the ground,
a camera up against something, and faces hidden behind something, and writes down where each camera stood:

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/briefing-films/check-scene.py -- unit07
```

It reads the last export in `.work/glb`, and it cannot tell a kneeling pose from a mistake, so look at a still before moving anybody.

## What you need

- Blender 5.0 or later. `BLENDER=<path>` if it is not in `/Applications`.
- `ffmpeg` (`brew install ffmpeg`).
- About 10 GB free (the exported worlds with their painted pictures take most of it). Make one film at a time on a Mac with 16 GB of memory: two at once spill onto the disk, and when that fills up the render stops (run the same command again to carry on).
- Work files go to `tools/briefing-films/.work`, which git ignores; delete it whenever you like. `WORK=<dir>` moves it.

## Changing a shot

1. Open `films/<id>.py`. Each shot is a function: it builds the set once and returns `update(t)`, which places everything
   for the moment `t` seconds into the shot. `SHOTS` at the bottom gives the order.
2. Look before filming. This writes two frames of shot 3 to `.work/stills/unit07/`, in under a minute:

```bash
node tools/briefing-films/make.mjs unit07 --stills 1,3 --shots 3
```

3. Film it. `--keep` leaves the frames on disk, so the next `--shots 3` renders only that shot:

```bash
node tools/briefing-films/make.mjs unit07 --keep
```

Ctrl-C is safe: the same command carries on from the last finished frame.

Shot lengths, and which line is said over which shot, are in `src/ui/cutscene/films.json`. The lines themselves come from
`src/story/saga.js`; changing the words needs no new film.

## A film for a new world

1. Add the world to `films.json`: its place name, its world id and its shots. The first shot says `"arrival"` and the last `"objective"`.
2. Write `films/<id>.py`. Copy the film of a world with similar light: `unit08` (day), `unit06` (evening), `unit14` (night), `unit09` (storm).
3. Look at stills, then make the film.

Until it is made, give its entry in `films.json` `"toMake": true`: the game shows the briefing as a text card, and `verify:films` says so on every run.
None is waiting.

## Page loops

The short silent videos at the top of Learn and Practice, and Vess's portrait in every dialogue, are rendered the same way.
They show at 3D On; at 3D Off a pixel scene from `src/pixel/` stands in the same place.

| Loop | Shot file | Where |
|------|-----------|-------|
| `learn` | `loops/learn.py` | Top of Learn and of its star map |
| `practice` | `loops/practice.py` (Cycles, for the glass) | Top of Practice |
| `vess-talk`, `vess-idle` | `loops/vess.py` | Vess's portrait, speaking and listening |

`src/ui/loops.json` gives each one its shot, size and length. To change one, edit its shot file, look at stills, then render it:

```bash
node tools/briefing-films/make-loops.mjs learn --stills 1,5
```

```bash
node tools/briefing-films/make-loops.mjs learn
```

`--stale` remakes every loop whose shot file, entry or ship changed, and it carries on from the last finished frame after a Ctrl-C.
A loop must end where it began: move things by whole turns over its length, or give it a `join` (seconds of cross-fade).
The first `practice` render on a Mac spends several minutes building its shaders before the first frame.

Vess's pixel portrait (`src/pixel/vess-portrait.js`) is made from the same figure by `python3 tools/briefing-films/pixel-vess.py`. Run it again if Vess's
face, clothes or headset change in `loops/vess.py`.

## How it fits together

| File | What it does |
|------|--------------|
| `make.mjs` | The one command: export, render, encode, poster, stamp. Options are listed at its top. |
| `export-worlds.mjs` | Opens the game in a headless browser and saves a world, the lander and the freighter as `.glb`. Starts a dev server if none is running. |
| `looks.js` | Carries the world's surfaces across: the photographs its shader patches lay down, and pictures of the surfaces a shader paints, finest near the cameras. |
| `cameras.json` | Where every shot's camera stands, for `looks.js`. Written by `render.py` and `check-scene.py`; run one of them after moving a shot. |
| `pictures/` | Photographs only the films' own props use. |
| `check-scene.py` | Stands in every shot without filming it and lists what a changed world has broken. |
| `render.py` | Runs inside Blender. Renders the frames that are not on disk yet. |
| `kit.py` | The studio: loading a world and weathering its materials, sky, fog, steam, water, lamps, lens, people. |
| `props.py` | Things more than one film uses: lander touching down, lantern, crate, lightning, searchlight, pylon, rippling pool. |
| `films/<id>.py` | The four shots of one film. |
| `make-loops.mjs`, `render-loop.py`, `loops/` | The page loops: the command, the part that runs in Blender, and the shots. Finished ones go to `public/loops/`. |
| `pixel-vess.py` | Brings Vess's portrait down to pixels for 3D Off. |
| `check-film.py` | Looks over a finished film: contact sheet, sudden jumps, flashes. |
| `stamp.mjs` | What each film and loop was made from, kept in `public/briefings/films.lock.json` and `public/loops/loops.lock.json`. |
| `../verify-films.mjs` | The check. |

The game plays them with `src/ui/cutscene-player.js`, which holds on the last frame of a shot until the player has read the line.

## Things learned the hard way

- Positions are the game's own: metres, y up, heading 0 looks along +z and 90 along +x. Read a spot off the world's
  `src/three/world-data/<world>.json` or its layout code.
- Use `k.ground_at(x, z, top, 'ground')` for the height people stand at. Without `'ground'` it may find a roof or a lamp.
- `k.hide('name')` takes away part of a world by name, and `k.clear(x, z, r)` takes away loose props such as a parked vehicle.
  `k.cut(x, z, r, y)` takes away what stands above height `y`, even part of a larger mesh, such as a pole where the lander sets down.
- A picture must depend on `t` alone. Use `wob(t, seed)` or a seeded generator, never `random()`; frames are rendered out of order.
- Reflections only show what is in the picture. For a face in a mirror, stand a second, mirrored figure behind dark glass (`unit03`, shot 4).
- Thick steam shades itself to black. Give `plume` an `amb` (0.1 to 0.9), which stands in for light scattered inside it.
- A thin jet or breath needs `k.fine(end)`, and no large `k.fog` in the same shot, or it is lost in the haze.
- Grain comes from soft shadows and reflections with too few rays, not from the encode. `kit.py` uses 16 samples and 4 shadow rays. Stills made with fewer
  show speckle on water and wet ground that the film does not have: judge grain at full size. Other causes, none of which more samples cure:
  dirt or relief finer than a pixel (`_weather` coarsens both with distance and leaves glass flat), light slipping through a thin wall (16 shadow steps),
  clear glass casting a shadow (turn `visible_shadow` off), and a tiny lamp far too bright seen through glass (keep its glow under about 10).
- A patch that still twinkles is one of two things. Glints smaller than a pixel, on wet gravel or thin sunlit rails: `k.calm('name', rough=0.7, relief=0.3)`.
  Or wide see-through water, which Blender draws as random dots: `k.solid('name')`. To tell them apart, render one frame at 16 samples and again at 64:
  dots halve, glints do not. The name is the material's, without its `~number`.
- Haze that shows square blotches needs `k.fine(end, '8', 128)` and thinner, wider steam.
- In a wide fog the whole sky can jump in brightness between two frames, because the sun's shadow in the fog comes and goes.
  `k.even_haze()` lights the fog evenly instead. A still never shows this; `check-film.py` does.
- The game's surfaces are mixed in shaders, which a `.glb` cannot hold. `looks.js` rebuilds the common kind (two photographs at a known size) and has
  the game paint the rest into pictures. The export prints `painted:` for those. A new kind of shader patch that it does not know comes out white: teach
  it to `looks.js`. Thornmere still has its own in `films/unit13.py` (`swamp_ground`, `photo_sky`). What a shader makes glow comes out white too; give it its colour in the shot, as `pour` in `films/unit07.py` does.
- Trees that are pictures turned to the eye (Touchstone's) come out as a list in the world's `.json`. `k.cards(eye, sun, picture)` stands them up again, turned to
  the shot's camera, each with an unseen sheet that gives it a shadow. `k.wear(name, picture)` puts a cut-out plant's photograph back on.
- `k.photo_sky(...)` puts the world's own photographed sky over a shot.
- See-through things cast no shadow: give a flask an unseen solid twin (`visible_camera = False`), as `films/unit15.py` does.
- `SAY=1` before the export names each thing it paints as it starts, which finds a slow one.
- Trees and plants that the game draws only where the player looks are asked for round the spots in `SPOTS`, in `export-worlds.mjs`.
- Limb bends add up down the limb: a thigh at -88 needs its calf at +88 to hang straight.
- A light placed inside a lamp's own mesh is blocked by it. Set the mesh's `visible_shadow = False`.
- Put loose grit down before anything that will move, or it lies on top of it and hangs in the air afterwards.
- Aim for a photograph: sun close to white, shade you can see into, restrained colour. Judge stills on a phone as well.
- No words in the picture. The export leaves the lettering off the world's signs. The place name and the lines are laid over the video by the player.

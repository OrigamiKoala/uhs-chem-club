# The foe forge

Builds the bosses' bodies from photographed scans and bakes them into `public/foes/<id>/`. There are two kinds:

- **Thornmere's eight** stand behind the molecules in the chamber and are baked with their light. The game side is `src/learn/chamber/foe.js` (how it moves), `foe3d.js` (3D On) and `foe2d.js` (3D Off).
- **The thirteen world bosses, and the player's `orb` (what the blasts leave from in a fight: a glowing sphere in turning rings, and never a gun)**, are lit by the world they stand in, so only their own fire is baked. The game side is `src/learn/fight/` (`body3d.js`, `pose.js`, `motion.js`). A body with `WORLD = True` in its script is of this kind.

```bash
python3 -m venv venv && venv/bin/pip install bpy numpy pillow xatlas       # Blender 5 as a module
export WORK=$PWD/tools/foe-forge/.work                                     # scans and work files; ignored by git
python3 -I tools/foe-forge/fetch.py                                        # the CC0 scans and tiles of kit.json, from Poly Haven
cd tools/foe-forge
../../venv/bin/python forge.py look bogwalker --view front                 # a picture, in under a minute (views: front, side, close, left)
../../venv/bin/python forge.py look bogwalker --bare                       # the same with everything it sheds gone: nothing may float
../../venv/bin/python forge.py bake bogwalker --res 2048 --spp 6           # the body the game loads: about ten minutes on two cores
cd ../.. && node tools/foe-forge/stills.mjs bogwalker                      # its pictures for 3D Off; needs the dev server
node tools/foe-forge/sprites.mjs bogwalker                    # its pixel body for the fights at 3D Off; same server
npm run verify:foes && npm run verify:fights
```

| File | What it holds |
| --- | --- |
| `kit.json`, `fetch.py` | The scans and tiles used, and where they come from |
| `kit.py` | Pieces to build with (`scan`, `beam`, `tube`, `sheet`, `hoop`, `rope`, `chain`, `bolt`, `lantern`, `glow`), materials, and `weather`: tar, drips, moss, rust, soot and worn edges |
| `forge.py` | The lights (`KEY`, `RIM`, `FILL`), the sky, the ground, looking and baking |
| `bake.py` | Joins, drops what nobody can see at any phase, unwraps (xatlas), bakes color, normals, roughness, metal and two layers of light, takes out the grain, packs |
| `limbs.py` | What the world bosses are made of: plated limbs, claws, pipes, furnace mouths, gauges, and their metals and stone |
| `bodies/<id>.py` | One body: `NAME`, `build()`, `PARTS` (`{ name: parent }` or `{ name: (parent, pivot) }`), and `SHED` |
| `stills.mjs` | Photographs the finished body in the game's own chamber |
| `sprites.mjs` | Draws every part of a finished body small, for the pixel fights |

## Rules

- **A body is dark and open in its middle.** That is where the molecules hang. Lamps are small, and nothing pale stands behind the center.
- **Every surface is a photograph or stands beside one.** Modelled parts wear Poly Haven tiles laid in metres and are weathered like the scans.
- **What it sheds must be missed.** Four parts, each big enough to see go, none that the rest hangs on. What lies under a part that goes is baked with that part gone, so it is whole and lit when it shows.
- **Lights are written twice**: here and in `foe3d.js` `LIGHTS`. `verify:foes` fails when they differ. Change one and every body has to be baked again.
- A part's name says how it moves (`SWAY` and `LUNGE` in `foe.js`): `lamp`, `hook`, `pail` swing, `limb`, `horn`, `neck` reach, `blade`, `jaw`, `head` close.
- A world boss needs three marks (`weak1`, `weak2`, `muzzle`) on parts it has, and an arm or a front leg on each side: it strikes with those (`pose.js` `handOf`).
- Closed shapes from `kit.mesh` are turned right side out by themselves; an open sheet needs `shut=False`.
- Everything from Poly Haven is CC0. `public/foes/LICENSE.md` lists each scan; add yours.

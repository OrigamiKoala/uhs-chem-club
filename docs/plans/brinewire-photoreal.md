# Brinewire rebuilt: a photographed tidal power barrage

Asked for on 2026-12-26: Brinewire "does not look or feel very impressive": upgrade every structure there is, build many new detailed ones, optimize at
the very end. Ember Reach is left alone; the briefing film is not refilmed. Benches, doors and paths stay where they are.

## The brief

A tidal barrage of the 1930s, built with civic pride and let go. A concrete wall holds a turquoise copper lagoon ten metres over a steel-grey tideway.
On its crest stand a turbine hall under a copper barrel roof, a control tower with a copper dome, a goliath crane with a bronze runner in its slings.
Through its foot four arched tunnels throw white water into the tailrace; pylons as tall as the tower carry the current away over a red and ochre
saltmarsh cut by creeks. No other world has the big wall with water at two heights, the generators, or the high-voltage line.

Light: mid-morning, the sun 34 degrees up in the east-south-east. It lights the tall east face, the ramp and the apron, comes across the road in the
arrival view, and falls through the turbine hall's windows onto the machines.

## What there is

| | Place | Walked | Module (`src/three/brinewire/`) |
|---|---|---|---|
| A | Turbine hall on the deck, z 33 to 61: balcony, stair, floor at 3 m, three generators, one opened with its rotor on the crane | yes | `hall.js` |
| B | Control tower, z -59 to -47: control room at the road's level, shaft to 46 m, copper dome | yes | `tower.js` |
| C | Outfalls: four arched tunnels between cutwaters, white water, spray; a stepped spillway by the south yard | seen | `spillway.js` |
| D | The deck: goliath crane and runner, transformers, busbars, hatches, portals | seen | `deck.js` |
| E | Lagoon pier to a cell platform: cathode racks, hoist, tide tower, barge | yes | `pier.js` |
| F | Dredger at the apron's quay | seen | `dredger.js` |
| G | Pylons, insulators, sagging lines | seen | `lines.js` |
| H | Penstocks and valve house on the north headland, behind the Clamp's ground | seen | `far.js` |
| I | Copper works in ruin on the south headland; the intake tower and its footbridge | seen | `far.js` |
| J | The two gate houses' outsides; the cage | outside rebuilt | `terrain.js` |
| K | The road: rails, a parked locomotive, lamp standards, pilasters and stains on the wall's faces | yes | `road.js` |
| L | The six rooms and their machinery | yes | `stations.js` |
| M | Scanned clutter, marsh plants, gulls | | `clutter.js`, `growth.js` |

Surfaces are photographs (CC0) worn as skins (`skin.js`, `pictures.js`), the land is weathered offline (`tools/scans/prep_brinewire_land.py`), the sky is one
photograph that also lights the world.

## Status, 2026-12-26: finished

Built in the first session: sky (sun at 36 degrees), water, land, all surfaces; the turbine hall, control tower, pier, spillway, deck plant, switchyard, power lines, far country, dredger,
railway; the works in the six rooms and the gallery (`rooms.js`); the six hosts' machinery (`stations.js`); marsh grass and gulls (`growth.js`); draws merged (`build.js` `gather`) and
unseen rooms put away (`brinewire.js` `showRooms`). Fixed scenery casts from the static sun map (`userData.fixed`, `bake/static-set.js`).

Finished in the second:

- [x] **A light version** for phones and for any browser without WebGPU (`lib/lite.js`): fewer faces, larger merges, no mirror. The worst view fell from 801 draws and 2.72M triangles to
  about 400 and 0.95M; the arrival view from 693 and 2.2M to 351 and 0.74M. `verify:lite` holds its walls, floors, lamps and drawn ground to the full version.
- [x] **The shader deleted while linking**: three deleted a program it was still waiting for, then asked after it. Kept until the link reports (`gpu/renderer.js` `keepLinkingPrograms`,
  checked by `verify:pacing`). Six phone loads of six were clean afterwards.
- [x] **Lamps on a phone**: room 5 had almost no lamplight in places, because the pooled lights faded each other out. Fixed in `lamp-pool.js`, for every world.
- [x] **3D Off map**: the lagoon, the tideway, the marsh and the headlands have their own colours (`mapGround`).
- [x] A crew member's post stood inside the new terminal pylon's foot; moved (`npc/crews/brinewire.js`, `electrolysis-10`).
- [x] `engine-and-worlds.md` and the header of `plant.js` describe what stands here now. Seven old texture packs and their script are in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/brinewire-before-photoreal/`.

Frame time on desktop WebGPU at 1600x900 (median, drawing and waiting for the GPU): 14 to 23 ms at walking height, 26 from the air, with two other sessions working the Mac; Verdigris
measured 21 to 23 beside it. On a quiet Mac the first session measured 6 to 12.5, and Verdigris 14.7.

Not done, on purpose: the films are out of date (not to be refilmed). Not tested: no bench was opened, the walk was not played, and no real phone was used (phone figures are from a
phone-sized, WebGL 2 browser on the Mac).

## Last checks (2026-12-26)

`npm run build` passes. Of the 69 `npm run verify` checks, every failure left names only Lodestone or Quicklight, which two other sessions were rebuilding at the time.

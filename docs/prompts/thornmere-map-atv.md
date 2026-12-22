# Prompt: Thornmere's larger map and the ATV

Send to a fresh agent as: **"Follow `docs/prompts/thornmere-map-atv.md` for part `{part}`."**
(`{part}` is `core` first. After the owner has driven it, run one session for each of `s3`, `s4`, `s5`, `s6` and `s7`.)

---

You are turning Thornmere, a walkable 3D swamp in Avalon (a chemistry game for ages 12 to 17), into a large world with seven sites joined by
tracks that the player drives on an ATV. Do your part in one run. Ask what you need to know first; after that, stop only for a decision that
is the owner's.

- **`core`**: the larger ground, the tracks, the gates, the ATV, building regions as the player nears them, the pixel map, and one finished
  region, the Channels of site 2. That region is the example of the standard the other five are built to.
- **`s3` to `s7`**: that site's region, to the standard of the Channels, using what `core` built.

## Why (the owner's words)

> "Thornmere will be a mega world, with 7 separate sites on it […] The seven sites will be different parts of the world, accessible via an ATV."

On the look: "All the sections should have a similar feel, and it should be obvious they are part of the same world, but they also shouldn't be
identical." The owner turned down salt pans because "both Tallow and Teeter are too close", so no region may look like another world either.
Section 2 of the plan lists what all regions share, what changes between them, and what to keep away from. The standing standard for 3D: "3D must look real and specific, not like toy primitives or a recolour of another scene."

## Done means

The owner lands on the pad, gets on the ATV, drives any open track without getting stuck, and arrives in a new part
of the same swamp. With the signs hidden, they could tell from one look that it is Thornmere, and which part of it. They get off and walk to a station. A site that is not open yet has a closed gate that names the site to
finish first. Nothing pops in close by, nothing overlaps, and it stays smooth on a laptop and a phone. At 3D Off the same drive works on the
pixel map.

## Read first, in this order

1. `CLAUDE.md`, whole.
2. `docs/plans/thornmere-mega-world.md`, sections 1 to 3: the regions and what they share, the bosses, what a station is.
3. `src/three/thornmere/site-plan.js` (the one plan the ground, the walk, the layout file and the checks stand on), then `src/three/thornmere.js`
   and `terrain.js`.
4. `docs/engineering/engine-and-worlds.md`: the parts on Thornmere, baked lighting, the first load, and the pixel game. Find them by heading.
5. The `realistic-3d-world` and `threejs-game-optimization` skills, if you have them.

## What stands in the way today

- `stage.js` sets every Learn world's bounds and walk grid to 100 m each way, in several places. Give a world its own `bounds` and read it
  everywhere; the other worlds keep 100.
- The swamp is closed by a chain of colliders along its shore (`shoreColliders`). The tracks need openings in it, and the swamp's walk must not
  change anywhere else.
- The key light's shadow box is 140 m across, and the ground's baked light is one picture for the whole world (`tools/bake-lightmaps.mjs`).
  Stretching either would blur the swamp. Give each region its own.
- The pixel map has 0.5 m cells and is painted whole into one canvas. Four times the ground is sixteen times the picture at the same cell size,
  so plan it by region too.
- All of a world is built at once. Six more regions built that way would stall the arrival.

## The design (`core`)

- **Size.** About 560 m across. Region centers stand about 190 m from the middle, in the directions the plan gives. Each region's ground is about
  120 m across, with six station spots.
- **One plan file.** Extend `site-plan.js`, or give each region a file it reads, so ground, walk, gates, stations and checks still come from one
  declaration. Stations are named `<site id>@<number>`; `src/learn/chamber/stations.js` has the helpers.
- **Regions come and go.** Build a region in small steps before the player can see its detail, and drop it when they are far away. A far
  region is a cheap outline in the haze.
- **Tracks.** One from the pad through the swamp to each region, and one ring joining neighbors. Packed ground with ruts, 5 m wide, with no
  slope the ATV cannot climb. Nothing solid within 1.5 m of the edge.
- **Gates.** A pole across the track where a region begins. It is up when `isQuestOpen` says the site is open. When it is down, the prompt
  names the site to finish first.
- **The ATV.** One vehicle, parked on the pad. Get on and off with the same key or button that uses a bench. About 17 m/s on a track and 9 off
  it. It leans with the ground, turns its front wheels, and throws up bits of pitch and wet moss. The camera sits behind and above, and never
  goes through the ground. It cannot fall over, be damaged or be lost: leaving it far away brings it back to the nearest track. On a phone the
  walking stick drives it. Never lock the pointer.
- **3D Off.** The same tracks, gates and ATV on the pixel map (`src/pixel/world-walk.js`), at matching speeds.
- **Guidance.** The guide arrow points along the track to the next open station, not straight at it.

## Known pitfalls

- A region that is the Mounds again in another color. Change the ground's shape, how open it is, what became of the trees and how the tar behaves.
- A region that looks like another planet. Build it from the swamp's own materials, trees, rooms and lamps (`src/three/thornmere/`), and add only
  what its row in the plan calls for. Keep the sky and the light the same but for small shifts.
- A hard edge between two regions. Blend ground, trees and mist along the track over about 40 m.
- Props that float above or sink into sloping ground, and two surfaces in one plane that flicker.
- A drive with nothing to see. Put something worth looking at in view about every five seconds, and make each region's landmark visible from
  its track.
- An empty large map that is slow anyway. Draw calls and shadows cost more than distance.
- Scenes too dark to read. The owner has raised this before.

## Budgets

Measure before you start and after, with `node tools/perf-worlds.mjs` (see its header). In the swamp and in any region, no more draw calls or
triangles than Thornmere has now plus 15 percent. No single step of building a region over 8 ms. The first script does not grow (`verify:split`).

## Rules

- Do not touch `src/learn/chamber/`, `src/learn/sites/` or another world's files. Other sessions may be working in this checkout. Commit only if
  asked.
- Do not test in the browser; the owner does that. Never delete code: move it to `archive/<date>/` with a line in its `README.md`.
- Keep a progress file, `docs/plans/thornmere-map.md`, so a session that is cut off can resume. Update the plan's progress table when done.
- Downloading textures or models needs the owner's yes. Name the file, its source and its size.

## Checks

Extend `tools/verify-thornmere.mjs`: every station of every open region can be reached on foot and by ATV from the pad; every track is clear for
its whole width; no gate can be driven round; no two solids overlap; a region that is dropped frees its geometry. Then:

```bash
node tools/gen-thornmere-layout.mjs
```
```bash
node tools/bake-lightmaps.mjs thornmere
```
```bash
node tools/gen-pixel-maps.mjs thornmere
```
```bash
npm run verify
```

## Hand back

What was built; where you left this brief and why; what the scripts checked; what no one has seen yet; and a short list of places for the owner
to drive to and look at. Nothing left to do: if something is weak, fix it first.

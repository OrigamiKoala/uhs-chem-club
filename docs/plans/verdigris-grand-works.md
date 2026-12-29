# Verdigris: the grand works (2026-12-27)

Owner's ask: the 3D world of Verdigris does not look or feel impressive as a set of structures; upgrade what stands there and build many new
detailed ones, large and small, photorealistic. The briefing film is not remade.

Art only: the walk, the rooms, the benches, the Leach's stage, the crew's posts and the ship's berth are where they were.

## What the before shots showed

A photographed swamp round a set of plain boxes. Every tower had the same battlements and the same copper pyramid; the gatehouse was a cube with a
hole in it; nothing round, nothing that turned, nothing above the keep's parapet. The ward was empty water. Outside the wall there was nothing at
all between the reeds and the far trees. The rooms were a table and a few props.

## What it becomes

The Fifth's acid works, grown over an older fort, with the marsh taking both.

| Structure | File in `verdigris/works/` | Where |
|---|---|---|
| Twin drum towers with machicolations and cones; the fighting bridge, the lifting beams and their chains | `gate.js` | either side of the gate |
| Four different crowns: a bartizaned tide tower with an oriel, a timber hoarding, a ribbed copper dome, the keep's great roof with turrets, dormers and a flèche | `crowns.js` | the towers and the keep |
| Ruined engine house: beam engine, flywheel, piston and governor (move), boiler, stack | `engine.js` | the north, by the pump stage |
| Belfry with three bells (swing) | `belfry.js` | west of the water gate |
| Noria (turns) and its launder over the walk; smock mill (turns) | `mills.js` | the west ward |
| Copperworks with its stills, lime kilns, pickling vats, domed conduit house | `yards.js` | round the ward |
| Cloister, two ruined bastions, glasshouse, the curtain's broken wall-walk | `ruins.js` | the ward and the corners |
| The Assayer: a hooded copper giant twenty-six metres tall, with a balance, its iron showing where plates are lost | `marsh.js` | outside, seen through the east breach |
| Bucket dredger, treadwheel crane and sailing barge, three stilt huts, a ship's ribs, a log boom and a fish weir | `marsh.js` | the moat and the southern marsh |
| Portals over the walk, copper mains, tied boats, life rings, traps, knees | `dressing.js` | along the boardwalks |
| One large machine in each room: gate wheel, tide engine, beam pump, travelling hoist, salt pan, measuring columns, float gauge, stirring gear, standard glasses | `fittings.js` | the nine rooms |

`works-plan.js` holds every plot; the reeds and the drift keep off them. `kit.js` is the builder (on Lanternfall's `works/kit.js`): it lays courses,
corbels, merlons, tracery, seamed copper, gears, chains, pipes and hulls. `materials.js` holds the skins that are laid by a part's own uvs, for what
is round and what moves. The old tower tops are in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/verdigris-tower-roofs/`.

## How it is kept affordable

- Parts are merged by material and square, as the fort is (`STATIC_MERGE`, squares now 90 m).
- A part smaller than 0.62 m every way goes to a mesh of its own (`FINE_ORDER`, drawn after the other solid things): drawn only within 46 m of its square, no shadow, not in the
  water's mirror (`VerdigrisWorld.thinWorks`). The engine and the bells are drawn from 85 and 95 m.
- A room's fitting is part of its host, so it is hidden with it.

| | before | after |
|---|---|---|
| Whole world, draws | 555 | 827 |
| Whole world, triangles | 888k | 1872k |
| Limit held by `verify:verdigris` | 566 / 900k | 860 / 1950k |

The limit was raised on purpose. Counted on WebGL 2, every pass of a frame (shadows and mirror included): spawn 900 to 1224 draws, bridge 1141 to
1605, ward 984 to 1496, keep 860 to 1215, west 701 to 915, north 693 to 1034: about 30 to 50 percent more. Not timed on a real graphics card: the
machine it was built on has none.

## Traps

- The cover mask (the rooms' darkness) reached through the keep's roof and drew a black strip on it. Nothing in `works/materials.js` reads it
  (`noWorldCover`), nor does `M.roof`. A room's fitting must: it is built only from the fort's own materials.
- `grainTimber` lays every timber's grain by the mesh's longest side. The works' timber has its grain laid part by part, so those meshes are marked
  `userData.grained` and passed over.
- A four-sided `lathe` stands on its corners: turn it by 45 degrees.
- A `lathe` profile is `[radius, height]`, foot first.

## Checks added to `verify:verdigris`

Every solid part is held up by the bed, the water or the fort; none is in the walk or less than 2.4 m over it; none is in the parked ship, which
still lands on her stage. The ground light (`public/lightmaps/verdigris/`) and the pixel map are baked again. A host may now reach its room's wall face (it was held 0.3 m short of it), because the fittings are bolted to the wall.

## Not done

The briefing film still shows the fort as it was: the owner asked for no remake. `verify:films` warns of it.

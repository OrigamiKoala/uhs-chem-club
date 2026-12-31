# Lighter worlds, whole on arrival

Finished 2026-12-28. The complaints: worlds are heavy on phones and computers; too much is loaded at once and the page crashes; things sharpen or appear while walking (Thornmere's trunks and leaves); benches are built in view. Quality comes before speed. How it works now: `docs/engineering/engine-and-worlds.md`, "What stands in memory, and nothing changing in view".

All figures are from headless Chrome on one Mac, the phone ones with a phone's screen, touch and WebGL 2. None are from a real phone.

## Load and memory

| | Before | After |
|---|---|---|
| Thornmere's pictures in graphics memory, phone | 1,052 MB | 270 MB |
| Thornmere's pictures in graphics memory, computer | 1,836 MB | about 1,350 MB |
| Three worlds one after another | 1,111, 2,162, 2,814 MB | 1.2 to 1.36 GB throughout |
| Quicklight's script memory at its peak, phone / computer | 1,272 / 2,137 MB | 734 / 694 MB |
| Thornmere fetched by a phone | 37.4 MB | 27.3 MB |

## A frame

| | Before | After |
|---|---|---|
| Sent to the graphics card each frame, Verdigris | 5,943 KB | 88 KB |
| the same, Thornmere | 1,811 KB | 19 KB |
| the same, Tallow | 743 KB | 200 KB |
| Working out where the crew can walk, Cinder Halo, spread over the first seconds | 2,528 ms | 1,343 ms |

Measured by turns on one page, since the machine drifts: sending lists only when changed makes Verdigris's frames 5 to 27 % shorter and leaves the other worlds within 6 % either way. Drawing near things first gains 16 to 19 % at the heaviest views in Bellows and Verdigris, about 2 % on average, and loses up to 10 % at two landings (Brinewire, Verdigris).

## What changes in view

`pop-meter` walks every bench's path in every world and measures how much of the picture changes at once when something is swapped, shown or hidden.

- Worst before: 28.7 % (Cinder Halo's walls vanishing), then 4.6, 4.5 and 2.3 %. Worst now: 0.4 % on a computer, 0.5 % on a phone (Teeter), slivers of far hill at the edge of a doorway.
- Thirteen pairs of surfaces lay in one plane and changed places as the player walked, in Bellows, Mirrowen, Verdigris, Brinewire and Quicklight. All settled; none left over 0.1 %.
- Benches: 16 opened and stepped through. Before, 2 to 16 frames with up to 40 parts missing; in the last run, none.

## Limits

- No real phone was used. Whether Thornmere still crashes on one is the test that matters.
- The plate stays up about 1.5 s longer on the eight worlds with water, whose reflections are now ready when it lifts.
- Each frame still costs three.js 5 to 10 ms of script in the busiest views, for its own work on each of 300 to 600 objects.

## Second pass, 2026-12-28: slow loads, a white landing, a hanging trip

The first pass made the plate wait for every shader and picture, which made loads longer and stopped the voyage. What was done: `docs/engineering/engine-and-worlds.md`, "Loading plate". Not committed yet.

| Opening a world, seconds until the plate lifts | Before this file's work (`fbf57b01`, plate lifted early) | First visit now | Return visit now |
|---|---|---|---|
| Tallow | 11.5 | 13.0 | 6.4 to 9.7 |
| Lanternfall | 8.4 | 12.3 to 16.5 | 9.8 |
| Ligar | 9.2 | 13.2 | 6.7 to 12.4 |
| Bellows | 22.5 | 10.8 | 5.3 |
| Ember Reach | 15.1 | 10.7 to 17.3 | 7.5 |
| Mirrowen | 10.8 | 15.9 to 21.5 | 7.6 |
| Kettle | 9.1 | 11.1 to 15.1 | 6.6 |
| Teeter | 18.8 | 11.6 | 8.6 |
| unit09 | 24.2 | 16 to 18 | 8.4 to 10.2 |
| unit10 | 9.8 | 19.1 | 8.3 |
| unit11 | 18.7 | 22.9 | 8.6 to 9.7 |
| unit12 | 9.5 | 13.3 | 7.4 |
| Thornmere | 25.6 | 20.9 | 9.8 |
| unit14 | 11.1 | 19.8 | 9.3 |

One headless Mac, one or two runs each, and the Mac was in use for some, so take a few seconds either way. Nearly all of a first visit is the graphics card compiling shaders, about 13 a second however many are asked for at once: only fewer or shorter shaders would cut it further.

Flights, in headless Chrome: Ligar 5.9 s behind the plate, Quicklight 6.5 s, 20 to 25 s on a first visit; Quicklight to Thornmere 0.7 s, then 17.9 s once in space. All at 60 frames a second, the ship never standing still, no frame longer than 85 ms.

## Third pass, 2026-12-30: things still appearing and sharpening on a walk

The complaint: benches, shadows on landing and new areas still changed in view. The first pass counted a swap of under 0.4 % of the picture as fine; that is what was being seen.

Eleven causes, all of one kind (something changed in one frame at a distance where it can be seen):

1. Benches, room fittings, bolts, rails and rocks were switched at a set distance. They now come in point by point over a band of distance (`comesAt`, `dissolve.js`).
2. The half-second fades had no shaders for the first 10 to 30 seconds after landing, and never on a phone, so they were switches. Theirs are now built behind the loading plate.
3. The sharp shadow map moved 28 m at a time, and shadows ahead sharpened with it. It fades by the distance from the player now, and is redrawn every 20 m.
4. The live shadow map ended in a hard line 60 m off, where a bench's shadow began. It eases out.
5. A shadow whose shader was late waited up to half a second for the next redraw. It is redrawn on the next frame.
6. Ambient occlusion came on in one frame on landing. It comes up over 1.8 s.
7. A crew member's soft disc became a real shadow in one frame at 25 m. It changes over between 40 and 28 m.
8. A region of Thornmere replaced its outline in one frame at about 46 m from its edge. The change now runs over it as the player comes nearer.
9. A world's baked light, and a region's, could arrive after the player. The plate, or the region, waits for it.
10. A region of Thornmere was begun 140 m from its middle and took 10 to 20 seconds to make ready, so at a run or on the ATV the player reached it first. On a computer they are now made ready one after another from anywhere in the swamp (`EARLY` and `build`, `thornmere/country.js`); on a phone it is still 140 m.
11. In Quicklight, Mirrowen and Verdigris everything in the other rooms was hidden while the player stood in one, and came back at once in the open doorway as they left (up to 0.94 % of the picture). From inside, what the doorway shows is drawn now (`lib/doorway.js`).

Two stalls found on the way. Making a fading copy of a material (`twin`, `gpu/patch.js`) packed every picture it lists as a PNG, up to 0.6 s in one frame, in 10 worlds: `cloneBare` leaves them out. And a crew member's route tested the height of the ground every 20 cm of every line it tried: `clearLine` (`src/npc/crew-sim.js`) looks for walls first and finds the same routes three to six times sooner. Standing 38 s in Thornmere while its regions are made ready gave 45 frames over 50 ms before these, 4 after the first.

Measured with `tools/pop-meter.mjs` (the picture is held still while the world is told the player took one more step), the largest change in view on a walk to every bench:

| World | Before | After |
| --- | --- | --- |
| unit01 | 0.21 % | 0.28 % (a 2 m step across a fade; 0.09 % at 1 m) |
| unit02 | 1.16 % | 0.71 % (the aurora moving, not a swap) |
| unit03 | 0.94 % | 0.14 % |
| unit04, 07, 09 to 12 | up to 0.14 % (04 and 07; the rest not measured) | 0 to 0.25 % |
| unit05, 06 | 0.11 % | 0.16 %, 0.05 % |
| unit08 | not measured | 0.36 % at 2 m steps, 0.05 % at half a metre |
| unit11 | 0.94 % (part way through this pass) | under 0.05 % |
| unit13 | not measured | 0.07 % |
| unit14 | not measured | 0.34 % (grain of the fade) |

Before was taken at 3 m steps and after at 1 or 2 m, and the meter now goes into rooms it could not reach before, so the columns are a guide and not a strict comparison. It draws without the anti-aliasing that smooths a fade's grain in the game. Not measured: a phone, and the frame rate.

`npm run verify:appear` holds it. What is in its band is drawn twice, as itself and as its plain copy, so the limits in six world checks were raised: draws by 4 to 18 %, triangles by up to 21 %, and Quicklight's shadow casters from 340 to 480.

## Fourth pass, 2026-12-30: first visits under 30 seconds, no see-through copies, no sudden blur

The complaint: Thornmere took 42 s the first time, sharp and plain copies showed through each other, things blurred suddenly, and the computer felt slow.

What the first load waits for is the number of different shaders: the browser compiles about 13 a second on this Mac, whatever else is done. So every change is one shader fewer, or none thrown away.

1. The point-by-point fade of the third pass needed a second shader for every material it touched. A thing now changes over at a hard edge, a circle round the player that the graphics card cuts (`ring.js`). Nothing is mixed, and the near and far copies overlap by 1.5 m only.
2. The voyage drew worlds straight to the screen, which was one more build of everything. It draws through the scene pass of the post effects now (`PostEffects.through`).
3. A material worn by a thing that takes the live shadow and by one that does not was two shaders, and two more in a world with a mirror: 189 materials in the 14 worlds. It is a number of the thing's own now (`installOneShadow`).
4. The live shadow map was drawn in the context of whichever picture asked first. When a mirror and the pass took turns, every caster's shader was built anew each time, 12 ms a frame (`installCalmShadow`). Teeter had this on foot; the second change brought it to the descent.
5. The sudden blur was the resolution being lowered in the middle of a walk to keep the frame rate. On a computer it now changes only behind the plate of the next visit, and never below one pixel a point where the screen has more.
6. The ship's pictures (245 MB) and the skins of crew too far to be drawn stayed in graphics memory on foot. They go, and come back behind the plate or well before they are seen.

First visits in headless Chrome on this Mac (M2, 1440 x 900), every shader new, nothing else running:

| World | Behind the plate | Shaders |
| --- | --- | --- |
| Thornmere, before | 48.2 s | 353 |
| Thornmere | 19.0 s (its address opened on foot: 20.8 s, 37.8 s before) | 129 |
| Tallow | 15.0 s | 91 |
| Lanternfall | 17.9 s | 149 |
| Ligar | 20.9 s | 112 |
| Bellows | 16.9 s | 95 |
| Ember Reach | 14.8 s | 90 |
| Mirrowen | 18.3 s | 146 |
| Kettle | 17.0 s | 82 |
| Teeter | 21.4 s | 160 |
| Verdigris | 20.0 s | 151 |
| Brinewire | 23.3 s | 140 |
| Quicklight | 20.9 s | 145 |
| Lodestone | 13.9 s | 66 |
| Cinder Halo | 19.8 s | 129 |

The compiler shares the processor: with a full test run beside it the same flights took up to twice as long.

Pictures in graphics memory on foot in Thornmere: 1361 MB before, about 1060 to 1130 MB now. Boarding from there: 9.6 to 16.6 s behind the plate before, 0.5 to 1.6 s now. Script a frame on a walk in Teeter: 12.2 ms before, 7.4 ms now; in Thornmere 9.3 and 9.0. The graphics card's own work for a frame on foot is unchanged.

Thornmere's tar works is 270 thousand triangles. Its edge is run out of it between 98 and 122 m from the swamp's middle, so from a region it is one low shape, as before. The swamp's own ground keeps its full shape for 110 m from there too, which is why a region's limit in `verify:thornmere` went from 580 to 615 thousand triangles.

The descent, old and new: 769 and 770 frames, both 16.7 ms.

Held by `verify:appear`, `verify:residency`, `verify:pacing`, `verify:voyage-load` and the `shadow` part of `verify:shaders`. `node tools/perf-shaders.mjs <world>` times a first flight. Looked at in a phone's WebGL 2 in headless Chrome. Not measured: a real phone, a Chromebook, and heat over a long session.

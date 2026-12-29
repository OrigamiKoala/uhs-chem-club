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

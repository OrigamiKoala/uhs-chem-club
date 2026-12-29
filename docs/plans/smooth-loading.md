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

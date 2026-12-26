# The landscape lock (retired 2026-12-22)

Phones used to be locked sideways: `gameMode.lockLandscape()`, `Stage.syncWorldOrientation()`, `initOrientationEnforcer()` and a full-screen
"Rotate your device" guard over every upright phone. The game now works both ways up. The rotate picture is shown once, in place of the first
loading plate, on a phone held upright (`index.html` `.loading-turn`, `src/ui/loading-screen.js`), and the manifest's orientation is `any`.

These files are the retired code as it was, for reference. Nothing loads them.

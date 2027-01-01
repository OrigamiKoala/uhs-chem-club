# The landing page's video backdrop, until 2026-12-30

A reel cut from the briefing films played behind the name, and behind sign-in and create-account. Replaced by the night sky and the ship's
flight drawn in code (`src/landing/`), because the reel was 6.8 MB and the page could not move until the app and the video had arrived.

- `src/ui/landing-reel.js` put it on the page; `src/router.js` called `syncLandingReel`, and a script in `index.html` asked for the video early.
- `tools/landing-media/make-reel.mjs` cut it from the briefing films. It and the video are live again since 2027-01-01, for the film under the
  README's title, on `/about` and on the Info page.
- `tools/verify-landing.mjs` is the check that held it. The check of that name now holds the new page.

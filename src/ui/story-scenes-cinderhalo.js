/**
 * story-scenes-cinderhalo.js — Vess's debrief painters for Cinder Halo (unit14), authored on 960 × 540 and registered in `story-scenes.js`
 * through `legacy()`.
 *
 * Each debrief replays its own quest's reward animations (`cinderhalo-anims.js`), one idea a slide with no words in the picture: Vess's line
 * under it says what it shows. The last slide of each is the Case Pin's.
 */

import { paintCinderhaloAnim, STILL_AT } from './cinderhalo-anims.js';
import { ground } from './story-kit.js';

/** Slides per scene: [the beat's end, its animation]. The ends are the beats' in `story/quest-story.js`; `verify:cinderhalo` holds them. */
export const CINDERHALO_SLIDES = {
  'ch-warm': [[0.32, 'ore-tracks'], [0.65, 'alpha-out'], [0.96, 'cold-hot'], [1, 'heat-wall']],
  'ch-rays': [[0.32, 'plates-all'], [0.65, 'shields'], [0.96, 'dense-trail'], [1, 'mixed-ag']],
  'ch-equations': [[0.32, 'alpha-out'], [0.65, 'beta'], [0.96, 'series-walk'], [1, 'series-walk']],
  'ch-stability': [[0.32, 'pairs-light'], [0.65, 'pairs-heavy'], [0.96, 'move-beta'], [1, 'move-positron']],
  'ch-halflife': [[0.32, 'halve-1'], [0.65, 'halve-2'], [0.96, 'halve-3'], [1, 'vial-match']],
  'ch-shortfall': [[0.32, 'join-mass'], [0.65, 'fission'], [0.96, 'chain'], [1, 'fission']],
  'ch-core': [[0.3, 'ice-can'], [0.62, 'beta'], [0.96, 'chain'], [1, 'fission']]
};

const slideAt = (slides, t) => (slides.find(([to]) => t <= to + 1e-6) || slides.at(-1))[1];
/** What each canvas last showed, and the clock when it came up, so a slide's animation plays from its own start. */
const showing = new WeakMap();
const replay = slides => (ctx, w, h, t, clock = 0) => {
  const name = slideAt(slides, t);
  let at = showing.get(ctx);
  if (!at || at.name !== name || clock < at.since) { at = { name, since: clock }; showing.set(ctx, at); }
  ground(ctx, w, h);
  paintCinderhaloAnim(ctx, name, { x: 40, y: 34, w: w - 80, h: h * 0.72 }, { clock: clock ? clock - at.since : STILL_AT });
};

export const CINDERHALO_SCENES = Object.fromEntries(Object.entries(CINDERHALO_SLIDES).map(([k, slides]) => [k, replay(slides)]));

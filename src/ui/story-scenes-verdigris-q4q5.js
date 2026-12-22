/**
 * story-scenes-verdigris-q4q5.js — the story painters of Verdigris's debriefs that replay the benches' own animations, spread into `SCENES` (`story-scenes.js`) through
 * `legacy()`: a 960-wide plate, a pure function of `t`, every number on screen counted from what is drawn or read from the planners.
 *
 * `race-pairs` (q4-structure): the four reasons an acid is strong, each the bench's own reward animation (`verdigris-anims.js`).
 * `salt-reads` (q5-salts): why three neutralized flasks end at three pH values, the four salts, and the acid left over.
 */

import { paintVerdigrisAnim } from './verdigris-anims.js';
import { ground } from './story-kit.js';

/** The scene of the beat that ends at `to`. A slide rests exactly on its beat's end, so the end belongs to that beat, not to the next. */
export const sceneAt = (slides, t) => (slides.find(([to]) => t <= to + 1e-6) || slides.at(-1))[1];

/** Vess's four reasons, each the reward animation of the stage that found it, played again: one reason a slide, no words in the picture. */
const REASONS = [[0.28, 'halide-size'], [0.54, 'en-stabilize'], [0.78, 'oxyacid-delocalize'], [1.01, 'carboxylate-share']];

function racePairs(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const scene = sceneAt(REASONS, t);
  // A still picture (`clock` 0) is drawn mid-move, where the charge can be seen on the atoms that hold it.
  paintVerdigrisAnim(ctx, scene, { x: 40, y: 34, w: w - 80, h: h * 0.72 }, { clock: clock || 4.4 });
}

/* ---- q5-salts: `salt-reads`. What each neutralized flask is left with, the four salts of the sort, then the acid left over. ---- */
const SALT_SLIDES = [[0.32, 'neutral-ends'], [0.64, 'four-salts'], [1.01, 'excess-acid']];

function saltReads(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const scene = sceneAt(SALT_SLIDES, t);
  paintVerdigrisAnim(ctx, scene, { x: 40, y: 34, w: w - 80, h: h * 0.72 }, { clock: clock || 3.6 });
}

/** A debrief that replays one animation for each beat: `[[the beat's end, the animation], ...]`; `still` is where a still picture is taken. */
const replay = (slides, still) => (ctx, w, h, t, clock = 0) => {
  ground(ctx, w, h);
  paintVerdigrisAnim(ctx, sceneAt(slides, t), { x: 40, y: 34, w: w - 80, h: h * 0.72 }, { clock: clock || still });
};

/* ---- q9-titrate: one OH- for each H3O+, two for each H2SO4, when a dye lets go of its H+, then the sum. ---- */
const TITRATION = [[0.24, 'one-for-one'], [0.5, 'two-protons'], [0.74, 'dye-compare'], [1.01, 'acid-from-base']];

/* ---- q6-titrate: the jump, the acetate left behind, halfway, two protons, and the curve of a base. ---- */
const CURVES = [[0.2, 'curve-strong'], [0.4, 'acetate-water'], [0.6, 'half-shared'], [0.8, 'two-steps'], [1.01, 'ammonium-water']];

/* ---- q7-buffer: water against a buffer, its two jobs, making one, and another pair. ---- */
const BUFFERS = [[0.26, 'water-or-buffer'], [0.5, 'buffer-both'], [0.76, 'buffer-made'], [1.01, 'ammonia-buffer']];

/* ---- q8-capacity: gaining and losing H+, a small buffer beside a large one, and acid on two solids. ---- */
const CAPACITY = [[0.33, 'low-high'], [0.66, 'small-big'], [1.01, 'acid-on-hydroxide']];

export const VERDIGRIS_Q4Q5_SCENES = {
  buffers: replay(BUFFERS, 5.4), capacity: replay(CAPACITY, 5.4),
  'titration-curves': replay(CURVES, 5.4), titration: replay(TITRATION, 5.4), 'race-pairs': racePairs, 'salt-reads': saltReads };

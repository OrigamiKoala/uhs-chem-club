/**
 * kits/pans.js — The pans kit: Teeter's benches, worked with the hands.
 *
 * A KIT THAT EXTENDS THE HEAT KIT, as the matter kit does. The cards, number marker, answer dial, plaque and rail are the heat kit's and
 * are used as they are. This kit adds the pan (a dish of particles that turn A to B and B to A, a graph, two tallies) and, bench by bench,
 * the instruments the other benches need (`pans-registry.js`).
 *
 * A THIN WRAPPER over `engine/eqdata.js`: a reading is the planner's answer, shown as the picture; a stage declares what stands on the table
 * and never what it will read. The pan is drawn flat, seen from above, because a dish of particles is a flat layer: nothing here depends on
 * depth, so the drawn and the built table show the same picture.
 */

import { registerKit } from './registry.js';
import { HEAT_KIT, HEAT_BOUNDS, HEAT_RECORDER } from './heat.js';
import { paintPiece as heatPiece, paintFixture as heatFixture, faceKey as heatFaceKey } from './heat-draw.js';
import { fixtureHandler, pieceDef, pieceKinds, allFixtureHandlers } from './pans-registry.js';
import './pans-tour.js';

/* One import per bench: each file registers its own instruments and pieces. */
import './pans-pan.js';
import './pans-ratio.js';
import './pans-stress.js';
import './pans-beaker.js';
import './pans-free.js';
import './pans-cards.js';
import './pans-ice.js';
import './pans-clips.js';
import './pans-tour-min.js';
import './pans-choice.js';
import './pans-hill.js';
import './pans-meet.js';
import './pans-surface.js';
import './pans-slope.js';
import './pans-pressure.js';
import './pans-select.js';
import { paintPickFrame, paintPickHint } from './pans-choice.js';
import { replayPans } from './pans-pan.js';
import { replayGlide } from './pans-ratio.js';
import { replaySettle } from './pans-ice.js';
import { replayVessels } from './pans-stress.js';
// Glass for the windows whose particles are real molecules or a dish (the 3D reaction kit); must come before `installDresses`.
import './pans-vessels.js';
import { installDresses } from './pans-3d.js';
import { revealTable, gateRun } from './commit-gate.js';
installDresses();

export const PANS_KIT_ID = 'pans';
export const PANS_BOUNDS = HEAT_BOUNDS;

function run(state, fid) {
  const f = state.fixtures[fid];
  if (!f || f.noRun) return null;
  const blocked = gateRun(state, f);
  if (blocked) return blocked;
  const h = fixtureHandler(f.kind);
  if (h?.run) return h.run(state, fid);
  return HEAT_KIT.run(state, fid);
}

const paintPiece = (ctx, p, state, o) => {
  const def = pieceDef(p.kind);
  if (def?.paint) { def.paint(ctx, p, state, o); return true; }
  return heatPiece(ctx, p, state, o);
};
const faceKey = (p, state) => (pieceDef(p.kind)?.faceKey ? pieceDef(p.kind).faceKey(p, state) : heatFaceKey(p, state));
const paintFixture = (ctx, f, state, b) => {
  const h = fixtureHandler(f.kind);
  const out = h?.paint ? h.paint(ctx, f, state, b) : heatFixture(ctx, f, state, b);
  // A fixture answered by tapping it shows where to tap, and which one is chosen.
  if (f.props?.pick) { paintPickHint(ctx, f, state, b); paintPickFrame(ctx, f, state, b); }
  return out;
};
const piece3d = (p, state, c) => {
  const def = pieceDef(p.kind);
  if (def?.piece3d) return def.piece3d(p, state, c);
  return HEAT_KIT.piece3d(p, state, c);
};
const dress3d = (f, state, c) => {
  const h = fixtureHandler(f.kind);
  if (h?.dress3d) return h.dress3d(f, state, c);
  return HEAT_KIT.dress3d(f, state, c);
};
const settle = state => {
  HEAT_KIT.settle(state);
  for (const h of allFixtureHandlers()) h.settle?.(state);
};

export const PANS_KIT = {
  ...HEAT_KIT,
  id: PANS_KIT_ID,
  largerLabel: 'Double reaction',
  smallerLabel: 'Halve reaction',
  kinds: { ...HEAT_KIT.kinds, ...pieceKinds() },
  run,
  tapZones: (f, state) => fixtureHandler(f.kind)?.tapZones?.(f, state) || [],
  replay: () => { replayPans(); replayGlide(); replaySettle(); replayVessels(); },
  onMiss: table => { revealTable(table); replayPans(); replayGlide(); replaySettle(); replayVessels(); },
  live: state => Object.values(state.fixtures || {}).some(f => fixtureHandler(f.kind)?.live?.(f, state)),
  paintPiece,
  paintFixture,
  faceKey,
  piece3d,
  dress3d,
  settle,
  printed: p => (pieceDef(p.kind)?.printed ? pieceDef(p.kind).printed(p) : HEAT_KIT.printed(p))
};

registerKit(PANS_KIT);

/** A stage's declaration with the pans kit's defaults: the kit, the bounds, a parked recorder strip. */
export function pansTable(spec, { w = PANS_BOUNDS.w, h = PANS_BOUNDS.h, recorder = null } = {}) {
  return { kit: PANS_KIT_ID, bounds: { w, h }, tools: [], recorder: recorder || { ...HEAT_RECORDER, at: { x: w - 2.6, y: h - 2.4 } }, ...spec };
}

import { selectorFixture as heatSelector } from './heat.js';
/** A selector with `list: true` prints every option on its card, so text choices are readable before the dial moves. */
export const selectorFixture = (id, label, at, o = {}) => heatSelector(id, label, at, { list: false, ...o });
export * from './heat.js';
export * from './pans-read.js';
export { panFixture } from './pans-pan.js';

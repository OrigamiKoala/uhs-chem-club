/**
 * kits/form.js — the `form` kit: what stands on the optional structure benches (Lanternfall q11-hydrogen and q12-exceptions, Ligar q10-angles to
 * q14-ionic, Lodestone q9-bands). Extends `HEAT_KIT` (cards, slots, trays, plaques) with instruments that hold solid models, each registered by
 * its bench's own file through `form-registry.js`. How an instrument is written: `form-parts.js`.
 */

import { registerKit } from './registry.js';
import { HEAT_KIT, HEAT_BOUNDS } from './heat.js';
import { paintFixture as heatFixture } from './heat-draw.js';
import { fixtureHandler, allFixtureHandlers } from './form-registry.js';
import { aliasTourKit } from '../tour.js';
import './form-hydrogen.js';
import './form-exceptions.js';
import './form-angles.js';
import './form-deficient.js';
import './form-unlike.js';
import './form-cells.js';
import './form-ionic.js';
import './form-bands.js';
import './form-tour.js';

export const FORM_KIT_ID = 'form';

export const FORM_KIT = {
  ...HEAT_KIT,
  id: FORM_KIT_ID,
  run: (state, fid) => { const f = state.fixtures[fid]; return !f || f.noRun || fixtureHandler(f.kind) ? null : HEAT_KIT.run(state, fid); },
  tapZones: (f, state) => fixtureHandler(f.kind)?.tapZones?.(f, state) || [],
  replay: () => {},
  onMiss: () => {},
  live: state => Object.values(state.fixtures || {}).some(f => fixtureHandler(f.kind)?.live?.(f, state)),
  paintFixture: (ctx, f, state, b) => { const h = fixtureHandler(f.kind); return h?.paint ? h.paint(ctx, f, state, b) : heatFixture(ctx, f, state, b); },
  dress3d: (f, state, c) => { const h = fixtureHandler(f.kind); return h ? (h.dress3d ? h.dress3d(f, state, c) : null) : HEAT_KIT.dress3d(f, state, c); },
  settle: state => { HEAT_KIT.settle(state); for (const h of allFixtureHandlers()) h.settle?.(state); }
};

registerKit(FORM_KIT);
aliasTourKit('heat', FORM_KIT_ID);

export function formTable(spec, { w = HEAT_BOUNDS.w, h = HEAT_BOUNDS.h, recorder = null } = {}) {
  return { kit: FORM_KIT_ID, bounds: { w, h }, tools: [], recorder: recorder || { at: { x: w - 1.6, y: h - 1.6 }, size: { w: 2, h: 2 } }, ...spec };
}

export * from './heat.js';

/**
 * kits/ph-titr.js — the particle window of a titration on the ph kit (`phtitr`), following one flask of a burette (`ph-burette.js`).
 * Verdigris's `q6-titrate`. The picture is `ph-flask-window.js`; the counts are the planner's: a place of acid is used up each time its share
 * of the equivalence volume has been poured, and base past that point stays as OH⁻.
 */

import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { buretteRead } from './ph-burette.js';
import { equivalenceML } from '../../engine/phdata.js';
import { paintFlaskWindow, windowCounts } from './ph-flask-window.js';
import { memo } from './ph-lens.js';
import { addTourText } from '../tour.js';

/** Places used up and OH⁻ left over in the flask the window follows. */
export function titrCounts(state, f) {
  const { of, sample, places } = f.props;
  const r = buretteRead(state, of);
  return windowCounts({ places, eqMl: equivalenceML(r.samples[sample]) }, r.mL);
}

function paintTitr(ctx, f, state, b) {
  const p = f.props;
  if (!state.fixtures?.[p.of]) return;
  const box = { x: 1.5, y: 1.5, w: f.size.w - 3, h: f.size.h - 3 };
  const spec = { acid: p.acid, places: p.places, stand: p.acid === 'H3O+' ? Array(p.places).fill('Cl-') : [], dyes: 0, cols: p.places + 1 };
  paintFlaskWindow(ctx, frameOf(b), box, spec, titrCounts(state, f), memo(f, b), b.clock || 0);
}

registerFixture('phtitr', { bodies3d: true, paint: paintTitr, live: () => true });

/** The window on flask `sample` of the burette `of`, its acid (`H3O+` or `CH3COOH`) standing in `places` equal parts, all in one row. */
export function titrFixture(id, at, { of, acid, sample = 0, places = 4, w = 150, h = 38, label = 'Inside the flask' } = {}) {
  return {
    id, kind: 'phtitr', label, at: { ...at }, size: { w, h }, noRun: true, dials: {},
    props: { backdrop: true, hideLabel: true, of, sample, acid, places }
  };
}

addTourText({
  'ph:phtitr': { title: 'Inside the flask', dials: false, text: 'These are the molecules in the flask. Watch what each $\\ce{OH-}$ does as you titrate.' }
}, {});

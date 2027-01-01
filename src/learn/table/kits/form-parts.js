/**
 * kits/form-parts.js — how an instrument of the `form` kit is written, and the flat figures several of them share.
 *
 *   defineForm(kind, { ...instrument.js's spec, models(f, state) })
 *        `models` gives [{ key, x, y, w, h, model, yaw, name }]: a solid on its stand at 3D On, the same solid as a shaded picture at 3D Off
 *   TURN, turnRow, yawAt     the row of tap cells that turns every model of a fixture
 *   levels, boxes            energy levels, and orbital boxes with their electrons as arrows
 *   lewis                    a Lewis structure
 *   bars                     a few labelled bars to compare
 */

import { defineInstrument } from './instrument.js';
import { registerFixture } from './form-registry.js';
import { standRig, squareOf, MODEL_PITCH } from './model-stand.js';
import { paintModel } from '../../engine/solid-model.js';
import { say } from './matter-draw.js';
import { INKS, dialAt } from './graph-draw.js';

export function defineForm(kind, spec) {
  const { models: listed, rig, draw, ...rest } = spec;
  /** A table with a choice bar under it is seen from higher up, where a model of the same height takes less of the plate. */
  const models = listed && ((f, state) => listed(f, state).map(g => ({ grow: (f.at?.x ?? 0) > 70 ? 1.5 : 1, ...g })));
  const both = models && rig ? api => { const a = standRig(models)(api); const b = rig(api); return { sync(f, s) { a.sync(f, s); b.sync?.(f, s); }, tick(dt, q) { a.tick(dt, q); b.tick?.(dt, q); } }; } : null;
  defineInstrument(registerFixture, kind, {
    ...rest,
    ...(models || rig ? { rig: both || (models ? standRig(models) : rig) } : {}),
    draw(ctx, F, f, b, state) {
      for (const g of models?.(f, state) || []) {
        if (!b.bodies) paintModel(ctx, g.model, F.x(g.x + g.w / 2), F.y(g.y + g.h / 2), F.len(squareOf(g)), g.yaw || 0, g.pitch ?? MODEL_PITCH);
        if (g.name) say(ctx, g.name, F.x(g.x + g.w / 2), F.y(g.y + g.h + (g.nameY ?? 3)), F.size(g.nameU ?? 2.2, 5.4), { align: 'center', color: g.ink || INKS.text, weight: 700, maxW: F.len(g.nameW ?? g.w + 6) });
      }
      draw?.(ctx, F, f, b, state);
    }
  });
}

/* ------------------------------------------------------------------ turning */

export const TURN = ['1', '2', '3', '4'];
const YAWS = [0.42, 0.42 + Math.PI * 0.25, 0.42 + Math.PI * 0.62, 0.42 + Math.PI * 1.1];
export const turnRow = (x0, x1, y, lead = 10) => ({ dial: 'turn', label: 'Turn', lead, labels: TURN, x0, x1, y, h: 5.8 });
export const yawAt = f => YAWS[dialAt(f, 'turn') - 1];
export const TURN_CELLS = { turn: ['Turn', TURN] };

export { lookOf, mol, lone, boxes, spread, levels, lewis, bars, tx } from './form-draw.js';

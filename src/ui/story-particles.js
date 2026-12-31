/**
 * story-particles.js — story animations made of the particles themselves: each beat lays out what is there before a change, then its
 * atoms regroup into what is there after it (`kits/particle-panel.js`, `kits/regroup-flat.js`: the same picture the benches play).
 * No text is drawn. Pure over a 2D context.
 */

import { ground, disc, line, win } from './story-kit.js';
import { layoutPanel, inkOf } from '../learn/table/kits/particle-panel.js';
import { regroupScene, SETTLED } from '../learn/table/kits/regroup-flat.js';

const W = 96; const H = 46;

/**
 * A painter for `beats`: `[{ before, after, still? }]`, each side `[[species, count, phase], ...]`, sharing the time equally. A beat
 * with no `after` holds its picture. `floor` draws the line solids lie on.
 */
export function particleStory(beats) {
  const laid = beats.map(b => ({ a: layoutPanel(b.before, W, H).mols, z: b.after ? layoutPanel(b.after, W, H).mols : null }));
  return (ctx, w, h, t) => {
    ground(ctx, w, h);
    const i = Math.min(beats.length - 1, Math.floor(t * beats.length)); const p = t * beats.length - i;
    const k = Math.min(w / (W + 6), h / (H + 10)); const x0 = (w - W * k) / 2; const y0 = (h - H * k) / 2;
    const { a, z } = laid[i];
    const scene = z ? regroupScene(a, z, win(p, 0.2, 0.8) * SETTLED) : { atoms: a.flatMap(m => m.atoms) };
    line(ctx, x0, y0 + (H + 1.6) * k, x0 + W * k, y0 + (H + 1.6) * k, '#3c3833', 3);
    const prev = ctx.globalAlpha;
    for (const q of scene.atoms) { if ((q.alpha ?? 1) < 0.02) continue; ctx.globalAlpha = prev * (q.alpha ?? 1); disc(ctx, x0 + q.x * k, y0 + (q.y + 1.5) * k, q.r * k, inkOf(q.el)); }
    ctx.globalAlpha = prev;
  };
}

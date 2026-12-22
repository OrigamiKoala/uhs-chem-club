/**
 * chamber/thumb.js — Small skeletal drawings for answer keys, so a stage can offer molecules to choose between without naming them.
 *
 * An option is { id, mols: { name: 'SMILES' } } in place of { id, label }. Every option of a stage is drawn at one scale, so a longer chain
 * looks longer. The drawing is `paintDrawing`, the one the chamber itself uses.
 */
import { Eye } from './eye.js';
import { buildDrawing } from './scene.js';
import { paintDrawing } from './view2d.js';
import { paintCharges } from './touch.js';

export const THUMB = { w: 168, h: 112 };

/** Paint each canvas with its option's drawing. */
export function paintThumbs(canvases, options) {
  const scenes = options.map(o => buildDrawing({ mols: o.mols })); const d = Math.min(2, window.devicePixelRatio || 1); const { w, h } = THUMB;
  canvases.forEach((c, k) => {
    const eye = new Eye(); eye.setGlass(w, h, { x: 0, y: 0, w, h }); eye.frame(scenes, { fixed: true });
    c.width = Math.round(w * d); c.height = Math.round(h * d); const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    paintDrawing(x, eye, scenes[k]); paintCharges(x, eye, scenes[k]);
  });
}

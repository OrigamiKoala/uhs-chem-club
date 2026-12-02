/**
 * engine/molglyph.js — a species drawn flat and small, the way the 3D reaction kit stands it up (`molecules3d.js`): its balls in their
 * element colours, its sticks between them, seen from the front. For a legend beside glass at 3D On, so the key shows the very
 * molecule the glass holds.
 */

import { molecule } from './molecules3d.js';

/** Paint `text`'s molecule centred at (x, y), `size` pixels across at most. */
export function paintMolGlyph(ctx, text, x, y, size) {
  const mol = molecule(text);
  const k = size / 2 / Math.max(0.5, mol.radius);
  const order = mol.atoms.map((a, i) => i).sort((a, b) => mol.atoms[a].z - mol.atoms[b].z);
  ctx.strokeStyle = '#a49c8c';
  ctx.lineWidth = Math.max(1, k * 0.18);
  for (const [i, j] of mol.bonds) {
    const a = mol.atoms[i]; const b = mol.atoms[j];
    ctx.beginPath(); ctx.moveTo(x + a.x * k, y - a.y * k); ctx.lineTo(x + b.x * k, y - b.y * k); ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (const i of order) {
    const a = mol.atoms[i];
    ctx.fillStyle = a.colour;
    ctx.beginPath(); ctx.arc(x + a.x * k, y - a.y * k, Math.max(1.2, a.r * k * 0.92), 0, Math.PI * 2); ctx.fill();
  }
}

/**
 * story-scenes-brinewire-q1.js — Vess's debrief for Bench 1 (`unit10/q1-halves`: Oxidation Numbers & Redox).
 *
 *   beat 1 (t <= 0.26)  Zn transfers 2 electrons to Cu²⁺ (OIL RIG: oxidation is loss, reduction is gain; 0 to +2 and +2 to 0)
 *   beat 2 (t <= 0.50)  Oxidation numbers in neutral molecules (CO₂: C = +4) and polyatomic ions (MnO₄⁻: Mn = +7)
 *   beat 3 (t <= 0.76)  Uncluttered OIL RIG & oxidizing/reducing agent transfer diagram:
 *                       Atom A —e⁻→ Atom B, labeled "Loses electrons / Is oxidized / Reducing agent"
 *                       and "Gains electrons / Is reduced / Oxidizing agent"
 *   beat 4 (t >  0.76)  Redox vs. non-redox reactions (A and C change oxidation numbers; B and D do not)
 */

import { SPECIES, oxNumber } from '../learn/engine/celldata.js';
import { oxText } from '../learn/engine/celldata-q1.js';
import { C, text, ground, win, ease, disc, line } from './story-kit.js';

const E_R = 11;

function electron(ctx, x, y, label = 'e⁻') {
  disc(ctx, x, y, E_R, C.amber);
  text(ctx, label, x, y, { size: 14, color: '#0d0c0a', weight: 700 });
}

const tagNum = (ctx, n, x, y, color = C.amber) => text(ctx, oxText(n), x, y, { size: 30, color, weight: 700 });
const arch = (a, b, p, lift = 75) => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - Math.sin(Math.PI * p) * lift });

function body(ctx, id, x, y, r, fill, customLabel = null) {
  disc(ctx, x, y, r, fill);
  text(ctx, customLabel || SPECIES[id]?.text || id, x, y, { size: Math.round(r * 0.56), color: '#16140f', weight: 700 });
}

function halfJoin(ctx, w, h, t) {
  ground(ctx, w, h);

  /* ---- beat 1: electron transfer & OIL RIG ---- */
  if (t <= 0.26) {
    text(ctx, 'OIL RIG — Oxidation Is Loss · Reduction Is Gain', w / 2, 40, { size: 24, color: C.amber, weight: 700 });
    const zn = { x: 230, y: 290 }; const cu = { x: 730, y: 290 };
    const ps = [0, 1].map(i => ease(win(t, 0.03 + i * 0.07, 0.16 + i * 0.07)));
    const crossed = ps.filter(p => p >= 0.5).length;
    body(ctx, 'Zn', zn.x, zn.y, 58, '#8f9ca4');
    body(ctx, 'Cu2+', cu.x, cu.y, 58, '#4f86a8');
    ps.forEach((p, i) => {
      const home = { x: zn.x + 78, y: zn.y - 30 + i * 60 };
      const away = { x: cu.x - 78, y: cu.y - 30 + i * 60 };
      const q = arch(home, away, p, 65);
      electron(ctx, q.x, q.y);
    });
    text(ctx, 'zinc (oxidized)', zn.x, zn.y + 92, { size: 22, color: C.dust });
    text(ctx, 'copper ion (reduced)', cu.x, cu.y + 92, { size: 22, color: C.dust });
    tagNum(ctx, 0 + crossed, zn.x, zn.y - 96);
    tagNum(ctx, 2 - crossed, cu.x, cu.y - 96);
    text(ctx, 'oxidation number', w / 2, 118, { size: 20, color: C.dim });
    text(ctx, `${crossed} electron${crossed === 1 ? '' : 's'} crossed`, w / 2, 468, { size: 22, color: C.dust });
    return;
  }

  /* ---- beat 2: oxidation numbers in molecules and polyatomic ions ---- */
  if (t <= 0.50) {
    const p = ease(win(t, 0.28, 0.45));
    text(ctx, 'Oxidation Numbers Add Up to Total Charge', w / 2, 40, { size: 24, color: C.dust, weight: 700 });
    const cOx = oxNumber('CO2', 'C');
    const mnOx = oxNumber('MnO4', 'Mn');

    // Left: CO₂ (neutral)
    const lx = 250; const ly = 240;
    line(ctx, lx - 84, ly, lx + 84, ly, C.steel, 5);
    body(ctx, 'O', lx - 84, ly, 34, '#d9534f', 'O −2');
    body(ctx, 'O', lx + 84, ly, 34, '#d9534f', 'O −2');
    body(ctx, 'C', lx, ly, 42, '#9098a4', p > 0.5 ? `C ${oxText(cOx)}` : 'C ?');
    text(ctx, 'CO₂  (neutral: charge 0)', lx, 128, { size: 22, color: C.text, weight: 700 });
    text(ctx, `C + 2(−2) = 0   →   C = ${oxText(cOx)}`, lx, 360, { size: 24, color: C.amber, weight: 700 });

    // Right: MnO₄⁻ (polyatomic ion, charge -1)
    const rx = 710; const ry = 240;
    const offs = [[-72, -56], [72, -56], [-72, 56], [72, 56]];
    for (const [dx, dy] of offs) line(ctx, rx, ry, rx + dx, ry + dy, C.steel, 4);
    for (const [dx, dy] of offs) body(ctx, 'O', rx + dx, ry + dy, 28, '#d9534f', 'O −2');
    body(ctx, 'Mn', rx, ry, 42, '#a85ca0', p > 0.5 ? `Mn ${oxText(mnOx)}` : 'Mn ?');
    text(ctx, 'MnO₄⁻  (ion: charge −1)', rx, 128, { size: 22, color: C.text, weight: 700 });
    text(ctx, `Mn + 4(−2) = −1   →   Mn = ${oxText(mnOx)}`, rx, 360, { size: 24, color: C.amber, weight: 700 });
    text(ctx, 'O = −2   ·   Sum of oxidation numbers = overall charge', w / 2, 466, { size: 21, color: C.dust });
    return;
  }

  /* ---- beat 3: uncluttered OIL RIG & oxidizing/reducing agent diagram ---- */
  if (t <= 0.76) {
    const p = ease(win(t, 0.53, 0.72));
    text(ctx, 'OIL RIG — Reducing and Oxidizing Agents', w / 2, 42, { size: 26, color: C.amber, weight: 700 });

    const lx = 250; const rx = 710; const ay = 215;
    // Clean transfer arrow between Atom A and Atom B
    line(ctx, lx + 84, ay, rx - 88, ay, C.amber, 5);
    line(ctx, rx - 110, ay - 16, rx - 84, ay, C.amber, 5);
    line(ctx, rx - 110, ay + 16, rx - 84, ay, C.amber, 5);

    body(ctx, 'A', lx, ay, 58, '#b66a3e', 'Atom A');
    body(ctx, 'B', rx, ay, 58, '#4f86a8', 'Atom B');

    const q = arch({ x: lx + 84, y: ay }, { x: rx - 88, y: ay }, p, 52);
    electron(ctx, q.x, q.y, 'e⁻');
    text(ctx, 'electron transfer', w / 2, ay - 76, { size: 20, color: C.dust });

    // Uncluttered 3-line labels under each atom
    text(ctx, 'Loses electrons', lx, 336, { size: 24, color: C.text, weight: 700 });
    text(ctx, 'Is oxidized', lx, 378, { size: 24, color: C.amber, weight: 700 });
    text(ctx, 'Reducing agent', lx, 422, { size: 26, color: C.green, weight: 700 });

    text(ctx, 'Gains electrons', rx, 336, { size: 24, color: C.text, weight: 700 });
    text(ctx, 'Is reduced', rx, 378, { size: 24, color: C.amber, weight: 700 });
    text(ctx, 'Oxidizing agent', rx, 422, { size: 26, color: '#7cc4e8', weight: 700 });
    return;
  }

  /* ---- beat 4: spotting redox vs non-redox ---- */
  text(ctx, 'A Reaction Is Redox Only If Oxidation Numbers Change', w / 2, 42, { size: 24, color: C.dust, weight: 700 });
  const rows = [
    ['A: Zn + CuSO₄ → ZnSO₄ + Cu', 'Zn 0 → +2,  Cu +2 → 0', 'REDOX', C.green],
    ['B: AgNO₃ + NaCl → AgCl + NaNO₃', 'no oxidation number changes', 'not redox', C.dim],
    ['C: Mg + 2 HCl → MgCl₂ + H₂', 'Mg 0 → +2,  H +1 → 0', 'REDOX', C.green],
    ['D: NaOH + HCl → NaCl + H₂O', 'no oxidation number changes', 'not redox', C.dim]
  ];
  rows.forEach(([eq, detail, badge, col], i) => {
    const y = 138 + i * 90;
    ctx.fillStyle = '#171511';
    ctx.fillRect(80, y - 32, 800, 68);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.strokeRect(80, y - 32, 800, 68);
    text(ctx, eq, 106, y - 6, { size: 22, color: C.text, align: 'left', weight: 700 });
    text(ctx, detail, 106, y + 20, { size: 18, color: C.dust, align: 'left' });
    text(ctx, badge, 854, y + 2, { size: 22, color: col, align: 'right', weight: 700 });
  });
}

export const BRINEWIRE_Q1_SCENES = { 'half-join': halfJoin };

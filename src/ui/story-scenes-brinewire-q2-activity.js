/**
 * story-scenes-brinewire-q2-activity.js — Vess's debrief for Bench 2 (`unit10/q2-activity`: Balancing Redox Reactions).
 *
 * `dip-order`: registered key in `story-scenes.js`, now depicting Bench 2's acid & base redox balancing:
 *   beat 1 (t <= 0.26)  Half-reactions balance charge with electrons (Zn -> Zn²⁺ + 2 e⁻, Cu²⁺ + 2 e⁻ -> Cu)
 *   beat 2 (t <= 0.50)  Electrons cannot disappear: 2 Al emits 6 e⁻, 3 Cu²⁺ absorbs 6 e⁻
 *   beat 3 (t <= 0.74)  Balancing in acid: MnO₄⁻ + 8 H⁺ + 5 e⁻ -> Mn²⁺ + 4 H₂O with 5 Fe²⁺ (charge +17 each side)
 *   beat 4 (t >  0.74)  Balancing in base: add OH⁻ to neutralize H⁺ and cancel water (MnO₄⁻ + 2 H₂O + 3 e⁻ -> MnO₂ + 4 OH⁻)
 */

import { SPECIES, matchElectrons } from '../learn/engine/celldata.js';
import { HALF, overall, oxText } from '../learn/engine/celldata-q1.js';
import { C, text, ground, win, ease, disc, line } from './story-kit.js';

const E_R = 9;
function electron(ctx, x, y) { disc(ctx, x, y, E_R, C.amber); }
const arch = (a, b, p, lift = 55) => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - Math.sin(Math.PI * p) * lift });

function body(ctx, id, x, y, r, fill) {
  disc(ctx, x, y, r, fill);
  text(ctx, SPECIES[id]?.text || id, x, y, { size: Math.round(r * 0.56), color: '#16140f', weight: 700 });
}

function dipOrder(ctx, w, h, t) {
  ground(ctx, w, h);

  /* ---- beat 1: simple half-reactions balance charge ---- */
  if (t <= 0.26) {
    const p = ease(win(t, 0.03, 0.22));
    text(ctx, 'Half-Reactions Balance Atoms and Charge', w / 2, 40, { size: 24, color: C.dust, weight: 700 });
    const n = Math.round(p * 2);
    const halves = [
      { x: 250, name: 'Oxidation: Zn → Zn²⁺ + 2 e⁻', l: [['Zn', 1]], r: [['Zn2+', 1]], eSide: 'right' },
      { x: 710, name: 'Reduction: Cu²⁺ + 2 e⁻ → Cu', l: [['Cu2+', 1]], r: [['Cu', 1]], eSide: 'left' }
    ];
    halves.forEach(hf => {
      text(ctx, hf.name, hf.x, 108, { size: 22, color: C.amber, weight: 700 });
      const xs = { l: hf.x - 125, r: hf.x + 125 };
      line(ctx, hf.x - 36, 235, hf.x + 36, 235, C.steel, 3);
      let qL = 0; let qR = 0;
      for (const [id] of hf.l) { body(ctx, id, xs.l - (hf.eSide === 'left' ? 48 : 0), 235, 40, id === 'Zn' ? '#8f9ca4' : '#4f86a8'); qL += SPECIES[id].charge; }
      for (const [id] of hf.r) { body(ctx, id, xs.r + (hf.eSide === 'right' ? -48 : 0), 235, 40, id === 'Zn2+' ? '#8f9ca4' : '#b66a3e'); qR += SPECIES[id].charge; }
      for (let i = 0; i < n; i++) {
        const ex = hf.eSide === 'left' ? xs.l + 14 + i * 26 : xs.r + 34 + i * 26;
        electron(ctx, ex, 235);
        if (hf.eSide === 'left') qL -= 1; else qR -= 1;
      }
      text(ctx, `charge ${oxText(qL)}`, xs.l, 336, { size: 26, color: qL === qR ? C.green : C.amber, weight: 700 });
      text(ctx, `charge ${oxText(qR)}`, xs.r, 336, { size: 26, color: qL === qR ? C.green : C.amber, weight: 700 });
    });
    if (p > 0.95) text(ctx, '2 electrons emitted, 2 electrons absorbed', w / 2, 456, { size: 25, color: C.green, weight: 700 });
    return;
  }

  /* ---- beat 2: electrons cannot disappear (2 Al and 3 Cu²⁺ -> 6 e⁻) ---- */
  if (t <= 0.50) {
    const p = win(t, 0.28, 0.47);
    const m = matchElectrons(3, 2);
    text(ctx, 'Electrons Cannot Disappear: Emitted = Absorbed', w / 2, 40, { size: 24, color: C.dust, weight: 700 });
    const als = Array.from({ length: m.a }, (_, i) => ({ x: 175, y: 190 + i * 145 }));
    const cus = Array.from({ length: m.b }, (_, i) => ({ x: 785, y: 135 + i * 115 }));
    als.forEach(a => body(ctx, 'Al', a.x, a.y, 46, '#bcc0c2'));
    cus.forEach(c => body(ctx, 'Cu2+', c.x, c.y, 46, '#4f86a8'));
    const total = m.electrons;
    let emitted = 0; let absorbed = 0;
    for (let k = 0; k < total; k++) {
      const from = als[Math.floor(k / 3)]; const to = cus[Math.floor(k / 2)];
      const pk = ease(win(p, (k / total) * 0.7, (k / total) * 0.7 + 0.3));
      const a = { x: from.x + 60, y: from.y - 20 + (k % 3) * 22 };
      const b = { x: to.x - 60, y: to.y - 12 + (k % 2) * 24 };
      const q = arch(a, b, pk, 38);
      electron(ctx, q.x, q.y);
      if (pk > 0.02) emitted++;
      if (pk >= 0.98) absorbed++;
    }
    text(ctx, `${als.length} Al`, 175, 470, { size: 24, color: C.dust });
    text(ctx, `${cus.length} Cu²⁺`, 785, 470, { size: 24, color: C.dust });
    text(ctx, `electrons emitted ${emitted}`, w / 2, 398, { size: 26, color: C.amber, weight: 700 });
    text(ctx, `electrons absorbed ${absorbed}`, w / 2, 444, { size: 26, color: C.green, weight: 700 });
    return;
  }

  /* ---- beat 3: balancing in acid (MnO₄⁻ + 8 H⁺ + 5 Fe²⁺) ---- */
  if (t <= 0.74) {
    const p = win(t, 0.52, 0.70);
    const mn = HALF.mn(); const fe = HALF.fe();
    const m = matchElectrons(mn.eLeft, 1);
    const o = overall(fe, m.b, mn, m.a);
    text(ctx, 'Acidic Solution: O with H₂O · H with H⁺ · Charge with e⁻', w / 2, 40, { size: 23, color: C.dust, weight: 700 });
    const mnPos = { x: 750, y: 265 };
    body(ctx, 'MnO4', mnPos.x, mnPos.y, 64, '#a85ca0');
    let arrived = 0;
    for (let k = 0; k < m.b; k++) {
      const pos = { x: 155, y: 112 + k * 78 };
      const pk = ease(win(p, k * 0.14, k * 0.14 + 0.3));
      const gone = pk >= 0.5;
      body(ctx, gone ? 'Fe3+' : 'Fe2+', pos.x, pos.y, 28, gone ? '#c08050' : '#8bb06a');
      const q = arch({ x: pos.x + 38, y: pos.y }, { x: mnPos.x - 76, y: mnPos.y + (k - 2) * 12 }, pk, 18);
      electron(ctx, q.x, q.y);
      if (pk >= 0.98) arrived++;
    }
    text(ctx, `Mn ${oxText(7 - arrived)}`, mnPos.x, mnPos.y - 96, { size: 30, color: C.amber, weight: 700 });
    text(ctx, 'MnO₄⁻ + 8 H⁺ + 5 e⁻ → Mn²⁺ + 4 H₂O', w / 2, 430, { size: 22, color: C.text, weight: 700 });
    if (p > 0.85) {
      text(ctx, `overall charge +${o.charge.left} on both sides`, w / 2, 474, { size: 24, color: C.green, weight: 700 });
    }
    return;
  }

  /* ---- beat 4: balancing in basic solution ---- */
  text(ctx, 'Basic Solution: Neutralize H⁺ with OH⁻ and Cancel Water', w / 2, 42, { size: 23, color: C.dust, weight: 700 });
  const steps = [
    ['1. Balance in acid:', 'MnO₄⁻ + 4 H⁺ + 3 e⁻ → MnO₂ + 2 H₂O', C.text],
    ['2. Add 4 OH⁻ to both sides:', 'MnO₄⁻ + 4 H₂O + 3 e⁻ → MnO₂ + 2 H₂O + 4 OH⁻', C.amber],
    ['3. Cancel 2 H₂O:', 'MnO₄⁻ + 2 H₂O + 3 e⁻ → MnO₂ + 4 OH⁻', C.green],
    ['Same method for ClO⁻:', 'ClO⁻ + H₂O + 2 e⁻ → Cl⁻ + 2 OH⁻', '#7cc4e8']
  ];
  steps.forEach(([lbl, eq, col], i) => {
    const y = 136 + i * 92;
    ctx.fillStyle = '#171511';
    ctx.fillRect(72, y - 34, 816, 70);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.strokeRect(72, y - 34, 816, 70);
    text(ctx, lbl, 96, y - 8, { size: 19, color: C.dust, align: 'left', weight: 700 });
    text(ctx, eq, 96, y + 20, { size: 23, color: col, align: 'left', weight: 700 });
  });
}

export const BRINEWIRE_Q2_SCENES = { 'dip-order': dipOrder };

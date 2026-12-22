/**
 * story-scenes-verdigris-boss.js — the finale painter of `boss-leach` (Verdigris), spread into `SCENES` (`story-scenes.js`) through `legacy()`.
 * A 960-wide plate, a pure function of `t`; every number on screen is worked out from what is drawn by `engine/phdata.js`.
 *
 * `leach-open`, a phase a slide: the H₃O⁺ and OH⁻ of the three flasks as bars; the H₃O⁺ of the three acids as bars; the ions
 * of the salts trading H⁺ with water; ammonia titrated with acid, the methyl red window shaded; the ammonium and ammonia buffer.
 */

import { scaleSolution, weakAcid, ACIDS, INDICATORS, titrationML, indicatorWindowML, fmt, sciTex, BASES } from '../learn/engine/phdata.js';
import { paintVerdigrisAnim } from './verdigris-anims.js';
import { C, text, ground, win, ease } from './story-kit.js';

const H_INK = '#d99423'; const OH_INK = '#6f8fb0';
const FLASKS = [
  { name: 'HCl, 25 °C', solute: { id: 'hcl', c: 2.8e-7, T: 25 } },
  { name: 'Water, 60 °C', solute: { id: 'water', c: 0, T: 60 } },
  { name: 'NaOH, 60 °C', solute: { id: 'naoh', c: 8.6e-7, T: 60 } }
];
const ACIDSET = [['Formic acid', 'formic', 0.050], ['Acetic acid', 'acetic', 0.10], ['Hydrofluoric acid', 'hf', 0.0010]];
const AMMONIA = { analyte: { type: 'weakBase', Kb: BASES.nh3.Kb }, c0: 0.100, V0: 25, ct: 0.100 };

function leachOpen(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const replay = name => paintVerdigrisAnim(ctx, name, { x: 40, y: 34, w: w - 80, h: h * 0.72 }, { clock: clock || 4 });
  if (t < 0.20) {
    const p = ease(win(t, 0.02, 0.16));
    FLASKS.forEach((f, i) => {
      const s = scaleSolution(f.solute);
      const x = 70 + i * 300; const base = 360; const W = 100;
      text(ctx, f.name, x + W, 84, { size: 22, color: C.text, weight: 700 });
      [['$\\ce{H3O+}$', s.h, H_INK, 0], ['$\\ce{OH-}$', s.oh, OH_INK, 1]].forEach(([n, v, ink, k]) => {
        const len = (v / 9.6e-7) * 210 * p;
        ctx.fillStyle = ink; ctx.fillRect(x + k * 110, base - len, 80, Math.max(1, len));
        text(ctx, n, x + k * 110 + 40, base + 20, { size: 18, color: C.dust });
        text(ctx, `$${sciTex(v, 2)}$`, x + k * 110 + 40, base - len - 16, { size: 18, color: C.dust });
      });
      text(ctx, `pH ${fmt(s.pH, 2)}`, x + W, 420, { size: 24, color: C.amber, weight: 700 });
    });
    return;
  }
  if (t < 0.40) {
    const p = ease(win(t, 0.22, 0.36));
    ACIDSET.forEach(([name, id, c], i) => {
      const r = weakAcid(ACIDS[id].Ka, c);
      const y = 120 + i * 120;
      text(ctx, `${name}, ${c === 0.05 ? '0.050' : c === 0.1 ? '0.10' : '0.0010'} M`, 340, y, { size: 22, color: C.text, weight: 700, align: 'right' });
      const len = (r.h / 0.0035) * 300 * p;
      ctx.fillStyle = H_INK; ctx.fillRect(360, y - 22, Math.max(1, len), 44);
      text(ctx, `$${sciTex(r.h, 2)}$ M, pH ${fmt(r.pH, 2)}`, 360 + len + 14, y, { size: 20, color: C.amber, weight: 700, align: 'left' });
    });
    return;
  }
  if (t < 0.60) { replay('give-take'); return; }
  if (t < 0.80) {
    const p = ease(win(t, 0.62, 0.76));
    const x = 130; const y = 50; const W = 700; const H = 350; const maxV = 40;
    const X = v => x + (v / maxV) * W; const Y = pH => y + H - (pH / 14) * H;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(x, y, W, H);
    ctx.strokeStyle = C.steel; ctx.strokeRect(x + 0.5, y + 0.5, W - 1, H - 1);
    for (let pH = 0; pH <= 14; pH += 2) text(ctx, String(pH), x - 18, Y(pH), { size: 18, color: C.dust });
    for (let v = 0; v <= maxV; v += 10) text(ctx, String(v), X(v), y + H + 22, { size: 18, color: C.dust });
    text(ctx, 'pH', x - 50, y + H / 2, { size: 20, color: C.dust }); text(ctx, 'mL', x + W + 24, y + H + 22, { size: 18, color: C.dust });
    const mr = indicatorWindowML(AMMONIA, INDICATORS.methylRed);
    ctx.fillStyle = 'rgba(229,155,36,0.22)'; ctx.fillRect(X(mr.from), y, Math.max(3, X(mr.to) - X(mr.from)), H);
    ctx.strokeStyle = C.amber; ctx.lineWidth = 3; ctx.beginPath();
    for (let v = 0; v <= maxV * p + 1e-9; v += 0.1) { const q = titrationML(AMMONIA, v); if (v === 0) ctx.moveTo(X(v), Y(q)); else ctx.lineTo(X(v), Y(q)); }
    ctx.stroke(); ctx.lineWidth = 1;
    return;
  }
  replay('order-buffer');
}

export const VERDIGRIS_BOSS_SCENES = { 'leach-open': leachOpen };

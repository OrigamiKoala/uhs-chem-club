/**
 * kits/lode-lead.js — the clips a Lodestone predict stage plays before the guess (`lodelead`): a neighbouring case, moving by itself, with no
 * control. Each scene is a pure function of `b.clock`, looping.
 */

import { registerFixture } from './lode-registry.js';
import { C, frameOf, say, title, orbital } from './lode-draw.js';
import { fillLevel, SQ_DIRS } from '../../engine/lodedata.js';

export function lodeLeadFixture(id, at, { scene, title: ttl = 'Setup', w = 60, h = 30 } = {}) {
  return { id, kind: 'lodelead', label: ttl, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { scene } };
}

const bar = (ctx, F, x, base, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(F.x(x), F.y(base - h), F.len(w), F.len(h)); };

const tube = (ctx, F, x, y, w, h, col, label) => {
  ctx.fillStyle = col; ctx.globalAlpha = 0.9; ctx.fillRect(F.x(x), F.y(y + h * 0.3), F.len(w), F.len(h * 0.7)); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#cfd8de'; ctx.lineWidth = 1.5; ctx.strokeRect(F.x(x), F.y(y), F.len(w), F.len(h)); ctx.lineWidth = 1;
  say(ctx, label, F.x(x + w / 2), F.y(y + h + 2.6), F.size(1.7, 6), { align: 'center', color: C.text, sans: true });
};

const SCENES = {
  /** Two metals in water: copper(II) is blue, nickel(II) green. */
  'metal-colours'(ctx, f, F, t) {
    const p = Math.min(1, (t % 6) / 2);
    const th = Math.max(12, f.size.h * 0.54);
    const tw = Math.max(8, th * 0.62);
    const ty = Math.max(7, (f.size.h - th) * 0.42);
    tube(ctx, F, f.size.w * 0.3 - tw / 2, ty, tw, th, p > 0.3 ? '#8fb4d8' : '#2a2620', '$\\ce{Cu^{2+}}$ in water');
    tube(ctx, F, f.size.w * 0.7 - tw / 2, ty, tw, th, p > 0.7 ? '#5fa36a' : '#2a2620', '$\\ce{Ni^{2+}}$ in water');
  },
  /** Six d electrons with no gap: one in each of the five orbitals, then one pair. */
  'spread-d6'(ctx, f, F, t) {
    const n = Math.min(6, Math.floor((t % 9) / 1.2));
    const occ = fillLevel(5, n);
    const k = Math.min(1.6, Math.max(0.5, f.size.w / 62));
    const bw = 7 * k; const gap = 2 * k; const bh = 6 * k;
    const x0 = (f.size.w - (5 * bw + 4 * gap)) / 2;
    const y0 = (f.size.h - bh) / 2;
    occ.forEach((v, i) => orbital(ctx, F, x0 + i * (bw + gap), y0, bw, bh, v, { colour: C.d3 }));
    say(ctx, `${n} of 6 placed`, F.x(f.size.w - 2.2), F.y(f.size.h - 3), F.size(1.9, 6), { align: 'right', color: C.amber, weight: 600 });
  },
  /** A flat square of four ligands, turned: rotating a model does not make a new substance. */
  'sq-turn'(ctx, f, F, t) {
    const a = (t * 0.9) % (Math.PI * 2);
    const cx = F.x(f.size.w / 2); const cy = F.y(f.size.h / 2);
    const R = F.len(Math.min(f.size.h * 0.36, f.size.w * 0.24));
    const rLig = F.len(Math.max(2.1, Math.min(3.6, f.size.h * 0.08)));
    const cols = ['#7fa04a', '#7fa04a', '#6f8fb0', '#6f8fb0'];
    SQ_DIRS.forEach(([x, y], i) => {
      const px = cx + (x * Math.cos(a) - y * Math.sin(a)) * R; const py = cy + (x * Math.sin(a) + y * Math.cos(a)) * R * 0.58;
      ctx.strokeStyle = C.steel; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(px, py, rLig, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#b88a5a'; ctx.beginPath(); ctx.arc(cx, cy, rLig * 1.15, 0, Math.PI * 2); ctx.fill();
  },
  /** Two hydrogen atoms meet: each brings one electron, in its own colour, and the pair between them is the bond. */
  'h2-bond'(ctx, f, F, t) {
    const p = Math.min(1, (t % 6) / 2.6);
    const k = Math.min(1.5, Math.max(0.5, f.size.h / 30));
    const cy = F.y(f.size.h / 2 + 1.5); const gap = (16 - 9 * p) * k;
    const ax = F.x(f.size.w / 2 - gap); const bx = F.x(f.size.w / 2 + gap);
    if (p > 0.85) { ctx.strokeStyle = C.steel; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ax, cy); ctx.lineTo(bx, cy); ctx.stroke(); ctx.lineWidth = 1; }
    for (const [x, col, dir, dy] of [[ax, '#c98f4a', 1, -1.2 * k], [bx, '#6f8fb0', -1, 1.2 * k]]) {
      ctx.fillStyle = '#d6cebd'; ctx.beginPath(); ctx.arc(x, cy, F.len(3.3 * k), 0, Math.PI * 2); ctx.fill();
      say(ctx, 'H', x, cy, F.size(2.1 * k, 7.5), { align: 'center', color: '#14100c', weight: 800, sans: true });
      const ex = x + dir * F.len((3.4 + 1.4) * k) * (1 - p) + dir * F.len(p * (gap - 0.5 * k));
      const ey = cy + F.len(dy * p);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ex, ey, Math.max(3.4, F.len(1.1 * k)), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f0e8d8'; ctx.stroke();
    }
  },
  /** Two neighbours in the row lose their third electron: one more proton, a higher cost. */
  'ie-ti-v'(ctx, f, F, t) {
    const p = Math.min(1, (t % 6) / 2.5);
    const base = f.size.h - 8; const H = f.size.h - 18;
    const bw = Math.min(18, f.size.w * 0.18);
    const rows = [['$\\ce{Ti^{2+}}$', 22, 2652.5, f.size.w * 0.3 - bw / 2], ['$\\ce{V^{2+}}$', 23, 2830, f.size.w * 0.7 - bw / 2]];
    for (const [name, z, v, x] of rows) {
      const h = (v / 3200) * H * p;
      bar(ctx, F, x, base, bw, h, C.d3);
      if (p >= 1) say(ctx, `${Math.round(v)} kJ/mol`, F.x(x + bw / 2), F.y(base - h - 2), F.size(1.9, 6.5), { align: 'center', color: C.text });
      say(ctx, `${name}, ${z} protons`, F.x(x + bw / 2), F.y(base + 3.2), F.size(2.0, 6.5), { align: 'center', color: C.dust });
    }
  },

  /** Iron's eight outer electrons going in, one by one: 4s first, then 3d. */
  'fill-fe'(ctx, f, F, t) {
    const n = Math.min(8, Math.floor((t % 11) / 1.1));
    const s = Math.min(2, n); const d = Math.max(0, n - 2);
    const occ = [s, ...fillLevel(5, d)];
    const k = Math.min(1.55, Math.max(0.5, Math.min(f.size.w / 62, f.size.h / 30)));
    const bw = 6.5 * k; const gap = 1.6 * k; const bh = 5.4 * k;
    const x0 = (f.size.w - (5 * bw + 4 * gap)) / 2 + 2 * k;
    const y3d = f.size.h * 0.32 - bh / 2;
    const y4s = f.size.h * 0.68 - bh / 2;
    orbital(ctx, F, x0, y4s, bw, bh, occ[0], { colour: C.s4 });
    say(ctx, '4s', F.x(x0 - 1.5), F.y(y4s + bh / 2), F.size(2.1 * k, 6.5), { align: 'right', color: C.s4, weight: 700 });
    for (let i = 0; i < 5; i++) orbital(ctx, F, x0 + i * (bw + gap), y3d, bw, bh, occ[i + 1], { colour: C.d3 });
    say(ctx, '3d', F.x(x0 - 1.5), F.y(y3d + bh / 2), F.size(2.1 * k, 6.5), { align: 'right', color: C.d3, weight: 700 });
    say(ctx, `${n} of 8 in`, F.x(f.size.w - 2.6), F.y(f.size.h - 3.2), F.size(2.0, 6.5), { align: 'right', color: C.amber, weight: 600 });
  },

  /** The ladder split by a wide gap, empty, with six electrons waiting beside it: where they go is the question, so none goes in. */
  'd6-split'(ctx, f, F, t) {
    const k = Math.min(1.55, Math.max(0.5, Math.min(f.size.w / 62, f.size.h / 30)));
    const bw = 6.5 * k; const gap = 1.6 * k; const bh = 5.4 * k;
    const x0 = f.size.w * 0.16;
    const yLow = f.size.h - bh - 5; const yUp = 8.5;
    for (let i = 0; i < 3; i++) orbital(ctx, F, x0 + i * (bw + gap), yLow, bw, bh, 0, { colour: C.d3 });
    for (let i = 0; i < 2; i++) orbital(ctx, F, x0 + (bw + gap) * 0.5 + i * (bw + gap), yUp, bw, bh, 0, { colour: C.d3 });
    const gx = x0 + 3 * (bw + gap) + 1.5;
    ctx.strokeStyle = C.amber; ctx.setLineDash([2, 2]);
    ctx.beginPath(); ctx.moveTo(F.x(gx), F.y(yLow)); ctx.lineTo(F.x(gx), F.y(yUp + bh)); ctx.stroke(); ctx.setLineDash([]);
    // Six electrons in a column at right, each bobbing a little, waiting.
    const ex0 = f.size.w * 0.78;
    for (let k2 = 0; k2 < 6; k2++) {
      const x = ex0 + (k2 % 2) * 4.5 * k; const y = yUp + 2 + Math.floor(k2 / 2) * 6.5 * k + Math.sin(t * 2 + k2) * 0.6;
      ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(2.4, F.len(0.95 * k)), 0, Math.PI * 2); ctx.fill();
    }
  },
  'd6-equal'(ctx, f, F, t) {
    const n = Math.min(6, Math.floor((t % 9) / 1.1));
    const occ = fillLevel(5, n);
    for (let i = 0; i < 5; i++) orbital(ctx, F, 9 + i * 7.6, 15, 6, 5.5, occ[i], { colour: C.d3 });
    if (n === 6) say(ctx, '4 alone, 1 pair', F.x(f.size.w - 2.2), F.y(f.size.h - 3), F.size(1.9, 6), { align: 'right', color: C.amber, weight: 600 });
    else say(ctx, `${n} of 6 in`, F.x(f.size.w - 2.2), F.y(f.size.h - 3), F.size(1.9, 6), { align: 'right', color: C.dim });
  }
};

function paintLead(ctx, f, state, b) {
  const F = frameOf(b);
  title(ctx, f, F, b);
  SCENES[f.props.scene]?.(ctx, f, F, b.clock || 0, b);
}

export const addLeadScene = (name, fn) => { SCENES[name] = fn; };
registerFixture('lodelead', { paint: paintLead, live: () => true });

/**
 * kits/instrument-rigs.js — the solid apparatus that stands beside the glass of an instrument (`instrument.js`) at 3D On, made of the labware the
 * worlds' laboratories are furnished with, and its flat twin at 3D Off.
 *
 *   burette          a burette in its clamp, over a glass:            { x, y, h, level, tint }
 *   cell             two metal strips in two glasses, a salt bridge between them, two leads and a cased meter
 *   strip, probe     one strip or one glass electrode standing in a glass
 *
 * Everything is in the fixture's units (one unit is a centimeter of the labware's own measure), at the place the flat picture draws it.
 */

import { INKS } from './graph-draw.js';
import { standAt } from './instrument.js';

const CM = 100;
/** The metals the strips are cut from: flat ink, and the solid's own color, roughness. */
export const METAL = Object.freeze({
  cu: ['#b8693a', '#b8693a', 0.36], ag: ['#c9ccd0', '#d3d4d2', 0.24], zn: ['#8f9aa3', '#8f979c', 0.52], fe: ['#6f7378', '#63666a', 0.48], pt: ['#b6b9bb', '#b9bab8', 0.2], pb: ['#7d838a', '#70757b', 0.6], au: ['#c9a04a', '#c79a3c', 0.24]
});

/* ------------------------------------------------------------------ flat */

export function flatStrip(ctx, F, { x, y0, y1, metal, w = 3 }) {
  ctx.fillStyle = METAL[metal][0]; ctx.fillRect(F.x(x - w / 2), F.y(y0), F.len(w), F.len(y1 - y0));
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(F.x(x - w / 2), F.y(y0), F.len(w), F.len(y1 - y0));
}
const stroke = (ctx, F, pts, color, w) => { ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.4, F.len(w)); ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(F.x(x), F.y(y)) : ctx.moveTo(F.x(x), F.y(y)))); ctx.stroke(); ctx.lineWidth = 1; };

/** The flat cell: strips, bridge, leads and meter, over glasses `a` and `b` (their windows). */
export function flatCell(ctx, F, { a, b, left, right, meter, needle = 0 }) {
  const ax = a.x + a.w * 0.3; const bx = b.x + b.w * 0.7; const top = a.y - 4;
  stroke(ctx, F, [[ax, top], [ax, meter.y], [meter.x - 6, meter.y]], '#6e2f22', 0.7); stroke(ctx, F, [[bx, top], [bx, meter.y], [meter.x + 6, meter.y]], '#3b3a37', 0.7);
  flatStrip(ctx, F, { x: ax, y0: top, y1: a.y + a.h * 0.86, metal: left }); flatStrip(ctx, F, { x: bx, y0: top, y1: b.y + b.h * 0.86, metal: right });
  const p = a.x + a.w * 0.76; const q = b.x + b.w * 0.24; const deep = a.y + a.h * 0.55;
  stroke(ctx, F, [[p, deep], [p, a.y - 2], [q, a.y - 2], [q, deep]], '#8a96a6', 3.2); stroke(ctx, F, [[p, deep], [p, a.y - 2], [q, a.y - 2], [q, deep]], '#cfc8b4', 2.2);
  ctx.fillStyle = '#3a2f26'; ctx.fillRect(F.x(meter.x - 7), F.y(meter.y - 5), F.len(14), F.len(10));
  ctx.fillStyle = '#c9c3b2'; ctx.beginPath(); ctx.arc(F.x(meter.x), F.y(meter.y + 0.4), F.len(4), 0, Math.PI * 2); ctx.fill();
  const t = -Math.PI / 2 + needle; stroke(ctx, F, [[meter.x, meter.y + 0.4], [meter.x + Math.cos(t) * 3.4, meter.y + 0.4 + Math.sin(t) * 3.4]], '#2b241d', 0.45);
}

export function flatBurette(ctx, F, { x, y0, y1, level = 0.7, tint = '#5f86a0' }) {
  const w = 2.6; const h = y1 - y0;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(x - w / 2), F.y(y0), F.len(w), F.len(h * 0.84));
  ctx.globalAlpha = 0.7; ctx.fillStyle = tint; ctx.fillRect(F.x(x - w / 2), F.y(y0 + h * 0.84 * (1 - level)), F.len(w), F.len(h * 0.84 * level)); ctx.globalAlpha = 1;
  ctx.strokeStyle = INKS.steel; ctx.strokeRect(F.x(x - w / 2), F.y(y0), F.len(w), F.len(h * 0.84));
  ctx.fillStyle = INKS.steel; ctx.fillRect(F.x(x - 2.6), F.y(y0 + h * 0.86), F.len(5.2), F.len(1)); ctx.fillRect(F.x(x - 0.4), F.y(y0 + h * 0.84), F.len(0.8), F.len(h * 0.16));
}

/* ------------------------------------------------------------------ solid */

const metals = std => { const made = {}; return id => (made[id] ||= std({ color: METAL[id][1], roughness: METAL[id][2], metalness: 0.88 })); };

/** A strip of sheet metal: its edges rolled, a hole punched for the lead, a spring clip on it. */
function strip(L, M, mat, h, w = 0.022) { L.slab(mat, w, h, 0.0016, 0, h / 2, 0, 0.0006); L.slab(M.brass, w * 0.62, 0.014, 0.008, 0, h - 0.006, 0, 0.002); L.screw(M.nickel, 0.0034, 0, h - 0.006, 0.0045); }

/** A voltmeter in an oak case, its face laid back toward the reader: bezel, card, needle, two brass terminals. */
export function meterPiece(L, M, needle) {
  L.board(0.15, 0.05, 0.1, 0, 0.026, 0, { grain: 'x', mat: M.oak }); L.slab(M.black, 0.138, 0.008, 0.088, 0, 0.055, 0, 0.002);
  L.at(-0.012, 0.062, -0.004, { rot: [-Math.PI / 2 + 0.16, 0, 0] }, () => L.dial(0.037, { needle }));
  for (const s of [-1, 1]) { L.lathe(M.brass, L.soft([[0.007, 0], [0.007, 0.004], [0.0045, 0.006], [0.0045, 0.012], [0.0062, 0.014], [0.0062, 0.022], [0, 0.0235]], 0.0008), 0.052, 0.058, s * 0.022, { n: 16 }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) L.screw(M.brass, 0.0032, a * 0.064, 0.059, b * 0.04, [0, 0, 0]);
}

/**
 * `want(f, state)`: { cell: { a, b, left, right, meter, needle }, burettes: [...], strips: [{ x, y, h, metal }], probe: { x, y, h } }.
 * Every part is rebuilt only when what it shows has changed.
 */
export const rigWith = want => ({ L, M, piece, drop, std }) => {
  const metal = metals(std); const gel = std({ color: '#cfc8b4', roughness: 0.55, transparent: true, opacity: 0.86 }); const liquids = new Map();
  const liquid = tint => { if (!liquids.has(tint)) liquids.set(tint, std({ color: tint, roughness: 0.06, transparent: true, opacity: 0.62, depthWrite: false })); return liquids.get(tint); };
  let key = ''; let made = [];
  const cell = r => {
    const { a, b } = r; const H = Math.min(a.tall ?? a.h, 40) * 0.86; const ay = standAt(a); const by = standAt(b);
    const ax = a.x + a.w * 0.3; const bx = b.x + b.w * 0.7; const px = a.x + a.w * 0.76; const qx = b.x + b.w * 0.24; const up = (H + 5) / CM;
    made.push(piece(ax, 1.2, ay - 2, CM, () => strip(L, M, metal(r.left), up)), piece(bx, 1.2, by - 2, CM, () => strip(L, M, metal(r.right), up)));
    made.push(piece(px, 0, ay, CM, () => {
      const d = (qx - px) / CM; const low = (H * 0.42) / CM; const top = (H + 3.4) / CM; const R = 0.018;
      const path = [[0, low, 0], [0, top - R * 1.6, 0], [0, top - R * 0.5, 0], [R * 0.5, top, 0], [R * 1.6, top, 0], [d - R * 1.6, top, 0], [d - R * 0.5, top, 0], [d, top - R * 0.5, 0], [d, top - R * 1.6, 0], [d, low, 0]];
      L.bent(M.glass, path, 0.0085, 16, 60); L.bent(gel, path, 0.0066, 12, 54);
      for (const x of [0, d]) { L.lathe(M.sheet, [[0.0076, 0], [0.0072, 0.008], [0, 0.009]], x, low - 0.003, 0, { n: 12 }); L.ring(M.glass, 0.0085, 0.0012, x, low, 0); }
    }));
    const m = r.meter; made.push(piece(m.x, 0, m.y, CM, () => meterPiece(L, M, r.needle ?? 0)));
    const lead = (x, y, s, mat) => made.push(piece(x, 0, y - 2, CM, () => {
      const tx = (m.x + 5.2 - x) / CM; const tz = (m.y + s * 2.2 - (y - 2)) / CM; const y0 = up + 0.008; const y1 = 0.072;
      L.bent(mat, [[0, y0, 0.002], [0, y0 + 0.012, -0.004], [tx * 0.3, y0 + 0.004, tz * 0.35], [tx * 0.74, (y0 + y1) * 0.5, tz * 0.8], [tx * 0.95, y1 + 0.004, tz * 0.98], [tx, y1, tz]], 0.0021, 8, 40);
    }));
    lead(ax, ay, -1, M.gum); lead(bx, by, 1, M.rubber);
  };
  const build = r => {
    for (const g of made) drop(g); made = [];
    if (r.cell) cell(r.cell);
    for (const s of r.strips || []) made.push(piece(s.x, s.lift ?? 1.2, s.y, CM, () => strip(L, M, metal(s.metal), s.h / CM, (s.w ?? 2.2) / CM)));
    for (const q of r.burettes || []) {
      const h = q.h / CM; const lift = q.lift ?? 20;
      made.push(piece(q.x, lift, q.y, CM, () => L.burette(h, { of: liquid(q.tint || '#5f86a0'), level: q.level ?? 0.7, r: h * 0.02 })));
      made.push(piece(q.x, 0, q.y - 8, CM, () => { const all = lift / CM + h; L.stand(all * 0.98, { w: 0.13, d: 0.17 }); for (const k of [0.42, 0.72]) L.clamp(lift / CM + h * k, 0.08, h * 0.02); }));
    }
    if (r.probe) made.push(piece(r.probe.x, r.probe.lift ?? 3, r.probe.y, CM, () => {
      const h = r.probe.h / CM; L.lathe(M.glass, L.soft([[0, 0], [0.004, 0.0012], [0.0056, 0.005], [0.005, 0.0095], [0.0052, 0.014], [0.0052, h * 0.86]], 0.0012), 0, 0, 0, { n: 20 }); L.rod(M.nickel, [0, 0.006, 0], [0, h * 0.84, 0], 0.0007, 6);
      L.lathe(M.black, L.soft([[0.0062, h * 0.84], [0.0074, h * 0.86], [0.0074, h * 0.97], [0.005, h], [0, h]], 0.001), 0, 0, 0, { n: 18 }); L.bent(M.rubber, [[0, h, 0], [0, h + 0.02, -0.004], [0.012, h + 0.03, -0.04], [0.03, 0.03, -0.09], [0.05, 0.003, -0.11]], 0.0022, 8, 34);
    }));
  };
  return { sync(f, state) { const r = want(f, state) || {}; const k = JSON.stringify(r); if (k !== key) { key = k; build(r); } } };
};

/** The flat pH electrode, standing in a glass, its lead running off to the right. */
export function flatProbe(ctx, F, { x, y0, y1 }) {
  ctx.fillStyle = '#8a96a6'; ctx.fillRect(F.x(x - 0.7), F.y(y0), F.len(1.4), F.len(y1 - y0)); ctx.beginPath(); ctx.arc(F.x(x), F.y(y1), F.len(1.2), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2a28'; ctx.fillRect(F.x(x - 1.1), F.y(y0 - 2.6), F.len(2.2), F.len(4)); stroke(ctx, F, [[x, y0 - 2.6], [x, y0 - 4], [x + 5, y0 - 4]], '#3b3a37', 0.6);
}

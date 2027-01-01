/**
 * engine/solid-model.js — solid models described ONCE and drawn twice: as a turned, lacquered model on a stand at 3D On
 * (`table/kits/model-stand.js`) and as a shaded picture of the very same solids at 3D Off (`paintModel` here). Unit cells, molecules and
 * the lobes of an orbital all come from it, for the structure benches of Lanternfall, Ligar and Lodestone.
 *
 * A MODEL is plain data, in its own units, centred near the origin, y up:
 *   { balls: [{ p, r, color, cut? }],            `cut` keeps only what lies inside `box`, and shows the cut face
 *     lobes: [{ p, d, long, wide, color }],      an ellipsoid at `p`, `long` along the unit vector `d`
 *     rods:  [{ a, b, r, color }],
 *     box:   { min, max } | null,                a cell: its edges are drawn when `edges` is not false
 *     reach: number }                            how far it goes from the origin, which sets its size in a window
 *
 * The picture is worked out point by point (each ball, lobe and rod is solved for the line of sight through a pixel and the nearest kept),
 * so a ball cut by a cell's faces shows the same flat cut the solid one has. Pure: no stage, no kit, no THREE.
 */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const len3 = v => Math.hypot(...v);

/** The camera both pictures are judged from: turned `yaw` about the vertical, looking down by `pitch`. Rows are right, up and toward the eye. */
export function viewOf(yaw = 0, pitch = 0.42) {
  const c = Math.cos(yaw); const s = Math.sin(yaw); const cp = Math.cos(pitch); const sp = Math.sin(pitch);
  return [[c, 0, s], [s * sp, cp, -c * sp], [-s * cp, sp, c * cp]];
}
const apply = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

export const rgb = hex => { const n = parseInt(String(hex).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** The cut face of a lacquered ball: the same color, paler and without a shine. */
export const cutColor = hex => `#${rgb(hex).map(v => Math.round(v + (226 - v) * 0.3).toString(16).padStart(2, '0')).join('')}`;

const LIGHT = norm([-0.5, 0.75, 0.62]);
const HALF = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

/** The twelve edges of a box. */
export function boxEdges({ min, max }) {
  const c = (i, j, k) => [i ? max[0] : min[0], j ? max[1] : min[1], k ? max[2] : min[2]]; const out = [];
  for (const a of [0, 1]) for (const b of [0, 1]) out.push([c(0, a, b), c(1, a, b)], [c(a, 0, b), c(a, 1, b)], [c(a, b, 0), c(a, b, 1)]);
  return out;
}

/** Every rod of a model, a cell's edges among them (`edge` marks those). */
export function rodsOf(model) {
  const edge = model.box && model.edges !== false ? boxEdges(model.box).map(([a, b]) => ({ a, b, r: model.edgeR ?? 0.016, color: '#aeb2b3', edge: true })) : [];
  return [...(model.rods || []), ...edge];
}

/** Draw a model into an RGBA buffer `w` by `h`, `k` pixels to one of its units. */
export function raster(model, w, h, k, yaw, pitch) {
  const out = new Uint8ClampedArray(w * h * 4); const deep = new Float32Array(w * h).fill(-1e9); const M = viewOf(yaw, pitch);
  const inv = [0, 1, 2].map(i => [M[0][i], M[1][i], M[2][i]]);
  const world = (u, v, z) => [dot(inv[0], [u, v, z]), dot(inv[1], [u, v, z]), dot(inv[2], [u, v, z])];
  const box = model.box;
  const put = (i, n, color, z, shine) => {
    deep[i] = z;
    const d = Math.max(0, dot(n, LIGHT)); const s = shine * Math.pow(Math.max(0, dot(n, HALF)), 46) * 150; const rim = 1 - 0.34 * Math.pow(1 - Math.max(0, n[2]), 2.2);
    const a = (0.42 + 0.12 * n[1] + 0.62 * d) * rim; const o = i * 4;
    out[o] = color[0] * a + s; out[o + 1] = color[1] * a + s; out[o + 2] = color[2] * a + s; out[o + 3] = 255;
  };
  const over = (c, reach, each) => {
    const x0 = Math.max(0, Math.floor(w / 2 + (c[0] - reach) * k)); const x1 = Math.min(w - 1, Math.ceil(w / 2 + (c[0] + reach) * k));
    const y0 = Math.max(0, Math.floor(h / 2 - (c[1] + reach) * k)); const y1 = Math.min(h - 1, Math.ceil(h / 2 - (c[1] - reach) * k));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) each(y * w + x, (x + 0.5 - w / 2) / k, (h / 2 - y - 0.5) / k);
  };
  /** Where the line of sight through (u, v) is inside the cell: [far, near, the near face's normal]. */
  const through = (u, v) => {
    let lo = -1e9; let hi = 1e9; let face = null; const o = world(u, v, 0);
    for (let i = 0; i < 3; i++) {
      const d = inv[i][2];
      if (Math.abs(d) < 1e-9) { if (o[i] < box.min[i] || o[i] > box.max[i]) return null; continue; }
      const a = (box.min[i] - o[i]) / d; const b = (box.max[i] - o[i]) / d; const near = Math.max(a, b);
      lo = Math.max(lo, Math.min(a, b)); if (near < hi) { hi = near; const n = [0, 0, 0]; n[i] = d > 0 ? 1 : -1; face = n; }
    }
    return lo < hi ? [lo, hi, face] : null;
  };
  for (const b of model.balls || []) {
    const c = apply(M, b.p); const col = rgb(b.color); const pale = rgb(cutColor(b.color));
    over(c, b.r, (i, u, v) => {
      const q = b.r * b.r - (u - c[0]) ** 2 - (v - c[1]) ** 2; if (q <= 0) return;
      const s = Math.sqrt(q); let z = c[2] + s;
      if (b.cut && box) {
        const t = through(u, v); if (!t || t[1] < c[2] - s || t[0] > z) return;
        if (t[1] < z) { z = t[1]; if (z > deep[i]) put(i, apply(M, t[2]), pale, z, 0); return; }
      }
      if (z > deep[i]) put(i, [(u - c[0]) / b.r, (v - c[1]) / b.r, s / b.r], col, z, 1);
    });
  }
  for (const l of model.lobes || []) {
    const c = apply(M, l.p); const d = apply(M, norm(l.d)); const A = 1 / (l.wide * l.wide); const B = 1 / (l.long * l.long) - A; const col = rgb(l.color);
    over(c, Math.max(l.long, l.wide), (i, u, v) => {
      const x = u - c[0]; const y = v - c[1]; const f = x * d[0] + y * d[1];
      const a = A + B * d[2] * d[2]; const b = B * f * d[2]; const e = A * (x * x + y * y) + B * f * f - 1; const q = b * b - a * e; if (q <= 0) return;
      const t = (-b + Math.sqrt(q)) / a; const z = c[2] + t; if (z <= deep[i]) return;
      const g = f + t * d[2]; put(i, norm([A * x + B * g * d[0], A * y + B * g * d[1], A * t + B * g * d[2]]), col, z, 0.8);
    });
  }
  for (const r of rodsOf(model)) {
    const a = apply(M, r.a); const b = apply(M, r.b); const d = sub(b, a); const L = len3(d); if (L < 1e-9) continue; const n = [d[0] / L, d[1] / L, d[2] / L]; const col = rgb(r.color); const R = Math.max(r.r, 0.7 / k);
    over([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L / 2 + R, (i, u, v) => {
      const x = u - a[0]; const y = v - a[1]; const m = x * n[0] + y * n[1]; const aa = 1 - n[2] * n[2]; if (aa < 1e-6) return;
      const bb = -m * n[2]; const cc = x * x + y * y - m * m - R * R; const q = bb * bb - aa * cc; if (q <= 0) return;
      const t = (-bb + Math.sqrt(q)) / aa; const along = m + t * n[2]; if (along < 0 || along > L) return;
      const z = a[2] + t; if (z <= deep[i] + 1e-6) return;
      put(i, norm([x - along * n[0], y - along * n[1], t - along * n[2]]), col, z, 0.7);
    });
  }
  return out;
}

const made = new Map();
const KEEP = 48;
/** The model as a picture, drawn once for each size and turn. Null where there is nothing to draw on (the checks in Node). */
function pictureOf(model, px, yaw, pitch) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const key = `${px}|${yaw.toFixed(3)}|${pitch.toFixed(3)}|${JSON.stringify(model)}`;
  if (made.has(key)) { const c = made.get(key); made.delete(key); made.set(key, c); return c; }
  const c = document.createElement('canvas'); c.width = px; c.height = px; const ctx = c.getContext?.('2d'); if (!ctx?.createImageData) return null;
  const img = ctx.createImageData(px, px); if (!img?.data?.set) return null;
  img.data.set(raster(model, px, px, (px * 0.5) / (model.reach * 1.03), yaw, pitch)); ctx.putImageData(img, 0, 0);
  made.set(key, c); if (made.size > KEEP) made.delete(made.keys().next().value);
  return c;
}

/** The flat picture of a model, in the square of `size` pixels centred on (cx, cy). */
export function paintModel(ctx, model, cx, cy, size, yaw = 0, pitch = 0.42) {
  const pic = pictureOf(model, Math.max(48, Math.min(420, Math.round(size * 1.5))), yaw, pitch);
  if (pic) { ctx.drawImage(pic, cx - size / 2, cy - size / 2, size, size); return; }
  const M = viewOf(yaw, pitch); const k = (size * 0.5) / (model.reach * 1.03);
  for (const r of rodsOf(model)) { const a = apply(M, r.a); const b = apply(M, r.b); ctx.strokeStyle = r.color; ctx.lineWidth = Math.max(1, r.r * 2 * k); ctx.beginPath(); ctx.moveTo(cx + a[0] * k, cy - a[1] * k); ctx.lineTo(cx + b[0] * k, cy - b[1] * k); ctx.stroke(); }
  ctx.lineWidth = 1;
  for (const b of [...(model.balls || []), ...(model.lobes || []).map(l => ({ p: l.p, r: (l.long + l.wide) / 2, color: l.color }))].map(b => ({ ...b, at: apply(M, b.p) })).sort((a, b) => a.at[2] - b.at[2])) { ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(cx + b.at[0] * k, cy - b.at[1] * k, b.r * k, 0, Math.PI * 2); ctx.fill(); }
}

/* ------------------------------------------------------------------ building models */

/** Balls and sticks from atoms [[symbol, [x, y, z]], ...] and bonds [[i, j, order?], ...]; `look(symbol)` gives { r, color }. */
export function ballStick(atoms, bonds, look, { rod = 0.09, rodColor = '#9ba0a2', reach = null, lobes = [] } = {}) {
  const balls = atoms.map(([s, p]) => ({ p, ...look(s) })); const rods = [];
  for (const [i, j, n = 1] of bonds) {
    const a = atoms[i][1]; const b = atoms[j][1]; const d = norm(sub(b, a)); let side = norm([-d[2], 0, d[0]]); if (!Number.isFinite(side[0]) || len3([d[2], 0, d[0]]) < 0.2) side = [1, 0, 0];
    for (let m = 0; m < n; m++) { const off = (m - (n - 1) / 2) * rod * 2.9; const o = side.map(v => v * off); rods.push({ a: a.map((v, q) => v + o[q]), b: b.map((v, q) => v + o[q]), r: n > 1 ? rod * 0.72 : rod, color: rodColor }); }
  }
  return { balls, rods, lobes, box: null, reach: reach ?? Math.max(...balls.map(b => len3(b.p) + b.r), ...lobes.map(l => len3(l.p) + l.long)) };
}

/** Two or more models in one, each moved by its own offset. */
export function together(parts, reach = null) {
  const mv = (v, o) => v.map((q, i) => q + o[i]);
  const m = { balls: [], rods: [], lobes: [], box: null };
  for (const [model, o] of parts) {
    m.balls.push(...(model.balls || []).map(b => ({ ...b, p: mv(b.p, o) }))); m.lobes.push(...(model.lobes || []).map(l => ({ ...l, p: mv(l.p, o) })));
    m.rods.push(...rodsOf(model).map(r => ({ ...r, a: mv(r.a, o), b: mv(r.b, o) })));
  }
  m.reach = reach ?? Math.max(...m.balls.map(b => len3(b.p) + b.r), ...m.lobes.map(l => len3(l.p) + l.long));
  return m;
}

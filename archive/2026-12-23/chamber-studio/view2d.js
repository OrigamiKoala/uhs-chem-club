/**
 * chamber/view2d.js — Painted onto the touch layer's own canvas: the ball-and-stick scene at 3D Off (its surfaces lit by `gloss.js`), and skeletal drawings at either setting
 * (a flat notation stays flat). Same places, same sizes and same colours as `view3d.js`, through the same `Eye`.
 */
import { neighbours } from './chem.js';
import { LONE_OUT, LOBE_R, letterSide, unseen, capsulesOf } from './scene.js';
import { ballStamp, rodPaint, gel, paintSet } from './gloss.js';
import { ballOf, PAIR, LOBE, LOBE_ALPHA, sticksOf, dotsOf, chargeCss } from './look.js';

const TAU = Math.PI * 2;
const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))); return `rgb(${c.join(',')})`; };

/** The model, far things first. `frame` is a moment of a reaction; without it the scene stands still. */
export function paintModel(ctx, eye, scene, { frame = null, cloud = true } = {}) {
  const g = scene.graph; const p = frame ? frame.p : scene.p; const bonds = frame ? frame.bonds : g.bonds;
  const at = n => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]];
  const spots = g.atoms.map((_, n) => eye.project(at(n)));
  const fade = frame ? Math.max(0, 1 - frame.k * 6) : 1;
  paintSet(ctx, eye, g, p, bonds, frame ? undefined : n => unseen(scene, n));
  const wrapped = cloud && fade > 0 && !scene.off?.has('map'); const skin = wrapped && !frame ? gel(eye, scene) : null;
  if (wrapped && !skin) {
    const order = spots.map((s, n) => n).sort((a, b) => spots[b].depth - spots[a].depth);
    for (const n of order) {
      const s = spots[n]; const R = (g.atoms[n].el === 'H' ? 1.0 : 1.45) * s.s; const G = ctx.createRadialGradient(s.x, s.y, R * 0.15, s.x, s.y, R);
      G.addColorStop(0, chargeCss(scene.charges[n], 0.62 * fade)); G.addColorStop(0.62, chargeCss(scene.charges[n], 0.34 * fade)); G.addColorStop(1, chargeCss(scene.charges[n], 0));
      ctx.fillStyle = G; ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, TAU); ctx.fill();
    }
  }
  const jobs = [];
  for (const b of bonds) if (frame || (!unseen(scene, b.a) && !unseen(scene, b.b))) for (const k of sticksOf(g, p, b)) {
    const a = eye.project(k.from); const c = eye.project(k.to);
    jobs.push([(a.depth + c.depth) / 2 + 0.05, () => {
      const w = k.r * 2 * (a.s + c.s) / 2; ctx.lineCap = 'butt';
      ctx.strokeStyle = rodPaint(ctx, a, c, w); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    }]);
  }
  g.atoms.forEach((A, n) => {
    if (!frame && unseen(scene, n)) return;
    const s = spots[n]; const [hex, r] = ballOf(A.el); const R = r * s.s;
    jobs.push([s.depth, () => {
      const pic = ballStamp(A.el); if (pic) { ctx.drawImage(pic, s.x - R, s.y - R, R * 2, R * 2); return; }
      const G = ctx.createRadialGradient(s.x - R * 0.35, s.y - R * 0.4, R * 0.1, s.x, s.y, R);
      G.addColorStop(0, mix(hex, 0.42)); G.addColorStop(0.45, hex); G.addColorStop(1, mix(hex, -0.5));
      ctx.fillStyle = G; ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, TAU); ctx.fill();
    }]);
  });
  if (!frame) for (const l of scene.lone) for (const v of dotsOf(p, l, LONE_OUT)) {
    const s = eye.project(v); jobs.push([s.depth, () => { ctx.fillStyle = PAIR; ctx.beginPath(); ctx.arc(s.x, s.y, 0.075 * s.s, 0, TAU); ctx.fill(); }]);
  }
  if (!frame) for (const l of scene.lobes || []) for (const c of capsulesOf(p, l)) {
    const a = eye.project(c.from); const b = eye.project(c.to); jobs.push([(a.depth + b.depth) / 2, () => { const w = LOBE_R * (a.s + b.s); ctx.lineCap = 'round';
      // A gel sausage: denser at its rim, clearer through the middle, with the large lamp caught along its upper left.
      for (const [col, f, k, o] of [[mix(LOBE, -0.35), 1, LOBE_ALPHA, 0], [LOBE, 0.86, LOBE_ALPHA, 0], [mix(LOBE, 0.3), 0.5, 0.22, 0.1], ['#fff6e6', 0.12, 0.6, 0.24]]) { ctx.globalAlpha = k; ctx.strokeStyle = col; ctx.lineWidth = w * f; ctx.beginPath(); ctx.moveTo(a.x - w * o * 0.6, a.y - w * o); ctx.lineTo(b.x - w * o * 0.6, b.y - w * o); ctx.stroke(); }
      ctx.globalAlpha = 1; }]);
  }
  jobs.sort((x, y) => y[0] - x[0]).forEach(j => j[1]());
  if (skin) ctx.drawImage(skin.canvas, skin.x, skin.y, skin.w, skin.h);
}

/** A skeletal drawing: every corner and end is a carbon; other atoms are lettered with the hydrogens they hold. */
export function paintDrawing(ctx, eye, scene, { ink = '#fbf9f5', font = 'Quantico, sans-serif' } = {}) {
  const g = scene.graph; const at = n => eye.project(scene.place.get(n)); const unit = at([...scene.place.keys()][0]).s;
  const lettered = n => g.atoms[n].el !== 'C' || !scene.bonds.some(b => b.a === n || b.b === n); const cut = unit * 0.27;
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = Math.max(1.6, unit * 0.04); ctx.lineCap = 'round';
  const line = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  for (const b of scene.bonds) {
    const a = at(b.a); const c = at(b.b); const L = Math.hypot(c.x - a.x, c.y - a.y) || 1; const u = [(c.x - a.x) / L, (c.y - a.y) / L]; const v = [-u[1], u[0]];
    const s = lettered(b.a) ? cut : 0; const e = L - (lettered(b.b) ? cut : 0); const P = (t, o) => [a.x + u[0] * t + v[0] * o, a.y + u[1] * t + v[1] * o];
    const w = scene.wedges.find(k => (k.a === b.a && k.b === b.b) || (k.a === b.b && k.b === b.a));
    if (w) {
      const back = w.a === b.b; const from = back ? e : s; const to = back ? s : e; const wide = unit * 0.13;
      if (w.up) { ctx.beginPath(); ctx.moveTo(...P(from, 0)); ctx.lineTo(...P(to, wide)); ctx.lineTo(...P(to, -wide)); ctx.closePath(); ctx.fill(); } else for (let i = 1; i <= 6; i++) { const t = from + (to - from) * i / 6; const h = wide * i / 6; line(...P(t, h), ...P(t, -h)); }
      continue;
    }
    const gap = unit * 0.13;
    if (b.order === 1) line(...P(s, 0), ...P(e, 0));
    else if (b.order === 3) for (const o of [-gap, 0, gap]) line(...P(s, o), ...P(e, o));
    else {
      // The second line goes on the side with more of the molecule (inside a ring), or both sit off centre at the end of a chain.
      let lean = 0; for (const k of scene.bonds) for (const [n, m] of [[k.a, k.b], [k.b, k.a]]) if ((n === b.a || n === b.b) && m !== b.a && m !== b.b) { const q = at(m); lean += Math.sign((q.x - a.x) * v[0] + (q.y - a.y) * v[1]); }
      const end = [b.a, b.b].some(n => scene.bonds.filter(k => k.a === n || k.b === n).length === 1);
      if (end && !lean) { line(...P(s, gap / 2), ...P(e, gap / 2)); line(...P(s, -gap / 2), ...P(e, -gap / 2)); } else { const o = lean < 0 ? -gap : gap; line(...P(s, 0), ...P(e, 0)); line(...P(Math.max(s, L * 0.14), o), ...P(Math.min(e, L * 0.86), o)); }
    }
  }
  ctx.textBaseline = 'middle';
  for (const n of scene.place.keys()) {
    if (!lettered(n)) continue;
    const A = g.atoms[n]; const q = at(n); const big = unit * 0.36; const small = big * 0.66;
    const h = neighbours(g, n).filter(k => g.atoms[k].el === 'H' && !scene.place.has(k)).length;
    ctx.font = `700 ${big}px ${font}`; const w = ctx.measureText(A.el).width; ctx.textAlign = 'center'; ctx.fillText(A.el, q.x, q.y);
    if (h) {
      const wh = ctx.measureText('H').width; ctx.font = `700 ${small}px ${font}`; const wn = h > 1 ? ctx.measureText(String(h)).width : 0;
      let x = letterSide(g, scene.place, scene.bonds, n) < 0 ? q.x - w / 2 - wh - wn : q.x + w / 2; ctx.textAlign = 'left'; ctx.font = `700 ${big}px ${font}`; ctx.fillText('H', x, q.y); x += wh;
      if (h > 1) { ctx.font = `700 ${small}px ${font}`; ctx.fillText(String(h), x, q.y + big * 0.3); }
    }
  }
  for (const l of scene.lone) {
    const c = eye.project(l.at); const d = l.dir; const o = unit * 0.07;
    ctx.fillStyle = PAIR; for (const t of [-1, 1]) { ctx.beginPath(); ctx.arc(c.x - d[1] * o * t, c.y - d[0] * o * t, Math.max(1.8, unit * 0.04), 0, TAU); ctx.fill(); }
  }
}

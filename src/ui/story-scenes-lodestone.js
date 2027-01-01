/**
 * story-scenes-lodestone.js — Vess's debrief painters for Lodestone (unit12), authored on 960 × 540 and registered in `story-scenes.js`
 * through `legacy()`. Every number on screen is counted from what is drawn or read from `lodedata.js`.
 */

import { C, text, ground, win, ease } from './story-kit.js';
import { fillLevel, shellLevels, IE, removalOrder, BANDS, COMPLEXES, photonKJ } from '../learn/engine/lodedata.js';
import { LODESTONE_PAST_AP_2 } from './story-scenes-past-ap-2.js';
import { LODESTONE_STRUCTURE_SCENES } from './story-scenes-structure.js';

const S4 = '#c9a35a'; const D3 = '#6f8fb0';

/** One orbital box with 0, 1 or 2 electrons, on the scene's 960 × 540 plate. */
function box(ctx, x, y, n, col) {
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(x, y, 44, 38);
  const arrow = (cx, up) => {
    ctx.strokeStyle = C.text; ctx.fillStyle = C.text; ctx.lineWidth = 3;
    const t = y + 8; const b = y + 30;
    ctx.beginPath(); ctx.moveTo(cx, up ? b : t); ctx.lineTo(cx, up ? t : b); ctx.stroke();
    const tip = up ? t : b; const s = up ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(cx, tip); ctx.lineTo(cx - 6, tip + s * 8); ctx.lineTo(cx + 6, tip + s * 8); ctx.closePath(); ctx.fill();
  };
  if (n >= 1) arrow(n === 2 ? x + 15 : x + 22, true);
  if (n >= 2) arrow(x + 29, false);
  ctx.lineWidth = 1;
}

/** A ladder: 4s and five 3d boxes at the energies of `charge`, holding `s` and `d`. */
function ladder(ctx, x0, yBase, charge, s, d, label) {
  const L = shellLevels(charge);
  const yOf = e => yBase - (e + 0.8) * 110;
  const y4s = yOf(L[0].e); const y3d = yOf(L[1].e);
  box(ctx, x0, y4s, s, S4);
  text(ctx, '4s', x0 - 12, y4s + 19, { size: 22, color: S4, align: 'right', weight: 700 });
  fillLevel(5, d).forEach((n, i) => box(ctx, x0 + 80 + i * 52, y3d, n, D3));
  text(ctx, '3d', x0 + 68, y3d + 19, { size: 22, color: D3, align: 'right', weight: 700 });
  text(ctx, label, x0 + 170, yBase + 78, { size: 24, color: C.text, weight: 700 });
}

/** q1-dblock: iron fills 4s then 3d; as the charge rises the 3d level drops below 4s and the 4s pair leaves; one 3d electron follows. */
function dblock(ctx, w, h, t) {
  ground(ctx, w, h);
  // The ladder is drawn large, centred over the bench: it is the whole picture.
  ctx.save(); ctx.translate(480, 250); ctx.scale(1.45, 1.45); ctx.translate(-430, -250);
  const fill = Math.min(8, Math.floor(ease(win(t, 0.02, 0.3)) * 8.999));
  if (t < 0.36) {
    ladder(ctx, 260, 330, 0, Math.min(2, fill), Math.max(0, fill - 2), '');
    ctx.restore();
    return;
  }
  // The charge rises: the levels glide past each other, then the two 4s electrons leave, then (last slide) one 3d electron.
  const q = t < 0.7 ? 2 * ease(win(t, 0.36, 0.5)) : 2 + ease(win(t, 0.72, 0.85));
  const s = t < 0.55 ? 2 : 0;
  const d = t < 0.86 ? 6 : 5;
  ladder(ctx, 260, 330, Math.min(1, q), s, d, '');
  const leave = (x, y, p) => { ctx.globalAlpha = 1 - p; ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(x, y - p * 90, 9, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
  if (t > 0.55 && t < 0.7) { const p = win(t, 0.55, 0.68); leave(275, 172, p); leave(289, 172, p); }
  if (t > 0.86) leave(369, 327, win(t, 0.86, 0.96));
  ctx.restore();
}

const SUB = { '4s': S4, '3d': D3, '3p': '#8f6a8a' };

/** A strip of successive ionization energies for `el`, the first `n` bars grown by `p`, coloured by the level each electron left. */
function strip(ctx, x0, y0, w, h, el, n, p, label, q0 = 0) {
  const from = removalOrder(el, q0, n); const bw = w / n;
  ctx.strokeStyle = C.steel; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + h); ctx.lineTo(x0 + w, y0 + h); ctx.stroke(); ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const g = Math.max(0, Math.min(1, p * n - i));
    if (!g) continue;
    const v = IE[el][q0 + i]; const hh = (v / 20000) * h * g;
    ctx.fillStyle = SUB[from[i]]; ctx.fillRect(x0 + i * bw + bw * 0.15, y0 + h - hh, bw * 0.7, hh);
    if (g >= 1) text(ctx, Math.round(v).toLocaleString('en-US'), x0 + i * bw + bw * 0.5, y0 + h - hh - 12, { size: 13, color: C.text });
  }
  text(ctx, label, x0 + w / 2, y0 + h + 26, { size: 22, color: C.text, weight: 700 });
}

/** q2-charges: calcium's jump after two, manganese's after seven, then the third electron of Mn²⁺ and Fe²⁺. */
function charges(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.66) {
    strip(ctx, 90, 90, 340, 260, 'Ca', 8, ease(win(t, 0.02, 0.28)), '$\\ce{Ca}$');
    if (t > 0.33) strip(ctx, 530, 90, 340, 260, 'Mn', 8, ease(win(t, 0.34, 0.6)), '$\\ce{Mn}$');
    return;
  }
  const p = ease(win(t, 0.68, 0.9));
  const bars = [['$\\ce{Mn^{2+}}$', IE.Mn[2], 240, 5], ['$\\ce{Fe^{2+}}$', IE.Fe[2], 580, 6]];
  ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(160, 400); ctx.lineTo(800, 400); ctx.stroke(); ctx.lineWidth = 1;
  for (const [name, v, x, dCount] of bars) {
    const hh = (v / 4000) * 240 * p;
    ctx.fillStyle = D3; ctx.fillRect(x, 400 - hh, 110, hh);
    if (p >= 1) text(ctx, `${Math.round(v).toLocaleString('en-US')}`, x + 55, 400 - hh - 18, { size: 20, color: C.text, weight: 700 });
    text(ctx, name, x + 55, 432, { size: 22, color: C.text, weight: 700 });
    // Draw the 3d boxes above and animate Fe²⁺'s paired electron lifting away.
    fillLevel(5, dCount).forEach((n, i) => box(ctx, x - 75 + i * 50, 72, n, i === 0 && dCount === 6 ? C.amber : D3));
    if (dCount === 6 && p > 0.35) {
      const lp = Math.min(1, (p - 0.35) / 0.65);
      ctx.globalAlpha = 1 - lp;
      ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(x - 46, 90 - lp * 48, 8, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

const OCT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const proj = ([x, y, z]) => { const a = 0.5; const t = 0.4; const x1 = x * Math.cos(a) - y * Math.sin(a); const y1 = x * Math.sin(a) + y * Math.cos(a); return { x: x1, y: -(z * Math.cos(t) + y1 * Math.sin(t)), d: y1 }; };
// The ligand's donor atom, in the bench's colours: oxygen red, nitrogen blue, chloride green (larger).
const INK = { h2o: '#b5573a', nh3: '#6f8fb0', en: '#6f8fb0', cl: '#7fa04a' };
const RAD = { h2o: 15, nh3: 15, en: 15, cl: 19 };
const METAL = '#b88a5a';

function ball(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function stick(ctx, a, b, wd = 4) { ctx.strokeStyle = C.steel; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.lineWidth = 1; }

/**
 * A complex drawn round (cx, cy): the metal and the ligands at its places (ids, '' for empty), back to front. `chelate` pairs of
 * places hold one en each: its two nitrogens joined by a two-carbon backbone that bows outward.
 */
function complex(ctx, cx, cy, R, metal, ligs, chelate = []) {
  const at = OCT.map(d => { const q = proj(d); return { x: cx + q.x * R, y: cy + q.y * R, d: q.d }; });
  const one = i => { const id = ligs[i]; if (!id) return; stick(ctx, { x: cx, y: cy }, at[i]); ball(ctx, at[i].x, at[i].y, RAD[id], INK[id]); };
  const order = at.map((q, i) => i).sort((a, b) => at[a].d - at[b].d);
  for (const [i, j] of chelate) {
    const mx = (at[i].x + at[j].x) / 2; const my = (at[i].y + at[j].y) / 2;
    const ox = mx + (mx - cx) * 0.45; const oy = my + (my - cy) * 0.45;
    const c1 = { x: (at[i].x + ox) / 2 + (ox - mx) * 0.2, y: (at[i].y + oy) / 2 + (oy - my) * 0.2 };
    const c2 = { x: (at[j].x + ox) / 2 + (ox - mx) * 0.2, y: (at[j].y + oy) / 2 + (oy - my) * 0.2 };
    stick(ctx, at[i], c1, 3); stick(ctx, c1, c2, 3); stick(ctx, c2, at[j], 3);
    ball(ctx, c1.x, c1.y, 9, '#4b4741'); ball(ctx, c2.x, c2.y, 9, '#4b4741');
  }
  order.filter(i => at[i].d < 0).forEach(one);
  order.filter(i => at[i].d >= 0).forEach(one);
  // The metal last, so its name is never under a bond.
  ball(ctx, cx, cy, 26, METAL);
  if (metal) text(ctx, metal, cx, cy, { size: 18, color: '#14100c', weight: 700 });
}

/** q3-complex: copper's waters swapped for ammonia as the solution deepens to blue; the bond's two electrons, both nitrogen's; six, four, six. */
function complexScene(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.32) {
    const k = Math.min(4, Math.floor(ease(win(t, 0.04, 0.28)) * 4.999));
    // The solution behind the ion deepens from pale to deep blue with each ammonia that bonds.
    const a = 0.16 + 0.12 * k;
    ctx.fillStyle = `rgba(52, 92, 170, ${a})`; ctx.fillRect(250, 70, 460, 370);
    ctx.strokeStyle = C.rim; ctx.lineWidth = 2; ctx.strokeRect(250, 70, 460, 370); ctx.lineWidth = 1;
    const order = [0, 2, 1, 3];
    const ligs = OCT.map((_, i) => (order.indexOf(i) >= 0 && order.indexOf(i) < k ? 'nh3' : 'h2o'));
    complex(ctx, 480, 255, 130, '$\\ce{Cu^{2+}}$', ligs);
    return;
  }
  if (t < 0.64) {
    // Copper keeps its nine 3d electrons; ammonia's nitrogen brings both electrons of the bond, its lone pair.
    const p = ease(win(t, 0.34, 0.55));
    ball(ctx, 330, 260, 40, METAL);
    text(ctx, '$\\ce{Cu^{2+}}$', 330, 260, { size: 20, color: '#14100c', weight: 700 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; ball(ctx, 330 + Math.cos(a) * 62, 260 + Math.sin(a) * 62, 7, '#c98f4a'); }
    const nx = 700 - 230 * p;
    ball(ctx, nx, 260, 26, '#6f8fb0');
    for (const dy of [-9, 9]) { ball(ctx, nx - 40 - 10 * p, 260 + dy, 7, '#6f8fb0'); ctx.strokeStyle = '#d8e4f0'; ctx.stroke(); }
    return;
  }
  // Coordination number: six waters round iron(III), four chlorides round copper(II), three en (six nitrogens) round nickel(II).
  complex(ctx, 200, 240, 100, '$\\ce{Fe^{3+}}$', ['h2o', 'h2o', 'h2o', 'h2o', 'h2o', 'h2o']);
  text(ctx, '6', 200, 420, { size: 26, color: C.text, weight: 700 });
  if (t > 0.72) {
    complex(ctx, 480, 240, 100, '$\\ce{Cu^{2+}}$', ['cl', 'cl', 'cl', 'cl', '', '']);
    text(ctx, '4', 480, 420, { size: 26, color: C.text, weight: 700 });
  }
  if (t > 0.84) {
    complex(ctx, 760, 240, 100, '$\\ce{Ni^{2+}}$', ['en', 'en', 'en', 'en', 'en', 'en'], [[0, 2], [1, 4], [3, 5]]);
    text(ctx, '6', 760, 420, { size: 26, color: C.text, weight: 700 });
  }
}

const SQ = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** A flat square complex seen from above, Pt²⁺ with its four ligands, turned by `rot` (radians) in its plane, and `flip` (0..1) about its vertical axis. */
function square(ctx, cx, cy, R, ligs, { rot = 0, flip = 0, ring = false } = {}) {
  const pts = SQ.map(([x, y]) => {
    const xr = x * Math.cos(rot) - y * Math.sin(rot); const yr = x * Math.sin(rot) + y * Math.cos(rot);
    return { x: cx + xr * R * Math.cos(flip * Math.PI), y: cy - yr * R };
  });
  pts.forEach((q, i) => { stick(ctx, { x: cx, y: cy }, q); ball(ctx, q.x, q.y, RAD[ligs[i]], INK[ligs[i]]); });
  if (ring) {
    // The two chlorides joined: a short side (cis) or straight across (trans), drawn under the metal.
    const c = pts.filter((_, i) => ligs[i] === 'cl');
    ctx.strokeStyle = C.amber; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
  }
  ball(ctx, cx, cy, 24, METAL);
  text(ctx, '$\\ce{Pt^{2+}}$', cx, cy, { size: 16, color: '#14100c', weight: 700 });
}

/** The tetrahedron's four directions. */
const TET = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(x => x / Math.sqrt(3)));

/** q4-shapes: the three shapes in turn; one square turned and flipped, never matching the other; the chlorides side by side or across. */
function shapes(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.32) {
    const draw = (cx, dirs, a) => {
      if (a <= 0) return;
      ctx.globalAlpha = a;
      const at = dirs.map(d => { const q = proj(d); return { x: cx + q.x * 105, y: 240 + q.y * 105, d: q.d }; });
      const order = at.map((q, i) => i).sort((i, j) => at[i].d - at[j].d);
      const one = i => { stick(ctx, { x: cx, y: 240 }, at[i]); ball(ctx, at[i].x, at[i].y, 15, INK.nh3); };
      order.filter(i => at[i].d < 0).forEach(one);
      ball(ctx, cx, 240, 22, METAL);
      order.filter(i => at[i].d >= 0).forEach(one);
      ctx.globalAlpha = 1;
    };
    draw(200, OCT, ease(win(t, 0.03, 0.1)));
    draw(480, TET, ease(win(t, 0.12, 0.19)));
    draw(760, [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]], ease(win(t, 0.21, 0.28)));
    if (t > 0.1) text(ctx, '$90^\\circ$', 252, 190, { size: 22, color: C.amber, weight: 700 });
    if (t > 0.19) text(ctx, '$109.5^\\circ$', 545, 190, { size: 22, color: C.amber, weight: 700 });
    if (t > 0.28) text(ctx, '$90^\\circ$', 810, 190, { size: 22, color: C.amber, weight: 700 });
    return;
  }
  if (t < 0.64) {
    // The right-hand one turns a quarter at a time, then flips over: its chlorides never land side by side.
    const p = win(t, 0.36, 0.62);
    // Four quarter turns, each eased so it pauses at every right angle, then a flip.
    const u = Math.min(4, (p / 0.7) * 4);
    const rot = (Math.floor(u) + ease(u - Math.floor(u))) * Math.PI / 2;
    const flip = ease(win(p, 0.72, 1));
    square(ctx, 300, 250, 110, ['cl', 'cl', 'nh3', 'nh3']);
    square(ctx, 660, 250, 110, ['cl', 'nh3', 'cl', 'nh3'], { rot, flip });
    return;
  }
  square(ctx, 300, 250, 110, ['cl', 'cl', 'nh3', 'nh3'], { ring: true });
  square(ctx, 660, 250, 110, ['cl', 'nh3', 'cl', 'nh3'], { ring: true });
  text(ctx, 'cis', 300, 420, { size: 26, color: C.text, weight: 700 });
  text(ctx, 'trans', 660, 420, { size: 26, color: C.text, weight: 700 });
}

/** A spectrum strip at (x0, y0) with the bands of `cx` dark. */
function spectrum(ctx, x0, y0, w, h, cx, p = 1) {
  const bw = w / 6;
  BANDS.forEach((b, i) => {
    const dark = COMPLEXES[cx].absorb.includes(b.id);
    ctx.fillStyle = b.css; ctx.globalAlpha = dark ? 1 - 0.85 * p : 1; ctx.fillRect(x0 + i * bw, y0, bw, h); ctx.globalAlpha = 1;
  });
}

/** A glass vial holding a solution of `tint`. */
function vialAt(ctx, x, y, tint, hgt = 150) {
  ctx.fillStyle = tint; ctx.globalAlpha = 0.85; ctx.fillRect(x - 26, y + hgt * 0.3, 52, hgt * 0.7); ctx.globalAlpha = 1;
  ctx.strokeStyle = C.pale; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 28, y); ctx.lineTo(x - 28, y + hgt - 10); ctx.quadraticCurveTo(x, y + hgt + 12, x + 28, y + hgt - 10); ctx.lineTo(x + 28, y); ctx.stroke();
  ctx.lineWidth = 1;
}

/** q5-colour: white light through the blue solution, its strip dark in orange and red; the split levels and a matching photon; ammonia widens the gap and the dark band moves. */
function colour(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.32) {
    const p = ease(win(t, 0.05, 0.25));
    // White light enters the vial; what leaves is the strip with orange and red taken out, and the vial looks blue.
    ctx.fillStyle = 'rgba(240, 234, 220, 0.85)'; ctx.fillRect(80, 228, 130, 14);
    vialAt(ctx, 250, 150, COMPLEXES['cu-aq'].tint);
    ctx.fillStyle = 'rgba(240, 234, 220, 0.35)'; ctx.fillRect(282, 228, 48, 14);
    spectrum(ctx, 330, 205, 480, 60, 'cu-aq', p);
    return;
  }
  if (t < 0.64) {
    const g = ease(win(t, 0.34, 0.5));
    const base = 380; const gap = photonKJ(500) * 0.9 * g;
    const jump = ease(win(t, 0.5, 0.62));
    for (let i = 0; i < 3; i++) box(ctx, 300 + i * 60, base - 10 * g, i === 0 && jump < 0.5 ? 1 : 0, D3);
    for (let i = 0; i < 2; i++) box(ctx, 330 + i * 60, base - 40 - gap, i === 0 && jump >= 0.5 ? 1 : 0, D3);
    if (t > 0.48) {
      ctx.strokeStyle = '#4f9a52'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(620, base); ctx.lineTo(620, base - gap); ctx.stroke(); ctx.lineWidth = 1;
      if (jump > 0 && jump < 1) ball(ctx, 322 + jump * 30, base - 10 * g - jump * (gap + 30), 8, C.amber);
    }
    return;
  }
  // Ammonia for water: the gap widens and the dark band moves from red to orange.
  const p = ease(win(t, 0.66, 0.86));
  spectrum(ctx, 120, 180, 420, 50, p < 0.5 ? 'cu-aq' : 'cu-nh3');
  vialAt(ctx, 330, 270, p < 0.5 ? COMPLEXES['cu-aq'].tint : COMPLEXES['cu-nh3'].tint, 120);
  const g0 = photonKJ(800) * 0.8; const g1 = photonKJ(600) * 0.8; const gp = g0 + (g1 - g0) * p;
  ctx.strokeStyle = D3; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(640, 400); ctx.lineTo(760, 400); ctx.moveTo(640, 400 - gp); ctx.lineTo(760, 400 - gp); ctx.stroke(); ctx.lineWidth = 1;
  ctx.strokeStyle = C.amber; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(700, 400); ctx.lineTo(700, 400 - gp); ctx.stroke(); ctx.setLineDash([]);
}

const PAIR = '#8f6a8a';

/** Five split d orbitals at (x0, base): three low, two `gap` higher, filled as `occ`. */
function split(ctx, x0, base, gap, occ, pitch = 60) {
  for (let i = 0; i < 3; i++) box(ctx, x0 + i * pitch, base, occ[i], D3);
  for (let i = 0; i < 2; i++) box(ctx, x0 + pitch / 2 + i * pitch, base - gap, occ[3 + i], D3);
}

/** q6-spin: the pulled vial and the still one, by their unpaired electrons; pairing against a wide gap; pull growing with unpaired electrons. */
function spin(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.34) {
    const p = ease(win(t, 0.06, 0.28));
    // Two poles: the water complex (four unpaired) is drawn down between them; the cyanide complex (all paired) stays put.
    ctx.fillStyle = '#534f49'; ctx.fillRect(240, 200, 60, 90); ctx.fillRect(420, 200, 60, 90);
    ctx.fillStyle = COMPLEXES['fe2-aq'].tint; ctx.fillRect(348, 210 + 36 * p, 24, 56);
    [2, 1, 1, 1, 1].forEach((n, i) => box(ctx, 225 + i * 54, 375, n, D3));
    ctx.fillStyle = COMPLEXES['fe2-cn'].tint; ctx.fillRect(688, 210, 24, 56);
    [2, 2, 2, 0, 0].forEach((n, i) => box(ctx, 565 + i * 54, 375, n, D3));
    return;
  }
  if (t < 0.68) {
    // The gap (amber) beside the pairing cost (purple), at the bench's scale: 300 against 210, so the electrons pair below.
    const g = ease(win(t, 0.36, 0.56));
    const base = 360; const gap = 150; const pair = gap * 210 / 300;
    split(ctx, 300, base, gap, [2, 2, 2, 0, 0], 76);
    ctx.strokeStyle = C.amber; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(560, base + 19); ctx.lineTo(560, base + 19 - gap); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = PAIR; ctx.fillRect(590, base + 19 - pair * g, 24, pair * g);
    return;
  }
  const bars = [['$\\ce{Ni^{2+}}$', 8], ['$\\ce{Cr^{3+}}$', 15], ['$\\ce{Mn^{2+}}$', 35]];
  bars.forEach(([lbl, v], i) => {
    const bh = v * 5.2; const x = 260 + i * 180;
    ctx.fillStyle = C.amber; ctx.fillRect(x, 380 - bh, 64, bh);
    text(ctx, lbl, x + 32, 415, { size: 22, color: C.text, weight: 700 });
  });
}

/** A six-colour wheel at (cx, cy), with `a` and its opposite `b` joined by an arrow once `p` > 0. */
function wheel(ctx, cx, cy, R, a, b, p) {
  const ring = ['red', 'orange', 'yellow', 'green', 'blue', 'violet'];
  ring.forEach((id, i) => {
    const band = BANDS.find(x => x.id === id);
    const a0 = -Math.PI / 2 + (i - 0.5) * Math.PI / 3;
    ctx.fillStyle = band.css; ctx.globalAlpha = id === a || id === b || !p ? 1 : 0.35;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a0 + Math.PI / 3); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  });
  if (p > 0) {
    const ang = id => -Math.PI / 2 + ring.indexOf(id) * Math.PI / 3;
    const pa = { x: cx + Math.cos(ang(a)) * R * 0.62, y: cy + Math.sin(ang(a)) * R * 0.62 };
    const pb = { x: cx + Math.cos(ang(b)) * R * 0.62, y: cy + Math.sin(ang(b)) * R * 0.62 };
    const e = { x: pa.x + (pb.x - pa.x) * p, y: pa.y + (pb.y - pa.y) * p };
    ctx.strokeStyle = C.text; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.lineWidth = 1;
    ball(ctx, e.x, e.y, 7, C.text);
  }
}

/** boss-coil: Mn losing its 4s pair and vanadium's jump after five; cobalt's charge and blue against orange; the two iron(III) ladders. */
function coil(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.36) {
    // Phase 1: manganese's ladder as the charge reaches +2 and both 4s electrons leave. Phase 2: vanadium's removal energies.
    const q = ease(win(t, 0.03, 0.14));
    ctx.save(); ctx.translate(-120, -10);
    ladder(ctx, 260, 330, q, q < 1 ? 2 : 0, 5, '');
    if (q >= 1 && t < 0.24) { const p = win(t, 0.14, 0.23); ctx.globalAlpha = 1 - p; ball(ctx, 275, 172 - p * 90, 9, C.amber); ball(ctx, 289, 172 - p * 90, 9, C.amber); ctx.globalAlpha = 1; }
    ctx.restore();
    if (t > 0.17) strip(ctx, 560, 110, 320, 240, 'V', 7, ease(win(t, 0.18, 0.33)), '');
    return;
  }
  if (t < 0.71) {
    // Phase 3: cobalt with five ammonias and one chloride. Phase 4: blue absorbed, orange seen.
    complex(ctx, 250, 245, 110, '$\\ce{Co^{3+}}$', ['nh3', 'nh3', 'nh3', 'nh3', 'nh3', 'cl']);
    if (t > 0.5) wheel(ctx, 690, 245, 120, 'blue', 'orange', ease(win(t, 0.55, 0.68)));
    return;
  }
  // Phase 5: iron(III) with water's narrow gap leaves five unpaired; cyanide's wide gap pairs four, leaving one.
  const p = ease(win(t, 0.73, 0.9));
  split(ctx, 150, 330, 50, p > 0.5 ? [1, 1, 1, 1, 1] : [0, 0, 0, 0, 0], 64);
  split(ctx, 590, 330, 170, p > 0.5 ? [2, 2, 1, 0, 0] : [0, 0, 0, 0, 0], 64);
  if (t > 0.9) {
    // A magnet over each vial: the water complex's vial is lifted up to it; the cyanide's barely stirs.
    const k = ease(win(t, 0.9, 0.98));
    ctx.fillStyle = '#534f49'; ctx.fillRect(185, 388, 120, 18); ctx.fillRect(625, 388, 120, 18);
    ctx.fillStyle = COMPLEXES['fe3-aq'].tint; ctx.fillRect(233, 424 - 16 * k, 24, 40);
    ctx.fillStyle = COMPLEXES['fe3-cn'].tint; ctx.fillRect(673, 424 - 2 * k, 24, 40);
  }
}

export const LODESTONE_SCENES = {
  ...LODESTONE_PAST_AP_2,
  'lode-coil': coil,
  'lode-spin': spin,
  'lode-colour': colour,
  'lode-shapes': shapes,
  'lode-complex': complexScene,
  'lode-charges': charges,
  'lode-dblock': dblock,
  ...LODESTONE_STRUCTURE_SCENES
};

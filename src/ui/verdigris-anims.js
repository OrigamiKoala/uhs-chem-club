/**
 * verdigris-anims.js — Verdigris's (unit09, acids and bases) reward explainer animations on a 2D canvas.
 *
 * Each painter renders one chemical mechanism inside box `b` = { x, y, w, h } from `clock` (seconds, looping).
 * Zero prose sentences inside the animations: only shaded 3D-looking ball-and-stick molecules, bonds, charge halos,
 * proton transfers, and short chemical formulas / EN numbers where the chemistry depends on them.
 *
 *   acid-ionization    4 molecules each of HCl (4 give H+), HF (2) and CH3COOH (1) beside 4 waters, in 2 by 2 grids (q3-weak s2)
 *   halide-size        HF, HCl, HBr at real relative atom sizes beside water: the two big ones give their proton, HF pulls it back (q4 s2)
 *   en-stabilize       CH4, NH3, H2O, HF: the bonding pair slides toward the more electronegative atom and the proton leaves more easily (q4 s3)
 *   oxyacid-delocalize HClO and HClO4 lose H+: the charge stays on one O of ClO- and spreads over all four O of ClO4- (q4 s4)
 *   carboxylate-share  ethanol and acetic acid lose H+: the charge stays on ethanol's one O and is shared by acetate's two (q4 s5)
 *   base-grip          Cl- and OH- each tug acetic acid's proton: Cl- cannot keep it, OH- can (q4 s6)
 *   acetate-water, ammonium-water   one salt of `four-salts` alone, large: the leftover ion takes H+ from water, or gives it one (q5 s3, s4)
 *   neutral-ends       what each neutralized flask is left with: NaCl, sodium acetate, NH4Cl beside water (q5-salts debrief)
 *   excess-acid        three H3O+ meet two OH-: one H3O+ is left over (q5-salts debrief)
 *   four-salts         NaCl, KNO3 (no proton transfer), NaF (F- takes H+ from H2O), NH4Cl (NH4+ gives H+ to H2O) (q5-salts s5)
 */

import { drawMathText } from './math-canvas.js';
import { VERDIGRIS_FLASK_ANIMS } from './verdigris-flask-anims.js';

import { paintPlate } from './explainer-kit.js';

const BG = '#0d0c0a';
const PANEL = '#14120f';
const STEEL = '#5f574e';
const AMBER = '#e59b24';
const H_COL = '#efe8da';
const O_COL = '#c45448';
const H3O_COL = '#d99423';
const CL_COL = '#78a142';
const F_COL = '#96b562';
const N_COL = '#5c78a8';
const C_COL = '#6c665e';
const NA_COL = '#a3705f';
const K_COL = '#9c86a8';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = v => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;

function ball(ctx, x, y, r, col, a = 1) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient ? ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r) : null;
  if (g) {
    g.addColorStop(0, '#fff7e8');
    g.addColorStop(0.28, col);
    g.addColorStop(1, '#16130f');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = col;
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function bond(ctx, x1, y1, x2, y2, w = 3, col = '#8c8376', a = 1) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function halo(ctx, x, y, r, col, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  const g = ctx.createRadialGradient ? ctx.createRadialGradient(x, y, r * 0.15, x, y, r) : null;
  if (g) {
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(229,155,36,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
  } else {
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = col;
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function formula(ctx, tex, x, y, size = 22, color = H_COL) {
  drawMathText(ctx, tex, x, y, { size, weight: 700, color, align: 'center', base: 'middle' });
}

/* ---------------------------------------------------------------- 1. acid-ionization (q3-weak s2) */

/**
 * The acid half of one pair, centred at (x, y) with size unit `u`, its leaving hydrogen's site returned so the caller draws that H.
 * HCl and HF are one atom and its H; acetic acid is drawn as its skeleton (CH3 then COOH), the H that leaves being the one on the O.
 */
function acidBody(ctx, kind, x, y, u, gone) {
  if (kind === 'acetic') {
    const c1 = [x - 1.5 * u, y]; const c2 = [x - 0.3 * u, y];
    const oD = [x + 0.25 * u, y - 0.95 * u]; const oS = [x + 0.45 * u, y + 0.75 * u];
    const hs = [[-0.55, -0.75], [-0.85, 0.35], [-0.2, 0.85]].map(([dx, dy]) => [c1[0] + dx * u, c1[1] + dy * u]);
    hs.forEach(h => bond(ctx, c1[0], c1[1], h[0], h[1], 0.13 * u));
    bond(ctx, c1[0], c1[1], c2[0], c2[1], 0.15 * u);
    bond(ctx, c2[0] - 0.09 * u, c2[1], oD[0] - 0.09 * u, oD[1], 0.12 * u);
    bond(ctx, c2[0] + 0.09 * u, c2[1], oD[0] + 0.09 * u, oD[1], 0.12 * u);
    bond(ctx, c2[0], c2[1], oS[0], oS[1], 0.15 * u);
    hs.forEach(h => ball(ctx, h[0], h[1], 0.24 * u, H_COL));
    ball(ctx, c1[0], c1[1], 0.42 * u, C_COL);
    ball(ctx, c2[0], c2[1], 0.42 * u, C_COL);
    ball(ctx, oD[0], oD[1], 0.4 * u, O_COL);
    ball(ctx, oS[0], oS[1], 0.4 * u, O_COL);
    if (gone) halo(ctx, oS[0], oS[1], 0.8 * u, 'rgba(229,155,36,0.9)', 0.35);
    return { from: oS, site: [oS[0] + 0.7 * u, oS[1] + 0.1 * u] };
  }
  const core = kind === 'hcl' ? CL_COL : F_COL;
  const r = kind === 'hcl' ? 0.55 * u : 0.46 * u;
  ball(ctx, x, y, r, core);
  if (gone) halo(ctx, x, y, r * 1.8, 'rgba(229,155,36,0.9)', 0.35);
  return { from: [x, y], site: [x + r + 0.35 * u, y] };
}

/**
 * Four molecules of each acid beside four waters, no words: every HCl hands its proton to its water, two of the four HF do, one of the
 * four acetic acids does. The proton travels the gap; the water it lands on becomes H3O+ and the acid left behind glows with its charge.
 */
function acidIonization(ctx, b, { clock }) {
  const t = clock % 7.2;
  const gap = 24;
  const pw = (b.w - 2 * gap) / 3;
  const ph = b.h - 44;
  const defs = [
    { kind: 'hcl', label: '$\\ce{HCl}$', ionized: 4 },
    { kind: 'hf', label: '$\\ce{HF}$', ionized: 2 },
    { kind: 'acetic', label: '$\\ce{CH3COOH}$', ionized: 1 }
  ];
  defs.forEach((d, pi) => {
    const px = b.x + pi * (pw + gap);
    const py = b.y + 40;
    panelBox(ctx, px, py, pw, ph);
    formula(ctx, d.label, px + pw / 2, b.y + 16, 26, '#f4efe6');
    const cw = pw / 2; const ch = ph / 2;
    const u = Math.min(cw / 6.2, ch / 2.6);
    for (let i = 0; i < 4; i++) {
      const cx = px + cw * (i % 2) + cw / 2;
      const cy = py + ch * Math.floor(i / 2) + ch / 2;
      const wob = Math.sin(clock * 1.7 + i * 2.1 + pi * 1.3) * 0.06 * u;
      const doesIon = i < d.ionized;
      const start = 0.8 + i * 0.45;
      const k = doesIon ? seg(t, start, start + 1.3) * (1 - seg(t, 6.3, 7.0)) : 0;
      const ax = cx - (d.kind === 'acetic' ? 0.6 : 1.4) * u;
      const wx = cx + 1.6 * u;
      const acid = acidBody(ctx, d.kind, ax, cy + wob, u, k > 0.6);
      // The water: O with two H; the proton lands on its far side to make H3O+.
      const ox = wx; const oy = cy - wob;
      const wh = [[0.55, -0.62], [0.55, 0.62]];
      wh.forEach(([dx, dy]) => bond(ctx, ox, oy, ox + dx * u, oy + dy * u, 0.13 * u));
      const land = [ox - 0.72 * u, oy];
      const hx = lerp(acid.site[0], land[0], k);
      const hy = lerp(acid.site[1], land[1], k) - Math.sin(k * Math.PI) * 0.5 * u;
      if (k < 0.3) bond(ctx, acid.from[0], acid.from[1], hx, hy, 0.13 * u, '#9d9589', 1 - k / 0.3);
      if (k > 0.7) bond(ctx, ox, oy, hx, hy, 0.13 * u, '#9d9589', (k - 0.7) / 0.3);
      ball(ctx, ox, oy, 0.42 * u, k > 0.85 ? H3O_COL : O_COL);
      wh.forEach(([dx, dy]) => ball(ctx, ox + dx * u, oy + dy * u, 0.24 * u, H_COL));
      ball(ctx, hx, hy, 0.26 * u, k > 0.05 && k < 0.95 ? AMBER : H_COL);
    }
  });
}

/* ---------------------------------------------------------------- shared: an atom with its symbol on it, a water that takes a proton */

function atom(ctx, x, y, r, col, sym, a = 1) {
  ball(ctx, x, y, r, col, a);
  if (sym && a > 0.3) drawMathText(ctx, sym, x, y + r * 0.04, { size: Math.max(10, r * 0.95), weight: 700, color: '#15120e', align: 'center', base: 'middle' });
}

/** A water molecule at (x, y) facing left; `k` (0 to 1) is how far a proton has landed on it, turning its O amber as H3O+. */
function water(ctx, x, y, r, k) {
  bond(ctx, x, y, x + r * 1.1, y - r * 1.05, r * 0.28);
  bond(ctx, x, y, x + r * 1.1, y + r * 1.05, r * 0.28);
  atom(ctx, x, y, r, k > 0.85 ? H3O_COL : O_COL, 'O');
  atom(ctx, x + r * 1.1, y - r * 1.05, r * 0.6, H_COL, 'H');
  atom(ctx, x + r * 1.1, y + r * 1.05, r * 0.6, H_COL, 'H');
}

/**
 * One acid H–X beside a water. The two bonding electrons sit on the bond at `pull` (0 halfway, 1 on X). The water tugs the proton:
 * it travels a share `go` of the way across (0 stays, 1 lands and stays) and, if it does not land, springs back. The electron pair stays
 * on X when the proton leaves, and X glows with the charge it now carries.
 */
function acidPair(ctx, ax, y, rX, col, sym, pull, go, t, wx, rW = rX * 0.8) {
  const rH = rW * 0.6;
  const hx0 = ax + rX + rH + rX * 0.5;
  const tug = seg(t, 2.2, 3.4) * (1 - seg(t, 5.0, 5.8));
  const k = tug * go;
  const land = wx - rW * 1.2 - rH;
  const hx = lerp(hx0, land, k);
  const gone = go >= 1 && tug > 0.9;
  if (!gone) bond(ctx, ax, y, hx, y, rX * 0.22, '#8c8376', 1 - k * 0.8);
  if (k > 0.75) bond(ctx, wx, y, hx, y, rX * 0.22, '#8c8376', (k - 0.75) / 0.25);
  const sit = seg(t, 0.6, 1.8);
  // The bonding pair: halfway along the bond at first, then pulled toward X by its electronegativity; it stays with X when H leaves.
  const mid = lerp(ax + rX, hx0 - rH, 0.5);
  const at = lerp(mid, ax + rX * 0.9, sit * pull);
  const ex = k > 0.05 ? lerp(at, ax + rX * 0.9, Math.min(1, k * 2)) : at;
  halo(ctx, ax, y, rX * 2.1, 'rgba(229,155,36,0.9)', 0.32 * Math.min(1, k * 1.4));
  atom(ctx, ax, y, rX, col, sym);
  ball(ctx, ex, y - rX * 0.3, rX * 0.17, AMBER);
  ball(ctx, ex, y + rX * 0.3, rX * 0.17, AMBER);
  atom(ctx, hx, y, rH, H_COL, 'H');
  water(ctx, wx, y, rW, k);
}

/* ---------------------------------------------------------------- 2a. halide-size (q4-structure s2) */
/**
 * HF, HCl, HBr, each beside a water, at the real relative sizes of F, Cl and Br. The bigger the atom, the longer and weaker its bond to H
 * and the more room its conjugate base has for the negative charge: HCl and HBr give their proton to the water, HF pulls its back.
 */
function halideSize(ctx, b, { clock }) {
  const t = clock % 6.4;
  const rows = [
    { label: '$\\ce{HF}$', sym: 'F', col: F_COL, r: 0.6, go: 0.45 },
    { label: '$\\ce{HCl}$', sym: 'Cl', col: CL_COL, r: 0.85, go: 1 },
    { label: '$\\ce{HBr}$', sym: 'Br', col: '#a0523d', r: 1, go: 1 }
  ];
  // Three columns in a low wide frame, three rows in a squarer one; atoms at F : Cl : Br's relative sizes, as large as the panel allows.
  const wide = b.w > b.h * 3.4;
  const gap = 14; const head = wide ? 40 : 0;
  const pw = wide ? (b.w - gap * 2) / 3 : b.w;
  const ph = wide ? b.h - head : (b.h - gap * 2) / 3;
  const R = Math.min(pw * 0.11, ph * (wide ? 0.21 : 0.32));
  rows.forEach((d, i) => {
    const px = wide ? b.x + i * (pw + gap) : b.x;
    const py = wide ? b.y + head : b.y + i * (ph + gap);
    panelBox(ctx, px, py, pw, ph);
    if (wide) formula(ctx, d.label, px + pw / 2, b.y + 16, 30, '#f4efe6');
    else formula(ctx, d.label, px + 60, py + ph / 2, 28, '#f4efe6');
    acidPair(ctx, px + pw * (wide ? 0.22 : 0.32), py + ph / 2, R * d.r, d.col, d.sym, 0.35, d.go, t, px + pw * (wide ? 0.8 : 0.78), R * 0.58);
  });
}

/* ---------------------------------------------------------------- 2. en-stabilize (q4-structure s3) */
/**
 * CH4, NH3, H2O and HF, each beside a water, the electronegativity (EN) of the atom holding H printed under it. The shared electron pair
 * slides toward that atom the more electronegative it is; when the water tugs, the proton leaves most easily where the pair is pulled
 * furthest, because the atom left behind holds the extra electrons, and with them the negative charge, best.
 */
function enStabilize(ctx, b, { clock }) {
  const t = clock % 6.4;
  const cols = [
    { label: '$\\ce{CH4}$', sym: 'C', col: C_COL, en: '2.55', pull: 0.15, go: 0.12 },
    { label: '$\\ce{NH3}$', sym: 'N', col: N_COL, en: '3.04', pull: 0.4, go: 0.25 },
    { label: '$\\ce{H2O}$', sym: 'O', col: O_COL, en: '3.44', pull: 0.65, go: 0.45 },
    { label: '$\\ce{HF}$', sym: 'F', col: F_COL, en: '3.98', pull: 0.9, go: 0.7 }
  ];
  // Four in a row in a low wide frame, two by two in a squarer one.
  const n = b.w > b.h * 3.4 ? 4 : 2;
  const gap = 16; const head = 34;
  const pw = (b.w - gap * (n - 1)) / n;
  const ph = (b.h - (4 / n - 1) * 8) / (4 / n) - head;
  cols.forEach((c, i) => {
    const px = b.x + (i % n) * (pw + gap);
    const py = b.y + Math.floor(i / n) * (ph + head + 8) + head;
    panelBox(ctx, px, py, pw, ph);
    formula(ctx, c.label, px + pw / 2, py - 17, 28, '#f4efe6');
    const R = Math.min(pw * 0.1, ph * 0.2);
    const y = py + ph * 0.4;
    const ax = px + pw * 0.24;
    acidPair(ctx, ax, y, R, c.col, c.sym, c.pull, c.go, t, px + pw * 0.8);
    formula(ctx, `$\\text{EN} = ${c.en}$`, Math.max(ax, px + 78), Math.min(y + R * 2.4, py + ph - 18), 26, '#d8d0c2');
  });
}

/* ---------------------------------------------------------------- 3. oxyacid-delocalize (q4-structure s4) */
/**
 * HClO and HClO4 lose their proton; the negative charge left behind (amber glow) stays on the one oxygen of ClO- but spreads over all four
 * oxygens of ClO4- by resonance, so each holds only a quarter of it. The more spread the charge, the more stable the base and the
 * stronger the acid.
 */
function oxyacidDelocalize(ctx, b, { clock }) {
  const t = clock % 7.0;
  const pw = (b.w - 30) / 2;
  const ph = b.h - 40;
  const py = b.y + 34;
  const leave = seg(t, 0.8, 1.9) * (1 - seg(t, 6.2, 6.9));
  const glow = seg(t, 1.7, 2.6) * (1 - seg(t, 6.0, 6.7));
  // Sizes in units of the frame's height, so the atoms stay readable in a low reward strip.
  const k = Math.min(b.h / 220, pw / 300);

  // Left: HClO -> ClO-, the charge kept on one oxygen.
  const lx = b.x;
  panelBox(ctx, lx, py, pw, ph);
  formula(ctx, leave > 0.5 ? '$\\ce{ClO-}$' : '$\\ce{HClO}$', lx + pw / 2, b.y + 14, 30, '#f4efe6');
  const lcx = lx + pw * 0.36; const lcy = py + ph * 0.5;
  const ox = lcx + 76 * k; const oy = lcy;
  const hx = lerp(ox + 40 * k, ox + 150 * k, leave); const hy = lerp(oy, oy - 50 * k, leave);
  const pulse = 0.9 + 0.1 * Math.sin(clock * 4.2);
  halo(ctx, ox, oy, 52 * k * pulse, '#e58324', 0.72 * glow);
  bond(ctx, lcx, lcy, ox, oy, 4 * k);
  bond(ctx, ox, oy, hx, hy, 3 * k, '#8c8376', 1 - leave);
  atom(ctx, lcx, lcy, 24 * k, CL_COL, 'Cl');
  atom(ctx, ox, oy, 18 * k, O_COL, 'O');
  atom(ctx, hx, hy, 11 * k, H_COL, 'H', 1 - seg(t, 1.8, 2.4));

  // Right: HClO4 -> ClO4-, the charge shared by all four oxygens.
  const rx = b.x + pw + 30;
  panelBox(ctx, rx, py, pw, ph);
  formula(ctx, leave > 0.5 ? '$\\ce{ClO4-}$' : '$\\ce{HClO4}$', rx + pw / 2, b.y + 14, 30, '#f4efe6');
  const rcx = rx + pw / 2; const rcy = py + ph * 0.5;
  const rad = 62 * k;
  const oxyPos = [0, 1, 2, 3].map(j => {
    const a = -Math.PI / 2 + j * (Math.PI / 2) + 0.2;
    return [rcx + Math.cos(a) * rad, rcy + Math.sin(a) * rad];
  });
  const [o0x, o0y] = oxyPos[1];
  const h2x = lerp(o0x + 36 * k, o0x + 130 * k, leave); const h2y = lerp(o0y, o0y + 30 * k, leave);
  oxyPos.forEach(([x, y], j) => {
    // The charge starts on the oxygen the proton left, then moves round all four in turn and settles shared.
    const spread = seg(t, 2.6, 4.2);
    const own = j === 1 ? 1 : 0;
    const wave = 0.5 + 0.5 * Math.cos(clock * 2.6 - j * (Math.PI / 2));
    const a = glow * lerp(own * 0.72, 0.18 + 0.14 * wave, spread);
    halo(ctx, x, y, lerp(52, 34, spread) * k, '#e58324', a);
    bond(ctx, rcx, rcy, x, y, 3.2 * k);
  });
  bond(ctx, o0x, o0y, h2x, h2y, 3 * k, '#8c8376', 1 - leave);
  atom(ctx, rcx, rcy, 22 * k, CL_COL, 'Cl');
  oxyPos.forEach(([x, y]) => atom(ctx, x, y, 16 * k, O_COL, 'O'));
  atom(ctx, h2x, h2y, 11 * k, H_COL, 'H', 1 - seg(t, 1.8, 2.4));
}

/* ---------------------------------------------------------------- shared: labelled molecules, sized by one unit `u` */

const hAtom = (ctx, x, y, u, a = 1) => atom(ctx, x, y, 0.27 * u, H_COL, 'H', a);

/** A carbon at (x, y) with three H on its left side. */
function methyl(ctx, x, y, u) {
  const hs = [[-0.45, -0.72], [-0.85, 0.05], [-0.4, 0.78]].map(([dx, dy]) => [x + dx * u, y + dy * u]);
  hs.forEach(h => bond(ctx, x, y, h[0], h[1], 0.13 * u));
  hs.forEach(h => hAtom(ctx, h[0], h[1], u));
  atom(ctx, x, y, 0.42 * u, C_COL, 'C');
}

/**
 * CH3–C(=O)–O at (x, y), its C=O up and to the right and the oxygen that holds the proton down and to the right. `share` (0 to 1) is how
 * far the charge has spread: at 1 both C–O bonds are drawn alike, one and a half each, and both oxygens glow the same.
 */
function carboxylate(ctx, x, y, u, { glow = 0, share = 0, pulse = 1 } = {}) {
  const c1 = [x - 1.25 * u, y]; const c2 = [x, y];
  const oD = [x + 0.72 * u, y - 0.95 * u]; const oS = [x + 0.72 * u, y + 0.95 * u];
  halo(ctx, oS[0], oS[1], 1.15 * u * pulse, '#e58324', glow * lerp(0.75, 0.42, share));
  halo(ctx, oD[0], oD[1], 1.15 * u * pulse, '#e58324', glow * 0.42 * share);
  bond(ctx, c1[0], c1[1], c2[0], c2[1], 0.15 * u);
  const second = (o, a) => {
    // The second line of a double bond, laid beside the first.
    const dx = o[0] - c2[0]; const dy = o[1] - c2[1]; const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l * 0.2 * u; const ny = dx / l * 0.2 * u;
    bond(ctx, c2[0] + nx, c2[1] + ny, o[0] + nx, o[1] + ny, 0.1 * u, AMBER, a);
  };
  bond(ctx, c2[0], c2[1], oD[0], oD[1], 0.14 * u);
  bond(ctx, c2[0], c2[1], oS[0], oS[1], 0.14 * u);
  second(oD, 1 - 0.5 * share);
  second(oS, 0.5 * share);
  methyl(ctx, c1[0], c1[1], u);
  atom(ctx, c2[0], c2[1], 0.42 * u, C_COL, 'C');
  atom(ctx, oD[0], oD[1], 0.42 * u, O_COL, 'O');
  atom(ctx, oS[0], oS[1], 0.42 * u, O_COL, 'O');
  return { oS, oD };
}

/* ---------------------------------------------------------------- 3b. carboxylate-share (q4-structure s5) */
/**
 * Ethanol and acetic acid each lose the proton on an oxygen. Ethanol's charge has one oxygen to sit on; acetate's spreads to the second
 * oxygen as the double bond is shared between both C–O bonds, so each oxygen carries half of it.
 */
function carboxylateShare(ctx, b, { clock }) {
  const t = clock % 7.0;
  const pw = (b.w - 30) / 2; const ph = b.h - 40; const py = b.y + 34;
  const leave = seg(t, 0.8, 2.0) * (1 - seg(t, 6.2, 6.9));
  const glow = seg(t, 1.6, 2.4) * (1 - seg(t, 6.0, 6.7));
  const share = seg(t, 2.6, 3.8) * (1 - seg(t, 6.0, 6.7));
  const pulse = 0.93 + 0.07 * Math.sin(clock * 4.2);
  const u = Math.min(ph / 3.6, pw / 6.4);
  const y = py + ph * 0.48;
  [0, 1].forEach(i => {
    const px = b.x + i * (pw + 30);
    panelBox(ctx, px, py, pw, ph);
    formula(ctx, i ? (leave > 0.5 ? '$\\ce{CH3COO-}$' : '$\\ce{CH3COOH}$') : (leave > 0.5 ? '$\\ce{CH3CH2O-}$' : '$\\ce{CH3CH2OH}$'), px + pw / 2, b.y + 14, 30, '#f4efe6');
    const cx = px + pw * 0.42;
    let o;
    if (i) o = carboxylate(ctx, cx, y, u, { glow, share, pulse }).oS;
    else {
      const c1 = [cx - 1.25 * u, y]; const c2 = [cx, y]; o = [cx + 1.15 * u, y + 0.35 * u];
      halo(ctx, o[0], o[1], 1.2 * u * pulse, '#e58324', glow * 0.8);
      bond(ctx, c1[0], c1[1], c2[0], c2[1], 0.15 * u);
      bond(ctx, c2[0], c2[1], o[0], o[1], 0.14 * u);
      [[-0.1, -0.85], [-0.1, 0.85]].forEach(([dx, dy]) => { bond(ctx, c2[0], c2[1], c2[0] + dx * u, c2[1] + dy * u, 0.13 * u); hAtom(ctx, c2[0] + dx * u, c2[1] + dy * u, u); });
      methyl(ctx, c1[0], c1[1], u);
      atom(ctx, c2[0], c2[1], 0.42 * u, C_COL, 'C');
      atom(ctx, o[0], o[1], 0.42 * u, O_COL, 'O');
    }
    const hx = lerp(o[0] + 0.85 * u, o[0] + 2.4 * u, leave); const hy = o[1] + 0.1 * u;
    bond(ctx, o[0] + 0.42 * u, o[1], hx, hy, 0.13 * u, '#8c8376', 1 - Math.min(1, leave * 2));
    hAtom(ctx, hx, hy, u, 1 - seg(t, 2.0, 2.6) * (1 - seg(t, 6.0, 6.3)));
  });
}

/* ---------------------------------------------------------------- 3c. base-grip (q4-structure s6) */
/**
 * The two ends of the bench's ranking, each beside acetic acid. Cl-, left by a strong acid, tugs the proton and loses it again: acetate
 * holds it better. OH-, left by water, takes the proton and keeps it, becoming water, and the charge moves to acetate.
 */
function baseGrip(ctx, b, { clock }) {
  const t = clock % 6.4;
  const pw = (b.w - 30) / 2; const ph = b.h - 40; const py = b.y + 34;
  const u = Math.min(ph / 3.6, pw / 7.4);
  const y = py + ph * 0.42;
  const tug = seg(t, 1.0, 2.2);
  [0, 1].forEach(i => {
    const px = b.x + i * (pw + 30);
    const k = i ? tug * (1 - seg(t, 5.7, 6.3)) : 0.32 * tug * (1 - seg(t, 2.5, 3.3));
    const done = i && k > 0.9;
    panelBox(ctx, px, py, pw, ph);
    formula(ctx, i ? (done ? '$\\ce{CH3COO- + H2O}$' : '$\\ce{CH3COOH + OH-}$') : '$\\ce{CH3COOH + Cl-}$', px + pw / 2, b.y + 14, 30, '#f4efe6');
    const cx = px + pw * 0.33;
    const { oS } = carboxylate(ctx, cx, y, u, { glow: i ? k : k * 0.8, share: i ? seg(k, 0.8, 1) : 0 });
    const bx = px + pw * 0.8; const by = oS[1];
    const rB = i ? 0.42 * u : 0.62 * u;
    halo(ctx, bx, by, rB * 2.6, '#e58324', 0.6 * (1 - (i ? k : k * 0.8)));
    if (i) { bond(ctx, bx, by, bx + 0.45 * u, by - 0.72 * u, 0.13 * u); hAtom(ctx, bx + 0.45 * u, by - 0.72 * u, u); }
    atom(ctx, bx, by, rB, i ? O_COL : CL_COL, i ? 'O' : 'Cl');
    const from = oS[0] + 0.8 * u; const land = bx - rB - 0.36 * u;
    const hx = lerp(from, land, k);
    bond(ctx, oS[0] + 0.42 * u, oS[1], hx, by, 0.13 * u, '#8c8376', 1 - Math.min(1, k * 2.4));
    if (k > 0.75) bond(ctx, bx - rB, by, hx, by, 0.13 * u, '#8c8376', (k - 0.75) / 0.25);
    hAtom(ctx, hx, by, u);
  });
}

/* ---------------------------------------------------------------- 4. four-salts (q5-salts s5) */
/**
 * Each salt's two ions beside one water. Na+, K+, Cl- and NO3- leave the water alone. F- pulls a proton off the water, which is left as OH-;
 * NH4+ hands a proton to the water, which becomes H3O+. Four panels in a row in a low wide frame, two by two in a squarer one.
 */
const SALT_CARDS = {
  nacl: ['$\\ce{NaCl}$', '7.00', 'nacl'], kno3: ['$\\ce{KNO3}$', '7.00', 'kno3'], naf: ['$\\ce{NaF}$', '8.09', 'naf'], nh4cl: ['$\\ce{NH4Cl}$', '5.13', 'nh4cl'],
  // The salts left by the 50 mL + 50 mL neutralizations, 0.050 M.
  acetate: ['$\\ce{CH3COONa}$', '8.72', 'acetate'], ammonium: ['$\\ce{NH4Cl}$', '5.28', 'nh4cl']
};
const saltPanels = (...keys) => (ctx, b, { clock }) => saltCards(ctx, b, clock, keys.map(k => SALT_CARDS[k]));

function saltCards(ctx, b, clock, cards) {
  const t = clock % 6.8;
  const n = cards.length;
  const cols = n < 4 ? n : b.w > b.h * 3.4 ? 4 : 2;
  const gap = 18;
  const pw = (b.w - gap * (cols - 1)) / cols;
  const rows = n / cols;
  const ph = (b.h - gap * (rows - 1)) / rows;
  const k = seg(t, 0.8, 2.2) * (1 - seg(t, 5.2, 6.2));
  cards.forEach(([name, pH, kind], i) => {
    const px = b.x + (i % cols) * (pw + gap); const py = b.y + Math.floor(i / cols) * (ph + gap);
    panelBox(ctx, px, py, pw, ph);
    const acts = kind === 'naf' || kind === 'nh4cl' || kind === 'acetate';
    // A pane too narrow for both on one line prints the pH under the salt.
    const narrow = pw < 320 && ph > 260;
    formula(ctx, name, px + pw * (narrow ? 0.5 : 0.28), py + 24, 27, '#f4efe6');
    formula(ctx, `pH ${pH}`, px + pw * (narrow ? 0.5 : 0.72), py + (narrow ? 62 : 24), 25, acts ? AMBER : '#cfc7b8');
    const u = Math.min((ph - 46) / (kind === 'acetate' ? 4 : 3.6), pw / (kind === 'acetate' ? 9 : 7));
    const y = py + 44 + (ph - 50) * 0.42;
    const bob = Math.sin(clock * 1.6 + i) * 0.08 * u;
    const nameAt = (tex, x, col = '#cfc7b8') => formula(ctx, tex, x, y + 1.62 * u, Math.max(17, 0.52 * u), col);
    // The ion that never reacts stands at the left.
    const x1 = px + pw * (kind === 'acetate' ? 0.09 : 0.14); const x2 = px + pw * 0.44; const wx = px + pw * 0.8;
    const idle = { nacl: ['Na', NA_COL, 0.44, '$\\ce{Na+}$'], kno3: ['K', K_COL, 0.55, '$\\ce{K+}$'], naf: ['Na', NA_COL, 0.44, '$\\ce{Na+}$'], acetate: ['Na', NA_COL, 0.44, '$\\ce{Na+}$'], nh4cl: ['Cl', CL_COL, 0.6, '$\\ce{Cl-}$'] }[kind];
    atom(ctx, x1, y + bob, idle[2] * u, idle[1], idle[0]);
    nameAt(idle[3], x1);
    const rO = 0.46 * u;
    const hs = [[0.5, -0.66], [0.5, 0.66]];
    // The water's two H: for F- the lower one leaves, so it is drawn by the transfer below.
    const waterO = (col, skip) => {
      hs.forEach(([dx, dy], j) => { if (j !== skip) { bond(ctx, wx, y, wx + dx * u, y + dy * u, 0.13 * u); } });
      atom(ctx, wx, y, rO, col, 'O');
      hs.forEach(([dx, dy], j) => { if (j !== skip) hAtom(ctx, wx + dx * u, y + dy * u, u); });
    };
    if (kind === 'nacl') { atom(ctx, x2, y - bob, 0.6 * u, CL_COL, 'Cl'); nameAt('$\\ce{Cl-}$', x2); waterO(O_COL); nameAt('$\\ce{H2O}$', wx); return; }
    if (kind === 'kno3') {
      [-90, 30, 150].forEach(d => { const a = d * Math.PI / 180; const ox = x2 + Math.cos(a) * 0.85 * u; const oy = y - bob + Math.sin(a) * 0.85 * u; bond(ctx, x2, y - bob, ox, oy, 0.15 * u); atom(ctx, ox, oy, 0.4 * u, O_COL, 'O'); });
      atom(ctx, x2, y - bob, 0.42 * u, N_COL, 'N'); nameAt('$\\ce{NO3-}$', x2); waterO(O_COL); nameAt('$\\ce{H2O}$', wx); return;
    }
    const done = k > 0.85;
    if (kind === 'acetate') {
      const ax = px + pw * 0.45;
      // Set lower than the other salts, so its upper oxygen clears the heading; the oxygen that takes the proton is level with the water.
      const yo = y + 0.45 * u; const ox = ax + 0.72 * u;
      const hx = lerp(wx - 0.8 * u, ox + 0.76 * u, k); const hy = lerp(y, yo, k) - Math.sin(k * Math.PI) * 0.4 * u;
      halo(ctx, wx, y, 1.1 * u, '#e58324', 0.55 * k);
      if (k < 0.4) bond(ctx, wx, y, hx, hy, 0.13 * u, '#8c8376', 1 - k / 0.4);
      if (k > 0.7) bond(ctx, ox, yo, hx, hy, 0.13 * u, '#8c8376', (k - 0.7) / 0.3);
      carboxylate(ctx, ax, yo - 0.95 * u, u, { glow: 0.7 * (1 - k), share: 1 - k });
      waterO(O_COL, 1); hAtom(ctx, hx, hy, u);
      nameAt(done ? '$\\ce{CH3COOH}$' : '$\\ce{CH3COO-}$', ax, done ? AMBER : '#cfc7b8'); nameAt(done ? '$\\ce{OH-}$' : '$\\ce{H2O}$', wx, done ? AMBER : '#cfc7b8');
      return;
    }
    if (kind === 'naf') {
      // The water's proton on the side facing F- crosses to it.
      const from = [wx - 0.8 * u, y]; const to = [x2 + 0.78 * u, y];
      const hx = lerp(from[0], to[0], k); const hy = y - Math.sin(k * Math.PI) * 0.4 * u;
      halo(ctx, x2, y, 1.1 * u, '#e58324', 0.55 * (1 - k)); halo(ctx, wx, y, 1.1 * u, '#e58324', 0.55 * k);
      if (k < 0.4) bond(ctx, wx, y, hx, hy, 0.13 * u, '#8c8376', 1 - k / 0.4);
      if (k > 0.7) bond(ctx, x2, y, hx, hy, 0.13 * u, '#8c8376', (k - 0.7) / 0.3);
      atom(ctx, x2, y, 0.45 * u, F_COL, 'F'); waterO(O_COL, 1); hAtom(ctx, hx, hy, u);
      nameAt(done ? '$\\ce{HF}$' : '$\\ce{F-}$', x2, done ? AMBER : '#cfc7b8'); nameAt(done ? '$\\ce{OH-}$' : '$\\ce{H2O}$', wx, done ? AMBER : '#cfc7b8');
      return;
    }
    const from = [x2 + 0.85 * u, y]; const to = [wx - 0.8 * u, y];
    const hx = lerp(from[0], to[0], k); const hy = y - Math.sin(k * Math.PI) * 0.4 * u;
    [[-0.2, -0.82], [-0.8, 0.2], [0.1, 0.84]].forEach(([dx, dy]) => { bond(ctx, x2, y, x2 + dx * u, y + dy * u, 0.13 * u); hAtom(ctx, x2 + dx * u, y + dy * u, u); });
    if (k < 0.4) bond(ctx, x2, y, hx, hy, 0.13 * u, '#8c8376', 1 - k / 0.4);
    if (k > 0.7) bond(ctx, wx, y, hx, hy, 0.13 * u, '#8c8376', (k - 0.7) / 0.3);
    atom(ctx, x2, y, 0.45 * u, N_COL, 'N'); waterO(done ? H3O_COL : O_COL); hAtom(ctx, hx, hy, u);
    nameAt(done ? '$\\ce{NH3}$' : '$\\ce{NH4+}$', x2, done ? AMBER : '#cfc7b8'); nameAt(done ? '$\\ce{H3O+}$' : '$\\ce{H2O}$', wx, done ? AMBER : '#cfc7b8');
  });
}

/** Three H3O+ and the two OH- poured on them: two pairs become water and one H3O+ is left over. */
function excessAcid(ctx, b, { clock }) {
  const t = clock % 6.4;
  const come = seg(t, 0.4, 1.4); const k = seg(t, 1.7, 2.7); const back = 1 - seg(t, 5.9, 6.4);
  const gap = 18; const pw = (b.w - 2 * gap) / 3; const u = Math.min((b.h - 60) / 3.4, pw / 5.6);
  const y = b.y + b.h * 0.44;
  ctx.save(); ctx.globalAlpha *= back;
  for (let i = 0; i < 3; i++) {
    const px = b.x + i * (pw + gap);
    panelBox(ctx, px, b.y, pw, b.h);
    const pair = i < 2; const done = pair && k > 0.85;
    const x1 = px + pw * (pair ? 0.27 : 0.5); const x2 = px + pw * 0.76;
    [[-0.5, -0.66], [-0.5, 0.66]].forEach(([dx, dy]) => { bond(ctx, x1, y, x1 + dx * u, y + dy * u, 0.13 * u); hAtom(ctx, x1 + dx * u, y + dy * u, u); });
    const land = x2 - 0.8 * u; const from = x1 + 0.8 * u; const hx = pair ? lerp(from, land, k) : from;
    if (!pair || k < 0.4) bond(ctx, x1, y, hx, y, 0.13 * u);
    atom(ctx, x1, y, 0.46 * u, done || (pair && k > 0.5) ? O_COL : H3O_COL, 'O');
    if (pair && come > 0.02) {
      const oy = y - (1 - come) * b.h * 0.3;
      if (k > 0.7) bond(ctx, x2, y, hx, y, 0.13 * u);
      bond(ctx, x2, oy, x2 + 0.5 * u, oy + 0.66 * u, 0.13 * u, '#8c8376', come);
      atom(ctx, x2, oy, 0.46 * u, O_COL, 'O', come); hAtom(ctx, x2 + 0.5 * u, oy + 0.66 * u, u, come);
      if (come > 0.9) formula(ctx, done ? '$\\ce{H2O}$' : '$\\ce{OH-}$', x2, y + 1.62 * u, Math.max(20, 0.52 * u), '#cfc7b8');
    }
    hAtom(ctx, hx, y, u);
    formula(ctx, done ? '$\\ce{H2O}$' : '$\\ce{H3O+}$', x1, y + 1.62 * u, Math.max(20, 0.52 * u), done ? '#cfc7b8' : AMBER);
  }
  ctx.restore();
}

/** One worked line of maths, large, in the middle of the picture (debriefs only). */
const mathLine = tex => (ctx, b) => formula(ctx, tex, b.x + b.w / 2, b.y + b.h / 2, Math.min(46, b.h * 0.16), '#f4efe6');

export const VERDIGRIS_ANIMS = {
  ...VERDIGRIS_FLASK_ANIMS,
  'acid-from-base': mathLine('$[\\ce{HCl}] = \\dfrac{0.0225\\text{ L} \\times 0.200\\text{ M}}{0.0250\\text{ L}} = 0.180\\text{ M}$'),
  'acetate-water': saltPanels('acetate'),
  'ammonium-water': saltPanels('ammonium'),
  'neutral-ends': saltPanels('nacl', 'acetate', 'ammonium'),
  'excess-acid': excessAcid,
  'acid-ionization': acidIonization,
  'halide-size': halideSize,
  'en-stabilize': enStabilize,
  'oxyacid-delocalize': oxyacidDelocalize,
  'carboxylate-share': carboxylateShare,
  'base-grip': baseGrip,
  'four-salts': saltPanels('nacl', 'kno3', 'naf', 'nh4cl')
};

export function paintVerdigrisAnim(ctx, name, b, opts = {}) {
  const fn = VERDIGRIS_ANIMS[name];
  if (!fn) return;
  ctx.save();
  try { fn(ctx, b, { clock: opts.clock ?? 0 }); } finally { ctx.restore(); }
}

/** Stand animation `spec.scene` under a reward card. Returns a stop function. */
export function mountVerdigrisAnim(view, spec, still = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 420;
  // The canvas takes its frame's shape (a bench's reward strip is wide and low), so a painter laid out by box width fills it instead of
  // shrinking to a 960 by 420 picture in its middle.
  const fit = () => {
    const cw = canvas.clientWidth; const chh = canvas.clientHeight;
    if (!cw || !chh) return;
    const want = Math.max(960, Math.min(2600, Math.round(420 * (cw / chh))));
    if (canvas.width !== want) { canvas.width = want; box.w = want - 48; }
  };
  canvas.style.cssText = 'display:block;width:100%;height:100%;box-sizing:border-box;object-fit:contain;background:#0d0c0a;border:1px solid var(--border-durasteel);';
  view.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const box = { x: 24, y: 20, w: 912, h: 380 };
  const paint = clock => {
    fit();
    paintPlate(ctx, canvas.width, canvas.height, clock);
    paintVerdigrisAnim(ctx, spec.scene, box, { clock });
  };
  if (still) { paint(3.6); return () => canvas.remove(); }
  let raf = 0;
  const t0 = performance.now();
  const loop = now => { paint((now - t0) / 1000); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}

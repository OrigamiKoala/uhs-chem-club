/**
 * kits/matter-angle.js — a bond angle that changes when one thing in the molecule changes.
 *
 *   angles   the center of a molecule with two of its bonds and its lone electrons. Each case names the molecule before and after; the key
 *            plays the change (the outer atoms swap, the shared pairs move along their bonds, a lone pair loses an electron) and the angle
 *            follows. Both angles stay on the card. What was run is read with `traceRead`.
 *   mates    two molecules brought together. A dashed line forms only where a hydrogen on N, O or F meets a lone pair on N, O or F.
 *   owners   a molecule with every outer electron drawn. The key moves each shared pair to the atom that attracts it more, and splits a
 *            pair between two atoms of the same element, so the electrons each atom is counted as having can be read off.
 *
 * Pure of THREE; at 3D On its atoms stand up as balls (`solid-claims.js`).
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { frameOf, say } from './pot-draw.js';
import { registerFixture } from './matter-registry.js';
import { box, poly } from './glass-shapes.js';
import { inkOf } from './particle-panel.js';
import { paintRegroup, playClock } from './regroup-flat.js';
import { gateRun } from './commit-gate.js';
import { pretty } from '../../engine/reactdata.js';
import { traceRead } from './matter-trial.js';
import { still } from './rig3d.js';

const { amber: AMBER, dust: DUST, steel: STEEL } = PLATE_COLORS;
const DIM = '#8f8778';

/** `cases`: `[{ name, from: { f, core, outer, angle, lone, r, share }, to: {...} }]`; `lone` is 2 or 1 electrons, `share` how far out along the bond the shared pair sits (0 to 1), `r` the outer atom's radius. */
export function anglesFixture(id, at, { cases, dialLabel = 'Pair', runLabel = 'Change', title = 'Two of the bonds', w = 84, h = 58, gate = null, gateMsg = '' }) {
  return {
    id, kind: 'angles', label: title, at: { ...at }, size: { w, h }, runLabel,
    dials: { pick: { min: 1, max: cases.length, step: 1, value: 1, label: dialLabel, labels: cases.map(c => c.name) } },
    props: { backdrop: true, live: true, runs: cases, ctop: 18, grab: { pick: 3.4 }, dialIndent: 5, ...(gate ? { gate, gateMsg } : {}) }
  };
}

const mix = (a, b, u) => a + (b - a) * u;

registerFixture('angles', {
  run(state, fid) { const r = traceRead(state, fid); return gateRun(state, r.f) || { x: 1000 * (r.i + 1), y: 1000 * (r.i + 1), label: `${fid}|${r.i}` }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const r = traceRead(state, f.id); const { from: a, to: z } = r.run; const top = p.ctop; const H = f.size.h - top - 9; const vw = f.size.w - 34;
    box(ctx, F, 2.5, top, vw, H, '#100f0c', STEEL);
    const t = r.ran ? (still() ? 9 : playClock(`${f.id}|angles`, `${r.i}`, b.clock || 0)) : 0; const u = Math.max(0, Math.min(1, (t - 0.3) / 1.6)); const k = u * u * (3 - 2 * u);
    const ang = mix(a.angle, z.angle, k); const share = mix(a.share, z.share, k); const R = mix(a.r, z.r, k); const L = 11.5; const cx = 2.5 + vw / 2; const cy = top + H * 0.46;
    const lone = mix(a.lone, z.lone, k); const half = (ang / 2) * Math.PI / 180;
    // The lone electrons' space: wide for a pair, narrow for one.
    const lw = 2.1 + 1.5 * (lone - 1); const lobe = Array.from({ length: 25 }, (_, i) => { const q = -Math.PI / 2 + (i / 24) * Math.PI; const s = Math.cos(q); return [cx + Math.sin(q) * lw * (0.35 + 0.65 * s), cy - 2 - 8.2 * s]; });
    poly(ctx, F, lobe, '#4a4335', '#8c7a50');
    const dot = (x, y, on = 1) => { if (on <= 0.02) return; ctx.globalAlpha = on; ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), F.len(0.62), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
    const atoms = [{ el: a.core, x: cx, y: cy, r: 3.1 }]; const ends = [-1, 1].map(s => [cx + s * Math.sin(half) * L, cy + Math.cos(half) * L]);
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1.4; ctx.beginPath(); for (const e of ends) { ctx.moveTo(F.x(cx), F.y(cy)); ctx.lineTo(F.x(e[0]), F.y(e[1])); } ctx.stroke(); ctx.lineWidth = 1;
    for (const e of ends) atoms.push({ el: k < 0.5 ? a.outer : z.outer, x: e[0], y: e[1], r: R });
    paintRegroup(ctx, { hollows: [], atoms }, { X: F.x, Y: F.y, L: F.len, ink: inkOf, ring: AMBER });
    dot(cx - (lone > 1 ? 0.9 : 0.9 * (lone - 1)), cy - 7.2); dot(cx + 0.9, cy - 7.2, lone - 1);
    // Each shared pair, between the two atoms' edges.
    for (const e of ends) { const q = (3.1 + share * (L - 3.1 - R)) / L; const nx = -(e[1] - cy) / L; const ny = (e[0] - cx) / L; for (const s of [-1, 1]) dot(cx + (e[0] - cx) * q + nx * s * 0.75, cy + (e[1] - cy) * q + ny * s * 0.75); }
    ctx.strokeStyle = AMBER; ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), F.len(5.4), Math.PI / 2 - half, Math.PI / 2 + half); ctx.stroke();
    say(ctx, `${ang.toFixed(0)}°`, F.x(cx), F.y(cy + 8.8), F.size(2.6, 7), { align: 'center', color: AMBER, weight: 700 });
    const rx = 2.5 + vw + 2; const rw = f.size.w - rx - 2.5; box(ctx, F, rx, top, rw, H);
    [[a, true], [z, u >= 1]].forEach(([m, on], i) => {
      const y = top + 3.6 + i * 11; say(ctx, pretty(m.f).replace('-', '⁻'), F.x(rx + 2), F.y(y), F.size(2.6, 7), { color: DUST, weight: 700 });
      say(ctx, on ? `${m.angle}°` : '', F.x(rx + 2), F.y(y + 4.4), F.size(3, 7.6), { color: i ? AMBER : DIM, weight: 700 });
    });
  }
});

/* ------------------------------------------------------------------
   TWO MOLECULES BROUGHT TOGETHER
   ------------------------------------------------------------------ */

const methyl = (x, y, out) => [['C', x, y], ...[-1, 0, 1].map(k => { const a = out + k * 1.15; return ['H', x + Math.cos(a) * 3.3, y + Math.sin(a) * 3.3]; })];
/** Flat layouts, in table units. `give`: the atom that faces right when it stands on the left; `take`: the atom at (0, 0) that faces left. `lone`: which way each lone pair points. */
const MATES = {
  water: { name: 'Water', f: 'H₂O', atoms: [['O', 0, 0], ['H', 3.6, 0], ['H', -0.9, -3.5]], links: [[0, 1], [0, 2]], lone: [2.3, 3.5], give: 1, donor: true },
  methanol: { name: 'Methanol', f: 'CH₃OH', atoms: [['O', 0, 0], ['H', 3.6, 0], ...methyl(-2.2, 4.4, 2.3)], links: [[0, 1], [0, 2], [2, 3], [2, 4], [2, 5]], lone: [3.4, 4.6], give: 1, donor: true },
  acetone: { name: 'Acetone', f: '(CH₃)₂CO', atoms: [['O', 0, 0], ['C', 5, 0], ...methyl(8, -4.4, -0.9), ...methyl(8, 4.4, 0.9)], links: [[0, 1], [0, 1, 2], [1, 2], [1, 6], [2, 3], [2, 4], [2, 5], [6, 7], [6, 8], [6, 9]], lone: [2.5, 3.8], give: 4 },
  ether: { name: 'Dimethyl ether', f: 'CH₃OCH₃', atoms: [['O', 0, 0], ...methyl(2.6, -4.2, -0.8), ...methyl(2.6, 4.2, 0.8)], links: [[0, 1], [0, 5], [1, 2], [1, 3], [1, 4], [5, 6], [5, 7], [5, 8]], lone: [2.5, 3.8], give: 3 },
  methane: { name: 'Methane', f: 'CH₄', atoms: [['C', 0, 0], ['H', -3.6, 0], ['H', 1.2, -3.4], ['H', 3.4, 1.4], ['H', 0.2, 3.6]], links: [[0, 1], [0, 2], [0, 3], [0, 4]], lone: [], give: 3 }
};
/** Whether the left molecule's facing hydrogen can form a hydrogen bond with the right molecule's facing atom. */
export const formsBond = (left, right) => Boolean(MATES[left].donor && MATES[right].lone.length);

/** `cases`: `[{ name, left, right }]`, names of `MATES`. */
export function matesFixture(id, at, { cases, dialLabel = 'Pair', runLabel = 'Bring Together', title = 'Two molecules meet', w = 84, h = 52, gate = null, gateMsg = '' }) {
  return {
    id, kind: 'mates', label: title, at: { ...at }, size: { w, h }, runLabel,
    dials: { pick: { min: 1, max: cases.length, step: 1, value: 1, label: dialLabel, labels: cases.map(c => c.name) } },
    props: { backdrop: true, live: true, runs: cases, ctop: 18, grab: { pick: 3.4 }, dialIndent: 5, ...(gate ? { gate, gateMsg } : {}) }
  };
}

registerFixture('mates', {
  run(state, fid) { const r = traceRead(state, fid); return gateRun(state, r.f) || { x: 1000 * (r.i + 1), y: 1000 * (r.i + 1), label: `${fid}|${r.i}` }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const r = traceRead(state, f.id); const top = p.ctop; const w = f.size.w - 5; const H = f.size.h - top - 9; const A = MATES[r.run.left]; const Z = MATES[r.run.right];
    box(ctx, F, 2.5, top, w, H, '#100f0c', STEEL);
    const t = r.ran ? (still() ? 9 : playClock(`${f.id}|mates`, `${r.i}`, b.clock || 0)) : 0; const u = Math.max(0, Math.min(1, (t - 0.3) / 1.8)); const k = u * u * (3 - 2 * u);
    const bonds = formsBond(r.run.left, r.run.right); const gap = mix(15, bonds ? 7.2 : 10, k); const cx = 2.5 + w / 2; const cy = top + H * 0.46;
    const gx = A.atoms[A.give][1]; const gy = A.atoms[A.give][2]; const right = Math.min(...Z.atoms.map(q => q[1])); const wob = u >= 1 && !bonds && !still() ? 0.9 * Math.sin((b.clock || 0) * 1.1) : 0;
    const la = cx - gap / 2 - gx - 2 - wob; const lz = cx + gap / 2 - right - 2 + wob; const ya = cy - (A.donor ? gy : 0);
    const put = (M, ox, oy) => {
      ctx.strokeStyle = DUST; ctx.lineWidth = 1.3; ctx.beginPath();
      for (const l of M.links) { const [p1, p2] = l.length === 3 ? [M.atoms[0], M.atoms[1]] : [M.atoms[l[0]], M.atoms[l[1]]]; const off = l.length === 3 ? 0.9 : M.links.some(q => q.length === 3 && l[0] === 0) ? -0.9 : 0; ctx.moveTo(F.x(ox + p1[1]), F.y(oy + p1[2] + off)); ctx.lineTo(F.x(ox + p2[1]), F.y(oy + p2[2] + off)); }
      ctx.stroke(); ctx.lineWidth = 1;
      return M.atoms.map(([el, x, y]) => ({ el, x: ox + x, y: oy + y, r: el === 'H' ? 1.35 : 2.2 }));
    };
    const pairs = (M, ox, oy) => { ctx.fillStyle = AMBER; for (const a of M.lone) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(F.x(ox + Math.cos(a) * 3.1 - Math.sin(a) * 0.75 * s), F.y(oy + Math.sin(a) * 3.1 + Math.cos(a) * 0.75 * s), F.len(0.5), 0, Math.PI * 2); ctx.fill(); } };
    const atoms = [...put(A, la, ya), ...put(Z, lz, cy)]; paintRegroup(ctx, { hollows: [], atoms }, { X: F.x, Y: F.y, L: F.len, ink: inkOf, ring: AMBER });
    for (const q of atoms) if (!b.bodies) say(ctx, q.el, F.x(q.x), F.y(q.y), F.size(q.el === 'H' ? 1.6 : 2.1, 5), { align: 'center', color: '#14120f', weight: 700 });
    pairs(A, la, ya); pairs(Z, lz, cy);
    if (bonds && u >= 1) { ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.setLineDash([F.len(1), F.len(0.8)]); ctx.beginPath(); ctx.moveTo(F.x(la + gx + 1.6), F.y(ya + gy)); ctx.lineTo(F.x(lz - 2.5), F.y(cy)); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; }
    [[A, 2.5 + w * 0.25], [Z, 2.5 + w * 0.75]].forEach(([M, x]) => say(ctx, `${M.name}, ${M.f}`, F.x(x), F.y(top + H - 2.6), F.size(2.2, 6.4), { align: 'center', color: DUST, maxW: F.len(w * 0.47) }));
  }
});

/* ------------------------------------------------------------------
   WHOSE ELECTRONS
   ------------------------------------------------------------------ */

/** `cases`: `[{ name, atoms: [[el, x, y]], shared: [[i, j, take]], lone: [[i, angle]] }]`; `take` is the atom that gets the pair, or -1 to split it. */
export function ownersFixture(id, at, { cases, dialLabel = 'Compound', runLabel = 'Assign the Electrons', title = 'Outer electrons', w = 92, h = 58, gate = null, gateMsg = '' }) {
  return {
    id, kind: 'owners', label: title, at: { ...at }, size: { w, h }, runLabel,
    dials: { pick: { min: 1, max: cases.length, step: 1, value: 1, label: dialLabel, labels: cases.map(c => c.name) } },
    props: { backdrop: true, live: true, runs: cases, ctop: 18, grab: { pick: 3.4 }, dialIndent: 5, ...(gate ? { gate, gateMsg } : {}) }
  };
}
/** How many outer electrons atom `i` of a case is counted as having once the pairs are assigned. */
export const ownedBy = (c, i) => 2 * c.lone.filter(l => l[0] === i).length + c.shared.reduce((s, [a, z, take]) => s + (a !== i && z !== i ? 0 : take === -1 ? 1 : take === i ? 2 : 0), 0);

registerFixture('owners', {
  run(state, fid) { const r = traceRead(state, fid); return gateRun(state, r.f) || { x: 1000 * (r.i + 1), y: 1000 * (r.i + 1), label: `${fid}|${r.i}` }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const r = traceRead(state, f.id); const c = r.run; const top = p.ctop; const w = f.size.w - 5; const H = f.size.h - top - 9;
    box(ctx, F, 2.5, top, w, H, '#100f0c', STEEL);
    const t = r.ran ? (still() ? 9 : playClock(`${f.id}|owners`, `${r.i}`, b.clock || 0)) : 0; const u = Math.max(0, Math.min(1, (t - 0.3) / 1.6)); const k = u * u * (3 - 2 * u);
    const cx = 2.5 + w / 2; const cy = top + H / 2; const P = c.atoms.map(([el, x, y]) => ({ el, x: cx + x, y: cy + y, r: el === 'H' ? 2.4 : 3.3 }));
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1.3; ctx.setLineDash(k > 0.5 ? [3, 3] : []); ctx.beginPath(); for (const [i, j] of c.shared) { ctx.moveTo(F.x(P[i].x), F.y(P[i].y)); ctx.lineTo(F.x(P[j].x), F.y(P[j].y)); } ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    paintRegroup(ctx, { hollows: [], atoms: P }, { X: F.x, Y: F.y, L: F.len, ink: inkOf, ring: AMBER });
    if (!b.bodies) for (const q of P) say(ctx, q.el, F.x(q.x), F.y(q.y), F.size(2.4, 6.6), { align: 'center', color: '#14120f', weight: 700 });
    ctx.fillStyle = AMBER; const dot = (x, y) => { ctx.beginPath(); ctx.arc(F.x(x), F.y(y), F.len(0.7), 0, Math.PI * 2); ctx.fill(); };
    for (const [i, a] of c.lone) for (const s of [-1, 1]) dot(P[i].x + Math.cos(a) * (P[i].r + 1.5) - Math.sin(a) * 1.1 * s, P[i].y + Math.sin(a) * (P[i].r + 1.5) + Math.cos(a) * 1.1 * s);
    for (const [i, j, take] of c.shared) {
      const A = P[i]; const Z = P[j]; const d = Math.hypot(Z.x - A.x, Z.y - A.y); const ex = (Z.x - A.x) / d; const ey = (Z.y - A.y) / d; const mid = (A.r + (d - Z.r)) / 2; const nearA = A.r + 1.3; const nearZ = d - Z.r - 1.3;
      for (const s of [-1, 1]) { const goal = take === -1 ? (s < 0 ? nearA : nearZ) : take === i ? nearA : nearZ; const q = mix(mid, goal, k); const o = take === -1 ? mix(1.1 * s, 0, k) : 1.1 * s; dot(A.x + ex * q - ey * o, A.y + ey * q + ex * o); }
    }
  }
});

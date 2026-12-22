/**
 * kits/nuke-scale.js — Cinder Halo's balance (`nscale`), binding-energy curve (`ncurve`) and chain chamber (`nchain`).
 *
 *   nscale   two pans and a beam. In build mode the left pan is loaded a proton or a neutron at a time ("Add Proton", "Add Neutron";
 *            Undo takes one off); otherwise each pan holds a named load. Each pan prints its mass in u to six decimals (`massOf` in `nucdata.js`) and
 *            the beam tips toward the heavier.
 *   ncurve   binding energy per nucleon against mass number, from `BE_PER_NUCLEON`. Tap a point to read it (and, where the stage asks,
 *            to answer with it). `marks` names the points shown; an unnamed mark carries only a letter.
 *   nchain   a block of uranium-235. In `split` mode "Fire Neutron" splits one nucleus into barium-141, krypton-92 and three neutrons; in
 *            `chain` mode it runs four generations of fission with the control rods soaking up the number of each fission's three
 *            neutrons the rod keys set, and prints the fissions in each generation.
 */

import { massOf, LOADS, BE_PER_NUCLEON, longName, generations, MASS } from '../../engine/nucdata.js';
import { registerFixture } from './nuke-registry.js';
import { splitShapes, splitRest, SPLIT_DONE } from './nuke-split.js';
import { paintScene, sceneDress, memOf, since } from './lantern-scene.js';
import { C, frameOf, say, title, foot, box, key, keyRow, progress, clamp, lerp, ease, fadeTo } from './nuke-draw.js';
import { nucleusOf, turned } from './nuke-pack.js';

/* ------------------------------------------------------------------ the balance */

export function nscaleFixture(id, at, { build = false, left = null, right, leftLabel = '', rightLabel = '', hideRightUntil = null, showDiff = false, hideMass = false, w = 96, h = 40, title: ttl = 'Balance' } = {}) {
  const dials = build ? { np: { min: 0, max: 4, step: 1, value: 0, label: 'Protons' }, nn: { min: 0, max: 4, step: 1, value: 0, label: 'Neutrons' } } : {};
  return { id, kind: 'nscale', label: ttl, at: { ...at }, size: { w, h }, noRun: true, dials, props: { build, left, right, leftLabel, rightLabel, hideRightUntil, showDiff, hideMass, hidden: Object.keys(dials) } };
}
/** The two pans' loads and masses (u); the left is null while empty. */
export function scaleRead(state, id) {
  const f = state.fixtures[id];
  const p = f.props;
  const leftLoad = p.build ? { p: Math.round(f.dials.np.value), n: Math.round(f.dials.nn.value) } : (p.left ? LOADS[p.left] : null);
  const empty = !leftLoad || (p.build && !leftLoad.p && !leftLoad.n);
  const rightHidden = p.hideRightUntil && !(state.fixtures?.[p.hideRightUntil]?.props?.last?.n > 0);
  return { leftLoad, left: empty ? null : massOf(leftLoad), right: (rightHidden || !p.right) ? null : massOf(LOADS[p.right]) };
}
const scaleKeys = f => {
  if (!f.props.build) return [];
  const zs = keyRow(['Add Proton', 'Add Neutron'], 0, f.size.h - 7.4, { h: 5.6, per: 2.1 });
  return zs.map((z, i) => ({ ...z, x0: z.x0 + 2, x1: z.x1 + 2, text: ['Add Proton', 'Add Neutron'][i], i }));
};
/** Where a named nucleus on a pan comes from: its protons and neutrons. */
const PAN_NUCLEI = { He4n: [2, 2], H2n: [1, 1], 'U-235': [92, 143], 'Ba-141': [56, 85], 'Kr-92': [36, 56] };
/** The radius every proton and neutron on a pan is drawn at, free or in a light nucleus. */
const PAN_R = 1.6;
const PACKS = new Map();
const packOf = (Z, N) => { const k = `${Z}:${N}`; if (!PACKS.has(k)) PACKS.set(k, nucleusOf(Z, N, 'pan')); return PACKS.get(k); };
/**
 * How a part of a load is drawn: a free proton or neutron, or a nucleus packed in 3D. A light nucleus (four or fewer) keeps its nucleons at
 * the free ones' size; a heavy one is drawn shrunk to about the size of a light one, so it fits on the pan (not to scale; its name is on
 * the pan's label).
 */
function partOf(kind) {
  if (kind === 'p' || kind === 'n') return { kind, ext: PAN_R };
  const [Z, N] = PAN_NUCLEI[kind] || [1, 0];
  const nuc = packOf(Z, N);
  const sc = nuc.A <= 4 ? PAN_R / 0.475 : (2.3 * Math.cbrt(nuc.A / 92)) / nuc.R;
  const r = nuc.A <= 4 ? PAN_R : Math.max(0.12, 0.475 * sc);
  return { kind, nuc, sc, r, ext: (nuc.R - 0.5) * sc + r };
}
/** How much bigger than its smallest a balance is drawn, so it fills the plate it is given. */
const scaleU = f => clamp(Math.min(f.size.h / 38, f.size.w / 62), 0.9, 1.7);
/**
 * The parts of a load on a pan whose top is at `top`, centred on `x`, four to a row; a nucleus turns slowly so its packing shows, but
 * helium-4's four stand two by two, so all four can be counted at any moment.
 */
function loadShapes(out, load, x, top, t, u) {
  if (!load) return;
  const all = [];
  for (const [kname, c] of Object.entries(load)) for (let i = 0; i < c; i++) all.push(partOf(kname));
  const per = all.length === 5 ? 5 : 4;
  for (let row = 0; row * per < all.length; row++) {
    const parts = all.slice(row * per, row * per + per);
    const gap = 0.4 * u;
    const span = parts.reduce((q, pt) => q + 2 * pt.ext * u, 0) + gap * (parts.length - 1);
    let at = x - span / 2;
    for (const pt of parts) {
      const cx = at + pt.ext * u; const cy = top - pt.ext * u - row * 2.1 * PAN_R * u;
      at += 2 * pt.ext * u + gap;
      if (!pt.nuc) { out.push({ t: 'ball', x: cx, y: cy, r: PAN_R * u, c: pt.kind === 'p' ? C.proton : C.neutron, z: 0 }); continue; }
      if (pt.kind === 'He4n') {
        const d = PAN_R * u;
        [[-1, -2, 1], [1, -2, 0], [-1, 0, 0], [1, 0, 1]].forEach(([dx, dy, isP], j) => out.push({ t: 'ball', x: cx + dx * d + Math.sin(t * 3 + j * 1.9) * 0.05 * d, y: top - d + dy * d - Math.abs(Math.cos(t * 2.6 + j * 1.3)) * 0.05 * d, r: d, c: isP ? C.proton : C.neutron, z: 0 }));
        continue;
      }
      const R0 = (pt.nuc.R - 0.5) * pt.sc;
      pt.nuc.pts.forEach((q0, j) => {
        const q = turned(q0, t * 0.3);
        out.push({ t: 'ball', x: cx + q.x * pt.sc * u, y: cy + q.y * pt.sc * u, r: pt.r * u, c: pt.nuc.isP[j] ? C.proton : C.neutron, z: (R0 + q.z * pt.sc) * u });
      });
    }
  }
}
/** The balance's geometry with the beam turned by `a` (radians, positive: the left pan low). */
function scaleGeom(f, a) {
  const u = scaleU(f);
  const cx = f.size.w / 2; const arm = f.size.w * 0.27; const hang = 9 * u;
  // The whole balance, with the words under its pans, stands in the middle of the room above the keys and the difference.
  const tall = 1 + arm * 0.16 + hang + (f.props.hideMass ? 5 : 8.5) * u; const room = f.size.h - (f.props.build ? 14 : 6);
  const py = Math.max(3.4, 2 + (room - tall) / 2);
  return { cx, py, arm, u, hang, lx: cx - arm * Math.cos(a), ly: py + 1 + arm * Math.sin(a), rx: cx + arm * Math.cos(a), ry: py + 1 - arm * Math.sin(a) };
}
/** How far the beam tips (radians) for the masses on the pans, before the glide. */
const tiltOf = (r, f) => ((f?.props.hideMass || r.left == null || r.right == null) ? 0 : clamp((r.left - r.right) * 6, -0.16, 0.16));
/** The loads on the two pans as drawn: the right only once it is shown. */
function panLoads(f, r) {
  const p = f.props;
  const left = p.build ? r.leftLoad : (p.left ? LOADS[p.left] : null);
  const right = r.right == null ? null : (p.right ? LOADS[p.right] : null);
  return { left, right };
}

/**
 * The balance at time `t`, its beam turned by `a`: post, beam, hangers and pans as metal rods, and on each pan its protons, neutrons and
 * nuclei as balls. A scene (`lantern-scene.js`): flat at 3D Off, standing at 3D On.
 */
export function scaleShapes(f, state, a, t) {
  const r = scaleRead(state, f.id);
  const G = scaleGeom(f, a);
  const out = [];
  out.push({ t: 'seg', x0: G.cx, y0: G.py, x1: G.cx, y1: G.py + G.hang + 6 * G.u, c: '#8d887c', w: 1.2, z: 0 });
  out.push({ t: 'seg', x0: G.lx, y0: G.ly, x1: G.rx, y1: G.ry, c: C.dust, w: 0.7, z: 0.6 });
  const L = panLoads(f, r);
  for (const [x, y, load] of [[G.lx, G.ly, L.left], [G.rx, G.ry, L.right]]) {
    out.push({ t: 'seg', x0: x, y0: y, x1: x, y1: y + G.hang, c: '#a59c8d', w: 0.25, z: 0.3 });
    out.push({ t: 'seg', x0: x - 11 * G.u, y0: y + G.hang + 0.7, x1: x + 11 * G.u, y1: y + G.hang + 0.7, c: '#a59c8d', w: 1.4, z: 0 });
    loadShapes(out, load, x, y + G.hang - 0.2, t, G.u);
  }
  const balls = out.filter(q => q.t === 'ball').sort((q, w) => (q.z || 0) - (w.z || 0));
  return [...out.filter(q => q.t !== 'ball'), ...balls];
}

function paintScale(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  title(ctx, f, F, b);
  const r = scaleRead(state, f.id);
  for (const z of scaleKeys(f)) key(ctx, F, z, z.text);
  const tilt = tiltOf(r, f);
  const k = progress(`${f.id}:tilt`, b, Math.round(tilt * 1000) + 1000, 0.8);
  const a = tilt * ease(k);
  const G = scaleGeom(f, a);
  // Post, beam, pans and loads; at 3D On the plate keeps the words and the dress stands them up.
  paintScene(ctx, F, b, scaleShapes(f, state, a, b.clock || 0));
  const pan = (x, y, label, mass, waitLabel = '') => {
    say(ctx, label, F.x(x), F.y(y + G.hang + 3.9 * G.u), F.size(1.9 * G.u, 7.5), { align: 'center', color: C.text, maxW: F.len(Math.min(G.arm * 1.8, 2 * Math.min(x, f.size.w - x) - 3)) });
    if (mass != null || waitLabel) say(ctx, mass == null ? waitLabel : `${mass.toFixed(6)} u`, F.x(x), F.y(y + G.hang + 7.2 * G.u), F.size(2.4 * G.u, 9), { align: 'center', color: mass == null ? C.dim : C.amber, weight: 700, sans: true });
  };
  pan(G.lx, G.ly, p.leftLabel || (p.build ? 'Free protons and neutrons' : ''), p.hideMass ? null : r.left, '');
  pan(G.rx, G.ry, p.rightLabel, p.hideMass ? null : r.right, '');
  if (p.showDiff && r.left != null && r.right != null) {
    const diff = r.left - r.right;
    const msg = diff > 0 ? `Right pan is ${diff.toFixed(4)} u lighter` : `Left pan is ${(-diff).toFixed(4)} u lighter`;
    say(ctx, msg, F.x(f.size.w / 2), F.y(f.size.h - (p.build ? 10.6 : 3.0)), F.size(2.2, 8.5), { align: 'center', color: C.text, weight: 700, maxW: F.len(f.size.w - 4) });
  }
}
/** The balance stood up at 3D On: the same scene, the beam's glide timed from the moment the masses changed. */
function scaleScene(f, state, t, mem) {
  const tilt = tiltOf(scaleRead(state, f.id), f);
  return scaleShapes(f, state, tilt * ease(clamp(since(mem, 'tilt', Math.round(tilt * 1000), t) / 0.8, 0, 1)), t);
}
registerFixture('nscale', {
  paint: paintScale,
  live: () => true,
  dress3d: (f, state, c) => sceneDress(f, state, c, scaleScene, { caps: { ball: 520, seg: 12, ring: 1, disc: 1, glass: 1 } }),
  tapZones: f => scaleKeys(f).map(z => ({ x0: z.x0, x1: z.x1, y0: z.y0, y1: z.y1, dial: z.i ? 'nn' : 'np', step: 1 }))
});

/* ------------------------------------------------------------------ the curve */

/**
 * @param {object} o `marks` [{ name, label }] points to show named (`label` replaces the name; an empty label hides it); `all` draws every
 *   point (else only the marks, over a faint line of the whole curve); `pick` makes points tappable as the answer.
 */
export function ncurveFixture(id, at, { marks = null, all = true, pick = true, w = 96, h = 50, title: ttl = 'Binding energy per nucleon' } = {}) {
  const pts = marks ? marks.map(m => m.name) : BE_PER_NUCLEON.map(r => r.name);
  const dials = pick ? { pick: { min: 0, max: pts.length, step: 1, value: 0, label: 'Point' } } : {};
  return { id, kind: 'ncurve', label: ttl, at: { ...at }, size: { w, h }, noRun: true, dials, props: { marks, all, pts, hidden: Object.keys(dials) } };
}
const curveGeom = f => ({ x0: 8, x1: f.size.w - 3, y0: 5.6, y1: f.size.h - 12.4, Amax: 245, Emax: 9.5 });
const ptXY = (f, row) => { const G = curveGeom(f); return { x: G.x0 + (row.A / G.Amax) * (G.x1 - G.x0), y: G.y1 - (row.be / G.Emax) * (G.y1 - G.y0) }; };
/** The point picked (its row of `BE_PER_NUCLEON` and its mark), or null. */
export function curvePick(state, id) {
  const f = state.fixtures[id];
  const v = Math.round(f.dials.pick?.value || 0);
  if (!v) return null;
  const name = f.props.pts[v - 1];
  return { ...BE_PER_NUCLEON.find(r => r.name === name), mark: f.props.marks?.[v - 1] || null };
}
function paintCurve(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  title(ctx, f, F, b);
  const G = curveGeom(f);
  box(ctx, F, G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0, null, C.dim);
  for (const e of [2, 4, 6, 8]) { const y = G.y1 - (e / G.Emax) * (G.y1 - G.y0); say(ctx, String(e), F.x(G.x0 - 1.0), F.y(y), F.size(1.9, 8.5), { align: 'right', color: C.dust, weight: 600 }); }
  for (const A of [50, 100, 150, 200]) say(ctx, String(A), F.x(G.x0 + (A / G.Amax) * (G.x1 - G.x0)), F.y(G.y1 + 2.2), F.size(1.9, 8.5), { align: 'center', color: C.dust, weight: 600 });
  say(ctx, 'MeV per nucleon', F.x(G.x0), F.y(G.y0 - 2.2), F.size(1.9, 8), { color: C.text, weight: 600 });
  say(ctx, 'Mass number →', F.x(G.x1), F.y(G.y1 + 5.0), F.size(1.9, 8), { align: 'right', color: C.text, weight: 600 });
  // The whole curve, clearly visible.
  ctx.strokeStyle = 'rgba(214,204,187,0.85)'; ctx.lineWidth = 2.2; ctx.beginPath();
  [...BE_PER_NUCLEON].sort((a, c) => a.A - c.A).forEach((row, i) => { const q = ptXY(f, row); if (i) ctx.lineTo(F.x(q.x), F.y(q.y)); else ctx.moveTo(F.x(q.x), F.y(q.y)); });
  ctx.stroke(); ctx.lineWidth = 1;
  const picked = curvePick(state, f.id);
  if (p.all && !p.marks) for (const row of BE_PER_NUCLEON) {
    const q = ptXY(f, row); const on = picked?.name === row.name;
    ctx.fillStyle = on ? C.amber : C.e;
    ctx.beginPath(); ctx.arc(F.x(q.x), F.y(q.y), on ? Math.max(7, F.len(1.4)) : Math.max(4, F.len(0.75)), 0, Math.PI * 2); ctx.fill();
  }
  for (const m of p.marks || []) {
    const row = BE_PER_NUCLEON.find(r => r.name === m.name); const q = ptXY(f, row);
    const on = picked?.name === m.name;
    ctx.fillStyle = on ? C.amber : C.e; ctx.beginPath(); ctx.arc(F.x(q.x), F.y(q.y), on ? Math.max(7, F.len(1.4)) : Math.max(5, F.len(1.0)), 0, Math.PI * 2); ctx.fill();
    const lab = m.label ?? longName(m.name);
    if (lab) {
      const lx = q.x < G.x0 + 12 ? q.x + 2.6 : q.x > G.x1 - 12 ? q.x - 2.6 : q.x + 2.2;
      const align = q.x > G.x1 - 12 ? 'right' : 'left';
      // Helium-4 stands left of the curve's bend, which runs up and to the right of it: its name goes under the point.
      const ly = row.A <= 2 ? q.y - 2.0 : q.y + 3.0;
      say(ctx, lab, F.x(lx), F.y(ly), F.size(2.1, 9), { align, color: on ? C.amber : C.text, weight: 700 });
    }
  }
  if (picked) {
    const lab = picked.mark?.label ?? longName(picked.name);
    foot(ctx, f, F, `${lab}: ${(Math.round((picked.be + 1e-9) * 10) / 10).toFixed(1)} MeV per nucleon`, C.amber);
  }
}
registerFixture('ncurve', {
  paint: paintCurve,
  tapZones: f => (f.dials.pick ? f.props.pts.map((name, i) => { const q = ptXY(f, BE_PER_NUCLEON.find(r => r.name === name)); return { x0: q.x - 3.2, x1: q.x + 3.2, y0: q.y - 3.2, y1: q.y + 3.2, dial: 'pick', value: i + 1 }; }) : [])
});

/* ------------------------------------------------------------------ the chain chamber */

const ROD = ['0', '1', '2', '3'];
const ROD_N = [0, 1, 2, 3];
export function nchainFixture(id, at, { mode = 'chain', w = 96, h = 40, title: ttl = null } = {}) {
  const dials = mode === 'chain' ? { rods: { min: 0, max: 3, step: 1, value: 0, label: 'Rods absorb' } } : {};
  return { id, kind: 'nchain', label: ttl || (mode === 'chain' ? 'Chain chamber' : 'One uranium-235 nucleus'), at: { ...at }, size: { w, h }, dials, runLabel: 'Fire Neutron', props: { mode, hidden: Object.keys(dials), last: { n: 0, absorbed: 0 } } };
}
/** The last firing: the generations it ran (chain) or that it split (split). */
export const chainRead = (state, id) => { const f = state.fixtures[id]; return { fired: f.props.last.n, absorbed: f.props.last.absorbed, gens: generations(f.props.last.absorbed, 4) }; };
const rodKeys = f => {
  if (f.props.mode !== 'chain') return [];
  const zs = keyRow(ROD.map(r => `Absorb ${r}`), 0, 1.0, { h: 4.6, per: 1.5, pad: 1.8, gap: 1.0 });
  const width = zs[zs.length - 1].x1;
  return zs.map((z, i) => ({ ...z, x0: z.x0 + f.size.w - width - 2, x1: z.x1 + f.size.w - width - 2, value: i, text: `Absorb ${ROD[i]}` }));
};
function runChain(state, fid) {
  const f = state.fixtures[fid];
  f.props.last = { n: f.props.last.n + 1, absorbed: f.props.mode === 'chain' ? ROD_N[Math.round(f.dials.rods.value)] : 0 };
  return { stamp: {} };
}
function paintChain(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  title(ctx, f, F, b);
  const rods = p.mode === 'chain' ? Math.round(f.dials.rods.value) : 0;
  for (const z of rodKeys(f)) key(ctx, F, z, z.text, rods === z.value);
  const k = p.last.n ? progress(`${f.id}:fire`, b, p.last.n, p.mode === 'chain' ? 4 : 2.8) : 0;
  const wy = 7.5; const wh = f.size.h - 15.5;
  box(ctx, F, 2, wy, f.size.w - 4, wh, C.win, C.steel);
  if (p.mode === 'split') {
    // N9: the split as it happens (`nuke-split.js`); at 3D On the plate keeps the words and the dress stands the nucleus up.
    const u = p.last.n ? since(memOf(f, b), 'split', p.last.n, b.clock || 0) : -1;
    paintScene(ctx, F, b, splitShapes(f, u, b.clock || 0));
    const done = p.last.n && u >= SPLIT_DONE;
    if (done) {
      const R = splitRest(f);
      say(ctx, 'barium-141', F.x(R.ba.x + R.Rb + 1), F.y(R.ba.y - R.Rb - 0.6), F.size(1.9, 7.5), { color: C.text, weight: 600 });
      say(ctx, 'krypton-92', F.x(R.kr.x - R.Rk - 1), F.y(R.kr.y - R.Rk - 0.6), F.size(1.9, 7.5), { align: 'right', color: C.text, weight: 600 });
    }
        return;
  }
  // Chain: four generations as columns of fissions, with each fission's three neutrons flying to the next (or stopped at the rods). At
  // 3D On the plate keeps the words and the rods; the dress stands the fissions and neutrons up.
  const gens = generations(p.last.absorbed, 4);
  const shown = p.last.n ? Math.min(4, Math.floor(k * 4.2) + 1) : 0;
  const colW = (f.size.w - 8) / 4;
  for (let g = 0; g < shown; g++) {
    const x = 4 + colW * (g + 0.5);
    if (g < 3 && gens[g] > 0 && p.last.absorbed) box(ctx, F, x + colW / 2 - 0.6, wy + 1, 1.2, wh - 6.5, '#686e78', '#8e95a0');
  }
  paintScene(ctx, F, b, chainShapes(f, k, b.clock || 0));
  for (let g = 0; g < shown; g++) {
    const n = gens[g];
    say(ctx, `${n} fission${n === 1 ? '' : 's'}`, F.x(4 + colW * (g + 0.5)), F.y(wy + wh - 2.2), F.size(2.1, 8), { align: 'center', color: C.text, weight: 700 });
  }
  }

/**
 * The chain at time `t`, `k` of the way through the last firing (0 to 1): each generation's fissions as uranium nuclei in a column, and
 * from each column its three neutron paths, a neutron flying along each over and over: on to the next column, or into the rod that
 * soaks it up. A scene (`lantern-scene.js`): flat at 3D Off, standing at 3D On.
 */
export function chainShapes(f, k, t) {
  const p = f.props;
  const out = [];
  if (!p.last.n) return out;
  const wy = 7.5; const wh = f.size.h - 15.5;
  const gens = generations(p.last.absorbed, 4);
  const shown = Math.min(4, Math.floor(k * 4.2) + 1);
  const colW = (f.size.w - 8) / 4;
  const path = fadeTo(C.e, 0.65);
  for (let g = 0; g < shown; g++) {
    const x = 4 + colW * (g + 0.5); const n = gens[g];
    const draw = Math.min(n, 27); const rows = Math.ceil(Math.sqrt(draw)) || 1; const step = Math.min(5.4, (wh - 9) / rows, (colW * 0.6) / rows);
    if (g < 3 && n > 0) {
      const rodX = x + colW / 2; const nextX = x + colW; const cy = wy + (wh - 6) / 2;
      for (let j = -1; j <= 1; j++) {
        const soaked = (j + 1) < p.last.absorbed;
        const x1 = soaked ? rodX - 0.8 : nextX - 2; const y1 = cy + j * Math.min(11, (wh - 9) / 3);
        out.push({ t: 'seg', x0: x + 2, y0: cy, x1, y1, c: path, w: 0.3, z: 0.5 });
        const u = (t * 0.7 + (j + 1) * 0.31 + g * 0.17) % 1;
        out.push({ t: 'ball', x: lerp(x + 2, x1, u), y: lerp(cy, y1, u), r: 0.95, c: C.neutron, z: 0 });
      }
    }
    const r = Math.min(2.2, step * 0.44);
    for (let i = 0; i < draw; i++) out.push({ t: 'ball', x: x - (rows - 1) * step / 2 + (i % rows) * step, y: wy + (wh - 6) / 2 + (Math.floor(i / rows) - (Math.ceil(draw / rows) - 1) / 2) * step, r, c: C.alpha, z: 0 });
  }
  return out;
}

const chainHandler = {
  paint: paintChain,
  run: runChain,
  live: () => true,
  tapZones: f => rodKeys(f).map(z => ({ x0: z.x0, x1: z.x1, y0: z.y0, y1: z.y1, dial: 'rods', value: z.value }))
};
/** The split stood up at 3D On: the scene from the moment "Fire Neutron" is pressed. */
function splitDress(f, state, c) {
  const scene = (fx, st, t, mem) => { const n = fx.props.last.n; const u = n ? since(mem, 'split', n, t) : -1; return splitShapes(fx, u, t); };
  return sceneDress(f, state, c, scene, { caps: { ball: 280 } });
}
/** The chain stood up at 3D On: the same scene, timed from the moment "Fire Neutron" is pressed. */
function chainDress(f, state, c) {
  const scene = (fx, st, t, mem) => { const n = fx.props.last.n; return chainShapes(fx, n ? clamp(since(mem, 'fire', n, t) / 4, 0, 1) : 0, t); };
  return sceneDress(f, state, c, scene, { caps: { ball: 140, seg: 12, ring: 1, disc: 1, glass: 1 } });
}
chainHandler.dress3d = (f, state, c) => (f.props.mode === 'split' ? splitDress(f, state, c) : chainDress(f, state, c));
registerFixture('nchain', chainHandler);

export { MASS };

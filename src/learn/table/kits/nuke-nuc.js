/**
 * kits/nuke-nuc.js — Cinder Halo's nucleus view (`nnuc`).
 *
 * A nucleus drawn as its protons (rust) and neutrons (grey), every one a disc and every count printed the count of the discs. "Watch the
 * Nucleus" plays one decay: an alpha particle (two protons and two neutrons) leaves; or a neutron turns into a proton and an electron
 * leaves (beta); or a proton turns into a neutron and a positron leaves; or an inner electron falls in and a proton turns into a neutron
 * (electron capture); or the nucleus settles and a gamma ray leaves. What leaves is drawn and counted. The counts after may be hidden
 * (`hideAfter`), so the student works out what is left from what left.
 *
 * `follow: <chart id>` draws the nucleus of the square picked on that chart instead (N4 of `docs/teaching-pass/cinderhalo-why-audit.md`),
 * packed in 3D and drawn shrunk so its inside shows: one proton at a time is lit, with a thin line to every other proton (the push
 * reaches across the whole nucleus) and a thick link to each nucleon touching it (the strong force reaches only those). Under it, the
 * repulsion and the strong force per nucleon, from the liquid-drop estimate.
 */

import { DECAY, decayOf, symbolOf, nameOf } from '../../engine/nucdata.js';
import { registerFixture } from './nuke-registry.js';
import { C, frameOf, say, title, foot, progress, clamp, lerp, ease, box, bodyIn, fadeTo } from './nuke-draw.js';
import { chartPick } from './nuke-chart-read.js';
import { nucleusOf, dropPerNucleon, turned } from './nuke-pack.js';
import { nucleusShapes, litOrder, LIT_STEP } from './nuke-why.js';
import { paintScene, sceneDress, since } from './lantern-scene.js';

/** @param {object} o `Z`, `N` the parent; `mode` a DECAY key; `hideAfter` hides the counts once it has decayed; `follow` a chart id. */
export function nnucFixture(id, at, { Z = 0, N = 0, mode = null, hideAfter = false, follow = null, w = 70, h = 46, title: ttl = 'Nucleus view', meta = false } = {}) {
  return {
    id, kind: 'nnuc', label: ttl, at: { ...at }, size: { w, h }, dials: {},
    ...(follow || !mode ? { noRun: true } : { runLabel: 'Watch the Nucleus' }),
    props: { Z, N, mode, hideAfter, follow, meta, last: { n: 0 } }
  };
}
export const nucRead = (state, id) => ({ watched: (state.fixtures[id]?.props?.last?.n || 0) > 0 });

function runNuc(state, fid) {
  const f = state.fixtures[fid];
  f.props.last = { n: f.props.last.n + 1 };
  return { stamp: {} };
}

const counts = (Z, N) => `${Z} proton${Z === 1 ? '' : 's'} · ${N} neutron${N === 1 ? '' : 's'}`;

/** How long "Watch the Nucleus" plays, in seconds. */
const watchDur = mode => (mode === 'alpha' ? 4.2 : 3.4);
const PACKS = new Map();
const packOf = (Z, N) => { const k = `${Z}:${N}`; if (!PACKS.has(k)) PACKS.set(k, nucleusOf(Z, N, 'decay')); return PACKS.get(k); };
/**
 * The parent nucleus, packed in 3D and drawn at full size (each nucleon touching its neighbours), in a sphere of radius `R` centred at
 * (cx, cy). `top(kind)` lists its protons or neutrons from the topmost down: the nucleons that leave or change are the topmost of their
 * kind, which stay on top as the nucleus turns about the vertical, so they are in sight at both settings.
 */
function decayGeom(f, stand = false) {
  const p = f.props;
  const n = Math.max(1, p.Z + p.N);
  const cx = f.size.w * 0.33;
  const room = f.size.w * 0.22 * Math.min(1, Math.sqrt(n / 60) * 0.55 + 0.45);
  const { cy, R } = bodyIn(6.5, f.size.h - 14, room, stand);
  const nuc = packOf(p.Z, p.N);
  const sc = R / nuc.R;
  const top = kind => nuc.pts.map((_, i) => i).filter(i => nuc.isP[i] === (kind === 'p')).sort((a, b) => nuc.pts[b].z - nuc.pts[a].z || a - b);
  return { cx, cy, R, nuc, sc, r: 0.475 * sc, top };
}

/**
 * The decay at time `t`, `k` of the way through "Watch the Nucleus" (0 to 1): the nucleus turning slowly, and what leaves or changes. Returns
 * the shapes (a scene, `lantern-scene.js`: flat at 3D Off, standing at 3D On) and where the plate's words go (`marks`).
 */
export function decayShapes(f, k, t, stand = false) {
  const p = f.props;
  const G = decayGeom(f, stand);
  const watched = p.last.n > 0;
  const out = []; const marks = {};
  const skip = new Set(); const turn = new Map();
  const ang = t * 0.3;
  const place = i => { const q = turned(G.nuc.pts[i], ang); return { x: G.cx + q.x * G.sc, y: G.cy + q.y * G.sc, z: (q.z + G.nuc.R) * G.sc - G.r }; };
  let highlight = null;
  if (watched && p.mode === 'alpha') {
    // Two protons and two neutrons leave together, growing to the size the plate's words can sit by.
    const leave = [...G.top('p').slice(0, 2), ...G.top('n').slice(0, 2)];
    const tt = ease(clamp((k - 0.12) / 0.78, 0, 1));
    const nr = Math.max(G.r * 1.4, 2.0);
    const ox = lerp(G.cx + G.R * 0.95, f.size.w - 16, tt); const oy = G.cy;
    const at = [[-0.65, -0.65], [0.65, 0.65], [0.65, -0.65], [-0.65, 0.65]];
    leave.forEach((i, j) => {
      skip.add(i);
      const P = place(i);
      const m = ease(clamp(k / 0.12, 0, 1));
      out.push({ t: 'ball', x: lerp(P.x, ox + at[j][0] * nr, m), y: lerp(P.y, oy + at[j][1] * nr, m), r: lerp(G.r, nr, m), c: G.nuc.isP[i] ? C.proton : C.neutron, z: lerp(P.z, G.R, m) });
    });
    marks.alpha = { ox, oy, nr, tt };
  }
  if (watched && (p.mode === 'beta' || p.mode === 'positron' || p.mode === 'capture')) {
    const from = p.mode === 'beta' ? 'n' : 'p';
    const [i] = G.top(from);
    const mix = clamp((k - (p.mode === 'capture' ? 0.55 : 0.25)) / 0.2, 0, 1);
    const to = from === 'n' ? 'p' : 'n';
    turn.set(i, true);
    const P = place(i);
    highlight = { ...P, kind: mix >= 0.5 ? to : from };
    if (p.mode === 'capture') {
      // The innermost shell, and one of its electrons falling in.
      out.push({ t: 'ring', x: G.cx, y: G.cy, r: G.R * 1.65, c: C.dust, w: 0.18, z: G.R });
      const tt = ease(clamp(k / 0.55, 0, 1));
      const a = -Math.PI / 2 + tt * Math.PI * 0.9;
      const ex = lerp(G.cx + Math.cos(a) * G.R * 1.65, P.x, tt); const ey = lerp(G.cy + Math.sin(a) * G.R * 1.65, P.y, tt);
      if (tt < 1) { out.push({ t: 'ball', x: ex, y: ey, r: 1.35, c: C.e, z: lerp(G.R, P.z, tt) }); marks.e = { ex, ey }; }
      if (k < 0.3) marks.inner = true;
    } else if (k > 0.28) {
      const tt = ease(clamp((k - 0.32) / 0.62, 0, 1));
      const ex = lerp(P.x, f.size.w - 13, tt); const ey = lerp(P.y, G.cy - 2, tt); const ez = lerp(P.z, G.R, tt);
      out.push({ t: 'ball', x: ex, y: ey, r: 1.35, c: p.mode === 'positron' ? C.positron : C.e, z: ez });
      marks.lepton = { ex, ey };
    }
  }
  // While one nucleon changes, the rest are dimmed, so the change is plain even in a nucleus of 234.
  const hush = highlight ? 0.55 * clamp(k / 0.12, 0, 1) * (1 - clamp((k - 0.9) / 0.1, 0, 1)) : 0;
  const tone = c => (hush > 0.01 ? fadeTo(c, hush) : c);
  // The rest of the nucleus; settling after a gamma ray, it shakes, less and less.
  const jitter = watched && p.mode === 'gamma' && k < 0.45 ? Math.max(0.15, G.r * 0.25) * (1 - k / 0.45) : 0;
  G.nuc.pts.forEach((_, i) => {
    if (skip.has(i) || turn.has(i)) return;
    const P = place(i);
    const jx = jitter ? Math.sin(t * 31 + i * 1.7) * jitter : 0; const jy = jitter ? Math.cos(t * 27 + i * 2.3) * jitter : 0;
    out.push({ t: 'ball', x: P.x + jx, y: P.y + jy, r: G.r, c: tone(G.nuc.isP[i] ? C.proton : C.neutron), z: P.z });
  });
  if (watched && p.mode === 'gamma' && k > 0.3) {
    const tt = clamp((k - 0.3) / 0.7, 0, 1);
    const len = (f.size.w - G.cx - G.R - 5) * tt;
    if (len > 0.05) out.push({ t: 'wave', x: G.cx + G.R + 1 + len / 2, y: G.cy, ang: 0, len, lam: 2.86, amp: 0.55, c: C.gamma, w: 0.22, z: G.R });
    marks.gamma = tt;
  }
  const balls = out.filter(q => q.t === 'ball').sort((a, b) => (a.z || 0) - (b.z || 0));
  const shapes = [...out.filter(q => q.t !== 'ball'), ...balls];
  // The nucleon that changes: its own size, on top, the only one lit; it flashes as it turns.
  if (highlight) shapes.push({ t: 'ball', x: highlight.x, y: highlight.y, r: G.r * 1.12, c: highlight.kind === 'p' ? C.proton : C.neutron, z: highlight.z });
  return { shapes, marks, G };
}

function paintDecay(ctx, f, F, b) {
  const p = f.props;
  const watched = p.last.n > 0;
  const k = watched ? progress(`${f.id}:watch`, b, p.last.n, watchDur(p.mode)) : 0;
  const { shapes, marks, G } = decayShapes(f, k, b.clock || 0, Boolean(b.bodies));
  paintScene(ctx, F, b, shapes);
  if (marks.alpha && marks.alpha.tt > 0.05) {
    const { ox, oy, nr } = marks.alpha;
    say(ctx, '2 protons + 2 neutrons', F.x(clamp(ox, 16, f.size.w - 16)), F.y(oy + nr * 2.4 + 2.4), F.size(1.8, 7), { align: 'center', color: C.alpha, weight: 700, maxW: F.len(30) });
  }
  if (marks.e) say(ctx, 'e⁻', F.x(marks.e.ex + 2.2), F.y(marks.e.ey - 1.5), F.size(1.7, 6.5), { color: C.e, weight: 700 });
  if (marks.inner) say(ctx, 'Inner electron', F.x(G.cx), F.y(G.cy - G.R * 1.65 - 1.8), F.size(1.6, 6.2), { align: 'center', color: C.dust });
  if (marks.lepton) {
    const { ex, ey } = marks.lepton;
    say(ctx, p.mode === 'positron' ? 'positron' : 'electron', F.x(clamp(ex, 13, f.size.w - 13)), F.y(ey + 3.6), F.size(2.2, 8), { align: 'center', color: p.mode === 'positron' ? C.positron : C.e, weight: 700, maxW: F.len(24) });
  }
  if (marks.gamma != null) say(ctx, 'gamma ray', F.x(clamp(G.cx + G.R + 4 + (f.size.w - G.cx - G.R - 10) * marks.gamma * 0.6, 12, f.size.w - 12)), F.y(G.cy + 3.6), F.size(1.8, 7), { align: 'center', color: C.gamma, weight: 700 });
  // Counts: the parent's, then (unless hidden) what is left. Placed above "Watch the Nucleus" when a run button is present so it never collides.
  const D = p.mode ? DECAY[p.mode] : null;
  const after = D && watched && k >= 1 ? decayOf(p.Z, p.Z + p.N, p.mode) : null;
  const countText = !after ? counts(p.Z, p.N) : p.hideAfter ? '? protons · ? neutrons' : `${counts(after.Z, after.A - after.Z)} left`;
  const countColor = !after ? C.text : p.hideAfter ? C.dust : C.amber;
  if (p.mode) say(ctx, countText, F.x(2.2), F.y(f.size.h - 10.2), F.size(2.0, 7.2), { color: countColor, weight: 600, maxW: F.len(f.size.w - 4.4) });
  else foot(ctx, f, F, countText, countColor, 0);
  if (p.meta && (!watched || k < 0.3)) say(ctx, 'Extra energy (m)', F.x(f.size.w - 2.2), F.y(3.2), F.size(1.9, 7), { align: 'right', color: C.amber, weight: 600 });
}
/** The decay stood up at 3D On: the same scene, timed from the moment "Watch the Nucleus" is pressed. */
function decayScene(f, state, t, mem) {
  const n = f.props.last.n;
  return decayShapes(f, n ? clamp(since(mem, 'watch', n, t) / watchDur(f.props.mode), 0, 1) : 0, t, Boolean(mem.stand)).shapes;
}

/* ------------------------------------------------------------------ pushes and holds (N4, `follow`) */

const pushGeom = (f, stand = false) => { const W = { x0: 1.5, y0: 2.2, x1: f.size.w - 1.5, y1: f.size.h - 9.6 }; const { cy, R } = bodyIn(W.y0 + 0.6, W.y1 - 0.6, f.size.w * 0.3, stand); return { W, cx: f.size.w * 0.6, cy, fit: R }; };
/** The nucleus of the picked square, packed, and the proton lit at `t`. */
export function pushRead(state, f, t = 0) {
  const pick = chartPick(state, f.props.follow);
  if (!pick || pick.N == null) return null;
  const nuc = nucleusOf(pick.Z, pick.N, 'push');
  const order = litOrder(nuc, true);
  const lit = order.length ? order[Math.floor(t / LIT_STEP) % order.length] : null;
  return { Z: pick.Z, N: pick.N, nuc, lit, drop: dropPerNucleon(pick.Z, pick.N) };
}
/** The scene: the picked nucleus, one proton lit, a thin line to every other proton (the push) and a thick link to each touching nucleon. */
export function pushScene(f, state, t, mem = {}) {
  const r = pushRead(state, f, t);
  if (!r) return [];
  const G = pushGeom(f, Boolean(mem.stand));
  return nucleusShapes(r.nuc, { cx: G.cx, cy: G.cy, fit: G.fit, t, lit: r.lit, push: true });
}

/** The picked nucleus, and under it the repulsion and the strong force per nucleon (liquid-drop estimates, in MeV). */
function paintPushes(ctx, f, F, state, b) {
  const t = b.clock || 0;
  const r = pushRead(state, f, t);
  const G = pushGeom(f);
  box(ctx, F, G.W.x0, G.W.y0, G.W.x1 - G.W.x0, G.W.y1 - G.W.y0, C.win, '#2e2a26');
  if (!r) return;
  paintScene(ctx, F, b, pushScene(f, state, t, { stand: Boolean(b.bodies) }));
  say(ctx, `${nameOf(r.Z)[0].toUpperCase()}${nameOf(r.Z).slice(1)}-${r.Z + r.N}`, F.x(G.W.x0 + 1.2), F.y(G.W.y0 + 2.2), F.size(2.0, 8), { color: C.text, weight: 700 });
  // Per nucleon, in MeV, on one scale: the protons' repulsion (rust) and the strong force (amber).
  const bx = 1.5; const lw = 13.5; const bw = f.size.w - bx - lw - 11; const top = 16;
  const row = (y, label, v, col) => {
    say(ctx, label, F.x(bx), F.y(y + 0.8), F.size(1.75, 7), { color: C.text, weight: 600, maxW: F.len(lw - 0.8) });
    box(ctx, F, bx + lw, y, bw, 1.6, '#221e1a', C.steel);
    box(ctx, F, bx + lw, y, bw * clamp(v / top, 0, 1), 1.6, col);
    say(ctx, `${v.toFixed(1)} MeV`, F.x(f.size.w - 1.2), F.y(y + 0.8), F.size(1.75, 7), { align: 'right', color: C.text });
  };
  row(f.size.h - 7.6, 'Repulsion', r.drop.push, C.protonRim);
  row(f.size.h - 3.8, 'Strong force', r.drop.hold, C.amber);
}

function paintNuc(ctx, f, state, b) {
  const F = frameOf(b);
  title(ctx, f, F, b);
  if (f.props.follow) paintPushes(ctx, f, F, state, b);
  else paintDecay(ctx, f, F, b);
}

const nucHandler = { paint: paintNuc, run: runNuc, live: () => true };
// At 3D On both views stand up as balls, rods and rings; the plate keeps the words.
nucHandler.dress3d = (f, state, c) => (f.props.follow
  ? sceneDress(f, state, c, (fx, st, t, mem) => pushScene(fx, st, t, mem), { caps: { ball: 260, seg: 520 } })
  : sceneDress(f, state, c, decayScene, { caps: { ball: 280, seg: 40, ring: 4, disc: 1, glass: 1 } }));
registerFixture('nnuc', nucHandler);

export { symbolOf };

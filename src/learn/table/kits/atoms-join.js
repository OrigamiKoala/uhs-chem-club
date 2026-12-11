/**
 * kits/atoms-join.js — the pair, close up (`joinview`, fix B of `docs/teaching-pass/ligar-why-audit.md`).
 *
 * The atom table shows what a join ends as: a line, a dashed line with one dot, or two atoms drifting apart with a reason in words. This
 * plays the last pair pressed, electron by electron, so the reason is something seen:
 *   - Each atom's outer electrons stand as Lewis places them: up to four places round the atom, filled one at a time before any is paired
 *     (one place for hydrogen and helium, whose shell holds two). An electron with no partner is a single.
 *   - SHARE (`link.type 'share'`, `pairs` p): p singles of each atom move into the space between the nuclei and pair up there. Each pair
 *     sits nearer the atom with the higher electronegativity, by Pauling's share (`bond-track.js` `pairT`), and a pull line runs from both
 *     nuclei to it.
 *   - TRANSFER (`moved` m): m of the giver's outer electrons cross to the other atom. The giver is left + and the taker −, and a pull line
 *     joins the two ions. A giver whose outer shell is emptied is drawn with its next shell in as its outer one.
 *   - NONE: there is no single to share, or neither atom takes. The two clouds press, push arrows appear between them, and the atoms part.
 * What happens is the planner's (`joinbench.js` `planJoin`, the same call that decided the table); the close-up only draws it, from the
 * shells the two atoms had just before the press. Not to scale. A scene (`lantern-scene.js`): drawn flat at 3D Off, stood up at 3D On.
 */

import { atomView, elementOf } from './atoms.js';
import { planJoin as planPair } from '../../engine/joinbench.js';
import { linkKey } from '../snap.js';
import { TINTS } from '../../engine/scope.js';
import { pairT } from './bond-track.js';
import { paintScene, frame, word, windowWell, memOf, since, INK } from './lantern-scene.js';

const APPROACH = 1.0;
const MOVE = 1.4;
const PRESS = 0.6;
const PART = 1.0;
const lerp = (a, b, u) => a + (b - a) * u;
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = u => { const v = clamp01(u); return v * v * (3 - 2 * v); };

/** The close-up's fixture: it follows whichever two atoms were last pressed together on its table. */
export function joinView(id, at, { w = 32, h = 30, label = 'The pair, close up' } = {}) {
  return { id, kind: 'joinview', label, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { backdrop: true, subject: null } };
}

/** The shells an atom had before link `skip` was made. */
function viewWithout(state, piece, skip) {
  const links = { ...state.links };
  delete links[skip];
  return atomView(piece, { ...state, links });
}
const outerOf = shells => shells[shells.length - 1] || 0;
const capOf = shells => (shells.length === 1 ? 2 : 8);

/**
 * After every action (the kit's `settle`): a join tried between two loose atoms becomes the subject of every close-up on the table. What
 * is kept is what the close-up draws, read just before the join: each atom's shells and charge, and the planner's outcome.
 */
export function noteJoin(s) {
  const views = Object.values(s.fixtures || {}).filter(f => f.kind === 'joinview');
  if (!views.length || s.last?.verb !== 'join' || !s.last.a || !s.last.b) return;
  const a = s.pieces[s.last.a];
  const b = s.pieces[s.last.b];
  if (a?.kind !== 'atom' || b?.kind !== 'atom' || a.props.slate || b.props.slate) return;
  const key = linkKey(a.id, b.id);
  const link = s.links[key];
  const fresh = s.last.joined && !s.last.already;
  const va = fresh ? viewWithout(s, a, key) : atomView(a, s);
  const vb = fresh ? viewWithout(s, b, key) : atomView(b, s);
  const chargeOf = (piece, skipKey) => Object.entries(s.links).reduce((q, [k, l]) => {
    if (k === skipKey || l.type !== 'transfer' || (l.a !== piece.id && l.b !== piece.id)) return q;
    return q + (l.giver === piece.id ? l.moved : -l.moved);
  }, 0);
  let out;
  if (link && (link.type === 'share' || link.type === 'transfer')) {
    out = { type: link.type, pairs: link.pairs || 0, moved: link.moved || 0, giver: link.giver === a.id ? 'a' : link.giver === b.id ? 'b' : null };
  } else {
    const plan = planPair({ left: va, right: vb });
    out = plan.type === 'none' || !s.last.joined ? { type: 'none' } : { type: plan.type, pairs: plan.pairs || 0, moved: plan.moved || 0, giver: plan.giverSide === 'left' ? 'a' : 'b' };
  }
  for (const f of views) {
    const n = (f.props.subject?.n || 0) + 1;
    f.props.subject = {
      n,
      a: { sym: a.props.el, shells: va.shells.slice(), q: chargeOf(a, fresh ? key : null) },
      b: { sym: b.props.el, shells: vb.shells.slice(), q: chargeOf(b, fresh ? key : null) },
      ...out
    };
  }
}

/* ------------------------------------------------------------------ layout */

export function joinLayout(f) {
  const w = f.size.w; const h = f.size.h;
  const win = { x0: 2, y0: 6, x1: w - 2, y1: h - 4.5 };
  return { w, h, win, cx: (win.x0 + win.x1) / 2, cy: (win.y0 + win.y1) / 2 };
}
/** An atom's outer-shell radius in the close-up (not to scale): one step bigger for each shell. */
const radiusOf = shells => 2.2 + 0.85 * shells.length;

/** Lewis's places round an atom, facing the other atom first: then above, below, and the far side. */
function places(side) { const f = side === 'a' ? 0 : Math.PI; return [f, -Math.PI / 2, Math.PI / 2, f + Math.PI]; }

/** Each outer electron: its place, whether it is a single, and its slot in a pair. Singles first, in place order, as Lewis fills them. */
export function lewisElectrons(shells) {
  const n = outerOf(shells);
  if (capOf(shells) === 2) return Array.from({ length: n }, (_, k) => ({ place: 0, single: n === 1, sub: k, of: n }));
  const singles = n <= 4 ? n : 8 - n;
  const pairs = n <= 4 ? 0 : n - 4;
  const out = [];
  for (let k = 0; k < singles; k++) out.push({ place: k, single: true, sub: 0, of: 1 });
  for (let k = 0; k < pairs; k++) { out.push({ place: singles + k, single: false, sub: 0, of: 2 }); out.push({ place: singles + k, single: false, sub: 1, of: 2 }); }
  return out;
}

/**
 * Everything the close-up shows at `u` seconds after the press (null subject: nothing): the atoms (centre, radius, charge shown, core
 * radius), every electron with its place, and the lines. Shared by the scene and the painter's words, so they cannot disagree.
 */
export function joinPose(f, sub, u) {
  const L = joinLayout(f);
  if (!sub) return null;
  const Ra = radiusOf(sub.a.shells);
  const Rb = radiusOf(sub.b.shells);
  const apart = Math.min(L.win.x1 - L.win.x0 - Ra - Rb - 1, Ra + Rb + 5);
  const t0 = ease(u / APPROACH);
  const move = ease((u - APPROACH) / MOVE);
  const ea = lewisElectrons(sub.a.shells).map(e => ({ ...e, side: 'a' }));
  const eb = lewisElectrons(sub.b.shells).map(e => ({ ...e, side: 'b' }));
  let sep; let qa = sub.a.q; let qb = sub.b.q; let ringA = Ra; let ringB = Rb;
  const lines = [];
  const pushes = [];
  if (sub.type === 'share') {
    sep = lerp(apart, (Ra + Rb) * 0.8, t0);
  } else if (sub.type === 'transfer') {
    // A giver emptied of its outer electrons is left with its next shell in as its outer one.
    const giverShells = sub.giver === 'a' ? sub.a.shells : sub.b.shells;
    const emptied = outerOf(giverShells) <= sub.moved && giverShells.length > 1;
    const Rg = emptied ? radiusOf(giverShells.slice(0, -1)) : (sub.giver === 'a' ? Ra : Rb);
    const shrink = lerp(sub.giver === 'a' ? Ra : Rb, Rg, move);
    if (sub.giver === 'a') ringA = shrink; else ringB = shrink;
    sep = lerp(lerp(apart, Ra + Rb + 1.2, t0), ringA + ringB + 0.4, move);
    if (move >= 1) { if (sub.giver === 'a') { qa += sub.moved; qb -= sub.moved; } else { qb += sub.moved; qa -= sub.moved; } }
  } else {
    const press = ease((u - APPROACH) / PRESS);
    const part = ease((u - APPROACH - PRESS) / PART);
    sep = lerp(lerp(apart, (Ra + Rb) * 0.97, t0), apart, part);
    if (u > APPROACH && part < 0.95) pushes.push({ k: Math.min(press, 1 - part) });
  }
  const xa = L.cx - sep / 2; const xb = L.cx + sep / 2; const y = L.cy;
  const at = (side, e) => {
    const x0 = side === 'a' ? xa : xb; const R = side === 'a' ? ringA : ringB;
    const th = places(side)[e.place];
    const off = e.of === 2 ? (e.sub - 0.5) * 1.15 : 0;
    return { x: x0 + Math.cos(th) * R - Math.sin(th) * off, y: y + Math.sin(th) * R + Math.cos(th) * off };
  };
  const electrons = [];
  if (sub.type === 'share') {
    const p = Math.max(1, sub.pairs);
    const singlesA = ea.filter(e => e.single).slice(0, p);
    const singlesB = eb.filter(e => e.single).slice(0, p);
    const cx = xa + (xb - xa) * pairT({ a: sub.a.sym, b: sub.b.sym });
    for (const e of [...ea, ...eb]) {
      const list = e.side === 'a' ? singlesA : singlesB;
      const j = list.indexOf(e);
      const own = at(e.side, e);
      if (j < 0) { electrons.push({ ...own, moved: false }); continue; }
      const to = { x: cx + (e.side === 'a' ? -0.6 : 0.6), y: y + (j - (p - 1) / 2) * 1.6 };
      electrons.push({ x: lerp(own.x, to.x, move), y: lerp(own.y, to.y, move), moved: move > 0 });
    }
    if (move > 0.4) for (let j = 0; j < p; j++) {
      const py = y + (j - (p - 1) / 2) * 1.6;
      lines.push({ x0: xa, y0: y, x1: cx, y1: py, k: move }, { x0: xb, y0: y, x1: cx, y1: py, k: move });
    }
  } else if (sub.type === 'transfer') {
    const giverE = sub.giver === 'a' ? ea : eb;
    const takerE = sub.giver === 'a' ? eb : ea;
    const takerSide = sub.giver === 'a' ? 'b' : 'a';
    const leaving = giverE.filter(e => e.single).slice(0, sub.moved);
    while (leaving.length < sub.moved) { const e = giverE.find(x => !leaving.includes(x)); if (!e) break; leaving.push(e); }
    // Where each arrives: beside a single of the taker's (making it a pair), else in an empty place.
    const takerSingles = takerE.filter(e => e.single);
    const usedPlaces = new Set(takerE.map(e => e.place));
    const free = [0, 1, 2, 3].filter(k => !usedPlaces.has(k));
    const landing = leaving.map((e, i) => (i < takerSingles.length ? { place: takerSingles[i].place, sub: 1, of: 2 } : { place: free[i - takerSingles.length] ?? 0, sub: 0, of: 1 }));
    const pairedSingles = new Set(takerSingles.slice(0, leaving.length));
    for (const e of [...ea, ...eb]) {
      const i = leaving.indexOf(e);
      if (i >= 0) {
        const from = at(e.side, e);
        const to = at(takerSide, landing[i]);
        electrons.push({ x: lerp(from.x, to.x, move), y: lerp(from.y, to.y, move) - Math.sin(Math.PI * move) * 2.2, moved: move > 0 });
      } else if (pairedSingles.has(e) && move > 0.9) {
        electrons.push({ ...at(e.side, { ...e, sub: 0, of: 2 }), moved: false });
      } else electrons.push({ ...at(e.side, e), moved: false });
    }
    if (move >= 1) lines.push({ x0: xa + ringA, y0: y, x1: xb - ringB, y1: y, k: 1, ions: true });
  } else {
    for (const e of [...ea, ...eb]) electrons.push({ ...at(e.side, e), moved: false });
  }
  return {
    L, y, done: u >= APPROACH + Math.max(MOVE, PRESS + PART),
    atoms: [
      { side: 'a', x: xa, R: Ra, ring: ringA, sym: sub.a.sym, q: qa, core: radiusOf(sub.a.shells.slice(0, -1)) * 0.6 },
      { side: 'b', x: xb, R: Rb, ring: ringB, sym: sub.b.sym, q: qb, core: radiusOf(sub.b.shells.slice(0, -1)) * 0.6 }
    ],
    electrons, lines, pushes
  };
}

/** Seconds since the subject changed; a subject already there when the bench opened is shown at its end. */
const playTime = (f, t, mem) => since(mem, 'join', f.props.subject?.n ?? null, t);

/* ------------------------------------------------------------------ the scene */

export function joinScene(f, state, t, mem) {
  const sub = f.props.subject;
  const u = playTime(f, t, mem);
  if (!sub) return [];
  const P = joinPose(f, sub, u);
  const out = [];
  for (const a of P.atoms) {
    const tint = TINTS[elementOf(a.sym).tint] || TINTS.pale;
    out.push({ t: 'glass', x: a.x, y: P.y, r: a.ring + 0.9, c: tint.fill, a: 0.12 });
    if (a.core > 0.5) out.push({ t: 'disc', x: a.x, y: P.y, r: a.core, c: INK.inner, a: 0.35 });
    out.push({ t: 'ring', x: a.x, y: P.y, r: a.ring, c: '#3a3530', w: 0.12 });
    out.push({ t: 'ball', x: a.x, y: P.y, r: 0.75, c: INK.nucleus, z: 0.2 });
  }
  for (const l of P.lines) out.push({ t: 'seg', x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1, c: INK.pull, w: 0.22 + 0.2 * l.k, z: 0.15 });
  for (const p of P.pushes) {
    // Above and below the pressed clouds: arrows pushing each atom away from the other.
    const mx = (P.atoms[0].x + P.atoms[1].x) / 2; const len = 0.6 + 2.2 * p.k; const c = '#b8afa0';
    for (const dy of [-1, 1]) {
      const yy = P.y + dy * (Math.min(P.atoms[0].ring, P.atoms[1].ring) + 1.6);
      for (const s of [-1, 1]) {
        const x0 = mx + s * 0.4; const x1 = mx + s * (0.4 + len);
        out.push({ t: 'seg', x0, y0: yy, x1, y1: yy, c, w: 0.24, z: 0.2 });
        out.push({ t: 'seg', x0: x1, y0: yy, x1: x1 - s * 0.6, y1: yy - 0.5, c, w: 0.22, z: 0.2 });
        out.push({ t: 'seg', x0: x1, y0: yy, x1: x1 - s * 0.6, y1: yy + 0.5, c, w: 0.22, z: 0.2 });
      }
    }
  }
  // Electrons are never still: each trembles a little about its place.
  P.electrons.forEach((e, i) => {
    const w = 0.18; const ph = i * 2.39;
    out.push({ t: 'ball', x: e.x + w * Math.sin(t * 3.1 + ph), y: e.y + w * Math.cos(t * 2.7 + ph * 1.3), r: 0.45, c: e.moved ? INK.amber : INK.electron, z: 0.35 });
  });
  return out;
}

/* ------------------------------------------------------------------ the plate */

export function paintJoinView(ctx, f, state, b) {
  const F = frame(b);
  const L = joinLayout(f);
  windowWell(ctx, F, L.win.x0, L.win.y0, L.win.x1, L.win.y1);
  const sub = f.props.subject;
  const small = F.size(1.7, 6);
  const mem = memOf(f, b);
  const u = playTime(f, b.clock || 0, mem);
  if (!sub) {
    word(ctx, 'PRESS TWO ATOMS TOGETHER', F.x(L.cx), F.y(L.cy), small, { align: 'center', color: INK.dim, maxW: F.len(L.win.x1 - L.win.x0 - 1) });
    return;
  }
  const P = joinPose(f, sub, u);
  for (const a of P.atoms) {
    word(ctx, a.sym, F.x(a.x), F.y(P.y + a.R + 1.6), F.size(1.9, 6), { align: 'center', color: '#dcd6cc', weight: 700 });
    if (a.q) {
      const t = `${Math.abs(a.q) > 1 ? Math.abs(a.q) : ''}${a.q > 0 ? '+' : '−'}`;
      word(ctx, t, F.x(a.x + a.ring * 0.75), F.y(P.y - a.ring - 0.6), F.size(2, 6), { align: 'center', color: INK.amber, weight: 700 });
    }
  }
  word(ctx, 'DOTS: OUTER ELECTRONS. NOT TO SCALE', F.x(L.win.x0), F.y(L.win.y1 + 2.2), small, { color: INK.dim, maxW: F.len(L.win.x1 - L.win.x0) });
  paintScene(ctx, F, b, joinScene(f, state, b.clock || 0, mem));
}

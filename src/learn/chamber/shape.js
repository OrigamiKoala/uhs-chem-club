/**
 * chamber/shape.js — Where a molecule's atoms sit. Pure: no THREE, no DOM.
 *
 * `embed` finds a shape from the bonds alone: bond lengths from covalent radii, angles from how many groups and lone pairs sit round each
 * atom (109.5, 120 or 180 degrees), flat double bonds and flat aromatic rings, the mirror form the SMILES asks for, and atoms that are not
 * bonded kept apart. It starts from several fixed scatters and keeps the lowest-energy result, so the same SMILES always gives the same
 * shape (cyclohexane comes out as a chair). `settle` relaxes a shape that is already close: after an arrow has moved a pair, it finds where
 * the product's atoms go, and a group pushed from behind turns inside out because the springs do it, not because anyone scripted it.
 * `flat` lays a skeletal drawing out on the page with the same springs.
 */
import { ELEMENTS, neighbours, lonePairs, bondBetween, pieces } from './chem.js';

const RAD = Math.PI / 180;
const VDW = { H: 1.15, C: 1.65, N: 1.55, O: 1.5, F: 1.45, Cl: 1.75, Br: 1.85, I: 1.98, S: 1.8, P: 1.8, Si: 2.0 };
const vdw = el => VDW[el] || 1.8;

export function bondLength(elA, elB, order) {
  const s = ELEMENTS[elA].r + ELEMENTS[elB].r;
  return order >= 3 ? s * 0.79 : order === 2 ? s * 0.88 : s;
}

/** Groups plus lone pairs round an atom. A nitrogen next to a double bond lies flat (an amide, an aniline), as it does in life. */
export function stericNumber(g, n) {
  const A = g.atoms[n]; const nb = neighbours(g, n);
  const lp = lonePairs(g, n);
  // A carbon with three groups and a single electron lies flat, as it does when it has lost a pair. Elsewhere the single electron takes up room.
  let sn = nb.length + lp + (A.one && !(A.el === 'C' && nb.length === 3) ? 1 : 0);
  if ((A.el === 'N' || A.el === 'O') && sn === 4 && lp > 0 && A.q <= 0 && nb.length >= 2) {
    const flat = nb.some(k => g.atoms[k].el === 'C' && g.bonds.some(b => (b.a === k || b.b === k) && b.order === 2 && b.a !== n && b.b !== n));
    if (flat) sn = 3;
  }
  if (A.el === 'C' && A.q === -1 && nb.some(k => g.atoms[k].el === 'C' && g.bonds.some(b => (b.a === k || b.b === k) && b.order === 2))) sn = 3;
  return Math.min(6, sn);
}

/** Every ring of up to eight atoms, smallest first, each as its atoms in order. */
export function ringsOf(g) {
  const out = []; const seen = new Set();
  const nb = g.atoms.map((_, n) => neighbours(g, n));
  for (const b of g.bonds) {
    // The shortest way round from one end of this bond to the other without using it.
    const back = new Map([[b.a, -1]]); let edge = [b.a];
    for (let d = 0; d < 7 && edge.length && !back.has(b.b); d++) {
      const nxt = [];
      for (const n of edge) for (const k of nb[n]) if (!(n === b.a && k === b.b) && !back.has(k)) { back.set(k, n); nxt.push(k); }
      edge = nxt;
    }
    if (!back.has(b.b)) continue;
    const ring = []; for (let k = b.b; k !== -1; k = back.get(k)) ring.push(k);
    const key = [...ring].sort((x, y) => x - y).join(',');
    if (!seen.has(key)) { seen.add(key); out.push(ring); }
  }
  return out.sort((x, y) => x.length - y.length);
}

const IDEAL = { 2: 180, 3: 120, 4: 109.5, 5: 109.5, 6: 90 };

/** The springs that hold a molecule in shape: distances to reach, distances to stay beyond, and corners to keep on one side. */
function springsOf(g, { planar = false, hold = null } = {}) {
  const N = g.atoms.length;
  const pull = []; const push = []; const hand = [];
  const near = new Set(); const key = (a, b) => (a < b ? a * N + b : b * N + a);
  const len = (a, b) => (planar ? 1 : bondLength(g.atoms[a].el, g.atoms[b].el, bondBetween(g, a, b)?.order || 1));
  const rings = ringsOf(g);
  // A skeletal drawing has lost its hydrogens, so each atom carries the count it had with them (`flat`).
  const sn = g.atoms.map((A, n) => A.full ?? stericNumber(g, n));
  for (const b of g.bonds) { pull.push([b.a, b.b, len(b.a, b.b), 60]); near.add(key(b.a, b.b)); }
  for (let n = 0; n < N; n++) {
    const nb = neighbours(g, n);
    for (let i = 0; i < nb.length; i++) for (let j = i + 1; j < nb.length; j++) {
      let deg = planar ? (sn[n] === 2 && nb.length === 2 ? 180 : nb.length >= 4 ? 90 : 120) : IDEAL[Math.max(2, sn[n])];
      const ring = rings.find(r => r.includes(n) && r.includes(nb[i]) && r.includes(nb[j]));
      if (ring && ring.length < 6) deg = Math.min(deg, 180 - 360 / ring.length);
      if (ring && planar) deg = 180 - 360 / ring.length;
      if (planar && nb.length >= 4 && !ring) { near.add(key(nb[i], nb[j])); push.push([nb[i], nb[j], 1.35, 6]); continue; }
      const a = len(n, nb[i]); const b = len(n, nb[j]);
      pull.push([nb[i], nb[j], Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(deg * RAD)), sn[n] >= 5 && !planar ? 4 : 22]);
      near.add(key(nb[i], nb[j]));
    }
  }
  // Flat pairs of atoms: a double bond, or a bond inside a ring whose atoms are all flat. Each side's groups are fixed as same-side or
  // opposite by one distance each.
  for (const b of g.bonds) {
    const ring = rings.find(r => r.length <= 6 && r.includes(b.a) && r.includes(b.b) && r.every(k => sn[k] === 3));
    const conj = !ring && b.order === 1 && sn[b.a] === 3 && sn[b.b] === 3;
    if (!(b.order === 2 || ring || conj) || sn[b.a] !== 3 || sn[b.b] !== 3) continue;
    const xs = neighbours(g, b.a).filter(k => k !== b.b); const ys = neighbours(g, b.b).filter(k => k !== b.a);
    if (!xs.length || !ys.length) continue;
    const L = len(b.a, b.b);
    const same = sideOf(g, b, xs, ys, rings, hold);
    xs.forEach((x, i) => ys.forEach((y, j) => {
      const dx = len(b.a, x); const dy = len(b.b, y);
      const cis = (i === 0) === (j === 0) ? same : !same;
      const along = L + (dx + dy) / 2; const across = Math.sin(60 * RAD) * (cis ? dx - dy : dx + dy);
      if (ring && ring.length < 6) return;
      pull.push([x, y, Math.hypot(along, across), conj ? 3 : ring ? 40 : 16]); near.add(key(x, y));
    }));
  }
  // Two double bonds on one atom stand square to each other, so the groups on the two far ends do too.
  if (!planar) for (let n = 0; n < N; n++) {
    const ends = g.bonds.filter(b => b.order === 2 && (b.a === n || b.b === n)).map(b => (b.a === n ? b.b : b.a)); if (sn[n] !== 2 || ends.length !== 2 || ends.some(k => sn[k] !== 3)) continue;
    const [l, r] = ends; const L = len(n, l) + len(n, r);
    for (const x of neighbours(g, l)) for (const y of neighbours(g, r)) { if (x === n || y === n) continue; const dx = len(l, x); const dy = len(r, y); pull.push([x, y, Math.hypot(L + (dx + dy) / 2, Math.sin(60 * RAD) * Math.hypot(dx, dy)), 16]); near.add(key(x, y)); }
  }
  // Along a chain of single bonds the heavy atoms stand as far apart as they can, so a chain opens out and does not curl up on itself.
  const open = new Map();
  if (!planar) for (const b of g.bonds) {
    if (b.order !== 1 || sn[b.a] < 3 || sn[b.b] < 3 || (sn[b.a] === 3 && sn[b.b] === 3) || rings.some(k => k.includes(b.a) && k.includes(b.b))) continue;
    for (const x of neighbours(g, b.a)) for (const y of neighbours(g, b.b)) {
      if (x === b.b || y === b.a || x === y || g.atoms[x].el === 'H' || g.atoms[y].el === 'H') continue;
      // On a flat end only the chain opens out; the other group there takes what is left.
      if ((sn[b.a] === 3 && bondBetween(g, b.a, x).order === 2) || (sn[b.b] === 3 && bondBetween(g, b.b, y).order === 2)) continue;
      const dx = len(b.a, x); const dy = len(b.b, y); const ta = (sn[b.a] === 3 ? 60 : 70.5) * RAD; const tb = (sn[b.b] === 3 ? 60 : 70.5) * RAD; open.set(key(x, y), Math.hypot(len(b.a, b.b) + dx * Math.cos(ta) + dy * Math.cos(tb), dx * Math.sin(ta) + dy * Math.sin(tb)));
    }
  }
  const at = pieces(g).at;
  for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
    if (near.has(key(a, b))) continue;
    if (planar) { push.push([a, b, 2.7, at[a] === at[b] ? 0.5 : 3]); continue; }
    const r = vdw(g.atoms[a].el) + vdw(g.atoms[b].el);
    if (at[a] !== at[b]) push.push([a, b, r + 0.55, 3]); else push.push([a, b, r, 1.1]);
    if (open.has(key(a, b))) push.push([a, b, open.get(key(a, b)), 0.12]);
  }
  if (!planar) {
    for (let n = 0; n < N; n++) {
      const A = g.atoms[n];
      const want = hold ? hold.get(n) : A.chir && A.order.length === 4 ? { of: A.order, sign: A.chir === '@' ? 1 : -1 } : null;
      if (want) hand.push([want.of, want.sign]);
    }
  }
  return { pull, push, hand };
}

/** Are the first group on each end of a flat bond on the same side? From the SMILES slashes, a shared ring, or the bulkier groups apart. */
function sideOf(g, b, xs, ys, rings, hold) {
  const held = hold?.get(`${b.a}-${b.b}`);
  if (held) { const flip = (held.x === xs[0]) === (held.y === ys[0]); return flip ? held.same : !held.same; }
  const slash = (n, list) => { for (let i = 0; i < list.length; i++) { const k = bondBetween(g, n, list[i]); if (k?.dir) return { i, up: (k.a === n) === (k.dir === '/') }; } return null; };
  if (b.order === 2) {
    const l = slash(b.a, xs); const r = slash(b.b, ys);
    if (l && r) return (l.up === r.up) === ((l.i === 0) === (r.i === 0));
  }
  const ring = rings.find(k => k.includes(b.a) && k.includes(b.b));
  if (ring) { const i = xs.findIndex(k => ring.includes(k)); const j = ys.findIndex(k => ring.includes(k)); if (i >= 0 && j >= 0) return (i === 0) === (j === 0); }
  const big = list => list.reduce((m, k, i) => (weight(g, k) > weight(g, list[m]) ? i : m), 0);
  return (big(xs) === 0) !== (big(ys) === 0);
}
const weight = (g, n) => (g.atoms[n].el === 'H' ? 0 : 1 + neighbours(g, n).length + ELEMENTS[g.atoms[n].el].r);

/** Energy and downhill force of a shape. */
function force(S, p, f) {
  f.fill(0); let E = 0;
  const pair = (a, b, r, k, only) => {
    const i = a * 3; const j = b * 3;
    const x = p[i] - p[j]; const y = p[i + 1] - p[j + 1]; const z = p[i + 2] - p[j + 2];
    const d = Math.sqrt(x * x + y * y + z * z) + 1e-6; const e = d - r;
    if (only && e > 0) return;
    E += k * e * e; const s = -2 * k * e / d;
    f[i] += s * x; f[i + 1] += s * y; f[i + 2] += s * z; f[j] -= s * x; f[j + 1] -= s * y; f[j + 2] -= s * z;
  };
  for (const [a, b, r, k] of S.pull) pair(a, b, r, k, false);
  for (const [a, b, r, k] of S.push) pair(a, b, r, k, true);
  for (const [of, sign] of S.hand) {
    // The signed volume of the four corners: its sign is the mirror form.
    const [a, b, c, d] = of.map(n => n * 3); const v = (m, n, k) => p[m + k] - p[n + k];
    const A = [0, 1, 2].map(k => v(a, d, k)); const B = [0, 1, 2].map(k => v(b, d, k)); const C = [0, 1, 2].map(k => v(c, d, k));
    const X = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const bc = X(B, C); const ca = X(C, A); const ab = X(A, B);
    const V = A[0] * bc[0] + A[1] * bc[1] + A[2] * bc[2]; const want = sign * 4.5; const e = V - want;
    if (sign * e > 0) continue;
    E += 0.8 * e * e; const s = -1.6 * e;
    for (let k = 0; k < 3; k++) { f[a + k] += s * bc[k]; f[b + k] += s * ca[k]; f[c + k] += s * ab[k]; f[d + k] -= s * (bc[k] + ca[k] + ab[k]); }
  }
  return E;
}

/** Roll downhill (the FIRE method: speed up while the way is down, stop when it turns up). */
function relax(S, p, { steps, planar = false, jiggle = 0, rand = null }) {
  const n = p.length; const f = new Float64Array(n); const v = new Float64Array(n);
  let dt = 0.02; let mix = 0.1; let good = 0; let E = force(S, p, f);
  for (let it = 0; it < steps; it++) {
    let P = 0; let vv = 0; let ff = 0;
    for (let i = 0; i < n; i++) { P += f[i] * v[i]; vv += v[i] * v[i]; ff += f[i] * f[i]; }
    if (ff < 1e-6) break;
    if (P > 0) {
      const s = mix * Math.sqrt(vv / ff);
      for (let i = 0; i < n; i++) v[i] = (1 - mix) * v[i] + s * f[i];
      if (++good > 5) { dt = Math.min(dt * 1.1, 0.075); mix *= 0.99; }
    } else { v.fill(0); dt *= 0.5; mix = 0.1; good = 0; dt = Math.max(dt, 1e-4); }
    for (let i = 0; i < n; i++) {
      v[i] += dt * f[i];
      p[i] += Math.max(-0.12, Math.min(0.12, dt * v[i]));
      if (planar && i % 3 === 2) { p[i] = 0; v[i] = 0; }
      if (jiggle && it < steps * 0.35) p[i] += (planar && i % 3 === 2) ? 0 : (rand() - 0.5) * jiggle * (1 - it / (steps * 0.35));
    }
    E = force(S, p, f);
  }
  return E;
}
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

/** A drawing's first guess: the longest chain laid out in a zigzag, its branches turned away from it. Rings are left to the springs. */
function zigzag(g) {
  const N = g.atoms.length; const p = new Float64Array(N * 3); const nb = n => neighbours(g, n);
  const far = s => { const d = new Map([[s, 0]]); const q = [s]; for (const n of q) for (const k of nb(n)) if (!d.has(k)) { d.set(k, d.get(n) + 1); q.push(k); } return { d, last: q[q.length - 1] }; };
  const done = new Set(); let left = 0;
  const depth = (n, from, seen) => 1 + Math.max(0, ...nb(n).filter(k => k !== from && !seen.has(k)).map(k => depth(k, n, new Set([...seen, k]))));
  for (let s = 0; s < N; s++) {
    if (done.has(s)) continue; const start = far(far(s).last).last; done.add(start); p[start * 3] = left;
    const stack = [[start, -1, Math.PI / 6, 1]];
    while (stack.length) {
      const [n, from, dir, side] = stack.pop(); const kids = nb(n).filter(k => k !== from && !done.has(k)); kids.sort((a, b) => depth(b, n, new Set([n, b])) - depth(a, n, new Set([n, a])));
      const straight = (g.atoms[n].full ?? 3) === 2 && kids.length === 1; const turns = from < 0 ? [0, 120, 240, 180] : straight ? [0] : kids.length > 2 ? [0, 90, -90] : [-60 * side, 60 * side];
      kids.forEach((k, i) => { const a = dir + (turns[i] ?? 0) * RAD; done.add(k); p[k * 3] = p[n * 3] + Math.cos(a); p[k * 3 + 1] = p[n * 3 + 1] + Math.sin(a); left = Math.max(left, p[k * 3] + 3); stack.push([k, n, a, straight || from < 0 ? side : i === 0 ? -side : side]); });
    }
  }
  return p;
}

function best(g, S, { tries, steps, planar, done = null }) {
  const N = g.atoms.length; let win = null;
  if (planar) { const p = zigzag(g); win = { E: relax(S, p, { steps, planar }), p }; }
  for (let t = 0; t < tries; t++) {
    const rand = seeded(977 + t * 7919);
    const p = new Float64Array(N * 3);
    // Each atom starts near an atom it is bonded to, so chains do not begin tangled.
    const box = planar ? 1.1 : 1.3;
    const put = new Array(N).fill(false);
    for (let s = 0; s < N; s++) {
      if (put[s]) continue;
      const stack = [[s, -1]];
      while (stack.length) {
        const [k, from] = stack.pop(); if (put[k]) continue; put[k] = true;
        for (let d = 0; d < 3; d++) p[k * 3 + d] = (from < 0 ? 0 : p[from * 3 + d]) + (planar && d === 2 ? 0 : (rand() - 0.5) * 2 * box);
        for (const j of neighbours(g, k)) if (!put[j]) stack.push([j, k]);
      }
    }
    const E = relax(S, p, { steps, planar, jiggle: 0.12, rand });
    if (!win || E < win.E - (planar ? 0.02 : 1e-6)) win = { E, p };
    if (done?.(p)) return { E, p };
  }
  return win;
}

/** Turn a shape about its middle so its longest way lies along x and its flattest along z. */
function square(p) {
  const N = p.length / 3; const c = [0, 0, 0];
  for (let i = 0; i < N; i++) for (let d = 0; d < 3; d++) c[d] += p[i * 3 + d] / N;
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) m[a][b] += (p[i * 3 + a] - c[a]) * (p[i * 3 + b] - c[b]);
  const axis = (M, not) => {
    let v = [0.61, 0.53, 0.59];
    for (let k = 0; k < 90; k++) {
      let w = [0, 1, 2].map(a => M[a][0] * v[0] + M[a][1] * v[1] + M[a][2] * v[2] + v[a] * 1e-6);
      if (not) { const d = w[0] * not[0] + w[1] * not[1] + w[2] * not[2]; w = w.map((x, a) => x - d * not[a]); }
      const L = Math.hypot(...w) || 1; v = w.map(x => x / L);
    }
    return v;
  };
  if (N < 2) return new Float64Array(p.length);
  const x = axis(m, null); const y0 = axis(m, x);
  const z = [x[1] * y0[2] - x[2] * y0[1], x[2] * y0[0] - x[0] * y0[2], x[0] * y0[1] - x[1] * y0[0]];
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const out = new Float64Array(p.length);
  for (let i = 0; i < N; i++) [x, y, z].forEach((u, d) => { for (let k = 0; k < 3; k++) out[i * 3 + d] += u[k] * (p[i * 3 + k] - c[k]); });
  return out;
}

/**
 * The shape of one molecule: Float64Array of x, y, z per atom, in angstroms, centred, longest way along x.
 * `folds` sets turns about single bonds: [atom, atom, atom, atom, degrees], the angle between the first and last seen along the middle bond
 * (180 anti, 60 gauche, 0 eclipsed or s-cis). A ring group held at 60 to the ring's own next bond but one is axial, at 180 equatorial.
 */
export function embed(g, folds = []) {
  const big = g.atoms.length > 24; const S = springsOf(g);
  for (const [a, b, c, d, deg] of folds) {
    const [ia, ib, ic, id] = [a, b, c, d].map(x => { const n = g.atoms.findIndex(A => A.id === x); if (n < 0) throw new Error(`fold: no atom "${x}"`); return n; });
    const len = (m, n) => bondLength(g.atoms[m].el, g.atoms[n].el, bondBetween(g, m, n)?.order || 1);
    const turn = n => (180 - IDEAL[Math.max(2, stericNumber(g, n))]) * RAD;
    const l1 = len(ia, ib); const L = len(ib, ic); const l2 = len(ic, id); const t = deg * RAD;
    const r = Math.hypot(l1 * Math.cos(turn(ib)) + L + l2 * Math.cos(turn(ic)), l2 * Math.sin(turn(ic)) * Math.cos(t) - l1 * Math.sin(turn(ib)), l2 * Math.sin(turn(ic)) * Math.sin(t));
    const mine = ([m, n]) => (m === ia && n === id) || (m === id && n === ia);
    S.pull = S.pull.filter(k => !(mine(k) && k[3] < 10)); S.push = S.push.filter(k => !mine(k));
    // A flat neighbour's other groups would hold the old side: they let go.
    const ends = [neighbours(g, ib).filter(n => n !== ic), neighbours(g, ic).filter(n => n !== ib)];
    S.pull = S.pull.filter(k => !(k[3] === 3 && ((ends[0].includes(k[0]) && ends[1].includes(k[1])) || (ends[1].includes(k[0]) && ends[0].includes(k[1])))));
    S.pull.push([ia, id, r, Math.abs(deg) < 30 ? 160 : 24]);
  }
  // A ring held in one chair (`ring.js`) can come out half folded, so it is tried again until every turn asked for is there.
  const held = folds.length >= 6 ? folds.map(([a, b, c, d, deg]) => [[a, b, c, d].map(x => g.atoms.findIndex(A => A.id === x)), deg]) : null;
  const kept = p => held.every(([q, deg]) => Math.abs(Math.abs(turnAt(p, ...q)) - Math.abs(deg)) < 15);
  return square(best(g, S, { tries: held ? 40 : big ? 6 : 8, steps: held ? 700 : big ? 500 : 420, done: held && kept }).p);
}

/** The turn about the middle bond of four atoms in a row, in degrees from -180 to 180. */
export function turnAt(p, a, b, c, d) {
  const v = (m, n) => [0, 1, 2].map(k => p[m * 3 + k] - p[n * 3 + k]); const X = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const dot = (u, w) => u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
  const mid = v(c, b); const m = X(v(b, a), mid); const n = X(mid, v(d, c)); return Math.atan2(dot(X(m, n), mid) / Math.hypot(...mid), dot(m, n)) * 180 / Math.PI;
}

/** A skeletal drawing's places: heavy atoms only, bonds one unit long. Returns { graph, at: heavy index -> atom index, p }. */
export function flat(g) {
  const keep = g.atoms.map((A, n) => n).filter(n => g.atoms[n].el !== 'H' || !neighbours(g, n).some(k => g.atoms[k].el !== 'H'));
  const to = new Map(keep.map((n, i) => [n, i]));
  const h = {
    atoms: keep.map(n => ({ ...g.atoms[n], order: g.atoms[n].order.filter(k => to.has(k)).map(k => to.get(k)), full: stericNumber(g, n) })),
    bonds: g.bonds.filter(b => to.has(b.a) && to.has(b.b)).map(b => ({ ...b, a: to.get(b.a), b: to.get(b.b) }))
  };
  const S = springsOf(h, { planar: true });
  return { graph: h, at: keep, p: square(best(h, S, { tries: 10, steps: 420, planar: true }).p) };
}

/** Which side each corner and each flat bond is on now, so a reaction elsewhere in the molecule does not turn it over. */
function handsOf(g, p, touched) {
  const hold = new Map();
  g.atoms.forEach((A, n) => {
    const nb = neighbours(g, n);
    if (nb.length !== 4 || touched.has(n)) return;
    const v = volume(p, nb); if (Math.abs(v) > 0.6) hold.set(n, { of: nb, sign: Math.sign(v) });
  });
  for (const b of g.bonds) {
    const x = neighbours(g, b.a).find(k => k !== b.b); const y = neighbours(g, b.b).find(k => k !== b.a);
    if (x === undefined || y === undefined) continue;
    const at = n => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]]; const sub = (u, w) => u.map((c, k) => c - w[k]);
    const ax = sub(at(b.b), at(b.a)); const L = Math.hypot(...ax); const u = ax.map(c => c / L);
    const off = v => { const d = v[0] * u[0] + v[1] * u[1] + v[2] * u[2]; return v.map((c, k) => c - d * u[k]); };
    const s = off(sub(at(x), at(b.a))); const t = off(sub(at(y), at(b.b)));
    hold.set(`${b.a}-${b.b}`, { x, y, same: s[0] * t[0] + s[1] * t[1] + s[2] * t[2] > 0 });
  }
  return hold;
}
/** Signed volume of four atoms: which mirror form they stand in. Positive is SMILES '@'. */
export function volume(p, of) {
  const [a, b, c, d] = of.map(n => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]]);
  const A = a.map((v, k) => v - d[k]); const B = b.map((v, k) => v - d[k]); const C = c.map((v, k) => v - d[k]);
  return A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0]);
}

/** Where a product's atoms settle, starting from where the reactants' atoms stand. `touched`: atoms whose bonds changed. */
export function settle(g, from, touched = new Set()) {
  const p = Float64Array.from(from);
  relax(springsOf(g, { hold: handsOf(g, p, touched) }), p, { steps: 700 });
  return p;
}

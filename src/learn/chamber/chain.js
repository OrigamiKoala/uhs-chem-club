/**
 * chamber/chain.js — Chains wound to a shape that springs would not find: the coil and the stretched strand of a protein. Pure.
 *
 *   coil(6, COIL)                 a spec for `mols`: six amino acids joined, capped at both ends, wound with the coil's two angles
 *   coil(3, STRAND)               the same chain stretched out
 *   straight('CCC/C=C\\CCC')      a long carbon chain in one plane, stretched as far as its cis double bonds let it. Drawn, it is a clean zigzag
 *   { smiles, wind: [[a, b, c, d, deg], ...] }      any molecule without rings, its turns about single bonds given with their sign
 *
 * `wind` places atoms one after another from bond lengths, angles and turns, so a coil is the coil those angles make, and the hydrogen bonds
 * along it are found by measuring (`holdsOf`), not typed in. Peptide lengths and angles: Engh and Huber, Acta Cryst. A 1991, 47, 392.
 */
import { neighbours, bondBetween, lonePairs } from './chem.js';
import { bondLength, stericNumber, turnAt, volume } from './shape.js';

const RAD = Math.PI / 180;
/** The two turns at each amino acid, in degrees: phi, then psi. The usual textbook values for a right-handed coil and for strands that run opposite ways. */
export const COIL = [-57, -47]; export const STRAND = [-139, 135];

const isAcyl = (g, n) => g.atoms[n].el === 'C' && neighbours(g, n).some(k => g.atoms[k].el === 'O' && bondBetween(g, n, k).order === 2);
const isAmideN = (g, n) => g.atoms[n].el === 'N' && neighbours(g, n).some(k => isAcyl(g, k));
function lengthOf(g, a, b) {
  const o = bondBetween(g, a, b).order; const [x, y] = [a, b].map(n => g.atoms[n].el); if (o === 1 && ((isAcyl(g, a) && isAmideN(g, b)) || (isAcyl(g, b) && isAmideN(g, a)))) return 1.33;
  if (o === 1 && [x, y].sort().join('') === 'CN') return 1.46; if (o === 2 && [x, y].sort().join('') === 'CO') return 1.23; return bondLength(x, y, o);
}
function angleOf(g, b, n, k) {
  const el = [b, k].map(m => g.atoms[m].el);
  if (isAcyl(g, n)) return el.includes('N') ? (el.includes('O') ? 123 : 116.5) : 120.5; if (isAmideN(g, n)) return el.includes('H') ? 119 : 121.7;
  const sn = stericNumber(g, n); return sn === 2 ? 180 : sn === 3 ? 120 : el.includes('H') ? 109 : 111;
}
/** A place at distance `L` from c, at `deg` from b, turned `t` degrees about b-c from a. */
function put(a, b, c, L, deg, t) {
  const sub = (u, v) => u.map((x, i) => x - v[i]); const X = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const unit = u => { const m = Math.hypot(...u) || 1; return u.map(x => x / m); };
  const bc = unit(sub(c, b)); const n = unit(X(sub(b, a), bc)); const m = X(n, bc); const d = [-L * Math.cos(deg * RAD), L * Math.sin(deg * RAD) * Math.cos(t * RAD), L * Math.sin(deg * RAD) * Math.sin(t * RAD)];
  return c.map((v, i) => v + bc[i] * d[0] + m[i] * d[1] + n[i] * d[2]);
}

/** Atom places for a molecule without rings. A turn that is not given is 180: the chain opens out. */
export function wind(g, turns) {
  const N = g.atoms.length; const p = new Float64Array(N * 3); const at = n => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]]; const set = (n, v) => p.set(v, n * 3); const id = x => { const n = g.atoms.findIndex(A => A.id === x); if (n < 0) throw new Error(`wind: no atom "${x}"`); return n; };
  const want = new Map(); for (const [a, b, c, d, deg] of turns) { want.set([a, b, c, d].map(id).join('-'), deg); want.set([d, c, b, a].map(id).join('-'), deg); }
  // The first atom, the next, and a made-up place before them, so every later atom has three to be placed from.
  const heavy = n => (g.atoms[n].el === 'H' ? 1 : 0); const seen = new Set([0]); set(0, [0, 0, 0]);
  const go = (n, b, a) => {
    const kids = neighbours(g, n).filter(k => k !== b); if (kids.some(k => seen.has(k))) throw new Error('wind: a ring cannot be wound');
    // The atom a turn is given for goes first, then the heavy ones; the rest take the places left round this atom.
    const turnOf = k => (a >= 0 ? want.get([a, b, n, k].join('-')) : undefined); kids.sort((x, y) => (turnOf(x) === undefined) - (turnOf(y) === undefined) || heavy(x) - heavy(y));
    const first = kids.length ? turnOf(kids[0]) ?? 180 : 0; const step = stericNumber(g, n) === 3 ? 180 : 120; const A = a >= 0 ? at(a) : at(b).map((v, i) => v + [0.3, 1, 0.2][i]);
    const lay = s => kids.forEach((k, i) => set(k, put(A, at(b), at(n), lengthOf(g, n, k), angleOf(g, b, n, k), first + s * step * i))); lay(1);
    const chir = g.atoms[n].chir; if (chir && kids.length === 3 && (volume(p, g.atoms[n].order) > 0) !== (chir === '@')) lay(-1);
    for (const k of kids) { seen.add(k); }
    for (const k of kids) go(k, n, b);
  };
  const [n1, ...rest] = neighbours(g, 0).sort((x, y) => heavy(x) - heavy(y)); if (n1 === undefined) return p;
  seen.add(n1); set(n1, [lengthOf(g, 0, n1), 0, 0]); go(n1, 0, -1);
  const back = neighbours(g, n1).find(k => k !== 0); const from = back === undefined ? [2, 1, 0] : at(back); rest.forEach((k, i) => { set(k, put(from, at(n1), at(0), lengthOf(g, 0, k), angleOf(g, n1, 0, k), 180 + (stericNumber(g, 0) === 3 ? 180 : 120) * i)); seen.add(k); });
  for (const k of rest) go(k, 0, n1);
  for (const [a, b, c, d, deg] of turns) if (Math.abs(((turnAt(p, ...[a, b, c, d].map(id)) - deg) % 360 + 540) % 360 - 180) > 1) throw new Error(`wind: the turn ${a} ${b} ${c} ${d} is not one of the chain; name it from the first atom outward`);
  return laid(p, N);
}
/** The chain lying along x, its middle at the origin, so that a coil is seen from the side. */
function laid(p, N) {
  const mid = [0, 1, 2].map(d => { let s = 0; for (let i = 0; i < N; i++) s += p[i * 3 + d]; return s / N; }); for (let i = 0; i < N * 3; i++) p[i] -= mid[i % 3];
  const S = [0, 1, 2].map(a => [0, 1, 2].map(b => { let s = 0; for (let i = 0; i < N; i++) s += p[i * 3 + a] * p[i * 3 + b]; return s; })); let u = [1, 0.3, 0.2]; for (let k = 0; k < 200; k++) { u = S.map(r => r[0] * u[0] + r[1] * u[1] + r[2] * u[2]); const L = Math.hypot(...u); u = u.map(v => v / L); }
  let v = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]; const k = v[0] * u[0] + v[1] * u[1] + v[2] * u[2]; v = v.map((c, d) => c - k * u[d]); const L = Math.hypot(...v); v = v.map(c => c / L); const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (let i = 0; i < N; i++) { const q = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]; [u, v, w].forEach((a, d) => { p[i * 3 + d] = q[0] * a[0] + q[1] * a[1] + q[2] * a[2]; }); }
  return p;
}

/** A spec for one unbranched carbon chain, written from one end to the other: a zigzag that bends only where a double bond is cis. */
export function straight(smiles) {
  const wind = []; let n = 0; for (let i = 0; i < smiles.length; i++) { if (smiles[i] !== 'C') continue; n += 1; if (smiles.startsWith('C=C', i) && smiles[i - 1] === '/' && smiles[i + 3] === '\\') wind.push([`C${n - 1}`, `C${n}`, `C${n + 1}`, `C${n + 2}`, 0]); }
  return { smiles, wind };
}

/** `n` amino acids with the side chain `*C`, joined, with a short carbon group on each end so that no charge stands there. */
export function coil(n, [phi, psi]) {
  const smiles = `CC(=O)${'N[C@@H](C)C(=O)'.repeat(n)}NC`; const wind = [['C1', 'C2', 'N1', 'C3', 180]];
  for (let i = 1; i <= n; i++) { const [before, N, A, C, after] = [i === 1 ? 'C2' : `C${3 * i - 1}`, `N${i}`, `C${3 * i}`, `C${3 * i + 2}`, `N${i + 1}`]; wind.push([before, N, A, C, phi], [N, A, C, after, psi], [A, C, after, `C${3 * i + 3}`, 180]); }
  return { smiles, wind };
}

/**
 * The hydrogen bonds a scene's shape has: [[hydrogen, acceptor], ...] by name. A hydrogen on nitrogen or oxygen within `reach` angstroms of a
 * lone-pair atom that is not beside it, and pointing at it (more than 130 degrees). A nitrogen whose pair is spread into a carbonyl or a flat ring takes none.
 */
export function holdsOf(scene, reach = 2.45) {
  const g = scene.graph; const p = scene.p; const out = []; const at = n => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]]; const far = (a, b) => Math.hypot(...at(a).map((v, i) => v - at(b)[i]));
  g.atoms.forEach((A, h) => {
    if (A.el !== 'H') return; const d = neighbours(g, h)[0]; if (!['N', 'O'].includes(g.atoms[d]?.el)) return;
    g.atoms.forEach((B, k) => {
      if (k === d || !['N', 'O'].includes(B.el) || !lonePairs(g, k) || (B.el === 'N' && stericNumber(g, k) === 3 && neighbours(g, k).length === 3) || neighbours(g, d).some(m => neighbours(g, m).includes(k))) return; const L = far(h, k); if (L > reach) return;
      const u = at(d).map((v, i) => v - at(h)[i]); const w = at(k).map((v, i) => v - at(h)[i]); if ((u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / L < Math.cos(130 * RAD)) out.push([A.id, B.id]);
    });
  });
  return out;
}

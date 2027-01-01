/**
 * chamber/scene.js — A stage's molecules standing in the chamber, and the frames between one structure and the next. Pure.
 *
 * SCENE  { graph, p, charges, lone: [{ id, a, dir }], sites: [{ id, kind, at }] }: `p` holds x, y, z per atom in angstroms.
 *
 * `place` stands one molecule against another by what is about to happen, not by coordinates:
 *   place: { nu: { atom: 'nu.O1', to: 'sub.C1', away: 'sub.Br1' } }   in line with the bond that will break, on its far side
 *   place: { nu: { atom: 'nu.O1', to: 'sub.C1' } }                    a flat target is met on its face, a hydrogen in line with its bond
 *   place: { ene: { atom: 'ene.C1-ene.C2', to: 'acid.H1' } }          a double bond meets the target with its face
 *   place: { e: { atom: 'e.C1', to: 'd.C4', with: ['e.C2', 'd.C1'], under: 'e.C3' } }   two ends met at once, face to face: `under` names a group
 *                                                                     that lies over the middle of the other piece, `clear` one that points away from it
 *   place: { b: { holds: [['b.N1h1', 'a.O1'], ['a.N2h1', 'b.N3']] } }  where these hydrogen bonds hold, each hydrogen in line with the lone pair it is
 *                                                                     attracted to (two bases of DNA, two strands of a protein)
 *   options: gap (angstroms between the two, 2.9), side (1 or -1, which face), aside: true (just stood next to the others),
 *            tail ('g.Mg1', the atom of its own that points away: for an atom with four bonds, which has no open side),
 *            dir ([x, y, z], the side of `to` it stands on: for several molecules round one ion, which has no bonds to line up with)
 *
 * What else a scene can be told, in a stage or a lead card (`furnish`):
 *   stack: true                 molecules one under another, the first on top, each at its own best view (three abreast are too small on a phone);
 *                               `stack: 2` sets them in two columns, `stack: 'fit'` in as many as shows them largest in the room there is
 *   hide: [...HIDEABLE]         left off the glass until the stage is answered: a model that shows its dots has already said where they are
 *   tags: { a: 'text' }         a line under a molecule (LaTeX allowed); `tagsAfter` on a stage takes its place once it is answered
 *   trim: true                  a large molecule without the hydrogens on its carbons, before and after the answer alike
 *   links: [[h, atom], ...]     hydrogen bonds, drawn as dashed lines; `links: 'holds'` draws every one the shape has (`chain.js`). `linksAfter`
 *                               on a stage brings them on once it is answered
 *   lobes: true                 every pi bond drawn as it lies: electrons on both sides of the line between its atoms
 *   mirror: 'b'                 the one molecule of the scene and, beside it, its reflection in a mirror drawn between them, named 'b'
 *   loose: true                 each molecule is turned by itself, by a drag that starts on it (`spinMolecule`)
 *   turns: { b: [yaw, pitch] }  in a stack, a turn of its own for one molecule, so two copies of one shape do not stand alike
 *   aim: { down: [x, y], up: z, off: [yaw, pitch] }   look along the line from atom x to atom y, with z upright, then turned a little by
 *                               `off` degrees: down a bond, or with a stereocenter's last group pointing away. In a stack, a list, one for each
 */
import { parseSmiles, mergeGraphs, lonePairs, neighbours, partialCharges, siteOf, siteId, bondBetween, applyArrows, indexOf } from './chem.js';
import { embed, settle, flat, stericNumber, volume } from './shape.js';
import { wind, holdsOf } from './chain.js';

const at = (p, n) => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
const size = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const L = size(a); return L > 1e-9 ? [a[0] / L, a[1] / L, a[2] / L] : [1, 0, 0]; };
const across = u => unit(cross(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
/** Turn v about the unit axis u by an angle. */
const spin = (v, u, t) => { const c = Math.cos(t); const s = Math.sin(t); return add(add([v[0] * c, v[1] * c, v[2] * c], cross(u, v), s), u, dot(u, v) * (1 - c)); };
/** Turn v by the rotation that carries unit vector a onto unit vector b. */
const carry = (v, a, b) => { const d = dot(a, b); if (d > 0.99999) return v; const u = d < -0.99999 ? across(a) : unit(cross(a, b)); return spin(v, u, Math.acos(Math.max(-1, Math.min(1, d)))); };

const shapes = new Map();
/** A molecule's graph and shape, worked out once. `spec` is its SMILES, or `{ smiles, folds }` to set turns about single bonds (`embed`), or `{ smiles, wind }` (`chain.js`). */
export function molecule(spec) {
  const key = typeof spec === 'string' ? spec : JSON.stringify(spec);
  if (!shapes.has(key)) { const g = parseSmiles(spec.smiles || spec); shapes.set(key, { g, p: spec.wind ? wind(g, spec.wind) : embed(g, spec.folds || []) }); }
  return shapes.get(key);
}

/** The direction out of a flat atom's plane (its three neighbours, or its double-bond partner's). */
function faceOf(g, p, n) {
  let nb = neighbours(g, n);
  if (nb.length < 2) { const k = nb[0]; nb = neighbours(g, k).filter(j => j !== n); if (nb.length < 2) return across(unit(sub(at(p, k), at(p, n)))); return unit(cross(sub(at(p, nb[0]), at(p, k)), sub(at(p, nb[1]), at(p, k)))); }
  return unit(cross(sub(at(p, nb[0]), at(p, n)), sub(at(p, nb[1]), at(p, n))));
}

/** The way a partner should come at a site, as a unit vector from the site out to the partner. */
function wayIn(g, p, id, rule) {
  const s = siteOf(g, id); if (!s) throw new Error(`place: no site "${id}"`);
  if (rule.dir) return unit(rule.dir);
  if (rule.away) { const k = indexOf(g, rule.away); if (k < 0) throw new Error(`place: no atom "${rule.away}"`); return unit(sub(at(p, s.a), at(p, k))); }
  const nb = neighbours(g, s.a);
  if (s.kind === 'bond' || (nb.length >= 2 && stericNumber(g, s.a) === 3) || (nb.length === 1 && stericNumber(g, s.a) === 3)) return add([0, 0, 0], faceOf(g, p, s.a), rule.side || 1);
  if (!nb.length) return [0, 1, 0];
  return unit(nb.reduce((v, k) => add(v, unit(sub(at(p, s.a), at(p, k)))), [0, 0, 0]));
}

/** Compile a stage's `mols` and `place` into a scene. */
export function buildScene({ mols, place = {}, shared = [], turn = null, stack = false, tags = null, mirror = null, loose = false, turns = null, aim = null }) {
  const names = Object.keys(mols); if (mirror) return mirrored(mols, mirror, { shared, turn, aim, loose }); if (stack) return stacked(mols, shared, { turn, turns, aim, loose, tagged: Boolean(tags), cols: stack });
  const graph = mergeGraphs(Object.fromEntries(names.map(n => [n, molecule(mols[n]).g])));
  const p = new Float64Array(graph.atoms.length * 3);
  const range = {}; let base = 0;
  for (const n of names) { const m = molecule(mols[n]); p.set(m.p, base * 3); range[n] = [base, base + m.g.atoms.length]; base += m.g.atoms.length; }
  const move = (name, f) => { for (let k = range[name][0]; k < range[name][1]; k++) { const v = f(at(p, k)); p[k * 3] = v[0]; p[k * 3 + 1] = v[1]; p[k * 3 + 2] = v[2]; } };
  const placed = new Set(names.filter(n => !place[n])); let axis = null;
  if (!placed.size) throw new Error('place: one molecule has to be left out of `place` for the others to stand against');
  // Molecules nobody placed stand side by side.
  let edge = null;
  for (const n of names) {
    if (place[n]) continue;
    const xs = []; for (let k = range[n][0]; k < range[n][1]; k++) xs.push(p[k * 3]);
    const lo = Math.min(...xs); const hi = Math.max(...xs);
    if (edge !== null) { const d = edge + 2.6 - lo; move(n, v => [v[0] + d, v[1], v[2]]); edge = hi + d; } else edge = hi;
  }
  for (const n of names) {
    const r = place[n]; if (!r) continue;
    if (r.aside) {
      const others = [...placed].flatMap(m => { const o = []; for (let k = range[m][0]; k < range[m][1]; k++) o.push(at(p, k)); return o; });
      const top = Math.max(...others.map(v => v[1])); let low = Infinity;
      for (let k = range[n][0]; k < range[n][1]; k++) low = Math.min(low, p[k * 3 + 1]);
      move(n, v => [v[0], v[1] + top - low + 2.4, v[2]]); placed.add(n); continue;
    }
    if (r.holds) { const u = held(graph, p, r, n, move, [...placed].flatMap(m => { const o = []; for (let k = range[m][0]; k < range[m][1]; k++) o.push(k); return o; }), range[n]); placed.add(n); if (!axis) axis = { u, name: n }; continue; }
    if (r.with) { const u = faced(graph, p, r, n, move); placed.add(n); if (!axis) axis = { u, name: n }; continue; }
    const mine = siteOf(graph, r.atom); const theirs = siteOf(graph, r.to);
    if (!mine || !theirs) throw new Error(`place: "${r.atom}" or "${r.to}" is not in the scene`);
    const mid = s => (s.kind === 'bond' ? add([0, 0, 0], add(at(p, s.a), at(p, s.b)), 0.5) : at(p, s.a));
    const out = wayIn(graph, p, r.to, r);
    // This molecule's own open side: a double bond's face, or away from the atom's neighbours.
    const own = mine.kind === 'bond' ? faceOf(graph, p, mine.a) : wayIn(graph, p, r.atom, r.tail ? { away: r.tail } : {});
    const back = [-out[0], -out[1], -out[2]]; const c = mid(mine);
    move(n, v => carry(sub(v, c), own, back));
    const spot = add(mid(theirs), out, r.gap || 2.9);
    // Turned about the line between them until nothing is crowded.
    const others = [...placed].flatMap(m => { const o = []; for (let k = range[m][0]; k < range[m][1]; k++) o.push(at(p, k)); return o; });
    let win = { d: -1, t: 0 };
    for (let k = 0; k < 24; k++) {
      const t = (k / 24) * 2 * Math.PI; let d = Infinity;
      for (let j = range[n][0]; j < range[n][1]; j++) { const v = add(spot, spin(at(p, j), out, t)); for (const o of others) d = Math.min(d, size(sub(v, o))); }
      if (d > win.d + 1e-6) win = { d, t };
    }
    move(n, v => add(spot, spin(v, out, win.t)));
    placed.add(n);
    if (!axis) axis = { u: back, name: n };
  }
  level(graph, p, axis?.u || null, turn, aim);
  return dress(graph, p, shared);
}

/** How far a hydrogen stands from the atom it is attracted to, and that atom from the one that holds the hydrogen, in angstroms. */
const HOLD = 1.92; const REST = 1.02;
/**
 * Stand a molecule where its hydrogen bonds hold. Each bond asks for three points of the mover to lie on three of the other: the hydrogen, the
 * atom that holds it, and the lone pair's atom, in one line. A carbonyl oxygen can be met along either pair or straight on. Of all the ways,
 * the one that fits closest with nothing in the way. Returns the way from the mover to the other.
 */
function held(g, p, r, name, move, others, [lo, hi]) {
  const n = id => { const k = indexOf(g, id); if (k < 0) throw new Error(`place: no atom "${id}"`); return k; }; const mine = k => k >= lo && k < hi;
  const each = r.holds.map(([h, a]) => {
    const H = n(h); const A = n(a); const D = neighbours(g, H)[0]; if (g.atoms[H].el !== 'H' || mine(H) === mine(A)) throw new Error(`place: "${h}" to "${a}" is not a hydrogen bond between two molecules`);
    const pairs = loneDirs(g, p, A); const ways = neighbours(g, A).length === 1 && pairs.length > 1 ? [...pairs, unit(pairs.reduce((v, d) => add(v, d), [0, 0, 0]))] : pairs; const u = unit(sub(at(p, H), at(p, D)));
    return ways.map(w => { const giver = [at(p, D), at(p, H), add(at(p, H), u, HOLD)]; const taker = [add(at(p, A), w, HOLD + REST), add(at(p, A), w, HOLD), at(p, A)]; return mine(H) ? [giver, taker] : [taker, giver]; });
  });
  let ways = [[]]; for (const w of each) ways = ways.flatMap(x => w.map(y => [...x, y])); let win = null; const turns = r.holds.length > 1 ? [0] : Array.from({ length: 24 }, (_, k) => k / 24 * 2 * Math.PI);
  for (const w of ways) {
    const from = w.flatMap(x => x[0]); const to = w.flatMap(x => x[1]); const f = fitting(from, to); const line = unit(sub(to[2], to[0])); const o = to[1];
    for (const t of turns) {
      const go = v => { const q = f(v); return t ? add(o, spin(sub(q, o), line, t)) : q; }; let s = from.reduce((e, v, i) => e + size(sub(go(v), to[i])) ** 2, 0);
      for (let k = lo; k < hi; k++) { const q = go(at(p, k)); for (const j of others) { const d = size(sub(q, at(p, j))); const least = g.atoms[k].el === 'H' || g.atoms[j].el === 'H' ? 1.85 : 2.75; if (d < least) s += (least - d) * 3; } }
      if (!win || s < win.s - 1e-9) win = { s, go };
    }
  }
  move(name, win.go); const mean = ks => ks.reduce((v, k) => add(v, at(p, k), 1 / ks.length), [0, 0, 0]); return unit(sub(mean(others), mean(Array.from({ length: hi - lo }, (_, k) => k + lo))));
}

const cut = id => String(id).split('.').pop();
/** The `aim` meant for one molecule of a stack, its ids cut to the molecule's own. */
const aimFor = (aim, n) => { const a = [aim].flat().find(k => k && String(k.down[0]).startsWith(`${n}.`)); return a ? { ...a, down: a.down.map(cut), up: a.up && cut(a.up) } : null; };

/** One molecule and its reflection in an upright mirror between them. The image is the same atoms, reflected, so its stereocenters are the other form. */
function mirrored(mols, name, { shared, turn, aim, loose }) {
  const names = Object.keys(mols); if (names.length !== 1 || names[0] === name) throw new Error('mirror: the scene needs one molecule, and a new name for its image');
  const { g, p } = molecule(mols[names[0]]); const N = g.atoms.length; const graph = mergeGraphs({ [names[0]]: g, [name]: { atoms: g.atoms.map(A => ({ ...A, chir: A.chir === '@' ? '@@' : A.chir === '@@' ? '@' : null })), bonds: g.bonds } });
  const q = Float64Array.from(p); level(g, q, null, turn, aimFor(aim, names[0])); const pts = g.atoms.map((_, k) => at(q, k)); const far = loose ? Math.max(...pts.map(size)) : Math.max(...pts.map(v => v[0])); const x = far + 1.5; const out = new Float64Array(N * 6);
  pts.forEach((v, k) => { out.set([v[0] - x, v[1], v[2]], k * 3); out.set([x - v[0], v[1], v[2]], (k + N) * 3); });
  return { ...dress(graph, out, shared), mirror: { y: Math.max(...pts.map(v => Math.abs(v[1]))) + 0.9, z: Math.max(...pts.map(v => Math.abs(v[2]))) + 0.9 } };
}

/**
 * Stand a double bond over the two ends of four flat atoms, the way the pieces of a ring meet: each of its carbons over one end, its plane
 * over theirs, and its groups over the middle of the other piece (`under`) or away from it (`clear`). Returns the way from it to the other.
 */
function faced(g, p, r, name, move) {
  const n = id => { const k = indexOf(g, id); if (k < 0) throw new Error(`place: no atom "${id}"`); return k; };
  const [m1, d1, m2, d2, x] = [r.atom, r.to, r.with[0], r.with[1], r.under || r.clear].map(n); const mid = (a, b) => add([0, 0, 0], add(at(p, a), at(p, b)), 0.5);
  const inner = [d1, d2].map(e => neighbours(g, e).find(k => bondBetween(g, e, k).order === 2)); const ends = mid(d1, d2); const up = add([0, 0, 0], faceOf(g, p, d1), r.side || 1); const away = unit(sub(ends, mid(...inner)));
  const A = unit(sub(at(p, d2), at(p, d1))); const lie = add(add([0, 0, 0], away, r.under ? -1 : 1), up, 0.18); const Q = unit(add(lie, A, -dot(lie, A))); const M = cross(A, Q);
  const a = unit(sub(at(p, m2), at(p, m1))); const c = mid(m1, m2); const out = sub(at(p, x), c); const q = unit(add(out, a, -dot(out, a))); const m = cross(a, q);
  const spot = add(ends, unit(add(up, away, 0.22)), r.gap || 3.1);
  move(name, v => { const w = sub(v, c); return add(add(add(spot, A, dot(w, a)), Q, dot(w, q)), M, dot(w, m)); });
  return [-up[0], -up[1], -up[2]];
}

/**
 * Where a stack's molecules go, from their sizes: one column, or `cols` of them. Returns [x, y] of the top middle of each.
 */
function cells(sizes, cols, gap) {
  const n = cols === true ? 1 : cols === 'fit' ? 2 : cols; const pitch = Math.max(...sizes.map(s => s[0])) + 2.2; const out = []; let y = 0;
  for (let r = 0; r < sizes.length; r += n) { const row = sizes.slice(r, r + n); row.forEach((_, k) => out.push([(k - (row.length - 1) / 2) * pitch, y])); y -= Math.max(...row.map(s => s[1])) + gap; }
  return out;
}

/** The number of columns in which a scene's molecules come out largest in a room `w` by `h`. */
export function columnsFor(spec, w, h) {
  let best = null; const k = Object.keys(spec.mols).length;
  for (let n = 1; n <= k; n++) { if (k > 3 && k % n) continue; const s = (spec.view === 'drawing' ? buildDrawing : buildScene)({ ...spec, stack: n }); const pts = s.sites.map(x => x.at); const span = d => Math.max(...pts.map(v => v[d])) - Math.min(...pts.map(v => v[d])) + 2.4; const size = Math.min(w / span(0), h / span(1)); if (!best || size > best.size * 1.02) best = { n, size }; }
  return best.n;
}
/** Molecules one under another (or in columns). Each is turned to its own best view first, so none is judged by what the others hide. */
function stacked(mols, shared, { turn, turns, aim, loose, tagged, cols }) {
  const names = Object.keys(mols); const graph = mergeGraphs(Object.fromEntries(names.map(n => [n, molecule(mols[n]).g]))); const p = new Float64Array(graph.atoms.length * 3);
  const each = names.map(n => {
    const { g, p: q0 } = molecule(mols[n]); const q = Float64Array.from(q0); level(g, q, null, turns?.[n] || turn, aimFor(aim, n)); const all = g.atoms.map((_, k) => at(q, k));
    if (loose) { const R = Math.max(...all.map(size)); return { all, mid: () => 0, top: R, size: [R * 2, R * 2] }; }
    const span = [0, 1, 2].map(d => [Math.min(...all.map(v => v[d])), Math.max(...all.map(v => v[d]))]);
    return { all, mid: d => (span[d][0] + span[d][1]) / 2, top: span[1][1], size: [span[0][1] - span[0][0], span[1][1] - span[1][0]] };
  });
  const spots = cells(each.map(e => e.size), cols, tagged ? 2.5 : 1.9); let base = 0;
  each.forEach((e, i) => { e.all.forEach((v, k) => p.set([v[0] - e.mid(0) + spots[i][0], v[1] - e.top + spots[i][1], v[2] - e.mid(2)], (base + k) * 3)); base += e.all.length; });
  const ys = graph.atoms.map((_, k) => p[k * 3 + 1]); const c = (Math.min(...ys) + Math.max(...ys)) / 2; for (let k = 0; k < ys.length; k++) p[k * 3 + 1] -= c;
  return dress(graph, p, shared);
}

/**
 * Centre a scene and turn it to its opening view: the line of approach left to right, and of all the turns about it the one that hides the
 * least. What counts as hidden: an atom behind an atom, a lone pair behind anything, the lines of a double or triple bond seen edge on, and a
 * bent angle that would look like a straight line (water end to end, methane as a flat cross).
 */
function level(g, p, u, turn, aim = null) {
  const N = p.length / 3; const c = [0, 0, 0];
  for (let i = 0; i < N; i++) for (let d = 0; d < 3; d++) c[d] += p[i * 3 + d] / N;
  const all = []; for (let i = 0; i < N; i++) all.push(sub(at(p, i), c));
  if (aim) {
    const n = id => { const k = indexOf(g, id); if (k < 0) throw new Error(`aim: no atom "${id}"`); return k; }; const [x, y] = aim.down.map(n); const line = unit(sub(all[y], all[x])); let q = all.map(v => carry(v, line, [0, 0, -1]));
    if (aim.up) { const v = sub(q[n(aim.up)], q[x]); const t = Math.PI / 2 - Math.atan2(v[1], v[0]); q = q.map(w => spin(w, [0, 0, 1], t)); }
    const [yaw, pitch] = (aim.off || [0, 0]).map(d => d * Math.PI / 180); q.forEach((v, i) => { const w = spin(spin(v, [0, 1, 0], yaw), [1, 0, 0], pitch); for (let d = 0; d < 3; d++) p[i * 3 + d] = w[d]; }); return;
  }
  const lined = u ? all.map(v => carry(v, u, [1, 0, 0])) : all;
  const flatP = new Float64Array(p.length); lined.forEach((v, i) => { for (let d = 0; d < 3; d++) flatP[i * 3 + d] = v[d]; });
  const dots = []; g.atoms.forEach((_, n) => { for (const d of loneDirs(g, flatP, n)) dots.push(add(lined[n], d, LONE_OUT)); });
  const doubles = g.bonds.filter(b => b.order === 2).map(b => { const f = faceOf(g, flatP, stericNumber(g, b.a) === 3 ? b.a : b.b); return unit(cross(f, sub(lined[b.b], lined[b.a]))); });
  const bends = []; g.atoms.forEach((_, n) => { const nb = neighbours(g, n).map(k => unit(sub(lined[k], lined[n]))); for (let i = 0; i < nb.length; i++) for (let j = i + 1; j < nb.length; j++) if (dot(nb[i], nb[j]) > -0.8) bends.push([nb[i], nb[j]]); });
  const X = [1, 0, 0]; const Y = [0, 1, 0]; let best = { s: Infinity };
  for (const yaw of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75]) for (let k = 0; k < 24; k++) {
    const t = (k / 24) * 2 * Math.PI; const go = v => spin(spin(v, X, t), Y, yaw); const q = lined.map(go); let s = Math.abs(yaw) * 0.4;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const d = Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]); const heavy = (g.atoms[i].el !== 'H') + (g.atoms[j].el !== 'H'); if (d < 0.8) s += (0.8 - d) * (heavy === 2 ? 3 : heavy ? 1.2 : 0.7); }
    for (const l of dots) { const v = go(l); for (const a of q) { const d = Math.hypot(v[0] - a[0], v[1] - a[1]); if (d < 0.62) s += (0.62 - d) * 2.4; } }
    for (const o of doubles) { const v = go(o); s += (1 - Math.hypot(v[0], v[1])) * 2.6; }
    for (const [u, w] of bends) { const a = go(u); const b = go(w); const L = Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]); if (L > 0.05) s += Math.max(0, -(a[0] * b[0] + a[1] * b[1]) / L - 0.88) * 7; }
    if (s < best.s - 1e-6) best = { s, go };
  }
  lined.forEach((v, i) => {
    let w = best.go(v);
    if (turn) { w = spin(w, Y, (turn[0] || 0) * Math.PI / 180); w = spin(w, X, (turn[1] || 0) * Math.PI / 180); }
    p[i * 3] = w[0]; p[i * 3 + 1] = w[1]; p[i * 3 + 2] = w[2];
  });
}

/** Which side a drawn atom's hydrogens are lettered on: 1 right, -1 left, 0 none. */
export function letterSide(g, place, bonds, n) {
  const A = g.atoms[n]; const joined = bonds.filter(b => b.a === n || b.b === n); if (A.el === 'C' && joined.length) return 0;
  if (!neighbours(g, n).some(k => g.atoms[k].el === 'H' && !place.has(k))) return 0;
  const x = place.get(n)[0]; const xs = joined.map(b => place.get(b.a === n ? b.b : b.a)[0]); return xs.some(v => v > x + 0.3) && !xs.some(v => v < x - 0.3) ? -1 : 1;
}

/** Where an atom's lone pairs point, and last its single electron: as far from its bonds and from each other as they can get. */
export function loneDirs(g, p, n) {
  const count = lonePairs(g, n) + (g.atoms[n].one || 0); if (!count) return [];
  const nb = neighbours(g, n).map(k => unit(sub(at(p, k), at(p, n))));
  const back = nb.length ? unit(nb.reduce((v, u) => add(v, u, -1), [0, 0, 0])) : [0, 1, 0];
  let side = across(back);
  // Beside a double bond the pairs lie in its plane; beside single bonds they stand either side of it.
  if (nb.length === 1) { const k = neighbours(g, n)[0]; side = cross(faceOf(g, p, k), nb[0]); side = size(side) > 0.1 ? unit(side) : across(nb[0]); } else if (nb.length === 2) side = unit(cross(nb[0], nb[1]));
  else if (nb.length === 3) { const f = unit(cross(sub(nb[1], nb[0]), sub(nb[2], nb[0]))); const s = nb.reduce((v, u) => add(v, u, -1), [0, 0, 0]); side = size(s) > 0.35 ? unit(s) : f; }
  let dirs = Array.from({ length: count }, (_, k) => (count === 1 ? (nb.length === 3 ? side : back) : unit(add(add([0, 0, 0], back, 0.5), spin(side, back, (k / count) * 2 * Math.PI)))));
  for (let it = 0; it < 60 && count > 1; it++) {
    dirs = dirs.map((d, k) => {
      let f = [0, 0, 0];
      for (const u of nb) { const r = sub(d, u); f = add(f, r, 1.15 / (size(r) ** 3 + 1e-3)); }
      dirs.forEach((u, j) => { if (j !== k) { const r = sub(d, u); f = add(f, r, 1 / (size(r) ** 3 + 1e-3)); } });
      return unit(add(d, f, 0.08));
    });
  }
  return dirs;
}

/** How far out from an atom's centre its lone pairs are drawn, in angstroms. */
export const LONE_OUT = 0.78;

export const HIDEABLE = ['hydrogens', 'pairs', 'charges', 'map'];
/** Put a stage's extras on its built scene: what is left off the glass, the lines under its molecules, and the shapes of its pi bonds. */
export function furnish(scene, { hide = [], tags = null, lobes = false, loose = false, trim = false, links = null } = {}) {
  for (const h of hide) if (!HIDEABLE.includes(h)) throw new Error(`hide: "${h}" is not one of ${HIDEABLE.join(', ')}`);
  for (const n of Object.keys(tags || {})) if (!scene.graph.atoms.some(A => A.mol === n)) throw new Error(`tags: no molecule "${n}"`);
  const off = new Set(hide); const bare = n => scene.graph.atoms[n].el === 'H' && (off.has('hydrogens') || (trim && onCarbon(scene.graph, n)));
  const lines = links === 'holds' ? holdsOf(scene) : links || []; for (const id of lines.flat()) if (indexOf(scene.graph, id) < 0) throw new Error(`links: no atom "${id}"`);
  const sites = scene.sites.filter(s => !bare(s.a) && !(s.kind === 'bond' && bare(s.b)) && !(s.kind === 'lp' && off.has('pairs')));
  return { ...scene, sites, lone: off.has('pairs') ? scene.lone.filter(l => l.one) : scene.lone, off, tags, trim, links: lines, lobes: lobes && !scene.drawing ? lobesOf(scene.graph, scene.p) : [], loose: loose && !scene.drawing };
}
/** Put moved atoms on a scene that is already on the glass, with everything it was told kept. */
const moved = (scene, p) => Object.assign(scene, furnish({ ...dress(scene.graph, p, scene.shared), mirror: scene.mirror }, { hide: [...(scene.off || [])], tags: scene.tags, trim: scene.trim, links: scene.links, lobes: Boolean(scene.lobes?.length), loose: scene.loose }));
/** The atoms of one molecule of a scene, their middle, and how far the farthest is from it. */
export function moleculeAt(scene, mol) { const ks = scene.graph.atoms.map((A, k) => k).filter(k => scene.graph.atoms[k].mol === mol); const c = [0, 1, 2].map(d => ks.reduce((s, k) => s + scene.p[k * 3 + d], 0) / ks.length); return { ks, c, r: Math.max(...ks.map(k => size(sub(at(scene.p, k), c)))) }; }
/** Turn one molecule of a scene about its own middle, `yaw` and `pitch` in radians as the glass sees them. The scene is changed where it stands. */
export function spinMolecule(scene, mol, yaw, pitch, eye = null) {
  const { ks, c } = moleculeAt(scene, mol); const back = v => (eye ? spin(spin(v, [1, 0, 0], -eye.pitch), [0, 1, 0], -eye.yaw) : v); const Y = back([0, 1, 0]); const X = back([1, 0, 0]); const p = Float64Array.from(scene.p);
  for (const k of ks) p.set(add(c, spin(spin(sub(at(p, k), c), Y, yaw), X, pitch)), k * 3);
  return moved(scene, p);
}
/** The turn of a single bond, 0 to 360 degrees: the angle between `ends[0]` and `ends[1]` seen along the bond. */
export function twistOf(scene, { bond, ends }) {
  const g = scene.graph; const [i, j, k, l] = [ends[0], bond[0], bond[1], ends[1]].map(id => { const n = indexOf(g, id); if (n < 0) throw new Error(`twist: no atom "${id}"`); return at(scene.p, n); });
  const u = unit(sub(k, j)); const flatten = v => add(v, u, -dot(v, u)); const a = flatten(sub(i, j)); const b = flatten(sub(l, k)); return (Math.atan2(dot(cross(a, b), u), dot(a, b)) * 180 / Math.PI + 360) % 360;
}
/** Turn the far half of a molecule about a single bond until the angle is `deg`. The near half stays. */
export function twistTo(scene, spec, deg) {
  const g = scene.graph; const [a, b] = spec.bond.map(id => indexOf(g, id)); const side = new Set([b]); const todo = [b]; while (todo.length) for (const n of neighbours(g, todo.pop())) if (n !== a && !side.has(n)) { side.add(n); todo.push(n); }
  const u = unit(sub(at(scene.p, b), at(scene.p, a))); const o = at(scene.p, b); const t = (deg - twistOf(scene, spec)) * Math.PI / 180; const p = Float64Array.from(scene.p); for (const n of side) p.set(add(o, spin(sub(at(p, n), o), u, t)), n * 3);
  return moved(scene, p);
}
/** Is an atom left off the glass? */
export const unseen = (scene, n) => Boolean(scene.graph.atoms[n].el === 'H' && (scene.off?.has('hydrogens') || (scene.trim && onCarbon(scene.graph, n))));
function onCarbon(g, n) { return g.atoms[neighbours(g, n)[0]]?.el === 'C'; }

/** How far a pi bond's electrons lie from the line between its atoms, and how thick they are drawn, in angstroms. */
export const LOBE_OUT = 0.62; export const LOBE_R = 0.25;
/** Each pi bond as the direction, square to its bond, that its electrons lie in. Two on one atom are square to each other. */
export function lobesOf(g, p) {
  const out = []; const used = g.atoms.map(() => []);
  const bonds = g.bonds.filter(b => b.order > 1); const open = b => [b.a, b.b].find(n => stericNumber(g, n) === 3 && neighbours(g, n).length === 3);
  for (const b of [...bonds].sort((x, y) => (open(x) === undefined) - (open(y) === undefined))) {
    const u = unit(sub(at(p, b.b), at(p, b.a))); const n = open(b); const near = [...used[b.a], ...used[b.b]].find(d => Math.abs(dot(d, u)) < 0.3);
    let d = n !== undefined ? faceOf(g, p, n) : near ? unit(cross(u, near)) : across(u); d = unit(add(d, u, -dot(d, u)));
    for (const v of b.order === 3 ? [d, unit(cross(u, d))] : [d]) { out.push({ a: b.a, b: b.b, dir: v }); used[b.a].push(v); used[b.b].push(v); }
  }
  return out;
}
/** The two capsules of one pi bond at a frame: [{ from, to }]. */
export function capsulesOf(p, l) { const a = at(p, l.a); const b = at(p, l.b); const m = add([0, 0, 0], add(a, b), 0.5); const h = add([0, 0, 0], sub(b, a), 0.3); return [1, -1].map(s => { const c = add(m, l.dir, LOBE_OUT * s); return { from: sub(c, h), to: add(c, h) }; }); }

/** Everything a viewer draws and a student can touch, worked out from the graph and where its atoms are. */
export function dress(graph, p, shared = []) {
  const lone = []; const sites = [];
  graph.atoms.forEach((A, n) => {
    sites.push({ id: A.id, kind: 'atom', at: at(p, n), a: n });
    const pairs = lonePairs(graph, n);
    loneDirs(graph, p, n).forEach((dir, k) => {
      const kind = k < pairs ? 'lp' : 'e';
      lone.push({ id: `${A.id}:${kind}`, a: n, dir, ...(kind === 'e' ? { one: true } : {}) });
      sites.push({ id: `${A.id}:${kind}`, kind, at: add(at(p, n), dir, LONE_OUT), a: n });
    });
  });
  for (const b of graph.bonds) sites.push({ id: siteId(graph, { kind: 'bond', a: b.a, b: b.b }), kind: 'bond', at: add([0, 0, 0], add(at(p, b.a), at(p, b.b)), 0.5), a: b.a, b: b.b });
  return { graph, p, lone, sites, shared, charges: partialCharges(graph, shared) };
}

/** The scene after a step's arrows, its atoms settled from where they stood. */
export function react(scene, arrows) {
  const out = applyArrows(scene.graph, arrows);
  if (out.error) return { error: out.error };
  const touched = new Set();
  scene.graph.atoms.forEach((_, n) => {
    const a = neighbours(scene.graph, n); const b = neighbours(out.graph, n);
    if (a.length !== b.length || a.some(k => !b.includes(k))) touched.add(n);
  });
  const p = settle(out.graph, scene.p, touched);
  const N = p.length / 3; const c = [0, 0, 0];
  for (let i = 0; i < N; i++) for (let d = 0; d < 3; d++) c[d] += p[i * 3 + d] / N;
  for (let i = 0; i < N; i++) for (let d = 0; d < 3; d++) p[i * 3 + d] -= c[d];
  return dress(out.graph, p, scene.shared);
}

/**
 * The same molecules in another shape (a chair that flips): `mols` as in a stage, with the same SMILES and other `folds`. Turned to lie over
 * the scene it takes the place of, so atoms go only as far as they have to.
 */
export function become(scene, mols) {
  const p = new Float64Array(scene.p.length); let base = 0;
  for (const [name, spec] of Object.entries(mols)) {
    const { g, p: q } = molecule(spec); const n = g.atoms.length;
    if (!g.atoms.every((A, k) => scene.graph.atoms[base + k]?.id === `${name}.${A.id}`)) return { error: `become: "${name}" is not the molecule on the glass` };
    // A shape is worked out up to its mirror image. The two hydrogens of a CH2 must not trade places, so take the image that keeps every atom's hand.
    const was = scene.p.subarray(base * 3, (base + n) * 3); const hands = x => g.atoms.map((_, k) => neighbours(g, k)).filter(k => k.length === 4).map(k => Math.sign(volume(x, k))).join(); const turned = q.map((v, i) => (i % 3 === 2 ? -v : v));
    const fits = [q, turned].find(x => hands(x) === hands(was)); if (!fits) return { error: `become: "${name}" would have to break bonds to take that shape` };
    p.set(overlay(fits, was), base * 3); base += n;
  }
  if (base * 3 !== p.length) return { error: 'become: every molecule on the glass has to be named' };
  return dress(scene.graph, p, scene.shared);
}
/** `q` turned and moved to lie as close over `to` as it can. */
function overlay(q, to) { const N = q.length / 3; const pts = a => Array.from({ length: N }, (_, i) => at(a, i)); const f = fitting(pts(q), pts(to)); const out = new Float64Array(q.length); for (let i = 0; i < N; i++) out.set(f(at(q, i)), i * 3); return out; }
/** The turn and move that carry one list of points as near as they can to another (Horn's quaternion, found by repeated multiplication), as a function of a point. */
function fitting(from, to) {
  const N = from.length; const mean = a => [0, 1, 2].map(d => a.reduce((s, v) => s + v[d], 0) / N); const c = mean(from); const m = mean(to); const S = [0, 1, 2].map(i => [0, 1, 2].map(j => from.reduce((s, v, k) => s + (v[i] - c[i]) * (to[k][j] - m[j]), 0)));
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = S; const big = S.flat().reduce((s, v) => s + Math.abs(v), 1) * 2;
  const K = [[xx + yy + zz, yz - zy, zx - xz, xy - yx], [yz - zy, xx - yy - zz, xy + yx, zx + xz], [zx - xz, xy + yx, yy - xx - zz, yz + zy], [xy - yx, zx + xz, yz + zy, zz - xx - yy]]; let v = [1, 0.1, 0.1, 0.1];
  for (let k = 0; k < 400; k++) { const w = K.map((r, i) => r.reduce((s, x, j) => s + x * v[j], big * v[i])); const L = Math.hypot(...w); v = w.map(x => x / L); }
  const [w, ...u] = v; return x => { const r = sub(x, c); const t = cross(u, r).map(k => k * 2); return add(add(add(r, t, w), cross(u, t)), m); };
}

/**
 * The frame `k` (0 to 1) of the way from one scene to the next: atom places, and each bond's order part-way. Atoms move in the middle of
 * the run, after the pairs have set off.
 */
export function between(from, to, k) {
  const m = ease(Math.max(0, Math.min(1, (k - 0.18) / 0.72)));
  const p = new Float64Array(from.p.length);
  for (let i = 0; i < p.length; i++) p[i] = from.p[i] + (to.p[i] - from.p[i]) * m;
  const bonds = new Map();
  for (const b of from.graph.bonds) bonds.set(`${Math.min(b.a, b.b)}-${Math.max(b.a, b.b)}`, { a: b.a, b: b.b, was: b.order, is: 0 });
  for (const b of to.graph.bonds) { const key = `${Math.min(b.a, b.b)}-${Math.max(b.a, b.b)}`; const x = bonds.get(key); if (x) x.is = b.order; else bonds.set(key, { a: b.a, b: b.b, was: 0, is: b.order }); }
  // Nothing is made or broken in a change of shape, so every bond keeps its length on the way.
  if ([...bonds.values()].every(b => b.was === b.is)) {
    const len = (q, b) => Math.hypot(q[b.a * 3] - q[b.b * 3], q[b.a * 3 + 1] - q[b.b * 3 + 1], q[b.a * 3 + 2] - q[b.b * 3 + 2]);
    const all = [...bonds.values()].map(b => ({ ...b, L: len(from.p, b) + (len(to.p, b) - len(from.p, b)) * m }));
    for (let it = 0; it < 12; it++) for (const b of all) { const d = len(p, b) || 1; const f = (d - b.L) / d / 2; for (let i = 0; i < 3; i++) { const v = (p[b.b * 3 + i] - p[b.a * 3 + i]) * f; p[b.a * 3 + i] += v; p[b.b * 3 + i] -= v; } }
  }
  return { p, k: m, bonds: [...bonds.values()].map(b => ({ a: b.a, b: b.b, order: b.was + (b.is - b.was) * m })) };
}
export const ease = t => t * t * (3 - 2 * t);

/** A skeletal drawing of one molecule: the same sites as the model, laid out flat, with wedges at its stereocenters. `{ smiles, tilt: 120 }` turns one on the page. */
export function buildDrawing({ mols, shared = [], stack = false, tags = null }) {
  const atoms = []; const bonds = []; const pos = []; const wedges = []; let left = 0; const names = Object.keys(mols);
  const graph = mergeGraphs(Object.fromEntries(names.map(n => [n, molecule(mols[n]).g])));
  const each = names.map(name => {
    const m = molecule(mols[name]); const F = mols[name].fischer ? crossed(m.g, mols[name].fischer) : { ...flat(m.g) }; if (!F.cross) F.p = mols[name].ends ? stretched(m.g, F, m.p, mols[name].wind) : mols[name].wind ? pressed(F, m.p) : cornered(m.g, F); const t = (mols[name].tilt || 0) * Math.PI / 180;
    if (t) F.p = F.p.map((v, i) => (i % 3 === 0 ? v * Math.cos(t) - F.p[i + 1] * Math.sin(t) : i % 3 === 1 ? F.p[i - 1] * Math.sin(t) + v * Math.cos(t) : v));
    const xs = F.at.map((_, i) => F.p[i * 3]); const ys = F.at.map((_, i) => F.p[i * 3 + 1]); return { m, F, x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
  });
  const spots = stack ? cells(each.map(e => [e.x[1] - e.x[0], e.y[1] - e.y[0]]), stack, tags ? 2.1 : 1.6) : null; let base = 0;
  each.forEach(({ m, F, x, y }, i) => {
    const off = stack ? spots[i][0] - (x[0] + x[1]) / 2 : left - x[0]; const drop = stack ? spots[i][1] - y[1] : 0;
    F.at.forEach((n, k) => { atoms.push(n + base); pos.push([F.p[k * 3] + off, F.p[k * 3 + 1] + drop]); });
    for (const b of F.graph.bonds) bonds.push({ a: F.at[b.a] + base, b: F.at[b.b] + base, order: b.order });
    if (!F.cross) for (const w of wedgesOf(m.g, F, mols[names[i]].ends)) wedges.push({ a: w.a + base, b: w.b + base, up: w.up });
    left += x[1] - x[0] + 1.9; base += m.g.atoms.length;
  });
  const mid = [0, 1].map(d => { const v = pos.map(q => q[d]); return (Math.min(...v) + Math.max(...v)) / 2; });
  const place = new Map(atoms.map((n, i) => [n, [pos[i][0] - mid[0], pos[i][1] - mid[1], 0]]));
  return buildDrawing.from(graph, place, bonds, wedges, shared);
}
/**
 * A Fischer projection: `{ smiles, fischer: ['C1', 'C2', ...] }` with the chain from top to bottom. The chain runs up and down and points away, and
 * the groups left and right point toward you. Which side each group is on is worked out from the SMILES. Hydrogens on stereocenters are drawn.
 */
function crossed(g, chain) {
  const at = []; const p = []; const put = (n, x, y) => { at.push(n); p.push(x, y, 0); }; const line = chain.map(k => indexOf(g, k)); if (line.some(n => n < 0) || line.some((n, k) => k && !bondBetween(g, line[k - 1], n))) throw new Error('fischer: the chain is not one line of atoms');
  line.forEach((n, k) => {
    const y = -k; put(n, 0, y); const rest = neighbours(g, n).filter(j => !line.includes(j)); const heavy = rest.filter(j => g.atoms[j].el !== 'H'); const end = k === 0 ? 1 : k === line.length - 1 ? -1 : 0;
    if (end) { if (heavy.length === 1 && bondBetween(g, n, heavy[0]).order === 1) put(heavy[0], 0, y + end); else heavy.sort((a, b) => bondBetween(g, n, b).order - bondBetween(g, n, a).order).forEach((j, i) => put(j, i ? -0.87 : 0.87, y + end * 0.5)); return; }
    if (!g.atoms[n].chir) { heavy.forEach((j, i) => put(j, i ? -1 : 1, y)); return; }
    const [x, h] = [heavy[0], rest.find(j => j !== heavy[0])]; const spot = j => (j === line[k - 1] ? [0, 1, -1] : j === line[k + 1] ? [0, -1, -1] : [j === x ? 1 : -1, 0, 1]); const [a, b, c, d] = g.atoms[n].order.map(spot);
    const s = (dot(sub(a, d), cross(sub(b, d), sub(c, d))) > 0) === (g.atoms[n].chir === '@') ? 1 : -1; put(x, s, y); put(h, -s, y);
  });
  const to = new Map(at.map((n, i) => [n, i])); if (g.atoms.some((A, n) => A.el !== 'H' && !to.has(n))) throw new Error('fischer: a group of more than one atom stands beside the chain');
  return { cross: true, at, p: Float64Array.from(p), graph: { bonds: g.bonds.filter(b => to.has(b.a) && to.has(b.b)).map(b => ({ ...b, a: to.get(b.a), b: to.get(b.b) })) } };
}
/** The places of a wound chain (`chain.js`) as a drawing: its shape laid on the sheet, bonds about one unit long. */
function pressed(F, p) {
  const v = F.at.map(n => at(p, n)); const mid = [0, 1, 2].map(d => v.reduce((s, q) => s + q[d], 0) / v.length); let [yz, d] = [0, 0]; for (const q of v) { const [y, z] = [q[1] - mid[1], q[2] - mid[2]]; yz += 2 * y * z; d += y * y - z * z; }
  const t = Math.atan2(yz, d) / 2; return Float64Array.from(v.flatMap(q => [(q[0] - mid[0]) / 1.5, ((q[1] - mid[1]) * Math.cos(t) + (q[2] - mid[2]) * Math.sin(t)) / 1.5, 0]));
}
/** A wound chain with `ends`: the sheet is the plane of the chain itself, and each group beside it stands one bond length out, its wedge on it. */
function stretched(g, F, p, turns) {
  const line = new Set(turns.flatMap(t => t.slice(0, 4)).map(k => indexOf(g, k))); const on = F.at.map(n => line.has(n)); const q = pressed({ at: F.at.filter((_, i) => on[i]) }, p); const out = new Float64Array(F.at.length * 3); let j = 0;
  F.at.forEach((_, i) => { if (on[i]) { out.set(q.subarray(j * 3, j * 3 + 3), i * 3); j++; } });
  F.at.forEach((n, i) => { if (on[i]) return; const b = F.graph.bonds.find(k => k.a === i || k.b === i); const k = b.a === i ? b.b : b.a; const sum = [0, 0]; for (const e of F.graph.bonds) { const o = e.a === k ? e.b : e.b === k ? e.a : -1; if (o >= 0 && on[o]) { sum[0] += out[o * 3] - out[k * 3]; sum[1] += out[o * 3 + 1] - out[k * 3 + 1]; } } const L = Math.hypot(...sum) || 1; out.set([out[k * 3] - sum[0] / L, out[k * 3 + 1] - sum[1] / L, 0], i * 3); });
  return out;
}
/**
 * A bridge of one carbon settles exactly between its two neighbors, where a corner cannot be seen and the line reads as one bond. Any atom that
 * is not straight in the molecule is moved off such a line, to the emptier side.
 */
function cornered(g, F) {
  const p = Float64Array.from(F.p); const at = i => [p[i * 3], p[i * 3 + 1]];
  F.at.forEach((n, i) => {
    const mine = F.graph.bonds.filter(b => b.a === i || b.b === i); if (mine.length !== 2 || mine.some(b => b.order === 3) || mine.every(b => b.order === 2)) return;
    const [a, b] = mine.map(k => at(k.a === i ? k.b : k.a)); const c = at(i); const u = [a[0] - c[0], a[1] - c[1]]; const v = [b[0] - c[0], b[1] - c[1]];
    if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) > -0.94) return;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const side = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    const room = s => Math.min(...F.at.map((_, j) => (j === i ? Infinity : Math.hypot(at(j)[0] - c[0] - side[0] * s * 0.55, at(j)[1] - c[1] - side[1] * s * 0.55)))); const s = room(1) >= room(-1) ? 0.55 : -0.55;
    p[i * 3] += side[0] * s; p[i * 3 + 1] += side[1] * s;
  });
  return p;
}
/** A drawing from its parts: what `advance` uses to redraw one after its electrons have moved. */
buildDrawing.from = (graph, place, bonds, wedges, shared) => {
  const sites = [];
  for (const [n, q] of place) {
    sites.push({ id: graph.atoms[n].id, kind: 'atom', at: q, a: n });
    const pairs = Math.min(3, lonePairs(graph, n)); const one = graph.atoms[n].one || 0;
    if (pairs || one) flatLone(graph, place, bonds, n).forEach((d, k) => { const kind = k < pairs ? 'lp' : 'e'; sites.push({ id: `${graph.atoms[n].id}:${kind}`, kind, at: add(q, d, 0.36), a: n, dir: d, ...(kind === 'e' ? { one: true } : {}) }); });
  }
  for (const b of bonds) sites.push({ id: siteId(graph, { kind: 'bond', a: b.a, b: b.b }), kind: 'bond', at: add([0, 0, 0], add(place.get(b.a), place.get(b.b)), 0.5), a: b.a, b: b.b });
  return { graph, drawing: true, place, bonds, wedges, sites, shared, charges: partialCharges(graph, shared), lone: sites.filter(s => s.kind === 'lp' || s.kind === 'e') };
};

/** Lone-pair spots round a drawn atom, and last that of its single electron: the widest gaps between its bonds. */
function flatLone(g, place, bonds, n) {
  const q = place.get(n);
  const used = bonds.filter(b => b.a === n || b.b === n).map(b => { const o = place.get(b.a === n ? b.b : b.a); return Math.atan2(o[1] - q[1], o[0] - q[0]); });
  const out = []; const side = letterSide(g, place, bonds, n); if (side) used.push(side > 0 ? 0 : Math.PI);
  for (let k = 0; k < Math.min(3, lonePairs(g, n)) + (g.atoms[n].one || 0); k++) {
    let best = { d: -1, t: 0 };
    for (let j = 0; j < 24; j++) { const t = (j / 24) * 2 * Math.PI; const d = Math.min(7, ...used.map(u => Math.abs(Math.atan2(Math.sin(t - u), Math.cos(t - u))))); if (d > best.d + 1e-6) best = { d, t }; }
    used.push(best.t); out.push([Math.cos(best.t), Math.sin(best.t), 0]);
  }
  return out;
}

/** The solid and dashed wedge at each stereocenter, chosen so the flat drawing shows the mirror form the SMILES names. `ends` keeps them off a chain. */
function wedgesOf(g, F, ends = false) {
  const out = []; const to = new Map(F.at.map((n, i) => [n, i])); const taken = new Set();
  g.atoms.forEach((A, n) => {
    if (!A.chir || A.order.length !== 4 || !to.has(n)) return;
    const drawn = A.order.filter(k => to.has(k));
    const inRing = k => { const b = bondBetween(g, n, k); if (!b) return false; const seen = new Set([n]); const stack = neighbours(g, n).filter(j => j !== k); while (stack.length) { const j = stack.pop(); if (j === k) return true; if (seen.has(j)) continue; seen.add(j); stack.push(...neighbours(g, j).filter(i => !seen.has(i))); } return false; };
    const score = k => (inRing(k) ? 10 : 0) + (g.atoms[k].chir ? 5 : 0) + neighbours(g, k).length + (taken.has(k) ? 20 : 0) + (ends && neighbours(g, k).filter(j => g.atoms[j].el !== 'H').length > 1 ? 1 : 0);
    const pick = [...drawn].sort((x, y) => score(x) - score(y))[0];
    const spot = (k, up) => { if (!to.has(k)) return [0, 0, drawn.length === 3 ? (up ? -1 : 1) : 0]; const i = to.get(k); const c = to.get(n); return [F.p[i * 3] - F.p[c * 3], F.p[i * 3 + 1] - F.p[c * 3 + 1], k === pick ? (up ? 1 : -1) : 0]; };
    const [a, b, c, d] = A.order.map(k => spot(k, true));
    const V = dot(sub(a, d), cross(sub(b, d), sub(c, d)));
    taken.add(pick);
    out.push({ a: n, b: pick, up: (V > 0) === (A.chir === '@') });
  });
  return out;
}

/**
 * chamber/chem.js — Molecules as graphs, and what curved arrows do to them. Pure: no THREE, no DOM.
 *
 * A stage names its molecules in SMILES ('CBr', '[OH-]', 'CC(=O)OC'). Everything else about them is worked out here: hydrogens, lone
 * pairs, formal charges, how unevenly each bond's electrons are shared, and the molecule an arrow turns them into. So a drawing, a charge
 * map and an animation can never disagree with the structure or with each other.
 *
 * GRAPH      { atoms: [{ id, el, q, chir?, order? }], bonds: [{ a, b, order, dir? }] }, a and b being places in `atoms`.
 * ATOM IDS   heavy atoms count up per element in the order the SMILES writes them (C1, C2, O1); a hydrogen is named for its atom (C1h1).
 *            In a scene with several molecules an id carries its molecule's name: 'nu.O1'.
 * SITE IDS   what an arrow or a pick can touch: an atom 'nu.O1', its lone pairs 'nu.O1:lp', a bond 'sub.C1-sub.Br1' (either order).
 * ARROW      { from, to, via? }: `from` a lone pair or a bond, `to` an atom or a bond. `via` says which end of a bond keeps the pair when a
 *            bond's electrons go to an atom outside it (which carbon of C=C takes the hydrogen).
 */

/** en: Pauling electronegativity. outer: outer electrons. pairs: the most electron pairs it holds. r: covalent radius (angstrom). */
export const ELEMENTS = Object.freeze({
  /** Where a piece is cut from its molecule: `*` in SMILES. For drawings in text only; `verify:chamber` keeps it off the glass. */
  R: { name: 'the rest of the molecule', en: 2.55, outer: 1, pairs: 1, bonds: 1, r: 0.76 },
  H: { name: 'hydrogen', en: 2.20, outer: 1, pairs: 1, bonds: 1, r: 0.31 },
  /** Deuterium, the hydrogen of mass 2: `[D]` in SMILES. */
  D: { name: 'deuterium', en: 2.20, outer: 1, pairs: 1, bonds: 1, r: 0.31 },
  Li: { name: 'lithium', en: 0.98, outer: 1, pairs: 4, bonds: 1, r: 1.28 },
  B: { name: 'boron', en: 2.04, outer: 3, pairs: 4, bonds: 3, r: 0.84 },
  C: { name: 'carbon', en: 2.55, outer: 4, pairs: 4, bonds: 4, r: 0.76 },
  N: { name: 'nitrogen', en: 3.04, outer: 5, pairs: 4, bonds: 3, r: 0.71 },
  O: { name: 'oxygen', en: 3.44, outer: 6, pairs: 4, bonds: 2, r: 0.66 },
  F: { name: 'fluorine', en: 3.98, outer: 7, pairs: 4, bonds: 1, r: 0.60 },
  Na: { name: 'sodium', en: 0.93, outer: 1, pairs: 4, bonds: 1, r: 1.66 },
  Mg: { name: 'magnesium', en: 1.31, outer: 2, pairs: 4, bonds: 2, r: 1.41 },
  Al: { name: 'aluminum', en: 1.61, outer: 3, pairs: 4, bonds: 3, r: 1.21 },
  Si: { name: 'silicon', en: 1.90, outer: 4, pairs: 6, bonds: 4, r: 1.11 },
  P: { name: 'phosphorus', en: 2.19, outer: 5, pairs: 6, bonds: 3, r: 1.07 },
  S: { name: 'sulfur', en: 2.58, outer: 6, pairs: 6, bonds: 2, r: 1.05 },
  Cl: { name: 'chlorine', en: 3.16, outer: 7, pairs: 6, bonds: 1, r: 1.02 },
  K: { name: 'potassium', en: 0.82, outer: 1, pairs: 4, bonds: 1, r: 2.03 },
  Cr: { name: 'chromium', en: 1.66, outer: 6, pairs: 9, bonds: 6, r: 1.39 },
  Mn: { name: 'manganese', en: 1.55, outer: 7, pairs: 9, bonds: 7, r: 1.39 },
  Br: { name: 'bromine', en: 2.96, outer: 7, pairs: 6, bonds: 1, r: 1.20 },
  I: { name: 'iodine', en: 2.66, outer: 7, pairs: 6, bonds: 1, r: 1.39 }
});

/* ------------------------------------------------------------------ SMILES */

const BARE = /^(Cl|Br|B|C|N|O|P|S|F|I)/;
const BRACKET = /^\[(\d+)?([A-Z][a-z]?)(@{0,2})(H\d*)?([+-]\d*|[+]+|[-]+)?\]/;
const ORDER = { '-': 1, '=': 2, '#': 3 };

/**
 * Read a SMILES string into a graph with every hydrogen in it. Rings are written with alternating double bonds (`C1=CC=CC=C1`): lower-case
 * aromatic atoms are refused, because an arrow needs to know which bond holds the pair. '.' separates molecules.
 */
export function parseSmiles(smiles) {
  const atoms = []; const bonds = []; const counts = {};
  const stack = []; const rings = new Map();
  let prev = -1; let order = 0; let dir = null; let i = 0;
  const bad = why => { throw new Error(`SMILES "${smiles}": ${why} at ${i + 1}`); };
  const join = (a, b, o, d) => {
    bonds.push({ a, b, order: o || 1, ...(d ? { dir: d } : {}) });
    atoms[a].order.push(b); atoms[b].order.push(a);
  };
  const add = (el, q, h, chir) => {
    if (!ELEMENTS[el]) bad(`no element ${el}`);
    counts[el] = (counts[el] || 0) + 1;
    const n = atoms.length;
    atoms.push({ id: `${el}${counts[el]}`, el, q, h, chir: chir || null, order: [] });
    if (prev >= 0) join(prev, n, order, dir);
    // A hydrogen written inside the brackets counts as the next neighbour in the winding order.
    if (h) atoms[n].hAt = atoms[n].order.length;
    prev = n; order = 0; dir = null;
  };
  while (i < smiles.length) {
    const c = smiles[i]; const rest = smiles.slice(i);
    let m;
    if (c === '(') { stack.push(prev); i++; }
    else if (c === ')') { if (!stack.length) bad('a bracket closes that never opened'); prev = stack.pop(); i++; }
    else if (c === '.') { prev = -1; order = 0; i++; }
    else if (ORDER[c]) { order = ORDER[c]; i++; }
    else if (c === '*') { add('R', 0, 0); i++; }
    else if (c === '/' || c === '\\') { dir = c; i++; }
    else if (/\d/.test(c) || c === '%') {
      const key = c === '%' ? smiles.slice(i + 1, i + 3) : c; i += c === '%' ? 3 : 1;
      if (rings.has(key)) {
        const r = rings.get(key); rings.delete(key);
        const o = order || r.order || 1;
        bonds.push({ a: r.at, b: prev, order: o });
        atoms[r.at].order[r.slot] = prev; atoms[prev].order.push(r.at);
      } else {
        rings.set(key, { at: prev, order, slot: atoms[prev].order.length });
        atoms[prev].order.push(-1);
      }
      order = 0;
    } else if ((m = BRACKET.exec(rest))) {
      const sign = m[5] || '';
      const q = !sign ? 0 : /^[+-]\d+$/.test(sign) ? Number(sign) : (sign[0] === '+' ? 1 : -1) * sign.length;
      const h = m[4] ? (m[4].length > 1 ? Number(m[4].slice(1)) : 1) : 0;
      add(m[2], q, h, m[3]); i += m[0].length;
    } else if ((m = BARE.exec(rest))) { add(m[1], 0, -1); i += m[1].length; }
    else bad(/[a-z]/.test(c) ? `"${c}" is an aromatic atom; write the ring with double bonds` : `cannot read "${c}"`);
  }
  if (rings.size) bad('a ring never closes');
  if (stack.length) bad('a bracket never closes');

  // Hydrogens. A bare atom takes as many as its usual number of bonds leaves room for; a bracketed atom has the ones it states.
  const heavy = atoms.length;
  for (let n = 0; n < heavy; n++) {
    const A = atoms[n];
    const used = bonds.reduce((s, b) => s + (b.a === n || b.b === n ? b.order : 0), 0);
    const count = A.h === -1 ? Math.max(0, usualBonds(A.el, used) - used) : A.h;
    const ids = [];
    for (let k = 0; k < count; k++) {
      ids.push(atoms.length);
      atoms.push({ id: `${A.id}h${k + 1}`, el: 'H', q: 0, order: [n] });
      bonds.push({ a: n, b: ids[k], order: 1 });
    }
    A.order.splice(A.hAt ?? A.order.length, 0, ...ids);
    delete A.h; delete A.hAt;
  }
  const g = { atoms, bonds };
  const wrong = faultsOf(g);
  if (wrong.length) throw new Error(`SMILES "${smiles}": ${wrong[0]}`);
  return g;
}

/** The number of bonds a neutral atom usually makes: sulfur and phosphorus step up in twos (2, 4, 6 and 3, 5). */
function usualBonds(el, used) {
  let n = ELEMENTS[el].bonds;
  while ((el === 'S' || el === 'P') && n < used && n < 6) n += 2;
  return n;
}

/** Several named molecules as one graph, each atom's id carrying its molecule's name. */
export function mergeGraphs(named) {
  const atoms = []; const bonds = [];
  for (const [name, g] of Object.entries(named)) {
    const base = atoms.length;
    for (const A of g.atoms) atoms.push({ ...A, id: `${name}.${A.id}`, mol: name, order: A.order.map(k => k + base) });
    for (const b of g.bonds) bonds.push({ ...b, a: b.a + base, b: b.b + base });
  }
  return { atoms, bonds };
}

/* ------------------------------------------------------------------ reading a graph */

export const bondBetween = (g, a, b) => g.bonds.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)) || null;
export const neighbours = (g, n) => g.bonds.filter(b => b.a === n || b.b === n).map(b => (b.a === n ? b.b : b.a));
export const bondOrders = (g, n) => g.bonds.reduce((s, b) => s + (b.a === n || b.b === n ? b.order : 0), 0);
/** Lone pairs on an atom: the outer electrons it has left after its share of each bond. A half pair (a radical) is not supported. */
export function lonePairs(g, n) {
  const A = g.atoms[n];
  if (['Li', 'Na', 'K', 'Mg', 'Cr', 'Mn', 'Al'].includes(A.el)) return 0;
  return Math.max(0, Math.floor((ELEMENTS[A.el].outer - A.q - bondOrders(g, n)) / 2));
}
export const indexOf = (g, id) => g.atoms.findIndex(a => a.id === id);

/** Which connected piece each atom belongs to. */
export function pieces(g) {
  const at = new Array(g.atoms.length).fill(-1); let n = 0;
  for (let s = 0; s < at.length; s++) {
    if (at[s] !== -1) continue;
    const stack = [s]; at[s] = n;
    while (stack.length) for (const k of neighbours(g, stack.pop())) if (at[k] === -1) { at[k] = n; stack.push(k); }
    n++;
  }
  return { at, count: n };
}

/** What is chemically impossible about a graph, in words a student can read. Empty when nothing is. */
export function faultsOf(g) {
  const out = [];
  g.atoms.forEach((A, n) => {
    const E = ELEMENTS[A.el]; const used = bondOrders(g, n);
    const left = E.outer - A.q - used;
    const name = E.name;
    if (used > E.pairs || used + Math.max(0, Math.floor(left / 2)) > E.pairs) {
      out.push(A.el === 'H' || A.el === 'D' ? 'That leaves a hydrogen with two bonds. A hydrogen has room for one.' : `That leaves ${article(name)} ${name} with ${used + Math.max(0, Math.floor(left / 2))} electron pairs. It has room for ${E.pairs}.`);
    } else if (left < 0) out.push(`That uses electrons ${article(name)} ${name} does not have.`);
    else if (left % 2 && !['Cr', 'Mn', 'Mg', 'Al'].includes(A.el)) out.push(`That leaves ${article(name)} ${name} with an unpaired electron.`);
  });
  return out;
}
const article = w => (/^[aeiou]/.test(w) ? 'an' : 'a');
export const nameOf = (g, n) => ELEMENTS[g.atoms[n].el].name;

/* ------------------------------------------------------------------ sites */

/** A site id read into what it is, or null: { kind: 'atom' | 'lp' | 'bond', a, b? } with a and b places in `atoms`. */
export function siteOf(g, id) {
  if (typeof id !== 'string') return null;
  if (id.endsWith(':lp')) {
    const a = indexOf(g, id.slice(0, -3));
    return a >= 0 && lonePairs(g, a) > 0 ? { kind: 'lp', a } : null;
  }
  const whole = indexOf(g, id);
  if (whole >= 0) return { kind: 'atom', a: whole };
  const cut = id.indexOf('-');
  if (cut < 0) return null;
  const a = indexOf(g, id.slice(0, cut)); const b = indexOf(g, id.slice(cut + 1));
  return a >= 0 && b >= 0 && bondBetween(g, a, b) ? { kind: 'bond', a: Math.min(a, b), b: Math.max(a, b) } : null;
}
/** The one way a site's id is written, so two spellings of a bond compare equal. */
export function siteId(g, s) {
  if (!s) return null;
  const id = n => g.atoms[n].id;
  return s.kind === 'atom' ? id(s.a) : s.kind === 'lp' ? `${id(s.a)}:lp` : `${id(Math.min(s.a, s.b))}-${id(Math.max(s.a, s.b))}`;
}
export const sameSite = (g, x, y) => siteId(g, siteOf(g, x)) !== null && siteId(g, siteOf(g, x)) === siteId(g, siteOf(g, y));

/* ------------------------------------------------------------------ arrows */

/**
 * Move the pairs the arrows show, all in one step.
 * @returns {{ graph } | { error: string }} the new graph, or what an arrow says that cannot happen.
 */
export function applyArrows(g, arrows) {
  const next = { atoms: g.atoms.map(A => ({ ...A, order: [...A.order] })), bonds: g.bonds.map(b => ({ ...b })) };
  const q = (n, d) => { next.atoms[n].q += d; };
  const change = (a, b, d) => {
    let k = bondBetween(next, a, b);
    if (!k) { k = { a: Math.min(a, b), b: Math.max(a, b), order: 0 }; next.bonds.push(k); }
    k.order += d;
  };
  const spent = new Map();
  for (const w of arrows) {
    const s = siteOf(g, w.from); const t = siteOf(g, w.to);
    if (!s || !t) return { error: 'An arrow needs a pair to start from and a place to end.' };
    if (s.kind === 'atom') return { error: `An arrow starts at an electron pair: a lone pair or a bond. That ${nameOf(g, s.a)} is an atom, not a pair.` };
    if (t.kind === 'lp') return { error: 'An arrow ends at an atom or a bond, where the pair is going. It cannot end on another pair.' };
    const key = siteId(g, s);
    const has = s.kind === 'lp' ? lonePairs(g, s.a) : bondBetween(g, s.a, s.b).order;
    spent.set(key, (spent.get(key) || 0) + 1);
    if (spent.get(key) > has) return { error: 'Two arrows start from the same electron pair. One pair moves once.' };
    if (s.kind === 'lp') {
      if (t.kind === 'atom') {
        if (t.a === s.a) return { error: 'That arrow ends on the atom it started from, so nothing moves.' };
        change(s.a, t.a, 1); q(s.a, 1); q(t.a, -1);
      } else {
        if (t.a !== s.a && t.b !== s.a) return { error: 'A lone pair can become part of a bond only if its own atom is at one end of it.' };
        const other = t.a === s.a ? t.b : t.a;
        change(s.a, other, 1); q(s.a, 1); q(other, -1);
      }
    } else {
      change(s.a, s.b, -1);
      if (t.kind === 'atom') {
        if (t.a === s.a || t.a === s.b) { q(t.a, -1); q(t.a === s.a ? s.b : s.a, 1); } else {
          const keep = w.via ? indexOf(g, w.via) : nearerEnd(g, s, t.a);
          if (keep !== s.a && keep !== s.b) return { error: 'That pair has to stay with one end of its bond.' };
          change(keep, t.a, 1); q(keep === s.a ? s.b : s.a, 1); q(t.a, -1);
        }
      } else {
        const shared = [s.a, s.b].find(n => n === t.a || n === t.b);
        if (shared === undefined) return { error: 'A pair can move to the next bond along, not to one that shares no atom with it.' };
        if (siteId(g, s) === siteId(g, t)) return { error: 'That arrow ends on the bond it started from, so nothing moves.' };
        const lost = s.a === shared ? s.b : s.a; const gained = t.a === shared ? t.b : t.a;
        change(shared, gained, 1); q(lost, 1); q(gained, -1);
      }
    }
  }
  next.bonds = next.bonds.filter(b => b.order > 0);
  for (const b of next.bonds) delete b.dir;
  next.atoms.forEach((A, n) => { A.order = neighbours(next, n); });
  const wrong = faultsOf(next);
  return wrong.length ? { error: wrong[0], graph: next } : { graph: next };
}
/** With no `via`, the end of a double bond that takes the new atom is the one with more hydrogens (its partner takes the charge). */
function nearerEnd(g, s, target) {
  const h = n => neighbours(g, n).filter(k => g.atoms[k].el === 'H' && k !== target).length;
  return h(s.a) >= h(s.b) ? s.a : s.b;
}

/* ------------------------------------------------------------------ same by symmetry */

/**
 * Sort a graph's atoms into classes that a symmetry could swap, with some of it marked. Each arrow or picked site is a node of its own tied
 * to what it touches, then every node is refined by its neighbours until the classes settle. Returns one class name per atom, then per mark.
 */
function classesOf(g, { arrows = [], sites = [], ordered = false } = {}) {
  const n = g.atoms.length;
  const label = g.atoms.map((A, k) => `${A.el}${A.q}|${lonePairs(g, k)}`);
  const links = g.atoms.map(() => []);
  for (const b of g.bonds) { links[b.a].push([b.b, `b${b.order}`]); links[b.b].push([b.a, `b${b.order}`]); }
  const tie = (node, k, how) => { links[node].push([k, how]); links[k].push([node, `${how}'`]); };
  const mark = (text, parts) => {
    const node = label.length; label.push(text); links.push([]);
    for (const [s, how] of parts) { if (!s) continue; tie(node, s.a, how + s.kind); if (s.kind === 'bond') tie(node, s.b, how + s.kind); }
  };
  for (const w of arrows) mark('arrow', [[siteOf(g, w.from), 'from'], [siteOf(g, w.to), 'to']]);
  sites.forEach((id, k) => mark(ordered ? `site${k}` : 'site', [[siteOf(g, id), 'at']]));
  let cls = label.map(hash);
  for (let round = 0; round < Math.min(24, n + 2); round++) {
    cls = cls.map((c, k) => hash(`${c}(${links[k].map(([j, how]) => `${how}:${cls[j]}`).sort().join(',')})`));
  }
  return cls;
}
/**
 * A fingerprint of a graph with some of it marked. Two markings that a symmetry of the molecule carries into each other (any of a methyl
 * group's three hydrogens) give the same one; markings that differ in a way the bonds can see do not.
 */
export const fingerprint = (g, marks) => classesOf(g, marks).sort().join('.');

/** The symmetry of `g` that carries one marking onto another: `perm[n]` is where atom n goes. Null when there is none. */
export function symmetryBetween(g, x, y) {
  const n = g.atoms.length; const cx = classesOf(g, x); const cy = classesOf(g, y); const perm = new Array(n).fill(-1); const used = new Array(n).fill(false);
  const nb = g.atoms.map((_, k) => neighbours(g, k)); const order = []; const seen = new Set();
  for (let s = 0; s < n; s++) { if (seen.has(s)) continue; const q = [s]; seen.add(s); while (q.length) { const k = q.shift(); order.push(k); for (const j of nb[k]) if (!seen.has(j)) { seen.add(j); q.push(j); } } }
  let left = 20000;
  const go = i => {
    if (i === n) return true; if (left-- < 0) return false;
    const a = order[i]; const tries = [a, ...g.atoms.map((_, k) => k).filter(k => k !== a)];
    for (const b of tries) {
      if (used[b] || cx[a] !== cy[b]) continue;
      if (nb[a].some(j => perm[j] >= 0 && bondBetween(g, a, j).order !== bondBetween(g, b, perm[j])?.order)) continue;
      perm[a] = b; used[b] = true; if (go(i + 1)) return true; perm[a] = -1; used[b] = false;
    }
    return false;
  };
  return go(0) ? perm : null;
}
function hash(s) {
  let a = 2166136261; let b = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
/** Are two molecules the same molecule? (Mirror forms count as the same; compare `chir` signs for that.) */
export const sameMolecule = (x, y) => x.atoms.length === y.atoms.length && fingerprint(x) === fingerprint(y);

/* ------------------------------------------------------------------ uneven sharing */

/**
 * How electron-rich (negative) or electron-poor (positive) each atom is drawn: its formal charge, plus the pull of each neighbour's
 * electronegativity along each bond, passed on at a third of its strength to the atoms beyond. A drawing rule for the charge map, not a
 * measurement. `shared` lists groups of atoms that split one charge between them (a carboxylate's two oxygens).
 */
export function partialCharges(g, shared = []) {
  const own = g.atoms.map(A => A.q * 0.9);
  const pull = g.atoms.map(() => 0);
  for (const b of g.bonds) {
    const d = 0.22 * (ELEMENTS[g.atoms[b.b].el].en - ELEMENTS[g.atoms[b.a].el].en) * (b.order === 1 ? 1 : b.order === 2 ? 1.6 : 2);
    pull[b.a] += d; pull[b.b] -= d;
  }
  const out = own.map((q, n) => q + pull[n] + 0.33 * neighbours(g, n).reduce((s, k) => s + Math.max(-0.4, Math.min(0.4, pull[k] + own[k])), 0) * 0.5);
  for (const group of shared) {
    const at = group.map(id => indexOf(g, id)).filter(k => k >= 0);
    const mean = at.reduce((s, k) => s + out[k], 0) / Math.max(1, at.length);
    for (const k of at) out[k] = mean;
  }
  return out;
}

/** Molecular formula in LaTeX (`\ce{C2H6O}`): carbon, hydrogen, then the rest by letter. */
export function formulaTex(g) {
  const n = {};
  for (const A of g.atoms) n[A.el] = (n[A.el] || 0) + 1;
  const keys = Object.keys(n).sort((a, b) => (n.C ? rank(a) - rank(b) : 0) || (a < b ? -1 : 1));
  const q = g.atoms.reduce((s, A) => s + A.q, 0);
  return `\\ce{${keys.map(k => k + (n[k] > 1 ? n[k] : '')).join('')}${q ? `^{${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '-'}}` : ''}}`;
}
const rank = el => (el === 'C' ? 0 : el === 'H' ? 1 : 2);

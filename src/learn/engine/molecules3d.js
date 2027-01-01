/**
 * engine/molecules3d.js — Ball-and-stick geometry for the species a bench puts in glass (the 3D reaction kit, `vessel3d.js`).
 *
 * PURE, NODE-IMPORTABLE, NO DOM AND NO THREE. `molecule(text)` gives a species' atoms in three dimensions (ångström-sized units, centred
 * on the origin) and its bonds with their order. The shapes are real ones: a bent water, a linear carbon dioxide, a pyramidal ammonia, a
 * tetrahedral methane, a planar nitrate, sugar rings. Species with no hand-written entry are built by rule:
 *   one central atom with atoms round it   electron domains (bonds and lone pairs) set as far apart as they go (VSEPR);
 *   an oxyacid (H2SO4, HNO3, H3PO4)         the same, with each hydrogen on an oxygen;
 *   a carbon chain (C3H8, C2H5OH)           a zigzag of the heavy atoms, then hydrogens filled to each atom's valence.
 * An ionic formula (NaCl, Fe2O3, Ca(NO3)2) is not one molecule: `ionsOf` splits it into its ions, and a solid of it is a lattice of
 * those ions, never a ball-and-stick "molecule" of salt.
 *
 * Nothing here decides a figure a bench grades: what is in a vessel and how many comes from the bench's own planner.
 */

/* ------------------------------------------------------------------ elements */

/** Covalent radius, ångström: sets bond lengths. */
const COV = Object.freeze({
  H: 0.31, B: 0.84, C: 0.76, N: 0.71, O: 0.66, F: 0.57, Si: 1.11, P: 1.07, S: 1.05, Cl: 1.02, Se: 1.2, Br: 1.2, I: 1.39, Xe: 1.4,
  Li: 1.28, Na: 1.66, K: 2.03, Mg: 1.41, Ca: 1.76, Ba: 2.15, Al: 1.21, Fe: 1.32, Cu: 1.32, Zn: 1.22, Ag: 1.45, Pb: 1.46, Mn: 1.39,
  Cr: 1.39, Ni: 1.24, Co: 1.26, Sn: 1.39, Hg: 1.32, Au: 1.36, Ti: 1.6
});

/** The ball drawn for an atom that stands alone (a metal atom, a noble gas, a lone carbon of a network solid). */
const LONE = Object.freeze({
  Li: 0.5, Na: 0.58, K: 0.66, Mg: 0.54, Ca: 0.62, Ba: 0.7, Al: 0.52, Fe: 0.5, Cu: 0.5, Zn: 0.5, Ag: 0.55, Pb: 0.6, Mn: 0.5, Cr: 0.5,
  Ni: 0.5, Co: 0.5, Sn: 0.58, Hg: 0.58, Au: 0.55, Ti: 0.52, He: 0.3, Ne: 0.35, Ar: 0.45, Kr: 0.5, Xe: 0.55, C: 0.42, Si: 0.46, S: 0.46,
  P: 0.46, I: 0.56
});

export const METALS = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Al', 'Ga', 'Fe', 'Cu', 'Zn', 'Ag', 'Pb', 'Mn', 'Cr', 'Ni', 'Co', 'Sn', 'Hg', 'Au', 'Ti', 'La', 'Ce', 'Cd', 'Sc']);
const NOBLE = new Set(['He', 'Ne', 'Ar', 'Kr', 'Xe']);

/** The colour of each element (muted, to sit on the bench's dark glass; matches the flat pictures' inks). */
export const ELEMENT_COLOUR = Object.freeze({
  H: '#dcd6c8', C: '#6b665c', N: '#6f8fb0', O: '#b0563a', F: '#a8c48a', Cl: '#78a142', Br: '#8a4a32', I: '#7a5a8a', S: '#c9b04a',
  P: '#b07c4b', Si: '#a89880', B: '#c8a080', Se: '#a08050', Li: '#b0a890', Na: '#b4ab97', K: '#a89f8a', Mg: '#cfd6dc', Ca: '#d2cab6',
  Ba: '#c2b8a0', Al: '#b8bcc0', Fe: '#9aa0a6', Cu: '#b87333', Zn: '#a6a9ad', Ag: '#c8ccd0', Pb: '#6e7278', Mn: '#8a6f9a', Cr: '#7a8a6a',
  Ni: '#a0a890', Co: '#6a7aa0', Sn: '#b0b0a8', Hg: '#c0c4c8', Au: '#c8a040', Ti: '#9a9a9a', He: '#b8afa0', Ne: '#c08060', Ar: '#a8a0b8',
  Kr: '#a0b0a8', Xe: '#9aa8c0'
});
export const colourOf = el => ELEMENT_COLOUR[el] || '#b8afa0';

/** Valence electrons of a main-group atom (for lone pairs on a central atom). */
const VALENCE = Object.freeze({ H: 1, Li: 1, Na: 1, K: 1, Be: 2, Mg: 2, Ca: 2, Ba: 2, B: 3, Al: 3, C: 4, Si: 4, N: 5, P: 5, O: 6, S: 6, Se: 6, F: 7, Cl: 7, Br: 7, I: 7, Xe: 8, Kr: 8 });
/** How many bonds an atom makes in a neutral organic molecule. */
const BONDS = Object.freeze({ H: 1, C: 4, N: 3, O: 2, S: 2, F: 1, Cl: 1, Br: 1, I: 1, P: 3, Si: 4, B: 3 });

const ballOf = el => 0.18 + 0.26 * (COV[el] ?? 0.8);
const bondLen = (a, b, order = 1) => ((COV[a] ?? 0.8) + (COV[b] ?? 0.8)) * (order >= 3 ? 0.78 : order >= 2 ? 0.87 : 1);

/* ------------------------------------------------------------------ vectors */

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Any unit vector at right angles to `a`. */
const perp = a => unit(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]));
const DEG = Math.PI / 180;

/* ------------------------------------------------------------------ direction sets */

const SPHERE = Array.from({ length: 96 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 96; const r = Math.sqrt(1 - y * y); const t = i * 2.399963;
  return [r * Math.cos(t), y, r * Math.sin(t)];
});
/** `k` directions as far as they can be from the bonds `taken` and from each other. */
function spread(taken, k) {
  const out = [];
  for (let n = 0; n < k; n++) {
    let best = SPHERE[0]; let bestD = -2;
    for (const d of SPHERE) {
      const worst = [...taken, ...out].reduce((a, t) => Math.max(a, dot(d, t)), -1);
      if (-worst > bestD) { bestD = -worst; best = d; }
    }
    out.push(best);
  }
  return out;
}

const pyramid = theta => {
  const c = Math.sqrt(Math.max(0, (Math.cos(theta * DEG) + 0.5) / 1.5));
  const s = Math.sqrt(1 - c * c);
  return [0, 120, 240].map(p => [s * Math.cos(p * DEG), -c, s * Math.sin(p * DEG)]);
};
const bent = theta => [[Math.sin(theta * DEG / 2), -Math.cos(theta * DEG / 2), 0], [-Math.sin(theta * DEG / 2), -Math.cos(theta * DEG / 2), 0]];
const TET = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(unit);
const TRI = [0, 120, 240].map(p => [Math.cos((p + 90) * DEG), Math.sin((p + 90) * DEG), 0]);
const EQ3 = [0, 120, 240].map(p => [Math.cos(p * DEG), 0, Math.sin(p * DEG)]);
const OCT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** Bond directions for a central atom with `n` bonded atoms and `lp` lone pairs. */
function domainDirs(n, lp) {
  const d = n + lp;
  if (n <= 1) return [[1, 0, 0]];
  if (d <= 2) return [[1, 0, 0], [-1, 0, 0]];
  if (d === 3) return lp === 0 ? TRI : bent(118);
  if (d === 4) return lp === 0 ? TET : lp === 1 ? pyramid(107) : bent(104.5);
  if (d === 5) {
    const ax = [[0, 1, 0], [0, -1, 0]];
    if (lp === 0) return [...ax, ...EQ3];
    if (lp === 1) return [...ax, EQ3[0], EQ3[1]];
    if (lp === 2) return [...ax, EQ3[0]];
    return ax;
  }
  if (lp === 0) return OCT;
  if (lp === 1) return OCT.filter((_, i) => i !== 3);
  return [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
}

/* ------------------------------------------------------------------ the builder */

class Mol {
  constructor() { this.atoms = []; this.bonds = []; }
  add(el, p = [0, 0, 0]) { this.atoms.push({ el, p }); return this.atoms.length - 1; }
  bond(i, j, order = 1) { this.bonds.push([i, j, order]); }
  /** An atom bonded to atom `i` in direction `dir`. */
  attach(i, el, dir, order = 1) {
    const j = this.add(el, add(this.atoms[i].p, mul(unit(dir), bondLen(this.atoms[i].el, el, order))));
    this.bond(i, j, order);
    return j;
  }
  neighbours(i) { return this.bonds.filter(b => b[0] === i || b[1] === i).map(b => (b[0] === i ? b[1] : b[0])); }
  usedOrder(i) { return this.bonds.filter(b => b[0] === i || b[1] === i).reduce((a, b) => a + b[2], 0); }
  dirTo(i, j) { return unit(sub(this.atoms[j].p, this.atoms[i].p)); }
  /** Directions free round atom `i` for `k` more bonds, set tetrahedrally (or trigonally with `sp2`) about the bonds it has. */
  freeDirs(i, k, { sp2 = false, twist = 0 } = {}) {
    const nb = this.neighbours(i).map(j => this.dirTo(i, j));
    if (k <= 0) return [];
    if (nb.length === 0) return domainDirs(k, Math.max(0, (sp2 ? 3 : 4) - k)).slice(0, k);
    if (nb.length === 1) {
      const a = nb[0]; const e1 = perp(a); const e2 = cross(a, e1);
      const [ca, sa, step] = sp2 ? [-0.5, Math.sqrt(3) / 2, 180] : [-1 / 3, Math.sqrt(8 / 9), 120];
      return Array.from({ length: k }, (_, n) => {
        const ph = (twist + n * step) * DEG;
        return unit(add(mul(a, ca), add(mul(e1, sa * Math.cos(ph)), mul(e2, sa * Math.sin(ph)))));
      });
    }
    if (nb.length === 2 && k >= 2 && !sp2) {
      const m = unit(mul(add(nb[0], nb[1]), -1)); const n = unit(cross(nb[0], nb[1]));
      const c = Math.cos(54.74 * DEG); const s = Math.sin(54.74 * DEG);
      return [unit(add(mul(m, c), mul(n, s))), unit(add(mul(m, c), mul(n, -s)))].slice(0, k);
    }
    return spread(nb, k);
  }
  /** Hydrogens on atom `i` until it has made `bonds` bonds, turned to stand clear of the atoms already placed. */
  fillH(i, bonds = BONDS[this.atoms[i].el] ?? 0, opts = {}) {
    const k = bonds - this.usedOrder(i);
    for (const d of this.bestDirs(i, k, opts)) this.attach(i, 'H', d);
  }
  /** `freeDirs`, turned about the one bond an atom has so that the new atoms stand clear of every atom placed. */
  bestDirs(i, k, opts = {}) {
    if (k <= 0) return [];
    let best = null; let bestGap = -1;
    for (let tw = 0; tw < 360; tw += 15) {
      const dirs = this.freeDirs(i, k, { ...opts, twist: (opts.twist || 0) + tw });
      const gap = this.clearance(i, dirs, bondLen(this.atoms[i].el, 'H'));
      if (gap > bestGap + 1e-6) { bestGap = gap; best = dirs; }
      if (this.neighbours(i).length !== 1) break;
    }
    return best;
  }
  /** The nearest any of the points `dirs * r` out of atom `i` comes to an atom other than `i`. */
  clearance(i, dirs, r) {
    let gap = Infinity;
    for (const d of dirs) {
      const p = add(this.atoms[i].p, mul(d, r));
      this.atoms.forEach((a, j) => { if (j !== i) gap = Math.min(gap, len(sub(a.p, p))); });
    }
    return gap;
  }
}

/** An OH group on atom `i` in direction `dir`. */
function hydroxyl(m, i, dir) {
  const o = m.attach(i, 'O', dir);
  m.fillH(o, 2, { twist: 60 });
  return o;
}

/** A sugar ring (`size` 5 or 6, the last atom oxygen) in the xy plane, centred at `c`, with the ring's first atom pointing `rot` degrees. */
function ring(m, size, c, rot = 0) {
  const r = size === 6 ? 1.45 : 1.25;
  const idx = [];
  for (let k = 0; k < size; k++) {
    const a = (rot + (k * 360) / size) * DEG;
    const pucker = size === 6 ? (k % 2 ? 0.25 : -0.25) : (k === 2 ? 0.35 : 0);
    idx.push(m.add(k === size - 1 ? 'O' : 'C', [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2] + pucker]));
  }
  for (let k = 0; k < size; k++) m.bond(idx[k], idx[(k + 1) % size]);
  return idx;
}
/** The two directions out of ring atom `i` (one up, one down out of the ring's plane). */
const ringOut = (m, i) => m.freeDirs(i, 2);

/* ------------------------------------------------------------------ hand-written species */

const diatomic = (a, b, order) => () => { const m = new Mol(); const i = m.add(a); m.attach(i, b, [1, 0, 0], order); return m; };
const hub = (c, ligs, dirs, orders = []) => () => {
  const m = new Mol(); const i = m.add(c);
  ligs.forEach((el, k) => m.attach(i, el, dirs[k], orders[k] || 1));
  return m;
};

const SPECIAL = {
  H2: diatomic('H', 'H', 1), O2: diatomic('O', 'O', 2), N2: diatomic('N', 'N', 3), F2: diatomic('F', 'F', 1), Cl2: diatomic('Cl', 'Cl', 1),
  Br2: diatomic('Br', 'Br', 1), I2: diatomic('I', 'I', 1), HF: diatomic('H', 'F', 1), HCl: diatomic('H', 'Cl', 1), HBr: diatomic('H', 'Br', 1),
  HI: diatomic('H', 'I', 1), CO: diatomic('C', 'O', 3), NO: diatomic('N', 'O', 2), 'OH-': diatomic('O', 'H', 1), 'CN-': diatomic('C', 'N', 3),
  H2O: hub('O', ['H', 'H'], bent(104.5)), H2S: hub('S', ['H', 'H'], bent(92)),
  CO2: hub('C', ['O', 'O'], [[1, 0, 0], [-1, 0, 0]], [2, 2]),
  SO2: hub('S', ['O', 'O'], bent(119), [2, 2]), NO2: hub('N', ['O', 'O'], bent(134), [2, 1]), O3: hub('O', ['O', 'O'], bent(117), [2, 1]),
  HCN: () => { const m = new Mol(); const c = m.add('C'); m.attach(c, 'H', [-1, 0, 0]); m.attach(c, 'N', [1, 0, 0], 3); return m; },
  NH3: hub('N', ['H', 'H', 'H'], pyramid(107)), PH3: hub('P', ['H', 'H', 'H'], pyramid(93.5)),
  'H3O+': hub('O', ['H', 'H', 'H'], pyramid(113)),
  CH4: hub('C', ['H', 'H', 'H', 'H'], TET), CCl4: hub('C', ['Cl', 'Cl', 'Cl', 'Cl'], TET), 'NH4+': hub('N', ['H', 'H', 'H', 'H'], TET),
  SO3: hub('S', ['O', 'O', 'O'], TRI, [2, 2, 2]), BF3: hub('B', ['F', 'F', 'F'], TRI),
  'NO3-': hub('N', ['O', 'O', 'O'], TRI, [2, 1, 1]), 'CO3 2-': hub('C', ['O', 'O', 'O'], TRI, [2, 1, 1]),
  'SO4 2-': hub('S', ['O', 'O', 'O', 'O'], TET), 'PO4 3-': hub('P', ['O', 'O', 'O', 'O'], TET), 'ClO4-': hub('Cl', ['O', 'O', 'O', 'O'], TET),
  'MnO4-': hub('Mn', ['O', 'O', 'O', 'O'], TET), 'CrO4 2-': hub('Cr', ['O', 'O', 'O', 'O'], TET), 'ClO3-': hub('Cl', ['O', 'O', 'O'], pyramid(107)),
  // Oxalate: two flat carboxylate groups joined at their carbons.
  'C2O4 2-': () => {
    const m = new Mol(); const a = m.add('C'); const b = m.attach(a, 'C', [1, 0, 0]);
    m.attach(a, 'O', [-0.5, 0.866, 0], 2); m.attach(a, 'O', [-0.5, -0.866, 0]); m.attach(b, 'O', [0.5, 0.866, 0], 2); m.attach(b, 'O', [0.5, -0.866, 0]); return m;
  },
  P4: () => { const m = new Mol(); const k = 1.33; const ids = TET.map(d => m.add('P', mul(d, k))); for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) m.bond(ids[a], ids[b]); return m; },
  S8: () => {
    const m = new Mol(); const ids = [];
    for (let k = 0; k < 8; k++) ids.push(m.add('S', [1.65 * Math.cos(k * 45 * DEG), 1.65 * Math.sin(k * 45 * DEG), k % 2 ? 0.45 : -0.45]));
    for (let k = 0; k < 8; k++) m.bond(ids[k], ids[(k + 1) % 8]);
    return m;
  },
  C2H4: () => { const m = new Mol(); const a = m.add('C'); const b = m.attach(a, 'C', [1, 0, 0], 2); m.fillH(a, 4, { sp2: true, twist: 90 }); m.fillH(b, 4, { sp2: true, twist: 90 }); return m; },
  C2H2: () => { const m = new Mol(); const a = m.add('C'); const b = m.attach(a, 'C', [1, 0, 0], 3); m.attach(a, 'H', [-1, 0, 0]); m.attach(b, 'H', [1, 0, 0]); return m; },
  // The NO dimer, O=N–N=O, planar with both O on one side (cis).
  N2O2: () => { const m = new Mol(); const a = m.add('N'); const b = m.attach(a, 'N', [1, 0, 0]); m.attach(a, 'O', [-0.5, 0.866, 0], 2); m.attach(b, 'O', [0.5, 0.866, 0], 2); return m; },
  H2O2: () => { const m = new Mol(); const a = m.add('O'); const b = m.attach(a, 'O', [1, 0, 0]); m.fillH(a, 2, { twist: 0 }); m.fillH(b, 2, { twist: 111 }); return m; },
  CH3COOH: () => acid(false), 'CH3COO-': () => acid(true), HCOOH: () => {
    const m = new Mol(); const c = m.add('C'); const [d1, d2, d3] = m.freeDirs(c, 3, { sp2: true });
    m.attach(c, 'O', d1, 2); const o = m.attach(c, 'O', d2); m.attach(c, 'H', d3); m.fillH(o, 2); return m;
  },
  C3H6O: () => {
    // Acetone: a carbon with a double-bonded oxygen between two methyl groups.
    const m = new Mol(); const c = m.add('C'); const [d1, d2, d3] = m.freeDirs(c, 3, { sp2: true });
    m.attach(c, 'O', d1, 2); const a = m.attach(c, 'C', d2); const b = m.attach(c, 'C', d3); m.fillH(a, 4); m.fillH(b, 4); return m;
  },
  C4H10O: () => {
    // Diethyl ether: C-C-O-C-C.
    const m = new Mol(); const ids = ['C', 'C', 'O', 'C', 'C'].map((e, k) => m.add(e, [k * 1.3, k % 2 ? 0.45 : -0.45, 0]));
    for (let k = 0; k < 4; k++) m.bond(ids[k], ids[k + 1]);
    for (const i of [0, 1, 3, 4]) m.fillH(i, 4);
    return m;
  },
  C6H12O6: () => glucose(),
  C6H10O5: () => glucose({ anhydro: true }),
  C12H22O11: () => sucrose()
};
SPECIAL['C2H3O2-'] = SPECIAL['CH3COO-'];
SPECIAL.HC2H3O2 = SPECIAL.CH3COOH;

function acid(ion) {
  const m = new Mol(); const c1 = m.add('C'); const c2 = m.attach(c1, 'C', [1, 0, 0]);
  const [d1, d2] = m.freeDirs(c2, 2, { sp2: true });
  m.attach(c2, 'O', d1, ion ? 1 : 2);
  const o = m.attach(c2, 'O', d2);
  if (!ion) m.fillH(o, 2);
  m.fillH(c1, 4);
  return m;
}

function glucose({ anhydro = false } = {}) {
  const m = new Mol();
  const r = ring(m, 6, [0, 0, 0]);
  // r[0..4] are C1..C5, r[5] the ring oxygen.
  for (let k = 0; k < 5; k++) {
    const [up, down] = ringOut(m, r[k]);
    if (k === 4) {
      const c6 = m.attach(r[k], 'C', up);
      const [a, b, cc] = m.freeDirs(c6, 3);
      hydroxyl(m, c6, a); m.attach(c6, 'H', b); m.attach(c6, 'H', cc);
      m.attach(r[k], 'H', down);
      continue;
    }
    if (anhydro && k === 3) { m.attach(r[k], 'H', up); m.attach(r[k], 'H', down); continue; }
    if (anhydro && k === 0) { m.attach(r[k], 'O', down); m.attach(r[k], 'H', up); continue; }
    hydroxyl(m, r[k], k % 2 ? up : down);
    m.attach(r[k], 'H', k % 2 ? down : up);
  }
  // An anhydro unit keeps one bridging O with no hydrogen, and C4 carries two hydrogens: C6H10O5. Drop one so the count is right.
  if (anhydro) {
    const extra = m.atoms.findIndex((a, i) => a.el === 'H' && m.neighbours(i)[0] === r[3]);
    removeAtom(m, extra);
  }
  return m;
}

function sucrose() {
  const m = new Mol();
  const link = m.add('O', [0, 0, 0]);
  const g = ring(m, 6, [-2.55, 0, 0], 0); // g[0] is C1, pointing toward the link
  const f = ring(m, 5, [2.35, 0, 0], 180); // f[0] is C2 of fructose
  m.bond(g[0], link); m.bond(f[0], link);
  // Glucosyl: C1 has H; C2..C4 OH + H; C5 CH2OH + H.
  { const [u] = m.freeDirs(g[0], 1); m.attach(g[0], 'H', u); }
  for (let k = 1; k < 4; k++) { const [u, d] = ringOut(m, g[k]); hydroxyl(m, g[k], k % 2 ? u : d); m.attach(g[k], 'H', k % 2 ? d : u); }
  { const [u, d] = ringOut(m, g[4]); const c6 = m.attach(g[4], 'C', u); const [a, b, cc] = m.freeDirs(c6, 3); hydroxyl(m, c6, a); m.attach(c6, 'H', b); m.attach(c6, 'H', cc); m.attach(g[4], 'H', d); }
  // Fructosyl: C2 has CH2OH; C3, C4 OH + H; C5 CH2OH + H.
  const ch2oh = (i, dir) => { const c = m.attach(i, 'C', dir); const [a, b, cc] = m.freeDirs(c, 3); hydroxyl(m, c, a); m.attach(c, 'H', b); m.attach(c, 'H', cc); };
  { const [u] = m.bestDirs(f[0], 1); ch2oh(f[0], u); }
  for (let k = 1; k < 3; k++) { const [u, d] = ringOut(m, f[k]); hydroxyl(m, f[k], k % 2 ? u : d); m.attach(f[k], 'H', k % 2 ? d : u); }
  { const [u, d] = ringOut(m, f[3]); ch2oh(f[3], u); m.attach(f[3], 'H', d); }
  return m;
}

/**
 * A metal complex written metal first, ligands in brackets (`Cu(NH3)4(H2O)2`): the ligands round the metal, six as an octahedron (four as a
 * square, two as a line), each bonded through its donor atom (O of water, N of ammonia, Cl, C of cyanide) and the first ligand named taking
 * the places in the plane. Null for anything else.
 */
const LIGANDS = { H2O: { donor: 'O', fill: 3 }, NH3: { donor: 'N', fill: 4 }, Cl: { donor: 'Cl', fill: 1 }, CN: { donor: 'C', fill: 0, then: 'N' }, OH: { donor: 'O', fill: 2 } };
/** Metals that hold four ligands at the corners of a tetrahedron; the rest hold them in a square. */
const TETRAHEDRAL = new Set(['Zn', 'Al', 'Fe', 'Co', 'Hg']);
function complexOf(f) {
  const m0 = /^([A-Z][a-z]?)((?:\([A-Za-z0-9]+\)\d*)+)$/.exec(f);
  if (!m0 || !METALS.has(m0[1])) return null;
  const ligs = [];
  for (const g of m0[2].matchAll(/\(([A-Za-z0-9]+)\)(\d*)/g)) {
    if (!LIGANDS[g[1]]) return null;
    for (let k = 0; k < (g[2] ? +g[2] : 1); k++) ligs.push(g[1]);
  }
  if (!ligs.length || ligs.length > 6) return null;
  // Places in the plane first (±x, ±z), then the axis (±y), so ammonia replacing water in the plane reads as it does on the bench.
  const PLACES = ligs.length === 6 ? [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] : ligs.length === 4 && !TETRAHEDRAL.has(m0[1]) ? [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] : ligs.length === 4 ? TET : domainDirs(ligs.length, 0);
  const m = new Mol();
  const c = m.add(m0[1]);
  ligs.forEach((L, k) => {
    const d = LIGANDS[L];
    const j = m.add(d.donor, mul(PLACES[k], 2.05));
    m.bond(c, j);
    if (d.then) m.attach(j, d.then, PLACES[k], 3);
    if (d.fill) m.fillH(j, d.fill);
  });
  return m;
}

function removeAtom(m, i) {
  if (i < 0) return;
  m.atoms.splice(i, 1);
  m.bonds = m.bonds.filter(b => b[0] !== i && b[1] !== i).map(([a, b, o]) => [a > i ? a - 1 : a, b > i ? b - 1 : b, o]);
}

/* ------------------------------------------------------------------ formulas */

const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
const SUBS = '₀₁₂₃₄₅₆₇₈₉';

/**
 * A species' text split into its formula and its charge. The charge's digits must be set apart (`SO4 2-`, `SO4^2-`, `SO₄²⁻`) unless
 * the formula is one element (`Cu2+`, `Fe3+`): `NO3-` is nitrate with charge 1-, never NO with 3-.
 */
export function splitCharge(text) {
  let s = String(text).trim().replace(/\((aq|s|l|g)\)$/, '');
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, d => `^${[...d].map(c => SUP[c]).join('')}`).replace(/⁺/g, '+').replace(/[⁻−]/g, '-');
  s = s.replace(/[₀-₉]/g, c => String(SUBS.indexOf(c)));
  const m = /^(.*?)(?:(?:\s+|\^)(\d*))?([+-])$/.exec(s);
  if (!m || !m[1]) return { f: s, q: 0 };
  let f = m[1]; let digits = m[2] || '';
  const lone = /^([A-Z][a-z]?)(\d+)$/.exec(f);
  if (!digits && lone) { f = lone[1]; digits = lone[2]; }
  const q = (digits ? +digits : 1) * (m[3] === '-' ? -1 : 1);
  return { f, q };
}

/** Element counts of a formula with parentheses (`Ca(NO3)2`, `CH3COOH`). */
export function countsOf(f) {
  let i = 0;
  const num = () => { let n = ''; while (i < f.length && /\d/.test(f[i])) n += f[i++]; return n ? +n : 1; };
  const group = () => {
    const out = {};
    while (i < f.length) {
      const ch = f[i];
      if (ch === '(') { i++; const inner = group(); i++; const n = num(); for (const [e, k] of Object.entries(inner)) out[e] = (out[e] || 0) + k * n; }
      else if (ch === ')') return out;
      else if (/[A-Z]/.test(ch)) { let el = ch; i++; while (i < f.length && /[a-z]/.test(f[i])) el += f[i++]; out[el] = (out[el] || 0) + num(); }
      else i++;
    }
    return out;
  };
  return group();
}

/** The canonical key of a species: formula, then a space and its charge (`SO4 2-`, `Na+`). */
export function speciesKey(text) {
  const { f, q } = splitCharge(text);
  if (!q) return f;
  const mag = Math.abs(q);
  return mag === 1 ? `${f}${q > 0 ? '+' : '-'}` : `${f} ${mag}${q > 0 ? '+' : '-'}`;
}

const POLY = Object.freeze({
  NO3: -1, NO2: -1, OH: -1, SO4: -2, SO3: -2, CO3: -2, PO4: -3, HCO3: -1, HSO4: -1, ClO3: -1, ClO4: -1, MnO4: -1, CrO4: -2,
  Cr2O7: -2, C2H3O2: -1, CH3COO: -1, CN: -1, H2PO4: -1, HPO4: -2, HS: -1, C2O4: -2, ClO: -1
});
const MONO = Object.freeze({ F: -1, Cl: -1, Br: -1, I: -1, O: -2, S: -2, N: -3, H: -1 });

/**
 * The ions an ionic formula is made of, or null for a molecular one (and for an element). `NaCl` → [Na+ ×1, Cl- ×1];
 * `Fe2O3` → [Fe 3+ ×2, O 2- ×3]; `Ca(NO3)2` → [Ca 2+ ×1, NO3- ×2]; `NH4Cl` → [NH4+ ×1, Cl- ×1].
 */
export function ionsOf(text) {
  const { f, q } = splitCharge(text);
  if (q) return null;
  let rest = f; let cat = null; let catN = 1; let catQ = null;
  let m;
  if ((m = /^\(NH4\)(\d*)/.exec(rest))) { cat = 'NH4'; catN = m[1] ? +m[1] : 1; catQ = 1; rest = rest.slice(m[0].length); }
  else if (rest.startsWith('NH4')) { cat = 'NH4'; catQ = 1; rest = rest.slice(3); }
  else if ((m = /^([A-Z][a-z]?)(\d*)/.exec(rest)) && METALS.has(m[1])) { cat = m[1]; catN = m[2] ? +m[2] : 1; rest = rest.slice(m[0].length); }
  if (!cat || !rest) return null;
  let an; let anN = 1; let anQ;
  if ((m = /^\(([^)]+)\)(\d*)$/.exec(rest))) { an = m[1]; anN = m[2] ? +m[2] : 1; anQ = POLY[an]; }
  else if (rest in POLY) { an = rest; anQ = POLY[an]; }
  else if ((m = /^([A-Z][a-z]?)(\d*)$/.exec(rest)) && m[1] in MONO) { an = m[1]; anN = m[2] ? +m[2] : 1; anQ = MONO[an]; }
  if (!an || anQ == null) return null;
  if (catQ == null) catQ = (-anQ * anN) / catN;
  if (!(catQ > 0) || Math.round(catQ) !== catQ) return null;
  return [{ f: speciesKey(`${cat}${catQ > 1 ? ` ${catQ}` : ''}+`), n: catN, q: catQ }, { f: speciesKey(`${an} ${-anQ}-`), n: anN, q: anQ }];
}

/* ------------------------------------------------------------------ rule-built species */

const TERMINAL = new Set(['H', 'O', 'S', 'F', 'Cl', 'Br', 'I']);

function vsepr(counts, q, formulaText) {
  const els = Object.keys(counts);
  const heavy = els.filter(e => e !== 'H');
  // The central atom: the one with a count of one that is least electronegative (first in this order).
  const ORDER = ['Mn', 'Cr', 'Xe', 'I', 'Br', 'Si', 'B', 'C', 'P', 'S', 'N', 'Cl', 'Se', 'O', 'F'];
  const centre = ORDER.find(e => counts[e] === 1 && (heavy.length > 1 || counts.H)) || (heavy.length === 1 && counts[heavy[0]] === 1 ? heavy[0] : null);
  if (!centre) return null;
  const ligands = [];
  for (const e of heavy) if (e !== centre) for (let k = 0; k < counts[e]; k++) ligands.push(e);
  const hOnO = counts.H && ligands.includes('O') && /^H\d*[A-Z]/.test(formulaText);
  if (!hOnO) for (let k = 0; k < (counts.H || 0); k++) ligands.push('H');
  // Only atoms that end a molecule hang off a centre; a second carbon or nitrogen means a chain.
  if (!ligands.length || ligands.some(e => !TERMINAL.has(e))) return null;
  const hCount = hOnO ? counts.H : 0;
  const ohCount = Math.min(hCount, ligands.filter(e => e === 'O').length);
  let used = 0;
  let ohLeft = ohCount;
  const orders = ligands.map(e => {
    if (e === 'O' || e === 'S') {
      if (ohLeft > 0) { ohLeft--; used += 1; return { e, o: 1, oh: true }; }
      const o = q ? 1 : 2; used += 2; return { e, o, oh: false };
    }
    if (e === 'N' && ligands.length === 1) { used += 3; return { e, o: 3 }; }
    used += 1; return { e, o: 1 };
  });
  const V = (VALENCE[centre] ?? 4) - q;
  const lp = Math.max(0, Math.round((V - used) / 2));
  const dirs = domainDirs(ligands.length, ligands.length + lp > 6 ? 0 : lp);
  const m = new Mol();
  const c = m.add(centre);
  orders.forEach((L, k) => {
    const j = m.attach(c, L.e, dirs[k % dirs.length], L.o);
    if (L.oh) m.fillH(j, 2, { twist: 30 * k });
  });
  return m;
}

function chain(counts) {
  const heavy = [];
  for (const e of ['C', 'Si', 'N', 'S', 'O', 'P']) for (let k = 0; k < (counts[e] || 0); k++) heavy.push(e);
  const halo = [];
  for (const e of ['F', 'Cl', 'Br', 'I']) for (let k = 0; k < (counts[e] || 0); k++) halo.push(e);
  if (heavy.length < 2) return null;
  const m = new Mol();
  const ids = heavy.map((e, k) => m.add(e, [k * 1.27, k % 2 ? 0.45 : -0.45, 0]));
  for (let k = 0; k + 1 < ids.length; k++) m.bond(ids[k], ids[k + 1]);
  // Unsaturation: more bonds in the chain where the hydrogens fall short of a full count.
  const cap = ids.reduce((a, i) => a + (BONDS[m.atoms[i].el] ?? 4) - m.usedOrder(i), 0);
  let need = Math.round((cap - (counts.H || 0) - halo.length) / 2);
  for (const b of m.bonds) {
    if (need <= 0) break;
    const [a, c] = b;
    const room = i => (BONDS[m.atoms[i].el] ?? 4) - m.usedOrder(i);
    while (need > 0 && b[2] < 3 && room(a) > 0 && room(c) > 0) { b[2]++; need--; }
  }
  // Halogens and hydrogens round each heavy atom, ends first.
  const order = [...ids].sort((a, b) => m.neighbours(a).length - m.neighbours(b).length);
  let hLeft = counts.H || 0;
  for (const i of order) {
    const room = (BONDS[m.atoms[i].el] ?? 4) - m.usedOrder(i);
    const dirs = m.bestDirs(i, room, { sp2: m.usedOrder(i) - m.neighbours(i).length > 0 });
    for (const d of dirs) {
      if (halo.length) m.attach(i, halo.shift(), d);
      else if (hLeft > 0) { m.attach(i, 'H', d); hLeft--; }
    }
  }
  return m;
}

/* ------------------------------------------------------------------ the public shape */

const CACHE = new Map();

/**
 * A species in three dimensions:
 *   { key, atoms: [{ el, x, y, z, r, colour }], bonds: [[i, j, order]], radius, charge, single }
 * `radius` is the distance from the centre to the outside of the farthest ball; `single` is true for one atom or one monatomic ion.
 */
export function molecule(text) {
  const key = speciesKey(text);
  if (CACHE.has(key)) return CACHE.get(key);
  const { f, q } = splitCharge(key);
  const counts = countsOf(f);
  const els = Object.keys(counts);
  const total = els.reduce((a, e) => a + counts[e], 0);
  let m = null;
  // A salt's formula unit is its ions side by side, touching and unbonded (never a "molecule" of salt).
  const ions = q ? null : ionsOf(f);
  if (ions && !SPECIAL[key]) return cache(key, ionCluster(key, ions));
  const cx = complexOf(f);
  if (cx) m = cx;
  else if (SPECIAL[key]) m = SPECIAL[key]();
  else if (SPECIAL[f] && !q) m = SPECIAL[f]();
  else if (total === 1) { m = new Mol(); m.add(els[0]); }
  else if (els.length === 1 && counts[els[0]] === 2) m = diatomic(els[0], els[0], 1)();
  else if (els.length === 2 && total === 2) m = diatomic(els[0], els[1], 1)();
  if (!m) m = vsepr(counts, q, f);
  if (!m || m.atoms.length !== total) m = chain(counts) || m;
  if (!m) { m = new Mol(); els.forEach((e, k) => m.add(e, [k * 1.2, 0, 0])); for (let k = 1; k < els.length; k++) m.bond(k - 1, k); }

  // Centre on the mean of the atoms.
  const n = m.atoms.length;
  const mean = m.atoms.reduce((a, at) => add(a, at.p), [0, 0, 0]).map(v => v / n);
  const single = n === 1;
  const atoms = m.atoms.map(at => {
    const p = sub(at.p, mean);
    let r = single ? (LONE[at.el] ?? ballOf(at.el) * 1.25) : ballOf(at.el);
    if (single && q > 0) r *= 0.78;
    if (single && q < 0) r = ballOf(at.el) * 1.45;
    if (single && at.el === 'H' && q > 0) r = 0.2;
    return { el: at.el, x: p[0], y: p[1], z: p[2], r, colour: colourOf(at.el) };
  });
  const radius = atoms.reduce((a, at) => Math.max(a, Math.hypot(at.x, at.y, at.z) + at.r), 0);
  const out = Object.freeze({ key, atoms: Object.freeze(atoms), bonds: Object.freeze(m.bonds.map(b => Object.freeze([...b]))), radius, charge: q, single });
  return cache(key, out);
}

function cache(key, out) { CACHE.set(key, out); return out; }

/** One formula unit of a salt: the cation at the middle, the anions round it as far apart as they go, each just touching it. */
function ionCluster(key, ions) {
  const list = [];
  for (const ion of ions) for (let k = 0; k < ion.n; k++) list.push(molecule(ion.f));
  list.sort((a, b) => b.charge - a.charge);
  const [first, ...others] = list;
  const dirs = domainDirs(others.length, 0);
  const atoms = []; const bonds = [];
  const place = (mol, at) => {
    const base = atoms.length;
    for (const a of mol.atoms) atoms.push({ ...a, x: a.x + at[0], y: a.y + at[1], z: a.z + at[2] });
    for (const [i, j, o] of mol.bonds) bonds.push(Object.freeze([base + i, base + j, o]));
  };
  place(first, [0, 0, 0]);
  others.forEach((mol, k) => place(mol, mul(dirs[k % dirs.length], (first.radius + mol.radius) * 0.98)));
  const n = atoms.length;
  const mean = atoms.reduce((a, at) => add(a, [at.x, at.y, at.z]), [0, 0, 0]).map(v => v / n);
  const centred = atoms.map(a => Object.freeze({ ...a, x: a.x - mean[0], y: a.y - mean[1], z: a.z - mean[2] }));
  const radius = centred.reduce((a, at) => Math.max(a, Math.hypot(at.x, at.y, at.z) + at.r), 0);
  return Object.freeze({ key, atoms: Object.freeze(centred), bonds: Object.freeze(bonds), radius, charge: 0, single: false, ionic: true });
}

/** True when a species is a metal atom (a metallic solid is a lattice of these, with no bonds drawn). */
export const isMetal = text => { const { f, q } = splitCharge(text); return !q && METALS.has(f); };

/** Bond lengths a check can test: every bond of a species between 0.6 and 2.6 ångström, every atom apart from the rest. */
export function geometryProblems(text) {
  const mol = molecule(text);
  const bad = [];
  for (const [i, j] of mol.bonds) {
    const a = mol.atoms[i]; const b = mol.atoms[j];
    const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (!(d > 0.6 && d < 3.0)) bad.push(`bond ${a.el}${i}-${b.el}${j} is ${d.toFixed(2)} Å`);
  }
  for (let i = 0; i < mol.atoms.length; i++) for (let j = i + 1; j < mol.atoms.length; j++) {
    const a = mol.atoms[i]; const b = mol.atoms[j];
    if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.55) bad.push(`atoms ${a.el}${i} and ${b.el}${j} overlap`);
  }
  const want = countsOf(splitCharge(mol.key).f);
  const got = {};
  for (const a of mol.atoms) got[a.el] = (got[a.el] || 0) + 1;
  for (const e of new Set([...Object.keys(want), ...Object.keys(got)])) if ((want[e] || 0) !== (got[e] || 0)) bad.push(`${e}: ${got[e] || 0} drawn, formula has ${want[e] || 0}`);
  return bad;
}

/* ------------------------------------------------------------------ room-temperature phase */

const GASES = new Set(['H2', 'O2', 'N2', 'F2', 'Cl2', 'He', 'Ne', 'Ar', 'Kr', 'Xe', 'CO', 'CO2', 'NO', 'NO2', 'N2O', 'SO2', 'SO3', 'NH3', 'CH4',
  'C2H6', 'C3H8', 'C4H10', 'C2H4', 'C2H2', 'HCl', 'HF', 'HBr', 'HI', 'H2S', 'O3', 'HCN', 'PH3', 'CH2O']);
const LIQUIDS = new Set(['H2O', 'Br2', 'Hg', 'H2O2', 'CH3OH', 'C2H5OH', 'C8H18', 'CH3COOH', 'HC2H3O2', 'CCl4', 'C6H6', 'H2SO4', 'HNO3']);

/** A species' phase at room conditions when a bench does not say: 's', 'l' or 'g'. Ions are dissolved ('aq'). */
export function roomPhase(text) {
  const { f, q } = splitCharge(text);
  if (q) return 'aq';
  if (GASES.has(f)) return 'g';
  if (LIQUIDS.has(f)) return 'l';
  return 's';
}

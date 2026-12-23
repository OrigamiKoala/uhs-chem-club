/**
 * chamber/spectra.js — What a molecule's structure says about its spectra: its mass and isotope pattern, which atoms match by symmetry, and how
 * its hydrogens split each other. Pure. `spectrum.js` prints the sheets with it, `sketch.js` compares a student's drawing with a sheet, and
 * `verify:chamber` holds every sheet of every stage to it, so a spectrum cannot disagree with its molecule.
 *
 * Positions (chemical shifts, wavenumbers) and fragment heights are measurements. They are typed into the stage, with their source beside them.
 */
import { neighbours, fingerprint, parseSmiles, bondBetween, sameMolecule } from './chem.js';
import { ringsOf } from './shape.js';

/** Mass of the most common isotope, and how much of the heavier ones nature mixes in, as [extra mass, share of the common one]. */
const ATOM = {
  H: [1.00783, 1, []], D: [2.0141, 2, []], C: [12, 12, [[1, 0.0108]]], N: [14.00307, 14, [[1, 0.0037]]], O: [15.99491, 16, [[2, 0.00205]]], F: [18.9984, 19, []],
  Si: [27.97693, 28, [[1, 0.0508], [2, 0.0335]]], P: [30.97376, 31, []], S: [31.97207, 32, [[1, 0.0079], [2, 0.0447]]], Cl: [34.96885, 35, [[2, 0.3196]]], Br: [78.91834, 79, [[2, 0.9728]]], I: [126.90447, 127, []]
};
export const nominalMass = g => g.atoms.reduce((s, A) => s + ATOM[A.el][1], 0);
export const exactMass = g => g.atoms.reduce((s, A) => s + ATOM[A.el][0], 0);
/** The molecular ion's peaks: [mass, percent of the tallest of them], those over half a percent. */
export function isotopePattern(g) {
  let mix = new Map([[0, 1]]);
  for (const A of g.atoms) { const next = new Map(); for (const [m, k] of mix) for (const [d, f] of [[0, 1], ...ATOM[A.el][2]]) next.set(m + d, (next.get(m + d) || 0) + k * f); mix = next; }
  const top = Math.max(...mix.values()); const base = nominalMass(g); return [...mix].sort((a, b) => a[0] - b[0]).map(([d, k]) => [base + d, 100 * k / top]).filter(([, k]) => k > 0.5);
}

/** The same graph with every bond of a benzene ring alike. Written with double and single bonds in turn, its two ortho carbons would not match. */
export function evened(g) {
  const ring = new Set(); for (const r of ringsOf(g)) { if (r.length !== 6) continue; const bs = r.map((n, i) => bondBetween(g, n, r[(i + 1) % 6])); if (bs.filter(b => b.order === 2).length === 3 && r.every(n => g.atoms[n].el === 'C' || g.atoms[n].el === 'N') && bs.every((b, i) => b.order !== bs[(i + 1) % 6].order)) bs.forEach(b => ring.add(b)); }
  return ring.size ? { atoms: g.atoms, bonds: g.bonds.map(b => (ring.has(b) ? { ...b, order: 1.5 } : b)) } : g;
}
/** The same molecule, whichever way round the double bonds of a benzene ring are drawn. */
export const alike = (x, y) => sameMolecule(evened(x), evened(y));
/** Atoms of one kind sorted into sets that a symmetry of the bonds carries into each other: [[atom number, ...], ...]. */
function setsOf(g0, want) {
  const g = evened(g0); const by = new Map(); g.atoms.forEach((A, n) => { if (!want(A)) return; const k = fingerprint(g, { sites: [A.id] }); if (!by.has(k)) by.set(k, []); by.get(k).push(n); }); return [...by.values()];
}
export const carbonSets = g => setsOf(g, A => A.el === 'C');
export const hydrogenSets = g => setsOf(g, A => A.el === 'H');

/** How many hydrogens split this one: those on the next carbons along, unless they match it. One on oxygen or nitrogen moves from molecule to molecule too fast to count. */
export function splittersOf(g0, h) {
  const g = evened(g0); const at = neighbours(g, h)[0]; if (g.atoms[at].el !== 'C') return 0; const mine = fingerprint(g, { sites: [g.atoms[h].id] }); let n = 0;
  for (const c of neighbours(g, at)) if (g.atoms[c].el === 'C') for (const k of neighbours(g, c)) if (g.atoms[k].el === 'H' && fingerprint(g, { sites: [g.atoms[k].id] }) !== mine) n++;
  return n;
}
/** Every hydrogen signal a structure would give: [{ atoms, n, lines, on }], most hydrogens first. */
export const hydrogenSignals = g => hydrogenSets(g).map(set => ({ atoms: set, n: set.length, lines: splittersOf(g, set[0]) + 1, on: g.atoms[neighbours(g, set[0])[0]].el })).sort((a, b) => b.n - a.n || a.lines - b.lines);

/** Sets of a ring that overlap: their lines run together in no simple pattern. Drawn as such, and never counted. */
const CROWD = [[-15.5, 0.05], [-13.2, 0.07], [-9.4, 0.12], [-7.6, 0.15], [-5.2, 0.08], [-1.6, 0.11], [0.9, 0.14], [3.4, 0.06], [6.8, 0.08], [8.6, 0.07], [12.1, 0.04], [14.4, 0.03]];
/** The lines of a signal split by groups of neighbors: `[[2, 7.1], [1, 1.5]]` is two hydrogens at 7.1 Hz and one at 1.5. Returns [[offset in Hz, share], ...]. */
export function linesOf(groups) {
  let out = new Map([[0, 1]]);
  for (const [n, j] of groups) for (let k = 0; k < n; k++) { const next = new Map(); for (const [at, v] of out) for (const s of [-1, 1]) { const x = Math.round((at + s * j / 2) * 1000) / 1000; next.set(x, (next.get(x) || 0) + v / 2); } out = next; }
  return [...out].sort((a, b) => a[0] - b[0]);
}

/** A stage's `spectrum` read against the structure it is `of`: what the sheets print. A signal is [ppm, 'C2 C4', more?], naming the atoms it comes from. */
export function readSpectrum(S) {
  const g = S.of ? parseSmiles(S.of) : null; const out = { g }; const at = id => { const n = g.atoms.findIndex(A => A.id === id); if (n < 0) throw new Error(`spectrum of ${S.of}: no atom "${id}"`); return n; };
  if (S.mass) out.mass = String(S.mass.peaks).trim().split(/\s+/).map(t => { const [m, h] = t.split(':').map(Number); return { id: `m${m}`, at: m, h: h / 100 }; });
  if (S.ir) out.ir = S.ir.bands.map(([w, h, wide = 14]) => ({ id: `i${w}`, at: w, h, wide }));
  if (S.c13) out.c13 = S.c13.map(([ppm, on]) => { const atoms = on ? on.split(' ') : []; const bare = atoms.length && g.atoms[at(atoms[0])].el === 'C' && !neighbours(g, at(atoms[0])).some(k => g.atoms[k].el === 'H'); return { id: `c${ppm}`, at: ppm, atoms, h: atoms.length ? (bare ? 0.34 : 0.62) * Math.min(1.6, atoms.length ** 0.7) : 0.6 }; });
  if (S.h1) out.h1 = S.h1.map(([ppm, on, more = {}]) => {
    const atoms = on.split(' ');  const hs = atoms.flatMap(id => { const n = at(id); return g.atoms[n].el === 'H' ? [n] : neighbours(g, n).filter(k => g.atoms[k].el === 'H'); }); if (!hs.length) throw new Error(`spectrum of ${S.of}: no hydrogen on "${on}"`);
    const j = more.j ?? 7.1; const groups = Array.isArray(j) ? j : [[splittersOf(g, hs[0]), j]]; const broad = more.broad || g.atoms[neighbours(g, hs[0])[0]].el !== 'C';
    return { id: `h${ppm}`, at: ppm, atoms, hs, n: hs.length, groups: broad ? [] : groups, lines: broad ? [[0, 1]] : more.mixed ? CROWD : linesOf(groups), broad, blur: more.blur || 0, mixed: Boolean(more.mixed) };
  });
  return out;
}
/** Every peak of a sheet by its id. */
export const peakOf = (read, id) => ['mass', 'ir', 'c13', 'h1'].flatMap(k => read[k] || []).find(p => p.id === id) || null;

/** What in a stage's `spectrum` cannot come from the molecule it is `of`. Empty when nothing. For `verify:chamber`. */
export function spectrumFaults(S) {
  const out = []; let r; try { r = readSpectrum(S); } catch (e) { return [e.message]; } const { g } = r; if (!g) return ['a spectrum has to say which molecule it is `of`'];
  const ids = ['mass', 'ir', 'c13', 'h1'].flatMap(k => r[k] || []).map(p => p.id); if (new Set(ids).size !== ids.length) out.push('two peaks stand at one place');
  const key = set => [...set].sort((a, b) => a - b).join(); const n = id => g.atoms.findIndex(A => A.id === id);
  if (r.mass) {
    const M = nominalMass(g); const h = m => r.mass.find(p => p.at === m)?.h * 100 || 0; if (Math.max(...r.mass.map(p => p.h)) !== 1) out.push('no mass peak is 100');
    if (!S.mass.noIon && !h(M)) out.push(`no molecular ion at ${M}`); if (S.mass.noIon && h(M)) out.push('says it has no molecular ion and has one');
    if (h(M) > 5) for (const [m, k] of isotopePattern(g)) if (m > M && k > 25 && Math.abs(h(m) / h(M) - k / 100) > 0.12) out.push(`the peak at ${m} should be ${k.toFixed(0)}% of the one at ${M}`);
    if (r.mass.some(p => p.at > M + (isotopePattern(g).pop()[0] - M))) out.push('a peak is heavier than the molecule');
  }
  if (r.c13) { const want = carbonSets(g).map(key).sort(); const got = r.c13.map(p => key(p.atoms.map(n))).sort(); if (want.join('|') !== got.join('|')) out.push(`its carbons fall into ${want.length} sets (${want.join(' | ')}); the sheet has ${got.join(' | ')}`); }
  if (r.h1) {
    const want = hydrogenSets(g).map(key).sort(); const all = r.h1.flatMap(p => p.hs); const got = r.h1.flatMap(p => (p.mixed ? hydrogenSets(g).filter(s => s.some(h => p.hs.includes(h))) : [p.hs])).map(key).sort(); if (all.length !== new Set(all).size || all.length !== g.atoms.filter(A => A.el === 'H').length) out.push('some hydrogen is in no signal, or in two');
    if (!S.apart && want.join('|') !== got.join('|')) out.push(`its hydrogens fall into ${want.length} sets (${want.join(' | ')}); the sheet has ${got.join(' | ')}`);
    for (const p of r.h1) if (!p.broad && !p.blur && !p.mixed && !S.apart) { const w = splittersOf(g, p.hs[0]); const has = p.groups.reduce((s, [k]) => s + k, 0); if (w !== has) out.push(`the signal at ${p.at} is split by ${has} hydrogens; the structure has ${w} beside it`); }
  }
  return out;
}

/** Where a drawing disagrees with the sheets, in words, or null. The first reason that holds, from the coarsest reading to the finest. */
export function disagree(g, S, formula = null) {
  const r = readSpectrum(S); const list = xs => xs.join(', '); const s = n => (n === 1 ? '' : 's'); const count = G => { const n = {}; for (const A of G.atoms) n[A.el] = (n[A.el] || 0) + 1; return n; };
  if (formula) { const a = count(g); const b = count(r.g); const els = [...new Set([...Object.keys(b), ...Object.keys(a)])]; if (els.some(e => (a[e] || 0) !== (b[e] || 0))) return `Your drawing is $${formula(g)}$, and the unknown is $${formula(r.g)}$.`; }
  if (r.mass) { const m = nominalMass(g); const M = nominalMass(r.g); if (m !== M) return `Your drawing has a mass of ${m}. The molecular ion is at ${M}.`; }
  if (r.c13) { const n = carbonSets(g).length; if (n !== r.c13.length) return `Your drawing would give ${n} carbon signal${s(n)}. The spectrum shows ${r.c13.length}.`; }
  if (r.h1) {
    const ring = p => { const c = neighbours(g, p.atoms[0])[0]; return evened(g).bonds.some(b => (b.a === c || b.b === c) && b.order === 1.5); }; let mine = hydrogenSignals(g);
    if (r.h1.some(p => p.mixed)) { const on = mine.filter(ring); if (on.length > 1) mine = [...mine.filter(p => !ring(p)), { atoms: on.flatMap(p => p.atoms), n: on.reduce((t, p) => t + p.n, 0), lines: 0, on: 'C' }].sort((x, y) => y.n - x.n); }
    if (mine.length !== r.h1.length) return `Your drawing would give ${mine.length} hydrogen signal${s(mine.length)}. The spectrum shows ${r.h1.length}.`;
    const a = mine.map(p => p.n).sort((x, y) => y - x); const b = r.h1.map(p => p.n).sort((x, y) => y - x); if (a.join() !== b.join()) return `The hydrogens in your drawing come in sets of ${list(a)}. The areas say ${list(b)}.`;
    const flat = r.h1.filter(p => !p.blur && !p.mixed); const odd = flat.find(p => { const like = flat.filter(q => q.n === p.n).length; return mine.filter(q => q.n === p.n && q.lines === p.lines.length).length < flat.filter(q => q.n === p.n && q.lines.length === p.lines.length).length && like; });
    if (odd) { const m = mine.filter(p => p.n === odd.n).map(p => p.lines); return `The signal at ${odd.at.toFixed(2)} has ${odd.lines.length} line${s(odd.lines.length)} and an area of ${odd.n}. In your drawing, a set of ${odd.n} would show ${m.join(' or ')}.`; }
  }
  return 'The counts all fit. Compare where the signals stand with the table, and see which atom sits beside which group.';
}

/**
 * chamber/ring.js — Six-membered chairs: ask for one with given groups axial or equatorial, and read which places are which off the model. Pure.
 *
 *   chairOf('CC1CCCCC1', { axial: ['C1'] })     a spec for `mols`: the same molecule, held in the chair in which that group is axial
 *   placesOf(spec, 'a')                         { axial: [ids], equatorial: [ids] }, measured on the shape, ids with the molecule's name in front
 *
 * A stage that asks for axial places takes its answer from `placesOf`, so the answer is what the model shows and nobody types it in.
 */
import { neighbours, parseSmiles } from './chem.js';
import { ringsOf, stericNumber, turnAt } from './shape.js';
import { molecule } from './scene.js';

/** The rings of six whose atoms all have four groups: the ones that fold. */
const folding = g => ringsOf(g).filter(r => r.length === 6 && r.every(n => stericNumber(g, n) === 4));

/** A molecule held in one chair. `axial` and `equatorial` name the atom of each group that is joined to the ring. */
export function chairOf(smiles, { axial = [], equatorial = [], folds = [] } = {}) {
  const g = parseSmiles(smiles); const id = n => g.atoms[n].id; const out = [];
  for (const r of folding(g)) {
    for (let i = 0; i < 6; i++) out.push([id(r[i]), id(r[(i + 1) % 6]), id(r[(i + 2) % 6]), id(r[(i + 3) % 6]), 56]);
    for (const [list, turn] of [[axial, 64], [equatorial, 176]]) for (const x of list) {
      const n = g.atoms.findIndex(A => A.id === x); if (n < 0) throw new Error(`chairOf: no atom "${x}" in ${smiles}`);
      const i = r.findIndex(k => !r.includes(n) && neighbours(g, k).includes(n)); if (i < 0) continue;
      out.push([x, id(r[i]), id(r[(i + 1) % 6]), id(r[(i + 2) % 6]), turn], [x, id(r[i]), id(r[(i + 5) % 6]), id(r[(i + 4) % 6]), turn]);
    }
  }
  return { smiles, folds: [...out, ...folds] };
}

/** Which atoms joined to a folded ring stand axial and which equatorial. Throws if a ring of six did not come out as a chair. */
export function placesOf(spec, mol = 'a') {
  const { g, p } = molecule(spec); const axial = new Set(); const equatorial = new Set(); const name = n => `${mol}.${g.atoms[n].id}`;
  for (const r of folding(g)) {
    const turns = r.map((_, i) => turnAt(p, r[i], r[(i + 1) % 6], r[(i + 2) % 6], r[(i + 3) % 6]));
    if (!turns.every((t, i) => Math.abs(t) > 38 && Math.abs(t) < 72 && Math.sign(t) === -Math.sign(turns[(i + 1) % 6]))) throw new Error(`placesOf: ${spec.smiles || spec} is not a chair (${turns.map(t => t.toFixed(0)).join(' ')})`);
    r.forEach((k, i) => { for (const n of neighbours(g, k)) { if (r.includes(n)) continue; const t = Math.abs(turnAt(p, n, k, r[(i + 1) % 6], r[(i + 2) % 6])); (t < 110 ? axial : equatorial).add(name(n)); } });
  }
  return { axial: [...axial], equatorial: [...equatorial] };
}

/** The same molecule after its chair flips: every group that stood axial is equatorial, and the other way round. For a `{ become }` step. */
export function flipped(spec) {
  const is = placesOf(spec); const bare = ids => ids.map(x => x.slice(2)); const out = chairOf(spec.smiles || spec, { axial: bare(is.equatorial), equatorial: bare(is.axial) });
  const now = placesOf(out); if ([...now.axial].sort().join() !== [...is.equatorial].sort().join()) throw new Error(`flipped: ${spec.smiles || spec} did not come out as the other chair`); return out;
}

/**
 * chamber/site.js — Reading a site's data: its stages in order, and the scenes each stage goes through. Pure, so `verify:chamber` works
 * every stage of a site exactly as the chamber does.
 *
 * SITE     { id, sections: [{ id, stages: [STAGE] }] }             sections in the order and sizes of the site's chart entry
 * SITE     also: ideas: { id: 'one plain sentence' }, names: ['a molecule name the site teaches']   (rules: `tools/lib/site-rules.mjs`)
 * STAGE    { idea, title, prompt, kind, answer, hints: [3], reward: { text, math? }, slips: [{ payload, step? }], ... }
 *   scene    mols: { name: 'SMILES' | { smiles, folds, tilt } }, place, shared, turn: [yaw, pitch], view: 'model' | 'drawing', cloud: false
 *            stack, hide, tags, lobes, mirror, loose, turns, aim, trim, links: `scene.js` `furnish`. What a stage hides comes back when it is answered;
 *            `tagsAfter` and `linksAfter` come with it
 *   idea     the one of SITE.ideas this stage works on. Several stages share an idea; no two of them share a molecule
 *   answer   see `grade.js`; `misses`, `options`, `unit`, `touch: ['atom']` (which places answer a tap), `one: true`, `predict: true`
 *            `touch: ['molecule']`: a tap anywhere on a molecule marks all of it, and the answer names it by its first atom ('a.C1')
 *   kinds of their own: `energy` (`energy.js`: a graph of energies, a flask, a thermometer), `twist` (`twist.js`: turn a single bond),
 *            `spectrum` (`spectrum.js`: mark a peak on a spectrum), `sketch` (`sketch.js`: draw the molecule), `ph` (`ph.js`: set the pH of the water)
 *   panel    'spectrum', with `spectrum: {...}`: sheets to read beside a stage that is answered some other way; `panelAfter` for sheets that come once it is answered
 *   vibrate  [{ bond, wave }]: bonds of the model that stretch, each at the rate of its wavenumber (`vibrate.js`). Also on a card and an `after`
 *   lead     [{ text, mols?, place?, view?, play?, panel?, mark? }]   what has to be known first, one card at a time, each over its own molecule;
 *            `play` is a list of steps the card runs, each a list of arrows, or `{ become: mols }` for the same molecules in another shape.
 *            `mark: [ids]` rings places on it, and `mark: { id: 'text' }` names each one too. Never this stage's own molecule and answer together.
 *   after    { mols?, place?, view?, lobes?, tags?, play? }   what the chamber shows once a stage that draws no arrows is answered
 */
import { applyArrows, plainArrows, symmetryBetween, siteOf, siteId, pieces } from './chem.js';
import { buildScene, buildDrawing, react, become, dress, furnish } from './scene.js';

/** A site's stages in one run, each knowing its section. */
export function stagesOf(SITE) {
  const out = [];
  SITE.sections.forEach((section, s) => section.stages.forEach((stage, i) => out.push({ ...stage, sectionIndex: s, sectionId: section.id, inSection: i, n: out.length })));
  return out;
}

export const hasScene = spec => Boolean(spec?.mols && Object.keys(spec.mols).length);
/** The scene a stage, a lead card or an `after` opens on. */
export function openScene(spec) {
  if (!hasScene(spec)) return null;
  return furnish(spec.view === 'drawing' ? buildDrawing(spec) : buildScene(spec), spec);
}
/** The scene a stage stands in once it is answered: nothing is left off any more, but for the lone pairs that would hide hydrogen bonds. */
export const answeredScene = stage => openScene({ ...stage, hide: stage.linksAfter ? stage.hide : [], tags: stage.tagsAfter || stage.tags, links: stage.linksAfter || stage.links });

/** The scene after some arrows. A skeletal drawing keeps its layout and changes its lines, so the pieces of the molecule have to stay joined. */
export function advance(scene, arrows) {
  if (arrows.become) return scene.drawing ? { error: 'A drawing has no other shape to turn into.' } : become(scene, arrows.become);
  if (!scene.drawing) return react(scene, arrows);
  const out = applyArrows(scene.graph, arrows); if (out.error) return { error: out.error };
  if (pieces(out.graph).count !== pieces(scene.graph).count) return { error: 'A drawing cannot join or part molecules. Use the model view for this step.' };
  const bonds = out.graph.bonds.filter(b => scene.place.has(b.a) && scene.place.has(b.b)).map(b => ({ a: b.a, b: b.b, order: b.order }));
  return buildDrawing.from(out.graph, scene.place, bonds, scene.wedges, scene.shared);
}

/**
 * The student's arrows as the stage's own. Any symmetric choice is right (another hydrogen of the same methyl group), so the names of the
 * atoms are carried over to the ones the student used; later steps of the answer then speak of those. Returns { scene, arrows }.
 */
export function adopt(stage, scene, drawn, step) {
  const lists = [stage.answer.steps[step], ...(stage.answer.also || []).map(a => a[step]).filter(Boolean)]; const g = scene.graph;
  const key = ws => plainArrows(g, ws).map(w => `${siteId(g, siteOf(g, w.from))}>${siteId(g, siteOf(g, w.to))}`).sort().join('|');
  const same = lists.find(ws => key(ws) === key(drawn)); if (same) return { scene, arrows: same };
  const bare = ws => ({ arrows: plainArrows(g, ws).map(({ from, to }) => ({ from, to })) });
  for (const ws of lists) {
    if (!ws.some(w => w.half) && ws.length !== drawn.length) continue;
    const perm = symmetryBetween(g, bare(ws), bare(drawn)); if (!perm) continue;
    const ids = g.atoms.map(A => A.id); const atoms = g.atoms.map(A => ({ ...A })); perm.forEach((to, from) => { atoms[to].id = ids[from]; });
    const graph = { atoms, bonds: g.bonds };
    return { scene: scene.drawing ? buildDrawing.from(graph, scene.place, scene.bonds, scene.wedges, scene.shared) : dress(graph, scene.p, scene.shared), arrows: ws };
  }
  return { scene, arrows: lists[0] };
}

/** Every scene of a run of steps from an opening one, or { error }. */
export function runSteps(scene, steps) {
  const out = [scene];
  for (const arrows of steps) { const next = advance(out[out.length - 1], arrows); if (next.error) return { error: next.error }; out.push(next); }
  return out;
}
/** The steps a stage plays once it is answered. */
export const playOf = stage => (stage.kind === 'arrows' ? stage.answer.steps : stage.after?.play || []);

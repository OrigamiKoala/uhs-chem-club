/**
 * chamber/grade.js — Is this answer right, and if not, what does the chamber show that disagrees? Pure.
 *
 * STAGE KINDS and what each one's answer looks like. A payload is what the student has done; an `answer` is the stage's.
 *   arrows   { arrows: [{ from, to }] }   answer: { steps: [[{ from, to, via? }], ...] }   one Submit per step; the scene moves on between
 *                                         `half: true` on the stage and on each arrow of its answer: every arrow moves one electron
 *   pick     { sites: [id] }              answer: { sites: [id] }                          as many as asked; order does not matter
 *   rank     { sites: [id] }              answer: { sites: [id] }                          tapped in order, first to last
 *   choice   { choice: id }               answer: { choice: id }                           stage.options: [{ id, label }] or, drawn, [{ id, mols }]
 *   number   { value: n }                 answer: { value, tol? }                          stage.unit
 * A site registers any further kind with `addKind` (a peak on a spectrum, say).
 *
 * Arrows and picks are compared through the molecule's symmetry: any of a methyl group's three hydrogens is the same answer. `exact: true`
 * on an answer turns that off (one named hydrogen, because of where it stands). `also: [...]` lists other right answers of the same shape.
 *
 * A miss carries a reason, never the answer. Reasons come in this order: the stage's own `misses` ([{ when, msg }]), what the arrows would
 * do to the molecule, then a plain line. `verify:chamber` fails a stage whose scripted slips only reach the plain line.
 */
import { applyArrows, plainArrows, fingerprint, siteOf, sameSite, siteId, partialCharges, nameOf } from './chem.js';

const KINDS = new Map();
/**
 * Register a kind: { grade(stage, scene, payload) -> verdict, solution(stage) -> payload, blank(payload) -> bool }.
 * Its picture and controls are registered with the runner (`addPanel` in `chamber.js`).
 */
export function addKind(name, kind) { if (KINDS.has(name)) throw new Error(`chamber kind "${name}" exists`); KINDS.set(name, kind); }
export const kindOf = name => KINDS.get(name) || null;
export const kindNames = () => [...KINDS.keys()];

const yes = () => ({ ok: true });
const no = (msg, generic = false) => ({ ok: false, msg, generic });
const notYet = msg => ({ ok: false, notYet: true, msg });

/** Grade a payload. `step` is which step of an arrows answer is being drawn. */
export function grade(stage, scene, payload, step = 0) {
  const K = KINDS.get(stage.kind);
  if (!K) throw new Error(`no chamber kind "${stage.kind}"`);
  if (K.blank(payload)) return notYet(stage.half ? 'Draw a half arrow from an electron to where it goes.' : K.ask || 'Nothing is marked yet.');
  if (stage.predict) return yes();
  const v = K.grade(stage, scene, payload, step);
  if (v.ok || v.notYet) return v;
  const own = (stage.misses || []).find(m => hits(m.when, payload, scene, step));
  return own ? no(own.msg) : v;
}
/** The payload that answers a stage (its first right answer). */
export const solutionOf = (stage, step = 0) => KINDS.get(stage.kind).solution(stage, step);
export const stepsOf = stage => (stage.kind === 'arrows' ? stage.answer.steps.length : 1);

/** Does a stage's miss rule match? `when` is a function, or any of { from, to, site, choice, value, first, step }, all of which must match. */
function hits(when, payload, scene, step) {
  if (typeof when === 'function') return Boolean(when(payload, scene, step));
  if (when.step !== undefined && when.step !== step) return false;
  const g = scene?.graph;
  if (when.from !== undefined || when.to !== undefined) {
    const same = (x, y, part) => x === undefined || sameSite(g, x, y) || fingerprint(g, { sites: [x] }) === fingerprint(g, { sites: [y] }) || (part && x === y);
    if (!(payload.arrows || []).some(w => same(when.from, w.from) && same(when.to, w.to))) return false;
  }
  if (when.site !== undefined && !(payload.sites || []).some(s => sameSite(g, s, when.site) || fingerprint(g, { sites: [s] }) === fingerprint(g, { sites: [when.site] }))) return false;
  if (when.first !== undefined && !(payload.sites?.length && sameSite(g, payload.sites[0], when.first))) return false;
  if (when.choice !== undefined && payload.choice !== when.choice) return false;
  if (when.value !== undefined && Math.abs(payload.value - when.value) > Math.abs(when.value) * 0.005 + 1e-9) return false;
  return true;
}

/* ------------------------------------------------------------------ arrows */

const sameArrows = (g, x0, y0, exact) => {
  const xs = plainArrows(g, x0); const ys = plainArrows(g, y0);
  if (xs.length !== ys.length) return false;
  const key = w => `${siteId(g, siteOf(g, w.from))}>${siteId(g, siteOf(g, w.to))}`;
  if (exact) { const a = xs.map(key).sort(); const b = ys.map(key).sort(); return a.every((k, i) => k === b[i]); }
  const bare = ws => ws.map(({ from, to }) => ({ from, to }));
  return fingerprint(g, { arrows: bare(xs) }) === fingerprint(g, { arrows: bare(ys) });
};

addKind('arrows', {
  ask: 'Draw an arrow from an electron pair to where it goes.',
  blank: p => !p?.arrows?.length,
  solution: (stage, step) => ({ arrows: stage.answer.steps[step].map(({ from, to, half }) => (half ? { from, to, half } : { from, to })) }),
  grade(stage, scene, payload, step) {
    const g = scene.graph; const want = stage.answer.steps[step];
    const right = [want, ...(stage.answer.also || []).map(a => a[step]).filter(Boolean)];
    if (right.some(ws => sameArrows(g, payload.arrows, ws, stage.answer.exact))) return yes();
    return no(...arrowReason(g, payload.arrows, want, stage));
  }
});

/** Why these arrows are not this step, from the molecule alone. */
function arrowReason(g, arrows, want, stage) {
  const turned = arrows.some(w => { const s = siteOf(g, w.from); const t = siteOf(g, w.to); return s?.kind === 'atom' && t && (t.kind !== 'atom' || want.some(x => sameSite(g, x.to, w.from))); });
  if (turned && stage.half) return ['A half arrow follows one electron: it starts at the electron or at a bond, and ends where the electron goes. One of yours runs the other way.'];
  if (turned) return ['An arrow follows the electrons: it starts at a pair and ends where the pair goes. One of yours runs the other way.'];
  const one = stage.half ? null : arrows.map(w => applyArrows(g, [w])).find(r => r.error && !r.graph);
  if (one) return [one.error];
  const out = applyArrows(g, arrows);
  if (out.error) return [out.error];
  if (stage.half) return arrows.length > want.length ? ['Fewer electrons than that move in one step.'] : ['Those electrons could move, but this is not the step the question asks for. Compare which bond breaks and which one forms.', true];
  // Every arrow drawn belongs to the step, but the step has more.
  const part = arrows.length < want.length && arrows.every(w => want.some(x => sameArrows(g, [w], [x], stage.answer.exact)));
  if (part) return ['Those pairs do move, but another pair moves in the same step.'];
  const q = partialCharges(g, stage.shared || []);
  for (const w of arrows) {
    const s = siteOf(g, w.from); const t = siteOf(g, w.to);
    if (s.kind === 'lp' && t.kind === 'atom' && q[t.a] < -0.05) return [`That ${nameOf(g, t.a)} is already electron-rich, so it does not attract another pair.`];
  }
  if (arrows.length > want.length) return ['Fewer pairs than that move in one step.'];
  return ['Those pairs could move, but this is not the step that happens here. Compare how electron-rich and electron-poor the atoms are.', true];
}

/* ------------------------------------------------------------------ picks */

const samePicks = (g, xs, ys, { exact, ordered }) => {
  if (xs.length !== ys.length) return false;
  if (exact) { const a = xs.map(x => siteId(g, siteOf(g, x))); const b = ys.map(x => siteId(g, siteOf(g, x))); if (!ordered) { a.sort(); b.sort(); } return a.every((k, i) => k === b[i]); }
  return fingerprint(g, { sites: xs, ordered }) === fingerprint(g, { sites: ys, ordered });
};
const pickKind = ordered => ({
  ask: ordered ? 'Tap the places in order.' : 'Tap a place on a molecule.',
  blank: p => !p?.sites?.length,
  solution: stage => ({ sites: [...stage.answer.sites] }),
  grade(stage, scene, payload) {
    const g = scene.graph; const opt = { exact: stage.answer.exact, ordered };
    if ([stage.answer.sites, ...(stage.answer.also || [])].some(s => samePicks(g, payload.sites, s, opt))) return yes();
    if (payload.sites.length < stage.answer.sites.length) return ordered ? notYet('Some places are not in the order yet.') : no('There are more than you have marked.');
    if (payload.sites.length > stage.answer.sites.length) return no('Some of those do not fit. There are fewer than you have marked.');
    return no(ordered ? 'That order does not match what the molecule shows.' : 'That is not the place the question asks about.', true);
  }
});
addKind('pick', pickKind(false));
addKind('rank', pickKind(true));

addKind('choice', {
  ask: 'Choose an answer first.',
  blank: p => !p?.choice,
  solution: stage => ({ choice: stage.answer.choice }),
  grade: (stage, scene, payload) => (payload.choice === stage.answer.choice ? yes() : no('That does not match what the molecule shows.', true))
});

addKind('number', {
  ask: 'Type a number first.',
  blank: p => !Number.isFinite(p?.value),
  solution: stage => ({ value: stage.answer.value }),
  grade: (stage, scene, payload) => (Math.abs(payload.value - stage.answer.value) <= (stage.answer.tol ?? 0) + 1e-9 ? yes() : no('That number does not match the molecule.', true))
});

/**
 * kits/atoms.js — The atom kit: particles, atoms and what holds them.
 *
 * ONE KIT, TWO SCALES, ONE SET OF RULES.
 *
 *   PARTICLE SCALE (Tallow `q2-core`): protons, neutrons and electrons are pieces you
 *   drag. A nucleus is built, or given as one fixed lump; electrons go onto shell
 *   trays; a gauge fixture reads the net charge off whatever is on the table.
 *
 *   BOND SCALE (Tallow `q1-grain` s5 and s6, and Ligar `q1-joins` and `q4-dots` in T1b):
 *   `atom` pieces. Dropping one on another ASKS THE PLANNER what happens. Nothing here
 *   decides an outcome. A join is `joinbench.js` `planJoin` (the join bench's own pure
 *   planner), read against the atoms' CURRENT shells, which are derived from the
 *   links that already stand; a drawing of pairs is `lewis.js` `planLewis`. A pair that
 *   holds stays; a pair that does not (a full shell, two metals) drifts apart on release
 *   and the planner's reason is shown. Any join may be attempted (plan §2.3).
 *
 * THE BOND-SCALE API T1b BUILDS ON
 *   piece kind `atom`, `props {el: 'Na'}`; optional `props.shells` (a prefilled stack),
 *   `props.mask` (the symbol is withheld, the face is only a tint), `props.lone`, `props.dots`
 *   (electrons drawn on it, for the Lewis reading). `state.opts.words` is 'plain' (no shell
 *   talk in a reason) or 'shells'; `state.opts.shells` draws the outer electrons on a face.
 *   A link is `{type: 'transfer'|'share', giver, moved, pairs, a, b}`:
 *     transfer  `giver` (an atom id) hands `moved` electrons to the other; both end charged
 *     share     `pairs` shared pairs sit between them (1 single, 2 double, 3 triple)
 *   Readings, all DERIVED from the structure so a split undoes a join by itself:
 *     readPiece(id, state)      {shells, outer, cap, room, full, lamp ('room'|'full'|'over'), charge}
 *     chargeOf(ids, state)      net charge of a cluster (the charge needle)
 *     closureOf(ids, state)     {closed, open}: has every atom nothing left to give or take (MgCl is open, MgCl₂ closed)
 *     formulaOf(ids, state)     'H₂O', 'MgCl₂', 'NaCl' ...
 *     countsOf(ids, state)      {H: 2, O: 1}
 *     lewisOf(ids, state)       `planLewis` of the cluster as drawn (bonds from the links)
 *     moleculesOf(state)        every cluster of two or more atoms off the scratch corner
 *   `SCRATCH` and `scratchCorner()` give every atom-kit table its play corner.
 *
 * THE LEWIS SLATE (Ligar `q4-dots`, T1b): a molecule's atoms and joints stand FIXED on a board (the `slate`
 * fixture); the tray's pieces (`pairs`, `single`, `lift`) are dealt onto a joint (a shared pair) or an atom (a lone
 * pair, a single electron) and go back to the tray. The dealing is `lewis.js` `addBond` / `addLone` / `addDot` /
 * `removeOne` (so the board's one rule, a hydrogen or fluorine shares one pair, is lewis.js's), the reading is
 * `planLewis` (`slateOf`), and what stands on a slate lives on its pieces' props (`pairs` on a joint, `lone` and
 * `dots` on an atom). `slateParts` / `slateLayout` build one; a charge chip (a fixture whose dial is `charge`)
 * sets the tray. A refused deal sends the tray piece home with the board's reason (`plan.home`).
 *
 * THE UNIT NEEDLE AND THE PAIR READING (Ligar `q1-joins`): a `needle` fixture with `props.cluster` reads the
 * net charge of everything joined to that piece; `pairRead(state, a, b)` is what a stage grades a pair it handed
 * over on (joined or not, by what, stray, filed where, the charge each carries). `table.opts.charges: false`
 * hides the plus and minus on a face until a stage introduces them.
 *
 * THE OTHER PIECES (the Tallow benches): dish, lens, cutter, shaker (the sampler scope's
 * three tools, laid on a dish by dragging), nucleus, specimen, detector, card, and the
 * fixtures `scope` (a power dial), `needle`, `beam`, `tester` and `reader`.
 *
 * T2 adds the `ion` kind (an atom that already carries a charge, `props {el, charge}`, which the charge
 * needle counts when it lies in the needle's zones) and the `plate` fixture (a label: `props.lines`, one
 * per row, printed flat), for Tallow `q4-ledger`.
 *
 * The scope's picture on a lens or a dish is `scope.js` `drawScopeField` itself; the cut
 * and the shake are its `planCut` / `planSettle`. The beam is `corebench.js` `planBeam`.
 */

import { registerKit } from './registry.js';
import { revealTable, isRevealed } from './commit-gate.js';
import { LIGAR_SKIN, buildAtomBall, buildToolCap, buildJointSocket, ligarDeck } from '../../engine/ligar-props.js';
import { planJoin as planPair, shellPlan } from '../../engine/joinbench.js';
import {
  VALENCE, MOLECULES, planLewis, linkKey as lewisKey, addBond, addLone, addDot, removeOne, gaugeLength, poseDrawing
} from '../../engine/lewis.js';
import { clusterOf, linkKey as pairKey, orbitSlot } from '../snap.js';
import { buildUnits, drawScopeField, planSettle, planCut, TINTS } from '../../engine/scope.js';
import { planBeam, packCore, CORE_TINTS } from '../../engine/corebench.js';
import { zOf, nameOf } from '../../engine/electrons.js';
import { EN } from '../../engine/vsepr.js';
import { PLATE_COLORS, plateText, mulberry32, hashId, lampMark } from '../../engine/plates.js';
import { buildScatterFoil, buildBeamSource, buildChargePlate } from '../../engine/lab-props.js';
import './atoms-tour-demos.js';
import { noteJoin, joinScene, paintJoinView } from './atoms-join.js';
import { sceneDress, paintScene, frame, memOf } from './lantern-scene.js';
import { beamScene, fieldScene } from './core-scenes.js';
import { makeTesterScene, paintTesterWindow, testerLayout } from './test-closeup.js';

export const ATOMS_KIT_ID = 'atoms';

/* ------------------------------------------------------------------
   THE ELEMENTS
   ------------------------------------------------------------------ */

const METALS = new Set(['Li', 'Be', 'Na', 'Mg', 'Al', 'K', 'Ca']);

const TINT_OF = {
  H: 'bone', He: 'pale', Li: 'pale', Be: 'bone', B: 'iron', C: 'iron', N: 'pale', O: 'rust', F: 'sand',
  Ne: 'pale', Na: 'pale', Mg: 'bone', Al: 'iron', Si: 'iron', P: 'sand', S: 'sand', Cl: 'sand', Ar: 'pale',
  K: 'pale', Ca: 'bone'
};

/** Printed ink that reads on each tint's fill. */
const INK = { bone: '#2b2620', sand: '#2b2316', pale: '#1d1a16', iron: '#dcd6cc', rust: '#e8dccb' };

/** The innermost shell holds two and every shell after it holds eight (the join bench's own rule). */
// Silver is drawn with its real shells (2, 8, 18, 18, 1): filling the 8-electron third shell, as the caps below do for the lighter
// metals, would leave its outer shell with 11 electrons and hide that silver loses just one.
const REAL_SHELLS = { 47: [2, 8, 18, 18, 1] };

export function shellsFor(z) {
  if (REAL_SHELLS[z]) return REAL_SHELLS[z].slice();
  const caps = [2, 8, 8, 18];
  const out = [];
  let left = z;
  for (const cap of caps) {
    if (left <= 0) break;
    const take = Math.min(left, cap);
    out.push(take);
    left -= take;
  }
  return out;
}

export function elementOf(sym) {
  const z = zOf(sym);
  if (z < 1) throw new Error(`atoms kit: "${sym}" is not an element`);
  return {
    sym, z, name: nameOf(sym), kind: METALS.has(sym) ? 'metal' : 'nonmetal',
    shells: shellsFor(z), tint: TINT_OF[sym] || 'pale'
  };
}

/** The scope's own table of what it has weighed (the sampler scope's `kinds`). `q1-grain` re-exports it. */
export const SCOPE_KINDS = {
  k01: { code: 'hydrogen (H)', mass: 1.0, size: 0.30, tint: 'bone', note: 'The lightest atom the scope has ever weighed.' },
  k02: { code: 'helium (He)', mass: 4.0, size: 0.38, tint: 'pale', note: 'Light and unreactive. Floats free as lone atoms.' },
  k06: { code: 'carbon (C)', mass: 12.0, size: 0.56, tint: 'iron', note: 'Dark and dry. Leaves a mark on anything it touches.' },
  k07: { code: 'nitrogen (N)', mass: 14.0, size: 0.54, tint: 'pale', note: 'Most of the air on this planet is this.' },
  k08: { code: 'oxygen (O)', mass: 16.0, size: 0.52, tint: 'rust', note: 'Small but heavy. Turns up in almost every sample here.' },
  k11: { code: 'sodium (Na)', mass: 23.0, size: 0.74, tint: 'pale', note: 'Large, soft and dull. Joins with almost anything.' },
  k12: { code: 'magnesium (Mg)', mass: 24.3, size: 0.72, tint: 'pale', note: 'Lightweight, pale metal.' },
  k16: { code: 'sulfur (S)', mass: 32.1, size: 0.64, tint: 'sand', note: 'Yellow. Slightly lighter than the chlorine it looks like.' },
  k17: { code: 'chlorine (Cl)', mass: 35.5, size: 0.66, tint: 'sand', note: 'Yellow and heavy. Sharp smell.' }
};

/** The symbol a scope kind id stands for ('k11' -> 'Na'). */
export function symOfKind(kindId) {
  return SCOPE_KINDS[kindId]?.code.match(/\(([A-Za-z]+)\)/)?.[1] || null;
}

const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
const subscript = n => String(n).split('').map(c => SUB[c]).join('');
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

/** How a formula writes its elements: a metal first, then the order that reads right for what these benches build. */
const FORMULA_ORDER = ['C', 'N', 'H', 'S', 'O', 'F', 'Cl', 'Br', 'I'];

/* ------------------------------------------------------------------
   WHAT AN ATOM IS, RIGHT NOW
   ------------------------------------------------------------------ */

const isAtom = p => p && p.kind === 'atom';

/**
 * The atom as the join bench's planner reads it: its kind and its shells as they stand,
 * which is its element's shells with every link it is in applied in order. Derived each
 * time, so splitting a join undoes it.
 */
export function atomView(piece, state) {
  const el = elementOf(piece.props.el);
  const shells = (piece.props.shells || el.shells).slice();
  for (const link of Object.values(state.links)) {
    if (link.a !== piece.id && link.b !== piece.id) continue;
    if (link.type === 'share') {
      shells[shells.length - 1] += link.pairs;
    } else if (link.type === 'transfer') {
      if (link.giver === piece.id) {
        shells[shells.length - 1] -= link.moved;
        if (shells[shells.length - 1] <= 0) shells.pop();
      } else {
        shells[shells.length - 1] += link.moved;
      }
    }
  }
  return { kind: el.kind, shells };
}

/** The charge an atom carries from the links it is in. */
function atomCharge(piece, state) {
  let q = 0;
  for (const link of Object.values(state.links)) {
    if (link.type !== 'transfer' || (link.a !== piece.id && link.b !== piece.id)) continue;
    q += link.giver === piece.id ? link.moved : -link.moved;
  }
  return q;
}

function readAtom(piece, state) {
  const view = atomView(piece, state);
  const plan = shellPlan(view);
  const over = plan.outer > plan.cap;
  return {
    shells: view.shells, outer: plan.outer, cap: plan.cap, room: Math.max(0, plan.room), full: plan.full,
    lamp: over ? 'over' : plan.full ? 'full' : 'room',
    charge: atomCharge(piece, state)
  };
}

/** An atom's reading: `{shells, outer, cap, room, full, lamp, charge}` ({} for anything that is not an atom). */
export function readPiece(id, state) {
  const p = state.pieces[id];
  return isAtom(p) ? readAtom(p, state) : {};
}

const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Why a pair does not hold, in the words the stage's wording mode allows. */
function whyNot(plan, a, b, state) {
  const shells = state.opts?.words === 'shells';
  const va = atomView(a, state);
  const vb = atomView(b, state);
  const fa = shellPlan(va).full;
  const fb = shellPlan(vb).full;
  const na = nameOf(a.props.el);
  const nb = nameOf(b.props.el);
  if (plan.reason === 'both-give') {
    return shells ? 'Two metals both hand electrons away, so neither takes any.' : 'Both of these give and neither will take.';
  }
  if (fa && fb) return shells ? 'Both outer shells are already full.' : 'Neither has space for anything more.';
  if (fa) return shells ? `${cap1(na)}'s outer shell is already full.` : `${cap1(na)} has no room left.`;
  if (fb) return shells ? `${cap1(nb)}'s outer shell is already full.` : `${cap1(nb)} has no room left.`;
  return 'Nothing holds between those two.';
}

/** Hold or not: the join bench's planner against the atoms' shells as they stand. */
function planBond(a, b, state) {
  const plan = planPair({ left: atomView(a, state), right: atomView(b, state) });
  if (plan.type === 'none') return { holds: false, reason: whyNot(plan, a, b, state) };
  const giver = plan.type === 'transfer' ? (plan.giverSide === 'left' ? a.id : b.id) : null;
  const link = { type: plan.type, giver, moved: plan.moved || 0, pairs: plan.pairs || 0, a: a.id, b: b.id };
  const shells = state.opts?.words === 'shells';
  let reason;
  if (plan.type === 'transfer') {
    const g = nameOf((giver === a.id ? a : b).props.el);
    reason = shells ? `${cap1(g)} hands its outer electron${plan.moved > 1 ? 's' : ''} over.` : `${cap1(g)} gives and the other takes.`;
  } else {
    reason = shells ? `They share ${plan.pairs === 1 ? 'a pair' : `${plan.pairs} pairs`} of electrons.` : 'They hold.';
  }
  return { holds: true, reason, link };
}

/* ------------------------------------------------------------------
   CLUSTERS: FORMULA, COUNTS, CHARGE, LEWIS
   ------------------------------------------------------------------ */

/** {H: 2, O: 1} for the atoms among `ids`. */
export function countsOf(ids, state) {
  const out = {};
  for (const id of ids) {
    const p = state.pieces[id];
    if (isAtom(p)) out[p.props.el] = (out[p.props.el] || 0) + 1;
  }
  return out;
}

export function formulaFrom(counts) {
  const syms = Object.keys(counts);
  if (!syms.length) return null;
  const rank = s => (METALS.has(s) ? -1000 + zOf(s) : (FORMULA_ORDER.indexOf(s) >= 0 ? FORMULA_ORDER.indexOf(s) : 100 + zOf(s)));
  syms.sort((x, y) => rank(x) - rank(y));
  return syms.map(s => s + (counts[s] > 1 ? subscript(counts[s]) : '')).join('');
}

export function formulaOf(ids, state) {
  return formulaFrom(countsOf(ids, state));
}

export function chargeOf(ids, state) {
  let q = 0;
  for (const id of ids) {
    const p = state.pieces[id];
    if (!p) continue;
    if (isAtom(p)) q += atomCharge(p, state);
    else if (p.kind === 'ion') q += p.props.charge || 0;
    else if (p.kind === 'proton') q += 1;
    else if (p.kind === 'electron') q -= 1;
  }
  return q;
}

/**
 * Is every atom in the cluster finished: nothing left to give or take (a full outer shell; a metal that has
 * handed its last shell over is left with a full one beneath)? `MgCl` is not (the magnesium still holds one to give); `MgCl₂` is.
 * `open` lists the atoms that still have room or a spare. Derived, so a split reopens it.
 */
export function closureOf(ids, state) {
  const open = [];
  for (const id of ids) {
    const p = state.pieces[id];
    if (!isAtom(p)) continue;
    if (!shellPlan(atomView(p, state)).full) open.push(id);
  }
  return { closed: open.length === 0, open };
}

/**
 * `planLewis` of a cluster as it is drawn: the shared pairs on its links, the lone pairs and
 * dots on its atoms (`props.lone`, `props.dots`, which T1b's slate drops set). The molecule is
 * built from the cluster, so a stage can ask any structure the player made.
 */
export function lewisOf(ids, state) {
  const atoms = ids.filter(id => isAtom(state.pieces[id])).sort();
  const index = Object.fromEntries(atoms.map((id, i) => [id, i]));
  const links = [];
  const placed = { bonds: {}, lone: {}, dots: {} };
  for (const link of Object.values(state.links)) {
    if (!(link.a in index) || !(link.b in index)) continue;
    const i = index[link.a];
    const j = index[link.b];
    links.push([Math.min(i, j), Math.max(i, j)]);
    if (link.type === 'share') placed.bonds[lewisKey(i, j)] = link.pairs;
  }
  atoms.forEach((id, i) => {
    const p = state.pieces[id];
    if (p.props.lone) placed.lone[i] = p.props.lone;
    if (p.props.dots) placed.dots[i] = p.props.dots;
  });
  const mol = { id: 'built', syms: atoms.map(id => state.pieces[id].props.el), pos: atoms.map(() => [0.5, 0.5]), links, charge: chargeOf(atoms, state) };
  return { mol, placed, read: planLewis(mol, placed) };
}

/** Every cluster of two or more atoms that is not scratch, as `{ids, counts, formula, charge}`. */
export function moleculesOf(state) {
  const seen = new Set();
  const out = [];
  for (const id of Object.keys(state.pieces).sort()) {
    const p = state.pieces[id];
    if (seen.has(id) || !isAtom(p) || p.props.scratch || p.hidden) continue;
    const ids = [];
    const queue = [id];
    seen.add(id);
    while (queue.length) {
      const cur = queue.pop();
      ids.push(cur);
      for (const n of state.pieces[cur].joinedTo) if (!seen.has(n) && isAtom(state.pieces[n])) { seen.add(n); queue.push(n); }
    }
    if (ids.length < 2) continue;
    ids.sort();
    out.push({ ids, counts: countsOf(ids, state), formula: formulaOf(ids, state), charge: chargeOf(ids, state) });
  }
  return out;
}

/**
 * What happened between two atoms a stage handed over as a PAIR (each partner has the other's id): are they
 * joined to each other, by what (`transfer` or `share`, with the counts the planner gave), is either joined to
 * anything else (`stray`), where each stands, and the charge each carries. Derived from the links, so a split
 * undoes it. A stage grades on this; it never declares what a pair does.
 */
export function pairRead(state, aId, bId) {
  const pa = state.pieces[aId];
  const pb = state.pieces[bId];
  const link = state.links[pairKey(aId, bId)] || null;
  const joined = Boolean(pa.joinedTo.includes(bId) && link);
  const other = (p, mate) => p.joinedTo.some(n => n !== mate && isAtom(state.pieces[n]));
  return {
    joined,
    stray: other(pa, bId) || other(pb, aId),
    type: joined ? link.type : null,
    pairs: joined && link.type === 'share' ? link.pairs : 0,
    moved: joined && link.type === 'transfer' ? link.moved : 0,
    zones: [pa.zone, pb.zone],
    charges: [atomCharge(pa, state), atomCharge(pb, state)]
  };
}

/* ------------------------------------------------------------------
   THE PARTICLE SCALE: READINGS
   ------------------------------------------------------------------ */

/**
 * The charge needle: protons against electrons. `fixture.props = {zones: [zone keys of the atom],
 * nucleus: id of a fixed nucleus lump}`. Whatever is not in those zones is not on the atom.
 */
export function needleReading(state, fixtureId) {
  const f = state.fixtures[fixtureId];
  if (!f) return 0;
  // A needle clipped on a piece (Ligar's unit needle) reads the net charge of everything joined to it.
  if (f.props.cluster) return state.pieces[f.props.cluster] ? chargeOf(clusterOf(state, f.props.cluster), state) : 0;
  const zones = new Set(f.props.zones || []);
  let q = 0;
  const lump = f.props.nucleus && state.pieces[f.props.nucleus];
  if (lump && !lump.hidden) q += lump.props.p || 0;
  for (const p of Object.values(state.pieces)) {
    if (p.hidden || !p.zone || !zones.has(p.zone)) continue;
    if (p.kind === 'proton') q += 1;
    else if (p.kind === 'electron') q -= 1;
    else if (p.kind === 'ion') q += p.props.charge || 0;
  }
  return q;
}

/**
 * The mass measurement: protons and neutrons weigh 1 each; electrons weigh basically nothing.
 * `fixture.props = {zones: [zone keys of the atom], nucleus: id of fixed nucleus lump}`.
 */
export function massReading(state, fixtureId) {
  const f = state.fixtures[fixtureId];
  if (!f) return 0;
  const zones = new Set(f.props.zones || []);
  let m = 0;
  const lump = f.props.nucleus && state.pieces[f.props.nucleus];
  if (lump && !lump.hidden) {
    m += (lump.props.p || 0) + (lump.props.n || 0);
  }
  for (const p of Object.values(state.pieces)) {
    if (p.hidden || !p.zone || !zones.has(p.zone)) continue;
    if (p.kind === 'proton' || p.kind === 'neutron') m += 1;
  }
  return m;
}

/** How many pieces of a kind stand in a zone. */
export function countIn(state, zone, kind) {
  return Object.values(state.pieces).filter(p => !p.hidden && p.zone === zone && (!kind || p.kind === kind)).length;
}

/**
 * What the tester does when it pushes a partner at a sample: a ring with one spare gives that
 * spare away, a ring one short of full takes one on, a full ring does neither. It is the tester's
 * model, run only against the clean cases a stage sets out.
 */
export function behaviourOf(rings) {
  if (!rings || !rings.length) return 'inert';
  const outer = rings[rings.length - 1];
  const room = rings.length === 1 ? 2 : 8;
  if (outer === room) return 'inert';
  if (outer <= 2) return 'gives';
  return 'takes';
}

/** The shots the beam sends a specimen: through, turned aside, straight back (the core bench's own planner). */
export function beamCounts(specimenId) {
  const plan = planBeam(specimenId);
  return { shots: plan.shots, wide: plan.wide, back: plan.back, through: plan.shots - plan.wide - plan.back };
}

/* ------------------------------------------------------------------
   THE LEWIS SLATE (Ligar `q4-dots`)

   A slate is a molecule's atoms laid out FIXED on the table, a joint at every place a pair could go
   between two of them, and a tray of exactly the electrons the molecule has. The player deals pairs
   from the tray with a piece (`pairs`, or `single` for a lone electron): dropped on a joint it makes
   a shared pair, dropped on an atom a lone pair; `lift` takes one back. Nothing arranges anything:
   the dealing is `lewis.js` `addBond` / `addLone` / `addDot` / `removeOne`, the reading is
   `planLewis`, and the board's one rule (a hydrogen or fluorine atom shares one pair) is `addBond`'s.
   What a slate holds lives on its pieces' `props` (`pairs` on a joint, `lone` and `dots` on an atom),
   so a script that deals it and a drag that deals it are the same table.
   ------------------------------------------------------------------ */

const DISPENSERS = new Set(['pairs', 'single', 'lift', 'three', 'fcstamp', 'mark', 'gauge']);

/**
 * Everything a stage grades a slate on, read off its pieces: `{mol, placed, charge, read, left, total,
 * used, atoms: [ids], joints: [ids]}`. `read` is `planLewis`'s own reading. The tray's size follows the
 * charge: a slate with a charge chip (`fixture.props.chip`) takes the chip's dial.
 */
export function slateOf(state, slateId) {
  const f = state.fixtures[slateId];
  if (!f || f.kind !== 'slate') return null;
  const mol = MOLECULES[f.props.mol];
  const placed = { bonds: {}, lone: {}, dots: {} };
  f.props.atoms.forEach((id, i) => {
    const p = state.pieces[id];
    if (p.props.lone) placed.lone[i] = p.props.lone;
    if (p.props.dots) placed.dots[i] = p.props.dots;
  });
  for (const [jid, i, j] of f.props.joints) {
    const n = state.pieces[jid].props.pairs || 0;
    if (n) placed.bonds[lewisKey(i, j)] = n;
  }
  const chip = f.props.chip && state.fixtures[f.props.chip];
  const charge = chip ? chip.dials.charge.value : mol.charge;
  const read = planLewis(mol, placed, charge);
  return {
    fixture: f, mol, placed, charge, read, left: read.left, total: read.total, used: read.total - read.left,
    atoms: f.props.atoms.slice(), joints: f.props.joints.map(j => j[0])
  };
}

/** The slate a piece stands on, or null. */
const slateIdOf = p => (p && p.props && p.props.slate) || null;

/** One atom of a slate as the lamp reads it: `{i, sym, around, lamp, lone, dots, shared, fc, goal}`. */
function slateAtom(p, state) {
  const sl = slateOf(state, slateIdOf(p));
  const i = sl.atoms.indexOf(p.id);
  const a = sl.read.atoms[i];
  return { ...a, goal: a.sym === 'H' ? 2 : 8 };
}

/**
 * What dropping a dispenser on a piece does: the lewis planner's answer, written back as props.
 * A refusal sends the dispenser home with the board's own reason; a deal `once` and returns too.
 */
function planDeal(a, b, state) {
  const refuse = reason => ({ holds: false, home: true, reason });
  const slateId = slateIdOf(b);
  const sl = slateId && (b.kind === 'atom' || b.kind === 'joint') ? slateOf(state, slateId) : null;
  if (!sl) return refuse('Place that on the workspace.');
  const done = (placed, reason) => {
    if (b.kind === 'joint') {
      return { holds: true, once: true, set: { b: { pairs: placed.bonds[lewisKey(b.props.i, b.props.j)] || 0 } }, reason };
    }
    const i = sl.atoms.indexOf(b.id);
    return { holds: true, once: true, set: { b: { lone: placed.lone[i] || 0, dots: placed.dots[i] || 0 } }, reason };
  };
  const target = b.kind === 'joint' ? { kind: 'link', a: b.props.i, b: b.props.j } : { kind: 'atom', i: sl.atoms.indexOf(b.id) };

  // THE SLATE'S READERS (Ligar `q5-resonance`). They deal nothing: each shows a reading the planner already holds.
  //   fcstamp  on an atom: its formal charge is printed on it (live, so a change of drawing changes it)
  //   mark     on an atom: a plus mark stays on it, or comes off if it was there
  //   gauge    on a joint with a pair in it: the length the molecule measures there (lewis.js `gaugeLength`), which is
  //            the real molecule's and not the drawing's
  if (a.kind === 'fcstamp') {
    if (b.kind !== 'atom') return refuse('Place the formal-charge probe on an atom.');
    return { holds: true, once: true, set: { b: { stamped: true } }, reason: 'The atom shows its formal charge.' };
  }
  if (a.kind === 'mark') {
    if (b.kind !== 'atom') return refuse('The mark goes on an atom.');
    return { holds: true, once: true, set: { b: { marked: !b.props.marked } }, reason: b.props.marked ? 'The mark came off.' : 'The mark is on the atom.' };
  }
  if (a.kind === 'gauge') {
    if (b.kind !== 'joint') return refuse('The length meter goes across a bond.');
    if (!(b.props.pairs > 0)) return refuse('There is no bond there to measure.');
    const len = gaugeLength(sl.mol, sl.placed, lewisKey(b.props.i, b.props.j));
    if (len == null) return refuse('There is no bond there to measure.');
    return { holds: true, once: true, set: { b: { measured: true } }, reason: 'The meter printed the measured length.' };
  }
  if (a.kind === 'three') {
    if (b.kind !== 'atom') return refuse('Lone pairs go on an atom.');
    const n = Math.min(3, Math.floor(sl.left / 2));
    if (n < 1) return refuse('The tray has no pair left.');
    let placed = sl.placed;
    for (let k = 0; k < n; k++) placed = addLone(placed, target.i).placed;
    return done(placed, `${n === 1 ? 'A pair' : `${n} pairs`} went onto the atom.`);
  }

  if (a.kind === 'lift') {
    const r = removeOne(sl.mol, sl.placed, target);
    return r.refused ? refuse(r.refused) : done(r.placed, 'Something went back to the tray.');
  }
  if (a.kind === 'single') {
    if (b.kind !== 'atom') return refuse('A single electron goes on one atom.');
    if (sl.left < 1) return refuse('The tray has no electron left.');
    return done(addDot(sl.placed, target.i).placed, 'A single electron went onto the atom.');
  }
  // a pair
  if (sl.left < 2) return refuse(sl.fixture.props.loose ? 'No electrons are left to place.' : 'The tray has no pair left.');
  if (b.kind === 'joint') {
    const r = addBond(sl.mol, sl.placed, target.a, target.b);
    return r.refused ? refuse(r.refused) : done(r.placed, 'A pair went into the joint between two atoms.');
  }
  return done(addLone(sl.placed, target.i).placed, 'A pair went onto the atom.');
}

/**
 * Where a molecule's atoms stand on the table: `lewis.js`'s own layout (the unit square), or the stage's
 * `pos` (the same unit points, in the molecule's atom order), centred on (cx, cy) and `size` units across.
 */
export function slateLayout(molKey, cx, cy, size, pos = null) {
  const P = pos || MOLECULES[molKey].pos;
  const r1 = v => Math.round(v * 10) / 10;
  return P.map(([px, py]) => ({ x: r1(cx + (px - 0.5) * size), y: r1(cy + (py - 0.5) * size) }));
}

/**
 * The pieces and the fixture of one slate, for a stage to spread into its table. `points` are where the
 * atoms stand (`slateLayout`); a joint stands midway between the two atoms it joins. The fixture is the
 * board round them, sized to the atoms with room above for the tray's count. A stage that adjusts the
 * charge names its chip (a fixture whose dial is `charge`).
 */
export function slateParts(id, molKey, points, { chip = null, prefill = null, hideTotal = false } = {}) {
  const mol = MOLECULES[molKey];
  const r1 = v => Math.round(v * 10) / 10;
  // `prefill` is a drawing (`lewis.js` `drawing(bonds, lone, dots)`) already standing on the slate when the stage
  // begins: a skeleton to put electrons round, or a finished drawing to read. It is written onto the pieces' props
  // exactly as a deal would write it, so the tray is counted against it by `slateOf`.
  const pre = prefill || { bonds: {}, lone: {}, dots: {} };
  const atoms = mol.syms.map((el, i) => ({
    id: `${id}${i}`, kind: 'atom', label: el, r: SLATE_R, fixed: true, at: { ...points[i] },
    props: { el, slate: id, ...(pre.lone[i] ? { lone: pre.lone[i] } : {}), ...(pre.dots[i] ? { dots: pre.dots[i] } : {}) }
  }));
  const joints = mol.links.map(([i, j]) => ({
    id: `${id}j${i}${j}`, kind: 'joint', label: 'Joint', r: JOINT_R, fixed: true,
    at: { x: r1((points[i].x + points[j].x) / 2), y: r1((points[i].y + points[j].y) / 2) },
    props: { slate: id, a: `${id}${i}`, b: `${id}${j}`, i, j, ...(pre.bonds[lewisKey(i, j)] ? { pairs: pre.bonds[lewisKey(i, j)] } : {}) }
  }));
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  // Expand slate boundaries so electron pairs / lone pairs are not hidden under the timber frame or corner straps.
  const b = { x0: Math.min(...xs) - SLATE_R - 5.5, x1: Math.max(...xs) + SLATE_R + 5.5, y0: Math.min(...ys) - SLATE_R - 8.6, y1: Math.max(...ys) + SLATE_R + 6 };
  const fixture = {
    id, kind: 'slate', label: mol.label, noRun: true,
    at: { x: r1((b.x0 + b.x1) / 2), y: r1((b.y0 + b.y1) / 2) }, size: { w: r1(b.x1 - b.x0), h: r1(b.y1 - b.y0) },
    props: { mol: molKey, atoms: atoms.map(a => a.id), joints: joints.map((j, k) => [j.id, mol.links[k][0], mol.links[k][1]]), ...(chip ? { chip } : {}), ...(hideTotal ? { hideTotal } : {}) }
  };
  return { pieces: [...atoms, ...joints], fixture };
}

/** The radius of a slate's atoms and joints: targets, never grabbed (a slate's pieces are fixed). */
export const SLATE_R = 4.4;
export const JOINT_R = 3;

/* ------------------------------------------------------------------
   THE LOOSE SLATE (Ligar `q4-dots`, rebuilt 2026-11-21)

   The same board, but its atoms are not pinned where the molecule puts them. They start apart in a row,
   and the player bonds two by dragging one onto the other: a pair is shared between them (`addBond`, the
   same deal a pair dropped in a joint makes). After every action the board arranges itself
   (`settleLooseSlates`, the kit's `settle`): each bonded group stands round its most-bonded atom with its
   bonds and lone pairs spaced evenly (`lewis.js` `poseDrawing`), and unbonded atoms wait in a row along the
   far edge. A joint stands only where a bond is (a pair dropped on it shares one more; Remove takes one
   back); an empty one is hidden. Nothing is arranged for the player: only where things are DRAWN moves.
   ------------------------------------------------------------------ */

/** The band along a loose slate's far edge that holds its name and its count, in table units. */
const LOOSE_HEAD = 6.5;
/** How far a lone pair's dots stand from the middle of its atom, past the atom's rim. */
const LONE_OUT = 2.6;

/**
 * Where a loose slate's atoms and joints stand for a drawing: `{atoms: [{x, y}], joints: {jid: {x, y, hidden}}}`.
 * `f` is the slate fixture (its rect and `props.loose`), `r` the atoms' radius.
 */
function looseLayout(f, placed, r) {
  const mol = MOLECULES[f.props.mol];
  const pose = poseDrawing(mol, placed);
  const x0 = f.at.x - f.size.w / 2 + 2;
  const x1 = f.at.x + f.size.w / 2 - 2;
  const y0 = f.at.y - f.size.h / 2 + LOOSE_HEAD;
  const y1 = f.at.y + f.size.h / 2 - 1.5;
  const out = new Array(mol.syms.length).fill(null);
  const reach = i => r + ((placed.lone[i] || 0) + (placed.dots[i] || 0) ? LONE_OUT + 1.6 : 0.6);
  // The parked row: along the far edge when something is bonded, through the middle when nothing is.
  const row = pose.parked;
  const rowY = pose.comps.length ? y0 + r + 1.6 : (y0 + y1) / 2;
  const pitch = Math.min(2 * r + 9, (x1 - x0) / Math.max(1, row.length));
  row.forEach((i, k) => { out[i] = { x: (x0 + x1) / 2 + (k - (row.length - 1) / 2) * pitch, y: rowY }; });
  if (pose.comps.length) {
    const top = row.length ? rowY + r + 3 : y0;
    // Each bonded group's extent at a bond length of one, then the bond length the space allows.
    const ext = pose.comps.map(c => ({
      c,
      minX: Math.min(...c.map(i => pose.pos[i].x)), maxX: Math.max(...c.map(i => pose.pos[i].x)),
      minY: Math.min(...c.map(i => pose.pos[i].y)), maxY: Math.max(...c.map(i => pose.pos[i].y)),
      pad: Math.max(...c.map(reach))
    }));
    const want = f.props.loose.reach || 15;
    const gap = 4;
    const fitW = L => ext.reduce((w, e) => w + (e.maxX - e.minX) * L + 2 * e.pad, 0) + gap * (ext.length - 1);
    const fitH = L => Math.max(...ext.map(e => (e.maxY - e.minY) * L + 2 * e.pad));
    let L = want;
    while (L > 2 * r + 2.5 && (fitW(L) > x1 - x0 || fitH(L) > y1 - top)) L -= 0.5;
    let x = (x0 + x1) / 2 - fitW(L) / 2;
    const midY = (top + y1) / 2;
    for (const e of ext) {
      const cx = x + e.pad - e.minX * L;
      const cy = midY - ((e.minY + e.maxY) / 2) * L;
      for (const i of e.c) out[i] = { x: cx + pose.pos[i].x * L, y: cy + pose.pos[i].y * L };
      x += (e.maxX - e.minX) * L + 2 * e.pad + gap;
    }
  }
  const r1 = v => Math.round(v * 100) / 100;
  const atoms = out.map(p => ({ x: r1(p.x), y: r1(p.y) }));
  const joints = {};
  for (const [jid, i, j] of f.props.joints) {
    joints[jid] = { x: r1((atoms[i].x + atoms[j].x) / 2), y: r1((atoms[i].y + atoms[j].y) / 2), hidden: !((placed.bonds[lewisKey(i, j)] || 0) > 0) };
  }
  return { atoms, joints, lone: pose.lone };
}

/**
 * A loose slate's pieces and fixture inside the rectangle `rect` ({x0, y0, x1, y1}, table units): its atoms
 * start apart in a row. `bond` is the bond length it draws when there is room; `r` its atoms' radius.
 */
export function looseSlateParts(id, molKey, rect, { bond = 15, r = SLATE_R, hideTotal = false } = {}) {
  const mol = MOLECULES[molKey];
  const r1 = v => Math.round(v * 10) / 10;
  const fixture = {
    id, kind: 'slate', label: mol.label, noRun: true,
    at: { x: r1((rect.x0 + rect.x1) / 2), y: r1((rect.y0 + rect.y1) / 2) }, size: { w: r1(rect.x1 - rect.x0), h: r1(rect.y1 - rect.y0) },
    props: {
      mol: molKey, loose: { reach: bond }, atoms: mol.syms.map((_, i) => `${id}${i}`),
      joints: mol.links.map(([i, j]) => [`${id}j${i}${j}`, i, j]), ...(hideTotal ? { hideTotal } : {})
    }
  };
  const lay = looseLayout(fixture, { bonds: {}, lone: {}, dots: {} }, r);
  const atoms = mol.syms.map((el, i) => ({ id: `${id}${i}`, kind: 'atom', label: el, r, at: { ...lay.atoms[i] }, props: { el, slate: id } }));
  const joints = mol.links.map(([i, j]) => {
    const jid = `${id}j${i}${j}`;
    return { id: jid, kind: 'joint', label: 'Bond', r: JOINT_R, fixed: true, hidden: true, at: { x: lay.joints[jid].x, y: lay.joints[jid].y }, props: { slate: id, a: `${id}${i}`, b: `${id}${j}`, i, j } };
  });
  return { pieces: [...atoms, ...joints], fixture };
}

/** The kit's `settle`: every loose slate on the table arranges itself round the drawing it now holds. */
function settleLooseSlates(state) {
  for (const f of Object.values(state.fixtures || {})) {
    if (f.kind !== 'slate' || !f.props?.loose) continue;
    const sl = slateOf(state, f.id);
    const r = state.pieces[f.props.atoms[0]]?.r || SLATE_R;
    const lay = looseLayout(f, sl.placed, r);
    f.props.atoms.forEach((id, i) => {
      const p = state.pieces[id];
      p.at = { ...lay.atoms[i] };
      p.home = { ...lay.atoms[i] };
      p.zone = null;
      if (p.joinedTo?.length) p.joinedTo = [];
    });
    for (const [jid] of f.props.joints) {
      const jp = state.pieces[jid];
      jp.at = { x: lay.joints[jid].x, y: lay.joints[jid].y };
      jp.home = { ...jp.at };
      jp.hidden = lay.joints[jid].hidden;
    }
  }
}

/**
 * One atom of a loose slate dropped on another of the same slate: they share one more pair, exactly as a pair
 * dropped in the joint between them would (`addBond`). The atom goes back and the board arranges itself.
 */
function planAtomDrop(a, b, state) {
  const refuse = reason => ({ holds: false, home: true, reason });
  const sl = slateOf(state, a.props.slate);
  const i = sl.atoms.indexOf(a.id);
  const j = sl.atoms.indexOf(b.id);
  const jt = sl.fixture.props.joints.find(([, x, y]) => (x === i && y === j) || (x === j && y === i));
  if (!jt) return refuse(`In ${sl.mol.label}, those two atoms are not bonded to each other.`);
  if (sl.left < 2) return refuse('No electrons are left to place.');
  const r = addBond(sl.mol, sl.placed, i, j);
  if (r.refused) return refuse(r.refused);
  const n = r.placed.bonds[lewisKey(i, j)];
  return {
    holds: true, once: true, setPieces: { [jt[0]]: { pairs: n } },
    reason: n === 1 ? 'The two atoms share an electron pair: a bond.' : `The two atoms now share ${n} electron pairs.`
  };
}

/* ------------------------------------------------------------------
   THE SCOPE'S PICTURE OF A DISH
   ------------------------------------------------------------------ */

const PICTURES = new Map();

/** The units a dish holds, fresh, after whatever has been done to it (a cut, a shake). */
function dishSample(dish) {
  const s = dish.props.sample;
  const key = `${s.id}|${JSON.stringify(s.particles)}|${dish.props.cut || ''}|${dish.props.settled ? 1 : 0}`;
  if (!PICTURES.has(key)) {
    let units = buildUnits(s, SCOPE_KINDS);
    if (dish.props.cut === 'broke') {
      const res = planCut(units, s.id);
      units = (res.units || units).map(u => ({ ...u, x: u.tx, y: u.ty }));
    } else if (dish.props.cut === 'scatter') {
      planCut(units, s.id);
      units = units.map(u => ({ ...u, x: u.tx, y: u.ty }));
    }
    if (dish.props.settled) {
      planSettle(units, SCOPE_KINDS);
      units = units.map(u => ({ ...u, x: u.tx, y: u.ty }));
    }
    PICTURES.set(key, units);
  }
  return { ...s, units: PICTURES.get(key) };
}

/** What a cutter does to a dish's sample, by the scope's planner: 'none', 'broke' or 'scatter'. */
export function cutResult(sample) {
  return planCut(buildUnits(sample, SCOPE_KINDS), sample.id).result;
}

/** How many separate layers the shaker leaves a sample in (the scope's planner). */
export function layersOf(sample) {
  return new Set(buildUnits(sample, SCOPE_KINDS).map(u => u.signature)).size;
}

/** The power the scope's dial stands at. */
function scopePower(state) {
  const f = Object.values(state.fixtures).find(x => x.kind === 'scope');
  return f ? f.dials.power.value : 1;
}

/** The dish a lens lies on, or null. */
export function dishUnder(lensId, state, at) {
  const lens = state.pieces[lensId];
  if (!lens) return null;
  for (const n of lens.joinedTo) if (state.pieces[n]?.kind === 'dish') return state.pieces[n];
  const pos = at || lens.at;
  if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
    for (const p of Object.values(state.pieces)) {
      if (p.kind === 'dish' && p.at && !p.hidden) {
        if (Math.hypot(p.at.x - pos.x, p.at.y - pos.y) <= 12) return p;
      }
    }
  }
  return null;
}

/** The picture a dish shows right now, as `{units, power, resolved}` for the scope's drawing. */
export function dishPicture(dish, power) {
  const sample = dishSample(dish);
  return { sample, power, detail: Math.max(0, Math.min(3, power - (sample.floorPower - 3))) };
}

/* ------------------------------------------------------------------
   PAINTING (the drawn table and the built table's faces call the same functions)
   ------------------------------------------------------------------ */

const AMBER = PLATE_COLORS.amber;

function disc(ctx, x, y, r, fill, stroke, lw = 1) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

/** A plus or a minus, stencilled; a charged piece is told apart by the mark, never by a colour. */
function stencil(ctx, x, y, r, sign) {
  const a = r * 0.52;
  ctx.strokeStyle = 'rgba(16, 15, 13, 0.85)';
  ctx.lineWidth = Math.max(1.4, r * 0.24);
  ctx.beginPath();
  ctx.moveTo(x - a, y);
  ctx.lineTo(x + a, y);
  if (sign === '+') { ctx.moveTo(x, y - a); ctx.lineTo(x, y + a); }
  ctx.stroke();
}

function clipDisc(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
}

/** The scope's drawing, into a disc of radius `r` at (x, y), clipped so nothing outside is touched. */
function scopePicture(ctx, x, y, r, dish, power) {
  const pic = dishPicture(dish, power);
  const s = r * 2;
  ctx.save();
  clipDisc(ctx, x, y, r);
  ctx.translate(x - r, y - r);
  drawScopeField(ctx, { w: s, h: s, sample: pic.sample, kinds: SCOPE_KINDS, power: pic.power });
  ctx.restore();
}

/** A neat plaque along the foot of a disc, clipped to the rim and sized so the picture above is never crowded. */
function footLabel(ctx, x, y, r, text, size) {
  if (!text) return;
  const ly = y + r * 0.68;
  const px = Math.max(7, Math.min(size || Math.round(r * 0.22), Math.round(r * 0.24)));
  const h = Math.round(px * 1.35);
  // Chord at ly: circle half-width is sqrt(r^2 - (0.68*r)^2) ≈ 0.73 * r
  const maxW = r * 1.36;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.94, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = 'rgba(13, 12, 10, 0.82)';
  const bx = x - maxW / 2;
  const by = ly - h / 2;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(bx, by, maxW, h, Math.min(h / 2, 4));
    ctx.fill();
  } else {
    ctx.fillRect(bx, by, maxW, h);
  }

  plateText(ctx, text, x, ly, {
    size: px,
    weight: 700,
    align: 'center',
    base: 'middle',
    color: PLATE_COLORS.text,
    maxW: maxW * 0.90
  });
  ctx.restore();
}

function paintAtom(ctx, p, state, o) {
  if (p.props.slate) { paintSlateAtom(ctx, p, state, o); return; }
  const el = elementOf(p.props.el);
  const tintName = p.props.tint || el.tint;
  const tint = TINTS[tintName];
  const rd = readAtom(p, state);
  disc(ctx, o.x, o.y, o.r, tint.fill, o.lit ? AMBER : tint.rim, o.lit ? 2 : 1);
  if (!p.props.mask) {
    const up = state.opts?.pull && EN[el.sym] != null ? 0.32 : 0;
    plateText(ctx, el.sym, o.x, o.y + o.r * (0.04 - up), { face: 'sans-serif', size: Math.max(9, Math.round(o.r * (el.sym.length > 1 ? 0.78 : 0.92) * (up ? 0.8 : 1))), weight: 700, align: 'center', base: 'middle', color: INK[tintName], maxW: o.r * 1.4 });
  }
  if (state.opts?.shells) {
    // The outer electrons, as dots on the rim: the picture of what a join fills.
    const n = Math.min(rd.outer, 12);
    ctx.fillStyle = INK[tintName];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(n, 1);
      ctx.beginPath();
      ctx.arc(o.x + Math.cos(a) * o.r * 0.78, o.y + Math.sin(a) * o.r * 0.78, Math.max(1.1, o.r * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
    // The lamp: a ring inside the rim, lit when the outer shell is full. A mark, not a glow.
    if (rd.full) {
      ctx.strokeStyle = PLATE_COLORS.phosphor;
      ctx.lineWidth = Math.max(1.6, o.r * 0.14);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // How hard the atom pulls on shared electrons (`opts.pull`), printed under the symbol.
  if (state.opts?.pull && EN[el.sym] != null && !p.props.mask) {
    plateText(ctx, EN[el.sym].toFixed(1), o.x, o.y + o.r * 0.52, { size: Math.max(9, Math.round(o.r * 0.58)), weight: 700, align: 'center', base: 'middle', color: '#ffffff', maxW: o.r * 1.4 });
  }
  if (rd.charge && state.opts?.charges !== false) {
    const t = `${Math.abs(rd.charge) > 1 ? Math.abs(rd.charge) : ''}${rd.charge > 0 ? '+' : '−'}`;
    plateText(ctx, t, o.x + o.r * 0.48, o.y - o.r * 0.46, { size: Math.max(7, Math.round(o.r * 0.44)), weight: 700, align: 'center', base: 'middle', color: AMBER, maxW: o.r * 0.6 });
  }
  if (rd.lamp === 'over') lampMark(ctx, o.x - o.r * 0.65, o.y - o.r * 0.65, Math.max(8, o.r * 0.6));
}

/** An ion: its symbol on the element's own tint, and the charge it carries in crisp superscript. */
function paintIon(ctx, p, state, o) {
  const el = elementOf(p.props.el);
  const tintKey = p.props.tint || el.tint;
  const tint = TINTS[tintKey];
  const ink = INK[tintKey];
  const q = p.props.charge || 0;
  disc(ctx, o.x, o.y, o.r, tint.fill, o.lit ? AMBER : tint.rim, o.lit ? 2 : 1);
  if (!q) {
    plateText(ctx, el.sym, o.x, o.y + o.r * 0.04, { size: Math.max(9, Math.round(o.r * (el.sym.length > 1 ? 0.74 : 0.88))), weight: 700, align: 'center', base: 'middle', color: ink, maxW: o.r * 1.4 });
    return;
  }
  const qText = `${Math.abs(q)}${q > 0 ? '+' : '−'}`;
  const symSize = Math.max(9, Math.round(o.r * (el.sym.length > 1 ? 0.68 : 0.82)));
  const supSize = Math.max(7, Math.round(o.r * 0.44));
  ctx.save();
  ctx.font = `700 ${symSize}px "Quantico", "JetBrains Mono", monospace`;
  const symW = ctx.measureText(el.sym).width;
  ctx.font = `700 ${supSize}px "Quantico", "JetBrains Mono", monospace`;
  const supW = ctx.measureText(qText).width;
  const totalW = symW + supW + o.r * 0.04;
  const startX = o.x - totalW / 2;
  ctx.fillStyle = ink;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `700 ${symSize}px "Quantico", "JetBrains Mono", monospace`;
  ctx.fillText(el.sym, startX, o.y + o.r * 0.08);
  ctx.font = `700 ${supSize}px "Quantico", "JetBrains Mono", monospace`;
  ctx.fillText(qText, startX + symW + o.r * 0.04, o.y - o.r * 0.24);
  ctx.restore();
}

function paintParticle(ctx, p, state, o) {
  const sign = p.kind === 'proton' ? '+' : p.kind === 'electron' ? '−' : '';
  const fill = p.kind === 'proton' ? CORE_TINTS.marked : p.kind === 'neutron' ? CORE_TINTS.blank : CORE_TINTS.light;
  // A particle the player has MARKED (a tap, `flip`) wears a ring: a mark, not a light.
  const marked = Boolean(p.props.flipped);
  disc(ctx, o.x, o.y, o.r, fill.fill, o.lit || marked ? AMBER : fill.rim, o.lit || marked ? 2.5 : 1);
  if (sign) stencil(ctx, o.x, o.y, o.r, sign);
  if (marked) {
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = Math.max(1.4, o.r * 0.14);
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * A speck (`q2-core` stage 3): a particle from the middle of an atom with nothing printed on it. What it is only shows when it has
 * been through the charged plates, and then it wears the tag of what happened: bent or straight.
 */
function paintSpeck(ctx, p, state, o) {
  const tag = p.props.deflect || '';
  disc(ctx, o.x, o.y, o.r, '#847c6e', o.lit ? AMBER : '#8c8376', o.lit ? 2.5 : 1);
  if (tag) plateText(ctx, tag, o.x, o.y, { size: Math.max(7, Math.round(o.r * 0.36)), weight: 700, align: 'center', base: 'middle', color: '#16140f', maxW: o.r * 1.5 });
}

/**
 * A model card (`q2-core` stage 2): a small drawing of one way an atom could be built, and its name under it. The drawing is
 * of the MODEL, not of any result: what the beam does is what the player weighs it against.
 */
function paintModel(ctx, p, state, o) {
  const hw = 11 * o.sc;
  const hh = 8 * o.sc;
  const x0 = o.x - hw;
  const y0 = o.y - hh;
  ctx.fillStyle = '#2a2620';
  ctx.fillRect(x0, y0, hw * 2, hh * 2);
  ctx.strokeStyle = o.lit ? AMBER : PLATE_COLORS.dust;
  ctx.lineWidth = o.lit ? 2 : 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, hw * 2 - 1, hh * 2 - 1);
  // In 3D mode (o.flat), the 3D model sits above the card — omit the redundant 2D diagram underneath.
  if (!o.flat) {
    const cx = o.x;
    const cy = y0 + hh * 0.85;
    const R = hh * 0.54;
    const kind = p.props.model;
    ctx.fillStyle = '#b8afa0';
    ctx.strokeStyle = '#b8afa0';
    if (kind === 'solid') {
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'shell') {
      ctx.lineWidth = Math.max(2, R * 0.24);
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.88, 0, Math.PI * 2); ctx.stroke();
    } else if (kind === 'spread') {
      // A soft ball with its + charge scattered evenly through it: a rim, and a regular grid of dots.
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      const dot = Math.max(1, R * 0.07);
      for (let gx = -2; gx <= 2; gx++) {
        for (let gy = -2; gy <= 2; gy++) {
          const dx = gx * R * 0.4;
          const dy = gy * R * 0.4;
          if (Math.hypot(dx, dy) > R * 0.82) continue;
          ctx.beginPath(); ctx.arc(cx + dx, cy + dy, dot, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      ctx.lineWidth = Math.max(1, R * 0.07);
      ctx.setLineDash?.([Math.max(2, R * 0.12), Math.max(2, R * 0.12)]);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash?.([]);
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.8, R * 0.14), 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineWidth = 1;
  }
  plateText(ctx, p.label, o.x, y0 + hh * 1.68, { size: Math.max(7, Math.round(2.0 * o.sc)), weight: 700, align: 'center', base: 'middle', color: PLATE_COLORS.text, maxW: hw * 1.82 });
}

/** The lump at the middle of an atom, to scale: a huddle with a stencilled plus on every proton. */
function paintNucleus(ctx, p, state, o) {
  const marked = p.props.p || 0;
  const blank = p.props.n || 0;
  const total = marked + blank;
  disc(ctx, o.x, o.y, o.r, '#1a1814', o.lit ? AMBER : PLATE_COLORS.rim, o.lit ? 2 : 1);
  if (!total) return;
  const rand = mulberry32(hashId(p.id) ^ 0x7a31);
  const pack = packCore(total, rand);
  const spread = Math.max(1, ...pack.map(([x, y]) => Math.hypot(x, y))) + 1;
  const hasLabel = Boolean(p.label);
  const cy = hasLabel ? o.y - o.r * 0.16 : o.y;
  const maxR = hasLabel ? o.r * 0.56 : o.r * 0.80;
  const unit = maxR / spread;
  const r = unit * 0.80;
  const order = [];
  let m = marked;
  let b = blank;
  for (let i = 0; i < total; i++) {
    const takeMarked = b === 0 || (m > 0 && (i % 2 === 0 ? m >= b : m > b));
    if (takeMarked) { order.push('marked'); m--; } else { order.push('blank'); b--; }
  }
  const idx = pack.map((_, i) => i).sort((a, c) => Math.hypot(...pack[c]) - Math.hypot(...pack[a]));
  for (const i of idx) {
    const [ox, oy] = pack[i];
    const t = CORE_TINTS[order[i]];
    disc(ctx, o.x + ox * unit, cy + oy * unit, r, t.fill, t.rim, 1);
    if (order[i] === 'marked' && r >= 2.4) stencil(ctx, o.x + ox * unit, cy + oy * unit, r, '+');
  }
  if (hasLabel) footLabel(ctx, o.x, o.y, o.r, p.label, Math.max(7, Math.round(o.r * 0.22)));
}

/**
 * A mounted specimen: its rings with their electrons, a dot for its middle, and (when the stage
 * says so) the counts of what is in the middle, printed. A casing hides all of it.
 */
function paintSpecimen(ctx, p, state, o) {
  const base = '#2a2620';
  disc(ctx, o.x, o.y, o.r, base, o.lit ? AMBER : PLATE_COLORS.steel, o.lit ? 2 : 1);
  const hasLabel = Boolean(p.label);
  const hasTopBadge = Boolean(p.props.needle || p.props.tested);

  const topBound = hasTopBadge ? -0.48 : -0.78;
  const botBound = hasLabel ? 0.48 : 0.78;
  const cy = o.y + o.r * ((topBound + botBound) / 2);
  const R = o.r * Math.min(0.58, (botBound - topBound) / 2);

  if (p.props.casing) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(o.x, cy, R * 0.98, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(184, 175, 160, 0.35)';
    ctx.lineWidth = Math.max(1, o.r * 0.03);
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(o.x - R * 1.5 + k * R * 0.45, cy + R * 1.5);
      ctx.lineTo(o.x + R * 1.5 + k * R * 0.45, cy - R * 1.5);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // In 3D mode (o.flat), the 3D specimen renders its own rings, electrons, and nucleus — omit the 2D grey dots/orbits underneath.
    if (!o.flat) {
      const rings = p.props.rings || [];
      const totalShells = Math.max(rings.length, p.props.maxRings || 1);
      const rInner = Math.max(8, R * 0.24);
      const rOuter = R * 1.05;
      const trackWidth = (rOuter - rInner) / totalShells;

      // Concentric track bands separating the shells
      for (let ri = 0; ri < totalShells; ri++) {
        const bIn = rInner + ri * trackWidth;
        const bOut = rInner + (ri + 1) * trackWidth;
        ctx.fillStyle = ri % 2 === 0 ? 'rgba(0, 0, 0, 0.20)' : 'rgba(255, 255, 255, 0.025)';
        ctx.beginPath();
        ctx.arc(o.x, cy, bOut, 0, Math.PI * 2);
        ctx.arc(o.x, cy, bIn, 0, Math.PI * 2, true);
        ctx.fill();
      }

      // Shell orbit lines and electrons
      const dotR = Math.max(1.8, Math.min(o.r * 0.046, trackWidth * 0.32));
      for (let ri = 0; ri < totalShells; ri++) {
        const bIn = rInner + ri * trackWidth;
        const bOut = rInner + (ri + 1) * trackWidth;
        const rr = (bIn + bOut) / 2;
        const n = ri < rings.length ? rings[ri] : 0;
        const isOccupied = n > 0;

        if (isOccupied) {
          const outerMiss = isRevealed(state) && ri === rings.length - 1 && p.zone?.startsWith('tray:') && state?.pieces?.ref;
          ctx.strokeStyle = outerMiss ? AMBER : 'rgba(220, 214, 204, 0.72)';
          ctx.lineWidth = Math.max(outerMiss ? 2.2 : 1.6, o.r * (outerMiss ? 0.024 : 0.013));
          ctx.beginPath();
          ctx.arc(o.x, cy, rr, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = CORE_TINTS.light.fill;
          for (let i = 0; i < n; i++) {
            const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + ri * 0.4;
            const ex = o.x + Math.cos(a) * rr;
            const ey = cy + Math.sin(a) * rr;
            ctx.beginPath();
            ctx.arc(ex, ey, dotR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#1d1a16';
            ctx.lineWidth = Math.max(1, o.r * 0.008);
            ctx.stroke();
          }
        } else {
          // Empty shell guide ring
          ctx.strokeStyle = 'rgba(184, 175, 160, 0.35)';
          ctx.lineWidth = Math.max(1.2, o.r * 0.009);
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(o.x, cy, rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      const total = (p.props.p || 0) + (p.props.n || 0);
      if (!p.props.counts && total) {
        const nucR = Math.min(rInner * 0.88, Math.max(6, R * 0.042 * Math.sqrt(total)));
        disc(ctx, o.x, cy, nucR, CORE_TINTS.marked.fill, CORE_TINTS.marked.rim, 1);
      }
    }
    if (p.props.counts) {
      // What is in the middle, printed neatly on a dark pill, cleanly separated from the rings
      const size = Math.max(7, Math.round(o.r * 0.21));
      const boxW = o.r * 1.55;
      const boxH = Math.round(size * 2.4);
      ctx.save();
      ctx.fillStyle = 'rgba(13, 12, 10, 0.85)';
      const bx = o.x - boxW / 2;
      const by = cy - boxH / 2;
      if (ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(bx, by, boxW, boxH, 4); ctx.fill();
      } else {
        ctx.fillRect(bx, by, boxW, boxH);
      }
      plateText(ctx, `${p.props.p} protons`, o.x, cy - size * 0.55, { size, align: 'center', base: 'middle', color: PLATE_COLORS.text, maxW: boxW * 0.92 });
      plateText(ctx, `${p.props.n} neutrons`, o.x, cy + size * 0.55, { size, align: 'center', base: 'middle', color: PLATE_COLORS.dust, maxW: boxW * 0.92 });
      ctx.restore();
    }
  }

  if (p.props.needle || p.props.tested) {
    const badgeY = o.y - o.r * 0.68;
    const badgeSize = Math.max(7, Math.round(o.r * 0.23));
    const badgeH = Math.round(badgeSize * 1.35);
    const badgeW = o.r * 1.55;
    ctx.save();
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.94, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(13, 12, 10, 0.82)';
    const bx = o.x - badgeW / 2;
    const by = badgeY - badgeH / 2;
    if (ctx.roundRect) {
      ctx.beginPath(); ctx.roundRect(bx, by, badgeW, badgeH, 4); ctx.fill();
    } else {
      ctx.fillRect(bx, by, badgeW, badgeH);
    }

    if (p.props.needle) {
      const q = (p.props.p || 0) - (p.props.rings || []).reduce((a, b) => a + b, 0);
      const text = `charge ${q === 0 ? '0' : `${q > 0 ? '+' : '−'}${Math.abs(q)}`}`;
      plateText(ctx, text, o.x, badgeY, {
        size: badgeSize,
        weight: 700,
        align: 'center',
        base: 'middle',
        color: q === 0 ? PLATE_COLORS.dust : AMBER,
        maxW: badgeW * 0.90
      });
    } else if (p.props.tested) {
      const t = { gives: 'gives', takes: 'takes', inert: 'no transfer' }[p.props.tested] || '';
      plateText(ctx, t, o.x, badgeY, {
        size: badgeSize,
        weight: 700,
        align: 'center',
        base: 'middle',
        color: AMBER,
        maxW: badgeW * 0.90
      });
    }
    ctx.restore();
  }
  if (hasLabel) footLabel(ctx, o.x, o.y, o.r, p.label, Math.max(7, Math.round(o.r * 0.22)));
}

function paintDish(ctx, p, state, o) {
  const s = p.props.sample;
  const open = p.props.view != null;
  const power = open ? p.props.view : Math.max(1, s.floorPower - 3);
  scopePicture(ctx, o.x, o.y, o.r * 0.94, p, power);
  ctx.strokeStyle = o.lit ? AMBER : PLATE_COLORS.steel;
  ctx.lineWidth = o.lit ? 2 : 1.5;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
  ctx.stroke();
  if (p.props.cut === 'none') {
    plateText(ctx, 'unchanged', o.x, o.y - o.r * 0.58, { size: Math.max(7, Math.round(o.r * 0.22)), weight: 700, align: 'center', base: 'middle', color: AMBER, maxW: o.r * 1.4 });
  }
  footLabel(ctx, o.x, o.y, o.r, p.label, Math.max(7, Math.round(o.r * 0.22)));
}

function paintLens(ctx, p, state, o) {
  const dish = dishUnder(p.id, state, o?.at);
  disc(ctx, o.x, o.y, o.r, '#0d0c0a', o.lit ? AMBER : PLATE_COLORS.dust, o.lit ? 2.5 : 2);
  if (dish) scopePicture(ctx, o.x, o.y, o.r * 0.9, dish, scopePower(state));
  else {
    ctx.strokeStyle = PLATE_COLORS.dim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!dish) footLabel(ctx, o.x, o.y, o.r, p.label, Math.max(7, Math.round(o.r * 0.22)));
}

function paintTool(ctx, p, state, o) {
  disc(ctx, o.x, o.y, o.r, PLATE_COLORS.steel, o.lit ? AMBER : PLATE_COLORS.dust, o.lit ? 2 : 1);
  ctx.strokeStyle = '#16140f';
  ctx.lineWidth = Math.max(1.5, o.r * 0.14);
  ctx.beginPath();
  if (p.kind === 'cutter') {
    // A blade across the face.
    ctx.moveTo(o.x - o.r * 0.6, o.y + o.r * 0.1);
    ctx.lineTo(o.x + o.r * 0.6, o.y - o.r * 0.34);
  } else {
    // A shaker's zigzag.
    ctx.moveTo(o.x - o.r * 0.62, o.y - o.r * 0.1);
    for (let i = 1; i <= 5; i++) ctx.lineTo(o.x - o.r * 0.62 + i * o.r * 0.248, o.y - o.r * 0.1 + (i % 2 ? o.r * 0.26 : -o.r * 0.1));
  }
  ctx.stroke();
  plateText(ctx, p.label, o.x, o.y + o.r * 0.58, { size: Math.max(7, Math.round(o.r * 0.28)), weight: 700, align: 'center', base: 'middle', color: PLATE_COLORS.text, maxW: o.r * 1.5 });
}

function paintDetector(ctx, p, state, o) {
  ctx.fillStyle = '#2a2620';
  ctx.fillRect(o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
  ctx.strokeStyle = o.lit ? AMBER : PLATE_COLORS.dust;
  ctx.lineWidth = o.lit ? 2 : 1;
  ctx.strokeRect(o.x - o.r + 0.5, o.y - o.r + 0.5, o.r * 2 - 1, o.r * 2 - 1);
  ctx.strokeStyle = PLATE_COLORS.dim;
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    ctx.moveTo(o.x - o.r * 0.6, o.y + k * o.r * 0.28 - o.r * 0.12);
    ctx.lineTo(o.x + o.r * 0.6, o.y + k * o.r * 0.28 - o.r * 0.12);
    ctx.stroke();
  }
  if (p.props.count != null) {
    plateText(ctx, String(p.props.count), o.x, o.y + o.r * 0.1, { size: Math.max(9, Math.round(o.r * 0.65)), weight: 700, align: 'center', base: 'middle', color: AMBER, maxW: o.r * 1.7 });
    if (p.props.shots) {
      plateText(ctx, `of ${p.props.shots}`, o.x, o.y - o.r * 0.62, { size: Math.max(7, Math.round(o.r * 0.28)), align: 'center', base: 'middle', color: PLATE_COLORS.dust, maxW: o.r * 1.7 });
    }
  }
  plateText(ctx, p.label, o.x, o.y + o.r * 0.72, { size: Math.max(7, Math.round(o.r * 0.34)), align: 'center', base: 'middle', color: PLATE_COLORS.text, maxW: o.r * 1.7 });
}

/**
 * An atom on a Lewis slate: its symbol, the pairs and single electrons standing round it (away from its
 * joints), what stands round it against what it wants, and its lamp as a ring inside the rim.
 */
function paintSlateAtom(ctx, p, state, o) {
  const a = slateAtom(p, state);
  disc(ctx, o.x, o.y, o.r, '#16140f', o.lit ? AMBER : PLATE_COLORS.steel, o.lit ? 2 : 1.4);
  // The lamp ring.
  if (a.lamp === 'full' || a.lamp === 'expanded' || a.lamp === 'amber') {
    ctx.strokeStyle = a.lamp === 'full' ? PLATE_COLORS.phosphor : AMBER;
    ctx.lineWidth = Math.max(1.6, o.r * 0.13);
    if (a.lamp === 'amber') ctx.setLineDash?.([Math.max(3, o.r * 0.3), Math.max(2, o.r * 0.2)]);
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    if (a.lamp === 'expanded') {
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 0.7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash?.([]);
  }
  plateText(ctx, p.props.el, o.x, o.y - o.r * 0.12, { size: Math.max(9, Math.round(o.r * (p.props.el.length > 1 ? 0.8 : 1.0))), weight: 700, face: 'sans-serif', align: 'center', base: 'middle', color: PLATE_COLORS.dust });
  // A stamped atom prints its charge where the count sits (the shoulder is off the puck's face at 3D On).
  if (!p.props.stamped) plateText(ctx, `${a.around}/${a.goal}`, o.x, o.y + o.r * 0.5, { size: Math.max(7, Math.round(o.r * 0.34)), align: 'center', base: 'middle', color: a.lamp === 'short' ? PLATE_COLORS.dim : PLATE_COLORS.text });
  if (a.lamp === 'over') lampMark(ctx, o.x + o.r * 0.7, o.y - o.r * 0.7, Math.max(9, o.r * 0.7));
  // The charge stamp: what this atom carries, printed on its shoulder (live, so it follows the drawing). A mark, never a colour alone.
  if (p.props.stamped) {
    const q = a.fc;
    plateText(ctx, q === 0 ? '0' : `${q > 0 ? '+' : '−'}${Math.abs(q)}`, o.x, o.y + o.r * 0.5, { size: Math.max(9, Math.round(o.r * 0.5)), weight: 700, align: 'center', base: 'middle', color: AMBER });
  }
  if (p.props.marked) {
    // Inside the rim: a ring drawn outside the disc is off the puck's face at 3D On.
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = Math.max(2, o.r * 0.16);
    ctx.setLineDash?.([Math.max(3, o.r * 0.28), Math.max(2, o.r * 0.18)]);
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash?.([]);
  }
}

/** A joint: the place a pair could go between two atoms. */
function paintJoint(ctx, p, state, o) {
  if (o.lit) {
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** The tray's pieces: a pair (two electrons), a single electron, and the one that lifts one back. */
function paintDispenser(ctx, p, state, o) {
  disc(ctx, o.x, o.y, o.r, PLATE_COLORS.steel, o.lit ? AMBER : PLATE_COLORS.dust, o.lit ? 2 : 1);
  ctx.fillStyle = '#16140f';
  const d = Math.max(1.6, o.r * 0.15);
  if (p.kind === 'pairs') {
    for (const dx of [-0.26, 0.26]) { ctx.beginPath(); ctx.arc(o.x + dx * o.r, o.y - o.r * 0.22, d, 0, Math.PI * 2); ctx.fill(); }
  } else if (p.kind === 'three') {
    for (const dx of [-0.36, 0, 0.36]) {
      for (const dy of [-0.12, -0.34]) { ctx.beginPath(); ctx.arc(o.x + dx * o.r, o.y + dy * o.r, d * 0.85, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (p.kind === 'single') {
    ctx.beginPath(); ctx.arc(o.x, o.y - o.r * 0.22, d, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'fcstamp') {
    // A rubber stamp: a handle over a face that prints a plus and a minus.
    ctx.fillRect(o.x - o.r * 0.1, o.y - o.r * 0.62, o.r * 0.2, o.r * 0.3);
    ctx.fillRect(o.x - o.r * 0.42, o.y - o.r * 0.34, o.r * 0.84, o.r * 0.14);
    ctx.strokeStyle = '#16140f';
    ctx.lineWidth = Math.max(1.2, o.r * 0.1);
    ctx.beginPath();
    ctx.moveTo(o.x - o.r * 0.34, o.y - o.r * 0.06); ctx.lineTo(o.x - o.r * 0.1, o.y - o.r * 0.06);
    ctx.moveTo(o.x - o.r * 0.22, o.y - o.r * 0.18); ctx.lineTo(o.x - o.r * 0.22, o.y + o.r * 0.06);
    ctx.moveTo(o.x + o.r * 0.1, o.y - o.r * 0.06); ctx.lineTo(o.x + o.r * 0.34, o.y - o.r * 0.06);
    ctx.stroke();
  } else if (p.kind === 'mark') {
    ctx.strokeStyle = '#16140f';
    ctx.lineWidth = Math.max(1.4, o.r * 0.13);
    ctx.setLineDash?.([Math.max(2, o.r * 0.2), Math.max(1.5, o.r * 0.14)]);
    ctx.beginPath();
    ctx.arc(o.x, o.y - o.r * 0.2, o.r * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash?.([]);
  } else if (p.kind === 'gauge') {
    // A pair of callipers across a bond: two jaws and the rule between them.
    ctx.strokeStyle = '#16140f';
    ctx.lineWidth = Math.max(1.3, o.r * 0.11);
    ctx.beginPath();
    ctx.moveTo(o.x - o.r * 0.46, o.y - o.r * 0.56); ctx.lineTo(o.x - o.r * 0.46, o.y - o.r * 0.04);
    ctx.moveTo(o.x + o.r * 0.46, o.y - o.r * 0.56); ctx.lineTo(o.x + o.r * 0.46, o.y - o.r * 0.04);
    ctx.moveTo(o.x - o.r * 0.46, o.y - o.r * 0.3); ctx.lineTo(o.x + o.r * 0.46, o.y - o.r * 0.3);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#16140f';
    ctx.lineWidth = Math.max(1.5, o.r * 0.13);
    ctx.beginPath();
    ctx.moveTo(o.x - o.r * 0.28, o.y - o.r * 0.5); ctx.lineTo(o.x + o.r * 0.28, o.y + o.r * 0.06);
    ctx.moveTo(o.x + o.r * 0.28, o.y - o.r * 0.5); ctx.lineTo(o.x - o.r * 0.28, o.y + o.r * 0.06);
    ctx.stroke();
  }
  plateText(ctx, p.label, o.x, o.y + o.r * 0.56, { size: Math.max(7, Math.round(o.r * (p.label.length > 5 ? 0.3 : 0.36))), weight: 700, align: 'center', base: 'middle', color: '#16140f', maxW: o.r * 1.6 });
}

const PAINTERS = {
  atom: paintAtom, ion: paintIon, proton: paintParticle, neutron: paintParticle, electron: paintParticle, speck: paintSpeck,
  nucleus: paintNucleus, specimen: paintSpecimen, dish: paintDish, lens: paintLens, model: paintModel,
  cutter: paintTool, shaker: paintTool, detector: paintDetector,
  joint: paintJoint, pairs: paintDispenser, single: paintDispenser, lift: paintDispenser,
  three: paintDispenser, fcstamp: paintDispenser, mark: paintDispenser, gauge: paintDispenser
};

function paintPiece(ctx, p, state, o) {
  const fn = PAINTERS[p.kind];
  if (!fn) return false;
  fn(ctx, p, state, o);
  return true;
}

/** What a piece prints on its face, so a test can tell it was drawn. Empty when it prints nothing. */
function printed(p, state) {
  switch (p.kind) {
    case 'lens': return dishUnder(p.id, state) ? '' : p.label;
    case 'atom': return p.props.mask ? '' : p.props.el;
    case 'ion': return p.props.el;
    case 'joint': return '';
    case 'proton': return '';
    case 'speck': return p.props.deflect || '';
    case 'neutron': return '';
    case 'electron': return '';
    default: return p.label;
  }
}

function faceKey(p, state, at) {
  switch (p.kind) {
    case 'atom': {
      if (p.props.slate) { const a = slateAtom(p, state); return `slate|${p.props.el}|${a.lone}|${a.dots}|${a.around}|${a.lamp}|${p.props.stamped ? a.fc : ''}|${p.props.marked ? 1 : 0}`; }
      const r = readAtom(p, state);
      return `${p.props.el}|${p.props.tint || ''}|${r.charge}|${r.lamp}|${r.outer}|${p.props.mask ? 1 : 0}|${state.opts?.shells ? 1 : 0}|${state.opts?.charges === false ? 0 : 1}|${state.opts?.atom3d === false ? 0 : 1}|${state.opts?.pull ? 1 : 0}`;
    }
    case 'dish': return `${p.props.sample.id}|${p.props.cut || ''}|${p.props.settled ? 1 : 0}|${p.props.view ?? ''}`;
    case 'lens': {
      const d = dishUnder(p.id, state, at);
      return d ? `${d.id}|${d.props.sample.id}|${scopePower(state)}|${d.props.cut || ''}|${d.props.settled ? 1 : 0}` : '';
    }
    case 'joint': return `${p.props.pairs || 0}|${p.props.measured ? 1 : 0}`;
    case 'ion': return `${p.props.el}|${p.props.charge || 0}|${p.props.tint || ''}|${state.opts?.atom3d === false ? 0 : 1}`;
    case 'specimen': return JSON.stringify(p.props);
    case 'nucleus': return `${p.props.p}|${p.props.n}`;
    case 'detector': return `${p.props.count ?? ''}|${p.props.shots ?? ''}`;
    case 'speck': return p.props.deflect || '';
    case 'proton': case 'neutron': return p.props.flipped ? 'marked' : '';
    case 'model': return p.label;
    default: return '';
  }
}

/* ---- fixtures ---- */

function paintNeedle(ctx, f, state, b) {
  const q = needleReading(state, f.id);
  const range = f.props.range || 4;
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  const cx = (b.x0 + b.x1) / 2;
  const cy = b.y0 + h * 0.76;
  const endSize = Math.max(8, Math.round(h * 0.16));
  // The scale's end marks stand outside the arc, and inside the box.
  const R = Math.min(w * 0.42, h * 0.54, w / 2 - endSize * 1.7);
  const sweep = 0.55 * Math.PI;
  ctx.strokeStyle = PLATE_COLORS.steel;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, R, -Math.PI / 2 - sweep, -Math.PI / 2 + sweep);
  ctx.stroke();
  for (let t = -range; t <= range; t++) {
    const a = -Math.PI / 2 + (t / range) * sweep;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * (t === 0 ? 0.78 : 0.88), cy + Math.sin(a) * R * (t === 0 ? 0.78 : 0.88));
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
  }
  const clamped = Math.max(-range, Math.min(range, q));
  const a = -Math.PI / 2 + (clamped / range) * sweep;
  ctx.strokeStyle = q === 0 ? PLATE_COLORS.dust : AMBER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92);
  ctx.stroke();
  // The ends of the scale are named, so the needle needs no explaining: plus to one side, minus to the other, nothing in the middle.
  plateText(ctx, '−', cx + Math.cos(-Math.PI / 2 - sweep) * R * 1.0 - endSize * 0.9, cy + Math.sin(-Math.PI / 2 - sweep) * R + endSize * 0.1, { size: endSize, weight: 700, align: 'center', base: 'middle', color: PLATE_COLORS.dust });
  plateText(ctx, '+', cx + Math.cos(-Math.PI / 2 + sweep) * R * 1.0 + endSize * 0.9, cy + Math.sin(-Math.PI / 2 + sweep) * R + endSize * 0.1, { size: endSize, weight: 700, align: 'center', base: 'middle', color: PLATE_COLORS.dust });
  const text = q === 0 ? '0' : `${q > 0 ? '+' : '−'}${Math.abs(q)}`;
  plateText(ctx, text, b.x1 - 4, b.y0 + h * 0.3, { size: Math.max(10, Math.round(h * 0.26)), weight: 700, align: 'right', base: 'middle', color: q === 0 ? PLATE_COLORS.dust : AMBER });
}

function paintMass(ctx, f, state, b) {
  const m = massReading(state, f.id);
  const range = f.props.range || 12;
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  const cx = (b.x0 + b.x1) / 2;
  const cy = b.y0 + h * 0.76;
  const endSize = Math.max(8, Math.round(h * 0.16));
  const R = Math.min(w * 0.42, h * 0.54, w / 2 - endSize * 1.7);
  const sweep = 0.55 * Math.PI;
  ctx.strokeStyle = PLATE_COLORS.steel;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, R, -Math.PI / 2 - sweep, -Math.PI / 2 + sweep);
  ctx.stroke();
  const ticks = Math.min(range, 6);
  for (let i = 0; i <= ticks; i++) {
    const a = -Math.PI / 2 - sweep + (i / ticks) * (sweep * 2);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * (i === 0 || i === ticks ? 0.78 : 0.88), cy + Math.sin(a) * R * (i === 0 || i === ticks ? 0.78 : 0.88));
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
  }
  const clamped = Math.max(0, Math.min(range, m));
  const a = -Math.PI / 2 - sweep + (clamped / range) * (sweep * 2);
  ctx.strokeStyle = m === 0 ? PLATE_COLORS.dust : AMBER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92);
  ctx.stroke();
  plateText(ctx, '0', cx + Math.cos(-Math.PI / 2 - sweep) * R * 1.0 - endSize * 0.9, cy + Math.sin(-Math.PI / 2 - sweep) * R + endSize * 0.1, { size: endSize, weight: 700, align: 'center', base: 'middle', color: PLATE_COLORS.dust });
  plateText(ctx, `${range}`, cx + Math.cos(-Math.PI / 2 + sweep) * R * 1.0 + endSize * 0.9, cy + Math.sin(-Math.PI / 2 + sweep) * R + endSize * 0.1, { size: endSize, weight: 700, align: 'center', base: 'middle', color: PLATE_COLORS.dust });
  plateText(ctx, `${m}`, b.x1 - 4, b.y0 + h * 0.3, { size: Math.max(10, Math.round(h * 0.26)), weight: 700, align: 'right', base: 'middle', color: m === 0 ? PLATE_COLORS.dust : AMBER });
}

/**
 * The beam and its foil, drawn as the experiment is laid out: the source on the left, the dashed path of the shots, the foil
 * edge-on, and a guide from the foil to each detector (named on the detector; no angles, which are noise here). Used when the fixture lists its detectors.
 */
function paintBeamLayout(ctx, f, state, b) {
  const { source, foil } = f.props;
  const unit = Math.max(1, b.sc);
  ctx.fillStyle = PLATE_COLORS.steel;
  ctx.fillRect(b.X(source.x - 3), b.Y(source.y - 4), 6 * unit, 8 * unit);
  ctx.strokeStyle = PLATE_COLORS.dust;
  ctx.lineWidth = Math.max(1, unit * 0.2);
  ctx.setLineDash?.([unit * 0.9, unit * 0.9]);
  ctx.beginPath();
  ctx.moveTo(b.X(source.x + 3), b.Y(source.y));
  ctx.lineTo(b.X(foil.x), b.Y(foil.y));
  ctx.stroke();
  // The guides to the detectors, dimmer than the beam.
  ctx.strokeStyle = PLATE_COLORS.dim;
  for (const [id, angle] of Object.entries(f.props.detectors)) {
    const d = state.pieces[id];
    if (!d) continue;
    ctx.beginPath();
    ctx.moveTo(b.X(foil.x), b.Y(foil.y));
    ctx.lineTo(b.X(d.at.x), b.Y(d.at.y));
    ctx.stroke();
  }
  ctx.setLineDash?.([]);
  // The foil, edge on.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(2, unit * 0.4);
  ctx.beginPath();
  ctx.moveTo(b.X(foil.x), b.Y(foil.y - 8));
  ctx.lineTo(b.X(foil.x), b.Y(foil.y + 8));
  ctx.stroke();
  plateText(ctx, 'Foil', b.X(foil.x), b.Y(foil.y - 10), { size: Math.max(8, Math.round(2.3 * unit)), align: 'center', color: PLATE_COLORS.dust });
  plateText(ctx, 'Beam', b.X(source.x), b.Y(source.y - 6), { size: Math.max(8, Math.round(2.3 * unit)), align: 'center', color: PLATE_COLORS.dust });
}

function paintBeam(ctx, f, state, b) {
  if (f.props.detectors) {
    paintBeamLayout(ctx, f, state, b);
    paintScene(ctx, frame(b), b, beamScene(f, state, b.clock || 0, memOf(f, b)));
    return;
  }
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  const y = b.y0 + h * 0.56;
  ctx.fillStyle = PLATE_COLORS.steel;
  ctx.fillRect(b.x0 + 3, y - h * 0.1, w * 0.1, h * 0.2);
  ctx.strokeStyle = PLATE_COLORS.dust;
  ctx.lineWidth = 1;
  ctx.setLineDash?.([3, 3]);
  ctx.beginPath();
  ctx.moveTo(b.x0 + 3 + w * 0.1, y);
  ctx.lineTo(b.x0 + w * 0.62, y);
  ctx.stroke();
  ctx.setLineDash?.([]);
  // The foil, edge on.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(b.x0 + w * 0.66, y - h * 0.24);
  ctx.lineTo(b.x0 + w * 0.66, y + h * 0.24);
  ctx.stroke();
}

function paintReader(ctx, f, state, b) {
  const slot = f.props.slot && state.zones.slots[f.props.slot];
  const held = slot && Object.values(state.pieces).find(p => p.zone === `slot:${slot.id}` && !p.hidden);
  const size = Math.max(9, Math.round((b.y1 - b.y0) * 0.22));
  const padX = b.x0 + 1.5 * b.sc;
  if (!held || !isAtom(held)) return;
  const el = elementOf(held.props.el);
  const mass = SCOPE_KINDS[Object.keys(SCOPE_KINDS).find(k => symOfKind(k) === el.sym)]?.mass;
  plateText(ctx, mass != null ? `mass ${mass.toFixed(1)} u` : '', padX, b.y0 + (b.y1 - b.y0) * 0.62, { size, weight: 700, color: PLATE_COLORS.text });
}

/**
 * A slate's board: Lewis bond lines fully connecting atoms (single, double, triple), lone pair electron
 * dots drawn around the central chips, and the tray's count. It reads the pieces and nothing else.
 */
/**
 * Where the bonding electrons really are (why-audit fix F), once the gauge has measured every bond of a molecule whose equal bonds the
 * drawing shows unequal (ozone, nitrate): each bond holds one pair on its line, and the pairs the drawing puts in double bonds are spread
 * over every equal bond at once, drawn as that share of a pair on each (half a pair on each of ozone's bonds, a third on each of
 * nitrate's). Not a pair flipping from bond to bond: the same share sits on every bond all the time.
 */
export function spreadOf(sl, f, state) {
  if (f.props.loose) return null;
  const joints = f.props.joints.map(([jid, i, j]) => ({ jp: state.pieces[jid], i, j })).filter(x => x.jp && (x.jp.props.pairs || 0) > 0);
  if (joints.length < 2 || joints.some(x => !x.jp.props.measured)) return null;
  const lens = joints.map(x => gaugeLength(sl.mol, sl.placed, lewisKey(x.i, x.j)));
  if (lens.some(l => l == null) || new Set(lens).size !== 1) return null;
  const extra = joints.reduce((n, x) => n + (x.jp.props.pairs - 1), 0);
  if (extra <= 0) return null;
  return { joints, share: extra / joints.length };
}

function paintSpread(ctx, f, state, b, sl) {
  const sp = spreadOf(sl, f, state);
  if (!sp) return;
  const r = Math.max(2.2, b.sc * 0.6);
  const dot = (x, y, a) => {
    ctx.globalAlpha = a;
    ctx.fillStyle = '#f2ecdf';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#16140f'; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = 1;
  };
  for (const { i, j } of sp.joints) {
    const A = state.pieces[f.props.atoms[i]]; const B = state.pieces[f.props.atoms[j]];
    const ax = b.X(A.at.x); const ay = b.Y(A.at.y); const bx = b.X(B.at.x); const by = b.Y(B.at.y);
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const ux = (bx - ax) / len; const uy = (by - ay) / len;
    const mx = (ax + bx) / 2; const my = (ay + by) / 2;
    // The pair on the line, full.
    dot(mx - ux * r * 1.2, my - uy * r * 1.2, 1);
    dot(mx + ux * r * 1.2, my + uy * r * 1.2, 1);
    // The spread pair, at its share, beside the line on the side the gauge's reading leaves free (the reading is printed on the other).
    const ang = Math.atan2(by - ay, bx - ax);
    const side = ang > -Math.PI / 2 && ang <= Math.PI / 2 ? 1 : -1;
    const off = Math.max(6, b.sc * 1.9);
    const cx = mx + (-uy) * off * side; const cy = my + ux * off * side;
    dot(cx - ux * r * 1.2, cy - uy * r * 1.2, sp.share);
    dot(cx + ux * r * 1.2, cy + uy * r * 1.2, sp.share);
  }
  const size = Math.max(7, Math.round(1.9 * b.sc));
  plateText(ctx, 'DOTS: BONDING ELECTRONS AS MEASURED', b.x0 + 3 * b.sc, b.y1 - size * 0.9, { size, weight: 700, align: 'left', color: PLATE_COLORS.dust });
}

function paintSlate(ctx, f, state, b) {
  const sl = slateOf(state, f.id);

  // 1. Bonds between atoms (represented as lines fully connecting the two atoms)
  for (const [jid, i, j] of f.props.joints) {
    const jp = state.pieces[jid];
    const apA = state.pieces[f.props.atoms[i]];
    const apB = state.pieces[f.props.atoms[j]];
    if (!jp || !apA || !apB) continue;
    const ax = b.X(apA.at.x);
    const ay = b.Y(apA.at.y);
    const bx = b.X(apB.at.x);
    const by = b.Y(apB.at.y);
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const n = jp.props.pairs || 0;

    if (!n && f.props.loose) continue;
    if (!n) {
      // Empty joint: faint dashed guide line between atoms, and a subtle drop indicator at the midpoint
      ctx.strokeStyle = jp.lit ? AMBER : PLATE_COLORS.rim;
      ctx.lineWidth = 1;
      ctx.setLineDash?.([3, 4]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash?.([]);

      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      ctx.strokeStyle = jp.lit ? AMBER : PLATE_COLORS.dim;
      ctx.lineWidth = jp.lit ? 2 : 1;
      ctx.setLineDash?.([2, 2]);
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(3, b.sc * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash?.([]);
    } else {
      // Bond lines fully connecting the two atoms (Lewis diagram): as thick as the rods between joined atoms on
      // the other benches, and far enough apart that a double or a triple bond is counted at a glance.
      ctx.strokeStyle = jp.lit ? AMBER : PLATE_COLORS.phosphor;
      ctx.lineWidth = Math.max(3, b.sc * 0.95);
      ctx.lineCap = 'round';
      ctx.setLineDash?.([]);
      const off = Math.max(6, b.sc * 2.1);
      for (let k = 0; k < n; k++) {
        const d = (k - (n - 1) / 2) * off;
        ctx.beginPath();
        ctx.moveTo(ax + nx * d, ay + ny * d);
        ctx.lineTo(bx + nx * d, by + ny * d);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }

    // Bond length gauge reading if measured
    if (jp.props.measured && n) {
      const gLen = gaugeLength(sl.mol, sl.placed, lewisKey(i, j));
      if (gLen != null) {
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        const ang = Math.atan2(dy, dx);
        const side = ang > -Math.PI / 2 && ang <= Math.PI / 2 ? -1 : 1;
        const dist = Math.max(12, b.sc * 2.2);
        plateText(ctx, `${gLen} pm`, mx + nx * side * dist, my + ny * side * dist, {
          size: Math.max(8, Math.round(b.sc * 1.8)),
          weight: 700,
          align: 'center',
          base: 'middle',
          color: AMBER
        });
      }
    }
  }

  paintSpread(ctx, f, state, b, sl);

  // 2. Lone pairs (two dots) and single electrons (one dot) round each atom, clear of its rim. A loose slate puts
  // them where its layout spaced them (`poseDrawing`), between the bonds.
  const loosePose = f.props.loose ? poseDrawing(sl.mol, sl.placed) : null;
  const dotR = Math.max(2.6, b.sc * 0.72);
  const spread = Math.max(3.6, b.sc * 1.05);
  for (const aid of f.props.atoms) {
    const ap = state.pieces[aid];
    if (!ap || !loosePose) continue;
    const i = f.props.atoms.indexOf(aid);
    const a = slateAtom(ap, state);
    const dirs = loosePose.lone[i] || [];
    const dist = ((ap.r || SLATE_R) + LONE_OUT) * b.sc;
    ctx.fillStyle = PLATE_COLORS.phosphor;
    dirs.forEach((ang, k) => {
      const cx = b.X(ap.at.x) + Math.cos(ang) * dist;
      const cy = b.Y(ap.at.y) + Math.sin(ang) * dist;
      const pts = k < a.lone ? [[-Math.sin(ang) * spread, Math.cos(ang) * spread], [Math.sin(ang) * spread, -Math.cos(ang) * spread]] : [[0, 0]];
      for (const [dx, dy] of pts) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, dotR, 0, Math.PI * 2); ctx.fill(); }
    });
  }
  for (const aid of f.props.atoms) {
    if (loosePose) break;
    const ap = state.pieces[aid];
    if (!ap) continue;
    const a = slateAtom(ap, state);
    const n = a.lone + a.dots;
    if (!n) continue;

    // Vector pointing towards joints connected to this atom
    let bxSum = 0;
    let bySum = 0;
    for (const [jid, i, j] of f.props.joints) {
      if (f.props.atoms[i] !== aid && f.props.atoms[j] !== aid) continue;
      const jp = state.pieces[jid];
      if (jp) {
        bxSum += jp.at.x - ap.at.x;
        bySum += jp.at.y - ap.at.y;
      }
    }
    let base = bxSum || bySum ? Math.atan2(-bySum, -bxSum) : -Math.PI / 2;
    // Dots straight behind an atom (the far side of a tilted table) hide behind its puck: swing them to the side so they can be counted.
    if (Math.sin(base) < -0.7) base += 0.95;
    const gap = n > 3 ? 0.85 : 1.1;
    const atomX = b.X(ap.at.x);
    const atomY = b.Y(ap.at.y);
    const dotDist = (SLATE_R + 2.2) * b.sc;
    ctx.fillStyle = PLATE_COLORS.phosphor;

    for (let k = 0; k < n; k++) {
      const ang = base + (k - (n - 1) / 2) * gap;
      const cx = atomX + Math.cos(ang) * dotDist;
      const cy = atomY + Math.sin(ang) * dotDist;
      if (k >= a.lone) {
        // Single unpaired electron: one dot
        ctx.beginPath();
        ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Lone pair: two dots side-by-side tangent to the circle
        const tx = -Math.sin(ang) * spread;
        const ty = Math.cos(ang) * spread;
        ctx.beginPath();
        ctx.arc(cx + tx, cy + ty, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - tx, cy - ty, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3. Tray count & charge
  const size = Math.max(8, Math.round(2.3 * b.sc));
  // A stage that asks the player to count the electrons does not print the count (`props.hideTotal`).
  if (!f.props.hideTotal) plateText(ctx, f.props.loose ? `ELECTRONS LEFT: ${sl.left} OF ${sl.total}` : `${sl.left} OF ${sl.total} LEFT`, b.x1 - 8, b.y0 + size * 1.6, { size, weight: 700, align: 'right', color: sl.left === 0 ? PLATE_COLORS.dim : PLATE_COLORS.phosphor });
  if (sl.charge) plateText(ctx, `CHARGE ${sl.charge > 0 ? '+' : '−'}${Math.abs(sl.charge)}`, b.x1 - 8, b.y0 + size * 2.9, { size: Math.max(7, size - 1), weight: 700, align: 'right', color: AMBER });
}

/** A label plate: the lines of a sample's label, printed flat under the plate's name. */
function paintPlate(ctx, f, state, b) {
  const lines = f.props.lines || [];
  if (!lines.length) return;
  const top = b.y0 + 5.4 * b.sc;
  const room = b.y1 - top - 1.2 * b.sc;
  const size = Math.max(7, Math.min(Math.round(room / lines.length * 0.86), Math.round(3.1 * b.sc)));
  lines.forEach((text, i) => plateText(ctx, text, b.x0 + 2.2 * b.sc, top + (i + 0.6) * (room / lines.length), { size, base: 'middle', color: i === 0 ? PLATE_COLORS.text : PLATE_COLORS.dust }));
}

/**
 * The charged plates: a + plate along the top, a − plate along the bottom, and the bed between them where specks are laid. Once the
 * field has been switched on, the two paths the specks took are drawn with how many took each.
 */
function paintField(ctx, f, state, b) {
  const unit = Math.max(1, b.sc);
  const w = b.x1 - b.x0;
  const size = Math.max(8, Math.round(2.4 * unit));
  const bar = Math.max(3, 1.6 * unit);
  // The plates sit clear of the instrument's name (top left) and of its key (bottom right), with a sign at the right-hand end of each.
  const topY = b.y0 + 5.5 * unit;
  const botY = b.y1 - 7.0 * unit;
  const x0 = b.x0 + 1.5 * unit;
  const x1 = b.x1 - 6 * unit;
  ctx.fillStyle = PLATE_COLORS.steel;
  ctx.fillRect(x0, topY, x1 - x0, bar);
  ctx.fillRect(x0, botY, x1 - x0, bar);
  plateText(ctx, '+', b.x1 - 3 * unit, topY + bar / 2, { size: Math.round(size * 1.6), weight: 700, align: 'center', base: 'middle', color: AMBER });
  plateText(ctx, '−', b.x1 - 3 * unit, botY + bar / 2, { size: Math.round(size * 1.6), weight: 700, align: 'center', base: 'middle', color: PLATE_COLORS.dust });
  paintScene(ctx, frame(b), b, fieldScene(f, state, b.clock || 0, memOf(f, b)));
  const specks = Object.values(state.pieces).filter(p => p.kind === 'speck' && p.props.deflect);
  if (!specks.length) return;
  const bent = specks.filter(p => p.props.deflect === 'bent').length;
  const straight = specks.length - bent;
  plateText(ctx, `${bent} bent, ${straight} straight`, b.x0 + w / 2, botY - 2.2 * unit, { size, align: 'center', base: 'middle', color: AMBER });
}

/** What the tester says a sample does with its outer electrons, in the words the trays use. */
export const TRADE_TEXT = { gives: 'Loses an electron', takes: 'Gains an electron', inert: 'No change' };

/** The sample in a tester's slot, as the close-up draws it (`test-closeup.js`): its nucleus's charge, its shells, what the test found. */
function testerSubject(f, state) {
  const held = Object.values(state.pieces).find(p => p.kind === 'specimen' && p.zone === `slot:${f.props.slot}` && !p.hidden);
  if (!held) return null;
  if (held.props.casing) return { sealed: true };
  return { id: held.id, z: held.props.p, shells: (held.props.rings || []).slice(), outcome: held.props.tested || null, n: held.props.tests || 0 };
}
const testerScene = makeTesterScene(testerSubject);

/**
 * The tester: in its left column the reading of the sample in its slot, in words, with the sample's name (blank until a sample has
 * been tested, so the player can see the key has done something and what it found); beside it, the test close up.
 */
function paintTester(ctx, f, state, b) {
  const unit = Math.max(1, b.sc);
  const held = Object.values(state.pieces).find(p => p.kind === 'specimen' && p.zone === `slot:${f.props.slot}` && !p.hidden);
  const reading = held?.props.tested ? TRADE_TEXT[held.props.tested] : '';
  const { col } = testerLayout(f);
  const left = b.x0 + 1.5 * unit;
  const w = (col - 2) * unit;
  ctx.fillStyle = 'rgba(13, 12, 10, 0.7)';
  ctx.fillRect(left, b.y0 + 5 * unit, w, 8 * unit);
  if (reading) {
    plateText(ctx, `${held.label}`, left + unit, b.y0 + 7 * unit, { size: Math.max(7, Math.round(2.0 * unit)), align: 'left', base: 'middle', color: PLATE_COLORS.dust, maxW: w - 2 * unit });
    plateText(ctx, reading, left + unit, b.y0 + 10.6 * unit, { size: Math.max(8, Math.round(2.4 * unit)), weight: 700, align: 'left', base: 'middle', color: AMBER, maxW: w - 2 * unit });
  } else if (held?.props.casing) {
    plateText(ctx, 'sealed', left + unit, b.y0 + 9 * unit, { size: Math.max(7, Math.round(2.2 * unit)), align: 'left', base: 'middle', color: PLATE_COLORS.dim, maxW: w - 2 * unit });
  }
  paintTesterWindow(ctx, f, state, b, testerSubject(f, state), testerScene);
}

function paintFixture(ctx, f, state, b) {
  if (f.kind === 'plate') paintPlate(ctx, f, state, b);
  else if (f.kind === 'slate') paintSlate(ctx, f, state, b);
  else if (f.kind === 'needle') paintNeedle(ctx, f, state, b);
  else if (f.kind === 'mass') paintMass(ctx, f, state, b);
  else if (f.kind === 'beam') paintBeam(ctx, f, state, b);
  else if (f.kind === 'field') paintField(ctx, f, state, b);
  else if (f.kind === 'tester') paintTester(ctx, f, state, b);
  else if (f.kind === 'reader') paintReader(ctx, f, state, b);
  else if (f.kind === 'joinview') paintJoinView(ctx, f, state, b);
}

/* ---- the pull on each shell (tallow-why-audit fix E) ---- */

/**
 * What holds each ring's electrons, for an atom laid out as orbit trays round a fixed nucleus (`q4-ledger` stages 5 and 6): every
 * electron is pulled by the nucleus's charge less the electrons on the rings inside it. An electron past a ring's places (an overfull
 * shell) sits beyond that full ring and feels it too. Returns `[{x, y, q}]` for the electrons of tray `t`, at the places the table
 * draws them (`orbitSlot`), and the ring's own charge `q` (for its label); null when the tray asks for no spokes.
 */
export function orbitPulls(t, state) {
  if (!t.orbit?.pull) return null;
  const same = z => z.orbit && z.at.x === t.at.x && z.at.y === t.at.y;
  const nuc = Object.values(state.pieces).find(p => p.kind === 'nucleus' && !p.hidden && Math.hypot(p.at.x - t.at.x, p.at.y - t.at.y) < 0.5);
  if (!nuc) return null;
  const ri = t.orbit.ringIndex ?? 0;
  const inside = Object.values(state.zones.trays).filter(z => same(z) && (z.orbit.ringIndex ?? 0) < ri)
    .reduce((n, z) => n + Object.values(state.pieces).filter(p => p.kind === 'electron' && !p.hidden && p.zone === `tray:${z.id}`).length, 0);
  const n = Object.values(state.pieces).filter(p => p.kind === 'electron' && !p.hidden && p.zone === `tray:${t.id}`).length;
  const cap = t.cap ?? t.orbit.rings?.[0] ?? 8;
  const q = (nuc.props.p || 0) - inside;
  const out = [];
  for (let k = 0; k < n; k++) out.push({ ...orbitSlot(t, k, n), q: k < cap ? q : q - cap });
  return { q, list: out, nucleusR: ATOMS_KIT_KINDS_R.nucleus };
}

/** Spokes from the nucleus to every electron on the ring, as thick as the charge it is pulled by; one past a full ring is pushed out. */
function paintOrbit(ctx, t, state, v) {
  const pulls = orbitPulls(t, state);
  if (!pulls || !pulls.list.length) return;
  const { X, Y, sc } = v;
  const cx = t.at.x; const cy = t.at.y;
  for (const e of pulls.list) {
    const dx = e.x - cx; const dy = e.y - cy; const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d; const uy = dy / d;
    if (e.q > 0) {
      ctx.strokeStyle = '#9fbf6a';
      ctx.lineWidth = Math.max(1, (0.08 + 0.032 * e.q) * sc);
      ctx.beginPath();
      ctx.moveTo(X(cx + ux * (pulls.nucleusR + 0.3)), Y(cy + uy * (pulls.nucleusR + 0.3)));
      ctx.lineTo(X(e.x - ux * 1.6), Y(e.y - uy * 1.6));
      ctx.stroke();
    } else {
      // Pushed out: the charge inside it, counted with the full ring it sits beyond, is negative.
      const x0 = e.x + ux * 1.8; const y0 = e.y + uy * 1.8; const x1 = e.x + ux * 4.6; const y1 = e.y + uy * 4.6;
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = Math.max(1.5, 0.22 * sc);
      ctx.beginPath();
      ctx.moveTo(X(x0), Y(y0)); ctx.lineTo(X(x1), Y(y1));
      ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x1 - ux * 1.1 - uy * 0.8), Y(y1 - uy * 1.1 + ux * 0.8));
      ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x1 - ux * 1.1 + uy * 0.8), Y(y1 - uy * 1.1 - ux * 0.8));
      ctx.stroke();
      plateText(ctx, `${e.q}`.replace('-', '−'), X(x1 + ux * 1.6), Y(y1 + uy * 1.6), { size: Math.max(8, Math.round(2.2 * sc)), weight: 700, align: 'center', base: 'middle', color: AMBER });
    }
  }
  ctx.lineWidth = 1;
  // The ring's charge, printed where no electron's place falls (angle `labelAt`).
  const r = t.orbit.radii?.[0] ?? 10;
  const a = t.orbit.labelAt ?? 0;
  plateText(ctx, `+${pulls.q}`, X(cx + Math.cos(a) * (r + 2.4)), Y(cy + Math.sin(a) * (r + 2.4)), { size: Math.max(8, Math.round(2.1 * sc)), weight: 700, align: 'center', base: 'middle', color: '#9fbf6a' });
}

/* ---- joins ---- */

function paintLink(ctx, link, o) {
  if (link?.tool) return true;   // a lens lying on a dish is not a rod
  const dx = o.bx - o.ax;
  const dy = o.by - o.ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  if (!link || (link.type !== 'share' && link.type !== 'transfer')) {
    // Plain atom-to-atom bond rod: thick and clearly clickable so it can be broken where it sits.
    ctx.strokeStyle = '#c89b4a';
    ctx.lineWidth = Math.max(3.2, 0.9 * (o.sc || 3));
    ctx.beginPath();
    ctx.moveTo(o.ax, o.ay);
    ctx.lineTo(o.bx, o.by);
    ctx.stroke();
    return true;
  }
  if (link.type === 'share') {
    const n = Math.max(1, link.pairs);
    ctx.lineWidth = Math.max(1.6, 2.4 - n * 0.3);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 4;
      ctx.beginPath();
      ctx.moveTo(o.ax + nx * off, o.ay + ny * off);
      ctx.lineTo(o.bx + nx * off, o.by + ny * off);
      ctx.stroke();
    }
    return true;
  }
  // A hand-over: a thin line, and the electron nearer the atom that took it.
  ctx.lineWidth = 1.2;
  ctx.setLineDash?.([3, 3]);
  ctx.beginPath();
  ctx.moveTo(o.ax, o.ay);
  ctx.lineTo(o.bx, o.by);
  ctx.stroke();
  ctx.setLineDash?.([]);
  const takerIsA = link.giver === link.b;
  const t = takerIsA ? 0.3 : 0.7;
  ctx.fillStyle = CORE_TINTS.light.fill;
  ctx.beginPath();
  ctx.arc(o.ax + dx * t, o.ay + dy * t, Math.max(2, 0.8 * o.sc), 0, Math.PI * 2);
  ctx.fill();
  return true;
}

function linkRods(link) {
  if (link?.tool) return 0;
  if (link?.type === 'share') return Math.max(1, link.pairs);
  return 1;
}

/* ------------------------------------------------------------------
   THE KIT
   ------------------------------------------------------------------ */

const R = 5;

function planJoin(a, b, state) {
  // The slate's tray: a pair, a single electron, or the piece that lifts one back.
  if (DISPENSERS.has(a.kind)) return planDeal(a, b, state);
  // A tool laid on a dish.
  if (a.kind === 'lens' || a.kind === 'cutter' || a.kind === 'shaker') {
    if (b.kind !== 'dish') return { holds: false, reason: 'Place that on a sample well.' };
    if (a.kind === 'lens') return { holds: true, link: { tool: 'lens' }, rest: { x: 0, y: 0 }, reason: 'The microscope is positioned over the sample well.' };
    const s = b.props.sample;
    if (a.kind === 'cutter') {
      if (b.props.cut) return { holds: true, once: true, reason: 'Bonds in this sample well have already been broken.' };
      const result = cutResult(s);
      return { holds: true, once: true, set: { b: { cut: result } }, reason: 'Bonds in the sample well are broken.' };
    }
    if (b.props.settled) return { holds: true, once: true, reason: 'The sample well has settled already.' };
    return { holds: true, once: true, set: { b: { settled: true } }, reason: 'The sample well is agitated.' };
  }
  if (isAtom(a) && isAtom(b)) {
    // Two atoms of one loose slate share a pair; an atom on a slate is otherwise joined to nothing.
    if (a.props.slate && a.props.slate === b.props.slate && state.fixtures[a.props.slate]?.props?.loose) return planAtomDrop(a, b, state);
    if (a.props.slate || b.props.slate) return { holds: false, reason: 'That atom is fixed in the structure.' };
    return planBond(a, b, state);
  }
  return { holds: false, reason: 'Those two do not join.' };
}

function run(state, fixtureId) {
  const f = state.fixtures[fixtureId];
  if (!f) return null;
  if (f.kind === 'beam') {
    const c = beamCounts(f.props.specimen);
    const countAt = angle => (angle === 0 ? c.through : angle === 180 ? c.back : c.wide);
    // A beam with a detector at every angle (`props.detectors`: piece id -> angle) reads them all at once and prints a point for each.
    // A detector KEEPS every hit: each firing is another full pass of shots, so the tally and the shot total both grow, and the rare
    // shot that comes straight back builds up over firings instead of being one event.
    if (f.props.detectors) {
      const rows = [];
      const stamp = {};
      for (const [id, angle] of Object.entries(f.props.detectors)) {
        const before = state.pieces[id]?.props || {};
        const count = (before.count || 0) + countAt(angle);
        const shots = (before.shots || 0) + c.shots;
        rows.push({ x: angle, y: count, label: `${count} of ${shots}` });
        stamp[id] = { count, shots };
      }
      // A bench with no strip (`props.quiet`) reads onto its detectors alone.
      if (f.props.quiet) return { stamp };
      return rows.length ? { ...rows[0], rows, stamp } : null;
    }
    const det = Object.values(state.pieces).find(p => p.kind === 'detector' && p.zone && p.zone.startsWith('slot:') && !p.hidden);
    if (!det) return null;
    const slot = det.zone.slice(5);
    const angle = f.props.angles?.[slot];
    if (angle == null) return null;
    const count = countAt(angle);
    return { x: angle, y: count, label: `${count} of ${c.shots}`, stamp: { [det.id]: { count } } };
  }
  if (f.kind === 'field') {
    // The charged plates: whatever lies in the bed is sent between them. A speck with an electric charge is pulled toward the plate of
    // the opposite sign and is tagged `bent`; a speck with none goes straight on. The speck only says what charge it carries.
    const bed = Object.values(state.pieces).filter(p => p.kind === 'speck' && !p.hidden && p.zone === f.props.bed);
    if (!bed.length) return { noop: 'Place some particles in the bed first.' };
    // Each press is numbered (`flown`), so the picture of the flight plays again for the particles this press sent (`core-scenes.js`).
    const flown = 1 + Math.max(0, ...Object.values(state.pieces).filter(p => p.kind === 'speck').map(p => p.props.flown || 0));
    const stamp = {};
    for (const p of bed) stamp[p.id] = { deflect: Number(p.props.charge) ? 'bent' : 'straight', flown };
    return { stamp };
  }
  if (f.kind === 'tester') {
    const held = Object.values(state.pieces).find(p => p.kind === 'specimen' && p.zone === `slot:${f.props.slot}` && !p.hidden);
    if (!held || held.props.casing) return null;
    // `tests` numbers the presses, so the close-up plays again each time the key is pressed (`test-closeup.js`).
    return { stamp: { [held.id]: { tested: behaviourOf(held.props.rings), tests: (held.props.tests || 0) + 1 } } };
  }
  return null;
}

/**
 * A piece as the solid thing it is, where a world has gear for it (`ligar-props.js`): a model atom is a polished ball in a collar, a
 * pair of electrons a stamped cap, the sockets on a board brass rings. Other worlds keep the shared bead (null).
 */
function piece3d(p, state, c) {
  if (p.kind === 'joint') return buildJointSocket(c, { face: c.face() });
  if (c.skin !== LIGAR_SKIN) return null;
  switch (p.kind) {
    case 'atom': case 'ion': {
      if (p.props?.slate) {
        const f = c.faceInfo({ physical: true });
        return buildAtomBall(c, { face: f.mat, body: f.body, flat: true });
      }
      return null;
    }
    case 'pairs': case 'single': case 'lift': case 'three': case 'fcstamp': case 'mark': case 'gauge': return buildToolCap(c, { face: c.face() });
    default: return null;
  }
}

/**
 * Solid parts for the beam bench: the foil stands in the beam as the thin object it is, a frame with a few small nuclei in a wide empty
 * pane, and the source is a cast block with a bore. The flat picture the table prints (the dashed path, the angles, the detectors) stays
 * the table's own; this only stands the experiment up in space, where "mostly empty, with a hard lump here and there" can be seen.
 */
function dress3d(f, state, c) {
  if (f.kind === 'joinview') return sceneDress(f, state, c, joinScene, { caps: { ball: 60, seg: 40, ring: 4, disc: 4, glass: 4 } });
  if (f.kind === 'field') {
    // Two plates standing along the bed: the + one in brass, the − one in steel, so the pull between them is something you can see.
    const g = new c.THREE.Group();
    const { scale: s, toPlate, ground, box } = c;
    // The same bars the flat picture prints: clear of the instrument's name and key, short of the right-hand end where the signs stand.
    const len = (box.x1 - box.x0 - 7.5) * s;
    const cx = (box.x0 + box.x1) / 2 - 2.25;
    const top = toPlate({ x: cx, y: box.y0 + 6.3 });
    const bottom = toPlate({ x: cx, y: box.y1 - 6.2 });
    const plus = buildChargePlate(len, { mats: c.mats, brass: true });
    plus.position.set(top.x, ground + 0.001, top.z);
    const minus = buildChargePlate(len, { mats: c.mats, brass: false });
    minus.position.set(bottom.x, ground + 0.001, bottom.z);
    g.add(plus, minus);
    const flight = sceneDress(f, state, c, fieldScene, { caps: { ball: 12, seg: 120, ring: 1, disc: 1, glass: 1 } });
    flight.add(g);
    return flight;
  }
  if (f.kind === 'tester') return sceneDress(f, state, c, testerScene, { caps: { ball: 40, seg: 60, ring: 16, disc: 8, glass: 4 } });
  if (f.kind !== 'beam' || !f.props.detectors) return null;
  const { scale: s, toPlate, ground } = c;
  // The shots fly in a scene; the foil and the source stand in it.
  const group = sceneDress(f, state, c, beamScene, { caps: { ball: 48, seg: 200, ring: 1, disc: 1, glass: 1 } });
  const place = (obj, ux, uy, y = 0) => { const p = toPlate({ x: ux, y: uy }); obj.position.set(p.x, ground + y, p.z); group.add(obj); return obj; };
  const { foil, source } = f.props;
  place(buildScatterFoil(16 * s, 11 * s, { mats: c.mats }), foil.x, foil.y, 0.001);
  place(buildBeamSource(5 * s, { mats: c.mats }), source.x, source.y, 0.001);
  return group;
}

const ATOMS_KIT_KINDS_R = { nucleus: 8 };

export const ATOMS_KIT = {
  id: ATOMS_KIT_ID,
  joinGap: 1.42,
  kinds: {
    atom: { r: R, split: true },
    proton: { r: R, nojoin: true },
    speck: { r: R, nojoin: true, ball: true },
    neutron: { r: R, nojoin: true },
    electron: { r: R / 2, nojoin: true },
    ion: { r: R, nojoin: true },
    nucleus: { r: 8, nojoin: true },
    specimen: { r: 6.8, nojoin: true },
    detector: { r: R, nojoin: true },
    card: { r: R, nojoin: true },
    model: { r: 9, nojoin: true, rect: { hw: 11, hh: 8 } },
    joint: { r: JOINT_R },
    pairs: { r: R, tool: true },
    single: { r: R, tool: true },
    lift: { r: R, tool: true },
    three: { r: R, tool: true },
    fcstamp: { r: R, tool: true },
    mark: { r: R, tool: true },
    gauge: { r: R, tool: true },
    dish: { r: 8 },
    lens: { r: 9, tool: true, onTop: true },
    cutter: { r: 6.5, tool: true },
    shaker: { r: 6.5, tool: true }
  },
  planJoin,
  settle(state) { settleLooseSlates(state); noteJoin(state); },
  // A close-up of the last pair pressed keeps the 2D clock running (`table2d.js` `tick`).
  // So do the beam's shots, the flight between the plates and the test's close-up (why-audits; at 3D On each dress runs its own clock).
  live: (state, o = {}) => Object.values(state.fixtures || {}).some(f => f.kind === 'joinview'
    || (!o.solid && (f.kind === 'field' || f.kind === 'tester' || (f.kind === 'beam' && f.props?.detectors)))),
  formulaOf,
  chargeOf,
  readPiece,
  run,
  onMiss: table => revealTable(table),
  piece3d,
  dress3d,
  deck3d: ligarDeck,
  paintPiece,
  printed,
  faceKey,
  paintFixture,
  paintTray(ctx, t, state, b) {
    if (t.view !== 'mass-tag') return;
    const zoneKey = `tray:${t.id}`;
    const atoms = Object.values(state.pieces).filter(p => !p.hidden && isAtom(p) && p.zone === zoneKey);
    if (!atoms.length) return;
    let first = atoms[0];
    if (Array.isArray(state.history)) {
      const presentIds = new Set(atoms.map(a => a.id));
      for (const h of state.history) {
        if (h?.place?.to === zoneKey && presentIds.has(h.place.piece)) {
          first = state.pieces[h.place.piece];
          break;
        }
      }
    }
    const el = elementOf(first.props.el);
    const mass = SCOPE_KINDS[Object.keys(SCOPE_KINDS).find(k => symOfKind(k) === el.sym)]?.mass;
    if (mass == null) return;
    const label = Number(mass.toFixed(1)).toString();
    plateText(ctx, label, b.X(b.r.x1 - 1.2), b.Y(b.r.y0 - 2.2), {
      size: Math.max(10, Math.round(2.8 * b.sc)),
      weight: 700,
      align: 'right',
      base: 'bottom',
      color: AMBER
    });
  },
  paintLink,
  linkRods,
  paintOrbit
};

registerKit(ATOMS_KIT);

/* ------------------------------------------------------------------
   THE SCRATCH CORNER
   A few loose atoms and a bin, on every atom-kit table, never graded. It is where a
   player plays with joining before anything asks about it.
   ------------------------------------------------------------------ */

/** The ids a stage's `check` must ignore: every scratch piece carries `props.scratch`. */
export const isScratch = p => Boolean(p?.props?.scratch);

/** The atoms in the corner. Hydrogen is one only: a loose player cannot make water by accident. */
const SCRATCH_ATOMS = ['H', 'O', 'Na', 'Cl'];

/**
 * The corner as table-spec pieces and a tray, to be spread into a stage's declaration:
 * `{pieces, tray}`. It occupies x 2..46, y 47..62 of a 120 x 64 table (the bottom left).
 */
export function scratchCorner({ x = 0, y = 0 } = {}) {
  const pieces = [
    { id: 'scr-1', kind: 'atom', label: 'H', at: { x: x + 28, y: y + 50 }, props: { el: 'H', scratch: true } },
    { id: 'scr-2', kind: 'atom', label: 'O', at: { x: x + 40, y: y + 50 }, props: { el: 'O', scratch: true } },
    { id: 'scr-3', kind: 'atom', label: 'Na', at: { x: x + 34, y: y + 58.5 }, props: { el: 'Na', scratch: true } },
    { id: 'scr-4', kind: 'atom', label: 'Cl', at: { x: x + 46, y: y + 58.5 }, props: { el: 'Cl', scratch: true } }
  ];
  const tray = { id: 'scr-bin', label: 'Channel', at: { x: x + 12, y: y + 55 }, size: { w: 20, h: 14 } };
  return { pieces, tray };
}

export const TABLE_BOUNDS = Object.freeze({ w: 120, h: 64 });

/**
 * A stage's declaration with the atom kit's furniture added: the kit, the standard bounds, the
 * scratch corner and a parked recorder strip. A stage that prints on the strip passes its own
 * `recorder` and keeps it.
 */
export function atomTable(spec) {
  const pieces = [...(spec.pieces || [])];
  const z = spec.zones || {};
  const trays = [...(z.trays || [])];
  if (spec.scratch) {
    const scratch = scratchCorner();
    pieces.push(...scratch.pieces);
    trays.push(scratch.tray);
  }
  const bounds = spec.bounds || { ...TABLE_BOUNDS };
  const recorder = spec.recorder || (spec.bounds ? { at: { x: bounds.w - 2.6, y: bounds.h - 2.4 }, size: { w: 5, h: 3.4 } } : PARKED_RECORDER);
  return {
    kit: ATOMS_KIT_ID,
    bounds,
    tools: [],
    recorder,
    ...spec,
    pieces,
    zones: { ...z, trays }
  };
}

/** The pieces standing in a zone (`'tray:one'`, `'slot:rd'`), off the scratch corner, as records. */
export function piecesIn(state, zone, kind = null) {
  return Object.values(state.pieces).filter(p => !p.hidden && !isScratch(p) && p.zone === zone && (!kind || p.kind === kind));
}

/** Where the paper strip parks on a table that never prints on it: a corner nothing else uses. */
export const PARKED_RECORDER = Object.freeze({ at: { x: 119.5, y: 63.5 }, size: { w: 1, h: 1 } });

export { VALENCE };

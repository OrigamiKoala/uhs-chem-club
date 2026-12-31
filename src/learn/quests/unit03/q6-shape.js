/**
 * q6-shape.js — Ligar, bench six: MOLECULAR SHAPE.
 *
 * The sixth bench on the world and its fourth TABLETOP (plan `bench-tabletop.md`, phase T3b). A hub stands on the plate and arms are
 * dropped on it: an arm carrying an atom, or a balloon for a lone pair. They push each other apart and settle where `vsepr.planDomains`
 * puts them, and the player lays a protractor on two arms to read the angle between them as a number, so nothing is judged by eye. A
 * dial turns the view of the hub, because the shape is the idea and a shape is a solid. Every reward card of this bench holds the
 * solid shape (`reward.model`, a `shape` model built from the same `planDomains`).
 *
 * THE CLICK (2026-10-23 rollout). A molecule is drawn flat on paper, so most students expect four things round a centre to lie flat like
 * a plus sign, 90 degrees apart. The quest asks for that prediction (the flat idea is two of the three cards), then lets four arms push
 * each other apart on the hub and reads the angle: they leave the flat and settle further apart than the flat cross would have them.
 *
 *   1  set the marker to the angle two arms settle at               -> arm, linear (a region of electrons round the hub is an electron domain)
 *   2  the angle between any two of three arms                     -> trigonal planar
 *   3  PREDICT: how do four arms arrange themselves?               (no instrument; the flat idea is a card)
 *   4  set the marker to the angle four arms settle at             -> tetrahedral, VSEPR
 *   5  build ammonia's hub as a pyramid of atoms                   -> trigonal pyramidal (a lone pair is an arm you cannot see in the shape)
 *   6  set the marker to the angle in water                        -> bent
 *   7  why the angle differs in each of three pairs                -> not every region of electrons repels equally
 *   8  six arms, 9 four bonds with two lone pairs                  -> octahedral, square planar
 *  10  five arms, 11 two bonds with three lone pairs               -> trigonal bipyramidal, linear
 *  12  count the domains in SF4 from its valence electrons
 *
 * EVERY SETTLING COMES FROM THE PLANNERS. An arm settles where `planDomains` puts it (ammonia's 107 degrees and water's 104.5 are the
 * real measured angles; every other shape is the ideal one), and the protractor reads `angleBetween`. `verify:learn` holds the two to
 * each other. Nothing says where a lone pair goes.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { RIG_MOLECULES, planDomains, bondAngles, angleBetween, SHAPES } from '../../engine/vsepr.js';
import {
  domainTable, hubSet, armPiece, balloonPiece, hubRead, molRead, molCard, piecesIn
} from '../../table/kits/domain.js';
import { predictStage, testPrompt, verdictLine } from './_ligar.js';
import { matterTable, note } from '../../table/kits/matter.js';
import { anglesFixture } from '../../table/kits/matter-angle.js';
import { traceRead } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 12 };

export const VOCABULARY = [
  { term: /\btrigonal bipyramidal\b/i, introducedAt: 10 },
  { term: /\bsquare planar\b/i, introducedAt: 9 },
  { term: /\boctahedral\b/i, introducedAt: 8 },
  { term: /\bbent\b/i, introducedAt: 6 },
  { term: /\btrigonal pyramidal\b/i, introducedAt: 5 },
  { term: /\btetrahedral\b/i, introducedAt: 4 },
  { term: /\bvsepr\b/i, introducedAt: 4 },
  { term: /\btrigonal planar\b/i, introducedAt: 2 },
  { term: /\blinear\b/i, introducedAt: 1 },
  { term: /\b(?:electron )?domains?\b/i, introducedAt: 1 }
];

export const BUILDS_ON = ['unit03/q4-dots', 'unit03/q3-distance', 'unit02/q4-cloud'];

const SPEAKER = 'Vess';

/** The key the player's guess is kept under (`engine/predict.js`), and the cards it is chosen from. */
const QUEST_KEY = 'unit03/q6-shape';
const GUESSES = [
  ['cross', 'the four domains lie flat, 90° apart', ['Flat cross'], 'cross'],
  ['solid', 'the four domains point out in three dimensions', ['Not flat'], 'tetra'],
  ['triangle', 'three domains lie flat and the fourth points straight up', ['Three flat, one up'], 'pyramid3']
];

/** Every piece says what it is, so no key needs a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   A hub on its plate at the left, the pieces in a tray at the right (label below the tray so 3D spheres never hide it),
   and a smooth 3D joystick below the tray. Answers are typed into the entry field.
   ------------------------------------------------------------------ */

const HUB_AT = { x: 37, y: 36 };

const binTray = (label = 'Electron domains') => ({ id: 'bin', label, labelBelow: true, at: { x: 97, y: 19 }, size: { w: 44, h: 28 }, cell: 13 });

/** A hub table: the hub, the pieces in the tray, and the smooth 3D joystick. */
function hubTable({ sym, arms, label = 'Central atom', gauge = false }) {
  const hs = hubSet('hub', sym, HUB_AT, { label, size: { w: 68, h: 66 }, gauge, turner: { x: 97, y: 56 }, turnerSize: { w: 34, h: 22 } });
  const inTray = arms.map(a => ({ ...a, zone: 'tray:bin' }));
  return domainTable({
    bounds: { w: 122, h: 72 },
    layout: 'as-drawn',
    pieces: [hs.piece, ...inTray],
    zones: { trays: [binTray()] },
    fixtures: [hs.fixture, hs.turner]
  });
}

const at0 = { x: 0, y: 0 };
const A = (id, sym, mult = 1, label = null) => armPiece(id, sym, at0, mult, label);
const L = id => balloonPiece(id, at0);

const near = (a, b, tol) => Math.abs(a - b) <= tol;
const ANGLE_TOL = 1.5;
const ANGLE_ENTRY = { id: 'angle', label: 'Angle', unit: '°' };
const DOMAIN_ENTRY = { id: 'domains', label: 'Domains', unit: '' };


/** The smallest angle between two of the hub's arms that pass `keep`. */
function smallestAngle(read, keep) {
  const ids = read.arms.map((a, i) => [a, i]).filter(([a]) => keep(a)).map(([, i]) => i);
  let best = Infinity;
  for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) best = Math.min(best, angleBetween(read.plan, ids[x], ids[y]));
  return best;
}

/* ------------------------------------------------------------------
   THE ELEVEN STAGES
   ------------------------------------------------------------------ */
/** A bond to an unnamed atom X on an unnamed central atom A, and the pieces of a stage. */
const X = i => A(`a${i}`, 'X', 1, 'Bond');
const bonds = n => Array.from({ length: n }, (_, i) => X(i + 1));
const NOT_ALL = 'Not everything from the tray is attached to the central atom yet.';
const unread = 'Type your angle measurement in the field below.';
const off = (v) => `The model's angle is not ${v}°: click an outer atom, the central atom, and a second outer atom to measure the angle.`;

/** Stage 7: pairs that differ in one thing, with their measured bond angles in degrees. */
export const ANGLE_CAUSES = [{ id: 'big', words: 'The outer atoms are larger' }, { id: 'lone', words: 'One lone electron, not a pair' }, { id: 'pull', words: 'The shared pairs sit further out' }];
export const ANGLE_PAIRS = [
  { name: 'A', cause: 'pull', from: { f: 'NH3', core: 'N', outer: 'H', angle: 107, lone: 2, r: 2, share: 0.3 }, to: { f: 'NF3', core: 'N', outer: 'F', angle: 102, lone: 2, r: 2.4, share: 0.9 } },
  { name: 'B', cause: 'big', from: { f: 'PF3', core: 'P', outer: 'F', angle: 98, lone: 2, r: 2.4, share: 0.8 }, to: { f: 'PI3', core: 'P', outer: 'I', angle: 102, lone: 2, r: 4.4, share: 0.8 } },
  { name: 'C', cause: 'lone', from: { f: 'NO2-', core: 'N', outer: 'O', angle: 115, lone: 2, r: 2.6, share: 0.55 }, to: { f: 'NO2', core: 'N', outer: 'O', angle: 134, lone: 1, r: 2.6, share: 0.55 } }
];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    title: 'Two Domains',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From Flat Drawings to 3D',
          body: 'Lewis structures show bonding, not real 3D angles. Around the central atom (the atom in the middle), each single, double, or triple bond counts as 1 electron domain, and each lone pair counts as 1 domain.'
        },
        {
          title: 'Repulsion Sets the Angle',
          body: 'Negative domains repel each other to spread as far apart as possible, shown by gray arcs. Attach both bonds from the tray, then click an outer atom, the center, and the other outer atom.'
        }
      ],
      body: 'An electron domain is a bond (single, double, or triple) or a lone pair on the central atom. Domains repel each other to spread as far apart as they can.'
    },
    prompt: 'What is the angle (in degrees) between two electron domains?',
    widget: { type: 'table', label: 'The bench' },
    entry: ANGLE_ENTRY,
    table: hubTable({ sym: 'A', arms: bonds(2) }),
    hints: [
      'Drag both bonds onto the central atom, then click an outer atom, the center, and the other outer atom to read the angle.',
      'Watch where the second bond settles when attached, and where the first one moves.',
      'Two domains that repel each other move until they point in opposite directions.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = entryNumber(t, 'angle');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: unread };
      if (r.n !== 2) return { ok: false, msg: 'Both bonds are not attached to the central atom yet.' };
      const real = angleBetween(r.plan, 0, 1);
      if (near(v, real, ANGLE_TOL)) return { ok: true };
      return { ok: false, msg: off(v) };
    },
    reward: {
      log: 'Two domains settle opposite.',
      title: 'Linear',
      body: '$180^\\circ$: the two domains point in opposite directions, as far apart as possible. This shape is linear, as in $\\ce{CO2}$ (where each double bond is one domain).',
      model: { type: 'shape', mol: 'CO2', angleLabel: '180°', caption: '$\\ce{CO2}$ · Linear ($180^\\circ$)' }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'Three Domains',
    briefing: {
      speaker: SPEAKER,
      body: 'Two domains settled $180^\\circ$ apart in a straight line. Now attach three bonds to the central atom and measure how far apart they spread.'
    },
    prompt: 'What is the angle between any two of three electron domains?',
    widget: { type: 'table', label: 'The bench' },
    entry: ANGLE_ENTRY,
    table: hubTable({ sym: 'A', arms: bonds(3) }),
    hints: [
      'Attach all three bonds to the central atom, then click an outer atom, the center, and another outer atom to read the angle.',
      'Notice whether the three bonds stay in one flat plane when you rotate the 3D view.',
      'Three equal domains split a full $360^\\circ$ circle evenly around the center.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = entryNumber(t, 'angle');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: unread };
      if (r.n !== 3) return { ok: false, msg: 'All three bonds are not attached to the central atom yet.' };
      const real = angleBetween(r.plan, 0, 1);
      if (near(v, real, ANGLE_TOL)) return { ok: true };
      return { ok: false, msg: off(v) };
    },
    reward: {
      log: 'Three domains form a flat triangle.',
      title: 'Trigonal Planar',
      body: '$120^\\circ$: three domains lie in a flat triangle, as far apart as possible. This shape is trigonal planar, as in $\\ce{BF3}$.',
      model: { type: 'shape', mol: 'BF3', angleLabel: '120°', caption: '$\\ce{BF3}$ · Trigonal planar ($120^\\circ$)' }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  predictStage({
    key: QUEST_KEY,
    title: 'Four Domains',
    briefing: {
      speaker: SPEAKER,
      body: 'Both two domains ($180^\\circ$) and three domains ($120^\\circ$) lie flat in one plane. Now predict how four domains arrange themselves in 3D space.'
    },
    prompt: 'Predict: How do four electron domains arrange themselves around a central atom?',
    cards: GUESSES,
    hints: [
      'If four domains stayed flat in a cross, neighboring domains would be $90^\\circ$ apart.',
      'Think about whether tilting into three dimensions lets the four domains get farther than $90^\\circ$ apart.',
      'All four domains repel each other equally, so compare the three models for equal spacing.'
    ],
    reward: {
      title: 'Prediction Recorded',
      body: 'The next stage builds methane ($\\ce{CH4}$) with four bonds around carbon.'
    }
  }),

  /* ---------------------------------------------------------------- 4 */
  {
    title: 'Methane',
    briefing: {
      speaker: SPEAKER,
      body: 'Test your prediction with methane ($\\ce{CH4}$), which has four single bonds and no lone pairs on carbon. Attach all four hydrogens and measure the H–C–H bond angle.'
    },
    get prompt() {
      return testPrompt(QUEST_KEY, GUESSES, 'what is the H–C–H bond angle in methane, $\\ce{CH4}$?');
    },
    widget: { type: 'table', label: 'The bench' },
    entry: ANGLE_ENTRY,
    table: hubTable({ sym: 'C', label: 'Carbon', arms: [A('h1', 'H'), A('h2', 'H'), A('h3', 'H'), A('h4', 'H')], roomy: true }),
    hints: [
      'Attach all four hydrogen atoms to carbon, rotate the 3D view, then click H, C, and another H to read the angle.',
      'Compare the four-bond 3D model with what a flat cross ($90^\\circ$) would give.',
      'Four identical domains spread into three dimensions to reach a wider angle than $90^\\circ$.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = entryNumber(t, 'angle');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: unread };
      if (r.atoms < 4) return { ok: false, msg: 'Attach all four hydrogen atoms to carbon first.' };
      const real = angleBetween(r.plan, 0, 1);
      if (near(v, real, ANGLE_TOL)) return { ok: true };
      return { ok: false, msg: off(v) };
    },
    get reward() {
      return {
        log: 'Methane: four bonds, 109.5°.',
        title: 'Tetrahedral',
        body: `${verdictLine(QUEST_KEY, 'solid')}$109.5^\\circ$, wider than $90^\\circ$ in a flat cross. This shape is tetrahedral, and the rule that domains spread as far apart as possible is VSEPR (valence shell electron pair repulsion).`,
        model: { type: 'shape', mol: 'CH4', angleLabel: '109.5°', caption: '$\\ce{CH4}$ · Tetrahedral ($109.5^\\circ$)' }
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    title: 'A Lone Pair',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Shape Comes From the Atoms',
          body: 'Ammonia ($\\ce{NH3}$) also has four electron domains, except one is a lone pair. A lone pair counts as a domain, though a molecule\'s shape name describes only its bonded atoms.'
        },
        {
          title: 'Why Lone Pairs Repel Harder',
          body: 'A bond\'s electrons are pulled between two nuclei, while a lone pair is held by only one nucleus and spreads wider. That makes a lone pair repel neighboring bonds more strongly.'
        }
      ],
      body: 'A lone pair counts as an electron domain, though molecular shape is named only from the bonded atoms. Held by only one nucleus, a lone pair spreads wider and repels bonds more strongly.'
    },
    prompt: 'Build ammonia ($\\ce{NH3}$) with its three bonds to hydrogen and one lone pair.',
    widget: { type: 'table', label: 'The bench' },
    table: hubTable({ sym: 'N', label: 'Nitrogen', arms: [A('h1', 'H'), A('h2', 'H'), A('h3', 'H'), L('l1')], gauge: true }),
    hints: [
      'Drag the three hydrogen atoms and the lone pair onto nitrogen, then rotate the 3D view with the joystick.',
      'Compare where the three hydrogen atoms sit before and after the lone pair is attached.',
      'A lone pair repels the bonds just like any electron domain, but molecular shape is traced only by the atoms.'
    ],
    check(state) {
      const r = hubRead(state.table, 'hub');
      if (r.atoms < 3) return { ok: false, notYet: true, msg: 'Not all three hydrogen atoms are attached to nitrogen yet.' };
      if (r.height > 0.1) return { ok: true };
      return { ok: false, msg: 'This model has only three electron domains, so its atoms lie flat; ammonia\'s nitrogen has four.' };
    },
    reward: {
      log: 'Three bonds and a lone pair.',
      title: 'Trigonal Pyramidal',
      body: '107°: the lone pair is one of four domains and repels the three bonds more strongly, forming a pyramid with nitrogen at the top. This shape is trigonal pyramidal.',
      model: { type: 'shape', mol: 'NH3', angleLabel: '107°', caption: '$\\ce{NH3}$ · Trigonal pyramidal ($107^\\circ$)' }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    title: 'Two Lone Pairs',
    briefing: {
      speaker: SPEAKER,
      body: 'In ammonia, one lone pair narrowed the bond angle from $109.5^\\circ$ to $107^\\circ$. Water ($\\ce{H2O}$) replaces a second bond with a second lone pair.'
    },
    prompt: 'What is the H–O–H bond angle in water?',
    widget: { type: 'table', label: 'The bench' },
    entry: ANGLE_ENTRY,
    table: hubTable({ sym: 'O', label: 'Oxygen', arms: [A('h1', 'H'), A('h2', 'H'), L('l1'), L('l2')] }),
    hints: [
      'Water\'s oxygen has two bonds and two lone pairs: attach all four, then click H, O, and H to read the angle.',
      'Compare this angle with the 109.5° in methane, where all four domains were bonds.',
      'A lone pair is held by only one nucleus and spreads wider than a bond, so it repels neighboring bonds more strongly.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = entryNumber(t, 'angle');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: unread };
      const hs = r.arms.map((a, i) => [a, i]).filter(([a]) => a.kind === 'arm');
      if (r.lone < 2 || hs.length < 2) return { ok: false, msg: NOT_ALL };
      const real = angleBetween(r.plan, hs[0][1], hs[1][1]);
      if (near(v, real, ANGLE_TOL)) return { ok: true };
      return { ok: false, msg: off(v) };
    },
    reward: {
      log: 'Lone pairs repel more strongly.',
      title: 'Bent',
      body: '104.5°: lone pairs repel more strongly than bonds, narrowing the bond angle from 109.5° to 104.5°. With two bonds and two lone pairs, the molecule\'s shape is bent.',
      model: { type: 'shape', mol: 'H2O', morphFrom: 'CH4', angleLabel: '104.5°', caption: '$\\ce{H2O}$ · Bent ($104.5^\\circ$)' }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  (() => ({
    title: 'Why Angles Differ',
    briefing: {
      speaker: SPEAKER,
      parts: [
        { title: 'Same Domains, Different Angles', body: 'You saw that a lone pair pushes bonds together. But two molecules with the same domains can still have different angles, because domains do not all repel equally.' },
        { title: 'Three Pairs to Explain', body: 'Each pair changes only one thing. Choose a pair, press "Change", and watch the atoms, the electrons and the angle together.' }
      ],
      body: 'Two molecules with the same domains can still have different angles, because domains do not all repel equally. Each pair on the bench changes only one thing.'
    },
    prompt: 'What makes the angle change in each pair?',
    widget: { type: 'table', label: 'The bench' },
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 146, h: 91 }, recorder: { at: { x: 143, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: ANGLE_CAUSES.map((c, i) => note(c.id, c.words, { x: 25 + (i % 3) * 48, y: 80 })),
      fixtures: [anglesFixture('ang', { x: 45, y: 31 }, { cases: ANGLE_PAIRS, w: 84, h: 58 })],
      zones: { slots: ANGLE_PAIRS.map((q, i) => ({ id: `s${q.name}`, label: `Pair ${q.name}`, at: { x: 116, y: 11 + i * 21.5 }, size: { w: 46, h: 14.4 } })) }
    }),
    hints: [
      'Play each pair and look for the one thing that is different afterward.',
      'Compare where the shared electrons sit, how large the outer atoms are, and how many electrons are in the space above.',
      'Electrons close to the central atom repel each other strongly, and large outer atoms need more room.'
    ],
    check(state) {
      const t = state.table; const r = traceRead(t, 'ang');
      const k = ANGLE_PAIRS.findIndex((_, i) => !r.did(i)); if (k >= 0) return { ok: false, notYet: true, msg: `Play pair ${ANGLE_PAIRS[k].name} first.` };
      for (const q of ANGLE_PAIRS) {
        const p = Object.values(t.pieces).find(x => x.zone === `slot:s${q.name}`);
        if (!p) return { ok: false, notYet: true, msg: `Place a cause for pair ${q.name}.` };
        if (p.id !== q.cause) return { ok: false, msg: `Pair ${q.name} does not show that. Play it again and watch what changes.` };
      }
      return { ok: true };
    },
    reward: {
      log: 'Shared pairs pulled outward, larger outer atoms, or one lone electron: each changes the angle.',
      title: 'Not All Repulsion Is Equal',
      body: 'Fluorine pulls the shared pairs away from nitrogen, so they repel less and the angle closes. Larger iodine atoms, or a lone pair with one electron missing, let the angle open.'
    }
  }))(),

  /* ---------------------------------------------------------------- 8 */
  {
    title: 'Six Domains',
    briefing: {
      speaker: SPEAKER,
      body: 'On Bench 4, atoms in period 3 and lower could hold more than 8 electrons (expanded octets), allowing 5 or 6 domains. Start with six, because all six positions are identical.'
    },
    prompt: 'What is the angle between neighboring electron domains when there are six?',
    widget: { type: 'table', label: 'The bench' },
    entry: ANGLE_ENTRY,
    table: hubTable({ sym: 'A', arms: bonds(6), roomy: true }),
    hints: [
      'Attach all six bonds, rotate with the joystick, and click three atoms (outer, center, neighbor) to read the angle.',
      'Compare the angle between two neighboring bonds with the angle between two opposite bonds.',
      'All six domains spread as far apart as possible, so every bond has the same symmetric arrangement of neighbors.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = entryNumber(t, 'angle');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: unread };
      if (r.n !== 6) return { ok: false, msg: 'All six bonds are not attached to the central atom yet.' };
      const real = smallestAngle(r, a => a.kind === 'arm');
      if (near(v, real, ANGLE_TOL)) return { ok: true };
      return { ok: false, msg: `Two neighboring bonds on the model are not ${v}° apart: click two that are next to each other.` };
    },
    reward: {
      log: 'Six domains settle on the corners of an octahedron.',
      title: 'Octahedral',
      body: '$90^\\circ$: each domain has four neighbors at $90^\\circ$ and one directly opposite at $180^\\circ$. This shape is octahedral, as in sulfur hexafluoride ($\\ce{SF6}$).',
      model: { type: 'shape', mol: 'SF6', angleLabel: '90°', caption: '$\\ce{SF6}$ · Octahedral ($90^\\circ$)' }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    title: 'Four Bonds, Two Lone Pairs',
    briefing: {
      speaker: SPEAKER,
      body: 'Now replace two of the six bonds with lone pairs. Because lone pairs repel more strongly than bonds, watch where they settle among the six positions.'
    },
    prompt: 'With four bonds and two lone pairs around a central atom, what is the angle between neighboring bonds?',
    widget: { type: 'table', label: 'The bench' },
    entry: ANGLE_ENTRY,
    table: hubTable({ sym: 'A', arms: [...bonds(4), L('l1'), L('l2')], roomy: true }),
    hints: [
      'Attach the four bonds and two lone pairs, then rotate with the joystick to see where the lone pairs sit.',
      'Compare where the two lone pairs settle with the positions left for the four bonds.',
      'Lone pairs repel more strongly than bonds, so they settle as far from each other as six positions allow.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = entryNumber(t, 'angle');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: unread };
      if (r.lone < 2 || r.atoms < 4) return { ok: false, msg: NOT_ALL };
      const real = smallestAngle(r, a => a.kind === 'arm');
      if (near(v, real, ANGLE_TOL)) return { ok: true };
      return { ok: false, msg: `Two neighboring bonds on the model are not ${v}° apart: click a bonded atom, the center, and a neighbor.` };
    },
    reward: {
      log: 'Two lone pairs sit opposite, and the four atoms lie flat.',
      title: 'Square Planar',
      body: '$90^\\circ$: the two lone pairs sit opposite each other, leaving the four bonds in a flat square around the central atom. This shape is square planar, as in xenon tetrafluoride ($\\ce{XeF4}$).',
      model: { type: 'shape', mol: 'XeF4', angleLabel: '90°', caption: '$\\ce{XeF4}$ · Square planar ($90^\\circ$)' }
    }
  },

  /* ---------------------------------------------------------------- 10 */
  {
    title: 'Five Domains',
    briefing: {
      speaker: SPEAKER,
      body: 'Unlike four or six domains, five domains cannot all share identical positions. Attach all five bonds to see the two kinds of positions they form.'
    },
    prompt: 'When five electron domains put three in a flat triangle, what is the angle between two domains in that triangle?',
    widget: { type: 'table', label: 'The bench' },
    entry: ANGLE_ENTRY,
    table: hubTable({ sym: 'A', arms: bonds(5), roomy: true }),
    hints: [
      'Attach all five bonds, rotate with the joystick until you see the flat triangle of three, and click an atom in that triangle, the center, and another triangle atom.',
      'Compare the angle between two bonds in the triangle with the angle between a triangle bond and one of the top or bottom bonds.',
      'Five domains cannot all be equivalent: three form a flat triangle around the middle, and two sit directly above and below it.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = entryNumber(t, 'angle');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: unread };
      if (r.n !== 5) return { ok: false, msg: 'All five bonds are not attached to the central atom yet.' };
      const angles = bondAngles(r.plan);
      const middle = angles[Math.floor(angles.length / 2)];
      if (near(v, middle, ANGLE_TOL)) return { ok: true };
      if (angles.some(x => near(v, x, ANGLE_TOL))) return { ok: false, msg: `${v}° is an angle on this model, but not between two bonds in the flat triangle.` };
      return { ok: false, msg: `No two bonds on the model are ${v}° apart.` };
    },
    reward: {
      log: 'Five domains make two kinds of position.',
      title: 'Trigonal Bipyramidal',
      body: '$120^\\circ$ between domains in the flat triangle, and $90^\\circ$ to the two domains above and below it. This shape is trigonal bipyramidal, as in phosphorus pentachloride ($\\ce{PCl5}$).',
      model: { type: 'shape', mol: 'PCl5', angleLabel: '120° / 90°', caption: '$\\ce{PCl5}$ · Trigonal bipyramidal ($90^\\circ$, $120^\\circ$, $180^\\circ$)' }
    }
  },

  /* ---------------------------------------------------------------- 11 */
  {
    title: 'Two Bonds, Three Lone Pairs',
    briefing: {
      speaker: SPEAKER,
      body: 'Now place three lone pairs among five electron domains. Compare the flat triangle positions ($120^\\circ$ apart) with the two opposite pole positions ($90^\\circ$ from the triangle).'
    },
    prompt: 'With two bonds and three lone pairs around a central atom, what is the angle between the two bonds?',
    widget: { type: 'table', label: 'The bench' },
    entry: ANGLE_ENTRY,
    table: hubTable({ sym: 'A', arms: [...bonds(2), L('l1'), L('l2'), L('l3')], roomy: true }),
    hints: [
      'Attach the two bonds and three lone pairs, rotate with the joystick, and click a bonded atom, the center, and the other bonded atom.',
      'Compare where the three lone pairs settled with the triangle and top/bottom positions from the last stage.',
      'Lone pairs repel more than bonds, so ask which positions give the three lone pairs the most space; in the flat triangle, the three lone pairs sit 120° apart, farther from each other than any other arrangement allows.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = entryNumber(t, 'angle');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: unread };
      if (r.lone < 3 || r.atoms < 2) return { ok: false, msg: NOT_ALL };
      const hs = r.arms.map((a, i) => [a, i]).filter(([a]) => a.kind === 'arm');
      const real = angleBetween(r.plan, hs[0][1], hs[1][1]);
      if (near(v, real, ANGLE_TOL)) return { ok: true };
      return { ok: false, msg: `The two bonds on the model are not ${v}° apart: click a bonded atom, the center, and the other bonded atom.` };
    },
    reward: {
      log: 'Three lone pairs leave the two atoms opposite.',
      title: 'Linear, From Five Domains',
      body: '$180^\\circ$: the three lone pairs take the flat triangle where they are farthest apart, leaving the two bonds pointing opposite ways in a straight line (linear), as in $\\ce{XeF2}$.',
      model: { type: 'shape', mol: 'XeF2', angleLabel: '180°', caption: '$\\ce{XeF2}$ · Linear ($180^\\circ$)' }
    }
  },

  /* ---------------------------------------------------------------- 12 */
  {
    title: 'Count the Domains',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Finding Domains From Valence Electrons',
          body: 'To predict a molecule\'s shape without a model, count each bond (single, double, or triple = 1) and each lone pair on the central atom. Here $e^-$ means electrons.'
        },
        {
          title: 'A Worked Example',
          body: 'For neutral single-bonded molecules, any leftover valence electrons on the central atom form lone pairs. Here is ammonia ($\\ce{NH3}$):',
          worked: {
            find: 'the number of electron domains around nitrogen in $\\ce{NH3}$',
            steps: [
              { tex: '\\text{leftover on N} = \\hl{5} - \\hl{3} = \\hl{2\\text{ e}^-}', say: 'Nitrogen brings 5 valence electrons and uses 3 of them in single bonds to hydrogen.' },
              { tex: '\\text{lone pairs} = \\frac{\\hl{2}}{2} = \\hl{1}', say: 'Two leftover electrons make 1 lone pair on nitrogen.' },
              { tex: '\\text{domains} = \\hl{3\\text{ bonds}} + \\hl{1\\text{ lone pair}} = \\hl{4}', say: 'Each bond and each lone pair counts as 1 domain, giving 4 domains total.' }
            ]
          }
        }
      ],
      body: 'Count each bond (single, double, or triple) as 1 domain and each lone pair of leftover valence electrons on the central atom as 1 domain. Here is the example for $\\ce{NH3}$:',
      worked: {
        find: 'the number of electron domains around nitrogen in $\\ce{NH3}$',
        steps: [
          { tex: '\\text{leftover on N} = \\hl{5} - \\hl{3} = \\hl{2\\text{ e}^-}', say: 'Nitrogen brings 5 valence electrons and uses 3 of them in single bonds to hydrogen.' },
          { tex: '\\text{lone pairs} = \\frac{\\hl{2}}{2} = \\hl{1}', say: 'Two leftover electrons make 1 lone pair on nitrogen.' },
          { tex: '\\text{domains} = \\hl{3\\text{ bonds}} + \\hl{1\\text{ lone pair}} = \\hl{4}', say: 'Each bond and each lone pair counts as 1 domain, giving 4 domains total.' }
        ]
      }
    },
    prompt: 'How many electron domains surround the sulfur atom in $\\ce{SF4}$?',
    widget: { type: 'table', label: 'The bench' },
    entry: DOMAIN_ENTRY,
    table: domainTable({
      bounds: { w: 46, h: 30 },
      layout: 'as-drawn',
      pieces: [molCard('sf', 'SF4', { x: 23, y: 15 })]
    }),
    hints: [
      'The card shows sulfur bonded to four fluorine atoms; type the total number of electron domains in the field.',
      'Compare sulfur\'s 6 valence electrons with the 4 electrons used in its bonds to fluorine.',
      'Leftover electrons on sulfur form a lone pair, and every bond or lone pair on the central atom counts as one electron domain.'
    ],
    check(state) {
      const t = state.table;
      const v = entryNumber(t, 'domains');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type the number of electron domains.' };
      const n = planDomains(RIG_MOLECULES.SF4.arms).n;
      if (v === n) return { ok: true };
      return v === 4
        ? { ok: false, msg: 'Four counts only the bonds to fluorine: check how many of sulfur\'s six valence electrons are left over.' }
        : { ok: false, msg: `${v} is not the total number of bonds and lone pairs on sulfur.` };
    },
    reward: {
      log: 'Four bonds and one lone pair make five domains.',
      title: 'Counting Domains',
      body: 'Four bonds use four of sulfur\'s six valence electrons, and the remaining two form a lone pair: five electron domains (seesaw shape).',
      math: {
        find: 'the number of electron domains around sulfur in $\\ce{SF4}$',
        steps: [
          { tex: '\\text{leftover on S} = \\hl{6} - \\hl{4} = \\hl{2\\text{ e}^-}', say: 'Sulfur is in column 16 (6 valence electrons) and uses 4 in single bonds to fluorine.' },
          { tex: '\\text{lone pairs} = \\frac{\\hl{2}}{2} = \\hl{1}', say: 'Those 2 leftover electrons form 1 lone pair on sulfur.' },
          { tex: '\\text{domains} = \\hl{4\\text{ bonds}} + \\hl{1\\text{ lone pair}} = \\hl{5}', say: 'Four bonds plus one lone pair give 5 electron domains.' }
        ]
      },
      last: true
    }
  }
];

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Electron domains repel and spread as far apart as they can: 180° for two, 120° for three, 109.5° for four, 90° for six, and a 120° ring with two at 90° for five.'
    },
    {
      heading: 'Lone Pairs',
      body: 'A lone pair counts as an electron domain, but molecular shape is named only from the atoms. Lone pairs repel more strongly than bonds, narrowing bond angles and taking the farthest-apart positions.'
    },
    {
      heading: 'Next',
      body: 'The next bench asks which molecules have a positive end and a negative end.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by
   direct actions, by drag and by two taps. An arm is dropped on the hub (`on`); nothing here says where an arm settles.
   ------------------------------------------------------------------ */

const on = (...ids) => ids.map(id => ({ join: [id, 'hub'] }));
const typeAng = value => ({ type: { entry: 'angle', value: String(value) } });
const typeDom = value => ({ type: { entry: 'domains', value: String(value) } });
const guess = id => ({ place: { piece: id, to: 'slot:guess' } });

/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
const playAll = [1, 2, 3].flatMap(v => [{ setDial: { fixture: 'ang', dial: 'pick', value: v } }, { run: 'ang' }]);

export const SOLUTIONS = [
  [...on('a1', 'a2'), typeAng(180)],
  [...on('a1', 'a2', 'a3'), typeAng(120)],
  [guess('solid')],
  [...on('h1', 'h2', 'h3', 'h4'), typeAng(109.5)],
  [...on('h1', 'h2', 'h3', 'l1')],
  [...on('h1', 'h2', 'l1', 'l2'), typeAng(104.5)],
  [...playAll, ...ANGLE_PAIRS.map(q => ({ place: { piece: q.cause, to: `slot:s${q.name}` } }))],
  [...on('a1', 'a2', 'a3', 'a4', 'a5', 'a6'), typeAng(90)],
  [...on('a1', 'a2', 'a3', 'a4', 'l1', 'l2'), typeAng(90)],
  [...on('a1', 'a2', 'a3', 'a4', 'a5'), typeAng(120)],
  [...on('a1', 'a2', 'l1', 'l2', 'l3'), typeAng(180)],
  [typeDom(5)]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [...on('a1', 'a2'), typeAng(120)],
  [...on('a1', 'a2', 'a3'), typeAng(90)],
  [],
  [...on('h1', 'h2', 'h3', 'h4'), typeAng(90)],
  [...on('h1', 'h2', 'h3')],
  [...on('h1', 'h2', 'l1', 'l2'), typeAng(109.5)],
  [...playAll, { place: { piece: 'big', to: 'slot:sA' } }, { place: { piece: 'pull', to: 'slot:sB' } }, { place: { piece: 'lone', to: 'slot:sC' } }],
  [...on('a1', 'a2', 'a3', 'a4', 'a5', 'a6'), typeAng(109.5)],
  [...on('a1', 'a2', 'a3', 'a4', 'l1', 'l2'), typeAng(180)],
  [...on('a1', 'a2', 'a3', 'a4', 'a5'), typeAng(90)],
  [...on('a1', 'a2', 'l1', 'l2', 'l3'), typeAng(120)],
  [typeDom(4)]
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the planners. */
export { RIG_MOLECULES, planDomains, bondAngles, SHAPES, molRead, piecesIn };

/**
 * q1-joins.js — Ligar, bench one: WHAT HOLDS.
 *
 * The first bench on the second world, and its first TABLETOP (plan `bench-tabletop.md`, phase T1b). Tallow spent six benches on one
 * atom at a time; this one hands the player loose atoms and asks them to put two together. A pair that holds snaps (an electron
 * visibly crosses, or a pair of electrons settles in the joint); a pair that does not drifts apart when let go. A stage is graded on
 * what is on the table when Submit is pressed.
 *
 * THE CLICK (2026-10-23 rollout). Most students arrive believing that atoms only join when they are DIFFERENT ("two of the same
 * thing have nothing to trade"). So the quest opens on a prediction about two hydrogen atoms (the wrong idea is a card), and the very
 * next bench presses four pairs: the hydrogen pair holds, a pair of different atoms (argon with hydrogen) comes apart, and the rings
 * on the atoms' rims show why. Only then is the word "bond" given.
 *
 *   1  PREDICT: what happens when two hydrogen atoms are brought together?   (no instrument; the wrong idea is a card)
 *   2  drag a hydrogen pair along the energy curve and leave it where it settles -> why two atoms bond (teaching pass 2026-11-12;
 *      this stage was `q3-distance` stage 1, moved here so the reason for a bond is seen before the full-shell rule is used)
 *   3  press four pairs, sort the ones that bonded                            -> which atoms bond
 *   4  sort four pairs by whether an electron was transferred or a pair shared -> electronegativity, ionic and covalent bonds
 *   5  bond chlorine atoms to one magnesium atom until nothing is charged      -> the counts fix the ratio
 *   6  sort four pairs by the number of pairs between them                     -> single, double and triple bonds
 *   -- debrief: why atoms bond, the two kinds of bond, and why a compound has one formula.
 *
 * Cut as repeats of those ideas (the pairs and the trays changed, the idea did not): "fill the outer shell of every atom" (stage 2
 * shows the rings), "build a charged pair and a neutral pair" (stage 3 sorts them), "read it off the catalogue" and "build the recipe"
 * (stages 3 and 4 already hold both).
 *
 * THE TABLE (`table/`, `kits/atoms.js`, the bond-scale half). Whether a pair holds is `joinbench.js` `planJoin` asked against the
 * atoms' shells as they stand; no stage declares an outcome and none refuses a join: any pair may be tried, and what happens is shown.
 * `SOLUTIONS` and `MISSES` are scripts of the player's own actions, replayed by `verify:table` by drag and by two taps. Words are
 * plain until earned: the faces carry no charge until stage 3, and a refusal says what the table shows, never why.
 *
 * Everything Tallow taught is a plain word here: atom, element, proton, neutron, electron, shell, valence, isotope, ion, cation, anion,
 * metal, nonmetal. What this quest has to earn is on `VOCABULARY`.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { atomTable, pairRead, closureOf } from '../../table/kits/atoms.js';
import { joinView } from '../../table/kits/atoms-join.js';
import { bondsTable, wellRead } from '../../table/kits/bonds.js';
import { PAIRS } from '../../engine/bonddata.js';
import { clusterOf } from '../../table/snap.js';
import { applyNotes } from '../../table/notes.js';
import { predictStage, testPrompt, verdictLine, wells, wellRow } from './_ligar.js';

export const meta = { stageCount: 6 };

/**
 * The stage whose reward card first says each term (`verify:learn` holds the card to it; `verify:table` keeps a Tour step from
 * using the term earlier). The specific entries come first: the list is searched in order.
 */
export const VOCABULARY = [
  { term: /\bdouble bonds?\b/i, introducedAt: 6 },
  { term: /\btriple bonds?\b/i, introducedAt: 6 },
  { term: /\belectronegativ\w*/i, introducedAt: 4 },
  { term: /\bionic\b/i, introducedAt: 4 },
  { term: /\bcovalent\b/i, introducedAt: 4 },
  { term: /\bbond(s|ed|ing)?\b/i, introducedAt: 2 }
];

const SPEAKER = 'Vess';

/** The key the player's guess is kept under (`engine/predict.js`), and the cards it is chosen from. */
const QUEST_KEY = 'unit03/q1-joins';
const GUESSES = [
  ['hold', 'the hydrogen atoms stay together', ['They stay together', 'Something holds', 'the two']],
  ['apart', 'the hydrogen atoms drift apart', ['They drift apart', 'Identical atoms', 'have nothing to swap']],
  ['merge', 'the hydrogen atoms merge', ['They merge', 'into one bigger', 'atom']]
];

/** The legend lines. This bench has no keys: its atoms are dragged. Kept so the quest contract (`toolNoteFor`) holds. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   One layout, so the furniture is always where the hand expects it (120 x 64 units): the atoms in
   pairs along the top (a pair stands close, the next pair further off) and the trays under them. A pair
   is two atoms that start side by side; the table lets any atom join any other, and a stage only grades
   the pairs it handed over.
   ------------------------------------------------------------------ */

const atomAt = (id, el, x, y) => ({ id, kind: 'atom', label: el, at: { x, y }, props: { el } });
const trayAt = (id, label, x, y, w = 26, h = 14) => ({ id, label, at: { x, y }, size: { w, h } });

/** What the faces show: the rings of an outer shell from stage 2 on, the charge once a join has handed an electron (stage 3). */
const OPTS_2 = { words: 'shells', shells: true, charges: false };
const OPTS_3 = { words: 'shells', shells: true };
/** Stage 3 prints how hard each atom pulls on shared electrons, so the gap between two atoms can be compared before a pair is pressed. */
const OPTS_PULL = { ...OPTS_3, pull: true };

/** The atoms of one stage laid in pairs along y: `[[idA, elA, idB, elB], ...]` at the given x of each pair's left atom. */
function pairsAt(y, xs, list) {
  return list.flatMap(([ia, ea, ib, eb], k) => [atomAt(ia, ea, xs[k], y), atomAt(ib, eb, xs[k] + 12, y)]);
}

/**
 * The same pairs in a 2 x 2 grid (rows `ys`, left atoms at `xs`), with the pairs far enough apart that a drag toward a partner can never
 * land on a stranger.
 */
function pairsGrid(ys, xs, list) {
  return list.flatMap(([ia, ea, ib, eb], k) => {
    const x = xs[k % 2];
    const y = ys[Math.floor(k / 2)];
    return [atomAt(ia, ea, x, y), atomAt(ib, eb, x + 16, y)];
  });
}

/** Where a pair stood, from the stage's own declaration: used by the checks to tell a pair from a stranger. */
const mates = pairs => pairs.map(([a, , b]) => [a, b]);

/** The pair a check reads, with its atoms filed or not: `{joined, type, pairs, tray}`. */
function readPairs(t, list, trays) {
  return mates(list).map(([a, b]) => {
    const r = pairRead(t, a, b);
    const za = r.zones[0];
    const zb = r.zones[1];
    return { ...r, a, b, tray: za && za === zb ? trays.find(k => za === `tray:${k}`) || null : null, split: Boolean(za && zb && za !== zb), filed: Boolean(za && zb) };
  });
}

const STRAY = 'An atom is joined to one it did not start beside.';

/** The close-up of the last pair pressed (why-audit fix B), in the table's top right; the atoms stand to its left. */
const WIDE = { bounds: { w: 116, h: 70 }, layout: 'as-drawn', fixtures: [joinView('jv', { x: 88, y: 21 }, { w: 48, h: 36 })] };

/* ------------------------------------------------------------------
   THE SIX STAGES
   ------------------------------------------------------------------ */
const P2 = [['a1', 'Na', 'a2', 'Cl'], ['b1', 'Ne', 'b2', 'Ne'], ['c1', 'H', 'c2', 'H'], ['d1', 'Ar', 'd2', 'H']];
const P3 = [['m1', 'Mg', 'm2', 'O'], ['h1', 'H', 'h2', 'Cl'], ['k1', 'K', 'k2', 'F'], ['d1', 'C', 'd2', 'H']];
const P5 = [['u1', 'H', 'u2', 'H'], ['v1', 'O', 'v2', 'O'], ['w1', 'N', 'w2', 'N'], ['x1', 'F', 'x2', 'F']];

/** Stage 2: how near the lowest point of the curve the pair must be left (pm), and whether it has been dragged at all. */
const SETTLE_TOL = Math.max(6, Math.round(PAIRS['H-H'].r0 * 0.1));
const TRAY_NAME = { bonded: 'Formed a bond', apart: 'Did not bond', ionic: 'Ionic bond', covalent: 'Covalent bond', one: 'Single bond', two: 'Double bond', three: 'Triple bond' };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  predictStage({
    key: QUEST_KEY,
    title: 'Two of the Same',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Inside an Atom',
          body: 'Every atom has a positive nucleus (holding positive protons) at its center and negative electrons around it. Opposite charges attract, and like charges repel.'
        },
        {
          title: 'Two Hydrogen Atoms',
          body: 'A hydrogen atom has one proton and one electron. Think about the attractions and repulsions when two hydrogen atoms approach each other.'
        }
      ],
      body: 'Each hydrogen atom has a positive nucleus and a negative electron, where opposite charges attract and like charges repel. Predict what happens when two hydrogen atoms approach.'
    },
    prompt: 'Predict: What happens when two hydrogen atoms are brought together?',
    cards: GUESSES,
    preview: 'atoms',
    hints: [
      'Each atom holds one positive nucleus and one negative electron.',
      'Compare how each nucleus pulls on the other atom\'s electron with how the two nuclei repel each other.',
      'Think about whether two identical atoms can lower their energy by staying near each other.'
    ],
    reward: {
      title: 'Prediction Recorded',
      body: 'The next stage brings two hydrogen atoms together to test your prediction.'
    }
  }),

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'What Holds Two Atoms',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Distance and Energy',
          body: 'The graph plots potential energy (stored energy based on position) against distance between the two nuclei (plural of nucleus) in picometers ($\\text{pm}$, trillionths of a meter).'
        },
        {
          title: 'Attraction vs Repulsion',
          body: 'Energy is zero when the atoms are far apart, measured in $\\text{kJ/mol}$ (kilojoules for a batch of $6.02 \\times 10^{23}$ pairs, called a mole). Opposite charges attracting lowers energy, while two nuclei too close repel sharply, so the pair settles at the lowest energy.'
        },
        {
          title: 'On the Track',
          body: 'The dots are the two electrons. Green lines show attraction to the nuclei, and gray arrows show the two nuclei repelling each other.'
        }
      ],
      body: 'Each nucleus attracts both electrons (lowering energy), while the two nuclei repel each other sharply when too close. Drag the pair along the track to find the distance with the lowest energy.'
    },
    get prompt() {
      return testPrompt(QUEST_KEY, GUESSES, 'at what distance apart do two hydrogen atoms settle?');
    },
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 120, h: 72 },
      layout: 'as-drawn',
      fixtures: [wells('w', [wellRow('a', 'H-H', 'Pair', 200)], { at: { x: 58, y: 34 }, size: { w: 110, h: 62 }, top: 14, margin: 10, discs: true, grab: 7, discK: 0.17, components: true, plot: { y0: 26, foot: 9 } })]
    }),
    hints: [
      'Drag the right-hand atom along the track and watch the energy curve and the two dotted traces.',
      'Compare how quickly the attraction trace and the repulsion trace change as the atoms get very close.',
      'Find the distance where moving closer stops lowering the energy; repulsion takes over inside that point.'
    ],
    check(state) {
      const r = wellRead(state.table, 'w').rows[0];
      if (r.lo === r.hi) return { ok: false, notYet: true, msg: 'Drag the atom along the track to draw the curve.' };
      if (Math.abs(r.gap - r.r0) <= SETTLE_TOL) return { ok: true };
      return r.gap < r.r0
        ? { ok: false, msg: `At ${r.gap} pm, repulsion rises sharply and the energy is higher than it is a little farther out.` }
        : { ok: false, msg: `At ${r.gap} pm, the energy is still falling as the atoms get closer.` };
    },
    get reward() {
      return {
        log: 'The lowest point of the curve.',
        title: 'Chemical Bond',
        body: `${verdictLine(QUEST_KEY, 'hold')}The pair settles at the lowest energy, where each nucleus attracts both electrons without strong nuclear repulsion. Atoms held together this way form a chemical bond.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    title: 'Press Them Together',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Do All Pairs Bond?',
          body: 'Two hydrogen atoms formed a chemical bond because coming together lowered their energy. Now test four different pairs of atoms to see which ones stay joined.'
        },
        {
          title: 'Outer Shells',
          see: 'shells-fill',
          body: 'Electrons sit in layers called shells, and only outer-shell (valence) electrons take part in bonding. An outer shell is full at 2 electrons in the first shell or 8 in the next; a lit ring means that shell is already full, so adding or sharing electrons raises energy instead of bonding.'
        }
      ],
      body: 'Electrons sit in shells around the nucleus, and a lit ring means the outer shell is already full (2 in the first shell, 8 in the next). Test all four pairs to see which ones form a bond.'
    },
    prompt: 'Which pairs of atoms form a bond?',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...WIDE,
      opts: OPTS_2,
      pieces: pairsGrid([11, 28], [10, 40], P2),
      zones: { trays: [trayAt('bonded', TRAY_NAME.bonded, 30, 54, 52, 18), trayAt('apart', TRAY_NAME.apart, 84, 54, 52, 18)] }
    }),
    hints: [
      'Drag one atom onto its partner and let go to see if they stay joined.',
      'In the close-up, compare the outer electrons of the pairs that stayed joined with those that came apart.',
      'A lit ring means that atom\'s outer shell already holds all it can, so check which pairs include a lit ring.'
    ],
    check(state) {
      const t = state.table;
      const pairs = readPairs(t, P2, ['bonded', 'apart']);
      if (pairs.some(p => !p.filed)) return { ok: false, notYet: true, msg: 'Sort all four pairs into the trays before you submit.' };
      if (pairs.some(p => p.split)) return { ok: false, msg: 'Both atoms of a pair belong in the same tray.' };
      if (pairs.some(p => p.stray)) return { ok: false, msg: STRAY };
      // A bonded pair stays joined; a pair that sprang apart is two loose atoms.
      const want = [true, false, true, false];
      if (pairs.some(p => p.tray === 'bonded' && !p.joined)) return { ok: false, msg: `A pair in "${TRAY_NAME.bonded}" is not joined on the table.` };
      if (pairs.some(p => p.tray === 'apart' && p.joined)) return { ok: false, msg: `A pair in "${TRAY_NAME.apart}" is actually joined.` };
      if (pairs.some((p, i) => (p.tray === 'bonded') !== want[i])) return { ok: false, msg: `A pair in "${TRAY_NAME.apart}" has not been tested together yet.` };
      return { ok: true };
    },
    reward: {
      log: 'Sodium with chlorine bonded. Neon with neon did not. Hydrogen with hydrogen bonded. Argon with hydrogen did not.',
      title: 'Which Atoms Bond',
      body: 'Neon and argon started with full outer shells, and neither stayed joined. Every pair that bonded began with outer shells that were not full.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    title: 'Where the Electron Went',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Electronegativity',
          body: 'Sodium with chlorine and hydrogen with hydrogen both bonded, yet sodium chloride forms charged solids while hydrogen is a gas. The number on each atom is its electronegativity, measuring how strongly it attracts bonding electrons.'
        },
        {
          title: 'Ionic Bonds',
          see: 'ionic-covalent',
          body: 'When electronegativities differ greatly, one atom takes negative electrons from the other. Press each pair together and watch whether an electron transfers to one atom (making opposite ions that attract, an ionic bond) or a pair settles between them.'
        },
        {
          title: 'Covalent Bonds',
          body: 'When electronegativities are close, neither atom can take electrons away. Instead they share pairs of electrons between them, forming a covalent bond.'
        }
      ],
      body: 'Electronegativity (the number on each atom) measures how strongly it attracts bonding electrons. A large difference gives electron transfer and charged ions (ionic bond); similar values give shared electron pairs (covalent bond).'
    },
    prompt: 'Which pairs form an ionic bond, and which form a covalent bond?',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...WIDE,
      opts: OPTS_PULL,
      pieces: pairsGrid([11, 28], [10, 40], P3),
      zones: { trays: [trayAt('ionic', TRAY_NAME.ionic, 30, 54, 52, 18), trayAt('covalent', TRAY_NAME.covalent, 84, 54, 52, 18)] }
    }),
    hints: [
      'Press each pair together and watch the close-up: does an electron cross to one atom, or does a pair settle between them?',
      'Compare the electronegativity values in the pairs that transfer an electron with those that share.',
      'When two atoms have a very large electronegativity difference, one atom takes the electron instead of sharing it.'
    ],
    check(state) {
      const t = state.table;
      const pairs = readPairs(t, P3, ['ionic', 'covalent']);
      if (pairs.some(p => !p.filed)) return { ok: false, notYet: true, msg: 'Sort all four pairs into the trays before you submit.' };
      if (pairs.some(p => p.split)) return { ok: false, msg: 'Both atoms of a pair belong in the same tray.' };
      if (pairs.some(p => p.stray)) return { ok: false, msg: STRAY };
      if (pairs.some(p => !p.joined)) return { ok: false, msg: 'A pair in a tray has not been pressed together yet.' };
      const want = ['transfer', 'share', 'transfer', 'share'];
      const tray = { transfer: 'ionic', share: 'covalent' };
      const bad = pairs.findIndex((p, i) => p.tray !== tray[want[i]]);
      if (bad >= 0) {
        return { ok: false, msg: pairs[bad].tray === 'ionic' ? `A pair in "${TRAY_NAME.ionic}" has no charges, so no electron transferred.` : `A pair in "${TRAY_NAME.covalent}" shows + and − charges, so an electron transferred.` };
      }
      return { ok: true };
    },
    reward: {
      log: 'Two pairs transferred an electron, two shared a pair.',
      title: 'Ionic and Covalent Bonds',
      body: 'When electronegativities differed greatly, one atom took an electron and the opposite ions attracted (ionic bond). When they were close, the atoms shared a pair (covalent bond).',
      model: { type: 'electronegativity-pull', left: 'H', right: 'Cl', enLeft: 2.2, enRight: 3.2, caption: 'A more electronegative atom pulls shared electrons closer.' }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    title: 'How Many It Takes',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Balancing Electrons',
          body: 'In an ionic bond, electrons transfer until every joined atom has a full outer shell and the total charge balances to zero. That fixes the ratio of atoms in the compound (a substance of two or more elements bonded together).'
        },
        {
          title: 'Magnesium and Chlorine',
          body: 'Magnesium has 2 valence electrons above a full inner shell of 8, and each chlorine needs 1 electron to reach 8. A ring lights up when a joined atom\'s outer shell is full.'
        }
      ],
      body: 'In an ionic bond, electrons transfer until every joined atom has a full outer shell and the charges balance to zero. Magnesium has 2 valence electrons to give up, and each chlorine needs 1.'
    },
    prompt: 'How many chlorine atoms does one magnesium atom bond with?',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      bounds: { w: 100, h: 60 },
      layout: 'as-drawn',
      fixtures: [joinView('jv', { x: 70, y: 30 }, { w: 56, h: 54 })],
      opts: OPTS_3,
      pieces: [atomAt('mg', 'Mg', 12, 30), atomAt('cl1', 'Cl', 26, 16), atomAt('cl2', 'Cl', 36, 16), atomAt('cl3', 'Cl', 26, 44), atomAt('cl4', 'Cl', 36, 44)]
    }),
    hints: [
      'Drag chlorine atoms onto the magnesium atom and watch the outer-shell rings on every joined atom.',
      'Magnesium has 2 valence electrons to give away, while each chlorine only needs 1 to reach a full shell of 8.',
      'Each chlorine takes exactly one electron, so match the number of chlorines to the electrons magnesium has to give.'
    ],
    check(state) {
      const t = state.table;
      const unit = clusterOf(t, 'mg');
      if (unit.length === 1) return { ok: false, notYet: true, msg: 'Join a chlorine atom to the magnesium atom first.' };
      if (!closureOf(unit, t).closed) return { ok: false, msg: 'One joined atom\'s ring is not lit yet, so its outer shell is still incomplete.' };
      return { ok: true };
    },
    reward: {
      log: 'Magnesium bonded with two chlorines.',
      title: 'Formula Ratios',
      body: 'Magnesium gives up two electrons and each chlorine takes one, so one magnesium bonds with two chlorines to give every atom a full outer shell ($\\ce{MgCl2}$).'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    title: 'Multiple Bonds',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Sharing More Than One Pair',
          body: 'When two atoms form a covalent bond, each shared pair counts toward both atoms\' outer shells. If sharing one pair still leaves an atom short of a full shell, they can share two or three pairs.'
        },
        {
          title: 'Naming the Bonds',
          body: 'One shared pair is a single bond, two shared pairs make a double bond, and three make a triple bond. Press each set of two atoms together and watch the close-up update automatically.'
        }
      ],
      body: 'Each shared pair counts toward both atoms\' outer shells, so atoms can share one pair (single bond), two pairs (double bond), or three pairs (triple bond).'
    },
    prompt: 'How many electron pairs does each pair of atoms share?',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...WIDE,
      opts: OPTS_3,
      pieces: pairsGrid([11, 28], [10, 40], P5),
      zones: { trays: [trayAt('one', TRAY_NAME.one, 21, 54, 34, 18), trayAt('two', TRAY_NAME.two, 58, 54, 34, 18), trayAt('three', TRAY_NAME.three, 95, 54, 34, 18)] }
    }),
    hints: [
      'Press each pair together and count, in the close-up, how many electron pairs settle between the atoms.',
      'Count how many electrons each atom needs to fill its outer shell: 2 for hydrogen, and 8 for the others.',
      'Each shared pair counts toward both atoms, so compare the shared pairs with how many electrons each atom needed.'
    ],
    check(state) {
      const t = state.table;
      const pairs = readPairs(t, P5, ['one', 'two', 'three']);
      if (pairs.some(p => !p.filed)) return { ok: false, notYet: true, msg: 'Sort all four pairs into the trays before you submit.' };
      if (pairs.some(p => p.split)) return { ok: false, msg: 'Both atoms of a pair belong in the same tray.' };
      if (pairs.some(p => p.stray)) return { ok: false, msg: STRAY };
      const want = ['one', 'two', 'three', 'one'];
      const bad = pairs.findIndex((p, i) => p.tray !== want[i]);
      if (bad >= 0) return { ok: false, msg: `A pair in "${TRAY_NAME[pairs[bad].tray]}" does not share that many electron pairs.` };
      return { ok: true };
    },
    reward: {
      log: 'One pair, two pairs, three pairs.',
      title: 'Double and Triple Bonds',
      body: '$\\ce{H2}$ and $\\ce{F2}$ share one pair (single bond), $\\ce{O2}$ shares two (double bond), and $\\ce{N2}$ shares three (triple bond). Each atom shares as many pairs as it needs to fill its outer shell.',
      last: true
    }
  }
];

/** Legend lines printed on the plate (`table/notes.js` places each block clear of everything else on the table). */
const NOTES = {};
applyNotes(STAGES, NOTES);

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: 'Vess',
  sections: [
    {
      heading: 'What You Found',
      body: 'Two atoms form a chemical bond when coming together lowers their energy, because each nucleus attracts both electrons. Atoms with already full outer shells (2 in the first shell, 8 in the next) do not form bonds.'
    },
    {
      heading: 'Two Kinds of Bond',
      body: 'When electronegativities differ greatly, electrons transfer and opposite ions attract strongly (an ionic bond). When they are similar, atoms share one, two, or three electron pairs (a single, double, or triple covalent bond).'
    },
    {
      heading: 'Next',
      body: 'Billions of these bonds build solid materials. The next bench asks which solids conduct electricity, which melt easily, and which shatter.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one
   through the reducer by direct actions, by drag and by two taps, and every join in it is the
   kit's planner saying it holds. A pair that does not hold is tried all the same, and drifts apart.
   ------------------------------------------------------------------ */

const tray = (piece, id) => ({ place: { piece, to: `tray:${id}` } });
const hand = value => ({ setDial: { fixture: 'w', dial: 'a', value } });
const join = (a, b) => ({ join: [a, b] });
const to = (piece, zone) => ({ place: { piece, to: `slot:${zone}` } });

/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [to('hold', 'guess')],
  [hand(90), hand(40), hand(74)],
  [
    join('a1', 'a2'), join('c1', 'c2'), join('b1', 'b2'), join('d1', 'd2'),
    tray('a1', 'bonded'), tray('c1', 'bonded'), tray('b1', 'apart'), tray('b2', 'apart'), tray('d1', 'apart'), tray('d2', 'apart')
  ],
  [
    join('m1', 'm2'), join('h1', 'h2'), join('k1', 'k2'), join('d1', 'd2'),
    tray('m1', 'ionic'), tray('k1', 'ionic'), tray('h1', 'covalent'), tray('d1', 'covalent')
  ],
  [join('cl1', 'mg'), join('cl2', 'mg')],
  [
    join('u1', 'u2'), join('v1', 'v2'), join('w1', 'w2'), join('x1', 'x2'),
    tray('u1', 'one'), tray('v1', 'two'), tray('w1', 'three'), tray('x1', 'one')
  ]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [hand(120)],
  [
    join('a1', 'a2'), join('c1', 'c2'), join('b1', 'b2'), join('d1', 'd2'),
    tray('a1', 'bonded'), tray('c1', 'apart'), tray('b1', 'apart'), tray('b2', 'apart'), tray('d1', 'apart'), tray('d2', 'apart')
  ],
  [
    join('m1', 'm2'), join('h1', 'h2'), join('k1', 'k2'), join('d1', 'd2'),
    tray('m1', 'ionic'), tray('k1', 'ionic'), tray('h1', 'ionic'), tray('d1', 'covalent')
  ],
  [join('cl1', 'mg')],
  [
    join('u1', 'u2'), join('v1', 'v2'), join('w1', 'w2'), join('x1', 'x2'),
    tray('u1', 'one'), tray('v1', 'one'), tray('w1', 'three'), tray('x1', 'one')
  ]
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

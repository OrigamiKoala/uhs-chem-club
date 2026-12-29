/**
 * q8-hybrid.js — Ligar, bench eight: HYBRID ORBITALS.
 *
 * The eighth bench on the world and its sixth TABLETOP (plan `bench-tabletop.md`, phase T3b). An atom's orbitals are pieces on the plate,
 * drawn with the electrons they hold. They are dropped in a MIXING BOWL, and what comes out is what went in: as many hybrid lobes as
 * orbitals mixed, pointing where that many arms settle, with the p orbitals left out standing over as they were. Or they are dropped
 * on each other, and overlap into a bond if the two point at each other and each holds a single electron. A last bench turns the far
 * end of a bond to find whether it will. (Lobes are spatial, so the reward cards stand them up as solids: `reward.model` `lobes`.)
 *
 * THE CLICK (2026-10-23 rollout). Students assume an atom bonds with its orbitals exactly as they were taught: carbon, with four
 * orbitals, takes four hydrogen atoms in one go. The quest asks for that prediction (the idea is a card), then bonds hydrogen atoms to
 * carbon's orbitals as they stand: only two take one, so the orbitals cannot stay as they are. The bowl then blends them into four
 * equal lobes, and two more benches use the blend: the second bond of ethene, and the turn of a single bond against a double one.
 *
 *   1  PREDICT: how many hydrogen atoms does carbon take as it stands?    (no instrument; the wrong idea is a card)
 *   2  bond hydrogen atoms to carbon's orbitals as they stand             -> orbitals as they stand fall short
 *   3  mix carbon's orbitals to one lobe for each bond in methane         -> hybrid orbital, sp3
 *   4  build the second bond between ethene's carbons                     -> sigma bond, pi bond
 *   5  turn the far end of ethane's bond and of ethene's                  -> restricted rotation
 *
 * Re-pitched and cut (2026-10-23): the sorts by the number of lobes (stage 3's card says "one lobe for every arm"), "counting bonds" in
 * hydrogen cyanide (stage 4 again, with more bonds), and "past four" (sp3d and sp3d2 on phosphorus and sulfur: beyond a first course).
 * Names such as sp2 and sp stay off the pieces until a card earns them; the lobes read "lobe".
 *
 * THE BOWL FOLLOWS ONE RULE, which the player finds: as many hybrid lobes as the hub has arms (`vsepr.planBlend`; `planMix` is the same
 * answer without d). Every overlap is the kit's planner (`kits/domain-orbitals.js`): two orbitals bond only if each holds one electron
 * and they point at each other, and a pair of p orbitals bonds only if they lie the same way. Every bond that stands is counted by
 * `bondsBuilt`.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { planMix, planBlend, planTwist, planDomains, countSigmaPi, RIG_MOLECULES } from '../../engine/vsepr.js';
import {
  domainTable, orbital, mixbowl, twist, bowlRead, bondsBuilt, twistRead, molCard, molRead, marker, markerValue
} from '../../table/kits/domain.js';
import { predictStage, testPrompt, verdictLine } from './_ligar.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bsigma\b|\bpi bonds?\b|\bpi\b/i, introducedAt: 6 },
  { term: /\bsp[2²](?!\w)/i, introducedAt: 4 },
  { term: /\bsp[3³](?!\w)/i, introducedAt: 3 },
  { term: /\bsp\b(?!\w)/i, introducedAt: 5 },
  { term: /\bhybrid(?:s|i[sz]ation|i[sz]ed)?\b/i, introducedAt: 3 }
];

export const BUILDS_ON = ['unit03/q6-shape', 'unit03/q4-dots', 'unit02/q6-filling', 'unit02/q4-cloud'];

const SPEAKER = 'Vess';

/** The key the player's guess is kept under (`engine/predict.js`), and the cards it is chosen from. */
const QUEST_KEY = 'unit03/q8-hybrid';
const GUESSES = [
  ['four', 'carbon takes four hydrogen atoms', ['Four hydrogens', 'carbon has four', 'orbitals']],
  ['three', 'carbon takes three hydrogen atoms', ['Three hydrogens', 'the three p', 'orbitals bond']],
  ['two', 'carbon takes two hydrogen atoms', ['Two hydrogens', 'one for each', 'single electron']]
];

/** The second prediction, on a new case: which bond lets its far end turn. Kept under its own key. */
const TWIST_KEY = 'unit03/q8-hybrid:turn';
const TWIST_GUESSES = [
  ['both', 'both bonds let the far end turn', ['Both bonds', 'let the far end', 'turn']],
  ['single', 'only the single bond lets the far end turn', ['Only the single', 'bond lets the', 'far end turn']],
  ['neither', 'neither bond lets the far end turn', ['Neither bond', 'lets the far', 'end turn']]
];

/** Every piece says what it is (an orbital with its electrons, a bowl, a dial named "Far End"), so no key needs a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const plate = (id, label, at, size) => ({ id, kind: 'atomplate', label, at, size, noRun: true, dials: {}, props: { backdrop: true } });
const orb = (id, type, atom, at, o = {}) => orbital(id, type, atom, at, o);

/** The four orbitals of carbon's valence shell as the atom stands: a full s, two single p electrons and an empty p. */
const carbon = (atom, at, ids, o = {}) => [
  orb(ids[0], 's', atom, { x: at.x - 14, y: at.y - 10 }, { e: 2, label: 's' }),
  orb(ids[1], 'p', atom, { x: at.x + 14, y: at.y - 10 }, { e: 1, axis: 'x', label: 'px' }),
  orb(ids[2], 'p', atom, { x: at.x - 14, y: at.y + 12 }, { e: 1, axis: 'y', label: 'py' }),
  orb(ids[3], 'p', atom, { x: at.x + 14, y: at.y + 12 }, { e: o.pzE ?? 0, axis: 'z', label: 'pz' })
];

const RAIL_Y = 62;

/**
 * The two carbons of ethene, each ONE atom: a nucleus with its three sp2 lobes (one toward the other carbon, two toward hydrogens) and
 * the p orbital standing through it. Every orbital is seated on its atom (`seat`: its handle's offset from the nucleus), so they never
 * come apart; bonding two draws the atoms together until the nuclei are `apart` units apart (`domain-orbitals.js` `settleSeated`).
 */
const SEAT_R = 14;
const APART = 24;
function ethene() {
  const atoms = [
    { id: 'c1', name: 'Carbon 1', at: { x: 34, y: 36 }, to: 'c2', toward: 0, k: 'a' },
    { id: 'c2', name: 'Carbon 2', at: { x: 90, y: 36 }, to: 'c1', toward: Math.PI, k: 'b' }
  ];
  const out = [];
  for (const c of atoms) {
    const lobes = [[c.toward, c.to], [c.toward + (2 * Math.PI) / 3, 'h'], [c.toward - (2 * Math.PI) / 3, 'h']];
    lobes.forEach(([dir, to], i) => {
      const seat = { dx: Math.cos(dir) * SEAT_R, dy: Math.sin(dir) * SEAT_R };
      out.push(orb(`${c.k}${i + 1}`, 'sp2', c.id, { x: c.at.x + seat.dx, y: c.at.y + seat.dy }, { e: 1, to, dir, label: 'hybrid', seat, apart: APART }));
    });
    out.push(orb(`${c.k}p`, 'p', c.id, { ...c.at }, { e: 1, axis: 'z', to: c.to, label: 'p', seat: { dx: 0, dy: 0 }, apart: APART, nucleus: true, atomLabel: c.name }));
  }
  return out;
}

/* ------------------------------------------------------------------
   THE NINE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  predictStage({
    key: QUEST_KEY,
    title: 'Carbon as It Stands',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Outer-Shell Orbitals',
          see: 'orbital-shapes',
          body: 'Methane ($\\ce{CH4}$) has four identical bonds at $109.5^\\circ$. Inside shell 2 (carbon\'s outer shell), electrons sit in orbitals: one spherical $2s$ orbital and three dumbbell-shaped $2p$ orbitals at $90^\\circ$ along $x$, $y$, and $z$.'
        },
        {
          title: 'Carbon\'s Electrons',
          body: 'In a lone carbon atom, two electrons fill the lower-energy $2s$ orbital and two sit singly in two of the $2p$ orbitals. A covalent bond forms when two orbitals, each holding one electron, overlap.'
        }
      ],
      body: 'Carbon\'s four valence electrons sit as a pair in $2s$ and one each in two $2p$ orbitals. A covalent bond forms when two orbitals holding one electron each overlap.'
    },
    prompt: 'Predict: Keeping carbon\'s $s$ and $p$ orbitals separate (unmixed), how many bonds to hydrogen can it form?',
    cards: GUESSES,
    preview: 'c-orbitals',
    hints: [
      'A covalent bond needs one unpaired electron from each overlapping orbital.',
      'Count how many of carbon\'s unmixed $2s$ and $2p$ orbitals hold exactly one electron.',
      'Think about whether a full orbital (2 electrons) or an empty orbital (0 electrons) can pair with hydrogen\'s single electron.'
    ],
    reward: {
      title: 'Prediction Recorded',
      body: 'The next stage bonds hydrogen atoms to carbon\'s orbitals, one at a time.'
    }
  }),

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'The Puzzle',
    briefing: {
      speaker: SPEAKER,
      body: 'Test your prediction by dragging hydrogen atoms onto carbon\'s unmixed orbitals. Remember, each orbital must hold one electron to form a covalent bond.'
    },
    get prompt() {
      return testPrompt(QUEST_KEY, GUESSES, 'how many bonds to hydrogen form on carbon\'s unmixed orbitals?');
    },
    widget: { type: 'table', label: 'The bench' },
    table: domainTable({
      bounds: { w: 118, h: 70 },
      layout: 'as-drawn',
      pieces: [
        ...carbon('c', { x: 35, y: 35 }, ['cs', 'cpx', 'cpy', 'cpz']),
        ...[1, 2, 3, 4].map(i => orb(`h${i}`, 's', `h${i}`, { x: 78, y: 12 + (i - 1) * 15 }, { e: 1, label: 'H' })),
        molCard('ref', 'CH4', { x: 103, y: 35 }, { show: ['arms'] })
      ],
      fixtures: [plate('carbon', 'Carbon', { x: 35, y: 35 }, { w: 64, h: 64 })]
    }),
    hints: [
      'Drag a hydrogen atom onto one of carbon\'s orbitals; each orbital shows how many electrons it holds.',
      'Compare the orbitals that accept a hydrogen with those that do not, then compare your result with the methane card.',
      'An orbital that already holds two electrons, or zero electrons, has no single electron to pair with hydrogen\'s.'
    ],
    check(state) {
      const t = state.table;
      const mine = bondsBuilt(t).pairs.filter(p => p.a === 'c' || p.b === 'c').length;
      const room = Object.values(t.pieces).filter(p => p.kind === 'orb' && p.props.atom === 'c' && p.props.e === 1).length;
      if (!mine) return { ok: false, notYet: true, msg: 'Bond a hydrogen atom to one of carbon\'s orbitals.' };
      if (mine >= room) return { ok: true };
      return { ok: false, msg: 'One of carbon\'s orbitals holding a single electron still has no hydrogen bonded to it.' };
    },
    get reward() {
      return {
        log: 'The orbitals as they stand fall short.',
        title: 'The Puzzle of Methane',
        body: `${verdictLine(QUEST_KEY, 'two')}Only two, $90^\\circ$ apart. Yet methane has four identical bonds $109.5^\\circ$ apart, so bonded carbon cannot be using its unmixed $s$ and $p$ orbitals.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const mx = mixbowl('mx', { x: 49, y: 27 }, { hub: 'C', size: { w: 92, h: 48 }, bowlH: 30 });
    return {
      title: 'Four Hybrids',
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Mixing Orbitals',
            body: 'Because unmixed $s$ and $p$ (atomic) orbitals formed only two bonds at $90^\\circ$, atoms mix them into identical new hybrid orbitals. Mixing $n$ atomic orbitals always produces $n$ hybrid orbitals pointing to the VSEPR positions.'
          },
          {
            title: 'Using the Mixer',
            body: 'Always include the lowest-energy $s$ orbital first. Drag orbitals into the mixer tray and press "Mix" to match methane\'s four electron domains (no bonding needed here).'
          }
        ],
        body: 'An atom\'s orbitals mix into the same number of identical hybrid orbitals, one for each electron domain (single bond or lone pair). Drag orbitals into the mixer and press "Mix".'
      },
      prompt: 'Which of carbon\'s orbitals mix to make four identical hybrid orbitals for $\\ce{CH4}$?',
      widget: { type: 'table', label: 'The bench' },
      table: domainTable({
        bounds: { w: 124, h: 72 },
        layout: 'as-drawn',
        pieces: [
          orb('os', 's', 'c', { x: 16, y: RAIL_Y }, { e: 2, label: 's' }), orb('opx', 'p', 'c', { x: 38, y: RAIL_Y }, { e: 1, axis: 'x', label: 'px' }),
          orb('opy', 'p', 'c', { x: 60, y: RAIL_Y }, { e: 1, axis: 'y', label: 'py' }), orb('opz', 'p', 'c', { x: 82, y: RAIL_Y }, { e: 0, axis: 'z', label: 'pz' }),
          molCard('ref', 'CH4', { x: 110, y: 36 }, { show: ['arms'] })
        ],
        zones: { containers: [mx.bowl] },
        fixtures: [mx.fixture]
      }),
      hints: [
        'Drag orbitals into the mixer tray and press "Mix" to see the hybrid orbitals form; drag an orbital out to remove it.',
        'Compare the number of orbitals you put in with the number of hybrid orbitals that come out.',
        'Methane has four electron domains, and each needs one hybrid orbital, so decide how many orbitals must go in.'
      ],
      check(state) {
        const r = bowlRead(state.table, 'mx');
        if (!r.held.length) return { ok: false, notYet: true, msg: 'Put some orbitals in the mixer.' };
        if (!r.mixed) return { ok: false, notYet: true, msg: 'Press "Mix" to combine the orbitals in the tray.' };
        const want = molRead(state.table.pieces.ref).domains;
        if (r.lobes === want) return { ok: true };
        return { ok: false, msg: `The mixer gives ${r.lobes} orbitals, and the methane card has ${want} electron domains to fill.` };
      },
      reward: {
        log: 'An s orbital and three p orbitals make four.',
        title: 'Hybrid Orbitals: $sp^3$',
        body: 'One $s$ and three $p$ orbitals mix into four identical $sp^3$ hybrid orbitals, $109.5^\\circ$ apart. Carbon\'s four valence electrons go one into each, ready for four equal bonds.',
        model: { type: 'lobes', n: 4, caption: '$sp^3$ Hybrid Orbitals' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const mx = mixbowl('mx', { x: 49, y: 27 }, { hub: 'B', size: { w: 92, h: 48 }, bowlH: 30 });
    return {
      title: 'Three Hybrids',
      briefing: {
        speaker: SPEAKER,
        body: 'Four electron domains mixed one $s$ and three $p$ orbitals, written $sp^3$ (the superscript counts $p$ orbitals, not "cubed"). Boron in $\\ce{BF3}$ has 3 valence electrons and 3 flat domains: include $s$ first and mix just enough orbitals.'
      },
      prompt: 'Which of boron\'s orbitals mix to make three hybrid orbitals for $\\ce{BF3}$?',
      widget: { type: 'table', label: 'The bench' },
      table: domainTable({
        bounds: { w: 124, h: 72 },
        layout: 'as-drawn',
        pieces: [
          orb('os', 's', 'b', { x: 16, y: RAIL_Y }, { e: 1, label: 's' }), orb('opx', 'p', 'b', { x: 38, y: RAIL_Y }, { e: 1, axis: 'x', label: 'px' }),
          orb('opy', 'p', 'b', { x: 60, y: RAIL_Y }, { e: 1, axis: 'y', label: 'py' }), orb('opz', 'p', 'b', { x: 82, y: RAIL_Y }, { e: 0, axis: 'z', label: 'pz' }),
          molCard('ref', 'BF3', { x: 110, y: 36 }, { show: ['arms'] })
        ],
        zones: { containers: [mx.bowl] },
        fixtures: [mx.fixture]
      }),
      hints: [
        'Drag orbitals into the mixer tray and press "Mix" to form the hybrid orbitals; the card shows $\\ce{BF3}$.',
        'Compare the number of hybrid orbitals the mixer draws with the number of electron domains on the card.',
        'The mixer outputs as many hybrid orbitals as you put in, while any unmixed orbital stays unchanged.'
      ],
      check(state) {
        const r = bowlRead(state.table, 'mx');
        if (!r.held.length) return { ok: false, notYet: true, msg: 'Put some orbitals in the mixer.' };
        if (!r.mixed) return { ok: false, notYet: true, msg: 'Press "Mix" to combine the orbitals in the tray.' };
        const want = molRead(state.table.pieces.ref).domains;
        if (r.lobes === want) return { ok: true };
        return { ok: false, msg: `The mixer gives ${r.lobes} orbitals, and the card shows ${want} electron domains on the central atom.` };
      },
      reward: {
        log: 'An s orbital and two p orbitals make three.',
        title: 'Hybrid Orbitals: $sp^2$',
        body: 'One $s$ and two $p$ orbitals mix into three $sp^2$ hybrid orbitals, $120^\\circ$ apart in a flat plane. One unmixed $p$ orbital stays upright above and below that plane.',
        model: { type: 'lobes', n: 3, kind: 'sp2', caption: '$sp^2$ Hybrid Orbitals' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const mx = mixbowl('mx', { x: 49, y: 27 }, { hub: 'C', size: { w: 92, h: 48 }, bowlH: 30 });
    return {
      title: 'Two Hybrids',
      briefing: {
        speaker: SPEAKER,
        body: 'Three domains mixed one $s$ and two $p$ orbitals ($sp^2$). Carbon in $\\ce{CO2}$ has only two electron domains (each double bond counts as one): include $s$ first and mix just enough orbitals.'
      },
      prompt: 'Which of carbon\'s orbitals mix to make two hybrid orbitals for $\\ce{CO2}$?',
      widget: { type: 'table', label: 'The bench' },
      table: domainTable({
        bounds: { w: 124, h: 72 },
        layout: 'as-drawn',
        pieces: [
          ...carbon('c', { x: 0, y: 0 }, ['os', 'opx', 'opy', 'opz']).map((p, i) => ({ ...p, at: { x: 16 + i * 22, y: RAIL_Y } })),
          molCard('ref', 'CO2', { x: 110, y: 36 }, { show: ['arms'] })
        ],
        zones: { containers: [mx.bowl] },
        fixtures: [mx.fixture]
      }),
      hints: [
        'Drag orbitals into the mixer tray and press "Mix" to form the hybrid orbitals; the card shows $\\ce{O=C=O}$.',
        'Compare the number of electron domains on carbon with the number of bonds to each oxygen.',
        'A double bond counts as one electron domain and uses one hybrid orbital, leaving unmixed $p$ orbitals for the extra bonds.'
      ],
      check(state) {
        const r = bowlRead(state.table, 'mx');
        if (!r.held.length) return { ok: false, notYet: true, msg: 'Put some orbitals in the mixer.' };
        if (!r.mixed) return { ok: false, notYet: true, msg: 'Press "Mix" to combine the orbitals in the tray.' };
        const want = molRead(state.table.pieces.ref).domains;
        if (r.lobes === want) return { ok: true };
        return { ok: false, msg: `The mixer gives ${r.lobes} orbitals, and the card shows ${want} electron domains on the central atom.` };
      },
      reward: {
        log: 'An s orbital and one p orbital make two.',
        title: 'Hybrid Orbitals: $sp$',
        body: 'One $s$ and one $p$ orbital mix into two $sp$ hybrid orbitals, $180^\\circ$ apart. Two unmixed $p$ orbitals remain, ready to form the extra bonds to each oxygen.',
        model: { type: 'lobes', n: 2, kind: 'co2', caption: '$\\ce{CO2}$ Orbitals' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  {
    title: 'The Second Bond',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'What Do Leftover $p$ Orbitals Do?',
          body: 'In ethene ($\\ce{C2H4}$), each carbon has three electron domains, giving three flat $sp^2$ hybrid orbitals plus one upright leftover $p$ orbital, just like boron in $\\ce{BF3}$.'
        },
        {
          title: 'Sigma and Pi Bonds',
          body: 'Two orbitals overlapping head-on along the line between the nuclei form a sigma bond ($\\sigma$). Two $p$ orbitals overlapping side-by-side above and below that line form a pi bond ($\\pi$).'
        }
      ],
      body: 'Each carbon in $\\ce{C2H4}$ has three flat $sp^2$ orbitals and one upright $p$ orbital. Head-on overlap makes a sigma bond; side-by-side $p$ overlap makes a pi bond.'
    },
    prompt: 'Which orbitals overlap to form the $\\ce{C=C}$ double bond in ethene ($\\ce{C2H4}$)?',
    widget: { type: 'table', label: 'The bench' },
    table: domainTable({
      bounds: { w: 124, h: 72 },
      layout: 'as-drawn',
      pieces: ethene(),
      fixtures: [plate('bench', 'C₂H₄', { x: 62, y: 36 }, { w: 118, h: 66 })]
    }),
    hints: [
      'Each carbon has three flat hybrid orbitals and one upright p orbital; drag an orbital from one carbon onto an orbital of the other.',
      'Compare which orbitals point directly at the other carbon with which stand upright above and below the bond line.',
      'A double bond has two shared pairs, and only one pair can sit directly between the two nuclei.'
    ],
    check(state) {
      const b = bondsBuilt(state.table);
      const between = b.pairs.filter(p => (p.a === 'c1' && p.b === 'c2') || (p.a === 'c2' && p.b === 'c1'));
      const end = between.some(p => p.type === 'sigma');
      const side = between.some(p => p.type === 'pi');
      if (!between.length) return { ok: false, notYet: true, msg: 'Overlap an orbital of one carbon with an orbital of the other.' };
      if (end && side) return { ok: true };
      if (side) return { ok: false, msg: 'The p orbitals overlap, but no orbitals meet along the line between the two nuclei yet.' };
      return { ok: false, msg: 'The atoms are bonded head-on, but each carbon still has a p orbital with an unpaired electron.' };
    },
    reward: {
      log: 'End to end, then side to side.',
      title: 'Sigma and Pi Bonds',
      body: 'Two $sp^2$ orbitals overlap head-on to form a sigma bond, and two $p$ orbitals overlap side-by-side to form a pi bond. A double bond is one sigma bond and one pi bond.',
      model: { type: 'sigma-pi', mode: 'both' }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  predictStage({
    key: TWIST_KEY,
    title: 'Which Bond Turns',
    briefing: {
      speaker: SPEAKER,
      body: 'Ethane\'s ($\\ce{C2H6}$) C–C single bond is a single head-on sigma bond. Ethene\'s ($\\ce{C2H4}$) $\\ce{C=C}$ double bond has both a head-on sigma bond and a side-by-side pi bond.'
    },
    prompt: 'Predict: Between ethane\'s single bond and ethene\'s double bond, which lets one end rotate freely?',
    cards: TWIST_GUESSES,
    preview: 'c2-twist',
    hints: [
      'When you twist a bond around its axis, think about what happens to head-on overlap along that axis.',
      'Now picture twisting two upright $p$ orbitals that overlap side-by-side above and below the axis.',
      'A bond stays intact only while its overlapping orbitals remain aligned.'
    ],
    reward: {
      title: 'Prediction',
      body: 'The next stage lets you twist one end of each molecule.'
    }
  }),

  /* ---------------------------------------------------------------- 8 */
  {
    title: 'Twisting',
    briefing: {
      speaker: SPEAKER,
      body: 'Turn the "Far End" dial on both ethane ($\\ce{C2H6}$) and ethene ($\\ce{C2H4}$) to test which bond keeps its orbitals overlapping as it rotates.'
    },
    get prompt() {
      return testPrompt(TWIST_KEY, TWIST_GUESSES, 'which bond keeps its orbitals overlapping when turned 90 degrees?');
    },
    widget: { type: 'table', label: 'The bench' },
    table: domainTable({
      bounds: { w: 126, h: 74 },
      layout: 'as-drawn',
      fixtures: [twist('tw1', { x: 32, y: 35 }, 'single', { label: 'C₂H₆', size: { w: 58, h: 62 } }), twist('tw2', { x: 92, y: 35 }, 'double', { label: 'C₂H₄', size: { w: 58, h: 62 } })]
    }),
    hints: [
      'Drag the "Far End" dial on each molecule to rotate the far carbon and its attached atoms.',
      'Compare what rotation does to the head-on overlap in ethane versus the side-by-side p orbitals in ethene.',
      'A bond holds only while its orbitals overlap, so check which overlap stays intact when rotated.'
    ],
    check(state) {
      const t = state.table;
      const single = twistRead(t, 'tw1');
      const double = twistRead(t, 'tw2');
      if (!single.angle && !double.tried) return { ok: false, notYet: true, msg: 'Turn the far end of a bond.' };
      if (single.angle !== 90) return { ok: false, msg: 'Rotate ethane\'s far end a full quarter turn (90°) first.' };
      if (!double.tried) return { ok: false, notYet: true, msg: 'Try rotating the other bond\'s far end as well.' };
      return { ok: true };
    },
    get reward() {
      return {
        log: 'A single bond turns; a double bond holds.',
        title: 'Turning About a Bond',
        body: verdictLine(TWIST_KEY, 'single') + 'Only the single bond: a sigma bond overlaps the same way at every angle. Twisting a double bond pulls the two p orbitals out of alignment and breaks the pi bond.'
      };
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    title: 'Counting Pi Bonds',
    briefing: {
      speaker: SPEAKER,
      body: 'Every covalent bond starts with one sigma bond, and each additional shared pair in a double or triple bond is a pi bond. In hydrogen cyanide (H–C≡N), the $sp$ carbon ($1s + 1p$, as in $\\ce{CO2}$) has two leftover $p$ orbitals.'
    },
    prompt: 'How many pi bonds are in hydrogen cyanide, H–C≡N?',
    widget: { type: 'table', label: 'The bench' },
    table: domainTable({
      bounds: { w: 78, h: 48 },
      layout: 'as-drawn',
      pieces: [molCard('hcn', 'HCN', { x: 39, y: 14 }, { extra: { orbitals: 'hcn-triple' } })],
      fixtures: [marker('pi', { x: 39, y: 37 }, { label: 'Pi bonds', max: 12, size: { w: 66, h: 18 } })]
    }),
    hints: [
      'The card shows the bonds as lines between the atoms; set your answer on the dial.',
      'Compare the single line between hydrogen and carbon with the three lines between carbon and nitrogen.',
      'Only one bond between two atoms can be a sigma bond along the axis, so every extra bond in a double or triple bond is a pi bond.'
    ],
    check(state) {
      const pi = markerValue(state.table, 'pi');
      if (!pi) return { ok: false, notYet: true, msg: 'Set the dial to a number of bonds.' };
      const want = countSigmaPi('HCN');
      if (pi === want.pi) return { ok: true };
      return pi === want.pi + want.sigma
        ? { ok: false, msg: 'That counts every bond in the molecule, not only the pi bonds.' }
        : { ok: false, msg: `${pi} is not the number of pi bonds in HCN.` };
    },
    reward: {
      log: 'Two sigma bonds and two pi bonds.',
      title: 'Counting Pi Bonds',
      body: 'Two. Every covalent bond has one sigma bond, and each additional shared pair is a pi bond, so the triple bond has one sigma and two pi bonds.',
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
      body: 'Carbon\'s unmixed $s$ and $p$ orbitals cannot form four equal bonds. An atom\'s orbitals mix into hybrid orbitals, one per electron domain: $sp^3$ for four, $sp^2$ for three, and $sp$ for two.'
    },
    {
      heading: 'Sigma and Pi',
      body: 'Orbitals overlapping head-on form a sigma bond, which can rotate freely. Unmixed p orbitals overlap side-by-side to form pi bonds, which break if one end twists.'
    },
    {
      heading: 'Next',
      body: 'The last bench looks at what happens to two atoms\' orbitals when the atoms meet.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by
   direct actions, by drag and by two taps. An orbital is dropped on another (`bond`), in a bowl (`mix`), a knob is turned
   (`turn`): nothing here says what a bowl makes or whether a bond turns.
   ------------------------------------------------------------------ */

const bond = (a, b) => ({ join: [a, b] });
const mix = (id, bowl) => ({ place: { piece: id, to: `container:${bowl}-bowl` } });
const turn = (fixture, value) => ({ setDial: { fixture, dial: 'turn', value } });
const guess = id => ({ place: { piece: id, to: 'slot:guess' } });

/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [guess('two')],
  [bond('h1', 'cpx'), bond('h2', 'cpy')],
  [...['os', 'opx', 'opy', 'opz'].map(id => mix(id, 'mx')), { run: 'mx' }],
  [...['os', 'opx', 'opy'].map(id => mix(id, 'mx')), { run: 'mx' }],
  [...['os', 'opx'].map(id => mix(id, 'mx')), { run: 'mx' }],
  [bond('a1', 'b1'), bond('ap', 'bp')],
  [guess('single')],
  [turn('tw1', 90), turn('tw2', 90)],
  [{ setDial: { fixture: 'pi', dial: 'value', value: 2 } }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [bond('h1', 'cpx')],
  [mix('os', 'mx'), mix('opx', 'mx'), { run: 'mx' }],
  [mix('os', 'mx'), mix('opx', 'mx'), { run: 'mx' }],
  [mix('os', 'mx'), mix('opx', 'mx'), mix('opy', 'mx'), { run: 'mx' }],
  [bond('a1', 'b1')],
  [],
  [turn('tw1', 60), turn('tw2', 90)],
  [{ setDial: { fixture: 'pi', dial: 'value', value: 4 } }]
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
export { planMix, planBlend, planTwist, planDomains, countSigmaPi, RIG_MOLECULES, bondsBuilt, bowlRead, molRead };

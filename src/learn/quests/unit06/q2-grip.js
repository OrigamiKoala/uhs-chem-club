/**
 * Unit 6 · Bench 2 — The Grip Between (q2-grip)
 *
 * A tank-farm bay on the matter kit (`table/kits/matter.js`): the PROBE pulls a mole of a liquid's molecules away from their neighbours
 * and reads the heat that took. Eight stages and ONE click: the belief that a heavier molecule always holds on harder. Stage 1 rewards
 * it (xenon beats helium), the prediction offers it, and the water, ammonia and hydrogen sulfide readings of stage 4 contradict it.
 *
 *   1  four noble gases on the rail by what the probe reads                 -> London dispersion forces, polarizability
 *   2  argon, krypton and hydrogen chloride                                  -> dipole–dipole forces
 *   3  PREDICT: water (18 g) or hydrogen sulfide (34 g)?
 *   4  TEST: water, ammonia, hydrogen sulfide and phosphine on the rail      -> hydrogen bonding
 *   5  four ions dropped in water (a second head on the probe)               -> ion–dipole forces
 *   6  butane, n-pentane and neopentane                                       -> shape sets the contact between molecules
 *   7  the crank on an O–H bond against the probe on water, typed            -> a grip is not a bond
 *   8  five sealed samples filed under the strongest force
 *
 * THE WRONG MODEL IS ON THE TABLE. Every card prints its molar mass; the prediction offers "the heavier one"; the readings overturn it.
 * A card that has been in the probe keeps what it read, so four readings can be compared on the rail.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  matterTable, molCard, ionCard, probeFixture, wellFixture, probeRead, whereIs, note, stmt, fixed, mleadFixture
} from '../../table/kits/matter.js';
import { SUBSTANCES, HYDRATION } from '../../engine/matterdata.js';
import { BOND_ENTHALPIES } from '../../engine/thermodata.js';

export const meta = { stageCount: 9 };


export const VOCABULARY = [
  { term: /\blondon dispersion\b/i, introducedAt: 1 },
  { term: /\bpolarizab/i, introducedAt: 1 },
  { term: /\bdipole[–-]dipole\b/i, introducedAt: 2 },
  { term: /\bhydrogen bond/i, introducedAt: 4 },
  { term: /\bion[–-]dipole\b/i, introducedAt: 5 }
];

/** Moles and molar mass are Tallow's; polarity is Ligar's; the bond crank is Ember Reach's. */
export const BUILDS_ON = ['unit01/q6-weigh', 'unit03/q7-polarity', 'unit05/q4-bonds'];

const SPEAKER = 'Vess';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const WELL = 'slot:probe.well';
const QUEST_KEY = 'unit06/q2-grip';
const GUESS_LABEL = { heavier: 'the heavier molecule', lighter: 'the lighter molecule', same: 'about the same' };

const mass = id => `${SUBSTANCES[id].M.toFixed(SUBSTANCES[id].M < 100 ? 1 : 0)} g/mol`;
const gripOrder = ids => [...ids].sort((a, b) => SUBSTANCES[a].grip - SUBSTANCES[b].grip);
const hydOrder = ids => [...ids].sort((a, b) => HYDRATION[a].out - HYDRATION[b].out);
const kj = v => (v < 1 ? (v + 1e-9).toFixed(2) : (v + 1e-9).toFixed(1));

const NOBLE = ['He', 'Ne', 'Ar', 'Xe'];
const NOBLE_BY_GRIP = gripOrder(NOBLE);
const POLAR = ['Ar', 'Kr', 'HCl'];
const POLAR_BY_GRIP = gripOrder(POLAR);
const HYDRIDES = ['H2O', 'H2S', 'NH3', 'PH3'];
const HYDRIDES_BY_GRIP = gripOrder(HYDRIDES);
const IONS = ['Li+', 'Na+', 'K+', 'Mg2+'];
const IONS_BY_OUT = hydOrder(IONS);
const SHAPES = ['C4H10', 'C5H12', 'neoC5'];
const SHAPES_BY_GRIP = gripOrder(SHAPES);
const OH = BOND_ENTHALPIES['O-H'].dH;
/** Stage 7: breaking both O–H bonds of every molecule in a mole of water, against pulling the molecules apart. */
const BOND_VS_GRIP = (2 * OH) / SUBSTANCES.H2O.grip;
const SEALED = [
  { id: 'x1', sub: 'ethanol', tray: 'hydrogen' },
  { id: 'x2', sub: 'acetone', tray: 'dipole' },
  { id: 'x3', sub: 'Xe', tray: 'dispersion' },
  { id: 'x4', sub: 'NH3', tray: 'hydrogen' },
  { id: 'x5', sub: 'C4H10', tray: 'dispersion' }
];

/** Cards in a row under the probe and the rail. */
const row = (n, y = 54, x0 = 70, pitch = 22) => Array.from({ length: n }, (_, i) => ({ x: x0 + i * pitch, y }));
const GRID4 = [{ x: 24, y: 59 }, { x: 48, y: 59 }, { x: 72, y: 59 }, { x: 96, y: 59 }];
const RAIL = { at: { x: 60, y: 59 }, size: { w: 110, h: 16 }, labelLift: 3.2, first: 'Least energy to pull apart', last: 'Most energy to pull apart' };
const PROBE_AT = { x: 32, y: 21 };

/** A rank of cards on the rail, with the probe: a stage's whole table. */
function rankTable(cards, probe, start = null) {
  return matterTable({
    bounds: { w: 120, h: 70 },
    layout: 'as-drawn',
    recorder: { at: { x: 117.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
    pieces: cards,
    fixtures: [probe.fixture],
    zones: { slots: [probe.slot], rail: { ...RAIL, items: cards.map(c => c.id), ...(start ? { start } : {}) } }
  });
}

/** Where the cards stand on the rail, as the readings they kept. */
const heldReading = p => p.props.grip;

/**
 * The refusal for a rank: the first neighbours that read the wrong way round, with what each read. Said only when every card on the rail
 * has been through the probe; otherwise it says which has not.
 */
function rankMiss(t, order, name = id => t.pieces[id].label, unitText = 'kJ', required = null) {
  const cards = order.map(id => t.pieces[id]);
  const checkCards = required ? required.map(id => t.pieces[id]) : cards;
  if (checkCards.some(p => heldReading(p) == null)) {
    return { ok: false, msg: required ? `Test ${required.map(id => name(id)).join(' and ')} in the probe first.` : 'Not every card on the rail has been through the probe yet.' };
  }
  if (required) {
    const readings = required.map(id => `${name(id)} (${kj(heldReading(t.pieces[id]))} ${unitText})`).join(' and ');
    return { ok: false, msg: `The probe read ${readings}; the order on the rail does not match the trend.` };
  }
  const k = cards.findIndex((p, i) => i > 0 && heldReading(cards[i - 1]) > heldReading(p));
  if (k < 1) return { ok: false, msg: 'Check the order of the cards on the rail.' };
  const a = cards[k - 1]; const b = cards[k];
  return { ok: false, msg: `${name(a.id)} (${kj(heldReading(a))} ${unitText}) is left of ${name(b.id)} (${kj(heldReading(b))} ${unitText}), so they are out of order.` };
}

function railCheck(want, minCards = want.length, required = null) {
  return state => {
    const t = state.table;
    const order = t.zones.rail.order;
    if (order.length < minCards) return { ok: false, notYet: true, msg: `Put all ${minCards} cards on the rail.` };
    const checkIds = required || want;
    if (checkIds.some(id => heldReading(t.pieces[id]) == null)) {
      return { ok: false, msg: 'Test every card in the probe first.' };
    }
    if (order.join() === want.join()) return { ok: true };
    return rankMiss(t, order, id => t.pieces[id].label, 'kJ', required);
  };
}

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const probe = probeFixture('probe', { x: 60, y: 21 });
    const cards = NOBLE.map((id, i) => molCard(id.toLowerCase(), id, id, GRID4[i], { cloud: true }));
    return {
      id: 's1-noble',
      title: 'Four Atoms',
      briefing: { speaker: SPEAKER, see: 'dispersion', body: 'Electrons keep moving, so for an instant more of them can sit on one side of an atom, giving a brief + and − end that attracts a neighbour: a London dispersion force. How easily an electron cloud is pulled out of shape is its polarizability.' },
      prompt: 'Order the four atoms from the least energy needed to pull them apart to the most.',
      widget,
      table: rankTable(cards, probe),
      hints: [
        'Test all four atoms in the probe, then order them on the rail.',
        'Compare the size of each atom\'s electron cloud with how much energy it needed in the probe.',
        'Compare the sizes of the four electron clouds, and ask which one is pulled out of shape most easily.'
      ],
      check: railCheck(NOBLE_BY_GRIP.map(s => s.toLowerCase()), 4),
      reward: {
        log: 'Larger electron clouds needed more energy to separate.',
        title: 'London Dispersion Forces',
        anim: 'ldf',
        body: 'Moving electrons create brief, uneven charges (London dispersion forces). A larger electron cloud shifts out of shape more easily (more polarizable), creating a stronger attraction.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const probe = probeFixture('probe', PROBE_AT);
    const at = row(2, 52, 20, 24);
    const cards = [
      molCard('kr', 'Kr', 'Kr', at[0], { cloud: true, shown: mass('Kr') }),
      molCard('hcl', 'HCl', 'HCl', at[1], { dipoles: true, shown: mass('HCl') })
    ];
    const reasons = [
      stmt('polar', '$\\ce{HCl}$ has permanent + and − ends', { x: 86, y: 10 }),
      stmt('cloud', '$\\ce{HCl}$ has a larger electron cloud', { x: 86, y: 26 }),
      stmt('heavier', '$\\ce{HCl}$ has a greater molar mass', { x: 86, y: 42 })
    ];
    return {
      id: 's2-dipole',
      title: 'A Polar Molecule',
      choice: { slot: 'why', options: ['polar', 'cloud', 'heavier'] },
      briefing: {
        speaker: SPEAKER,
        see: 'dipole-line',
        body: 'A polar molecule has a permanent + end and − end, a dipole, because one atom attracts the shared electrons more strongly than the other. Separate $\\ce{HCl}$ and $\\ce{Kr}$ in the probe and watch what appears between their molecules.'
      },
      prompt: 'Which attracts its neighbors more strongly, $\\ce{HCl}$ or $\\ce{Kr}$, and why?',
      widget,
      table: matterTable({
        bounds: { w: 110, h: 72 },
        recorder: { at: { x: 107.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [...cards, ...reasons],
        fixtures: [probe.fixture],
        zones: { slots: [probe.slot, { id: 'why', label: 'Reason', at: { x: 86, y: 58 }, size: { w: 40, h: 14 } }] }
      }),
      hints: [
        'Separate $\\ce{HCl}$ and $\\ce{Kr}$ in the probe, then choose a reason.',
        'Compare the molar masses on the cards and notice what appears on $\\ce{HCl}$ in the probe particle view.',
        'Krypton has more mass and a larger cloud, so look at what extra feature $\\ce{HCl}$ has.'
      ],
      check(state) {
        const t = state.table;
        const card = reasons.find(c => t.pieces[c.id].zone === 'slot:why');
        if (!card) return { ok: false, notYet: true, msg: 'Choose a reason.' };
        if (t.pieces.hcl.props.grip == null || t.pieces.kr.props.grip == null) {
          return { ok: false, msg: 'Separate both $\\ce{HCl}$ and $\\ce{Kr}$ in the probe first.' };
        }
        if (card.id === 'polar') return { ok: true };
        if (card.id === 'heavier') return { ok: false, msg: 'Krypton (83.8 g/mol) is heavier than $\\ce{HCl}$ (36.5 g/mol), yet $\\ce{HCl}$ needed more energy to separate.' };
        return { ok: false, msg: 'Krypton has the larger electron cloud, yet $\\ce{HCl}$ needed more energy to separate.' };
      },
      reward: {
        log: '$\\ce{HCl}$ needed more energy to separate than $\\ce{Kr}$.',
        title: 'Dipole–Dipole Forces',
        body: 'A polar molecule has permanent + and − ends (a dipole) that attract opposite ends on neighboring molecules. These dipole–dipole forces are stronger than the London dispersion forces in noble gases.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'Which Attracts More?',
    choice: { slot: 'guess', options: ['heavier', 'lighter', 'same'] },
    // A PREDICT STAGE: the probe is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    prompt: 'Predict: Which needs more energy to separate a mole: water (18 g/mol) or hydrogen sulfide (34 g/mol)?',
    widget,
    table: matterTable({
      bounds: { w: 112, h: 74 },
      recorder: { at: { x: 109.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
      pieces: [
        note('heavier', 'Hydrogen sulfide (34 g/mol)', { x: 28, y: 9 }),
        note('lighter', 'Water (18 g/mol)', { x: 84, y: 9 }),
        note('same', 'About the same energy', { x: 28, y: 62 })
      ],
      fixtures: [mleadFixture('lead', { x: 56, y: 36 }, { scene: 'pull', w: 64, h: 34, title: 'Watch first' })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 84, y: 61 }, size: { w: 40, h: 14 } }] }
    }),
    hints: [
      'Read all three predictions before you pick one.',
      'Think about what the last two stages showed about cloud size and permanent dipoles.',
      'Pick which molecule you expect to need more energy to separate.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Now Test It',
      body: 'Next, test water, hydrogen sulfide, and two related molecules in the probe.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const probe = probeFixture('probe', PROBE_AT);
    const at = row(4, 60, 22, 24);
    const cards = HYDRIDES.map((id, i) => molCard(id.toLowerCase(), id, SUBSTANCES[id].formula, at[i], { dipoles: true, shown: mass(id) }));
    const want = { h2o: 'hbond', nh3: 'hbond', h2s: 'none', ph3: 'none' };
    const tray = (id, label, x) => ({ id, label, at: { x, y: 26 }, size: { w: 30, h: 42 }, cell: 24, cellH: 20 });
    return {
      id: 's4-hydrogen',
      title: 'Four Hydrides',
      briefing: {
        speaker: SPEAKER,
        see: 'hydrogen-bond',
        body: 'A hydrogen bond is a strong attraction between a hydrogen atom bonded to N, O or F and a lone pair on a neighbouring N, O or F. Separate all four molecules in the probe and watch for dashed attraction lines between them.'
      },
      prompt: 'Which of these molecules form strong hydrogen bonds with their own kind?',
      widget,
      table: matterTable({
        bounds: { w: 132, h: 72 },
        recorder: { at: { x: 129.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [probe.fixture],
        zones: { slots: [probe.slot], trays: [tray('hbond', 'Forms hydrogen bonds', 80), tray('none', 'Does not', 114)] }
      }),
      hints: [
        'Separate each molecule in the probe, then sort each card into a tray.',
        'Compare each molecule\'s separation energy with its molar mass, and watch for dashed H-bond lines in the probe.',
        'Look at which atom each molecule\'s hydrogens are bonded to.'
      ],
      check(state) {
        const t = state.table;
        const ids = Object.keys(want);
        if (ids.some(id => !t.zones.trays[whereIs(t, id)])) return { ok: false, notYet: true, msg: 'Sort all four molecules into trays.' };
        if (ids.some(id => t.pieces[id].props.grip == null)) return { ok: false, msg: 'Separate all four molecules in the probe first.' };
        const bad = ids.find(id => whereIs(t, id) !== want[id]);
        if (!bad) return { ok: true };
        return { ok: false, msg: `${t.pieces[bad].label} is in "${t.zones.trays[whereIs(t, bad)].label}". Compare the probe readings: $\\ce{H2O}$ (40.7 kJ) and $\\ce{NH3}$ (23.4 kJ) need far more energy than $\\ce{H2S}$ (18.7 kJ) and $\\ce{PH3}$ (14.6 kJ).` };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = guess === 'lighter' ? 'The probe matched your prediction. '
          : guess && GUESS_LABEL[guess] ? 'The probe overturned your prediction. ' : '';
        return {
          log: 'Water and ammonia needed far more energy than their mass alone predicts.',
          title: 'Hydrogen Bonding',
          body: `${verdict}Hydrogen bonds are an especially strong kind of dipole–dipole attraction: N, O, and F pull electrons strongly away from the small hydrogen atom, creating large partial charges that get very close.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const probe = probeFixture('probe', { x: 60, y: 21 }, { mode: 'ion', title: 'Probe' });
    const cards = IONS.map((id, i) => ionCard(id.toLowerCase().replace('+', 'p'), id, HYDRATION[id].symbol, HYDRATION[id].r, GRID4[i]));
    return {
      id: 's5-ion',
      title: 'Ions in Water',
      briefing: {
        speaker: SPEAKER,
        see: 'ion-dipole',
        body: 'Water is polar, so an ion attracts the oppositely charged end of every water molecule around it: an ion–dipole force. Drop each ion into water in the probe to measure how strongly water attracts it.'
      },
      prompt: 'Order the four ions from the least energy released in water to the most.',
      widget,
      table: matterTable({
        bounds: { w: 120, h: 70 },
        layout: 'as-drawn',
        recorder: { at: { x: 117.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [probe.fixture],
        zones: { slots: [probe.slot], rail: { ...RAIL, first: 'Releases least energy', last: 'Releases most energy', items: cards.map(c => c.id) } }
      }),
      hints: [
        'Test all four ions in the probe, then order them along the rail.',
        'Compare the size and charge of each ion with the energy it released.',
        'A smaller ion or one with a higher charge pulls water closer and releases more energy.'
      ],
      check: railCheck(IONS_BY_OUT.map(id => id.toLowerCase().replace('+', 'p')), 4),
      reward: {
        log: 'Small, highly charged ions released the most energy.',
        title: 'Ion–Dipole Forces',
        anim: 'ion-dipole',
        body: 'Water is polar, so an ion attracts the oppositely charged end of each water molecule (an ion–dipole force). Smaller ions with higher charge pull water closer and release more energy.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const probe = probeFixture('probe', PROBE_AT);
    const cards = [
      molCard('c5h12', 'C5H12', 'n-pentane', { x: 20, y: 52 }, { shown: `${SUBSTANCES.C5H12.formula} · ${mass('C5H12')}` }),
      molCard('neoc5', 'neoC5', 'neopentane', { x: 42, y: 52 }, { shown: `${SUBSTANCES.neoC5.formula} · ${mass('neoC5')}` })
    ];
    const sameCard = stmt('same', 'The same', { x: 86, y: 52 });
    return {
      id: 's6-shape',
      title: 'Same Formula',
      briefing: {
        speaker: SPEAKER,
        body: 'Neopentane and n-pentane have the same $\\ce{C5H12}$ formula, but neopentane is compact while n-pentane is a long chain.'
      },
      prompt: 'Both n-pentane and neopentane are $\\ce{C5H12}$: which needs more energy to separate a mole?',
      widget,
      table: matterTable({
        bounds: { w: 110, h: 64 },
        recorder: { at: { x: 107.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [...cards, sameCard],
        fixtures: [probe.fixture],
        zones: { slots: [probe.slot, { id: 'ans', label: 'Needs more energy', at: { x: 86, y: 21 }, size: { w: 42, h: 22 } }] }
      }),
      hints: [
        'Separate n-pentane and neopentane in the probe, then drag the winning card (or "The same") into the slot.',
        'Which shape can lie flat alongside its neighbors with more surface contact?',
        'A long chain touches its neighbors over more of its surface than a compact ball.'
      ],
      check(state) {
        const t = state.table;
        const card = ['c5h12', 'neoc5', 'same'].map(id => t.pieces[id]).find(p => p.zone === 'slot:ans');
        if (!card) return { ok: false, notYet: true, msg: 'Place a molecule card (or "The same") in the slot.' };
        if (t.pieces.c5h12.props.grip == null || t.pieces.neoc5.props.grip == null) {
          return { ok: false, msg: 'Separate both n-pentane and neopentane in the probe first.' };
        }
        if (card.id === 'c5h12') return { ok: true };
        return { ok: false, msg: `In the probe, n-pentane needed ${kj(SUBSTANCES.C5H12.grip)} kJ while neopentane needed ${kj(SUBSTANCES.neoC5.grip)} kJ.` };
      },
      reward: {
        log: 'The long chain needed more energy than its compact twin.',
        title: 'Shape and Contact',
        anim: 'shape-contact',
        body: 'Molecules with the same formula can have different attractions. A long chain makes more surface contact with neighbors than a compact ball, giving it stronger dispersion forces.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const probe = probeFixture('probe', { x: 88, y: 21 });
    const crank = wellFixture('crank', { x: 29, y: 21 }, { bond: 'O-H', atoms: ['O', 'H'], bondLabel: 'O–H bond', title: 'Bond pull dial', pullLabel: 'Pull' });
    const choices = [
      note('same', 'About the same', { x: 24, y: 54 }),
      note('twice', 'About twice as much', { x: 68, y: 54 }),
      note('twenty', 'More than twenty times as much', { x: 112, y: 54 })
    ];
    return {
      id: 's7-bond',
      title: 'An Attraction and a Bond',
      choice: { slot: 'cmp', options: ['same', 'twice', 'twenty'] },
      prompt: 'How does the energy to break both $\\ce{O-H}$ bonds in a mole of water compare with separating water molecules?',
      widget,
      table: matterTable({
        bounds: { w: 140, h: 82 },
        recorder: { at: { x: 137.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [molCard('h2o', 'H2O', '$\\ce{H2O}$', { x: 128, y: 21 }, { dipoles: true }), ...choices],
        fixtures: [crank, probe.fixture],
        zones: { slots: [probe.slot, { id: 'cmp', label: 'Comparison', at: { x: 68, y: 71 }, size: { w: 42, h: 14 } }] }
      }),
      hints: [
        'Pull the $\\ce{O-H}$ bond dial to measure one bond, separate water in the probe, then choose a comparison.',
        'Compare the energy for a mole of $\\ce{O-H}$ bonds with the probe reading for water, and count the $\\ce{O-H}$ bonds in $\\ce{H2O}$.',
        'Each water molecule has two $\\ce{O-H}$ bonds, so account for both before comparing with the probe reading.'
      ],
      check(state) {
        const t = state.table;
        const card = choices.find(c => t.pieces[c.id].zone === 'slot:cmp');
        if (!card) return { ok: false, notYet: true, msg: 'Choose a comparison.' };
        const r = probeRead(t, 'probe');
        if (!r.pulled) return { ok: false, msg: 'Separate water in the probe first.' };
        if (card.id === 'twenty') return { ok: true };
        return { ok: false, msg: `Breaking one mole of $\\ce{O-H}$ bonds takes ${Math.round(OH)} kJ (so two per molecule is ${Math.round(2 * OH)} kJ), while separating a mole of water takes only ${kj(r.value)} kJ.` };
      },
      reward: {
        log: 'Breaking the bonds in water takes over twenty times more energy than separating the molecules.',
        title: 'An Attraction Is Not a Bond',
        body: 'Breaking the $\\ce{O-H}$ bonds inside water takes over twenty times more energy than separating the molecules. That is why boiling separates molecules without breaking them apart.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const probe = probeFixture('probe', { x: 31, y: 24 });
    const at = row(5, 68, 28, 22);
    const cards = SEALED.map((s, i) => molCard(s.id, s.sub, s.id.toUpperCase(), at[i], { dipoles: true, cloud: SUBSTANCES[s.sub].r != null }));
    const tray = (id, label, x) => ({ id, label, at: { x, y: 30 }, size: { w: 26, h: 48 }, cell: 22, cellH: 21 });
    return {
      id: 's8-sealed',
      title: 'Five Sealed Samples',
      prompt: 'What is the strongest intermolecular force in each sample?',
      widget,
      table: matterTable({
        bounds: { w: 148, h: 80 },
        recorder: { at: { x: 145.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [probe.fixture],
        zones: { slots: [probe.slot], trays: [tray('dispersion', 'Dispersion', 76), tray('dipole', 'Dipole–dipole', 104), tray('hydrogen', 'Hydrogen bond', 132)] }
      }),
      hints: [
        'Separate each sample in the probe, then sort it into a tray.',
        'Watch what appears between the molecules in the probe and compare the energy readings.',
        'Look for + and − charges, and check for hydrogen bonded to nitrogen, oxygen, or fluorine.'
      ],
      check(state) {
        const t = state.table;
        if (SEALED.some(s => !t.zones.trays[whereIs(t, s.id)])) return { ok: false, notYet: true, msg: 'Sort every sample into a tray.' };
        if (SEALED.some(s => t.pieces[s.id].props.grip == null)) return { ok: false, msg: 'Separate every sample in the probe first.' };
        const wrong = SEALED.filter(s => whereIs(t, s.id) !== s.tray);
        if (!wrong.length) return { ok: true };
        const s = wrong[0];
        const why = s.tray === 'hydrogen' ? 'forms hydrogen bonds in the probe' : s.tray === 'dipole' ? 'has permanent + and − ends' : 'is nonpolar and only has dispersion forces';
        return { ok: false, msg: `${s.id.toUpperCase()} is in "${t.zones.trays[whereIs(t, s.id)].label}", but it ${why}.` };
      },
      reward: {
        log: 'Every sample has dispersion; polar ones add dipole–dipole; H on N, O, or F adds hydrogen bonds.',
        title: 'Reading the Forces',
        body: 'Every molecule has dispersion forces. Polar molecules add dipole–dipole forces, and molecules with H on N, O, or F add hydrogen bonds, the strongest of the three.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    const DOMAINS = [
      { id: 'dna', label: 'DNA base pairs ($\\ce{N-H}\\cdots\\ce{O}$, $\\ce{N-H}\\cdots\\ce{N}$)', tray: 'hbond' },
      { id: 'shell', label: 'Polar protein surface ($\\ce{-OH}$, $\\ce{-NH2}$)', tray: 'hbond' },
      { id: 'core', label: 'Nonpolar protein core ($\\ce{-CH3}$, $\\ce{-CH2-}$)', tray: 'hydrophobic' }
    ];
    const tray = (id, label, x) => ({ id, label, at: { x, y: 26 }, size: { w: 50, h: 42 }, cell: 46, cellH: 18 });
    return {
      id: 's9-biomolecules',
      title: 'Attractions in Biomolecules',
      briefing: {
        speaker: SPEAKER,
        body: 'Large biological molecules like DNA and proteins use these same intermolecular attractions. Sort each region by the attraction that holds it together.'
      },
      prompt: 'Which attraction holds each biological molecule region together?',
      widget,
      table: matterTable({
        bounds: { w: 122, h: 84 },
        recorder: { at: { x: 119.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [
          note(DOMAINS[0].id, DOMAINS[0].label, { x: 34, y: 58 }, { w: 42 }),
          note(DOMAINS[1].id, DOMAINS[1].label, { x: 88, y: 58 }, { w: 42 }),
          note(DOMAINS[2].id, DOMAINS[2].label, { x: 61, y: 75 }, { w: 42 })
        ],
        fixtures: [],
        zones: {
          trays: [
            tray('hbond', 'Hydrogen bonding', 34),
            tray('hydrophobic', 'Dispersion (water-avoiding)', 88)
          ]
        }
      }),
      hints: [
        'Sort the three biological molecule region cards into the two trays.',
        'Check the atoms in each card: $\\ce{N-H}$ and $\\ce{O-H}$ groups form hydrogen bonds, while $\\ce{-CH3}$ and $\\ce{-CH2-}$ chains are nonpolar.',
        'Nonpolar hydrocarbon chains avoid water and cluster inside a protein core by dispersion.'
      ],
      check(state) {
        const t = state.table;
        if (DOMAINS.some(d => !t.zones.trays[whereIs(t, d.id)])) {
          return { ok: false, notYet: true, msg: 'Sort all three region cards into trays.' };
        }
        const wrong = DOMAINS.find(d => whereIs(t, d.id) !== d.tray);
        if (!wrong) return { ok: true };
        return { ok: false, msg: `"${wrong.label}" is in "${t.zones.trays[whereIs(t, wrong.id)].label}", which does not match its atom groups.` };
      },
      reward: {
        log: 'Polar groups and DNA base pairs form hydrogen bonds; nonpolar chains cluster by dispersion.',
        title: 'Biomolecule Interactions',
        body: 'DNA base pairs and polar protein surfaces use hydrogen bonds ($\\ce{N-H}\\cdots\\ce{O}$, $\\ce{N-H}\\cdots\\ce{N}$, $\\ce{O-H}$), while nonpolar $\\ce{-CH2-}$ and $\\ce{-CH3}$ groups fold inward by dispersion forces.'
      }
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Molecules attract neighbors through dispersion forces, dipole–dipole forces, and hydrogen bonds, while ions attract water through ion–dipole forces. Every intermolecular attraction is far weaker than the covalent bonds inside a molecule.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const pullAll = ids => ids.flatMap(id => [put(id, WELL), { run: 'probe' }]);
const rail = order => order.map((id, i) => put(id, `rail:${i}`));
const low = ids => ids.map(s => s.toLowerCase());
const ionId = id => id.toLowerCase().replace('+', 'p');

export const SOLUTIONS = [
  [...pullAll(low(NOBLE)), ...rail(low(NOBLE_BY_GRIP))],
  [...pullAll(['hcl', 'kr']), put('polar', 'slot:why')],
  [put('lighter', 'slot:guess')],
  [...pullAll(low(HYDRIDES)), put('h2o', 'tray:hbond'), put('nh3', 'tray:hbond'), put('h2s', 'tray:none'), put('ph3', 'tray:none')],
  [...pullAll(IONS.map(ionId)), ...rail(IONS_BY_OUT.map(ionId))],
  [...pullAll(['c5h12', 'neoc5']), put('c5h12', 'slot:ans')],
  [put('h2o', WELL), { run: 'probe' }, dial('crank', 'pull', 7), put('twenty', 'slot:cmp')],
  [...SEALED.flatMap(s => [put(s.id, WELL), { run: 'probe' }, put(s.id, `tray:${s.tray}`)])],
  [put('dna', 'tray:hbond'), put('shell', 'tray:hbond'), put('core', 'tray:hydrophobic')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [...pullAll(low(NOBLE)), ...rail(low([...NOBLE_BY_GRIP].reverse()))],
  [...pullAll(['hcl', 'kr']), put('heavier', 'slot:why')],
  [],
  [...pullAll(low(HYDRIDES)), put('h2o', 'tray:hbond'), put('nh3', 'tray:none'), put('h2s', 'tray:none'), put('ph3', 'tray:none')],
  [...pullAll(IONS.map(ionId)), ...rail(['lip', 'nap', 'kp', 'mg2p'])],
  [...pullAll(['c5h12', 'neoc5']), put('neoc5', 'slot:ans')],
  [put('h2o', WELL), { run: 'probe' }, put('twice', 'slot:cmp')],
  [...SEALED.flatMap(s => [put(s.id, WELL), { run: 'probe' }, put(s.id, s.id === 'x4' ? 'tray:dipole' : `tray:${s.tray}`)])],
  [put('dna', 'tray:hbond'), put('shell', 'tray:hydrophobic'), put('core', 'tray:hydrophobic')]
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
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { NOBLE_BY_GRIP, POLAR_BY_GRIP, HYDRIDES_BY_GRIP, IONS_BY_OUT, SHAPES_BY_GRIP, BOND_VS_GRIP, OH, SEALED };
export { probeRead };

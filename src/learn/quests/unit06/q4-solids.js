/**
 * Unit 6 · Bench 4 — Kinds of Solid (q4-solids)
 *
 * An ice-cutting yard on the matter kit (`table/kits/matter.js`, `matter-tester.js`): the TESTER melts a sample, strikes it with a hammer,
 * or clips two leads to it, and the sample card keeps what each test showed. A five-stage recap of AP 3.2 and 3.3.A.1. Ligar's
 * `q2-lattice` already taught ionic, metallic and network solids, alloys, conduction and brittleness; this bench adds only what Ligar
 * does not: molecular solids (held by the attractions of `q2-grip`), and crystalline against amorphous.
 *
 *   1  five solids heated to 200 °C and filed by whether they are molecular   -> molecular solids
 *   2  PREDICT: quartz and fused silica glass are both silicon and oxygen
 *   3  TEST: four solids heated to 2000 °C with particle window beside trace  -> crystalline, amorphous
 *   4  four sealed solids filed under metallic, ionic, network or molecular
 *   5  five sealed solids, one of them a window glass that looks ionic       -> the whole record
 *
 * THE WRONG MODEL IS ON THE TABLE. "A solid is a solid: the same arrangement, only harder or softer." The prediction offers it, and
 * stage 3 overturns it: quartz and fused silica are the same atoms, shown in the window and on the stiffness trace.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, note, whereIs, mleadFixture } from '../../table/kits/matter.js';
import { softenFixture } from '../../table/kits/matter-soften.js';
import { reasonCard } from '../../table/kits/matter-reasons.js';
import { solidCard, solidTestFixture, cardRows } from '../../table/kits/matter-tester.js';
import { cellFixture, liquidCard, packCard } from '../../table/kits/matter-vapour.js';
import { SOLIDS, meltText, currentReading } from '../../engine/matterdata-tester.js';

export const meta = { stageCount: 10 };


export const VOCABULARY = [
  { term: /\bmolecular solids?\b/i, introducedAt: 1 },
  { term: /\bcrystalline\b/i, introducedAt: 3 },
  { term: /\bamorphous\b/i, introducedAt: 3 }
];

/** Ionic, metallic and network solids, brittleness, conduction and melting point are Ligar's; the attractions between molecules are `q2-grip`'s. */
export const BUILDS_ON = ['unit03/q2-lattice', 'unit06/q2-grip'];

const SPEAKER = 'Vess';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit06/q4-solids';
const SLOT = 'slot:tester.slot';
const TESTER_AT = { x: 37, y: 25 };
const GUESS_LABEL = { alike: 'both would melt at one temperature', differ: 'the glass would go soft gradually', higher: 'the glass would stay rigid longer' };

/* ------------------------------------------------------------------
   THE SAMPLES AND THEIR ANSWERS
   ------------------------------------------------------------------ */

const S1 = [
  { id: 'ice', solid: 'ice', label: 'ice', tray: 'grips' }, { id: 'iodine', solid: 'iodine', label: 'iodine', tray: 'grips' }, { id: 'naphthalene', solid: 'naphthalene', label: 'mothball', tray: 'grips' },
  { id: 'gallium', solid: 'gallium', label: 'gallium', tray: 'stronger' }, { id: 'salt', solid: 'salt', label: 'table salt', tray: 'stronger' }
];
const S3 = [
  { id: 'quartz', solid: 'quartz', label: 'quartz', tray: 'one' }, { id: 'silica', solid: 'silica', label: 'fused silica', tray: 'range' },
  { id: 'salt', solid: 'salt', label: 'salt', tray: 'one' }, { id: 'copper', solid: 'copper', label: 'copper', tray: 'one' }
];
const S4 = [
  { id: 'x1', solid: 'quartz', label: 'X1', tray: 'network' }, { id: 'x2', solid: 'copper', label: 'X2', tray: 'metallic' },
  { id: 'x3', solid: 'naphthalene', label: 'X3', tray: 'molecular' }, { id: 'x4', solid: 'salt', label: 'X4', tray: 'ionic' }
];
const S5 = [
  { id: 'x1', solid: 'glass', label: 'X1', tray: 'amorphous' }, { id: 'x2', solid: 'iodine', label: 'X2', tray: 'molecular' },
  { id: 'x3', solid: 'iron', label: 'X3', tray: 'metallic' }, { id: 'x4', solid: 'quartz', label: 'X4', tray: 'network' },
  { id: 'x5', solid: 'potassium', label: 'X5', tray: 'ionic' }
];
const S6 = [
  { id: 'naphthalene', solid: 'naphthalene', label: 'Sample A', tray: 'chains' },
  { id: 'polyethylene', solid: 'polyethylene', label: 'Sample B', tray: 'chains' },
  { id: 'crosslinked', solid: 'crosslinked', label: 'Sample C', tray: 'crosslink' }
];

/* ------------------------------------------------------------------
   TABLE BUILDING
   ------------------------------------------------------------------ */

/** Five sample cards in two rows, top right. */
const CARD_AT = [{ x: 84, y: 14 }, { x: 107, y: 14 }, { x: 130, y: 14 }, { x: 84, y: 36 }, { x: 107, y: 36 }];
/** Four sample cards clear of the wider window+trace tester. */
const CARD_AT_4 = [{ x: 110, y: 14 }, { x: 133, y: 14 }, { x: 110, y: 36 }, { x: 133, y: 36 }];
/** Four sample cards clear of the standard 68-wide tester. */
const CARD_AT_STD4 = [{ x: 88, y: 14 }, { x: 112, y: 14 }, { x: 88, y: 36 }, { x: 112, y: 36 }];
/** Three sample cards clear of the standard 68-wide tester. */
const CARD_AT_3 = [{ x: 86, y: 14 }, { x: 110, y: 14 }, { x: 98, y: 36 }];

/** A row of trays across the foot of the table. */
function trayRow(defs, bw = 144, y = 64) {
  const n = defs.length;
  const gap = n === 5 ? 1.5 : 3;
  const x0 = 3;
  const w = Math.floor(((bw - x0 * 2 - gap * (n - 1)) / n) * 10) / 10;
  const pitch = w + gap;
  const cell = n === 2 ? Math.min(22, Math.floor((w / 3) * 10) / 10) : 23.2;
  return defs.map(([id, label, view], i) => ({ id, label, ...(view ? { view } : {}), at: { x: x0 + i * pitch + w / 2, y }, size: { w, h: 22 }, cell, cellH: 19 }));
}

function benchTable(items, tester, trays, cardPos = CARD_AT, { showStruct = false, w = 144, h = 78 } = {}) {
  const cards = items.map((s, i) => solidCard(s.id, s.solid, s.label ?? s.id, cardPos[i], showStruct ? { props: { solid: s.solid, showStruct: true } } : {}));
  return matterTable({
    bounds: { w, h },
    recorder: { at: { x: w - 2.6, y: 2.4 }, size: { w: 5, h: 3.4 } },
    pieces: cards,
    fixtures: [tester.fixture],
    zones: { slots: [tester.slot], trays: trayRow(trays, w, h - 14) }
  });
}

/* ------------------------------------------------------------------
   REFUSALS
   ------------------------------------------------------------------ */

const trayLabel = (t, id) => t.zones.trays[id]?.label;

/** Every sample in a tray, or why not. `mustTest` ensures samples are tested before passing; `say` is the refusal for the first misfiled one. */
function fileCheck(items, say, mustTest = null) {
  return state => {
    const t = state.table;
    const inTray = id => t.zones.trays[whereIs(t, id)];
    if (items.some(s => !inTray(s.id))) return { ok: false, notYet: true, msg: 'Sort every sample into a tray.' };
    if (mustTest) {
      const untested = mustTest(t);
      if (untested) return { ok: false, msg: NOT_TESTED(untested) };
    }
    const wrong = items.find(s => whereIs(t, s.id) !== s.tray);
    if (!wrong) return { ok: true };
    return { ok: false, msg: say(t.pieces[wrong.id], trayLabel(t, whereIs(t, wrong.id)), wrong, t) };
  };
}

const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
const NOT_TESTED = p => cap(`${p.label} has not been tested yet.`);

/** Stage 1: what the conductivity test showed for the sample, and the tray it sits in. */
const meltSay = (p, tray) => {
  if (!p.props.cur) return NOT_TESTED(p);
  const c = p.props.cur;
  const did = c.cold ? 'conducted electricity when cold and when molten' : c.molten ? 'conducted electricity when molten' : 'did not conduct electricity cold or molten';
  return cap(`${p.label} ${did}, so it does not belong in "${tray}".`);
};

/** Stage 3: the shape of the trace. */
const traceSay = (p, tray) => {
  const m = p.props.melt;
  if (!m) return NOT_TESTED(p);
  const did = m.hi === m.lo ? `stayed rigid up to ${m.lo} °C and melted all at once` : `softened gradually from ${m.lo} °C to ${m.hi} °C`;
  return cap(`${p.label} ${did}, so it does not belong in "${tray}".`);
};

/** Stages 4 and 5: the whole record the sample's card kept. */
const recordSay = (p, tray) => {
  const rows = cardRows(p).map(r => r[0]);
  if (!rows.length) return NOT_TESTED(p);
  return `${p.label} showed ${rows.join(', ')}, which does not match "${tray}".`;
};

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const tester = solidTestFixture('tester', TESTER_AT, { tests: ['current'], T0: -40, maxT: 1000, title: 'Conductivity Tester' });
    return {
      id: 's1-melt',
      title: 'Molecular Solids',
      briefing: {
        speaker: SPEAKER,
        body: 'A molecular solid is made of whole, neutral molecules held by intermolecular forces. Electricity flows only when charged particles can move freely, so test each sample cold and molten (melted).',
        parts: [
          {
            title: 'Whole Molecules in a Solid',
            body: 'Benches 1 to 3 showed how intermolecular forces hold neutral molecules together in liquids. When those same molecules lock into place, they form a molecular solid.'
          },
          {
            title: 'Testing Electric Current',
            body: 'Electric current flows only when charged particles (negative electrons or charged ions) can move freely. Test whether each solid conducts when cold and when molten (melted), and compare its structure.'
          }
        ]
      },
      prompt: 'Which of these five samples are molecular solids?',
      widget,
      table: benchTable(S1, tester, [['grips', 'Molecular solid'], ['stronger', 'Not molecular']], CARD_AT, { showStruct: true }),
      hints: [
        'Test each sample in the tester with "Test", then sort them into the two trays.',
        'Look at both the 3D structure on each card and whether it conducts electricity when solid or melted.',
        'A molecular solid is made of separate neutral molecules and does not conduct electricity when solid or melted.'
      ],
      check: fileCheck(S1, meltSay, t => S1.map(s => t.pieces[s.id]).find(p => !p.props.cur)),
      reward: {
        log: 'Ice, iodine, and mothball did not conduct electricity cold or melted; gallium and salt conducted.',
        title: 'Molecular Solids',
        body: 'Ice, iodine, and mothball (naphthalene) are molecular solids: they are made of neutral molecules with no free charges, so they do not conduct electricity even when melted.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Same Atoms',
    choice: { slot: 'guess', options: ['alike', 'differ', 'higher'] },
    // A PREDICT STAGE: the tester is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Quartz and fused silica glass are both made of silicon and oxygen bonded into giant webs, but quartz repeats neatly while glass is jumbled. Predict how each melts when heated.',
      parts: [
        {
          title: 'Same Atoms, Different Pattern',
          body: 'Not all solids are separate molecules. Both quartz and fused silica (pure glass) are made of silicon and oxygen atoms linked into one giant web by shared-electron (covalent) bonds, written $\\ce{SiO2}$.'
        },
        {
          title: 'Make a Prediction',
          body: 'Quartz repeats its pattern in neat rows, while glass is jumbled. Predict whether they melt the same way or differently when heated.'
        }
      ]
    },
    prompt: 'Predict: How will quartz and glass behave differently when heated, even though both contain silicon and oxygen?',
    widget,
    table: matterTable({
      bounds: { w: 112, h: 74 },
      recorder: { at: { x: 109.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
      pieces: [
        note('alike', 'Both melt at one sharp temperature', { x: 28, y: 9 }),
        note('differ', 'Quartz melts sharply; glass softens gradually', { x: 84, y: 9 }),
        note('higher', 'Glass melts at a higher sharp temperature', { x: 28, y: 62 })
      ],
      fixtures: [mleadFixture('lead', { x: 56, y: 36 }, { scene: 'crystal-glass', w: 64, h: 34, title: 'Watch first' })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 84, y: 61 }, size: { w: 40, h: 14 } }] }
    }),
    hints: [
      'Read all three predictions before you pick one.',
      'Think about what quartz and glass share (the same atoms) and what could still differ (how those atoms are arranged).',
      'Pick how you expect quartz and glass to melt as they heat up.'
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
      body: 'Next, heat quartz, fused silica glass, and two other solids in the tester.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const tester = solidTestFixture('tester', { x: 51, y: 23.5 }, { tests: ['melt'], view: 'both', T0: 0, maxT: 2000 });
    return {
      id: 's3-glass',
      title: 'Quartz and Glass',
      briefing: {
        speaker: SPEAKER,
        see: 'crystal-amorphous',
        body: 'Crystalline solids have a repeating pattern; amorphous solids like glass are jumbled. On the stiffness graph, a vertical drop means a sharp melting point, while a slope means gradual softening.',
        parts: [
          {
            title: 'Crystalline and Amorphous',
            see: 'crystal-amorphous',
            body: 'In a crystalline solid, particles sit in a pattern that repeats in every direction. In an amorphous solid such as glass, they are jumbled with no repeating pattern.'
          },
          {
            title: 'Reading the Stiffness Graph',
            body: 'Heat each sample in the tester. A steep drop at one temperature means sharp melting, while a gradual downward slope means the solid softens over a range of temperatures.'
          }
        ]
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        return g && GUESS_LABEL[g]
          ? `You predicted ${GUESS_LABEL[g]}. Which solids melt at one sharp temperature and which soften over a range?`
          : 'Which solids melt at one sharp temperature and which soften over a range?';
      },
      widget,
      table: benchTable(S3, tester, [['one', 'Melts at one temperature'], ['range', 'Softens over a range']], CARD_AT_4, { w: 146, h: 78 }),
      hints: [
        'Heat each sample in the tester with "Heat", then sort them into the two trays.',
        'Compare each sample\'s 3D particle arrangement with how its stiffness curve drops as it heats up.',
        'Particles in a repeating pattern melt all at once, while disordered particles soften gradually.'
      ],
      check: fileCheck(S3, traceSay, t => S3.map(s => t.pieces[s.id]).find(p => !p.props.melt)),
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g === 'differ' ? 'The traces matched your prediction. ' : g && GUESS_LABEL[g] ? 'The traces disagreed with your prediction. ' : '';
        return {
          log: 'Quartz melted at one temperature, while fused silica softened over a range.',
          title: 'Crystalline and Amorphous',
          body: `${verdict}Crystalline solids have a repeating pattern and melt at one sharp temperature, while amorphous solids like glass have no repeating pattern and soften gradually.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const choices = [
      note('same', 'Equal bonds in a crystal break together, while uneven bonds in glass loosen gradually', { x: 36, y: 57 }, { w: 64 }),
      note('atoms', 'Glass holds heavier atoms that take a wider range of temperatures to warm up', { x: 106, y: 57 }, { w: 64 }),
      note('weak', 'Glass has no chemical bonds between its atoms, so it begins flowing right away', { x: 36, y: 78 }, { w: 64 })
    ];
    return {
      id: 's3b-why-amorphous',
      title: 'Why Glass Softens Gradually',
      choice: { slot: 'why', options: ['same', 'atoms', 'weak'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Stage 3 showed that quartz melts sharply while glass softens over hundreds of degrees. Turn the Heater dial up to watch when the links let go in each panel.'
      },
      prompt: 'Why does crystalline quartz melt at one sharp temperature while amorphous glass softens over a range?',
      widget,
      table: matterTable({
        bounds: { w: 146, h: 88 },
        layout: 'as-drawn',
        recorder: { at: { x: 143.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: choices,
        fixtures: [softenFixture('warm', { x: 73, y: 24 }, { w: 80, h: 44 })],
        zones: { slots: [{ id: 'why', label: 'Why they differ', at: { x: 106, y: 75 }, size: { w: 46, h: 14 } }] }
      }),
      hints: [
        'Step the Heater dial up and count the links still holding in each panel.',
        'Both are made of the exact same silicon and oxygen atoms bonded together; only the regularity of the pattern differs.',
        'If every bond sits in an identical environment, they all break at the same energy; if the environments vary, weaker spots give way first.'
      ],
      check(state) {
        const t = state.table;
        const card = choices.find(c => t.pieces[c.id].zone === 'slot:why');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an explanation.' };
        if (card.id === 'same') return { ok: true };
        if (card.id === 'atoms') return { ok: false, msg: 'Quartz and fused silica glass are made of the exact same silicon and oxygen atoms.' };
        return { ok: false, msg: 'Glass is still a rigid solid up to over 1000 °C because its atoms are strongly bonded, just without a repeating pattern.' };
      },
      reward: {
        log: 'Repeating environments break together; irregular environments soften over a range.',
        title: 'Why Order Controls Melting',
        body: 'In a crystalline solid, every bond sits in the same repeating arrangement, so all of them give way at one temperature. In an amorphous solid, irregular bond angles and lengths mean weaker spots loosen first and stronger spots later.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const cell = cellFixture('cell', { x: 35, y: 23 });
    const samples = [
      liquidCard('ice', 'H2O', 'ice', { x: 18, y: 56 }, { shown: '0 °C', phase: 'ice' }),
      liquidCard('water', 'H2O', 'water', { x: 42, y: 56 }, { shown: '0 °C', phase: 'water' })
    ];
    const pics = [packCard('pa', 'A', { x: 76, y: 56 }, 'packed'), packCard('pb', 'B', { x: 108, y: 56 }, 'open')];
    const tray = (id, label, x) => ({ id, label, at: { x, y: 25 }, size: { w: 28, h: 36 }, cell: 26, cellH: 21, single: true });
    return {
      id: 's3c-ice-density',
      title: 'Why Ice Floats',
      briefing: {
        speaker: SPEAKER,
        body: 'Bench 1 showed ice is less dense than liquid water at $0\\,^\\circ\\text{C}$. Weigh equal $1\\text{ cm}^3$ cubes ($1\\text{ cm}$ on each side) and match each to its 3D molecular arrangement.',
        parts: [
          {
            title: 'Back to Bench 1\'s Surprise',
            body: 'In Bench 1 Stage 6, $1.00\\text{ L}$ of ice ($917\\text{ g}$) had less mass than $1.00\\text{ L}$ of liquid water ($1000\\text{ g}$). Hydrogen bonds from Bench 2 and crystal order from Stage 3 explain why.'
          },
          {
            title: 'Equal $1\\text{ cm}^3$ Cubes',
            body: 'Weigh equal $1\\text{ cm}^3$ cubes ($1\\text{ cm}$ on each side) of ice and water at $0\\,^\\circ\\text{C}$. Compare their masses and count how many water molecules fit inside each 3D box.'
          }
        ]
      },
      prompt: 'Which 3D molecular arrangement is crystalline ice, and which is liquid water at 0 °C?',
      widget,
      table: matterTable({
        bounds: { w: 134, h: 72 },
        recorder: { at: { x: 131.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [...samples, ...pics],
        fixtures: [cell.fixture],
        zones: { slots: [cell.slot], trays: [tray('ice', 'Ice', 86), tray('water', 'Liquid water', 118)] }
      }),
      hints: [
        'Measure both equal-volume samples in the box, then drag each 3D molecule box into its matching tray.',
        'Compare the masses of the two equal cubes and count how many water molecules fit in each 3D arrangement.',
        'Fewer molecules in the same volume means less mass per cubic centimeter, which means lower density.'
      ],
      check(state) {
        const t = state.table;
        const inTray = id => whereIs(t, id);
        if (!t.zones.trays[inTray('pa')] || !t.zones.trays[inTray('pb')]) return { ok: false, notYet: true, msg: 'Place both molecule boxes in trays.' };
        if (inTray('pb') === 'ice' && inTray('pa') === 'water') return { ok: true };
        const bad = inTray('pb') !== 'ice' ? 'pb' : 'pa';
        const other = bad === 'pb' ? 'pa' : 'pb';
        const n = id => t.pieces[id].props.n;
        return { ok: false, msg: `Box ${t.pieces[bad].label} has ${n(bad)} molecules and Box ${t.pieces[other].label} has ${n(other)}, so Box ${t.pieces[bad].label} does not match "${t.zones.trays[inTray(bad)].label}".` };
      },
      reward: {
        log: 'Ice\'s open hydrogen-bonded crystal holds fewer molecules per cubic centimeter than liquid water.',
        title: 'Why Ice Floats',
        body: 'Hydrogen bonds lock solid ice into an open, repeating crystal lattice with extra empty space between molecules. When ice melts, that open structure collapses slightly so liquid water packs more molecules into the same volume.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const cards = [
      reasonCard('metal', 'Free-moving sea of electrons lets charge flow even while solid', { x: 25, y: 60 }, 'sea'),
      reasonCard('ionic', 'Charged ions are locked in place when solid, but move freely once melted', { x: 71, y: 60 }, 'ions'),
      reasonCard('molnet', 'No free electrons or ions because all charges stay bound in neutral molecules or covalent bonds', { x: 117, y: 60 }, 'bound')
    ];
    const tRow = [
      { id: 'both', label: 'Metallic (conducts solid & molten)', at: { x: 25, y: 24 }, size: { w: 44, h: 28 }, cell: 42, cellH: 23, single: true },
      { id: 'molten', label: 'Ionic (conducts molten only)', at: { x: 71, y: 24 }, size: { w: 44, h: 28 }, cell: 42, cellH: 23, single: true },
      { id: 'neither', label: 'Molecular / Network (never conducts)', at: { x: 117, y: 24 }, size: { w: 44, h: 28 }, cell: 42, cellH: 23, single: true }
    ];
    const want = { metal: 'both', ionic: 'molten', molnet: 'neither' };
    return {
      id: 's4a-conduct-why',
      title: 'Why Solids Conduct',
      briefing: {
        speaker: SPEAKER,
        see: 'four-solids',
        body: 'There are four main kinds of solid: metallic, ionic, covalent network, and molecular. Match each particle structure to whether it conducts electricity when solid, molten, or never.',
        parts: [
          {
            title: 'Four Kinds of Solid',
            see: 'four-solids',
            body: 'Metals hold positive ions in a sea of free-moving electrons. Ionic solids lock $+$ and $-$ ions in a grid; covalent networks (like quartz and glass) share electrons across one giant web; molecular solids hold separate neutral molecules.'
          },
          {
            title: 'Free Charges Carry Current',
            body: 'Electricity flows only when charged particles can move freely. Because molecular and network solids both keep charges locked up, three explanation cards cover all four solid types.'
          }
        ]
      },
      prompt: 'Match each particle-level reason to the kind of solid whose conductivity it explains.',
      widget,
      table: matterTable({ bounds: { w: 148, h: 80 }, recorder: { at: { x: 145.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: cards, fixtures: [], zones: { trays: tRow } }),
      hints: [
        'Drag each particle-level explanation card into the matching solid type tray.',
        'Electricity flows only when charged particles (electrons or ions) are free to move.',
        'Metals have mobile electrons at all times; ionic solids only free their ions when melted.'
      ],
      check(state) {
        const t = state.table;
        if (Object.keys(want).some(id => !t.zones.trays[whereIs(t, id)])) return { ok: false, notYet: true, msg: 'Place all three explanation cards in trays.' };
        const bad = Object.keys(want).find(id => whereIs(t, id) !== want[id]);
        if (!bad) return { ok: true };
        return { ok: false, msg: `Check whether "${t.pieces[bad].label}" gives mobile charges when solid, only when molten, or never.` };
      },
      reward: {
        log: 'Mobile electrons explain metals; mobile molten ions explain salts; bound charges explain molecular and network solids.',
        title: 'Why Conductivity Separates Solids',
        body: 'Metals conduct when solid via free electrons, and ionic solids (salts) conduct once melting frees their ions. Molecular and network solids have no free charges, so they never conduct.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const cards = [
      reasonCard('metal', 'Positive ion layers slide past each other inside the electron sea → flattens', { x: 38, y: 48 }, 'slide'),
      reasonCard('ionic', 'Shifting a layer forces like-charged ions together so they repel → shatters', { x: 112, y: 48 }, 'repel'),
      reasonCard('network', 'Strong covalent bonds link every atom in 3D → shatters & melts very high', { x: 38, y: 72 }, 'network'),
      reasonCard('molecular', 'Only weak attractions hold whole molecules together → crumbles & melts low', { x: 112, y: 72 }, 'molecular')
    ];
    const tRow = [
      { id: 'metallic', label: 'Metallic', at: { x: 21, y: 20 }, size: { w: 34, h: 28 }, cell: 32, cellH: 23, single: true },
      { id: 'ionic', label: 'Ionic', at: { x: 57, y: 20 }, size: { w: 34, h: 28 }, cell: 32, cellH: 23, single: true },
      { id: 'network', label: 'Network', at: { x: 93, y: 20 }, size: { w: 34, h: 28 }, cell: 32, cellH: 23, single: true },
      { id: 'molecular', label: 'Molecular', at: { x: 129, y: 20 }, size: { w: 34, h: 28 }, cell: 32, cellH: 23, single: true }
    ];
    const want = { metal: 'metallic', ionic: 'ionic', network: 'network', molecular: 'molecular' };
    return {
      id: 's4b-strike-why',
      title: 'Why Solids Bend or Shatter',
      briefing: {
        speaker: SPEAKER,
        body: 'The same four particle structures explain how each solid reacts to a hammer and heat. Match each animated explanation to its solid type.',
        parts: [
          {
            title: 'Beyond Conductivity',
            body: 'Stage 6 used free charges to separate the four solid types by conductivity. Notice that molecular and covalent network solids both failed to conduct.'
          },
          {
            title: 'Hammer and Heat',
            body: 'A hammer strike and a heater separate them by showing what happens when layers shift or melt. Match each particle picture to its solid type.'
          }
        ]
      },
      prompt: 'Match each particle-level explanation to the solid type whose hammer and melting behavior it explains.',
      widget,
      table: matterTable({ bounds: { w: 150, h: 86 }, pieces: cards, fixtures: [], zones: { trays: tRow } }),
      hints: [
        'Drag each explanation card into the matching solid type tray.',
        'Compare what breaks or slides when you hit or heat each solid.',
        'Stronger bonds throughout a 3D network give the highest melting points; weak attractions between separate molecules give the lowest.'
      ],
      check(state) {
        const t = state.table;
        if (Object.keys(want).some(id => !t.zones.trays[whereIs(t, id)])) return { ok: false, notYet: true, msg: 'Place all four explanation cards in trays.' };
        const bad = Object.keys(want).find(id => whereIs(t, id) !== want[id]);
        if (!bad) return { ok: true };
        return { ok: false, msg: `Check what particles are described in "${t.pieces[bad].label}" and match them to the solid type with those particles.` };
      },
      reward: {
        log: 'Particle bonding explains why each solid type bends, shatters, or melts where it does.',
        title: 'Four Solid Types',
        body: 'Metals flatten as layers slide in free electrons, while ionic solids shatter when like charges align. Network solids melt highest via 3D covalent bonds; molecular solids melt lowest via weak intermolecular forces.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const tester = solidTestFixture('tester', TESTER_AT, {});
    return {
      id: 's4-sealed',
      title: 'Four Sealed Solids',
      briefing: {
        speaker: 'Vess',
        body: 'Now put Stages 6 and 7 to work. Test each unknown solid with Melt, Strike, and Current in the tester to identify all four solid types.'
      },
      prompt: 'What kind of solid is each sealed sample?',
      widget,
      table: benchTable(S4, tester, [['metallic', 'Metallic'], ['ionic', 'Ionic'], ['network', 'Network'], ['molecular', 'Molecular']], CARD_AT_STD4, { w: 134, h: 76 }),
      hints: [
        'Drag a sample into the tester, pick Melt, Strike, or Current on the Mode dial, and press "Test".',
        'Compare the stiffness graph, the 3D hammer result, and whether each sample conducts electricity cold or molten.',
        'Use the hammer, heater, and conductivity test together: no single test separates all four kinds.'
      ],
      check: fileCheck(S4, recordSay, t => S4.map(s => t.pieces[s.id]).find(p => !p.props.melt && !p.props.strike && !p.props.cur)),
      reward: {
        log: 'Each kind of solid left its own record.',
        title: 'Four Records',
        body: 'Metals flatten and conduct when solid, while ionic solids shatter and conduct only when molten. Network solids shatter, never conduct, and melt highest, whereas molecular solids crumble and melt low.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    const tester = solidTestFixture('tester', { x: 39, y: 23.5 }, { tests: ['melt'], view: 'trace', w: 74, title: 'Melt Tester' });
    const cardPos5 = [{ x: 88, y: 14 }, { x: 111, y: 14 }, { x: 134, y: 14 }, { x: 88, y: 36 }, { x: 111, y: 36 }];
    const cards5 = S5.map((s, i) => solidCard(s.id, s.solid, s.label ?? s.id, cardPos5[i], {
      props: {
        solid: s.solid,
        strike: SOLIDS[s.solid].strike,
        cur: currentReading(SOLIDS[s.solid], { T0: 0, maxT: 2000 })
      }
    }));
    return {
      id: 's5-sealed',
      title: 'Five Sealed Solids',
      briefing: {
        speaker: SPEAKER,
        body: 'These five unknowns already show hammer and conductivity results on their cards. One is soda-lime window glass (which holds sodium and calcium ions, so it conducts when molten); heat look-alikes in the tester to compare their stiffness graphs.'
      },
      prompt: 'What kind of solid is each of X1 to X5?',
      widget,
      table: matterTable({
        bounds: { w: 146, h: 78 },
        recorder: { at: { x: 143.4, y: 2.4 }, size: { w: 5, h: 3.4 } },
        pieces: cards5,
        fixtures: [tester.fixture],
        zones: { slots: [tester.slot], trays: trayRow([['metallic', 'Metallic'], ['ionic', 'Ionic'], ['network', 'Network'], ['molecular', 'Molecular'], ['amorphous', 'Amorphous (glass)']], 146, 64) }
      }),
      hints: [
        'Read the hammer and conductivity records on each card, then heat the look-alike samples in the tester.',
        'Two solids (X1 and X5) agree on the card records, so compare their stiffness graphs.',
        'A graph that drops at one sharp temperature is crystalline; one that softens over a range is amorphous.'
      ],
      check: fileCheck(S5, recordSay, t => ['x1', 'x5'].map(id => t.pieces[id]).find(p => !p.props.melt)),
      reward: {
        log: 'X1 (soda-lime glass) matched the ionic solid in every test except its melt trace.',
        title: 'The Whole Record',
        body: 'X1 (soda-lime glass) and X5 (ionic) both shattered and conducted only when molten. Their stiffness graphs told them apart: X1 softened over a range, proving it is amorphous.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 10 */
  (() => {
    const tester = solidTestFixture('tester', TESTER_AT, { tests: ['melt', 'strike'], view: 'trace', w: 68, maxT: 500, title: 'Chain Tester', hideFooter: true });
    const polySay = (card, tray) => `${cap(card.label)} melted at ${meltText(card.props.melt)} and ${card.props.strike} under the hammer, which does not match "${tray}".`;
    return {
      id: 's6-polymers',
      title: 'Separate vs. Cross-Linked Chains',
      briefing: {
        speaker: SPEAKER,
        see: 'cross-linked',
        body: 'A polymer is a very long molecule made of repeating units linked into a chain. Some polymers have separate chains; others have bonds called cross-links tying neighboring chains into one network.',
        parts: [
          {
            title: 'From Small Molecules to Chains',
            body: 'So far you have compared separate small molecules with giant bonded networks. Polymers sit between those two extremes: very long molecules made of repeating units linked into a chain.'
          },
          {
            title: 'Separate vs. Cross-Linked Chains',
            see: 'cross-linked',
            body: 'In some polymers, separate chains are held together only by intermolecular attractions. In others, covalent bonds called cross-links tie neighboring chains into one rigid network.'
          }
        ]
      },
      prompt: 'Which samples are separate chains or separate molecules, and which are cross-linked chains?',
      widget,
      table: benchTable(S6, tester, [['chains', 'Separate chains'], ['crosslink', 'Cross-linked chains']], CARD_AT_3, { showStruct: true, w: 128, h: 76 }),
      hints: [
        'Heat and strike each sample in the tester, then sort them into trays.',
        'Compare whether each sample softens and flattens or stays rigid and shatters.',
        'Ask what heat can do to chains held only by attractions, and what it cannot do to chains tied by bonds.'
      ],
      check: fileCheck(S6, polySay, t => S6.map(s => t.pieces[s.id]).find(p => !p.props.melt && !p.props.strike)),
      reward: {
        log: 'Separate chains softened and bent; cross-linked chains stayed rigid.',
        title: 'Chain Structure and Strength',
        body: 'Separate molecules and separate chains are held only by intermolecular attractions, so they soften when heated. Cross-linked chains are tied by bonds into one network, so they cannot slide apart and stay rigid.'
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
      body: 'Crystal ice melts at one sharp temperature, whereas amorphous glass softens over a range. Particle structure also explains conductivity, bending or shattering, and how polymer chains behave: metals carry free electrons, ionic solids free ions when molten, network solids share 3D bonds, and molecular solids hold whole molecules.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = n => ({ setDial: { fixture: 'tester', dial: 'test', value: n } });
const RUN = { run: 'tester' };

/** Seat a sample, run `steps` (a list of dial settings, or none for a single test) and file it. */
const file = (s, tray, dials = [null]) => [
  put(s.id, SLOT), ...dials.flatMap(d => (d == null ? [RUN] : [dial(d), RUN])), put(s.id, `tray:${tray ?? s.tray}`)
];
const fileAll = (items, dials, override = {}) => items.flatMap(s => file(s, override[s.id], dials));

export const SOLUTIONS = [
  fileAll(S1),
  [put('differ', 'slot:guess')],
  fileAll(S3),
  [put('same', 'slot:why')],
  [put('ice', 'slot:cell.well'), { run: 'cell' }, put('water', 'slot:cell.well'), { run: 'cell' }, put('pb', 'tray:ice'), put('pa', 'tray:water')],
  [put('metal', 'tray:both'), put('ionic', 'tray:molten'), put('molnet', 'tray:neither')],
  [put('metal', 'tray:metallic'), put('ionic', 'tray:ionic'), put('network', 'tray:network'), put('molecular', 'tray:molecular')],
  fileAll(S4, [1, 2, 3]),
  fileAll(S5),
  fileAll(S6, [1, 2])
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  fileAll(S1, [null], { gallium: 'grips' }),
  [],
  fileAll(S3, [null], { silica: 'one' }),
  [put('atoms', 'slot:why')],
  [put('ice', 'slot:cell.well'), { run: 'cell' }, put('water', 'slot:cell.well'), { run: 'cell' }, put('pa', 'tray:ice'), put('pb', 'tray:water')],
  [put('metal', 'tray:molten'), put('ionic', 'tray:both'), put('molnet', 'tray:neither')],
  [put('metal', 'tray:ionic'), put('ionic', 'tray:metallic'), put('network', 'tray:network'), put('molecular', 'tray:molecular')],
  fileAll(S4, [1, 2, 3], { x1: 'ionic', x4: 'network' }),
  fileAll(S5, [null], { x1: 'ionic', x5: 'amorphous' }),
  fileAll(S6, [1, 2], { polyethylene: 'crosslink' })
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
export const CHECKS = { S1, S3, S4, S5, S6, SOLIDS };

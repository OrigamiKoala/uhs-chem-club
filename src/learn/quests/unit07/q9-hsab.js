/**
 * Unit 7 · Bench 9 — Hard and Soft (q9-hsab)
 *
 * The refining vat, on the pot kit (`table/kits/pot-hsab.js`):
 *   - The Cloud probe (`hsabprobe`): tests whether an ion's electron cloud keeps its shape or pulls out of shape.
 *   - The Reaction Wells (`hsabwells`): tests precipitation and solubility of hard vs soft ion pairs.
 *   - The Bond Viewer (`hsabbond`): shows attraction between opposite charges vs sharing electrons where clouds overlap.
 *
 * Six stages:
 *   1  test four ions in the probe; sort into hard and soft                       -> electron cloud, hard ion, soft ion
 *   2  test Ca2+ and Ag+ with F- and I-; observe which pairs form solids
 *   3  particle diagrams of CaF2 vs AgI: match what holds each solid together
 *   4  PREDICT: which ions will sulfide (S2-) form a solid with?
 *   5  TEST: mix silver and calcium with sulfide; collect the solid that forms
 *   6  test Pb2+ and Mg2+ with fluoride and sulfide; choose the selective reagent
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable, plaqueFixture } from '../../table/kits/pot.js';
import {
  probeFixture, wellsFixture, bondViewerFixture, hsabIon, hsabCard, hsabChip, wellsRead
} from '../../table/kits/pot-hsab.js';
import { HSAB_DATA } from '../../engine/reactdata-hsab.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\belectron clouds?\b/i, introducedAt: 1 },
  { term: /\bhard ions?\b/i, introducedAt: 1 },
  { term: /\bsoft ions?\b/i, introducedAt: 1 }
];

export const BUILDS_ON = ['unit07/q5-ionic'];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit07/q9-hsab';

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, w, h, rec) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec || { x: w - 3, y: 2.5 }, size: { w: 5, h: 3.4 } } });
const live = p => !p.hidden;
const seatedInSlot = (t, slot) => Object.values(t.pieces || {}).find(p => live(p) && p.zone === `slot:${slot}`) || null;
const inTray = (t, tray) => Object.values(t.pieces || {}).filter(p => live(p) && p.zone === `tray:${tray}`);
const trayAt = (id, label, at, size) => ({ id, label, at, size, cell: size.cell || 14, cellH: size.cellH || 14 });

/* ------------------------------------------------------------------
   THE SIX STAGES
   ------------------------------------------------------------------ */

export const STAGES = [
  /* -------------------------------------------------------------- 1 */
  (() => {
    const p = probeFixture('probe', { x: 60, y: 22 }, { w: 48, h: 32 });
    return {
      id: 's1-probe',
      title: 'Hard and Soft',
      briefing: {
        speaker: SPEAKER,
        see: 'hard-soft',
        body: 'A hard ion is small and holds its electron cloud tightly. A soft ion is large with a loose electron cloud that stretches easily near another charge.',
        parts: [
          {
            title: 'Why Solubility Rules Happen',
            see: 'hard-soft',
            body: 'In Bench 4, solubility rules told you which ion pairs form solids and which stay dissolved. Looking at an ion\'s electron cloud helps explain why.'
          },
          {
            title: 'Hard vs. Soft Ions',
            body: 'A hard ion is small and holds its electron cloud tightly, so it barely stretches near another charge. A soft ion is large, with a loose cloud that stretches easily.'
          }
        ]
      },
      prompt: 'Which of these ions are hard and which are soft?',
      widget,
      hints: [
        'Watch the electron cloud inside the probe when you test each ion.',
        'Look at whether the electron cloud keeps its round shape or stretches toward the plate.',
        'Compare each ion\'s cloud in the probe with the two tray descriptions.'
      ],
      reward: {
        log: 'Small ions keep their shape; large ions pull out of shape.',
        title: 'Hard and Soft Ions',
        body: 'An ion whose electron cloud keeps its shape is a hard ion; one whose cloud stretches out of shape is a soft ion. Small ions hold electrons tightly and are usually hard, while large ions are usually soft.'
      },
      table: tbl({
        fixtures: [p.fixture],
        pieces: [
          hsabIon('ca', 'Ca', { x: 30, y: 54 }),
          hsabIon('ag', 'Ag', { x: 50, y: 54 }),
          hsabIon('f', 'F', { x: 70, y: 54 }),
          hsabIon('i', 'I', { x: 90, y: 54 })
        ],
        zones: {
          slots: p.slots,
          trays: [
            trayAt('hard', 'Hard: keeps its shape', { x: 17, y: 22 }, { w: 28, h: 32 }),
            trayAt('soft', 'Soft: pulls out of shape', { x: 101, y: 22 }, { w: 28, h: 32 })
          ]
        }
      }, 122, 66, { x: 119, y: 63.5 }),
      check(state) {
        const t = state.table;
        const hard = inTray(t, 'hard').map(p => p.props.ion);
        const soft = inTray(t, 'soft').map(p => p.props.ion);
        const total = hard.length + soft.length;
        if (total === 0) return { ok: false, notYet: true, msg: 'Test the ions in the probe and place them in the trays.' };
        if (total < 4) return { ok: false, notYet: true, msg: 'Four ions need to be placed in the trays.' };
        const tested = ion => t.recorder.rows.some(r => r.label === `probe|${ion}`);

        const badHard = hard.find(id => id === 'Ag' || id === 'I');
        if (badHard) {
          if (!tested(badHard)) return { ok: false, msg: 'Test each ion in the cloud probe before sorting it.' };
          return { ok: false, msg: `In the probe, ${badHard === 'Ag' ? '$\\ce{Ag+}$' : '$\\ce{I-}$'} stretched out of shape under the electric field.` };
        }
        const badSoft = soft.find(id => id === 'Ca' || id === 'F');
        if (badSoft) {
          if (!tested(badSoft)) return { ok: false, msg: 'Test each ion in the cloud probe before sorting it.' };
          return { ok: false, msg: `In the probe, ${badSoft === 'Ca' ? '$\\ce{Ca^{2+}}$' : '$\\ce{F-}$'} kept its round shape under the electric field.` };
        }
        const untested = ['Ca', 'Ag', 'F', 'I'].find(id => !tested(id));
        if (untested) return { ok: false, notYet: true, msg: 'Test every ion in the cloud probe before submitting.' };
        return { ok: true };
      }
    };
  })(),

  /* -------------------------------------------------------------- 2 */
  (() => {
    const w = wellsFixture('wells', { x: 64, y: 25 }, {
      w: 54, label: 'Test Wells',
      cat1: 'Ca', cat2: 'Ag', reagents: ['F', 'I'],
      dials: { reagent: { min: 1, max: 2, step: 1, value: 1, label: 'Reagent', labels: ['Fluoride (F⁻)', 'Iodide (I⁻)'] } }
    });
    return {
      id: 's2-pairs',
      title: 'Which Pairs Make a Solid',
      briefing: {
        speaker: SPEAKER,
        body: 'In Stage 1, $\\ce{Ca^{2+}}$ and $\\ce{F-}$ were hard ions, while $\\ce{Ag+}$ and $\\ce{I-}$ were soft. Mix all four pairings in the wells to see which ones form solids.'
      },
      prompt: 'Which pairs of ions form a solid?',
      widget,
      hints: [
        'Watch which well forms a solid precipitate with fluoride and which with iodide.',
        'Compare which wells turn cloudy with fluoride versus iodide.',
        'Compare each pair that formed a solid with what Stage 1 showed about its two ions.'
      ],
      reward: {
        log: 'Hard paired with hard and soft with soft formed solids.',
        title: 'Hard-Hard and Soft-Soft Pairs',
        body: 'Hard $\\ce{Ca^{2+}}$ paired with hard $\\ce{F-}$ to form a solid, and soft $\\ce{Ag+}$ paired with soft $\\ce{I-}$ to form a solid. The mismatched pairs stayed dissolved.'
      },
      table: tbl({
        fixtures: [w.fixture],
        pieces: [
          hsabCard('pair_caf', '$\\ce{Ca^{2+}}$ with $\\ce{F-}$', { x: 22, y: 60 }, { cat: 'Ca', an: 'F' }),
          hsabCard('pair_cai', '$\\ce{Ca^{2+}}$ with $\\ce{I-}$', { x: 50, y: 60 }, { cat: 'Ca', an: 'I' }),
          hsabCard('pair_agf', '$\\ce{Ag+}$ with $\\ce{F-}$', { x: 78, y: 60 }, { cat: 'Ag', an: 'F' }),
          hsabCard('pair_agi', '$\\ce{Ag+}$ with $\\ce{I-}$', { x: 106, y: 60 }, { cat: 'Ag', an: 'I' })
        ],
        zones: {
          slots: w.slots,
          trays: [
            trayAt('solid', 'Forms solid precipitate', { x: 17, y: 26 }, { w: 28, h: 38 }),
            trayAt('dissolved', 'Stays in water (aq)', { x: 108, y: 26 }, { w: 28, h: 38 })
          ]
        }
      }, 126, 70, { x: 123, y: 67.5 }),
      check(state) {
        const t = state.table;
        const solid = inTray(t, 'solid').map(p => p.id);
        const dissolved = inTray(t, 'dissolved').map(p => p.id);
        const total = solid.length + dissolved.length;
        if (total === 0) return { ok: false, notYet: true, msg: 'Test the reactions and sort the pair cards.' };
        if (total < 4) return { ok: false, notYet: true, msg: 'Four pair cards need to be sorted into the trays.' };
        const mixed = r => t.recorder.rows.some(row => row.label === `wells|Ca|Ag|${r}`);

        if (solid.includes('pair_cai')) return { ok: false, msg: mixed('I') ? 'In the iodide well, $\\ce{Ca^{2+}}$ stayed clear and dissolved.' : 'Mix iodide ($\\ce{I-}$) in the wells first to check $\\ce{Ca^{2+}}$ with $\\ce{I-}$.' };
        if (solid.includes('pair_agf')) return { ok: false, msg: mixed('F') ? 'In the fluoride well, $\\ce{Ag+}$ stayed clear and dissolved.' : 'Mix fluoride ($\\ce{F-}$) in the wells first to check $\\ce{Ag+}$ with $\\ce{F-}$.' };
        if (dissolved.includes('pair_caf')) return { ok: false, msg: mixed('F') ? 'In the fluoride well, $\\ce{Ca^{2+}}$ formed a solid precipitate.' : 'Mix fluoride ($\\ce{F-}$) in the wells first to check $\\ce{Ca^{2+}}$ with $\\ce{F-}$.' };
        if (dissolved.includes('pair_agi')) return { ok: false, msg: mixed('I') ? 'In the iodide well, $\\ce{Ag+}$ formed a solid precipitate.' : 'Mix iodide ($\\ce{I-}$) in the wells first to check $\\ce{Ag+}$ with $\\ce{I-}$.' };
        if (!mixed('F') || !mixed('I')) return { ok: false, notYet: true, msg: 'Mix both fluoride and iodide in the wells before submitting.' };

        return { ok: true };
      }
    };
  })(),

  /* -------------------------------------------------------------- 3 */
  (() => {
    const b = bondViewerFixture('bonds', { x: 50, y: 21 }, { w: 84, h: 36 });
    return {
      id: 's3-bonds',
      title: 'What Holds Each Solid',
      briefing: {
        speaker: SPEAKER,
        body: 'Hard-hard and soft-soft pairs formed solids while mismatched pairs stayed dissolved. Compare how the electron clouds behave inside each solid.',
        parts: [
          {
            title: 'Why Like Pairs With Like',
            body: 'In Stage 2, hard $\\ce{Ca^{2+}}$ paired with hard $\\ce{F-}$, and soft $\\ce{Ag+}$ paired with soft $\\ce{I-}$. Mismatched pairs stayed dissolved.'
          },
          {
            title: 'Separate vs. Overlapping Clouds',
            body: 'Separate round ions pull together through opposite-charge attraction, while overlapping clouds also share electrons. Compare the two diagrams to see which matches each solid.'
          }
        ]
      },
      prompt: 'What holds the ions together in solid calcium fluoride ($\\ce{CaF2}$) and solid silver iodide ($\\ce{AgI}$)?',
      widget,
      hints: [
        'Compare the electron clouds of $\\ce{Ca^{2+}}$/$\\ce{F-}$ with those of $\\ce{Ag+}$/$\\ce{I-}$.',
        'Check whether the clouds stay as separate spheres or overlap between the nuclei.',
        'Match each solid to electrical attraction alone versus attraction with shared overlapping clouds.'
      ],
      reward: {
        log: 'Hard ions attract as separate charges; soft ions also share overlapping clouds.',
        title: 'What Holds Each Solid',
        body: 'Hard ions ($\\ce{Ca^{2+}}$ and $\\ce{F-}$) stay as separate charged spheres held by electrical attraction. Soft ions ($\\ce{Ag+}$ and $\\ce{I-}$) are held by attraction plus electron sharing where their soft clouds overlap.'
      },
      table: tbl({
        layout: 'as-drawn',
        fixtures: [b.fixture],
        pieces: [
          hsabChip('chip_ionic', 'Attraction between opposite charges', { x: 26, y: 50 }, { type: 'ionic' }),
          hsabChip('chip_covalent', 'Attraction with shared overlapping clouds', { x: 74, y: 50 }, { type: 'covalent' })
        ],
        zones: {
          slots: b.slots
        }
      }, 100, 60),
      check(state) {
        const t = state.table;
        const s1 = seatedInSlot(t, 'bonds.1');
        const s2 = seatedInSlot(t, 'bonds.2');
        if (!s1 && !s2) return { ok: false, notYet: true, msg: 'Place the cards in the sockets under each diagram.' };
        if (!s1 || !s2) return { ok: false, notYet: true, msg: 'Both sockets need a card.' };

        if (s1.props.type !== 'ionic') {
          return { ok: false, msg: '$\\ce{Ca^{2+}}$ and $\\ce{F-}$ stay as separate charged spheres that attract.' };
        }
        if (s2.props.type !== 'covalent') {
          return { ok: false, msg: '$\\ce{Ag+}$ and $\\ce{I-}$ clouds stretch toward each other and share electrons.' };
        }
        return { ok: true };
      }
    };
  })(),

  /* -------------------------------------------------------------- 4 (PREDICT) */
  {
    id: 's4-predict',
    title: 'Sulfide',
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Sulfide ($\\ce{S^{2-}}$) is a large negative ion. Use the hard-soft pattern from Stages 1 to 3 to predict which metal ion it will form a solid with.',
      parts: [
        {
          title: 'A New Negative Ion',
          body: 'So far, hard $\\ce{F-}$ matched hard $\\ce{Ca^{2+}}$, and soft $\\ce{I-}$ matched soft $\\ce{Ag+}$. Now consider a new ion, sulfide ($\\ce{S^{2-}}$).'
        },
        {
          title: 'Make Your Prediction',
          body: 'Sulfide is a large ion whose electron cloud stretches easily. Predict whether it will form a solid with $\\ce{Ag+}$, $\\ce{Ca^{2+}}$, both, or neither.'
        }
      ]
    },
    prompt: 'Predict: Which ions do you expect sulfide to form a solid with ($\\ce{Ag+}$, $\\ce{Ca^{2+}}$, both, or neither)?',
    widget,
    hints: [
      'Compare sulfide\'s large size with the ions you tested in Stages 1 and 2.',
      'Think about how sulfide might behave with $\\ce{Ag+}$ and with $\\ce{Ca^{2+}}$.',
      'Place the prediction you expect in the tray, then test it in the wells next.'
    ],
    reward: {
      log: 'Prediction locked in.',
      title: 'Now Test It',
      body: 'Next, mix $\\ce{Ag+}$ and $\\ce{Ca^{2+}}$ with sulfide in the wells to test your prediction.'
    },
    table: tbl({
      layout: 'as-drawn',
      fixtures: [
        plaqueFixture('plk', 'Sulfide', { x: 55, y: 11 }, [
          'Sulfide ($\\ce{S^{2-}}$) is a large ion.'
        ], { w: 76 })
      ],
      pieces: [
        hsabCard('g_ag', 'Only $\\ce{Ag+}$', { x: 16, y: 51 }, { guess: 'ag' }),
        hsabCard('g_ca', 'Only $\\ce{Ca^{2+}}$', { x: 42, y: 51 }, { guess: 'ca' }),
        hsabCard('g_both', 'Both', { x: 68, y: 51 }, { guess: 'both' }),
        hsabCard('g_neither', 'Neither', { x: 94, y: 51 }, { guess: 'neither' })
      ],
      zones: {
        trays: [
          { ...trayAt('choice', 'Your Prediction', { x: 55, y: 31 }, { w: 56, h: 12 }), single: true }
        ]
      }
    }, 110, 62),
    onClear(state) {
      const card = inTray(state.table, 'choice')[0];
      if (card) remember(QUEST_KEY, card.props.guess);
    },
    check(state) {
      const picked = inTray(state.table, 'choice');
      if (!picked.length) return { ok: false, notYet: true, msg: 'Place your prediction card in the tray.' };
      return { ok: true };
    }
  },

  /* -------------------------------------------------------------- 5 */
  (() => {
    const w = wellsFixture('wells', { x: 33, y: 22 }, {
      w: 58, h: 36, label: 'Sulfide Reaction Wells',
      cat1: 'Ag', cat2: 'Ca', reagent: 'S'
    });
    return {
      id: 's5-test-sulfide',
      title: 'Test With Sulfide',
      briefing: {
        speaker: SPEAKER,
        body: 'Now test your prediction by mixing sulfide with the $\\ce{Ag+}$ and $\\ce{Ca^{2+}}$ solutions in the wells, then collect the solid that forms.'
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        const labels = { ag: 'only $\\ce{Ag+}$', ca: 'only $\\ce{Ca^{2+}}$', both: 'both $\\ce{Ag+}$ and $\\ce{Ca^{2+}}$', neither: 'neither ion' };
        const pre = g && labels[g] ? `You predicted ${labels[g]}. ` : '';
        return `${pre}Which solid forms when sulfide meets these ions?`;
      },
      widget,
      hints: [
        'Compare what happens in the $\\ce{Ag+}$ well and the $\\ce{Ca^{2+}}$ well after mixing with sulfide.',
        'Compare what settles in the silver well with what stays clear in the calcium well.',
        'Use what Stage 1 showed about each ion\'s cloud to explain which well turned cloudy.'
      ],
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g ? (g === 'ag' ? 'The wells matched your prediction. ' : 'The wells disagreed with your prediction. ') : '';
        return {
          log: 'Soft $\\ce{Ag+}$ formed black $\\ce{Ag2S}$ with soft $\\ce{S^{2-}}$.',
          title: 'Sulfide Test Result',
          body: `${verdict}Soft $\\ce{Ag+}$ formed black $\\ce{Ag2S}$ with soft $\\ce{S^{2-}}$, while hard $\\ce{Ca^{2+}}$ stayed dissolved.`
        };
      },
      table: tbl({
        layout: 'as-drawn',
        fixtures: [w.fixture],
        pieces: [
          hsabChip('chip_ag2s', '$\\ce{Ag2S(s)}$', { x: 30, y: 52 }, { formula: 'Ag2S' }),
          hsabChip('chip_cas', '$\\ce{CaS(s)}$', { x: 74, y: 52 }, { formula: 'CaS' })
        ],
        zones: {
          slots: w.slots,
          trays: [
            { ...trayAt('collector', 'Precipitated solid', { x: 84, y: 24 }, { w: 36, h: 32 }), single: true }
          ]
        }
      }, 106, 62, { x: 103, y: 59.5 }),
      check(state) {
        const t = state.table;
        const r = wellsRead(state, 'wells');
        const inBox = inTray(t, 'collector');
        if (!inBox.length) return { ok: false, notYet: true, msg: 'Press "Mix" on the wells and collect the precipitate.' };
        if (!r.ran) return { ok: false, notYet: true, msg: 'Press "Mix" to see which mixture forms a solid.' };

        if (inBox.some(p => p.props.formula === 'CaS')) {
          return { ok: false, msg: 'In the well, calcium sulfide remains dissolved in water.' };
        }
        if (inBox.every(p => p.props.formula === 'Ag2S')) return { ok: true };
        return { ok: false, msg: 'Collect the black silver sulfide precipitate.' };
      }
    };
  })(),

  /* -------------------------------------------------------------- 6 */
  (() => {
    const w = wellsFixture('wells', { x: 33, y: 25 }, {
      w: 58, label: 'Wastewater Wells',
      cat1: 'Pb2', cat2: 'Mg', reagents: ['F', 'S'],
      dials: { reagent: { min: 1, max: 2, step: 1, value: 1, label: 'Reagent', labels: ['Fluoride (F⁻)', 'Sulfide (S²⁻)'] } }
    });
    return {
      id: 's6-selective',
      title: 'Take Out the Lead',
      briefing: {
        speaker: SPEAKER,
        title: 'Separating Two Ions',
        body: 'The wastewater tank holds soft $\\ce{Pb^{2+}}$ and hard $\\ce{Mg^{2+}}$. Test both reagents to find which removes only the lead.',
        parts: [
          {
            title: 'Back to the Wastewater Tank',
            body: 'The foundry tank holds two dissolved metals mixed together: large soft lead ($\\ce{Pb^{2+}}$) and small hard magnesium ($\\ce{Mg^{2+}}$).'
          },
          {
            title: 'Pick One Out',
            body: 'Test both hard fluoride ($\\ce{F-}$) and soft sulfide ($\\ce{S^{2-}}$) in the wells. Find which reagent turns only the lead into a solid while keeping magnesium dissolved.'
          }
        ]
      },
      prompt: 'Which reagent removes the lead from the water and leaves the magnesium dissolved?',
      widget,
      hints: [
        'Compare what happens in both wells with fluoride versus sulfide.',
        'Look for the reagent that forms a solid in the $\\ce{Pb^{2+}}$ well while keeping the $\\ce{Mg^{2+}}$ well clear.',
        'Pick the reagent that precipitates only $\\ce{Pb^{2+}}$ and leaves $\\ce{Mg^{2+}}$ dissolved.'
      ],
      reward: {
        log: 'Soft sulfide removed $\\ce{Pb^{2+}}$ and left hard $\\ce{Mg^{2+}}$ dissolved.',
        title: 'Separating Metals',
        body: 'Soft sulfide precipitated soft $\\ce{Pb^{2+}}$ while leaving hard $\\ce{Mg^{2+}}$ dissolved. Hard-soft pairing is a useful guide, though it has exceptions.'
      },
      table: tbl({
        layout: 'as-drawn',
        fixtures: [w.fixture],
        pieces: [
          hsabCard('card_fluoride', 'Sodium fluoride ($\\ce{F-}$)', { x: 30, y: 58 }, { reagent: 'F' }),
          hsabCard('card_sulfide', 'Sodium sulfide ($\\ce{S^{2-}}$)', { x: 74, y: 58 }, { reagent: 'S' })
        ],
        zones: {
          slots: w.slots,
          trays: [
            { ...trayAt('reagent_choice', 'Selected Reagent', { x: 84, y: 27 }, { w: 36, h: 38 }), single: true }
          ]
        }
      }, 106, 66, { x: 103, y: 63.5 }),
      check(state) {
        const t = state.table;
        const r = wellsRead(state, 'wells');
        const picked = inTray(t, 'reagent_choice');
        if (!picked.length) return { ok: false, notYet: true, msg: 'Test the reagents in the wells and place your choice in the tray.' };
        if (!r.ran) return { ok: false, notYet: true, msg: 'Press "Mix" on the wells first.' };

        const choice = picked[0].props.reagent;
        if (choice === 'F') {
          return { ok: false, msg: 'In the wells, fluoride forms a solid with both $\\ce{Pb^{2+}}$ and $\\ce{Mg^{2+}}$, so it does not separate the lead from the magnesium.' };
        }
        return { ok: true };
      }
    };
  })()
];

/* ------------------------------------------------------------------
   RUNNER & STATE
   ------------------------------------------------------------------ */

export function stateFor(stageIndex, script) {
  const st = STAGES[stageIndex];
  if (!st) throw new Error(`unit07/q9-hsab: no stage ${stageIndex}`);
  return stateFromScript(st, script || []);
}

function blankState() { return {}; }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor, room: ROOM,
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const DEBRIEF = {
  title: 'Hard and Soft',
  lines: [
    'Small ions hold tight electron clouds and are hard; large ions whose clouds pull out of shape are soft.',
    'Hard ions pair with hard ions and soft with soft, which helps predict which solids form.',
    'Soft sulfide precipitates soft $\\ce{Pb^{2+}}$ from water while leaving hard $\\ce{Mg^{2+}}$ dissolved.'
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS & MISSES FOR VERIFICATION
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const run = id => ({ run: id });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });

export const SOLUTIONS = [
  [
    put('ca', 'slot:probe.in'), run('probe'), put('ca', 'tray:hard'),
    put('f', 'slot:probe.in'), run('probe'), put('f', 'tray:hard'),
    put('ag', 'slot:probe.in'), run('probe'), put('ag', 'tray:soft'),
    put('i', 'slot:probe.in'), run('probe'), put('i', 'tray:soft')
  ],
  [
    run('wells'),
    dial('wells', 'reagent', 2),
    run('wells'),
    put('pair_caf', 'tray:solid'),
    put('pair_agi', 'tray:solid'),
    put('pair_cai', 'tray:dissolved'),
    put('pair_agf', 'tray:dissolved')
  ],
  [put('chip_ionic', 'slot:bonds.1'), put('chip_covalent', 'slot:bonds.2')],
  [put('g_ag', 'tray:choice')],
  [run('wells'), put('chip_ag2s', 'tray:collector')],
  [dial('wells', 'reagent', 2), run('wells'), put('card_sulfide', 'tray:reagent_choice')]
];

export const MISSES = [
  [put('ag', 'slot:probe.in'), run('probe'), put('ag', 'tray:hard'), put('ca', 'tray:hard'), put('f', 'tray:soft'), put('i', 'tray:soft')],
  [dial('wells', 'reagent', 2), run('wells'), put('pair_cai', 'tray:solid'), put('pair_caf', 'tray:solid'), put('pair_agi', 'tray:dissolved'), put('pair_agf', 'tray:dissolved')],
  [put('chip_covalent', 'slot:bonds.1'), put('chip_ionic', 'slot:bonds.2')],
  [],
  [run('wells'), put('chip_cas', 'tray:collector')],
  [run('wells'), put('card_fluoride', 'tray:reagent_choice')]
];

export const CHECKS = {
  HSAB_DATA,
  SOLUTIONS,
  MISSES
};

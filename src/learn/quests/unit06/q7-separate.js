/**
 * Unit 6 · Bench 7 — Pulling Apart (q7-separate)
 *
 * A distillery bay on the matter kit (`table/kits/matter.js`, with the bench's own instruments in `matter-strip.js`): a filter, a paper
 * strip, a still, a boiling flask and a plan board. Seven stages (CED 3.9) and ONE click: the belief that filtering separates any mixture.
 * Stage 1 asks what salty water leaves in the cup after the paper; stage 2 pours four mixtures through it and the dried drop of the cup
 * answers; the rest take the three ways round it (a strip, a still, a boil) and end on a sealed plan.
 *
 *   1  PREDICT: salty water through filter paper
 *   2  TEST: four mixtures poured, filed under filtering or boiling off                -> filtrate
 *   3  the black ink on the strip, the red spot's fraction of the wet edge, typed        -> chromatography, solvent front, Rf
 *   4  the same ink in a nonpolar liquid: the dyes in order of travel                    -> polarity read from a chromatogram
 *   5  three liquids in a still, ranked by when each comes over                           -> distillation
 *   7  a salted pot's boiling point, typed                                                -> boiling point elevation, colligative property
 *   8  sand, salt and water: lay steps on the plan board until each part is alone
 *
 * THE STRIP IS A SIMULATION and the bench says so. The still treats the liquids as an ideal mixture and says so. This quest pays no XP,
 * writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, molCard, fixed, whereIs, note, tag, mleadFixture } from '../../table/kits/matter.js';
import {
  stripFixture, filterFixture, stillFixture, boilerFixture, planFixture, inkCard, dyeCard, mixCard, soluteCard,
  stripRead, filterRead, stillRead, boilerRead, planRead, planSteps
} from '../../table/kits/matter-strip.js';
import {
  FRONT_CM, rfOf, spotCm, dyesByTravel, DYE_NAME, SOLVENT_LABEL, MIXTURES, methodFor, pourThrough, STILL_LIQUIDS, STILL_NAME,
  STILL_CUTS, comesOverOrder, richestCut, boilingRise, BOIL_AMOUNTS, KB_WATER
} from '../../engine/matterdata-strip.js';

export const meta = { stageCount: 9 };


export const VOCABULARY = [
  { term: /\bfiltrate\b/i, introducedAt: 2 },
  { term: /\bchromatograph/i, introducedAt: 3 },
  { term: /\bsolvent front\b/i, introducedAt: 3 },
  { term: /\bretention factor\b|\bRf\b/, introducedAt: 3 },
  { term: /\bdistill/i, introducedAt: 7 },
  { term: /\bboiling point elevation\b/i, introducedAt: 8 },
  { term: /\bcolligative\b/i, introducedAt: 8 }
];

/** Polarity is Ligar's; the grips behind boiling points are this world's second bench. */
export const BUILDS_ON = ['unit03/q7-polarity', 'unit06/q2-grip'];

const SPEAKER = 'Vess';
/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit06/q7-separate';
const GUESS_LABEL = { clean: 'clean water in the beaker', same: 'the same salty water in the beaker', less: 'less salty water in the beaker' };

const MIXES = ['sand', 'sawdust', 'salt', 'dye'];
const TRAY_LABEL = { filter: 'Filter it', boil: 'Boil the water off' };
const RF_RED = rfOf('red', 'water');
const RF_TOL = 0.03;
const HEXANE_ORDER = dyesByTravel('hexane');
const WATER_ORDER = dyesByTravel('water');
const STILL_ORDER = comesOverOrder();
const RISE_ANSWER = boilingRise('CaCl2', 2, 1);
const RISE_TOL = 0.05;
const STEP_LABEL = { filter: 'Filter through paper', boil: 'Distill the water', strip: 'Paper chromatography' };

const joinWords = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
const cm1 = v => v.toFixed(1);

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Through the Paper',
    choice: { slot: 'guess', options: ['clean', 'same', 'less'] },
    // A PREDICT STAGE: the filter is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Bench 6 showed that dissolved salt breaks into separate tiny ions, unlike large grains of sand. Filter paper acts like a screen with microscopic pores, so predict what passes into the beaker.',
      parts: [
        {
          title: 'Separate Mixtures Without Reactions',
          body: 'Bench 6 mixed solutes into solvents to form solutions. Now we test how to separate mixtures back out without changing the substances themselves.'
        },
        {
          title: 'Make a Prediction',
          body: 'Filter paper acts like a screen with tiny holes that block large chunks. Predict whether dissolved salt stays trapped on the paper or passes through into the beaker.'
        }
      ]
    },
    prompt: 'Predict: If you filter salty water through filter paper into a clean beaker, what ends up in the beaker?',
    widget,
    table: matterTable({
      bounds: { w: 112, h: 74 },
      recorder: { at: { x: 109.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
      pieces: [
        note('clean', 'Clean water, with the salt left on the paper', { x: 28, y: 9 }),
        note('same', 'Salty water, just as salty as before', { x: 84, y: 9 }),
        note('less', 'Water that is less salty than before', { x: 28, y: 62 })
      ],
      fixtures: [mleadFixture('lead', { x: 56, y: 36 }, { scene: 'sieve', w: 64, h: 34, title: 'Watch first' })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 84, y: 61 }, size: { w: 40, h: 14 } }] }
    }),
    hints: [
      'Read all three predictions before you pick one.',
      'Think about what filter paper can trap and whether dissolved salt is small enough to pass through.',
      'Pick what you expect to find in the beaker after filtering.'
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
      body: 'Next, pass four mixtures through filter paper and watch what stays on the paper and what enters the receiving beaker.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const fil = filterFixture('filter', { x: 31, y: 29 });
    const at = [14, 36, 58, 80].map(x => ({ x, y: 62.5 }));
    const cards = MIXES.map((m, i) => mixCard(m, m, at[i]));
    const tray = (id, x) => ({ id, label: TRAY_LABEL[id], at: { x, y: 29 }, size: { w: 43, h: 46 }, cell: 21, cellH: 21, padY: 1.5 });
    return {
      id: 's2-filter',
      title: 'Four Mixtures',
      briefing: {
        speaker: SPEAKER,
        body: 'Test your prediction from Stage 1 by pouring all four mixtures through the filter paper. Watch what stays trapped on the paper and what enters the beaker.'
      },
      prompt: 'Which mixtures can be separated by filtering, and which need the water boiled off?',
      widget,
      table: matterTable({
        bounds: { w: 150, h: 72 },
        pieces: cards,
        fixtures: [fil.fixture],
        zones: { slots: [fil.slot], trays: [tray('filter', 82), tray('boil', 127)] }
      }),
      hints: [
        'Filter each mixture through the filter paper with "Filter", then sort each card into a tray.',
        'Watch whether grains stay trapped on the filter paper or pass right through into the receiving beaker.',
        'Put a mixture under "Filter it" when the paper traps the solid, and under "Boil the water off" when it passes into the beaker.'
      ],
      check(state) {
        const t = state.table;
        const placed = MIXES.map(m => whereIs(t, m));
        if (placed.some(w => !t.zones.trays[w])) return { ok: false, notYet: true, msg: 'Sort every mixture into a tray.' };
        const unpoured = MIXES.find(m => t.pieces[m].props.poured == null);
        if (unpoured) return { ok: false, msg: `Filter ${MIXTURES[unpoured].name} through the filter paper first.` };
        const wrong = MIXES.filter(m => whereIs(t, m) !== methodFor(m));
        if (!wrong.length) return { ok: true };
        const m = wrong[0];
        const res = pourThrough(m);
        const tray = TRAY_LABEL[whereIs(t, m)];
        return { ok: false, msg: res.onPaper
          ? `${MIXTURES[m].name} is in "${tray}", but the filter paper trapped its grains while clean water entered the receiving beaker.`
          : `${MIXTURES[m].name} is in "${tray}", but nothing stayed on the paper and it passed straight into the receiving beaker.` };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g === 'same'
          ? 'Your prediction was right: salt passed straight through into the beaker with the water (the filtrate). '
          : g && GUESS_LABEL[g]
            ? 'The test overturned your prediction: dissolved salt passed through the filter paper into the beaker with the water (the filtrate). '
            : 'The liquid that passes through filter paper is the filtrate. ';
        return {
          log: 'Salt and dye passed through the filter paper with the water.',
          title: 'The Filtrate',
          body: `${verdict}Filter paper traps large grains like sand and sawdust, while dissolved salt and dye pass through.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const strip = stripFixture('strip', { x: 32, y: 30 });
    return {
      id: 's3-rf',
      title: 'Black Ink',
      briefing: {
        speaker: SPEAKER,
        body: 'In chromatography, a liquid climbs paper and carries each dye a different distance. The retention factor $R_f$ is the dye\'s distance divided by the solvent front\'s distance from the start line.',
        parts: [
          {
            title: 'Separating Dissolved Dyes',
            body: 'Stage 2 showed that dissolved dyes pass straight through filter paper. In chromatography, a liquid climbs a paper strip and carries each dissolved dye a different distance.'
          },
          {
            title: 'The Retention Factor ($R_f$)',
            body: 'The wet edge of the climbing liquid is the solvent front. Measure both distances from the start line; dividing the dye\'s distance by the solvent front\'s gives its retention factor ($R_f = \\frac{d_{\\text{dye}}}{d_{\\text{front}}}$, from $0$ to $1$, measuring how little the paper holds it back).'
          }
        ],
        worked: {
          find: 'the $R_f$ of a green dye ($3.6\\text{ cm}$ dye, $8.0\\text{ cm}$ front)',
          key: [
            ['d_{\\text{dye}}', 'distance the dye climbed from the start line'],
            ['d_{\\text{front}}', 'distance the solvent front climbed']
          ],
          steps: [
            { tex: 'R_f = \\frac{d_{\\text{dye}}}{d_{\\text{front}}}', say: 'Measure both distances from the start line and divide the dye\'s distance by the front\'s.' },
            { tex: 'R_f = \\frac{\\hl{3.6\\text{ cm}}}{\\hl{8.0\\text{ cm}}} = \\hl{0.45}', say: 'Centimeters cancel, leaving a number between $0$ and $1$.' }
          ]
        }
      },
      prompt: 'What is the red dye\'s retention factor, $R_f$?',
      entry: { id: 'rf', label: '$R_f$ (0 to 1)', unit: '' },
      widget,
      table: matterTable({
        bounds: { w: 88, h: 60 },
        recorder: { at: { x: 85.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [inkCard('ink', { x: 74, y: 30 })],
        fixtures: [strip.fixture],
        zones: { slots: [strip.slot] }
      }),
      hints: [
        'Place the ink on the strip, press "Run Strip", and enter your answer below.',
        'Measure both the red dye band and the solvent front from the start line on the ruler.',
        'Compare how far the red dye band climbed as a fraction of how far the solvent front climbed.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'rf');
        if (!(v >= 0)) return { ok: false, notYet: true, msg: 'Enter your answer in the field at the bottom.' };
        if (Math.abs(v - RF_RED) <= RF_TOL) return { ok: true };
        const r = stripRead(t, 'strip');
        if (!r.item || r.ran.water == null) return { ok: false, msg: 'Run the paper strip first.' };
        if (v > 1) return { ok: false, msg: `${fixed(v, 2)} is greater than 1, meaning the dye climbed past the solvent front.` };
        return { ok: false, msg: v > RF_RED ? `${fixed(v, 2)} places the red band farther from the start line than the ruler shows.` : `${fixed(v, 2)} places the red band closer to the start line than the ruler shows.` };
      },
      reward: {
        log: 'Black ink split into three dyes, and the red dye climbed about half as far as the water.',
        title: 'Chromatography',
        body: 'Chromatography separates a mixture as a liquid climbs paper that holds each dye differently. A dye\'s retention factor ($R_f$) is its distance divided by the solvent front distance; black ink contains three dyes.',
        math: {
          find: 'the retention factor $R_f$ of the red dye in water',
          key: [
            ['d_{\\text{red}}', 'distance the red band climbed'],
            ['d_{\\text{front}}', 'distance the water front climbed']
          ],
          steps: [
            { tex: 'R_f = \\frac{d_{\\text{red}}}{d_{\\text{front}}}', say: 'Divide the red band\'s distance by the solvent front\'s distance.' },
            { tex: 'R_f = \\frac{\\hl{5.1\\text{ cm}}}{\\hl{10.0\\text{ cm}}} = \\hl{0.51}', say: 'The red dye climbed just over half as far as the water front.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const strip = stripFixture('strip', { x: 62, y: 30 }, { solvents: ['water', 'hexane'], polarNote: true });
    const dpos = [{ x: 26, y: 74 }, { x: 62, y: 74 }, { x: 98, y: 74 }];
    const cards = ['yellow', 'red', 'blue'].map((d, i) => dyeCard(d, d, dpos[i]));
    return {
      id: 's4-solvent',
      title: 'Another Liquid',
      briefing: {
        speaker: SPEAKER,
        body: 'Stage 3 ran black ink in polar water. Now switch to a much less polar blend of hexane and acetone (a liquid solvent) to test whether the dyes still travel in the same order.',
        parts: [
          {
            title: 'Changing the Moving Solvent',
            body: 'In Stage 3, polar water carried yellow, red, and blue dyes different distances. Hexane and acetone (a liquid solvent) form a blend that is much less polar than water.'
          },
          {
            title: 'Compare with Stage 3',
            body: 'Switch the Solvent dial to Hexane and acetone and press "Run Strip". Order the three dyes from least distance traveled to farthest on this new strip.'
          }
        ]
      },
      prompt: 'In hexane and acetone, order the three dyes from least distance traveled to farthest.',
      widget,
      table: matterTable({
        bounds: { w: 124, h: 86 },
        layout: 'as-drawn',
        recorder: { at: { x: 121.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [inkCard('ink', { ...strip.slot.at }, { ran: { water: FRONT_CM } }, { zone: `slot:${strip.slotId}` }), ...cards],
        fixtures: [strip.fixture],
        zones: {
          slots: [strip.slot],
          rail: { at: { x: 62, y: 74 }, size: { w: 114, h: 16 }, labelLift: 3.2, first: 'Traveled least', last: 'Traveled farthest', items: cards.map(c => c.id) }
        }
      }),
      hints: [
        'Set the "Solvent" dial to Hexane and acetone, press "Run Strip", then order the dyes on the rail.',
        'Compare where each colored band ends on the ruler with where it ended in water.',
        'Order the dyes by how far their bands traveled in hexane and acetone, closest to the start line first.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Place all 3 dyes on the rail.' };
        const r = stripRead(t, 'strip');
        if (!r.item || r.ran.hexane == null) return { ok: false, msg: 'Run the ink in hexane and acetone first.' };
        if (order.join() === HEXANE_ORDER.join()) return { ok: true };
        const k = order.findIndex((d, i) => i > 0 && spotCm(order[i - 1], 'hexane') > spotCm(d, 'hexane'));
        if (k < 1) return { ok: false, msg: 'Check the order of the dyes on the rail.' };
        const a = DYE_NAME[order[k - 1]]; const b = DYE_NAME[order[k]];
        return { ok: false, msg: `${a} is left of ${b} on the rail, but on the hexane and acetone strip the ${a.toLowerCase()} band climbed higher than the ${b.toLowerCase()} band.` };
      },
      reward: {
        log: 'Blue led in water and trailed in hexane and acetone, while yellow did the opposite.',
        title: 'Opposite Order',
        body: 'Switching from polar water to nonpolar hexane and acetone completely reversed the order of the three dyes. Next, use both strips to see why.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const strip = stripFixture('strip', { x: 62, y: 30 }, { solvents: ['water', 'hexane'], polarNote: true });
    const dpos = [{ x: 26, y: 74 }, { x: 62, y: 74 }, { x: 98, y: 74 }];
    const cards = ['blue', 'yellow', 'red'].map((d, i) => dyeCard(d, d, dpos[i]));
    return {
      id: 's5-polarity',
      title: 'Why Dyes Separate',
      briefing: {
        speaker: SPEAKER,
        body: 'Each dye is pulled in two directions: toward the polar paper standing still, and toward the moving solvent. Use "like dissolves like" from Bench 6 to rank the dyes by polarity.',
        parts: [
          {
            title: 'A Tug-of-War Between Paper and Solvent',
            body: 'Stage 4 showed that switching from polar water to the less-polar hexane and acetone blend reversed the dye order completely. The paper itself is polar and holds onto polar dyes.'
          },
          {
            title: 'Apply Like Dissolves Like',
            body: 'From Bench 6, matching attractions dissolve together. Compare both strips to deduce which dyes attract polar water more and which attract the less-polar blend more.'
          }
        ]
      },
      prompt: 'Given that paper is polar, compare both strips and order the three dyes from least polar to most polar.',
      widget,
      table: matterTable({
        bounds: { w: 124, h: 86 },
        layout: 'as-drawn',
        recorder: { at: { x: 121.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [inkCard('ink', { ...strip.slot.at }, { ran: { water: FRONT_CM, hexane: FRONT_CM } }, { zone: `slot:${strip.slotId}` }), ...cards],
        fixtures: [strip.fixture],
        zones: {
          slots: [strip.slot],
          rail: { at: { x: 62, y: 74 }, size: { w: 114, h: 16 }, labelLift: 3.2, first: 'Least polar', last: 'Most polar', items: cards.map(c => c.id) }
        }
      }),
      hints: [
        'Compare each dye\'s band in polar water with its band in nonpolar hexane and acetone, then order the dyes on the rail.',
        'Like dissolves like: a polar dye rides farther with polar water, and clings to the polar paper when nonpolar hexane flows past.',
        'Put the dye that traveled farthest in nonpolar hexane (and least in polar water) at "Least polar", and the opposite at "Most polar".'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Place all 3 dyes on the rail.' };
        if (order.join() === WATER_ORDER.join()) return { ok: true };
        const k = order.findIndex((d, i) => i > 0 && spotCm(order[i - 1], 'water') > spotCm(d, 'water'));
        if (k < 1) return { ok: false, msg: 'Check the order of the dyes on the rail.' };
        const a = DYE_NAME[order[k - 1]]; const b = DYE_NAME[order[k]];
        return { ok: false, msg: `${a} is left of ${b}, yet ${a.toLowerCase()} climbed farther in polar water and stayed closer to the polar paper in hexane than ${b.toLowerCase()} did.` };
      },
      reward: {
        log: 'Yellow is least polar, red is in between, and blue is most polar.',
        title: 'Paper vs. Solvent',
        body: 'Dyes separate because of a competition between polar paper and the moving solvent. Polar blue rides farthest with polar water and clings to the polar paper in nonpolar hexane; nonpolar yellow does the reverse.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const strip = stripFixture('strip', { x: 37.5, y: 30 }, { solvents: ['early', 'full'], dialLabel: 'Strip' });
    const words = [['up', 'Larger'], ['same', 'The same'], ['down', 'Smaller']];
    return {
      id: 's6-early',
      title: 'Taken Out Too Soon',
      briefing: {
        speaker: SPEAKER,
        body: 'One strip was taken out when the water had climbed only 5 cm instead of 10 cm. Predict what this mistake changes, then run both strips and compare.',
        parts: [
          { title: 'A Common Mistake', body: 'A strip has to stay in the liquid until the solvent front is near the top. One of these strips was taken out when its front had climbed only $5.0\\text{ cm}$.' },
          { title: 'Predict, Then Run Both', body: 'Predict how the early strip compares with the full one. Look at two things: the distance between the red and blue bands, and the $R_f$ of the red dye.' }
        ]
      },
      prompt: 'On the strip taken out early, how do the red-to-blue gap and the $R_f$ of red compare?',
      widget,
      table: matterTable({
        layout: 'as-drawn', bounds: { w: 140, h: 86 }, recorder: { at: { x: 137.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [inkCard('ink', { x: 84, y: 60 }), ...words.map(([id, w], k) => tag(id, w, { x: 22 + k * 30, y: 78 }))],
        fixtures: [strip.fixture],
        zones: { slots: [strip.slot, { id: 'gap', label: 'Gap between red and blue', at: { x: 108, y: 14 }, size: { w: 32, h: 13 } }, { id: 'rf', label: 'Red dye, Rf', at: { x: 108, y: 38 }, size: { w: 32, h: 13 } }] }
      }),
      hints: [
        'Put the ink on the strip, then run it at both settings.',
        'Read the red and blue bands on each strip, and divide the red distance by the front of that same strip.',
        'Halving the climb halves every distance on the strip, including the front.'
      ],
      check(state) {
        const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`);
        const g = at('gap'); const f = at('rf'); if (!g || !f) return { ok: false, notYet: true, msg: 'Fill in both comparisons.' };
        const r = stripRead(t, 'strip'); if (!r.item || r.ran.early == null || r.ran.full == null) return { ok: false, notYet: true, msg: 'Run both strips to test your prediction.' };
        const cm = (d, s) => spotCm(d, s).toFixed(1);
        if (!/^down/.test(g.id)) return { ok: false, msg: `Red and blue are at ${cm('red', 'early')} and ${cm('blue', 'early')} cm on the early strip, and at ${cm('red', 'full')} and ${cm('blue', 'full')} cm on the full one.` };
        if (!/^same/.test(f.id)) return { ok: false, msg: `The red band is at ${cm('red', 'early')} cm with the front at 5.0 cm, and at ${cm('red', 'full')} cm with the front at 10.0 cm.` };
        return { ok: true };
      },
      reward: {
        log: 'Taking the paper out early left the bands closer together, with the same $R_f$.',
        title: 'Closer Bands, Same Ratio',
        body: 'Every dye keeps the same fraction of the front\'s distance, so $R_f$ did not change. But the bands had less distance to spread apart, and close bands are harder to tell apart.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const still = stillFixture('still', { x: 63, y: 28 });
    const spos = [{ x: 26, y: 73 }, { x: 63, y: 73 }, { x: 100, y: 73 }];
    const cards = [['acetone', 'acetone'], ['ethanol', 'ethanol'], ['h2o', 'H2O']].map(([id, sub], i) => molCard(id, sub, STILL_NAME[sub], spos[i]));
    return {
      id: 's5-still',
      title: 'Three Liquids',
      briefing: {
        speaker: SPEAKER,
        body: 'Chromatography separates tiny spots of dye, while distillation separates mixed liquids by boiling point. Recall from Bench 3 that weaker attractions give a lower boiling point.',
        parts: [
          {
            title: 'Separating Mixed Liquids',
            body: 'Chromatography works for small ink spots, but what about a flask full of three mixed liquids? A still (distillation glassware) boils the mixture gently up a column and cools each vapor into a vial, enriched in one liquid.'
          },
          {
            title: 'Linking Back to Bench 3',
            body: 'From Bench 3, liquids with weaker attractions reach a higher vapor pressure and boil at a lower temperature. Press "Boil & Collect" until all three vials fill.'
          }
        ]
      },
      prompt: 'Order the three liquids from the first to boil off in the still to the last.',
      widget,
      table: matterTable({
        bounds: { w: 126, h: 85 },
        layout: 'as-drawn',
        recorder: { at: { x: 123.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [still.fixture],
        zones: { rail: { at: { x: 63, y: 73 }, size: { w: 116, h: 16 }, labelLift: 3.2, first: 'Boils off first', last: 'Boils off last', items: cards.map(c => c.id) } }
      }),
      hints: [
        'Press "Boil & Collect" until all three vials fill, then order the liquids on the rail.',
        'Watch which liquid dominates each vial and note the vapor temperature as it fills.',
        'Order the liquids by which vial holds the most of each, from vial 1 to vial 3.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Place all 3 liquids on the rail.' };
        const s = stillRead(t, 'still');
        if (s.cuts < STILL_CUTS) return { ok: false, msg: `You have collected ${s.cuts} of ${STILL_CUTS} vials so far; press "Boil & Collect" until all three fill.` };
        const want = STILL_ORDER.map(id => (id === 'H2O' ? 'h2o' : id));
        if (order.join() === want.join()) return { ok: true };
        const sub = id => (id === 'h2o' ? 'H2O' : id);
        const k = order.findIndex((id, i) => i > 0 && richestCut(sub(order[i - 1])) > richestCut(sub(id)));
        if (k < 1) return { ok: false, msg: 'Check the order of the liquids on the rail.' };
        const a = order[k - 1]; const b = order[k];
        return { ok: false, msg: `${STILL_NAME[sub(a)][0].toUpperCase()}${STILL_NAME[sub(a)].slice(1)} is left of ${STILL_NAME[sub(b)]}, but ${STILL_NAME[sub(a)]} is richest in vial ${richestCut(sub(a)) + 1} while ${STILL_NAME[sub(b)]} is richest in vial ${richestCut(sub(b)) + 1}.` };
      },
      reward: {
        log: 'Each vial was richest in one liquid, though none was completely pure.',
        title: 'Distillation',
        body: 'Distillation heats a mixture so the liquid with the weakest attractions boils off first, travels up the column, and cools into a vial. Each vial is enriched in one liquid rather than pure; a taller column separates them better.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const boil = boilerFixture('boil', { x: 43, y: 30 });
    const cards = [soluteCard('sugar', 'sugar', { x: 97, y: 11 }), soluteCard('nacl', 'NaCl', { x: 97, y: 30 }), soluteCard('cacl2', 'CaCl2', { x: 97, y: 49 })];
    return {
      id: 's6-colligative',
      title: 'A Salted Flask',
      briefing: {
        speaker: SPEAKER,
        body: 'With particles dissolved in it, water is a smaller fraction of the liquid, so its vapor pressure is lower at every temperature and the solution must be heated above $100\\,^\\circ\\text{C}$ to boil. That rise depends only on total dissolved particles.',
        parts: [
          {
            title: 'When the Solute Stays Behind',
            body: 'Stage 7 separated liquids that all boil off. When a dissolved solute does not boil off, water becomes a smaller fraction of the particles in the liquid. Fewer water molecules leave the surface each second, which lowers water\'s vapor pressure at every temperature, so water must be heated above $100\\,^\\circ\\text{C}$ to match outside air pressure ($101\\text{ kPa}$) and boil.'
          },
          {
            title: 'Boiling Point Elevation',
            body: 'This rise is boiling point elevation, a colligative property: it depends on the total moles of dissolved particles (including ion splitting from Bench 6), not their identity. For $1.00\\text{ kg}$ of water, $1.00\\text{ mol}$ of particles raises the boiling point by $0.512\\,^\\circ\\text{C}$.'
          }
        ],
        worked: {
          find: 'how many degrees above $100\\,^\\circ\\text{C}$ water boils with $1.25\\text{ mol}$ of $\\ce{KBr}$ in $1.00\\text{ kg}$ of water',
          key: [
            ['i', 'separate particles formed from one unit'],
            ['K_b', 'boiling-point constant for water ($0.512\\,^\\circ\\text{C}\\cdot\\text{kg/mol}$)'],
            ['\\Delta T_b', 'rise above $100\\,^\\circ\\text{C}$']
          ],
          steps: [
            { tex: '\\ce{KBr -> K+ + Br-}', say: 'Each unit of $\\ce{KBr}$ splits into $2$ ions, so $i = 2$.' },
            { tex: 'n_{\\text{particles}} = (\\hl{1.25\\text{ mol}})(\\hl{2}) = \\hl{2.50\\text{ mol}}', say: 'Multiply moles of solute by $i$ to find total moles of dissolved particles.' },
            { tex: '\\Delta T_b = \\frac{\\hl{2.50\\text{ mol}}}{1.00\\text{ kg}} (\\hl{0.512\\,^\\circ\\text{C}\\cdot\\text{kg/mol}}) = \\hl{1.28\\,^\\circ\\text{C}}', say: 'Divide by $1.00\\text{ kg}$ of water and multiply by $K_b$.' }
          ]
        }
      },
      prompt: 'How many degrees above 100 °C does 1.00 kg of water boil when 2.00 mol of $\\ce{CaCl2}$ is dissolved in it?',
      entry: { id: 'rise', label: 'Rise in boiling point', unit: '°C' },
      widget,
      table: matterTable({ bounds: { w: 108, h: 62 }, recorder: { at: { x: 105.4, y: 1.9 }, size: { w: 5, h: 3.4 } }, pieces: cards, fixtures: [boil.fixture], zones: { slots: [boil.slot] } }),
      hints: [
        'Drag a solute card into the boiling flask, set the "Dissolved" dial to 0.50 mol, then 1.00 mol, and press "Boil".',
        'Notice how doubling the dissolved moles from 0.50 mol to 1.00 mol doubles the boiling-point rise above 100 °C.',
        'Use the boiling-point rise you measured for 1.00 mol of $\\ce{CaCl2}$ in 1.00 kg of water to predict 2.00 mol.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'rise');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter your answer in the field at the bottom.' };
        if (Math.abs(v - RISE_ANSWER) <= RISE_TOL) return { ok: true };
        if (v >= 99) return { ok: false, msg: `${fixed(v, 2)} °C is the boiling temperature, not how many degrees above 100 °C it rose.` };
        const near = x => Math.abs(v - x) <= RISE_TOL;
        if (near(boilingRise('NaCl', 2, 1)) || near(boilingRise('sugar', 2, 1))) return { ok: false, msg: `${fixed(v, 2)} °C matches a different solute at 2.00 mol, not $\\ce{CaCl2}$.` };
        if (near(boilingRise('CaCl2', 1, 1))) return { ok: false, msg: `${fixed(v, 2)} °C is the rise for 1.00 mol of $\\ce{CaCl2}$ in 1.00 kg of water, not 2.00 mol.` };
        return { ok: false, msg: `${fixed(v, 2)} °C does not match the boiling-point rises shown for $\\ce{CaCl2}$ in 1.00 kg of water.` };
      },
      reward: {
        log: 'Dissolved solute raised the boiling point in proportion to the number of dissolved particles.',
        title: 'Boiling Point Elevation',
        body: 'Dissolved particles lower water\'s vapor pressure, so more heating is needed to reach outside air pressure and boil. That rise is a colligative property because it depends only on total dissolved particles.',
        math: {
          find: 'how many degrees above $100\\,^\\circ\\text{C}$ water boils with $2.00\\text{ mol}$ of $\\ce{CaCl2}$ in $1.00\\text{ kg}$ of water',
          key: [
            ['i', 'separate particles formed from one unit'],
            ['\\Delta T_b', 'rise above $100\\,^\\circ\\text{C}$']
          ],
          steps: [
            { tex: '\\ce{CaCl2 -> Ca^{2+} + 2 Cl-}', say: 'Each $\\ce{CaCl2}$ splits into $3$ ions in water, so $i = 3$.' },
            { tex: 'n_{\\text{particles}} = (\\hl{2.00\\text{ mol}})(\\hl{3}) = \\hl{6.00\\text{ mol}}', say: 'Find total moles of dissolved particles.' },
            { tex: '\\Delta T_b = (\\hl{6.00\\text{ mol}})(\\hl{0.512\\tfrac{^\\circ\\text{C}}{\\text{mol}}}) = \\hl{3.07\\,^\\circ\\text{C}}', say: 'Multiply by $0.512\\,^\\circ\\text{C}$ per mole of particles in $1.00\\text{ kg}$ of water.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    const card = (id, step, x) => tag(id, STEP_LABEL[step], { x, y: 42 }, { props: { step } });
    const cards = [card('s-strip', 'strip', 22), card('s-boil', 'boil', 48), card('s-filter', 'filter', 74)];
    return {
      id: 's7-plan',
      title: 'Sand, Salt and Water',
      briefing: {
        speaker: SPEAKER,
        body: 'Put Stages 2 and 6 together to separate sand, salt, and water into three pure parts. Place only the needed step cards on the rail in the right order.'
      },
      prompt: 'Which steps, in what order, separate a mixture of sand, salt, and water into three pure parts?',
      widget,
      table: matterTable({
        bounds: { w: 96, h: 54 },
        recorder: { at: { x: 93.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [],
        zones: { rail: { at: { x: 48, y: 20 }, size: { w: 88, h: 16 }, first: 'First step', last: 'Last step', items: [] } }
      }),
      hints: [
        'Drag the needed step cards onto the rail in order, then press Submit.',
        'Decide which step traps the sand and which step separates dissolved salt from liquid water.',
        'Notice which step only works while the water is still mixed with the sand and salt.'
      ],
      check(state) {
        const t = state.table;
        const steps = planSteps(t);
        if (!steps.length) return { ok: false, notYet: true, msg: 'Place at least one step card on the rail.' };
        const r = planRead(t);
        const idle = r.moved.findIndex(m => !m);
        if (r.separated && idle < 0) return { ok: true };
        if (r.separated) return { ok: false, msg: `The "${STEP_LABEL[steps[idle]]}" step did nothing: the result is the same without it.` };
        const where = { paper: 'the filter paper', flask: 'the flask', receiver: 'the collection flask' };
        const crowded = ['paper', 'flask', 'receiver'].filter(k => r[k].length > 1);
        if (!crowded.length) return { ok: false, msg: 'The three parts are not separated yet.' };
        const k = crowded[0];
        const text = `${where[k]} still holds ${joinWords(r[k])} together.`;
        return { ok: false, msg: text[0].toUpperCase() + text.slice(1) };
      },
      reward: {
        log: 'Filtering first, then distilling the water, separated all three parts.',
        title: 'Choosing a Method',
        body: 'Filtering first traps the sand grains on the paper, and distilling the water next leaves the salt behind while collecting clean water. Match each separation step to how the parts differ.'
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
      body: 'Filter paper traps undissolved solids but lets dissolved solutes pass through in the filtrate. Chromatography separates dyes by polarity, distillation separates liquids by boiling point, and dissolved particles raise the boiling point in proportion to total particle count.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const rail = order => order.map((id, i) => put(id, `rail:${i}`));
const pourAll = place => MIXES.flatMap(m => [put(m, 'slot:filter.mix'), { run: 'filter' }, put(m, `tray:${place(m)}`)]);

export const SOLUTIONS = [
  [put('same', 'slot:guess')],
  pourAll(methodFor),
  [put('ink', 'slot:strip.ink'), { run: 'strip' }, typed('rf', RF_RED)],
  [dial('strip', 'solvent', 2), { run: 'strip' }, ...rail(HEXANE_ORDER)],
  [...rail(WATER_ORDER)],
  [put('ink', 'slot:strip.ink'), { run: 'strip' }, dial('strip', 'solvent', 2), { run: 'strip' }, put('down', 'slot:gap'), put('same', 'slot:rf')],
  [...Array.from({ length: STILL_CUTS }, () => ({ run: 'still' })), ...rail(STILL_ORDER.map(id => (id === 'H2O' ? 'h2o' : id)))],
  [put('cacl2', 'slot:boil.pot'), dial('boil', 'amount', 1), { run: 'boil' }, dial('boil', 'amount', 2), { run: 'boil' }, typed('rise', RISE_ANSWER.toFixed(2))],
  [put('s-filter', 'rail:0'), put('s-boil', 'rail:1')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  pourAll(m => (m === 'salt' ? 'filter' : methodFor(m))),
  [put('ink', 'slot:strip.ink'), { run: 'strip' }, typed('rf', (spotCm('red', 'water')).toFixed(1))],
  [dial('strip', 'solvent', 2), { run: 'strip' }, ...rail(WATER_ORDER)],
  [...rail(HEXANE_ORDER)],
  [put('ink', 'slot:strip.ink'), { run: 'strip' }, dial('strip', 'solvent', 2), { run: 'strip' }, put('same', 'slot:gap'), put('down', 'slot:rf')],
  [...Array.from({ length: STILL_CUTS }, () => ({ run: 'still' })), ...rail(['h2o', 'ethanol', 'acetone'])],
  [put('cacl2', 'slot:boil.pot'), dial('boil', 'amount', 2), { run: 'boil' }, typed('rise', boilingRise('NaCl', 2, 1).toFixed(2))],
  [put('s-boil', 'rail:0'), put('s-filter', 'rail:1')]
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
export const CHECKS = {
  RF_RED, RF_TOL, HEXANE_ORDER, WATER_ORDER, STILL_ORDER, RISE_ANSWER, RISE_TOL, KB_WATER, MIXES, FRONT_CM, SOLVENT_LABEL, STILL_LIQUIDS
};
export { stripRead, filterRead, stillRead, boilerRead, planRead };

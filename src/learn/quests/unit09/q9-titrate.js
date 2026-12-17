/**
 * Unit 9 · Titration (q9-titrate)
 *
 * Moved from Kettle into Verdigris right before Titration Curves (`q6-titrate`), so students learn acids, bases, concentration,
 * and neutralization before titrating. Uses the pot titration glassware (`table/kits/pot-titrate.js`: vertical 3D burette hanging
 * directly above the flask, hold-to-dispense stopcock button at 0.5 mL per tick) and the microscopic indicator lens (`pot-indlens.js`).
 * Every reading comes from `reactdata-titrate.js` / `reactdata.js` `titrate`; nothing on the table is authored.
 *
 *   1  PREDICT: how much 0.250 M NaOH does 25.0 mL of 0.100 M HCl take?
 *   2  TEST: titrate with phenolphthalein until pink                                  -> titration, burette, indicator
 *   3  stop where the particle view shows no H+ or OH- left over                      -> equivalence point
 *   4  unknown HCl: titrate, then type its concentration                              -> moles of base = moles of acid
 *   5  unknown H2SO4: type its concentration                                          -> two H+ for each H2SO4
 *   6  MICROSCOPIC 1: watch the lens — why does an indicator change color?            -> HIn loses H+ to become In-
 *   7  MICROSCOPIC 2: methyl orange dye view — does it hold H+ tightly or loosely?    -> why indicators switch at different points
 *   8  APPLY: does methyl orange change color before, at, or after equivalence?       -> endpoint
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable, stmt, chip, plaqueFixture, fixed } from '../../table/kits/pot.js';
import { titratorFixture, titratorRead, indicatorCard, BURETTE_STEP_ML } from '../../table/kits/pot-titrate.js';
import { lensFixture } from '../../table/kits/pot-indlens.js';
import {
  flaskAt, equivalenceMl, endpointMl, acidMolarity, acidMoles
} from '../../engine/reactdata-titrate.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\btitration\b/i, introducedAt: 2 },
  { term: /\bburette\b/i, introducedAt: 2 },
  { term: /\bindicator\b/i, introducedAt: 2 },
  { term: /\bequivalence point\b/i, introducedAt: 3 },
  { term: /\bendpoint\b/i, introducedAt: 8 }
];

/** Builds on Verdigris's proton transfer, pH/concentration, and neutralization benches. */
export const BUILDS_ON = ['unit09/q1-handover', 'unit09/q2-scale', 'unit09/q5-salts'];

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q9-titrate';

/* ------------------------------------------------------------------
   THE CASES (every figure is worked from the volumes and strengths below)
   ------------------------------------------------------------------ */

const SYS2 = { acid: { M: 0.1, mL: 25, nH: 1 }, base: { M: 0.25, nOH: 1 } };      // stages 1, 2, 6: 10.0 mL eq, 10.5 mL pink
const SYS3 = { acid: { M: 0.2, mL: 25, nH: 1 }, base: { M: 0.25, nOH: 1 } };      // stage 3: 20.0 mL eq
const SYS4 = { acid: { M: 0.18, mL: 25, nH: 1 }, base: { M: 0.2, nOH: 1 } };      // stage 4: unknown HCl
const SYS5 = { acid: { M: 0.072, mL: 25, nH: 2 }, base: { M: 0.1, nOH: 1 } };     // stage 5: unknown H2SO4
const SYS6 = { acid: { M: 0.02, mL: 25, nH: 1 }, base: { M: 0.02, nOH: 1 } };     // stages 7, 8: dilute HCl + methyl orange

const STEP = BURETTE_STEP_ML;
const PH = 'phenolphthalein';
const MO = 'methyl orange';

const GUESS = { v5: '5.0 mL', v10: '10.0 mL', v25: '25.0 mL', v62: '62.5 mL' };
const GUESS_VALUE = { v5: 5.0, v10: 10.0, v25: 25.0, v62: 62.5 };
const EQ2 = equivalenceMl(SYS2);
const END2 = endpointMl(SYS2, PH, STEP);
const EQ3 = equivalenceMl(SYS3);
const UNIT3 = 0.00025;
const ANS4 = SYS4.acid.M;
const ANS5 = SYS5.acid.M;
const END4 = endpointMl(SYS4, PH, STEP);
const END5 = endpointMl(SYS5, PH, STEP);
const EQ6 = equivalenceMl(SYS6);
const END6 = endpointMl(SYS6, MO, STEP);
const UNIT6 = 0.00002;

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const typedValue = (t, id) => entryNumber(t, id);
const within = (v, want, tol) => Math.abs(v - want) <= tol;
const tableOf = (spec, w, h, rec = { x: w - 3, y: 2.5 }) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec, size: { w: 5, h: 3.4 } } });

function firstChange(t, fid) {
  const r = titratorRead(t, fid);
  const p = r.f.props;
  const start = flaskAt(p.sys, 0, r.indicator).colour;
  for (const row of r.rows) if (flaskAt(p.sys, row.x, r.indicator).colour !== start) return row.x;
  return null;
}

function missMsg(t, fid, shown, unit) {
  const r = titratorRead(t, fid);
  if (!r.rows.length) return { ok: false, msg: 'Hold the burette stopcock button to titrate the flask first.' };
  const seen = firstChange(t, fid);
  const tail = seen == null ? 'the flask has not changed color yet.' : 'check the volume added where the flask first changed color.';
  return { ok: false, msg: `${shown} ${unit} does not match the burette: ${tail}` };
}

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'How Much Base',
    choice: { slot: 'guess', options: ['v5', 'v10', 'v25', 'v62'] },
    predict: true,
    briefing: {
      title: 'Neutralizing an Acid',
      body: '$\\ce{NaOH}$ releases $\\ce{OH-}$ ions that neutralize an acid\'s $\\ce{H+}$ ions in a 1:1 ratio. Concentration ($\\text{mol}/\\text{L}$) tells how many moles are dissolved in each liter.'
    },
    prompt: 'How much 0.250 M $\\ce{NaOH}$ do you expect will neutralize 25.0 mL of 0.100 M $\\ce{HCl}$?',
    widget,
    table: tableOf({
      pieces: Object.entries(GUESS).map(([id, label], i) => stmt(id, label, { x: 20 + (i % 2) * 36, y: 40 + Math.floor(i / 2) * 16 })),
      fixtures: [plaqueFixture('facts', 'Solutions', { x: 56, y: 14 }, [
        'Flask: 25.0 mL of 0.100 M $\\ce{HCl}$ (acid)', 'Base to add: 0.250 M $\\ce{NaOH}$', '1 mol $\\ce{NaOH}$ neutralizes 1 mol $\\ce{HCl}$.'
      ], { w: 80 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 92, y: 46 }, size: { w: 32, h: 14 } }] }
    }, 112, 66),
    hints: [
      'Compare the concentration of $\\ce{NaOH}$ with the $\\ce{HCl}$ in the flask.',
      'The $\\ce{NaOH}$ is 2.5 times as concentrated as the $\\ce{HCl}$.',
      'Choose a prediction; the next stage tests it.'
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
      body: 'Next, add $\\ce{NaOH}$ to the $\\ce{HCl}$ flask and measure the volume it takes.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const t = titratorFixture('tit', { x: 29, y: 31 }, { sys: SYS2, baseName: 'NaOH (base)', acidName: 'HCl (acid)' });
    return {
      id: 's2-colour',
      title: 'Using the Burette',
      briefing: {
        speaker: SPEAKER,
        body: 'An indicator is a dye that changes color when acid is used up: phenolphthalein is colorless in acid and pink in base. A burette hangs above the flask and releases measured base when you hold its stopcock button.'
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        const guess = g && GUESS[g] ? `You predicted ${GUESS[g]}. ` : '';
        return `${guess}Add phenolphthalein to the flask, then hold the burette button until it turns pink.`;
      },
      widget,
      table: tableOf({
        pieces: [indicatorCard('ph', PH, { x: 66, y: 12 })],
        fixtures: [
          t.fixture,
          plaqueFixture('facts', 'Flask', { x: 98, y: 14 }, [
            '25.0 mL of 0.100 M $\\ce{HCl}$'
          ], { w: 38 }),
          lensFixture('lens', { x: 88, y: 44 }, { of: 'tit', w: 56, h: 34 })
        ],
        zones: { slots: [...t.slots] }
      }, 122, 66),
      hints: [
        'Drag the Phenolphthalein dropper onto the Indicator slot beside the flask.',
        'Press and hold the Hold button on the burette stopcock to drip $\\ce{NaOH}$ into the flask; lift to stop.',
        'Stop as soon as the flask turns pink (press Undo if you overshoot).'
      ],
      check(state) {
        const r = titratorRead(state.table, 'tit');
        if (!r.rows.length) return { ok: false, notYet: true, msg: 'Hold the burette button to add $\\ce{NaOH}$ to the flask first.' };
        if (!r.indicator) return { ok: false, msg: `No indicator is in the flask yet (${fixed(r.vMl, 1)} mL added).` };
        if (r.colour === 'colourless') return { ok: false, msg: `The flask is still colorless at ${fixed(r.vMl, 1)} mL added.` };
        if (r.vMl > END2 + 1.0) return { ok: false, msg: `Overshot: the flask turned pink before ${fixed(r.vMl, 1)} mL — press Undo to step back.` };
        return { ok: true };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g && GUESS_VALUE[g] != null ? `You predicted ${GUESS[g]}. ` : '';
        return {
          log: `The flask turned pink at ${fixed(END2, 1)} mL added.`,
          title: 'Titration',
          body: `${verdict}The phenolphthalein indicator turned pink at ${fixed(END2, 1)} mL on the burette — just past the exact 10.0 mL match, because a tiny extra drop of base flips it pink.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const t = titratorFixture('tit', { x: 50, y: 32 }, { sys: SYS3, window: true, unit: UNIT3, indicator: false, baseName: 'NaOH (base)', acidName: 'HCl (acid)' });
    return {
      id: 's3-equal',
      title: 'Equivalence Point',
      prompt: 'Hold the burette button until no $\\ce{H+}$ is left in the flask, with no $\\ce{OH-}$ left over.',
      widget,
      table: tableOf({
        fixtures: [t.fixture, plaqueFixture('facts', 'Flask', { x: 112, y: 60 }, ['25.0 mL', '0.200 M $\\ce{HCl}$'], { w: 26 })],
        zones: { slots: [...t.slots] }
      }, 128, 72),
      hints: [
        'Watch the $\\ce{H+}$ circles in the particle window as you hold the burette button.',
        'Release the button as $\\ce{H+}$ gets low, then tap 0.5 mL at a time.',
        'Stop when all $\\ce{H+}$ circles are gone and no $\\ce{OH-}$ circles appear (use Undo if you overshoot).'
      ],
      check(state) {
        const r = titratorRead(state.table, 'tit');
        if (!r.rows.length) return { ok: false, notYet: true, msg: 'Hold the burette button to add $\\ce{NaOH}$ to the flask first.' };
        if (within(r.vMl, EQ3, 0.01)) return { ok: true };
        const n = Math.round((r.flask.acidLeft || r.flask.baseLeft) / UNIT3);
        return r.flask.acidLeft > 0
          ? { ok: false, msg: `The particle view still shows ${n} circles of $\\ce{H+}$ at ${fixed(r.vMl, 1)} mL.` }
          : { ok: false, msg: `Too far: ${n} circles of $\\ce{OH-}$ are left over at ${fixed(r.vMl, 1)} mL — press Undo to step back.` };
      },
      reward: {
        log: `${fixed(EQ3, 1)} mL of $\\ce{NaOH}$ used up the $\\ce{HCl}$.`,
        title: 'Equivalence Point',
        body: 'At 20.0 mL, no $\\ce{H+}$ or $\\ce{OH-}$ is left over. That is the equivalence point: the moles of added base exactly equal the moles of acid in the flask.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const t = titratorFixture('tit', { x: 50, y: 32 }, { sys: SYS4, window: true, amounts: false, baseName: 'NaOH (base)', acidName: 'HCl (acid)' });
    return {
      id: 's4-unknown',
      title: 'Unknown $\\ce{HCl}$',
      briefing: {
        speaker: SPEAKER,
        body: 'At the equivalence point, moles of $\\ce{OH-}$ added equal moles of $\\ce{H+}$ in the flask. Multiply the burette volume (in L) by the $\\ce{NaOH}$ concentration to find moles.'
      },
      prompt: 'What is the concentration of the $\\ce{HCl}$ in the flask, in $\\text{mol}/\\text{L}$?',
      entry: { id: 'M', label: 'Concentration', unit: '$\\text{mol}/\\text{L}$' },
      widget,
      table: tableOf({
        pieces: [indicatorCard('ph', PH, { x: 109, y: 52 })],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots] }
      }, 122, 66),
      hints: [
        'Add phenolphthalein, then dispense $\\ce{NaOH}$ until the flask first turns pink.',
        'Multiply the burette volume (in L) by $0.200\\text{ mol}/\\text{L}$ to get moles of $\\ce{NaOH}$ = moles of $\\ce{HCl}$.',
        'Divide moles of $\\ce{HCl}$ by the flask volume (0.0250 L) to get concentration in $\\text{mol}/\\text{L}$.'
      ],
      check(state) {
        const t2 = state.table;
        const v = typedValue(t2, 'M');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the concentration in $\\text{mol}/\\text{L}$.' };
        if (!titratorRead(t2, 'tit').rows.length) return { ok: false, notYet: true, msg: 'Hold the burette button to titrate the flask first.' };
        if (within(v, ANS4, 0.006)) return { ok: true };
        return missMsg(t2, 'tit', fixed(v, 3), '$\\text{mol}/\\text{L}$');
      },
      reward: {
        log: 'The $\\ce{HCl}$ is $0.180\\text{ mol}/\\text{L}$.',
        title: 'Counting Acid by Base',
        body: 'The indicator turned pink at 23.0 mL (just past the 22.5 mL equivalence point). $0.0225\\text{ L} \\times 0.200\\text{ mol}/\\text{L} = 0.00450\\text{ mol }\\ce{HCl}$ in $0.0250\\text{ L} = 0.180\\text{ mol}/\\text{L}$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const t = titratorFixture('tit', { x: 50, y: 32 }, { sys: SYS5, window: true, amounts: false, baseName: 'NaOH (base)', acidName: 'H₂SO₄ (acid)' });
    return {
      id: 's5-sulfuric',
      title: 'Sulfuric Acid',
      prompt: 'What is the concentration of the sulfuric acid ($\\ce{H2SO4}$) in the flask, in $\\text{mol}/\\text{L}$?',
      entry: { id: 'M', label: 'Concentration', unit: '$\\text{mol}/\\text{L}$' },
      widget,
      table: tableOf({
        pieces: [indicatorCard('ph', PH, { x: 115, y: 52 })],
        fixtures: [t.fixture, plaqueFixture('facts', 'Formula', { x: 115, y: 14 }, ['$\\ce{H2SO4}$ releases', 'two $\\ce{H+}$ each.'], { w: 32 })],
        zones: { slots: [...t.slots] }
      }, 134, 72),
      hints: [
        'Add phenolphthalein and dispense $\\ce{NaOH}$ until the flask turns pink.',
        'Each $\\ce{H2SO4}$ molecule releases two $\\ce{H+}$ ions, so it takes two moles of $\\ce{NaOH}$ per mole of $\\ce{H2SO4}$.',
        'Find moles of $\\ce{NaOH}$ added, divide by 2 to get moles of $\\ce{H2SO4}$, then divide by 0.0250 L.'
      ],
      check(state) {
        const t2 = state.table;
        const v = typedValue(t2, 'M');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the concentration in $\\text{mol}/\\text{L}$.' };
        if (!titratorRead(t2, 'tit').rows.length) return { ok: false, notYet: true, msg: 'Hold the burette button to titrate the flask first.' };
        if (within(v, ANS5, 0.0025)) return { ok: true };
        return missMsg(t2, 'tit', fixed(v, 3), '$\\text{mol}/\\text{L}$');
      },
      reward: {
        log: 'The sulfuric acid is $0.0720\\text{ mol}/\\text{L}$.',
        title: 'Two $\\ce{H+}$ for One Acid',
        body: 'The flask turned pink at 36.5 mL (just past the 36.0 mL equivalence point). $0.00360\\text{ mol }\\ce{OH-}$ neutralizes half as many moles of $\\ce{H2SO4}$ ($0.00180\\text{ mol}$ in $0.0250\\text{ L}$): $0.0720\\text{ mol}/\\text{L}$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const t = titratorFixture('tit', { x: 29, y: 31 }, { sys: SYS2, baseName: 'NaOH (base)', acidName: 'HCl (acid)' });
    return {
      id: 's6-ind-micro',
      title: 'How Indicators Change Color',
      choice: { slot: 'cause', options: ['lose', 'gain', 'base'] },
      briefing: {
        speaker: SPEAKER,
        body: 'An indicator molecule ($\\ce{HIn}$) is itself a weak acid. With its $\\ce{H+}$ attached ($\\ce{HIn}$) it has one color; when its $\\ce{H+}$ is pulled off ($\\ce{In-}$), its structure shifts and it shows a different color.'
      },
      prompt: 'What makes phenolphthalein turn pink when you titrate past the color change?',
      widget,
      table: tableOf({
        pieces: [
          indicatorCard('ph', PH, { x: 66, y: 14 }),
          chip('lose', '$\\ce{OH-}$ pulls $\\ce{H+}$ off $\\ce{HIn}$', { x: 94, y: 8 }),
          chip('gain', '$\\ce{HIn}$ gains an $\\ce{H+}$', { x: 94, y: 22 }),
          chip('base', '$\\ce{NaOH}$ is pink', { x: 118, y: 8 })
        ],
        fixtures: [
          t.fixture,
          lensFixture('lens', { x: 88, y: 50 }, { of: 'tit', w: 56, h: 34 })
        ],
        zones: { slots: [...t.slots, { id: 'cause', label: 'Why it turns pink', at: { x: 118, y: 22 }, size: { w: 20, h: 10 } }] }
      }, 132, 72),
      hints: [
        'Add phenolphthalein and dispense $\\ce{NaOH}$ until the flask turns pink while watching the particle view.',
        'Notice what happens to the tiny white $\\ce{H+}$ dot attached to each $\\ce{HIn}$ molecule once all the $\\ce{H3O+}$ is gone.',
        'Choose the answer that matches what $\\ce{OH-}$ does to $\\ce{HIn}$ in the particle view.'
      ],
      check(state) {
        const t2 = state.table;
        const r = titratorRead(t2, 'tit');
        if (!r.indicator) return { ok: false, notYet: true, msg: 'Add phenolphthalein to the flask first.' };
        if (r.colour === 'colourless') return { ok: false, notYet: true, msg: 'Dispense $\\ce{NaOH}$ until the flask turns pink so you can see the change in the particle view.' };
        const card = Object.values(t2.pieces).find(p => p.zone === 'slot:cause');
        if (!card) return { ok: false, notYet: true, msg: 'Place a card in the answer slot.' };
        if (card.id !== 'lose') return { ok: false, msg: 'Watch the indicator molecules in the particle view: the white $\\ce{H+}$ dot leaves $\\ce{HIn}$ to form pink $\\ce{In-}$.' };
        return { ok: true };
      },
      reward: {
        log: 'Phenolphthalein turns pink when $\\ce{OH-}$ pulls $\\ce{H+}$ off $\\ce{HIn}$ to leave $\\ce{In-}$.',
        title: 'Two Forms, Two Colors',
        body: 'In acid, plenty of $\\ce{H3O+}$ keeps phenolphthalein as colorless $\\ce{HIn}$. Once $\\ce{H3O+}$ is used up, $\\ce{OH-}$ pulls $\\ce{H+}$ off $\\ce{HIn}$ to form pink $\\ce{In-}$ — that proton loss is the color change.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const t = titratorFixture('tit', { x: 50, y: 32 }, { sys: SYS6, window: true, unit: UNIT6, acidName: 'HCl (acid)', baseName: 'NaOH (base)', dye: true });
    return {
      id: 's7-ind-switch',
      title: 'Tight vs Loose Hold on $\\ce{H+}$',
      choice: { slot: 'hold', options: ['loosely', 'tightly'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Different indicators hold onto their $\\ce{H+}$ with different tightness. A dye that holds $\\ce{H+}$ tightly waits until $\\ce{H+}$ is gone; a dye that holds $\\ce{H+}$ loosely lets go even while some $\\ce{H+}$ is still left.'
      },
      prompt: 'When you titrate with methyl orange until it turns yellow, does it hold $\\ce{H+}$ tightly or loosely?',
      widget,
      table: tableOf({
        pieces: [
          indicatorCard('mo', MO, { x: 112, y: 14 }),
          chip('loosely', 'Loosely', { x: 112, y: 34 }),
          chip('tightly', 'Tightly', { x: 112, y: 48 })
        ],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots, { id: 'hold', label: 'Holds $\\ce{H+}$', at: { x: 112, y: 62 }, size: { w: 22, h: 10 } }] }
      }, 126, 72),
      hints: [
        'Add methyl orange and hold the burette button until the flask and dye molecules turn yellow.',
        'Look at the $\\ce{H+}$ circles in the window at the moment the methyl orange molecules lose their $\\ce{H+}$ and turn yellow.',
        'If methyl orange loses its $\\ce{H+}$ while $\\ce{H+}$ is still in the flask, it holds onto $\\ce{H+}$ loosely.'
      ],
      check(state) {
        const t2 = state.table;
        const r = titratorRead(t2, 'tit');
        if (!r.indicator) return { ok: false, notYet: true, msg: 'Add methyl orange to the flask first.' };
        if (r.vMl < END6) return { ok: false, notYet: true, msg: `Keep dispensing $\\ce{NaOH}$ until methyl orange changes color (still ${r.colour} at ${fixed(r.vMl, 1)} mL).` };
        const card = Object.values(t2.pieces).find(p => p.zone === 'slot:hold');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id !== 'loosely') return { ok: false, msg: 'Look at the particle window when methyl orange turned yellow: $\\ce{H+}$ was still present in the flask.' };
        return { ok: true };
      },
      reward: {
        log: 'Methyl orange holds $\\ce{H+}$ loosely and loses it while $\\ce{H+}$ is still left.',
        title: 'Why Indicators Differ',
        body: 'Methyl orange holds its $\\ce{H+}$ loosely, so its molecules let go of $\\ce{H+}$ and turn yellow even while $\\ce{H+}$ is still left in the flask — before all the acid is neutralized.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const t = titratorFixture('tit', { x: 50, y: 32 }, { sys: SYS6, window: true, unit: UNIT6, acidName: 'HCl (acid)', baseName: 'NaOH (base)', dye: true });
    return {
      id: 's8-endpoint',
      title: 'Endpoint vs Equivalence',
      choice: { slot: 'when', options: ['before', 'at', 'after'] },
      prompt: 'Does methyl orange change color before, at, or after the equivalence point (no $\\ce{H+}$ left)?',
      widget,
      table: tableOf({
        pieces: [
          indicatorCard('mo', MO, { x: 112, y: 14 }),
          chip('before', 'Before', { x: 112, y: 31 }),
          chip('at', 'At', { x: 112, y: 46 }),
          chip('after', 'After', { x: 112, y: 61 })
        ],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots, { id: 'when', label: 'Color change', at: { x: 112, y: 74 }, size: { w: 22, h: 10 } }] }
      }, 130, 84),
      hints: [
        'Watch the flask color and the $\\ce{H+}$ circles in the window together as you dispense $\\ce{NaOH}$.',
        'Compare the volume where methyl orange turns yellow with the volume where no $\\ce{H+}$ is left.',
        'Because methyl orange holds $\\ce{H+}$ loosely, it switches while $\\ce{H+}$ is still left in the flask.'
      ],
      check(state) {
        const t2 = state.table;
        const r = titratorRead(t2, 'tit');
        if (!r.rows.length) return { ok: false, notYet: true, msg: 'Hold the burette button to add $\\ce{NaOH}$ first.' };
        if (!r.indicator) return { ok: false, msg: 'Put the methyl orange dropper in the Indicator slot.' };
        if (r.vMl < END6) return { ok: false, notYet: true, msg: `Keep adding $\\ce{NaOH}$ until the indicator changes color (at ${fixed(r.vMl, 1)} mL it has not changed yet).` };
        const card = Object.values(t2.pieces).find(p => p.zone === 'slot:when');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id !== 'before') return { ok: false, msg: 'Check the $\\ce{H+}$ circles at the volume where methyl orange changed color.' };
        return { ok: true };
      },
      reward: {
        log: 'Methyl orange changed color before the equivalence point.',
        title: 'Endpoint',
        body: 'Where an indicator changes color is the endpoint. Because methyl orange lets go of $\\ce{H+}$ easily, its endpoint happened before the equivalence point; a good indicator matches its endpoint to the equivalence point.'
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
      body: 'A titration measures an unknown acid using the volume of base needed to reach the equivalence point. An indicator changes color when its molecules lose or gain $\\ce{H+}$; its endpoint only matches the equivalence point when the dye holds $\\ce{H+}$ tightly enough.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const run = id => ({ run: id });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const times = (n, a) => Array.from({ length: n }, () => a);
const ticks = ml => Math.round(ml / STEP);

export const SOLUTIONS = [
  [put('v10', 'slot:guess')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2), run('tit'))],
  [...times(ticks(EQ3), run('tit'))],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END4), run('tit')), typed('M', '0.18')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END5), run('tit')), typed('M', '0.072')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2), run('tit')), put('lose', 'slot:cause')],
  [put('mo', 'slot:tit.mouth'), ...times(ticks(END6), run('tit')), put('loosely', 'slot:hold')],
  [put('mo', 'slot:tit.mouth'), ...times(ticks(END6), run('tit')), put('before', 'slot:when')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2) + 6, run('tit'))],
  [...times(ticks(EQ3) + 1, run('tit'))],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END4), run('tit')), typed('M', '0.2')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END5), run('tit')), typed('M', '0.146')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2), run('tit')), put('gain', 'slot:cause')],
  [put('mo', 'slot:tit.mouth'), ...times(ticks(END6), run('tit')), put('tightly', 'slot:hold')],
  [put('mo', 'slot:tit.mouth'), ...times(ticks(END6), run('tit')), put('at', 'slot:when')]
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
  SYS2, SYS3, SYS4, SYS5, SYS6, GUESS_VALUE, UNIT3, UNIT6, STEP,
  answers: {
    eq2: EQ2, end2: END2, eq3: EQ3, conc4: ANS4, conc5: ANS5, eq6: EQ6, end6: END6,
    fromReading4: acidMolarity(SYS4.base, endpointMl(SYS4, PH, STEP), SYS4.acid.mL, 1)
  },
  moles: { acid3: acidMoles(SYS3), acid5: acidMoles(SYS5) }
};

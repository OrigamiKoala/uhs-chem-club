/**
 * Unit 9 · Titration (q9-titrate)
 *
 * Moved from Kettle into Verdigris right before Titration Curves (`q6-titrate`), so students learn acids, bases, concentration,
 * and neutralization before titrating. Uses the pot titration glassware (`table/kits/pot-titrate.js`: vertical 3D burette hanging
 * directly above the flask, hold-to-dispense stopcock button at 0.5 mL per tick) and its particle window (`ph-flask-window.js`).
 * Every reading comes from `reactdata-titrate.js` / `reactdata.js` `titrate`; nothing on the table is authored.
 *
 *   1  PREDICT: how much 0.100 M NaOH does 25.0 mL of 0.100 M HCl take?
 *   2  TEST: titrate with phenolphthalein until pink                                  -> titration, burette, indicator
 *   3  stop where the particle view shows no H+ or OH- left over                      -> equivalence point
 *   4  unknown HCl: titrate, then type its concentration                              -> moles of base = moles of acid
 *   5  unknown H2SO4: type its concentration                                          -> two H+ for each H2SO4
 *   6  watch the indicator's molecules: why does it change color?                     -> HIn loses H+ to become In-
 *   7  does methyl orange change color before, at, or after equivalence?              -> endpoint
 *   8  APPLY: which of the two indicators suits this titration?                       -> the endpoint should sit at equivalence
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable, stmt, chip, plaqueFixture, fixed } from '../../table/kits/pot.js';
import { titratorFixture, titratorRead, indicatorCard, BURETTE_STEP_ML } from '../../table/kits/pot-titrate.js';
import {
  flaskAt, equivalenceMl, endpointMl, acidMolarity, acidMoles
} from '../../engine/reactdata-titrate.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\btitration\b/i, introducedAt: 2 },
  { term: /\bburette\b/i, introducedAt: 2 },
  { term: /\bindicator\b/i, introducedAt: 2 },
  { term: /\bequivalence point\b/i, introducedAt: 3 },
  { term: /\bendpoint\b/i, introducedAt: 7 }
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

const SYS2 = { acid: { M: 0.1, mL: 25, nH: 1 }, base: { M: 0.1, nOH: 1 } };       // stages 1, 2, 6: 25.0 mL eq, 25.5 mL pink
const SYS3 = { acid: { M: 0.2, mL: 25, nH: 1 }, base: { M: 0.25, nOH: 1 } };      // stage 3: 20.0 mL eq
const SYS4 = { acid: { M: 0.18, mL: 25, nH: 1 }, base: { M: 0.2, nOH: 1 } };      // stage 4: unknown HCl
const SYS5 = { acid: { M: 0.072, mL: 25, nH: 2 }, base: { M: 0.1, nOH: 1 } };     // stage 5: unknown H2SO4
const SYS6 = { acid: { M: 0.02, mL: 25, nH: 1 }, base: { M: 0.02, nOH: 1 } };     // stages 7, 8: dilute HCl + methyl orange

const STEP = BURETTE_STEP_ML;
const PH = 'phenolphthalein';
const MO = 'methyl orange';

const GUESS = { v10: '10.0 mL', v12: '12.5 mL', v25: '25.0 mL', v50: '50.0 mL' };
const GUESS_VALUE = { v10: 10.0, v12: 12.5, v25: 25.0, v50: 50.0 };
const EQ2 = equivalenceMl(SYS2);
const END2 = endpointMl(SYS2, PH, STEP);
const EQ3 = equivalenceMl(SYS3);
const ANS4 = SYS4.acid.M;
const ANS5 = SYS5.acid.M;
const END4 = endpointMl(SYS4, PH, STEP);
const END5 = endpointMl(SYS5, PH, STEP);
const EQ6 = equivalenceMl(SYS6);
const END6 = endpointMl(SYS6, MO, STEP);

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
  const seen = firstChange(t, fid);
  const tail = seen == null ? 'The flask has not changed color yet.' : 'Check the volume at which the flask first turned pink.';
  return { ok: false, msg: `${shown} ${unit} does not match the burette. ${tail}` };
}

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   ------------------------------------------------------------------ */
const HCL = '$\\ce{HCl}$'; const NAOH = '$\\ce{NaOH}$';
const START = { ok: false, notYet: true, msg: `Hold the burette button to add ${NAOH} first.` };
const NO_DYE = { ok: false, notYet: true, msg: 'Put an indicator in the flask first.' };
const cardIn = (t, slot) => Object.values(t.pieces).find(p => p.zone === `slot:${slot}`);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'How Much Base',
    choice: { slot: 'guess', options: ['v10', 'v12', 'v25', 'v50'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Measuring an Unknown Acid',
          see: 'moles-scoops',
          body: 'Adding a solution of known concentration slowly to measure an unknown solution is called a titration. Here we add $\\ce{NaOH}$ from a tall marked glass tube called a burette.'
        },
        {
          title: 'Comparing Moles',
          body: 'Because $\\text{moles} = \\text{concentration (M)} \\times \\text{volume (L)}$ and one $\\ce{OH-}$ neutralizes one $\\ce{H+}$, compare the two $0.100\\text{ M}$ solutions to predict the volume needed.'
        }
      ],
      body: 'Each $\\ce{OH-}$ from $\\ce{NaOH}$ neutralizes one $\\ce{H+}$ from the acid. Concentration in $\\text{M}$ (moles per liter) tells how many moles each liter holds.'
    },
    prompt: 'Predict: How much $0.100\\text{ M}$ $\\ce{NaOH}$ do you expect will neutralize 25.0 mL of $0.100\\text{ M}$ $\\ce{HCl}$?',
    widget,
    table: tableOf({
      pieces: Object.entries(GUESS).map(([id, label], i) => stmt(id, label, { x: 22 + (i % 2) * 34, y: 14 + Math.floor(i / 2) * 16 })),
      fixtures: [plaqueFixture('facts', 'Solutions', { x: 35, y: 24 }, [
        'Flask: 25.0 mL of $0.100\\text{ M}$ $\\ce{HCl}$', 'Burette: $0.100\\text{ M}$ $\\ce{NaOH}$'
      ], { w: 62 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 35, y: 36 }, size: { w: 32, h: 14 } }] }
    }, 70, 50),
    hints: [
      'Compare the concentrations of the two solutions.',
      'Ask how many $\\ce{OH-}$ it takes to neutralize one $\\ce{H+}$.',
      'Think about how many moles 1 mL of each solution holds.'
    ],
    check(state) {
      if (!cardIn(state.table, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = cardIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Now Test It',
      body: 'Next, add $\\ce{NaOH}$ to the $\\ce{HCl}$ and measure the volume it takes.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const t = titratorFixture('tit', { x: 29, y: 31 }, { sys: SYS2, acidName: `$0.100\\text{ M}$ ${HCL}` });
    return {
      id: 's2-colour',
      title: 'Using the Burette',
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'The Burette',
            body: 'The tall glass tube marked in milliliters is a burette. It lets you add base slowly and read the exact volume dispensed.'
          },
          {
            title: 'The Indicator',
            body: 'Because you cannot see clear acid run out, we add an indicator called phenolphthalein. It is colorless in acid and turns pink in base, signaling when the acid is gone.'
          }
        ],
        body: 'You cannot see acid run out, so we add an indicator: phenolphthalein is colorless in acid and pink in base. The burette measures the base you add.'
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        const guess = g && GUESS[g] ? `You predicted ${GUESS[g]}. ` : '';
        return `${guess}With phenolphthalein in the flask, how much $\\ce{NaOH}$ does it take to first turn it pink?`;
      },
      widget,
      table: tableOf({
        pieces: [indicatorCard('ph', PH, { x: 73, y: 31 })],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots] }
      }, 90, 62),
      hints: [
        'Put the phenolphthalein in the slot beside the flask.',
        'Hold the burette button to dispense base, and watch the color of the flask.',
        'Let go when it turns pink, then use Undo to check that the step before was still colorless.'
      ],
      check(state) {
        const r = titratorRead(state.table, 'tit');
        if (!r.rows.length) return START;
        if (!r.indicator) return NO_DYE;
        if (r.colour === 'colourless') return { ok: false, msg: `The flask is still colorless at ${fixed(r.vMl, 1)} mL.` };
        if (r.vMl > END2 + 1.0) return { ok: false, msg: `The flask was already pink before ${fixed(r.vMl, 1)} mL. Press Undo to step back.` };
        return { ok: true };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g && GUESS_VALUE[g] != null ? `You predicted ${GUESS[g]}. ` : '';
        return {
          log: `The flask turned pink at ${fixed(END2, 1)} mL.`,
          title: 'Titration',
          body: `${verdict}The acid was used up at 25.0 mL, and the next drops from the burette turned the indicator pink. Measuring a solution this way is called titration.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const t = titratorFixture('tit', { x: 58, y: 35 }, { sys: SYS3, window: true, winW: 60, h: 66, places: 4, indicator: false, acidName: `$0.200\\text{ M}$ ${HCL}` });
    return {
      id: 's3-equal',
      title: 'Equivalence Point',
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Inside the Flask',
            body: 'In Stage 2, the flask turned pink just after the acid ran out. The particle view shows the $\\ce{H3O+}$ ions inside the flask as base is added.'
          },
          {
            title: 'The Equivalence Point',
            body: 'Stop at the exact moment every $\\ce{H3O+}$ has reacted with an $\\ce{OH-}$ and none of either is left over. That moment is the equivalence point.'
          }
        ],
        body: 'The particle view shows a few of the particles in the flask. Stop when every $\\ce{H3O+}$ has reacted with an $\\ce{OH-}$ and none is left over.'
      },
      prompt: 'What volume of $\\ce{NaOH}$ uses up all the $\\ce{H3O+}$, with no $\\ce{OH-}$ left over?',
      widget,
      table: tableOf({ fixtures: [t.fixture], zones: { slots: [...t.slots] } }, 116, 70),
      hints: [
        'Watch what each $\\ce{OH-}$ does when it reaches an $\\ce{H3O+}$.',
        'Dispense in short taps when only one $\\ce{H3O+}$ is left.',
        'If an $\\ce{OH-}$ stays in the particle view, too much base went in, so press Undo.'
      ],
      check(state) {
        const r = titratorRead(state.table, 'tit');
        if (!r.rows.length) return START;
        if (within(r.vMl, EQ3, 0.01)) return { ok: true };
        return r.flask.acidLeft > 0
          ? { ok: false, msg: `At ${fixed(r.vMl, 1)} mL, the particle view still shows $\\ce{H3O+}$.` }
          : { ok: false, msg: `At ${fixed(r.vMl, 1)} mL, $\\ce{OH-}$ is left over. Press Undo to step back.` };
      },
      reward: {
        log: `${fixed(EQ3, 1)} mL of $\\ce{NaOH}$ used up the $\\ce{HCl}$.`,
        title: 'Equivalence Point',
        body: 'At 20.0 mL, every $\\ce{H3O+}$ had met one $\\ce{OH-}$ and none was left over. This is the equivalence point: the moles of base added equal the moles of acid.',
        math: {
          find: 'Moles of $\\ce{HCl}$ in the flask and of $\\ce{NaOH}$ added at the equivalence point.',
          steps: [
            { tex: '\\text{moles} = \\text{concentration} \\times \\text{volume in liters}', say: 'Concentration is moles in each liter, so multiply by the liters.' },
            { tex: '0.200\\text{ M} \\times 0.0250\\text{ L} = \\hl{0.00500\\text{ mol }\\ce{HCl}}', say: 'The flask held 25.0 mL, which is 0.0250 L.' },
            { tex: '0.250\\text{ M} \\times 0.0200\\text{ L} = \\hl{0.00500\\text{ mol }\\ce{NaOH}}', say: 'The burette added 20.0 mL. The two amounts are equal.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const t = titratorFixture('tit', { x: 29, y: 31 }, { sys: SYS4, acidName: HCL });
    return {
      id: 's4-unknown',
      title: 'Unknown $\\ce{HCl}$',
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Finding an Unknown Concentration',
            body: 'Now the $\\ce{HCl}$ concentration is hidden. When the flask first turns pink, the moles of $\\ce{NaOH}$ added are nearly equal to the moles of $\\ce{HCl}$ in the flask.'
          }
        ],
        body: 'Now the acid is the unknown. When the flask turns pink, the moles of $\\ce{NaOH}$ added are nearly equal to the moles of $\\ce{HCl}$ in the flask.',
        worked: {
          find: 'The concentration of 10.0 mL of $\\ce{HCl}$ that needs 20.0 mL of $0.100\\text{ M}$ $\\ce{NaOH}$.',
          steps: [
            { tex: '0.100\\text{ M} \\times 0.0200\\text{ L} = 0.00200\\text{ mol }\\ce{NaOH}', say: 'Convert 20.0 mL to 0.0200 L ($\\div 1000$) and multiply by base concentration.' },
            { tex: '\\hl{0.00200\\text{ mol }\\ce{HCl}}', say: 'One $\\ce{NaOH}$ neutralizes one $\\ce{HCl}$, so the moles are equal.' },
            { tex: '\\frac{0.00200\\text{ mol}}{0.0100\\text{ L}} = \\hl{0.200\\text{ M}}', say: 'Divide by the liters of acid in the flask.' }
          ]
        }
      },
      prompt: 'What is the concentration of the $\\ce{HCl}$ in the flask, in $\\text{M}$?',
      entry: { id: 'M', label: 'Concentration', unit: '$\\text{M}$' },
      widget,
      table: tableOf({
        pieces: [indicatorCard('ph', PH, { x: 73, y: 31 })],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots] }
      }, 90, 62),
      hints: [
        'Find the volume of $\\ce{NaOH}$ at which the flask first turns pink.',
        'Use that volume, in liters, to find the moles of $\\ce{NaOH}$ added.',
        'The flask held the same number of moles of $\\ce{HCl}$, dissolved in 25.0 mL.'
      ],
      check(state) {
        const t2 = state.table;
        const v = typedValue(t2, 'M');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the concentration in $\\text{M}$.' };
        if (!titratorRead(t2, 'tit').rows.length) return START;
        if (within(v, ANS4, 0.006)) return { ok: true };
        return missMsg(t2, 'tit', fixed(v, 3), '$\\text{M}$');
      },
      reward: {
        log: 'The $\\ce{HCl}$ is $0.180\\text{ M}$.',
        title: 'Counting Acid by Base',
        body: 'The flask turned pink at 23.0 mL, just past the equivalence point at 22.5 mL. The volume of base told you how much acid was there.',
        math: {
          find: 'The concentration of the $\\ce{HCl}$.',
          steps: [
            { tex: '0.200\\text{ M} \\times 0.0225\\text{ L} = 0.00450\\text{ mol }\\ce{NaOH}', say: 'Multiply the concentration of the base by the liters added at equivalence.' },
            { tex: '\\hl{0.00450\\text{ mol }\\ce{HCl}}', say: 'One $\\ce{NaOH}$ neutralizes one $\\ce{HCl}$, so the moles are equal.' },
            { tex: '\\frac{0.00450\\text{ mol}}{0.0250\\text{ L}} = \\hl{0.180\\text{ M}}', say: 'Divide by the 25.0 mL of acid that held them.' },
            { tex: '\\frac{0.200\\text{ M} \\times 0.0230\\text{ L}}{0.0250\\text{ L}} = \\hl{0.184\\text{ M}}', say: 'Using the pink reading, 23.0 mL, gives nearly the same answer.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const t = titratorFixture('tit', { x: 57, y: 38 }, { sys: SYS5, window: true, winW: 58, h: 72, places: 4, acidName: '$\\ce{H2SO4}$' });
    return {
      id: 's5-sulfuric',
      title: 'Sulfuric Acid',
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Two Protons per Molecule',
            body: 'Each $\\ce{HCl}$ donated one $\\ce{H+}$, so moles of $\\ce{NaOH}$ equaled moles of $\\ce{HCl}$. Sulfuric acid ($\\ce{H2SO4}$) releases two $\\ce{H+}$ per molecule, so each molecule needs two $\\ce{OH-}$.'
          }
        ],
        worked: {
          find: 'The concentration of 20.0 mL of $\\ce{H2SO4}$ neutralized by 24.0 mL of $0.100\\text{ M}$ $\\ce{NaOH}$',
          steps: [
            { tex: '0.100\\text{ M} \\times 0.0240\\text{ L} = \\hl{0.00240\\text{ mol }\\ce{OH-}}', say: 'Multiply base concentration by liters added to get moles of $\\ce{OH-}$.' },
            { tex: '\\text{mol }\\ce{H+} = \\hl{0.00240\\text{ mol}}', say: 'One $\\ce{OH-}$ neutralizes one $\\ce{H+}$, so the moles are equal.' },
            { tex: '\\frac{0.00240\\text{ mol }\\ce{H+}}{2} = \\hl{0.00120\\text{ mol }\\ce{H2SO4}}', say: 'Each $\\ce{H2SO4}$ gave two $\\ce{H+}$, so divide by 2.' },
            { tex: '\\frac{0.00120\\text{ mol}}{0.0200\\text{ L}} = \\hl{0.0600\\text{ M}}', say: 'Divide by the liters of acid in the flask.' }
          ]
        },
        body: 'Each $\\ce{H2SO4}$ releases two $\\ce{H+}$ ions, so moles of $\\ce{H2SO4}$ are half the moles of $\\ce{OH-}$ added.'
      },
      prompt: 'What is the concentration of the $\\ce{H2SO4}$ in the flask, in $\\text{M}$, if each $\\ce{H2SO4}$ releases 2 $\\ce{H+}$?',
      entry: { id: 'M', label: 'Concentration', unit: '$\\text{M}$' },
      widget,
      table: tableOf({
        pieces: [indicatorCard('ph', PH, { x: 126, y: 38 })],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots] }
      }, 140, 76),
      hints: [
        'Find the volume of $\\ce{NaOH}$ at which the flask first turns pink.',
        'In the particle view, count the $\\ce{H3O+}$ for each $\\ce{SO4^{2-}}$, the ion $\\ce{H2SO4}$ leaves behind.',
        'The moles of $\\ce{NaOH}$ equal the moles of $\\ce{H+}$, which is not the same as the moles of $\\ce{H2SO4}$.'
      ],
      check(state) {
        const t2 = state.table;
        const v = typedValue(t2, 'M');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the concentration in $\\text{M}$.' };
        if (!titratorRead(t2, 'tit').rows.length) return START;
        if (within(v, ANS5, 0.0025)) return { ok: true };
        if (within(v, ANS5 * 2, 0.005)) return { ok: false, msg: `${fixed(v, 3)} $\\text{M}$ is the concentration of $\\ce{H+}$. The question asks about $\\ce{H2SO4}$.` };
        return missMsg(t2, 'tit', fixed(v, 3), '$\\text{M}$');
      },
      reward: {
        log: 'The $\\ce{H2SO4}$ is $0.0720\\text{ M}$.',
        title: 'Two $\\ce{H+}$ for One Acid',
        body: 'The flask turned pink at 36.5 mL, just past the equivalence point at 36.0 mL. Each $\\ce{H2SO4}$ needed two $\\ce{OH-}$.',
        math: {
          find: 'The concentration of the $\\ce{H2SO4}$.',
          steps: [
            { tex: '0.100\\text{ M} \\times 0.0360\\text{ L} = 0.00360\\text{ mol }\\ce{OH-}', say: 'Multiply the concentration of the base by the liters added at equivalence.' },
            { tex: '\\hl{0.00360\\text{ mol }\\ce{H+}}', say: 'One $\\ce{OH-}$ neutralizes one $\\ce{H+}$, so the moles are equal.' },
            { tex: '\\frac{0.00360\\text{ mol }\\ce{H+}}{2} = \\hl{0.00180\\text{ mol }\\ce{H2SO4}}', say: 'Each $\\ce{H2SO4}$ released two $\\ce{H+}$, so there is half as much acid.' },
            { tex: '\\frac{0.00180\\text{ mol}}{0.0250\\text{ L}} = \\hl{0.0720\\text{ M}}', say: 'Divide by the 25.0 mL of acid that held it.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const t = titratorFixture('tit', { x: 58, y: 36 }, { sys: SYS2, window: true, winW: 60, h: 68, places: 3, dyes: 2, acidName: `$0.100\\text{ M}$ ${HCL}` });
    return {
      id: 's6-ind-micro',
      title: 'How Indicators Change Color',
      choice: { slot: 'cause', options: ['gain', 'lose', 'base'] },
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Why Phenolphthalein Waits',
            body: 'In Stages 2 to 5, phenolphthalein stayed colorless until all the acid was used up, then suddenly turned pink. How does a dye know the acid is gone?'
          },
          {
            title: 'A Weak Acid Dye',
            body: 'An indicator is itself a weak acid, written $\\ce{HIn}$, where $\\ce{H}$ is its proton and $\\ce{In}$ is the rest of the molecule. The particle view draws only the end that holds the $\\ce{H}$.'
          }
        ],
        body: 'An indicator is a weak acid, written $\\ce{HIn}$, whose $\\ce{H}$ is the proton it can donate. Watch the $\\ce{HIn}$ molecules as base is added.'
      },
      prompt: 'What makes phenolphthalein ($\\ce{HIn}$) turn pink?',
      widget,
      table: tableOf({
        pieces: [
          indicatorCard('ph', PH, { x: 128, y: 36 }),
          chip('gain', '$\\ce{HIn}$ gains an $\\ce{H+}$', { x: 30, y: 36 }),
          chip('lose', '$\\ce{HIn}$ loses its $\\ce{H+}$ to $\\ce{OH-}$', { x: 60, y: 36 }),
          chip('base', '$\\ce{NaOH}$ is pink', { x: 90, y: 36 })
        ],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots, { id: 'cause', label: 'Why it turns pink', at: { x: 110, y: 36 }, size: { w: 20, h: 10 } }] }
      }, 142, 72),
      hints: [
        'Add phenolphthalein, dispense base until the flask turns pink, and watch the $\\ce{HIn}$ molecules.',
        'Compare what $\\ce{OH-}$ meets while $\\ce{H3O+}$ is left with what it meets afterward.',
        'Look at which atom is missing from each $\\ce{HIn}$ once its ring is pink.'
      ],
      check(state) {
        const t2 = state.table;
        const r = titratorRead(t2, 'tit');
        if (!r.indicator) return NO_DYE;
        if (r.colour === 'colourless') return { ok: false, notYet: true, msg: 'Dispense base until the flask turns pink, so you can see what changes in the particle view.' };
        const card = cardIn(t2, 'cause');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id === 'gain') return { ok: false, msg: 'Count the $\\ce{H}$ atoms on each indicator molecule before and after the flask turns pink.' };
        if (card.id === 'base') return { ok: false, msg: '$\\ce{NaOH}$ went in from the first drop, and the flask stayed colorless.' };
        return { ok: true };
      },
      reward: {
        log: 'Phenolphthalein turns pink when it loses its $\\ce{H+}$ to $\\ce{OH-}$.',
        title: 'Two Forms, Two Colors',
        body: 'While $\\ce{H3O+}$ was left, $\\ce{OH-}$ took $\\ce{H+}$ from it. Once it was gone, $\\ce{OH-}$ took $\\ce{H+}$ from colorless $\\ce{HIn}$, leaving pink $\\ce{In-}$.',
        model: { type: 'verdigris-scene', scene: 'dye-turns' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const t = titratorFixture('tit', { x: 58, y: 36 }, { sys: SYS6, window: true, winW: 60, h: 68, places: 3, dyes: 2, acidName: `$0.0200\\text{ M}$ ${HCL}` });
    return {
      id: 's7-ind-switch',
      title: 'Endpoint',
      choice: { slot: 'when', options: ['before', 'at', 'after'] },
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Different Indicators Switch Differently',
            body: 'The volume where an indicator changes color is called its endpoint. Because different indicators hold onto their $\\ce{H+}$ with different strengths, their endpoints fall at different points in a titration.'
          },
          {
            title: 'Methyl Orange',
            body: 'Methyl orange is red with its $\\ce{H+}$ and yellow without it. It looks orange when some molecules have lost their $\\ce{H+}$ and others still keep it.'
          }
        ],
        body: 'Methyl orange is red with its $\\ce{H+}$ and yellow without it, and it looks orange when some molecules have lost theirs.'
      },
      prompt: 'Does methyl orange start to change color before, at, or after the equivalence point?',
      widget,
      table: tableOf({
        pieces: [
          indicatorCard('mo', MO, { x: 128, y: 36 }),
          chip('before', 'Before', { x: 30, y: 36 }),
          chip('at', 'At', { x: 60, y: 36 }),
          chip('after', 'After', { x: 90, y: 36 })
        ],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots, { id: 'when', label: 'Color change', at: { x: 110, y: 36 }, size: { w: 20, h: 10 } }] }
      }, 142, 72),
      hints: [
        'Add methyl orange, dispense base, and stop when the flask first changes color.',
        'Look in the particle view for $\\ce{H3O+}$ at that moment.',
        'The equivalence point is where the last $\\ce{H3O+}$ is used up.'
      ],
      check(state) {
        const t2 = state.table;
        const r = titratorRead(t2, 'tit');
        if (!r.indicator) return NO_DYE;
        if (r.vMl < END6) return { ok: false, notYet: true, msg: `At ${fixed(r.vMl, 1)} mL the flask is still red. Keep dispensing until its color changes.` };
        const card = cardIn(t2, 'when');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id !== 'before') return { ok: false, msg: `The color first changed at ${fixed(END6, 1)} mL. Use Undo to see what the particle view showed there.` };
        return { ok: true };
      },
      reward: {
        log: 'Methyl orange changed color before the equivalence point.',
        title: 'Endpoint',
        body: 'The volume where an indicator changes color is the endpoint. Methyl orange holds its $\\ce{H+}$ loosely, so its endpoint came at 23.5 mL, while $\\ce{H3O+}$ was still left.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const t = titratorFixture('tit', { x: 58, y: 36 }, { sys: SYS6, window: true, winW: 60, h: 68, places: 3, dyes: 2, acidName: `$0.0200\\text{ M}$ ${HCL}` });
    return {
      id: 's8-endpoint',
      title: 'Choosing an Indicator',
      choice: { slot: 'best', options: ['c-mo', 'c-ph'] },
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Matching Endpoint to Equivalence',
            body: 'In Stage 7, methyl orange’s endpoint did not land on the equivalence point. Test both indicators on this dilute $\\ce{HCl}$ to see which switches closest to equivalence.'
          }
        ],
        body: 'A good indicator switches color as close to the equivalence point as possible. Test both indicators on this dilute $\\ce{HCl}$.'
      },
      prompt: 'Which indicator changes color closest to the equivalence point of this $\\ce{HCl}$?',
      widget,
      table: tableOf({
        pieces: [
          indicatorCard('mo', MO, { x: 128, y: 22 }),
          indicatorCard('ph', PH, { x: 128, y: 50 }),
          chip('c-mo', 'Methyl orange', { x: 30, y: 36 }),
          chip('c-ph', 'Phenolphthalein', { x: 60, y: 36 })
        ],
        fixtures: [t.fixture],
        zones: { slots: [...t.slots, { id: 'best', label: 'Best indicator', at: { x: 100, y: 36 }, size: { w: 20, h: 10 } }] }
      }, 142, 72),
      hints: [
        'Dispense base until the last $\\ce{H3O+}$ is used up, and note the volume.',
        'Try each indicator in turn and note the volume at which its color first changes.',
        'Compare how far each of those volumes is from the equivalence point.'
      ],
      check(state) {
        const t2 = state.table;
        const r = titratorRead(t2, 'tit');
        if (!r.rows.length) return START;
        if (!r.indicator) return NO_DYE;
        const card = cardIn(t2, 'best');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an indicator.' };
        if (card.id !== 'c-ph') return { ok: false, msg: `Methyl orange starts to change at ${fixed(END6, 1)} mL, and ${NAOH} uses up the acid at ${fixed(EQ6, 1)} mL. Test the other indicator too.` };
        return { ok: true };
      },
      reward: {
        log: 'Phenolphthalein changed color closest to the equivalence point.',
        title: 'A Good Indicator',
        body: 'Phenolphthalein turned pink at 25.5 mL, right after the equivalence point at 25.0 mL. It holds its $\\ce{H+}$ tightly, so it lets go only when no $\\ce{H3O+}$ is left.',
        model: { type: 'verdigris-scene', scene: 'dye-compare' }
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
      body: 'A titration measures an acid by the volume of base that uses it up. A good indicator changes color right after the equivalence point.'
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
  [put('v25', 'slot:guess')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2), run('tit'))],
  [...times(ticks(EQ3), run('tit'))],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END4), run('tit')), typed('M', '0.18')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END5), run('tit')), typed('M', '0.072')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2), run('tit')), put('lose', 'slot:cause')],
  [put('mo', 'slot:tit.mouth'), ...times(ticks(END6), run('tit')), put('before', 'slot:when')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2), run('tit')), put('c-ph', 'slot:best')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2) + 6, run('tit'))],
  [...times(ticks(EQ3) + 1, run('tit'))],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END4), run('tit')), typed('M', '0.2')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END5), run('tit')), typed('M', '0.146')],
  [put('ph', 'slot:tit.mouth'), ...times(ticks(END2), run('tit')), put('gain', 'slot:cause')],
  [put('mo', 'slot:tit.mouth'), ...times(ticks(END6), run('tit')), put('at', 'slot:when')],
  [put('mo', 'slot:tit.mouth'), ...times(ticks(END6), run('tit')), put('c-mo', 'slot:best')]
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
  SYS2, SYS3, SYS4, SYS5, SYS6, GUESS_VALUE, STEP,
  answers: {
    eq2: EQ2, end2: END2, eq3: EQ3, conc4: ANS4, conc5: ANS5, eq6: EQ6, end6: END6,
    fromReading4: acidMolarity(SYS4.base, endpointMl(SYS4, PH, STEP), SYS4.acid.mL, 1)
  },
  moles: { acid3: acidMoles(SYS3), acid5: acidMoles(SYS5) }
};

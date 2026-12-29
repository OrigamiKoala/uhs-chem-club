/**
 * Unit 6 · Bench 6 — Taken Into Solution (q6-solution)
 *
 * A dosing station on the matter kit (`table/kits/matter.js`, the flask bench in `matter-flask.js`): a balance pan, a volumetric flask with a
 * mark on its neck, and a window that draws a small drop of what is in the flask, particle by particle. Seven stages and ONE click: the
 * belief that a mole of anything dissolved puts a mole of particles in the water.
 *
 *   1  four white powders into water, filed by what the window shows         -> solution, solute, solvent
 *   2  5.85 g of salt made up to 400 mL, a volume the dial lacks, typed      -> molarity
 *   3  2.00 M stock poured in, topped up to 100 mL, typed between the steps  -> dilution
 *   4  PREDICT: 0.100 mol of salt, of calcium chloride, of sugar: which puts the most particles in the water?
 *   5  TEST: the window for each, then the moles of particles in 0.100 mol of CaCl2, typed -> dissolving into ions
 *   6  salt, sugar, wax and acetone into water and into oil                  -> like dissolves like, miscible
 *   7  three sealed flasks with the same crowd of particles, ranked by molarity
 *
 * THE WRONG MODEL IS ON THE TABLE. The prediction's first card is "the same number from all three, 0.100 mol each". The window's drop
 * shows 4 formula units of each, and 8, 12 and 4 particles.
 *
 * Mass percent (CED 3.8, outside the exam) has no stage: it is logged as a gap in `docs/plans/mirrowen-world.md`.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, note, plaqueFixture, fixed, whereIs, mleadFixture } from '../../table/kits/matter.js';
import { flaskFixture, sample, flaskRead, dropFor } from '../../table/kits/matter-flask.js';
import { SOLUTES } from '../../engine/matterdata.js';
import {
  STUFF, molarityOf, countsOf, dropOf, unitsFor
} from '../../engine/matterdata-flask.js';

export const meta = { stageCount: 7 };


export const VOCABULARY = [
  { term: /\bsolutions?\b/i, introducedAt: 1 },
  { term: /\bsolutes?\b/i, introducedAt: 1 },
  { term: /\bsolvents?\b/i, introducedAt: 1 },
  { term: /\bmolarity\b/i, introducedAt: 2 },
  { term: /\bdilut/i, introducedAt: 3 },
  { term: /\blike dissolves like\b/i, introducedAt: 6 },
  { term: /\bmiscible\b/i, introducedAt: 6 },
  { term: /\bsolub/i, introducedAt: 6 }
];

/** Moles and molar mass are Tallow's; the grip between molecules is bench 2's. */
export const BUILDS_ON = ['unit01/q6-weigh', 'unit06/q2-grip'];

const SPEAKER = 'Vess';

/** Every control on this bench says what it does on its face, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit06/q6-solution';
const MOUTH = 'slot:flask.mouth';
const PAN = 'slot:flask.pan';
const GUESS_LABEL = { same: 'all three the same', salt: 'table salt', cacl2: 'calcium chloride', sugar: 'sugar' };

const CARD_Y = 62;
const cardAt = (i, x0 = 11, pitch = 19) => ({ x: x0 + i * pitch, y: CARD_Y });

/* ---- figures worked here (independent values are re-derived in tools/lib/mirrowen/q6-solution.mjs) ---- */
// Stage 1: four white powders, each as many units as the drop holds.
const POWDERS = [
  { id: 'a', sub: 'NaCl', tray: 'spread' },
  { id: 'b', sub: 'chalk', tray: 'lumps' },
  { id: 'c', sub: 'sugar', tray: 'spread' },
  { id: 'd', sub: 'sand', tray: 'lumps' }
];
const POWDER_UNITS = 6;
// Stage 2: 5.85 g of salt made up to 400 mL.
const SALT_G = 5.85;
/** Symbols for the molarity math explainers of stage 2 (`ui/math-explainer.js`). */
const MOLARITY_KEY = [['M', 'molarity: moles per liter'], ['n', 'moles of solute'], ['V', 'volume of solution, in L']];
const ASKED_ML = 400; // not a step of the Flask dial (100, 250, 500): the figure is worked past it
const FILLS = [100, 250, 500];
const M_ASKED = molarityOf('NaCl', SALT_G, ASKED_ML);
// Stage 3: 25 mL of 2.00 M concentrated solution diluted with water to 0.500 M.
const STOCK_M = 2.0;
const WANT_M = 0.5;
const START_VOL = 25;
const STEP_VOL = 20;
const MAX_POURS = 5;
const FLASK_ML = (STOCK_M * START_VOL) / WANT_M; // 100 mL final volume
const V_ASKED = FLASK_ML - START_VOL; // 75 mL water to add
const WATER_STEPS = Array.from({ length: MAX_POURS + 1 }, (_, i) => i * STEP_VOL);
const diluteM = added => (STOCK_M * START_VOL) / (START_VOL + added);
// Stage 5: 0.100 mol of each in a 500 mL flask -> moles of particles in water.
const MOLES = 0.1;
const FIVE_ML = 500;
const N_ASKED = MOLES * 3;
// Stage 6: four samples, two liquids.
const LIKE = [
  { id: 'salt', sub: 'NaCl', label: 'Salt', tray: 'water' },
  { id: 'wax', sub: 'wax', label: 'Wax', tray: 'hexane' },
  { id: 'acetone', sub: 'acetone', label: 'Acetone', tray: 'both' },
  { id: 'sugar', sub: 'sugar', label: 'Sugar', tray: 'water' }
];
const LIKE_UNITS = 4;
// Stage 7: three sealed flasks of 250 mL with the same crowd of particles.
const SEALED = [
  { id: 'x', label: 'X', sub: 'NaCl', M: 0.3 },
  { id: 'y', label: 'Y', sub: 'sugar', M: 0.6 },
  { id: 'z', label: 'Z', sub: 'CaCl2', M: 0.2 }
].map(s => ({ ...s, grams: s.M * 0.25 * STUFF[s.sub].M, mL: 250 }));
const SEALED_BY_M = [...SEALED].sort((a, b) => a.M - b.M).map(s => s.id);

const describeDrop = s => {
  const c = countsOf(dropOf({ sub: s.sub, units: unitsFor(s.M), spreads: true })).by;
  return c.molecule ? `${c.molecule} whole molecules` : `${c.cation} positive and ${c.anion} negative particles`;
};

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */

/** A sorting tray: two columns of the 16-wide cards. */
const tray = (id, label, x, w = 34, cell = 17, view = null) => ({ id, label, ...(view ? { view } : {}), at: { x, y: 27 }, size: { w, h: 43 }, cell, cellH: 19.8, padY: 1.4 });

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const fl = flaskFixture('flask', 2, 2, { keep: true });
    const cards = POWDERS.map((s, i) => sample(s.id, s.sub, `Sample ${s.id.toUpperCase()}`, cardAt(i), { units: POWDER_UNITS, shown: 'white powder' }));
    return {
      id: 's1-powders',
      title: 'Four White Powders',
      briefing: 'A solution is a uniform mixture where the solute spreads evenly throughout the solvent.',
      prompt: 'Which powders dissolve in water?',
      widget,
      table: matterTable({
        bounds: { w: 144, h: 76 },
        recorder: { at: { x: 141.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [fl.fixture],
        zones: { slots: [fl.mouth], trays: [tray('spread', 'Dissolves', 92, 32, 17, 'apart'), tray('lumps', 'Does not dissolve', 126, 32, 17, 'together')] }
      }),
      hints: [
        'Drag each sample into the flask, watch the particle view, then sort the sample into a tray.',
        'Notice whether the particles disperse through the water or remain as undissolved solid.',
        'Sort samples whose particles disperse into "Dissolves" and undissolved solids into "Does not dissolve".'
      ],
      check(state) {
        const t = state.table;
        const unfiled = POWDERS.filter(s => !t.zones.trays[whereIs(t, s.id)]);
        if (unfiled.length === POWDERS.length) return { ok: false, notYet: true, msg: 'Drag the samples into the trays.' };
        if (unfiled.length) return { ok: false, notYet: true, msg: `${t.pieces[unfiled[0].id].label} still needs a tray.` };
        const unseen = POWDERS.find(s => t.pieces[s.id].props.saw_water == null);
        if (unseen) return { ok: false, msg: `Test ${t.pieces[unseen.id].label} in the flask first.` };
        const wrong = POWDERS.find(s => whereIs(t, s.id) !== s.tray);
        if (!wrong) return { ok: true };
        const p = t.pieces[wrong.id];
        return { ok: false, msg: `${p.label} is in "${t.zones.trays[whereIs(t, wrong.id)].label}", but in the particle view its particles ${p.props.saw_water === 'spreads' ? 'dispersed through the water' : 'remained as undissolved solid'}.` };
      },
      reward: {
        log: 'Salt and sugar dissolved in water; chalk and sand remained as insoluble solids.',
        title: 'Solutions',
        body: 'A solution is a uniform mixture where the solute spreads as separate particles throughout the solvent. Dissolved salt does not vanish; its particles are still in the water.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const fl = flaskFixture('flask', 4, 2, { pan: true, fills: FILLS, fillStart: 1 });
    const plate = plaqueFixture('mass', 'Molar mass', { x: 82, y: 66 }, [STUFF.NaCl.name, `${SOLUTES.NaCl.M} g per mole`], { w: 54 });
    return {
      id: 's2-molarity',
      title: 'Salt in a Flask',
      briefing: {
        body: 'Molarity ($M$) is the moles of solute per liter of solution.',
        worked: {
          find: 'the molarity of 14.91 g of $\\ce{KCl}$ dissolved to make 0.500 L',
          key: MOLARITY_KEY,
          steps: [
            { tex: 'M = \\frac{n}{V}', say: 'Molarity counts the moles in each liter, so divide the moles by the liters.' },
            { tex: 'n = \\frac{\\hl{14.91\\text{ g}}}{\\hl{74.55\\text{ g/mol}}} = \\hl{0.200\\text{ mol}}', say: 'The moles are not given, so first turn grams into moles with the molar mass of $\\ce{KCl}$.' },
            { tex: 'M = \\frac{\\hl{0.200\\text{ mol}}}{\\hl{0.500\\text{ L}}}', say: 'Put the moles and the volume into the rule.' },
            { tex: 'M = \\hl{0.400\\text{ M}}', say: 'Divide: 0.400 moles in every liter.' }
          ]
        }
      },
      prompt: 'What is the molarity of this salt sample when dissolved to make 400 mL of solution?',
      entry: { id: 'm', label: 'Moles per liter', unit: 'mol/L' },
      widget,
      table: matterTable({
        bounds: { w: 122, h: 76 },
        layout: 'as-drawn',
        recorder: { at: { x: 119.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [sample('salt', 'NaCl', 'Salt', { x: 24, y: 65 }, { grams: SALT_G })],
        fixtures: [fl.fixture, plate],
        zones: { slots: [fl.mouth, fl.pan] }
      }),
      hints: [
        'Measure the salt on the balance, drag it into the flask, and check the molar mass on the plate.',
        'Convert the measured mass in grams into moles using the molar mass on the plate.',
        'Find how many moles of salt are in each liter when the total volume is 400 mL (0.400 L).'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'm');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter your answer in the field at the bottom.' };
        if (Math.abs(v - M_ASKED) <= 0.01) return { ok: true };
        if (t.pieces.salt.props.weighed == null) return { ok: false, msg: 'Measure the salt on the balance first.' };
        const moles = SALT_G / SOLUTES.NaCl.M;
        if (Math.abs(v - moles) <= 0.003) return { ok: false, msg: `${fixed(v, 3)} mol is the amount of salt in the flask, not the molarity for ${ASKED_ML} mL.` };
        return { ok: false, msg: `${v} M does not match ${fixed(SALT_G, 2)} g of salt dissolved in ${ASKED_ML} mL of solution.` };
      },
      reward: {
        log: '5.85 g of salt dissolved to 400 mL is 0.250 mol/L.',
        title: 'Molarity',
        body: 'Molarity ($M$) is moles of solute per liter of solution. Here 5.85 g is 0.100 mol, so dissolving it in 0.400 L (400 mL) gives 0.250 M.',
        math: (() => {
          const n = SALT_G / SOLUTES.NaCl.M;
          return {
            find: `the molarity of ${SALT_G} g of salt made up to ${ASKED_ML} mL`,
            key: MOLARITY_KEY,
            steps: [
              { tex: 'M = \\frac{n}{V}', say: 'Moles per liter, as in the example.' },
              { tex: `n = \\frac{\\hl{${SALT_G}\\text{ g}}}{\\hl{${SOLUTES.NaCl.M}\\text{ g/mol}}} = \\hl{${n.toFixed(3)}\\text{ mol}}`, say: 'Turn the weighed grams into moles with the molar mass on the plate.' },
              { tex: `V = ${ASKED_ML}\\text{ mL} = \\hl{${(ASKED_ML / 1000).toFixed(3)}\\text{ L}}`, say: 'Molarity uses liters, and 1000 mL is 1 L, so divide by 1000.' },
              { tex: `M = \\frac{\\hl{${n.toFixed(3)}\\text{ mol}}}{\\hl{${(ASKED_ML / 1000).toFixed(3)}\\text{ L}}} = \\hl{${(n / (ASKED_ML / 1000)).toFixed(3)}\\text{ M}}`, say: 'Divide the moles by the liters.' }
            ]
          };
        })()
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const fl = flaskFixture('flask', 21, 2, {
      dilute: { startM: STOCK_M, startVol: START_VOL, stepVol: STEP_VOL, maxPours: MAX_POURS, sub: 'NaCl' },
      showM: true
    });
    const plate = plaqueFixture('target', 'Target', { x: 57, y: 65 }, [`Start: ${START_VOL} mL of ${STOCK_M.toFixed(2)} M`, `Target: ${WANT_M.toFixed(3)} M`], { w: 108 });
    return {
      id: 's3-dilute',
      title: 'Diluting a Solution',
      prompt: 'How many mL of water must be added to 25 mL of 2.00 M solution to dilute it to 0.500 M?',
      entry: { id: 'ml', label: 'Water to add', unit: 'mL' },
      widget,
      table: matterTable({
        bounds: { w: 114, h: 74 },
        layout: 'as-drawn',
        recorder: { at: { x: 111.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: [],
        fixtures: [fl.fixture, plate],
        zones: {}
      }),
      hints: [
        'Press "Add Water" to add water from the dropper into the flask and watch how the molarity changes.',
        'Check the molarity just above and just below 0.500 M to see what amount of added water falls between them.',
        'Adding water keeps the moles of solute the same while increasing the total volume; remember to subtract the 25 mL already in the flask.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'ml');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter your answer in the field at the bottom.' };
        if (Math.abs(v - V_ASKED) <= 1.0) return { ok: true };
        if (Math.abs(v - FLASK_ML) <= 1.0) return { ok: false, msg: `${v} mL is the final total volume, not the amount of water added to the ${START_VOL} mL already in the flask.` };
        const lo = [...WATER_STEPS].reverse().find(s => s <= v) ?? WATER_STEPS[0];
        const hi = WATER_STEPS.find(s => s >= v) ?? WATER_STEPS[WATER_STEPS.length - 1];
        const m = added => (diluteM(added) >= 1 ? diluteM(added).toFixed(2) : diluteM(added).toFixed(3));
        const where = lo === hi ? `adding ${lo} mL reads ${m(lo)} M` : `adding ${lo} mL reads ${m(lo)} M and adding ${hi} mL reads ${m(hi)} M`;
        return { ok: false, msg: `Adding ${v} mL of water does not give 0.500 M: ${where}.` };
      },
      reward: {
        log: 'Adding 75 mL of water to 25 mL of 2.00 M solution makes 100 mL of 0.500 M.',
        title: 'Dilution',
        body: 'Adding water spreads the same moles of solute over a larger volume (dilution). By $M_1 V_1 = M_2 V_2$, 25 mL of 2.00 M reaches 0.500 M at 100 mL total, which requires adding 75 mL of water.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict',
    title: 'Which Puts More In?',
    choice: { slot: 'guess', options: ['same', 'salt', 'cacl2', 'sugar'] },
    // A PREDICT STAGE: the flask is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    prompt: 'Predict: If you dissolve 0.100 mol each of salt, calcium chloride, and sugar, which puts the most particles in water?',
    widget,
    table: matterTable({
      bounds: { w: 130, h: 74 },
      recorder: { at: { x: 127.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
      pieces: [
        note('same', 'All three put the same number in', { x: 24, y: 9 }),
        note('salt', 'Table salt ($\\ce{NaCl}$)', { x: 68, y: 9 }),
        note('cacl2', 'Calcium chloride ($\\ce{CaCl2}$)', { x: 24, y: 62 }),
        note('sugar', 'Sugar ($\\ce{C12H22O11}$)', { x: 68, y: 62 })
      ],
      fixtures: [mleadFixture('lead', { x: 46, y: 36 }, { scene: 'water', w: 64, h: 34, title: 'Watch first' })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 110, y: 36 }, size: { w: 36, h: 14 } }] }
    }),
    hints: [
      'Read all four predictions before you pick one.',
      'Think about whether each substance stays as whole molecules or splits apart in water.',
      'Pick the solute you expect to produce the most separate particles in water.'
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
      body: 'Next, dissolve each sample in the flask and count the particles in the particle view.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const fl = flaskFixture('flask', 4, 2, { volume: FIVE_ML });
    const subs = [['nacl', 'NaCl', 'Table salt'], ['cacl2', 'CaCl2', 'Calcium chloride'], ['sugar', 'sugar', 'Sugar']];
    return {
      id: 's5-ions',
      title: 'Particles in the Water',
      prompt: 'How many moles of separate particles does 0.100 mol of calcium chloride ($\\ce{CaCl2}$) put in water?',
      entry: { id: 'n', label: 'Moles of particles', unit: 'mol' },
      widget,
      table: matterTable({
        bounds: { w: 100, h: 64 },
        recorder: { at: { x: 97.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: subs.map(([id, sub, label], i) => sample(id, sub, label, { x: 88, y: 12 + i * 20 }, { moles: MOLES, units: 4, shown: '0.100 mol' })),
        fixtures: [fl.fixture],
        zones: { slots: [fl.mouth] }
      }),
      hints: [
        'Drag each sample into the flask and inspect the particle view.',
        'Count how many separate particles each formula unit breaks into in the particle view.',
        'Scale 0.100 mol by the number of separate ions each unit of $\\ce{CaCl2}$ produces.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'n');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter your answer in the field at the bottom.' };
        if (Math.abs(v - N_ASKED) <= 0.01) return { ok: true };
        if (Math.abs(v - MOLES) <= 0.01) return { ok: false, msg: `${v} mol assumes one particle per $\\ce{CaCl2}$ unit, but the particle view shows each unit splitting into more than one particle.` };
        return { ok: false, msg: `${v} mol does not match 0.100 mol of $\\ce{CaCl2}$ based on the particles shown in the particle view.` };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = guess === 'cacl2' ? 'The particle view matched your prediction. '
          : guess && GUESS_LABEL[guess] ? 'The particle view disagreed with your prediction. ' : '';
        return {
          log: '0.100 mol of $\\ce{CaCl2}$ put 0.300 mol of particles in water.',
          title: 'Dissolving Into Ions',
          body: `${verdict}Ionic salts split into separate ions when they dissolve: 1 mol of $\\ce{CaCl2}$ gives 3 mol of ions, $\\ce{NaCl}$ gives 2 mol, and sugar stays 1 mol of whole molecules.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const fl = flaskFixture('flask', 2, 2, { liquids: ['water', 'hexane'], keep: true });
    return {
      id: 's6-like',
      title: 'Water and Oil',
      prompt: 'Which samples dissolve in water, which in oil, and which in both?',
      widget,
      table: matterTable({
        bounds: { w: 150, h: 72 },
        pieces: LIKE.map((s, i) => sample(s.id, s.sub, s.label, cardAt(i), { units: LIKE_UNITS })),
        fixtures: [fl.fixture],
        zones: {
          slots: [fl.mouth],
          trays: [
            { id: 'water', label: 'Water', at: { x: 88, y: 27 }, size: { w: 23, h: 43 }, cell: 23, cellH: 19.8, padY: 1.4 },
            { id: 'hexane', label: 'Oil', at: { x: 112, y: 27 }, size: { w: 23, h: 43 }, cell: 23, cellH: 19.8, padY: 1.4 },
            { id: 'both', label: 'Both', at: { x: 136, y: 27 }, size: { w: 23, h: 43 }, cell: 23, cellH: 19.8, padY: 1.4 }
          ]
        }
      }),
      hints: [
        'Drag each sample into the flask, switch the "Liquid" dial between water and oil, then sort the sample into a tray.',
        'Watch the particle view in both water and oil to see whether each sample disperses or remains as undissolved solid.',
        'Sort each sample into the tray matching the liquid or liquids in which its particles spread out.'
      ],
      check(state) {
        const t = state.table;
        const unfiled = LIKE.filter(s => !t.zones.trays[whereIs(t, s.id)]);
        if (unfiled.length === LIKE.length) return { ok: false, notYet: true, msg: 'Drag the samples into the trays.' };
        if (unfiled.length) return { ok: false, notYet: true, msg: `${unfiled[0].label} still needs a tray.` };
        const unseen = LIKE.find(s => t.pieces[s.id].props.saw_water == null || t.pieces[s.id].props.saw_hexane == null);
        if (unseen) return { ok: false, msg: `Test ${unseen.label} in both water and oil first.` };
        const wrong = LIKE.find(s => whereIs(t, s.id) !== s.tray);
        if (!wrong) return { ok: true };
        const p = t.pieces[wrong.id];
        const wDesc = p.props.saw_water === 'spreads' ? 'disperses in water' : 'remains undissolved in water';
        const oDesc = p.props.saw_hexane === 'spreads' ? 'disperses in oil' : 'remains undissolved in oil';
        return { ok: false, msg: `${p.label} is in "${t.zones.trays[whereIs(t, wrong.id)].label}", but in the particle view it ${wDesc} and ${oDesc}.` };
      },
      reward: {
        log: 'Salt and sugar dissolved in water, wax in oil, and acetone in both.',
        title: 'Like Dissolves Like',
        body: 'Like dissolves like: solubility depends on matching intermolecular attractions. Polar salt and sugar are soluble in water, nonpolar wax in oil, and acetone is miscible with both.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const fl = flaskFixture('flask', 24, 2, { volume: 250, count: true });
    const subNames = { NaCl: 'table salt ($\\ce{NaCl}$)', sugar: 'sugar', CaCl2: '$\\ce{CaCl2}$' };
    const pos = [{ x: 24, y: 66 }, { x: 60, y: 66 }, { x: 96, y: 66 }];
    const cards = SEALED.map((s, i) => sample(s.id, s.sub, s.label, pos[i], { made: true, grams: s.grams, mL: s.mL, units: unitsFor(s.M), shown: subNames[s.sub] }));
    return {
      id: 's8-sealed',
      title: 'Three Sealed Flasks',
      prompt: 'With 12 dissolved particles in every drop, order the flasks from fewest moles of original solute dissolved to most.',
      widget,
      table: matterTable({
        bounds: { w: 122, h: 78 },
        layout: 'as-drawn',
        recorder: { at: { x: 119.4, y: 1.9 }, size: { w: 5, h: 3.4 } },
        pieces: cards,
        fixtures: [fl.fixture],
        zones: {
          slots: [fl.mouth],
          rail: { at: { x: 61, y: 66 }, size: { w: 112, h: 16 }, labelLift: 3.2, first: 'Fewest solute moles', last: 'Most solute moles', items: SEALED.map(s => s.id) }
        }
      }),
      hints: [
        'Drag each flask card onto the flask\'s mouth to inspect its drop, then order them on the rail.',
        'All three drops hold the same total particle concentration (12 particles), so compare how many particles each compound breaks into.',
        'A compound that splits into more ions needs fewer dissolved units to produce the same 12 particles in the drop.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Place all three flasks on the rail.' };
        if (order.join() === SEALED_BY_M.join()) return { ok: true };
        const k = order.findIndex((id, i) => i > 0 && SEALED.find(s => s.id === order[i - 1]).M > SEALED.find(s => s.id === id).M);
        if (k < 1) return { ok: false, msg: 'Check the order of the flasks on the rail.' };
        const a = SEALED.find(s => s.id === order[k - 1]);
        const b = SEALED.find(s => s.id === order[k]);
        return { ok: false, msg: `${a.label} is left of ${b.label}, yet ${a.label}'s drop has ${describeDrop(a)} while ${b.label}'s has ${describeDrop(b)}.` };
      },
      get reward() {
        const same = countsOf(dropOf({ sub: SEALED[0].sub, units: unitsFor(SEALED[0].M), spreads: true })).total;
        return {
          log: `Every drop held ${same} particles, from 0.200 M $\\ce{CaCl2}$, 0.300 M $\\ce{NaCl}$, and 0.600 M sugar.`,
          title: 'Same Particle Count, Fewer Solute Units',
          body: `All three drops have the same total particle concentration (${same} particles), because fewer units of $\\ce{CaCl2}$ (3 ions each) or $\\ce{NaCl}$ (2 ions each) are needed than whole sugar molecules to put the same number of particles in water.`
        };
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
      body: 'A solute dissolves by spreading as separate particles through a solvent, and ionic salts split into ions. Molarity is moles per liter of solution, dilution keeps solute moles constant ($M_1 V_1 = M_2 V_2$), and like dissolves like.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });

const filePowders = tray => POWDERS.flatMap(s => [put(s.id, MOUTH), put(s.id, `tray:${tray(s)}`)]);

export const SOLUTIONS = [
  filePowders(s => s.tray),
  [put('salt', PAN), put('salt', MOUTH), dial('flask', 'fill', 2), typed('m', '0.250')],
  [{ run: 'flask' }, { run: 'flask' }, { run: 'flask' }, { run: 'flask' }, typed('ml', '75')],
  [put('same', 'slot:guess')],
  [put('cacl2', MOUTH), typed('n', '0.300')],
  LIKE.flatMap(s => [dial('flask', 'solvent', 1), put(s.id, MOUTH), dial('flask', 'solvent', 2), put(s.id, `tray:${s.tray}`)]),
  [...SEALED.map(s => put(s.id, MOUTH)), ...SEALED_BY_M.map((id, i) => put(id, `rail:${i}`))]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  POWDERS.flatMap(s => [put(s.id, MOUTH), put(s.id, `tray:${s.id === 'a' ? 'lumps' : s.tray}`)]),
  [put('salt', PAN), put('salt', MOUTH), typed('m', '0.100')],
  [{ run: 'flask' }, typed('ml', '100')],
  [],
  [put('cacl2', MOUTH), typed('n', '0.100')],
  LIKE.flatMap(s => [dial('flask', 'solvent', 1), put(s.id, MOUTH), dial('flask', 'solvent', 2), put(s.id, `tray:${s.id === 'salt' ? 'both' : s.tray}`)]),
  [...SEALED.map(s => put(s.id, MOUTH)), ...['y', 'x', 'z'].map((id, i) => put(id, `rail:${i}`))]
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
  POWDERS, SALT_G, M_ASKED, ASKED_ML, STOCK_M, WANT_M, START_VOL, STEP_VOL, FLASK_ML, V_ASKED, WATER_STEPS, MOLES, N_ASKED, LIKE, SEALED, SEALED_BY_M, FIVE_ML, POWDER_UNITS, LIKE_UNITS
};
export { flaskRead, dropFor };

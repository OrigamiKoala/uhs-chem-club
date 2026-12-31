/**
 * Unit 7 · After the Reaction (q11-leftover)
 *
 * What is in the vessel once the mixing is done: how concentrated each ion is now, which ion was left over, and how much there must have
 * been to begin with. ONE belief it breaks: that a reaction uses up everything that was put in.
 *
 *   1  two solutions that do not react, mixed: each ion in the new volume                          -> mixing dilutes both
 *   2  one ion from three salts                                                                    -> count that ion from every source
 *   3  a precipitate forms: how concentrated is the ion that was left over?                        -> excess, in the total volume
 *   4  from the mass of a dry precipitate back to the metal in the sample                          -> gravimetric analysis
 *   5  PREDICT AND TEST five mistakes in that analysis: too high or too low?                       -> which way the mass moves
 *   6  solid collected against volume added: where the line bends                                  -> the reactant that runs out changes
 *   7  gases before and after a reaction at the same temperature and pressure                      -> count the leftover gas too
 *   8  a gas taken up by a solution                                                                -> volume lost to moles used
 *   9  SEALED: which sulfate is it?
 *
 * The vessels are `kits/pot-predict.js`, the balance, the syringe and the bend graph `kits/pot-weigh.js`. This quest pays no XP, writes no
 * Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { potTable, plaqueFixture, tag, numCard } from '../../table/kits/pot.js';
import { mixpotFixture, mixpotRead } from '../../table/kits/pot-predict.js';
import { SOLID_TINT, stationFixture, stationRead, stationTodo, bendFixture, bendRows } from '../../table/kits/pot-weigh.js';
import { fineMass } from '../../engine/reactdata.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [{ term: /\bgravimetric analysis\b/i, introducedAt: 4 }];

/** Which solids form, limiting reactants, molarity as moles per liter, and equations worked out from formulas. */
export const BUILDS_ON = ['unit07/q5-ionic', 'unit07/q6-stoich', 'unit07/q12-predict'];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }
const widget = { type: 'table', label: 'The bench' };

/* ---- the amounts (independent values are worked in tools/lib/kettle-q11-leftover-checks.mjs) ---- */
// Stage 1: 100.0 mL of 0.300 M NaCl and 200.0 mL of 0.150 M KNO3. Each particle stands for 0.0100 mol.
const MIX = { name: 'Mixture', before: [['Na+', 3, 'aq'], ['Cl-', 3, 'aq'], ['K+', 3, 'aq'], ['NO3-', 3, 'aq']], after: [['Na+', 3, 'aq'], ['Cl-', 3, 'aq'], ['K+', 3, 'aq'], ['NO3-', 3, 'aq']] };
const NA = { mL: 100, M: 0.3, other: 200 }; const NA_M = NA.M * NA.mL / (NA.mL + NA.other);
const NA_CARDS = [{ id: 'c1', M: '0.300 M' }, { id: 'c2', M: '0.150 M' }, { id: 'c3', M: '0.100 M' }];
// Stage 2: 0.10 mol NaCl, 0.20 mol MgCl2 and 0.10 mol FeCl3 in 2.00 L. Each particle stands for 0.10 mol.
const SALTS = { name: 'Salts', before: [['NaCl', 1, 's'], ['MgCl2', 2, 's'], ['FeCl3', 1, 's']], after: [['Na+', 1, 'aq'], ['Mg 2+', 2, 'aq'], ['Fe 3+', 1, 'aq'], ['Cl-', 8, 'aq']] };
const CL_M = (1 + 2 * 2 + 3) * 0.1 / 2;
// Stage 3: 100.0 mL of 0.30 M CuSO4 and 100.0 mL of 0.40 M NaOH. Each particle stands for 0.010 mol.
const RINSE = { name: 'Rinse water', before: [['Cu 2+', 3, 'aq'], ['SO4 2-', 3, 'aq'], ['Na+', 4, 'aq'], ['OH-', 4, 'aq']], after: [['Cu(OH)2', 2, 's'], ['Cu 2+', 1, 'aq'], ['SO4 2-', 3, 'aq'], ['Na+', 4, 'aq']] };
const CU_LEFT = (0.03 - 0.04 / 2) / 0.2;
// Stage 4: 0.4878 g of dry Cu(OH)2 from 250.0 mL of rinse water.
const GRAV = { g: 0.488, L: 0.25, f: 'Cu(OH)2' };
const GRAV_M = GRAV.g / fineMass(GRAV.f) / GRAV.L;
// Stage 5: the same analysis with one mistake; `extra` grams on the balance that should not be there, or missing.
const gravM = g => (g / fineMass(GRAV.f) / GRAV.L);
const FAULTS = [
  { name: 'A', words: 'Some solid was spilled before it was measured', extra: -0.06, way: 'low', fill: 0.5 },
  { name: 'B', words: 'The solid was not rinsed, so sodium sulfate dried on it', extra: 0.05, way: 'high', fill: 0.75 },
  { name: 'C', words: 'The solid was still wet', extra: 0.11, way: 'high', fill: 0.8 },
  { name: 'D', words: 'Bits of copper metal were mixed in with it', extra: 0.08, way: 'high', fill: 0.75, tint: SOLID_TINT.cuoh2Copper },
  { name: 'E', words: 'The solid was rinsed twice with water', extra: 0, way: 'right', fill: 0.7 }
];
const FAULT_TRAYS = [{ id: 'high', label: 'Too high' }, { id: 'low', label: 'Too low' }, { id: 'right', label: 'Unchanged' }];
// Stage 6: 0.200 M Na2CO3 into 50.0 mL of a CaCl2 solution; the line bends at 30.0 mL.
const BEND = { mL: 30, M: 0.2, sample: 50 };
const BEND_G = BEND.M * fineMass('CaCO3') / 1000;                // grams of CaCO3 for each mL added
const BEND_ANS = BEND.mL * BEND.M / BEND.sample;
// Stage 7: 40 mL of CO and 40 mL of O2. Each molecule stands for 10 mL.
const FURNACE = { name: 'Furnace gas', before: [['CO', 4, 'g'], ['O2', 4, 'g']], after: [['CO2', 4, 'g'], ['O2', 2, 'g']] };
const GAS_ML = 60;
// Stage 8: 49.0 mL of CO2 taken up at 24.5 L/mol.
const TAKEN = { before: 100, after: 51, molar: 24.5 };
const OH_MOL = 2 * (TAKEN.before - TAKEN.after) / 1000 / TAKEN.molar;
// Stage 9: 0.710 g of a sulfate gives 1.167 g of BaSO4.
const SULFATE = { g: 0.71, solid: 1.167 };
const SULFATES = [{ id: 'na', f: 'Na2SO4' }, { id: 'mg', f: 'MgSO4' }, { id: 'k', f: 'K2SO4' }, { id: 'cu', f: 'CuSO4' }];
const SULFATE_MM = SULFATE.g / (SULFATE.solid / fineMass('BaSO4'));

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, w, h) => potTable({ layout: 'as-drawn', ...spec, bounds: { w, h } }, { recorder: { at: { x: w - 3, y: 2.4 }, size: { w: 5, h: 3.4 } } });
const inSlot = (t, slot) => Object.values(t.pieces).find(p => p.zone === `slot:${slot}`) || null;
const trayOf = (t, id) => ((t.pieces[id]?.zone || '').startsWith('tray:') ? t.pieces[id].zone.slice(5) : null);
const near = (v, want, tol) => Math.abs(v - want) <= tol;
const MASS_KEY = [['n', 'moles'], ['m', 'mass, in g'], ['V', 'volume, in L']];

/* ------------------------------------------------------------------
   THE NINE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => ({
    id: 's1-mix',
    title: 'Two Solutions, One Volume',
    choice: { slot: 'na', options: NA_CARDS.map(c => c.id) },
    briefing: {
      speaker: SPEAKER,
      title: 'Mixing Dilutes Both',
      body: 'When two solutions mix and nothing reacts, every ion keeps its moles. But those ions now share the volume of both solutions together, so each one is less concentrated.',
      parts: [
        { title: 'Nothing Reacts Here', body: 'Sodium chloride and potassium nitrate make no solid, no water and no gas. So the ions after mixing are the ions from before.' },
        { title: 'The Volume Changes', body: 'Molarity is moles divided by liters. The moles of $\\ce{Na+}$ stay the same, but the volume is now the two volumes added together.' },
        { title: 'Reading the Vessel', body: 'Each particle drawn stands for $0.0100\\text{ mol}$ of that ion. Choose an answer, then mix and check it by counting.' }
      ]
    },
    prompt: 'What is the concentration of $\\ce{Na+}$ after the two solutions are mixed?',
    widget,
    table: tbl({
      pieces: NA_CARDS.map((c, i) => tag(c.id, c.M, { x: 24 + i * 40, y: 82 })),
      fixtures: [
        mixpotFixture('mix', { x: 48, y: 28 }, { cases: [{ ...MIX, read: ['100.0 + 200.0 mL', '300.0 mL'] }], w: 90, title: 'Mixing vessel', gate: { slots: ['na'] }, gateMsg: 'Choose a concentration first, then mix.' }),
        plaqueFixture('ref', 'Before', { x: 121, y: 28 }, ['100.0 mL of 0.300 M NaCl', '200.0 mL of 0.150 M $\\ce{KNO3}$', '1 particle = 0.0100 mol'], { w: 50 })
      ],
      zones: { slots: [{ id: 'na', label: '$\\ce{Na+}$ after mixing', at: { x: 64, y: 64 }, size: { w: 28, h: 12 } }] }
    }, 148, 89),
    hints: [
      'Count the sodium ions before and after mixing.',
      'Compare the volume they share after mixing with the volume they had at first.',
      'The moles stay the same, so a volume three times as large gives a smaller concentration.'
    ],
    check(state) {
      const t = state.table; const p = inSlot(t, 'na');
      if (!p) return { ok: false, notYet: true, msg: 'Choose a concentration.' };
      if (!mixpotRead(t, 'mix').ran) return { ok: false, notYet: true, msg: 'Press "Mix" to test your answer.' };
      if (p.id === 'c3') return { ok: true };
      return { ok: false, msg: p.id === 'c1' ? 'At 0.300 M, 300.0 mL would hold 0.0900 mol of sodium ions. The vessel shows 0.0300 mol.' : 'At 0.150 M, 300.0 mL would hold 0.0450 mol of sodium ions. The vessel shows 0.0300 mol.' };
    },
    reward: {
      log: '0.0300 mol of $\\ce{Na+}$ in 300.0 mL is 0.100 M.',
      title: 'Same Moles, More Volume',
      body: 'The three sodium particles were there before and after. They now share $300.0\\text{ mL}$, not $100.0\\text{ mL}$, so the concentration fell to one third.',
      math: {
        find: 'the concentration of $\\ce{Na+}$ after mixing', key: MASS_KEY,
        steps: [
          { tex: 'n = \\hl{0.300\\text{ M}} \\times \\hl{0.1000\\text{ L}} = \\hl{0.0300\\text{ mol}}', say: 'Find the moles of sodium ions in the first solution.' },
          { tex: 'V = \\hl{0.1000} + \\hl{0.2000} = \\hl{0.3000\\text{ L}}', say: 'The ions now share both volumes.' },
          { tex: '[\\ce{Na+}] = \\frac{\\hl{0.0300\\text{ mol}}}{\\hl{0.3000\\text{ L}}} = \\hl{0.100\\text{ M}}', say: 'Divide the moles by the total volume.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 2 */
  (() => ({
    id: 's2-sources',
    title: 'One Ion From Three Salts',
    briefing: {
      speaker: SPEAKER,
      title: 'Count the Ion, Not the Salt',
      body: 'Three salts dissolved in the same water all release chloride ions. The concentration of $\\ce{Cl-}$ comes from all of them together.',
      parts: [
        { title: 'Each Salt Gives Its Own Share', body: 'The formula says how many chloride ions one unit releases. $\\ce{NaCl}$ gives one, $\\ce{MgCl2}$ gives two and $\\ce{FeCl3}$ gives three.' },
        { title: 'Then Add Them Up', body: 'A chloride ion from one salt is no different from a chloride ion from another. Add all the moles, then divide by the one volume they share.' }
      ],
      worked: {
        find: 'the concentration of $\\ce{NO3-}$ from two salts in $1.00\\text{ L}$',
        steps: [
          { tex: '0.20\\text{ mol }\\ce{KNO3} \\rightarrow \\hl{0.20\\text{ mol }\\ce{NO3-}}', say: 'One unit of potassium nitrate releases one nitrate ion.' },
          { tex: '0.10\\text{ mol }\\ce{Ca(NO3)2} \\rightarrow \\hl{0.20\\text{ mol }\\ce{NO3-}}', say: 'One unit of calcium nitrate releases two.' },
          { tex: '[\\ce{NO3-}] = \\frac{\\hl{0.40\\text{ mol}}}{\\hl{1.00\\text{ L}}} = \\hl{0.40\\text{ M}}', say: 'Add the moles, then divide by the volume.' }
        ]
      }
    },
    prompt: 'What is the concentration of $\\ce{Cl-}$ once all three salts have dissolved?',
    entry: { id: 'cl', label: 'Chloride', unit: 'M' },
    widget,
    table: tbl({
      fixtures: [
        mixpotFixture('mix', { x: 48, y: 28 }, { cases: [SALTS], w: 90, runLabel: 'Dissolve', title: 'Three salts in water' }),
        plaqueFixture('ref', 'The vessel', { x: 120, y: 28 }, ['2.00 L of solution', '1 particle = 0.10 mol', '1 formula unit = 0.10 mol'], { w: 46 })
      ],
      zones: {}
    }, 146, 56),
    hints: [
      'Press "Dissolve" and count the chloride ions.',
      'Compare how many chloride ions each formula releases.',
      'Turn the count into moles first, and remember that there are 2.00 L of solution.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'cl');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the concentration of chloride ions.' };
      if (near(v, CL_M, 0.005)) return { ok: true };
      if (near(v, 0.2, 0.005)) return { ok: false, msg: '0.20 M counts one chloride ion for each unit of salt. The vessel shows more than four chloride ions.' };
      if (near(v, 0.8, 0.005)) return { ok: false, msg: '0.80 is the number of moles of chloride ions. They are spread through 2.00 L.' };
      return { ok: false, msg: `At ${v} M, 2.00 L would hold ${(v * 2).toFixed(2)} mol of chloride ions. Count what the vessel shows.` };
    },
    reward: {
      log: '0.80 mol of $\\ce{Cl-}$ in 2.00 L is 0.40 M.',
      title: 'Every Source Counts',
      body: 'The salts released $0.10$, $0.40$ and $0.30\\text{ mol}$ of chloride. Together that is $0.80\\text{ mol}$ in $2.00\\text{ L}$.',
      math: {
        find: 'the concentration of $\\ce{Cl-}$ from three salts',
        steps: [
          { tex: '1(0.10) + 2(0.20) + 3(0.10) = \\hl{0.80\\text{ mol}}', say: 'Multiply each salt by the chloride ions in its formula, and add.' },
          { tex: '[\\ce{Cl-}] = \\frac{\\hl{0.80\\text{ mol}}}{\\hl{2.00\\text{ L}}} = \\hl{0.40\\text{ M}}', say: 'All of them share the same 2.00 L.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 3 */
  (() => ({
    id: 's3-left',
    title: 'Still in the Water',
    briefing: {
      speaker: SPEAKER,
      title: 'After the Solid Forms',
      body: 'Sodium hydroxide takes copper ions out of rinse water as solid $\\ce{Cu(OH)2}$. If the hydroxide runs out first, some copper ions are left behind in the water.',
      parts: [
        { title: 'Find What Runs Out', body: 'Each $\\ce{Cu^{2+}}$ needs two $\\ce{OH-}$. Compare the moles of both ions to see which is the limiting reactant.' },
        { title: 'Then Look at the Rest', body: 'The other ion is in excess. Subtract what reacted from what was there, and divide by the total volume of the two solutions.' }
      ],
      worked: {
        find: 'the $\\ce{Ag+}$ left when $0.050\\text{ mol}$ meets $0.020\\text{ mol}$ of $\\ce{CO3^{2-}}$ in $0.500\\text{ L}$',
        steps: [
          { tex: '\\ce{2Ag+ + CO3^{2-} -> Ag2CO3}', say: 'Start with the equation: two silver ions for each carbonate ion.' },
          { tex: '\\hl{0.020} \\times \\hl{2} = \\hl{0.040\\text{ mol }\\ce{Ag+}}', say: 'All the carbonate reacts, and takes twice as many silver ions with it.' },
          { tex: '\\hl{0.050} - \\hl{0.040} = \\hl{0.010\\text{ mol}}', say: 'Subtract what reacted. This much silver is still dissolved.' },
          { tex: '[\\ce{Ag+}] = \\frac{\\hl{0.010\\text{ mol}}}{\\hl{0.500\\text{ L}}} = \\hl{0.020\\text{ M}}', say: 'Divide by the volume of the whole mixture.' }
        ]
      }
    },
    prompt: 'What is the concentration of $\\ce{Cu^{2+}}$ left in the water?',
    entry: { id: 'cu', label: 'Copper ions left', unit: 'M' },
    widget,
    table: tbl({
      fixtures: [
        mixpotFixture('mix', { x: 48, y: 28 }, { cases: [{ ...RINSE, read: ['100.0 + 100.0 mL', '200.0 mL'] }], w: 90, title: 'Rinse water and sodium hydroxide' }),
        plaqueFixture('ref', 'Before', { x: 122, y: 28 }, ['100.0 mL of 0.30 M $\\ce{CuSO4}$', '100.0 mL of 0.40 M NaOH', '1 particle = 0.010 mol'], { w: 52 })
      ],
      zones: {}
    }, 150, 56),
    hints: [
      'Press "Mix" and see which ions went into the solid.',
      'Count the copper ions still dissolved, and turn that count into moles.',
      'The ions that are left share the volume of both solutions together.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'cu');
      if (v == null || !(v >= 0)) return { ok: false, notYet: true, msg: 'Enter the concentration of copper ions left.' };
      if (near(v, CU_LEFT, 0.0011)) return { ok: true };
      if (v === 0) return { ok: false, msg: 'The vessel still shows a copper ion that is not in the solid.' };
      if (near(v, 0.1, 0.002)) return { ok: false, msg: '0.10 M would be right in 100.0 mL. The vessel now holds 200.0 mL.' };
      if (near(v, 0.15, 0.002)) return { ok: false, msg: '0.15 M is the copper before any solid formed.' };
      return { ok: false, msg: `At ${v} M, 200.0 mL would hold ${(v * 0.2).toFixed(3)} mol of copper ions. Count what the vessel shows.` };
    },
    reward: {
      log: '0.010 mol of $\\ce{Cu^{2+}}$ left in 200.0 mL is 0.050 M.',
      title: 'Not All of It Was Used',
      body: 'The hydroxide ran out after taking $0.020\\text{ mol}$ of copper. The other $0.010\\text{ mol}$ is still in the water, so this rinse water is not clean yet.',
      math: {
        find: 'the $\\ce{Cu^{2+}}$ left after the reaction',
        steps: [
          { tex: 'n_{\\ce{Cu^{2+}}} = 0.30 \\times 0.1000 = 0.030\\text{ mol}', say: 'Start with the moles of copper ions.' },
          { tex: 'n_{\\ce{OH-}} = 0.40 \\times 0.1000 = \\hl{0.040\\text{ mol}}', say: 'Do the same for the hydroxide.' },
          { tex: '\\frac{\\hl{0.040}}{\\hl{2}} = \\hl{0.020\\text{ mol }\\ce{Cu^{2+}}}\\text{ used}', say: 'Two hydroxide ions go with each copper ion, so the hydroxide runs out first.' },
          { tex: '[\\ce{Cu^{2+}}] = \\frac{\\hl{0.030 - 0.020}}{\\hl{0.2000\\text{ L}}} = \\hl{0.050\\text{ M}}', say: 'Divide what is left by the total volume.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 4 */
  (() => ({
    id: 's4-mass',
    title: 'Back From the Solid',
    briefing: {
      speaker: SPEAKER,
      title: 'Gravimetric Analysis',
      body: 'Gravimetric analysis finds how much of an ion was dissolved by turning all of it into a solid. The mass of the dry solid leads back to the moles of the ion.',
      parts: [
        { title: 'Take All of It Out', body: 'You saw that copper stays behind if the hydroxide runs out. So this time the hydroxide is in excess, and every copper ion ends up in the solid.' },
        { title: 'Filter, Rinse, Dry', body: 'The solid is caught on filter paper, rinsed with water and dried. Then its mass is measured.' },
        { title: 'Work Back', body: 'Grams of solid give moles of solid. Each $\\ce{Cu(OH)2}$ holds one copper ion, so those are also the moles of copper in the sample.' }
      ],
      worked: {
        find: 'the molarity of $\\ce{Ag+}$ if $100.0\\text{ mL}$ gives $0.287\\text{ g}$ of $\\ce{AgCl}$',
        steps: [
          { tex: 'n = \\frac{\\hl{0.287\\text{ g}}}{\\hl{143.32\\text{ g/mol}}} = \\hl{0.00200\\text{ mol}}', say: 'The molar mass of the solid turns its grams into moles.' },
          { tex: 'n_{\\ce{Ag+}} = \\hl{0.00200\\text{ mol}}', say: 'Each unit of silver chloride holds one silver ion.' },
          { tex: '[\\ce{Ag+}] = \\frac{\\hl{0.00200\\text{ mol}}}{\\hl{0.1000\\text{ L}}} = \\hl{0.0200\\text{ M}}', say: 'Divide by the volume of the sample, not the volume after mixing.' }
        ]
      }
    },
    prompt: 'What was the concentration of $\\ce{Cu^{2+}}$ in the 250.0 mL sample?',
    entry: { id: 'cu', label: 'Copper in the sample', unit: 'M' },
    widget,
    table: tbl({
      fixtures: [
        stationFixture('bal', { x: 36, y: 31 }, {
          art: 'filter', title: 'Filter and balance', stepLabel: 'Solid', runLabel: 'Measure', body: 31,
          samples: [{ name: 'Rinse water', steps: [{ name: 'Wet', reads: [['Mass', '1.306 g']], fill: 0.95, tint: SOLID_TINT.cuoh2Wet }, { name: 'Dry', reads: [['Mass', `${GRAV.g.toFixed(3)} g`]], fill: 0.7, tint: SOLID_TINT.cuoh2 }] }]
        }),
        plaqueFixture('ref', 'What was done', { x: 109, y: 31 }, ['Sample: 250.0 mL of rinse water', 'Excess NaOH was added', 'Solid: $\\ce{Cu(OH)2}$, 97.56 g/mol'], { w: 62 })
      ],
      zones: {}
    }, 144, 62),
    hints: [
      'Measure the solid both wet and dry, and decide which mass is only copper hydroxide.',
      'Turn grams of solid into moles with its molar mass.',
      'Each unit of the solid came from one copper ion, and the sample was 0.2500 L.'
    ],
    check(state) {
      const t = state.table; const v = entryNumber(t, 'cu');
      if (!stationRead(t, 'bal').took(0, 1)) return { ok: false, notYet: true, msg: 'Measure the dry solid first.' };
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the concentration of copper ions in the sample.' };
      if (near(v, GRAV_M, 0.0003)) return { ok: true };
      if (near(v, 1.306 / fineMass(GRAV.f) / GRAV.L, 0.001)) return { ok: false, msg: `${v} M comes from the wet solid, and part of that mass is water.` };
      if (near(v, 0.005, 0.0001)) return { ok: false, msg: '0.005 is the amount of copper in moles. The sample was 0.2500 L.' };
      return { ok: false, msg: `At ${v} M, the sample would have given ${(v * GRAV.L * fineMass(GRAV.f)).toFixed(3)} g of dry solid. The balance reads ${GRAV.g.toFixed(3)} g.` };
    },
    reward: {
      log: '0.488 g of $\\ce{Cu(OH)2}$ is 0.00500 mol, so the sample was 0.0200 M.',
      title: 'From Grams Back to Ions',
      body: 'Every copper ion in the sample was caught in the solid. That is what makes gravimetric analysis work: the solid\'s mass counts the ions that were dissolved.',
      math: {
        find: 'the molarity of $\\ce{Cu^{2+}}$ in the sample',
        steps: [
          { tex: 'n = \\frac{\\hl{0.488\\text{ g}}}{\\hl{97.56\\text{ g/mol}}} = \\hl{0.00500\\text{ mol}}', say: 'Use the dry mass and the molar mass of the solid.' },
          { tex: 'n_{\\ce{Cu^{2+}}} = \\hl{0.00500\\text{ mol}}', say: 'One copper ion is in each unit of $\\ce{Cu(OH)2}$.' },
          { tex: '[\\ce{Cu^{2+}}] = \\frac{\\hl{0.00500\\text{ mol}}}{\\hl{0.2500\\text{ L}}} = \\hl{0.0200\\text{ M}}', say: 'Divide by the volume of the sample.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 5 */
  (() => ({
    id: 's5-mistake',
    title: 'Too High or Too Low?',
    briefing: {
      speaker: SPEAKER,
      title: 'Follow the Mistake to the Balance',
      body: 'The answer comes from the mass on the balance. Ask what each mistake adds to that mass or takes away from it.',
      parts: [
        { title: 'The Balance Cannot Tell', body: 'A balance reads everything on it. Water, dried salt or bits of metal all count as if they were copper hydroxide.' },
        { title: 'Predict, Then Test', body: 'Sort all five mistakes. Then measure the solid from each and compare it with the careful result: $0.488\\text{ g}$ and $0.0200\\text{ M}$.' }
      ]
    },
    prompt: 'Does each mistake make the copper concentration come out too high, too low, or unchanged?',
    widget,
    table: tbl({
      pieces: FAULTS.map((q, i) => numCard(`m${q.name}`, q.name, { x: 12 + i * 18, y: 72 }, 0)),
      fixtures: [
        stationFixture('bal', { x: 45, y: 32 }, {
          art: 'filter', title: 'Filter and balance', sampleLabel: 'Mistake', runLabel: 'Measure', body: 32, gate: { placed: FAULTS.map(q => `m${q.name}`) }, gateMsg: 'Sort all five mistakes first, then measure to test your answers.',
          samples: FAULTS.map(q => ({ name: q.name, words: q.words, steps: [{ name: 'Dry', reads: [['Mass', `${(GRAV.g + q.extra).toFixed(3)} g`], ['Worked out', `${gravM(GRAV.g + q.extra).toFixed(4)} M`]], fill: q.fill, tint: q.tint || SOLID_TINT.cuoh2 }] }))
        })
      ],
      zones: { trays: FAULT_TRAYS.map((tr, i) => ({ id: tr.id, label: tr.label, at: { x: 121, y: 17 + i * 25 }, size: { w: 53, h: 20.4 }, cell: 17.6, cellH: 10.2 })) }
    }, 149, 82),
    hints: [
      'Turn the Mistake dial and read what went wrong each time.',
      'Decide whether the balance would read more or less than the copper hydroxide alone.',
      'Copper hydroxide does not dissolve in water, so think about what a rinse can and cannot remove.'
    ],
    check(state) {
      const t = state.table; const open = FAULTS.find(q => !trayOf(t, `m${q.name}`));
      if (open) return { ok: false, notYet: true, msg: `Mistake ${open.name} is not in a tray yet.` };
      const todo = stationTodo(t, 'bal'); if (todo) return { ok: false, notYet: true, msg: `Measure the solid from mistake ${todo.sample.name} before you submit.` };
      const wrong = FAULTS.find(q => trayOf(t, `m${q.name}`) !== q.way);
      return wrong ? { ok: false, msg: `Mistake ${wrong.name} gave ${gravM(GRAV.g + wrong.extra).toFixed(4)} M. The careful result was 0.0200 M.` } : { ok: true };
    },
    reward: {
      log: 'Spilled: too low. Unrinsed, wet or mixed with metal: too high. Rinsed twice: unchanged.',
      title: 'More Mass, Higher Answer',
      body: 'Anything extra on the balance is counted as copper hydroxide and pushes the answer up, while solid that was lost pulls it down. Rinsing twice was safe only because this solid does not dissolve.'
    }
  }))(),

  /* ---------------------------------------------------------------- 6 */
  (() => ({
    id: 's6-bend',
    title: 'Where the Line Bends',
    briefing: {
      speaker: SPEAKER,
      title: 'Reading a Reaction Off a Graph',
      body: 'Add sodium carbonate to a calcium chloride solution, a little more each time, and measure the solid collected. The graph rises, then goes flat.',
      parts: [
        { title: 'While It Rises', body: 'Calcium ions are in excess at first. Every carbonate ion added finds a calcium ion, so more solution gives more solid.' },
        { title: 'Where It Goes Flat', body: 'Once the calcium ions have all reacted, adding more carbonate makes no more solid. At the bend, both ions have just run out together.' },
        { title: 'Use the Bend', body: 'The volume at the bend tells you the moles of carbonate that matched the calcium exactly. The equation is $\\ce{Ca^{2+} + CO3^{2-} -> CaCO3}$.' }
      ]
    },
    prompt: 'What is the concentration of $\\ce{Ca^{2+}}$ in the 50.0 mL sample?',
    entry: { id: 'ca', label: 'Calcium in the sample', unit: 'M' },
    widget,
    table: tbl({
      fixtures: [
        bendFixture('solid', { x: 48, y: 36 }, { bendMl: BEND.mL, perMl: BEND_G, dialLabel: '0.200 M sodium carbonate', w: 90, h: 68, title: 'Solid collected' }),
        plaqueFixture('ref', 'Each run', { x: 121, y: 36 }, ['50.0 mL of the sample', 'then 0.200 M $\\ce{Na2CO3}$', '1 mol $\\ce{Ca^{2+}}$ : 1 mol $\\ce{CO3^{2-}}$'], { w: 50 })
      ],
      zones: {}
    }, 150, 72),
    hints: [
      'Collect the solid at every volume and look at the shape of the graph.',
      'Read the volume of sodium carbonate where the rising line meets the flat one.',
      'At that volume the moles of carbonate added equal the moles of calcium that were in the sample.'
    ],
    check(state) {
      const t = state.table; const v = entryNumber(t, 'ca'); const rows = bendRows(t, 'solid');
      if (rows.filter(r => r.mL < BEND.mL).length < 2 || rows.filter(r => r.mL >= BEND.mL).length < 2) return { ok: false, notYet: true, msg: 'Collect the solid at more volumes, until the graph shows a rise and a flat part.' };
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the concentration of calcium ions.' };
      if (near(v, BEND_ANS, 0.002)) return { ok: true };
      if (near(v, 0.2, 0.001)) return { ok: false, msg: '0.200 M is the sodium carbonate solution, not the sample.' };
      return { ok: false, msg: `At ${v} M, the 50.0 mL sample would make the line bend at ${(v * BEND.sample / BEND.M).toFixed(1)} mL.` };
    },
    reward: {
      log: 'The line bends at 30.0 mL, so the sample is 0.120 M in $\\ce{Ca^{2+}}$.',
      title: 'The Bend Is the Match',
      body: 'Before the bend, carbonate ran out first, and after it calcium did. At $30.0\\text{ mL}$ the two matched, and that gave the calcium in the sample.',
      math: {
        find: 'the molarity of $\\ce{Ca^{2+}}$ from the bend',
        steps: [
          { tex: 'n_{\\ce{CO3^{2-}}} = \\hl{0.200\\text{ M}} \\times \\hl{0.0300\\text{ L}} = \\hl{0.00600\\text{ mol}}', say: 'Find the moles of carbonate added at the bend.' },
          { tex: 'n_{\\ce{Ca^{2+}}} = \\hl{0.00600\\text{ mol}}', say: 'They react one to one, so this is also the calcium.' },
          { tex: '[\\ce{Ca^{2+}}] = \\frac{\\hl{0.00600\\text{ mol}}}{\\hl{0.0500\\text{ L}}} = \\hl{0.120\\text{ M}}', say: 'Divide by the volume of the sample.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 7 */
  (() => ({
    id: 's7-gas',
    title: 'Gas Before and After',
    briefing: {
      speaker: SPEAKER,
      title: 'Counting Gas by Volume',
      body: 'At one temperature and pressure, equal volumes of any gas hold equal numbers of molecules. So volumes of gas react in the same ratio as moles.',
      parts: [
        { title: 'Volumes Act Like Moles', body: 'The equation $\\ce{2CO + O2 -> 2CO2}$ can be read in milliliters: $2\\text{ mL}$ of $\\ce{CO}$ reacts with $1\\text{ mL}$ of $\\ce{O2}$ and makes $2\\text{ mL}$ of $\\ce{CO2}$.' },
        { title: 'Count Everything That Is a Gas', body: 'Afterward, the vessel holds the gas that was made and any gas that was left over. Both take up volume.' }
      ]
    },
    prompt: 'What is the total volume of gas after the reaction, at the same temperature and pressure?',
    entry: { id: 'ml', label: 'Gas afterward', unit: 'mL' },
    widget,
    table: tbl({
      fixtures: [
        mixpotFixture('gas', { x: 48, y: 28 }, { cases: [{ ...FURNACE, read: ['80 mL', ''] }], w: 90, runLabel: 'Ignite', title: 'Furnace gas and oxygen' }),
        plaqueFixture('ref', 'Before', { x: 120, y: 28 }, ['40 mL of CO', '40 mL of $\\ce{O2}$', '1 molecule drawn = 10 mL'], { w: 46 })
      ],
      zones: {}
    }, 146, 56),
    hints: [
      'Press "Ignite" and count every molecule that is there afterward.',
      'Compare the oxygen that was there with the oxygen that reacted.',
      'Leftover gas takes up volume in the same way as the gas that was made.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ml');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the total volume of gas in mL.' };
      if (near(v, GAS_ML, 0.5)) return { ok: true };
      if (near(v, 40, 0.5)) return { ok: false, msg: '40 mL is the carbon dioxide alone. The vessel shows another gas too.' };
      if (near(v, 80, 0.5)) return { ok: false, msg: 'The vessel shows fewer molecules afterward than the 80 mL it started with.' };
      return { ok: false, msg: `${v} mL would be ${(v / 10).toFixed(1)} molecules in the vessel. Count the ones that are there.` };
    },
    reward: {
      log: '40 mL of $\\ce{CO2}$ and 20 mL of leftover $\\ce{O2}$ make 60 mL.',
      title: 'Fewer Molecules, Less Volume',
      body: 'The $40\\text{ mL}$ of $\\ce{CO}$ used only $20\\text{ mL}$ of oxygen. The rest of the oxygen stayed, so the vessel ended with $60\\text{ mL}$ of gas.'
    }
  }))(),

  /* ---------------------------------------------------------------- 8 */
  (() => ({
    id: 's8-absorb',
    title: 'Gas Into Solution',
    briefing: {
      speaker: SPEAKER,
      title: 'A Solution That Takes Up Gas',
      body: 'Push furnace gas through sodium hydroxide solution. The $\\ce{CO2}$ reacts and stays in the water, and the other gases pass through, so the volume drops.',
      parts: [
        { title: 'What Went Missing', body: 'The syringe is read before and after. The volume that is gone was all carbon dioxide.' },
        { title: 'Volume to Moles', body: 'At $25\\,^\\circ\\text{C}$ and $1.00\\text{ atm}$, one mole of any gas fills $24.5\\text{ L}$. That turns the missing volume into moles of $\\ce{CO2}$.' },
        { title: 'Moles to Hydroxide', body: 'The reaction is $\\ce{CO2 + 2OH- -> CO3^{2-} + H2O}$, so each carbon dioxide uses two hydroxide ions.' }
      ]
    },
    prompt: 'How many moles of $\\ce{OH-}$ did the gas use up?',
    entry: { id: 'oh', label: 'Hydroxide used', unit: 'mol' },
    widget,
    table: tbl({
      fixtures: [
        stationFixture('syr', { x: 50, y: 32 }, {
          art: 'syringe', title: 'Gas syringe', stepLabel: 'Reading', runLabel: 'Read', body: 31, panelW: 28,
          samples: [{ name: 'Gas', steps: [
            { name: 'Before', reads: [['Volume', '100.0 mL']], mL: 100, parts: [['CO2', 4, 'g'], ['N2', 4, 'g']] },
            { name: 'After one pass', reads: [['Volume', '51.0 mL']], mL: 51, parts: [['N2', 4, 'g']] },
            { name: 'After two passes', reads: [['Volume', '51.0 mL']], mL: 51, parts: [['N2', 4, 'g']] }
          ] }]
        }),
        plaqueFixture('ref', 'Reference', { x: 125, y: 32 }, ['1 mol of gas = 24.5 L', '$\\ce{CO2 + 2OH- -> CO3^{2-} + H2O}$'], { w: 46 })
      ],
      zones: {}
    }, 152, 64),
    hints: [
      'Read the syringe before and after, and find how much gas went missing.',
      'Change that volume to liters, then to moles.',
      'The equation shows how many hydroxide ions go with each carbon dioxide.'
    ],
    check(state) {
      const t = state.table; const v = entryNumber(t, 'oh'); const r = stationRead(t, 'syr');
      if (!r.took(0, 0) || !(r.took(0, 1) || r.took(0, 2))) return { ok: false, notYet: true, msg: 'Read the syringe before and after the gas goes through.' };
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the moles of hydroxide used.' };
      if (near(v, OH_MOL, 0.00006)) return { ok: true };
      if (near(v, OH_MOL / 2, 0.00004)) return { ok: false, msg: `${v} mol is the carbon dioxide. Each one reacted with more than one hydroxide ion.` };
      if (near(v, 0.0083, 0.0003)) return { ok: false, msg: `${v} mol would mean the whole 100.0 mL was carbon dioxide, but 51.0 mL came through.` };
      return { ok: false, msg: `${v} mol of hydroxide would take up ${(v / 2 * TAKEN.molar * 1000).toFixed(1)} mL of carbon dioxide. The syringe lost 49.0 mL.` };
    },
    reward: {
      log: '49.0 mL of $\\ce{CO2}$ is 0.00200 mol, which used 0.00400 mol of $\\ce{OH-}$.',
      title: 'The Missing Volume Tells You',
      body: 'A second pass changed nothing, so all the $\\ce{CO2}$ was already gone. The $49.0\\text{ mL}$ that went missing gave the moles that reacted.',
      math: {
        find: 'the moles of $\\ce{OH-}$ used',
        steps: [
          { tex: 'V = 100.0 - 51.0 = 49.0\\text{ mL} = 0.0490\\text{ L}', say: 'The gas that is missing is the carbon dioxide.' },
          { tex: 'n_{\\ce{CO2}} = \\frac{\\hl{0.0490\\text{ L}}}{\\hl{24.5\\text{ L/mol}}} = \\hl{0.00200\\text{ mol}}', say: 'The molar volume turns liters of gas into moles.' },
          { tex: 'n_{\\ce{OH-}} = \\hl{2} \\times \\hl{0.00200} = \\hl{0.00400\\text{ mol}}', say: 'Two hydroxide ions react with each carbon dioxide.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 9 */
  (() => ({
    id: 's9-sealed',
    title: 'Name the Sulfate',
    choice: { slot: 'name', options: SULFATES.map(s => s.id) },
    briefing: {
      speaker: SPEAKER,
      title: 'An Unlabeled Drum',
      body: 'The drum holds one pure sulfate. A sample of it was dissolved and excess barium chloride was added, so all the sulfate came out as solid $\\ce{BaSO4}$.',
      parts: [
        { title: 'What You Can Measure', body: 'You have the mass of the sample and the mass of the dry solid. Each barium sulfate holds one sulfate ion from the sample.' },
        { title: 'What Would Name It', body: 'Four sulfates are possible, and each has its own molar mass. Find the molar mass of the sample and compare.' }
      ]
    },
    prompt: 'Which sulfate is in the drum?',
    widget,
    table: tbl({
      pieces: SULFATES.map((s, i) => tag(s.id, `$\\ce{${s.f}}$`, { x: 24 + i * 32, y: 88 })),
      fixtures: [
        stationFixture('bal', { x: 36, y: 31 }, {
          art: 'filter', title: 'Filter and balance', stepLabel: 'On the balance', runLabel: 'Measure', body: 31,
          samples: [{ name: 'Drum', steps: [{ name: 'Sample', reads: [['Mass', '0.710 g']], fill: 0.4, tint: SOLID_TINT.salt }, { name: 'Dry solid', reads: [['Mass', '1.167 g']], fill: 0.75, tint: SOLID_TINT.baso4 }] }]
        }),
        plaqueFixture('ref', 'Molar masses (g/mol)', { x: 109, y: 31 }, ['$\\ce{BaSO4}$: 233.4', '$\\ce{MgSO4}$: 120.4', '$\\ce{Na2SO4}$: 142.0', '$\\ce{CuSO4}$: 159.6', '$\\ce{K2SO4}$: 174.3'], { w: 58 })
      ],
      zones: { slots: [{ id: 'name', label: 'The drum holds', at: { x: 72, y: 70 }, size: { w: 28, h: 12 } }] }
    }, 144, 95),
    hints: [
      'Measure the sample and the dry solid.',
      'Find how many moles of barium sulfate formed, and what that says about the sulfate in the sample.',
      'Grams of sample for each mole of it is its molar mass.'
    ],
    check(state) {
      const t = state.table; const p = inSlot(t, 'name'); const todo = stationTodo(t, 'bal');
      if (todo) return { ok: false, notYet: true, msg: `Measure the ${todo.step.name.toLowerCase()} first.` };
      if (!p) return { ok: false, notYet: true, msg: 'Choose a sulfate.' };
      const s = SULFATES.find(q => q.id === p.id);
      if (s.id === 'na') return { ok: true };
      return { ok: false, msg: `0.710 g of that sulfate would have given ${(SULFATE.g / fineMass(s.f) * fineMass('BaSO4')).toFixed(3)} g of dry solid. The balance reads 1.167 g.` };
    },
    reward: {
      log: '0.00500 mol of sulfate in 0.710 g is 142 g/mol: $\\ce{Na2SO4}$.',
      title: 'A Name From Two Masses',
      body: 'The solid held $0.00500\\text{ mol}$ of sulfate, so the $0.710\\text{ g}$ sample did too. That makes $142\\text{ g/mol}$, which only sodium sulfate matches.',
      math: {
        find: 'the molar mass of the unknown sulfate',
        steps: [
          { tex: 'n_{\\ce{BaSO4}} = \\frac{\\hl{1.167\\text{ g}}}{\\hl{233.4\\text{ g/mol}}} = \\hl{0.00500\\text{ mol}}', say: 'Turn the dry solid into moles.' },
          { tex: 'n_{\\text{sulfate}} = \\hl{0.00500\\text{ mol}}', say: 'Each barium sulfate took one sulfate ion from the sample.' },
          { tex: 'M = \\frac{\\hl{0.710\\text{ g}}}{\\hl{0.00500\\text{ mol}}} = \\hl{142\\text{ g/mol}}', say: 'Grams divided by moles is the molar mass.' }
        ]
      }
    }
  }))()
];

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'After mixing, divide the moles left by the total volume. In gravimetric analysis, the mass of a dry solid leads back to the ion it came from, and anything extra on the balance makes the answer too high.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const turn = (fixture, name, n) => Array.from({ length: n }, (_, i) => [dial(fixture, name, i + 1), { run: fixture }]).flat();
const sort = way => FAULTS.map(q => put(`m${q.name}`, `tray:${way(q)}`));

export const SOLUTIONS = [
  [put('c3', 'slot:na'), { run: 'mix' }],
  [{ run: 'mix' }, typed('cl', '0.40')],
  [{ run: 'mix' }, typed('cu', '0.050')],
  [...turn('bal', 'step', 2), typed('cu', '0.0200')],
  [...sort(q => q.way), ...turn('bal', 'sample', 5)],
  [...turn('solid', 'add', 5), typed('ca', '0.120')],
  [{ run: 'gas' }, typed('ml', '60')],
  [...turn('syr', 'step', 3), typed('oh', '0.00400')],
  [...turn('bal', 'step', 2), put('na', 'slot:name')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [put('c2', 'slot:na'), { run: 'mix' }],
  [{ run: 'mix' }, typed('cl', '0.20')],
  [{ run: 'mix' }, typed('cu', '0.10')],
  [...turn('bal', 'step', 2), typed('cu', '0.0535')],
  [...sort(q => (q.name === 'B' ? 'low' : q.way)), ...turn('bal', 'sample', 5)],
  [...turn('solid', 'add', 5), typed('ca', '0.200')],
  [{ run: 'gas' }, typed('ml', '40')],
  [...turn('syr', 'step', 3), typed('oh', '0.00200')],
  [...turn('bal', 'step', 2), put('mg', 'slot:name')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() { /* the table is the stage */ } });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { VESSELS: [MIX, SALTS, RINSE, FURNACE], NA_M, CL_M, CU_LEFT, GRAV_M, FAULTS, gravM, BEND, BEND_G, BEND_ANS, GAS_ML, OH_MOL, SULFATE_MM, SULFATES };

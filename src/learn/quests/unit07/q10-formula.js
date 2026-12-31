/**
 * Unit 7 · Finding a Formula (q10-formula)
 *
 * How the formula of an unknown solid is worked out from masses alone. ONE belief it breaks: that a formula is looked up, not measured.
 *
 *   1  burn a solid of C and H, find the mass of the CO2 and the H2O                               -> simplest formula
 *   2  the same with oxygen in the solid: its mass is what is left over                            -> oxygen by difference
 *   3  the mass of a measured volume of gas, with the simplest formula                             -> molar mass, true formula
 *   4  heat green crystals until the mass stops changing                                           -> water in a hydrate
 *   5  an unknown metal in its chloride                                                            -> molar mass names the metal
 *   6  two oxides of copper                                                                        -> same metal, two whole-number ratios
 *   7  limestone mixed with sand, heated                                                           -> percent of a mixture from mass lost
 *   8  SEALED: the black dust
 *
 * The combustion train, the balance and the formula builder are `kits/pot-weigh.js`. This quest pays no XP, writes no Submission and never
 * reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { potTable, plaqueFixture, tag } from '../../table/kits/pot.js';
import { SOLID_TINT, stationFixture, stationRead, stationTodo, trainFixture, trainRead, burnMasses, subsFixture, subsRead } from '../../table/kits/pot-weigh.js';
import { fineMass } from '../../engine/reactdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [{ term: /\bcombustion analysis\b/i, introducedAt: 1 }, { term: /\bhydrates?\b/i, introducedAt: 4 }];

/** Moles from grams, mole ratios, molar volume and percent purity; the simplest formula from masses was first met in Tallow. */
export const BUILDS_ON = ['unit07/q6-stoich', 'unit07/q11-leftover'];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }
const widget = { type: 'table', label: 'The bench' };

/* ---- the samples (independent values are worked in tools/lib/kettle-q10-formula-checks.mjs) ---- */
const TAR = { formula: 'C10H8', grams: 1.282, simple: { C: 5, H: 4 } };
const ACID = { formula: 'C2H2O4', grams: 0.9, simple: { C: 1, H: 1, O: 2 } };
const GAS = { mL: 98, molar: 24.5, g: 0.233, formula: { C: 4, H: 10 } };
const GREEN = { wet: 2.78, dry: 1.519, x: 7 };
const CHLORIDE = { g: 1.11, agcl: 2.867 };
const METALS = [{ id: 'mg', f: 'Mg', M: 24.31 }, { id: 'ca', f: 'Ca', M: 40.08 }, { id: 'sr', f: 'Sr', M: 87.62 }, { id: 'ba', f: 'Ba', M: 137.33 }];
const COPPER = { A: { oxide: 1.431, metal: 1.271, card: 'cu2o' }, B: { oxide: 1.591, metal: 1.271, card: 'cuo' } };
const OXIDES = [{ id: 'cu2o', f: 'Cu2O', cu: 2, o: 1 }, { id: 'cuo', f: 'CuO', cu: 1, o: 1 }, { id: 'cuo2', f: 'CuO2', cu: 1, o: 2 }];
const FLUX = { before: 2.5, after: 1.62 };
const FLUX_PCT = (FLUX.before - FLUX.after) / fineMass('CO2') * fineMass('CaCO3') / FLUX.before * 100;
const DUST = { oxide: 2.315, metal: 1.675, simple: { Fe: 3, O: 4 } };

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, w, h) => potTable({ layout: 'as-drawn', ...spec, bounds: { w, h } }, { recorder: { at: { x: w - 3, y: 2.4 }, size: { w: 5, h: 3.4 } } });
const inSlot = (t, slot) => Object.values(t.pieces).find(p => p.zone === `slot:${slot}`) || null;
const near = (v, want, tol) => Math.abs(v - want) <= tol;
const plain = n => Object.entries(n).filter(([, k]) => k > 0).map(([el, k]) => `${el}${k > 1 ? k : ''}`).join('');
const ce = n => `$\\ce{${plain(n)}}$`;
const equal = (n, want) => Object.keys(want).every(el => n[el] === want[el]);
/** The same ratio of atoms, not in its smallest whole numbers. */
const multiple = (n, want) => { const k = n[Object.keys(want)[0]] / Object.values(want)[0]; return k > 1 && Object.keys(want).every(el => n[el] === want[el] * k); };
const missing = n => Object.keys(n).find(el => !n[el]);
/** What a burned formula is refused with: the masses it would have left in the two tubes. */
function burnCheck(t, sample) {
  const r = trainRead(t, 'burn'); const n = subsRead(t, 'f');
  if (!r.ran) return { ok: false, notYet: true, msg: 'Burn the sample first.' };
  if (missing(n)) return { ok: false, notYet: true, msg: `Set how many ${missing(n)} atoms are in the formula.` };
  if (equal(n, sample.simple)) return { ok: true };
  if (multiple(n, sample.simple)) return { ok: false, msg: `${ce(n)} has the right ratio of atoms, but not in the smallest whole numbers.` };
  const m = burnMasses(plain(n), sample.grams);
  return { ok: false, msg: `${sample.grams.toFixed(3)} g of ${ce(n)} would give ${m.co2.toFixed(3)} g of $\\ce{CO2}$ and ${m.h2o.toFixed(3)} g of $\\ce{H2O}$. The tubes gained ${r.co2.toFixed(3)} g and ${r.h2o.toFixed(3)} g.` };
}
const MASSES = 'Molar masses (g/mol)';
const NM_KEY = [['n', 'moles'], ['m', 'mass, in g']];

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => ({
    id: 's1-burn',
    title: 'Burn It and Measure',
    briefing: {
      speaker: SPEAKER,
      title: 'Combustion Analysis',
      body: 'Coal tar leaves white crystals made of only carbon and hydrogen. Burn a sample, catch the gases, and their masses tell you how much of each element was in it.',
      parts: [
        { title: 'Where Each Atom Goes', body: 'Burning turns every carbon atom into $\\ce{CO2}$ and every hydrogen atom into $\\ce{H2O}$. This way of finding a formula is called combustion analysis.' },
        { title: 'Two Tubes Catch the Gases', body: 'The first tube holds a solid that takes up only water. The second takes up only carbon dioxide, so each tube gains exactly the mass of one gas.' },
        { title: 'Count the Atoms', body: 'One mole of $\\ce{CO2}$ holds one mole of carbon. One mole of $\\ce{H2O}$ holds two moles of hydrogen.' }
      ],
      worked: {
        find: 'the simplest formula of a gas that gives $1.320\\text{ g}$ of $\\ce{CO2}$ and $0.721\\text{ g}$ of $\\ce{H2O}$',
        steps: [
          { tex: 'n_{\\ce{C}} = \\frac{\\hl{1.320}}{\\hl{44.01}} = \\hl{0.0300\\text{ mol}}', say: 'Each mole of carbon dioxide holds one mole of carbon.' },
          { tex: 'n_{\\ce{H}} = 2 \\times \\frac{\\hl{0.721}}{\\hl{18.02}} = \\hl{0.0800\\text{ mol}}', say: 'Each mole of water holds two moles of hydrogen, so double it.' },
          { tex: '\\frac{\\hl{0.0300}}{0.0300} : \\frac{\\hl{0.0800}}{0.0300} = \\hl{1 : 2.67}', say: 'Divide both by the smaller number. The second is not whole yet.' },
          { tex: '\\hl{3} \\times (1 : 2.67) = \\hl{3 : 8} \\rightarrow \\hl{\\ce{C3H8}}', say: 'Multiply both by 3 to reach whole numbers.' }
        ]
      }
    },
    prompt: 'What is the simplest formula of the white crystals?',
    widget,
    table: tbl({
      fixtures: [
        trainFixture('burn', { x: 62, y: 28 }, { formula: TAR.formula, grams: TAR.grams, name: 'White crystals' }),
        subsFixture('f', { x: 26, y: 78 }, { elements: ['C', 'H'] }),
        plaqueFixture('ref', MASSES, { x: 92, y: 78 }, ['$\\ce{CO2}$: 44.01', '$\\ce{H2O}$: 18.02'], { w: 50 })
      ],
      zones: {}
    }, 124, 100),
    hints: [
      'Burn the sample and read how much mass each tube gained.',
      'Turn the $\\ce{CO2}$ into moles of carbon and the $\\ce{H2O}$ into moles of hydrogen.',
      'Divide both amounts by the smaller one, then multiply until both are whole numbers.'
    ],
    check(state) { return burnCheck(state.table, TAR); },
    reward: {
      log: '0.100 mol of C and 0.0800 mol of H: the simplest formula is $\\ce{C5H4}$.',
      title: 'Two Masses, One Ratio',
      body: 'Combustion analysis sorted the atoms by where they ended up. The crystals held $0.100\\text{ mol}$ of carbon for each $0.0800\\text{ mol}$ of hydrogen, which is $5$ to $4$.',
      math: {
        find: 'the simplest formula of the white crystals', key: NM_KEY,
        steps: [
          { tex: 'n_{\\ce{C}} = \\frac{\\hl{4.402}}{\\hl{44.01}} = \\hl{0.100\\text{ mol}}', say: 'Each mole of carbon dioxide holds one mole of carbon.' },
          { tex: 'n_{\\ce{H}} = 2 \\times \\frac{\\hl{0.721}}{\\hl{18.02}} = \\hl{0.0800\\text{ mol}}', say: 'Each mole of water holds two moles of hydrogen.' },
          { tex: '\\frac{\\hl{0.100}}{0.0800} : \\frac{\\hl{0.0800}}{0.0800} = \\hl{1.25 : 1}', say: 'Divide both by the smaller amount.' },
          { tex: '\\hl{4} \\times (1.25 : 1) = \\hl{5 : 4} \\rightarrow \\hl{\\ce{C5H4}}', say: 'Multiply both by 4 to make them whole.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 2 */
  (() => ({
    id: 's2-oxygen',
    title: 'Oxygen Is What Is Left',
    briefing: {
      speaker: SPEAKER,
      title: 'An Element With No Tube',
      body: 'The rust remover holds carbon, hydrogen and oxygen. Its oxygen cannot be caught in a tube, because most of the oxygen in those gases came from the air supply.',
      parts: [
        { title: 'Find the Two You Can', body: 'Work out the grams of carbon and the grams of hydrogen from the two tubes, as before.' },
        { title: 'Subtract for the Third', body: 'The sample had a known mass. Whatever is not carbon or hydrogen must be oxygen.' }
      ],
      worked: {
        find: 'the simplest formula if $0.300\\text{ g}$ gives $0.440\\text{ g}$ $\\ce{CO2}$ and $0.180\\text{ g}$ $\\ce{H2O}$',
        steps: [
          { tex: 'n_{\\ce{C}} = \\hl{0.0100},\\quad n_{\\ce{H}} = \\hl{0.0200}', say: 'Turn both gases into moles of their elements.' },
          { tex: 'm_{\\ce{C}} = \\hl{0.120\\text{ g}},\\quad m_{\\ce{H}} = \\hl{0.020\\text{ g}}', say: 'Multiply each by its molar mass to get grams.' },
          { tex: 'm_{\\ce{O}} = \\hl{0.300} - \\hl{0.120} - \\hl{0.020} = \\hl{0.160\\text{ g}}', say: 'The rest of the sample is oxygen.' },
          { tex: 'n_{\\ce{O}} = \\frac{\\hl{0.160}}{\\hl{16.00}} = \\hl{0.0100} \\rightarrow \\hl{\\ce{CH2O}}', say: 'Moles of oxygen complete the ratio, 1 to 2 to 1.' }
        ]
      }
    },
    prompt: 'What is the simplest formula of the rust remover?',
    widget,
    table: tbl({
      fixtures: [
        trainFixture('burn', { x: 62, y: 28 }, { formula: ACID.formula, grams: ACID.grams, name: 'Rust remover' }),
        subsFixture('f', { x: 26, y: 82 }, { elements: ['C', 'H', 'O'], max: 8 }),
        plaqueFixture('ref', MASSES, { x: 92, y: 80 }, ['$\\ce{CO2}$: 44.01', '$\\ce{H2O}$: 18.02', 'C: 12.01, H: 1.008, O: 16.00'], { w: 54 })
      ],
      zones: {}
    }, 124, 108),
    hints: [
      'Find the moles of carbon and hydrogen first, then turn each into grams.',
      'Compare the grams of carbon and hydrogen together with the mass of the sample.',
      'The missing grams are oxygen, so turn those into moles and compare all three.'
    ],
    check(state) { return burnCheck(state.table, ACID); },
    reward: {
      log: '0.0200 mol C, 0.0200 mol H and 0.0400 mol O: $\\ce{CHO2}$.',
      title: 'Found by Subtracting',
      body: 'Carbon and hydrogen made up only $0.260\\text{ g}$ of the $0.900\\text{ g}$ sample. The other $0.640\\text{ g}$ was oxygen, twice as many moles as either.',
      math: {
        find: 'the simplest formula of the rust remover', key: NM_KEY,
        steps: [
          { tex: 'n_{\\ce{C}} = \\frac{\\hl{0.880}}{\\hl{44.01}} = \\hl{0.0200},\\quad n_{\\ce{H}} = 2 \\times \\frac{\\hl{0.180}}{\\hl{18.02}} = \\hl{0.0200}', say: 'Find the moles of carbon and hydrogen.' },
          { tex: 'm_{\\ce{C}} = \\hl{0.240\\text{ g}},\\quad m_{\\ce{H}} = \\hl{0.020\\text{ g}}', say: 'Multiply by the molar masses to get grams.' },
          { tex: 'm_{\\ce{O}} = \\hl{0.900} - \\hl{0.240} - \\hl{0.020} = \\hl{0.640\\text{ g}}', say: 'What is left of the sample is oxygen.' },
          { tex: 'n_{\\ce{O}} = \\frac{\\hl{0.640}}{\\hl{16.00}} = \\hl{0.0400\\text{ mol}}', say: 'Turn those grams into moles.' },
          { tex: '0.0200 : 0.0200 : 0.0400 = \\hl{1 : 1 : 2} \\rightarrow \\hl{\\ce{CHO2}}', say: 'Divide all three by the smallest.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 3 */
  (() => ({
    id: 's3-gas',
    title: 'From Simplest to True',
    briefing: {
      speaker: SPEAKER,
      title: 'The Ratio Is Not the Molecule',
      body: 'A fuel gas has the simplest formula $\\ce{C2H5}$. A real molecule could be that, or twice that, or three times that, and only its molar mass can say which.',
      parts: [
        { title: 'Molar Mass From a Gas', body: 'At $25\\,^\\circ\\text{C}$ and $1.00\\text{ atm}$, $24.5\\text{ L}$ of any gas is one mole. So a volume of gas gives its moles, and its mass divided by its moles is the molar mass.' },
        { title: 'How Many Times It Fits', body: 'Divide the molar mass by the mass of one simplest formula. The answer says how many times to repeat it.' }
      ]
    },
    prompt: 'What is the true formula of one molecule of the fuel gas?',
    widget,
    table: tbl({
      fixtures: [
        stationFixture('syr', { x: 36, y: 26 }, { art: 'syringe', title: 'Gas syringe', runLabel: 'Measure', body: 31, samples: [{ name: 'Gas', steps: [{ name: 'Gas', mL: GAS.mL, reads: [['Volume', '98.0 mL'], ['Mass of the gas', '0.233 g']] }] }] }),
        subsFixture('f', { x: 100, y: 23 }, { elements: ['C', 'H'], w: 48 }),
        plaqueFixture('ref', 'Reference', { x: 36, y: 65 }, ['Simplest formula: $\\ce{C2H5}$', 'C: 12.01 g/mol, H: 1.008 g/mol', '1 mol of gas = 24.5 L'], { w: 62 })
      ],
      zones: {}
    }, 130, 82),
    hints: [
      'Turn the volume into liters, then into moles of gas.',
      'Divide the mass by the moles to find the molar mass.',
      'Compare the molar mass with the mass of one $\\ce{C2H5}$.'
    ],
    check(state) {
      const t = state.table; const n = subsRead(t, 'f');
      if (!stationRead(t, 'syr').ran) return { ok: false, notYet: true, msg: 'Measure the gas first.' };
      if (missing(n)) return { ok: false, notYet: true, msg: `Set how many ${missing(n)} atoms are in one molecule.` };
      if (equal(n, GAS.formula)) return { ok: true };
      return { ok: false, msg: `98.0 mL of ${ce(n)} would have a mass of ${(GAS.mL / 1000 / GAS.molar * fineMass(plain(n))).toFixed(3)} g. The balance reads 0.233 g.` };
    },
    reward: {
      log: '0.233 g is 0.00400 mol, so 58.3 g/mol: $\\ce{C4H10}$.',
      title: 'Twice the Simplest Formula',
      body: 'One mole of the gas is about $58\\text{ g}$, and one mole of $\\ce{C2H5}$ is $29\\text{ g}$. Each molecule holds that group of atoms twice.',
      math: {
        find: 'the true formula of the fuel gas', key: [['n', 'moles'], ['M', 'molar mass, in g/mol']],
        steps: [
          { tex: 'n = \\frac{\\hl{0.0980\\text{ L}}}{\\hl{24.5\\text{ L/mol}}} = \\hl{0.00400\\text{ mol}}', say: 'The molar volume turns liters of gas into moles.' },
          { tex: 'M = \\frac{\\hl{0.233\\text{ g}}}{\\hl{0.00400\\text{ mol}}} = \\hl{58.3\\text{ g/mol}}', say: 'Grams divided by moles is the molar mass.' },
          { tex: '\\frac{\\hl{58.3}}{\\hl{29.06}} \\approx \\hl{2}', say: 'Divide by the mass of one simplest formula.' },
          { tex: '\\hl{2} \\times \\ce{C2H5} = \\hl{\\ce{C4H10}}', say: 'Double both subscripts.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 4 */
  (() => ({
    id: 's4-hydrate',
    title: 'Water in the Crystal',
    briefing: {
      speaker: SPEAKER,
      title: 'A Solid That Holds Water',
      body: 'Green crystals grow in the used acid from the pickling bay. They are a hydrate: iron(II) sulfate with a fixed number of water molecules built into the solid.',
      parts: [
        { title: 'Writing a Hydrate', body: 'The formula is $\\ce{FeSO4.}x\\ce{H2O}$. The dot means that $x$ water molecules come with each unit of iron(II) sulfate.' },
        { title: 'Drive the Water Off', body: 'Gentle heat turns the water into vapor and leaves dry $\\ce{FeSO4}$. Heat again until the mass stops changing, so you know that no water is left.' }
      ],
      worked: {
        find: '$x$ in $\\ce{CuSO4.}x\\ce{H2O}$ if $2.497\\text{ g}$ dries to $1.596\\text{ g}$',
        steps: [
          { tex: 'm_{\\text{water}} = \\hl{2.497} - \\hl{1.596} = \\hl{0.901\\text{ g}}', say: 'The mass that left was water.' },
          { tex: 'n_{\\text{water}} = \\frac{\\hl{0.901}}{\\hl{18.02}} = \\hl{0.0500\\text{ mol}}', say: 'Turn it into moles.' },
          { tex: 'n_{\\ce{CuSO4}} = \\frac{\\hl{1.596}}{\\hl{159.6}} = \\hl{0.0100\\text{ mol}}', say: 'Do the same for the dry solid.' },
          { tex: 'x = \\frac{\\hl{0.0500}}{\\hl{0.0100}} = \\hl{5}', say: 'Five water molecules go with each unit of the solid.' }
        ]
      }
    },
    prompt: 'How many water molecules, $x$, go with each $\\ce{FeSO4}$?',
    entry: { id: 'x', label: 'x', unit: '' },
    widget,
    table: tbl({
      fixtures: [
        stationFixture('heat', { x: 36, y: 32 }, {
          art: 'crucible', title: 'Crucible and balance', stepLabel: 'Heating', runLabel: 'Measure', body: 32,
          samples: [{ name: 'Crystals', steps: [
            { name: 'None', reads: [['Mass', '2.780 g']], fill: 0.95, tint: SOLID_TINT.feso4Wet, hot: false },
            { name: 'First', reads: [['Mass', '1.744 g']], fill: 0.75, tint: SOLID_TINT.feso4Part, gas: 'H2O' },
            { name: 'Second', reads: [['Mass', '1.519 g']], fill: 0.6, tint: SOLID_TINT.feso4Dry, gas: 'H2O' },
            { name: 'Third', reads: [['Mass', '1.519 g']], fill: 0.6, tint: SOLID_TINT.feso4Dry }
          ] }]
        }),
        plaqueFixture('ref', MASSES, { x: 101, y: 32 }, ['$\\ce{FeSO4}$: 151.9', '$\\ce{H2O}$: 18.02'], { w: 46 })
      ],
      zones: {}
    }, 128, 64),
    hints: [
      'Measure after each heating and find where the mass stops changing.',
      'Subtract to find the mass of water that left.',
      'Turn the water and the dry solid into moles, then compare them.'
    ],
    check(state) {
      const t = state.table; const v = entryNumber(t, 'x'); const todo = stationTodo(t, 'heat');
      if (todo) return { ok: false, notYet: true, msg: 'Measure the solid before heating and after every heating.' };
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter a number for x.' };
      if (near(v, GREEN.x, 0.05)) return { ok: true };
      return { ok: false, msg: `With x = ${v}, 2.780 g of crystals would dry to ${(GREEN.wet * fineMass('FeSO4') / (fineMass('FeSO4') + v * fineMass('H2O'))).toFixed(3)} g. The balance reads 1.519 g.` };
    },
    reward: {
      log: '0.0700 mol of water for 0.0100 mol of $\\ce{FeSO4}$: $\\ce{FeSO4.7H2O}$.',
      title: 'Seven for Each One',
      body: 'The hydrate lost $1.261\\text{ g}$ of water, then its mass held steady. That was seven moles of water for each mole of $\\ce{FeSO4}$ left behind.',
      math: {
        find: 'the value of $x$ in $\\ce{FeSO4.}x\\ce{H2O}$', key: NM_KEY,
        steps: [
          { tex: 'm_{\\text{water}} = \\hl{2.780} - \\hl{1.519} = \\hl{1.261\\text{ g}}', say: 'The mass that left was water.' },
          { tex: 'n_{\\text{water}} = \\frac{\\hl{1.261}}{\\hl{18.02}} = \\hl{0.0700\\text{ mol}}', say: 'Turn the water into moles.' },
          { tex: 'n_{\\ce{FeSO4}} = \\frac{\\hl{1.519}}{\\hl{151.9}} = \\hl{0.0100\\text{ mol}}', say: 'Do the same for the dry solid.' },
          { tex: 'x = \\frac{\\hl{0.0700}}{\\hl{0.0100}} = \\hl{7}', say: 'Divide to find the water for each unit.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 5 */
  (() => ({
    id: 's5-metal',
    title: 'Which Metal Is It?',
    choice: { slot: 'metal', options: METALS.map(m => m.id) },
    briefing: {
      speaker: SPEAKER,
      title: 'Name a Metal by Its Mass',
      body: 'A white salt has the formula $\\ce{MCl2}$, where $\\ce{M}$ stands for a metal you do not know. Count the chloride ions in a sample and the metal\'s molar mass follows.',
      parts: [
        { title: 'Count the Chloride', body: 'Excess silver nitrate turns every chloride ion into solid $\\ce{AgCl}$. The moles of $\\ce{AgCl}$ are the moles of chloride.' },
        { title: 'Then the Metal', body: 'Each unit of $\\ce{MCl2}$ holds two chloride ions. Find the molar mass of the whole salt, then take away the mass of the chlorine.' }
      ]
    },
    prompt: 'Which metal is in the salt $\\ce{MCl2}$?',
    widget,
    table: tbl({
      pieces: METALS.map((m, i) => tag(m.id, m.f, { x: 24 + i * 32, y: 88 })),
      fixtures: [
        stationFixture('bal', { x: 36, y: 31 }, {
          art: 'filter', title: 'Filter and balance', stepLabel: 'On the balance', runLabel: 'Measure', body: 31,
          samples: [{ name: 'Salt', steps: [{ name: 'Salt', reads: [['Mass', '1.110 g']], fill: 0.4, tint: SOLID_TINT.salt }, { name: 'Dry AgCl', reads: [['Mass', '2.867 g']], fill: 0.8, tint: SOLID_TINT.agcl }] }]
        }),
        plaqueFixture('ref', MASSES, { x: 109, y: 31 }, ['$\\ce{AgCl}$: 143.32, Cl: 35.45', 'Mg: 24.31, Ca: 40.08', 'Sr: 87.62, Ba: 137.33'], { w: 60 })
      ],
      zones: { slots: [{ id: 'metal', label: 'The metal is', at: { x: 72, y: 70 }, size: { w: 28, h: 12 } }] }
    }, 144, 95),
    hints: [
      'Measure the salt and the dry silver chloride.',
      'Find the moles of chloride, then the moles of salt they came from.',
      'Grams of salt divided by moles of salt is the molar mass of the whole formula, chlorine included.'
    ],
    check(state) {
      const t = state.table; const p = inSlot(t, 'metal'); const todo = stationTodo(t, 'bal');
      if (todo) return { ok: false, notYet: true, msg: 'Measure both the salt and the silver chloride.' };
      if (!p) return { ok: false, notYet: true, msg: 'Choose a metal.' };
      if (p.id === 'ca') return { ok: true };
      const m = METALS.find(x => x.id === p.id);
      return { ok: false, msg: `1.110 g of $\\ce{${m.f}Cl2}$ would have given ${(CHLORIDE.g / (m.M + 70.9) * 2 * 143.32).toFixed(3)} g of $\\ce{AgCl}$. The balance reads 2.867 g.` };
    },
    reward: {
      log: '0.0100 mol of salt in 1.110 g: 111 g/mol, less 70.9 for chlorine, is calcium.',
      title: 'Calcium',
      body: 'The $0.0200\\text{ mol}$ of chloride came from $0.0100\\text{ mol}$ of salt. Without its chlorine, the salt\'s molar mass leaves $40.1\\text{ g/mol}$, which matches calcium.',
      math: {
        find: 'the molar mass of the metal in $\\ce{MCl2}$', key: [['n', 'moles'], ['M', 'molar mass, in g/mol']],
        steps: [
          { tex: 'n_{\\ce{Cl-}} = \\frac{\\hl{2.867}}{\\hl{143.32}} = \\hl{0.0200\\text{ mol}}', say: 'Each silver chloride holds one chloride ion.' },
          { tex: 'n_{\\ce{MCl2}} = \\frac{\\hl{0.0200}}{\\hl{2}} = \\hl{0.0100\\text{ mol}}', say: 'Two chloride ions came from each unit of the salt.' },
          { tex: 'M_{\\ce{MCl2}} = \\frac{\\hl{1.110}}{\\hl{0.0100}} = \\hl{111.0\\text{ g/mol}}', say: 'Divide grams by moles.' },
          { tex: 'M = \\hl{111.0} - 2(\\hl{35.45}) = \\hl{40.1\\text{ g/mol}}', say: 'Take away two chlorine atoms, and the metal is left.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 6 */
  (() => ({
    id: 's6-oxides',
    title: 'One Metal, Two Oxides',
    briefing: {
      speaker: SPEAKER,
      title: 'The Same Elements, Twice',
      body: 'Copper makes a red oxide and a black one. Hot hydrogen gas carries off the oxygen as water vapor and leaves only copper, so you can find the mass of each element.',
      parts: [
        { title: 'Subtract for the Oxygen', body: 'The mass lost is oxygen, because every oxygen atom leaves in a water molecule.' },
        { title: 'Compare the Two', body: 'Turn the copper and the oxygen into moles for each oxide. The ratio of the two is the formula.' }
      ]
    },
    prompt: 'What is the formula of each oxide?',
    widget,
    table: tbl({
      pieces: OXIDES.map((o, i) => tag(o.id, `$\\ce{${o.f}}$`, { x: 80 + i * 28, y: 74 })),
      fixtures: [
        stationFixture('heat', { x: 36, y: 38 }, {
          art: 'crucible', title: 'Heating in hydrogen', sampleLabel: 'Oxide', stepLabel: 'Contents', runLabel: 'Measure', body: 32,
          samples: [['Red', COPPER.A, SOLID_TINT.cu2o], ['Black', COPPER.B, SOLID_TINT.cuo]].map(([name, o, tint]) => ({ name, steps: [{ name: 'Oxide', reads: [['Mass', `${o.oxide.toFixed(3)} g`]], fill: 0.8, tint, hot: false }, { name: 'Copper left', reads: [['Mass', `${o.metal.toFixed(3)} g`]], fill: 0.6, tint: SOLID_TINT.copper, gas: 'H2O' }] }))
        }),
        plaqueFixture('ref', MASSES, { x: 108, y: 14 }, ['Cu: 63.55', 'O: 16.00'], { w: 46 })
      ],
      zones: { slots: [{ id: 'A', label: 'Red oxide', at: { x: 91, y: 44 }, size: { w: 28, h: 12 } }, { id: 'B', label: 'Black oxide', at: { x: 125, y: 44 }, size: { w: 28, h: 12 } }] }
    }, 150, 82),
    hints: [
      'Measure each oxide and the copper it leaves.',
      'Compare how much oxygen each oxide held for the same mass of copper.',
      'Turn the copper and the oxygen into moles before you compare them.'
    ],
    check(state) {
      const t = state.table; const todo = stationTodo(t, 'heat');
      if (todo) return { ok: false, notYet: true, msg: 'Measure both oxides, and the copper each one leaves.' };
      for (const [slot, o, word] of [['A', COPPER.A, 'red'], ['B', COPPER.B, 'black']]) {
        const p = inSlot(t, slot); if (!p) return { ok: false, notYet: true, msg: `Place a formula for the ${word} oxide.` };
        if (p.id === o.card) continue;
        const x = OXIDES.find(q => q.id === p.id); const M = x.cu * 63.55 + x.o * 16;
        return { ok: false, msg: `${o.oxide.toFixed(3)} g of $\\ce{${x.f}}$ would leave ${(o.oxide * x.cu * 63.55 / M).toFixed(3)} g of copper. The ${word} oxide left ${o.metal.toFixed(3)} g.` };
      }
      return { ok: true };
    },
    reward: {
      log: 'The red oxide is $\\ce{Cu2O}$ and the black one is $\\ce{CuO}$.',
      title: 'Exactly Twice the Oxygen',
      body: 'Both left the same $1.271\\text{ g}$ of copper. The red oxide lost $0.160\\text{ g}$ of oxygen and the black one lost $0.320\\text{ g}$, because atoms join in whole numbers.',
      math: {
        find: 'the formula of each copper oxide',
        steps: [
          { tex: 'n_{\\ce{Cu}} = \\frac{\\hl{1.271}}{\\hl{63.55}} = \\hl{0.0200\\text{ mol}}', say: 'Both samples held the same amount of copper.' },
          { tex: '\\text{red: } n_{\\ce{O}} = \\frac{\\hl{1.431 - 1.271}}{\\hl{16.00}} = \\hl{0.0100\\text{ mol}}', say: 'Two copper atoms for each oxygen atom gives $\\ce{Cu2O}$.' },
          { tex: '\\text{black: } n_{\\ce{O}} = \\frac{\\hl{1.591 - 1.271}}{\\hl{16.00}} = \\hl{0.0200\\text{ mol}}', say: 'One copper atom for each oxygen atom gives $\\ce{CuO}$.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 7 */
  (() => ({
    id: 's7-mixture',
    title: 'How Much Is Limestone?',
    briefing: {
      speaker: SPEAKER,
      title: 'Only One Part Changes',
      body: 'The furnace needs limestone, $\\ce{CaCO3}$, but this delivery has sand mixed in. Strong heat breaks limestone down and does nothing to sand.',
      parts: [
        { title: 'The Reaction', body: 'Limestone gives off carbon dioxide: $\\ce{CaCO3 -> CaO + CO2}$. The gas escapes, so the mass drops.' },
        { title: 'What the Loss Tells You', body: 'All the mass lost is $\\ce{CO2}$, and each $\\ce{CO2}$ came from one $\\ce{CaCO3}$. That gives the grams of limestone in the mixture.' }
      ]
    },
    prompt: 'What percent of the mixture\'s mass is $\\ce{CaCO3}$?',
    entry: { id: 'pct', label: 'Limestone', unit: '%' },
    widget,
    table: tbl({
      fixtures: [
        stationFixture('heat', { x: 36, y: 32 }, {
          art: 'crucible', title: 'Crucible and balance', stepLabel: 'Heating', runLabel: 'Measure', body: 32,
          samples: [{ name: 'Mixture', steps: [
            { name: 'None', reads: [['Mass', '2.500 g']], fill: 0.85, tint: SOLID_TINT.limestone, hot: false },
            { name: 'First', reads: [['Mass', '1.934 g']], fill: 0.75, tint: SOLID_TINT.limePart, gas: 'CO2' },
            { name: 'Second', reads: [['Mass', '1.620 g']], fill: 0.7, tint: SOLID_TINT.lime, gas: 'CO2' },
            { name: 'Third', reads: [['Mass', '1.620 g']], fill: 0.7, tint: SOLID_TINT.lime }
          ] }]
        }),
        plaqueFixture('ref', MASSES, { x: 101, y: 32 }, ['$\\ce{CO2}$: 44.01', '$\\ce{CaCO3}$: 100.09'], { w: 46 })
      ],
      zones: {}
    }, 128, 64),
    hints: [
      'Heat until the mass stops changing, then find how much was lost.',
      'The mass lost is carbon dioxide, so turn it into moles.',
      'Find the grams of limestone that gave off that gas, and compare them with the whole mixture.'
    ],
    check(state) {
      const t = state.table; const v = entryNumber(t, 'pct');
      if (stationTodo(t, 'heat')) return { ok: false, notYet: true, msg: 'Measure the mixture before heating and after every heating.' };
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the percent of limestone.' };
      if (near(v, FLUX_PCT, 0.4)) return { ok: true };
      if (near(v, 35.2, 0.3)) return { ok: false, msg: '35.2% is the part of the mass that left as gas. The limestone also held the $\\ce{CaO}$ that stayed behind.' };
      if (near(v, 64.8, 0.3)) return { ok: false, msg: '64.8% is everything left in the crucible, and that includes the sand.' };
      return { ok: false, msg: `At ${v}%, the mixture would lose ${(FLUX.before * v / 100 / fineMass('CaCO3') * fineMass('CO2')).toFixed(3)} g of gas. It lost 0.880 g.` };
    },
    reward: {
      log: '0.880 g of $\\ce{CO2}$ came from 2.00 g of $\\ce{CaCO3}$: 80.1% of the mixture.',
      title: 'The Gas Gives It Away',
      body: 'Sand lost nothing, so all $0.880\\text{ g}$ of gas came from limestone. That is $0.0200\\text{ mol}$, or $2.00\\text{ g}$ of the $2.500\\text{ g}$ mixture.',
      math: {
        find: 'the percent of $\\ce{CaCO3}$ in the mixture', key: NM_KEY,
        steps: [
          { tex: 'm_{\\ce{CO2}} = \\hl{2.500} - \\hl{1.620} = \\hl{0.880\\text{ g}}', say: 'The mass lost is the gas that escaped.' },
          { tex: 'n_{\\ce{CO2}} = \\frac{\\hl{0.880}}{\\hl{44.01}} = \\hl{0.0200\\text{ mol}}', say: 'Each carbon dioxide came from one calcium carbonate.' },
          { tex: 'm_{\\ce{CaCO3}} = \\hl{0.0200} \\times \\hl{100.09} = \\hl{2.00\\text{ g}}', say: 'Turn those moles into grams of limestone.' },
          { tex: '\\frac{\\hl{2.00}}{\\hl{2.500}} \\times 100 = \\hl{80.1\\%}', say: 'Compare with the mass of the whole mixture; the unrounded numbers give 80.1.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 8 */
  (() => ({
    id: 's8-sealed',
    title: 'The Black Dust',
    briefing: {
      speaker: SPEAKER,
      title: 'What Was on the Carts?',
      body: 'The black dust on the ore carts holds only iron and oxygen. Iron makes more than one oxide, so its color alone does not give its formula.',
      parts: [
        { title: 'What You Have', body: 'Heat a sample in hydrogen, as with the copper oxides. The oxygen leaves as water vapor and the iron stays.' },
        { title: 'Whole Numbers', body: 'If the ratio of moles is not a whole number, multiply both sides until it is.' }
      ]
    },
    prompt: 'What is the formula of the black dust?',
    widget,
    table: tbl({
      fixtures: [
        stationFixture('heat', { x: 36, y: 32 }, {
          art: 'crucible', title: 'Heating in hydrogen', stepLabel: 'Contents', runLabel: 'Measure', body: 32,
          samples: [{ name: 'Dust', steps: [{ name: 'Dust', reads: [['Mass', '2.315 g']], fill: 0.8, tint: SOLID_TINT.fe3o4, hot: false }, { name: 'Iron left', reads: [['Mass', '1.675 g']], fill: 0.6, tint: SOLID_TINT.iron, gas: 'H2O' }] }]
        }),
        subsFixture('f', { x: 100, y: 20.5 }, { elements: ['Fe', 'O'], max: 8, w: 48 }),
        plaqueFixture('ref', MASSES, { x: 100, y: 53 }, ['Fe: 55.85', 'O: 16.00'], { w: 48 })
      ],
      zones: {}
    }, 128, 68),
    hints: [
      'Measure the dust, then the iron it leaves.',
      'Find the oxygen by subtracting, and turn both elements into moles.',
      'Divide by the smaller amount, then multiply both numbers until each is whole.'
    ],
    check(state) {
      const t = state.table; const n = subsRead(t, 'f');
      if (stationTodo(t, 'heat')) return { ok: false, notYet: true, msg: 'Measure the dust and the iron it leaves.' };
      if (missing(n)) return { ok: false, notYet: true, msg: `Set how many ${missing(n)} atoms are in the formula.` };
      if (equal(n, DUST.simple)) return { ok: true };
      if (multiple(n, DUST.simple)) return { ok: false, msg: `${ce(n)} has the right ratio of atoms, but not in the smallest whole numbers.` };
      return { ok: false, msg: `2.315 g of ${ce(n)} would leave ${(DUST.oxide * n.Fe * 55.85 / fineMass(plain(n))).toFixed(3)} g of iron. The balance reads 1.675 g.` };
    },
    reward: {
      log: '0.0300 mol of Fe and 0.0400 mol of O: the dust is $\\ce{Fe3O4}$.',
      title: 'Named From Two Masses',
      body: 'The dust held three iron atoms for every four oxygen atoms, so it is $\\ce{Fe3O4}$. This black iron oxide is not the red one, $\\ce{Fe2O3}$, that comes out of the mine here.',
      math: {
        find: 'the formula of the black dust', key: NM_KEY,
        steps: [
          { tex: 'n_{\\ce{Fe}} = \\frac{\\hl{1.675}}{\\hl{55.85}} = \\hl{0.0300\\text{ mol}}', say: 'Turn the iron that is left into moles.' },
          { tex: 'n_{\\ce{O}} = \\frac{\\hl{2.315 - 1.675}}{\\hl{16.00}} = \\hl{0.0400\\text{ mol}}', say: 'The mass that left was oxygen.' },
          { tex: '\\frac{\\hl{0.0300}}{0.0300} : \\frac{\\hl{0.0400}}{0.0300} = \\hl{1 : 1.33}', say: 'Divide both by the smaller amount.' },
          { tex: '\\hl{3} \\times (1 : 1.33) = \\hl{3 : 4} \\rightarrow \\hl{\\ce{Fe3O4}}', say: 'Multiply both by 3 to make them whole.' }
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
      body: 'A formula is measured. Separate the elements, find the mass of each, turn the masses into moles, and the smallest whole-number ratio is the formula. When one element cannot be collected, subtract the others from the sample.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const steps = (fixture, n) => Array.from({ length: n }, (_, i) => [dial(fixture, 'step', i + 1), { run: fixture }]).flat();
const formula = n => Object.entries(n).map(([el, k]) => dial('f', el, k));
const both = [dial('heat', 'sample', 1), ...steps('heat', 2), dial('heat', 'sample', 2), ...steps('heat', 2)];

export const SOLUTIONS = [
  [{ run: 'burn' }, ...formula(TAR.simple)],
  [{ run: 'burn' }, ...formula(ACID.simple)],
  [{ run: 'syr' }, ...formula(GAS.formula)],
  [...steps('heat', 4), typed('x', '7')],
  [...steps('bal', 2), put('ca', 'slot:metal')],
  [...both, put('cu2o', 'slot:A'), put('cuo', 'slot:B')],
  [...steps('heat', 4), typed('pct', '80.1')],
  [...steps('heat', 2), ...formula(DUST.simple)]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [{ run: 'burn' }, ...formula({ C: 5, H: 2 })],
  [{ run: 'burn' }, ...formula({ C: 1, H: 1, O: 1 })],
  [{ run: 'syr' }, ...formula({ C: 2, H: 5 })],
  [...steps('heat', 4), typed('x', '5')],
  [...steps('bal', 2), put('mg', 'slot:metal')],
  [...both, put('cuo', 'slot:A'), put('cu2o', 'slot:B')],
  [...steps('heat', 4), typed('pct', '35.2')],
  [...steps('heat', 2), ...formula({ Fe: 2, O: 3 })]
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

export const CHECKS = { TAR, ACID, GAS, GREEN, CHLORIDE, METALS, COPPER, OXIDES, FLUX, FLUX_PCT, DUST };

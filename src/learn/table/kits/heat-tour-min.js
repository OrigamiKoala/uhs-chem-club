/**
 * kits/heat-tour-min.js — Ember Reach's Tour: a moving demonstration for every tool and as few words as will do.
 *
 * Each step is a few words under a short film of the tool being used (`table/tour-demo.js`): a real stage's table, played with its own
 * scripted solution (or, for a dial-and-drag tool, a hand moving its dial), so the film is drawn by the bench's own painters and the
 * particles in it move. The words say only what the film cannot: which key, which piece. They explain how a tool works, never which move
 * solves a stage. This file loads after `heat-tour.js` and replaces its longer words.
 */

import { addTourText } from '../tour.js';
import { addTourDemo, stageDemo } from '../tour-demo.js';

const T = (title, text) => ({ title, text, dials: false });

// The benches before "calorimeter" is taught (q2-calorimetry, stage 4) call it what is written on it: water, iron, a water bath.
const early = f => /^(water|iron)\b/i.test(f?.label || '');
const cupOf = t => Object.values(t?.fixtures || {}).find(f => f.kind === 'cup');

addTourText({
  'heat:cup': T(f => (f.props?.joulesList ? 'Heater and thermometer' : early(f) ? 'Water bath' : 'Calorimeter'), (f, t) => {
    if (f.props?.joulesList) return 'Turn the "Heater" dial to add heat and watch the temperature change.';
    const name = early(f) ? 'water bath' : 'calorimeter';
    return Object.keys(t?.pieces || {}).length ? `Drop a sample into the ${name} and watch the water temperature change.` : `Read the thermometer on the ${name} to see how much the water warmed.`;
  }),
  'heat:lattice': T('Particles in the blocks', 'Each box shows the particles in the block above. Hotter particles vibrate faster.'),
  'heat:rxn': T('Reaction view', 'Shows the molecules in the reaction rearranging.'),
  'heat:curve': T('Heating curve', 'Slide the Burner dial to warm, melt, and boil the sample.'),
  'heat:lead': T('Preview', 'Watch this example play first.'),
  'heat:shelves': T('Energy diagram', 'Drag the right level up or down, or turn the ΔH dial.'),
  'heat:well': T('Bond dissociation tool', 'Slide the knob or drag the atoms apart to read the energy.'),
  'heat:ledger': T('Bond table', 'Totals the bonds in each tray. Move or duplicate a card to update both totals.'),
  'heat:stack': T('Reaction stack', 'Adds the cards in the tray. Matching substances cancel, and the ladder tracks totals.'),
  'heat:cells': T('Cells and gate', 'Drag a particle into a cell, then press "Log".'),
  'heat:chamber': T('Shaking chamber', 'Press "{run}". The bars track how many particles land on the left.'),
  'heat:plot': T('Temperature plot', 'Slide the Temperature dial to compare heat and entropy at each temperature.'),
  'heat:warm': T('Warmed sample', 'Turn the "Heater" dial to speed particles up and reach higher rungs.'),
  'heat:ways': T('Both sides', 'Shows ways the system gains beside ways its surroundings lose.'),
  'heat:pinned': T('Pinned cylinder', 'This is the gas before the pin is pulled, with a weight on its piston.'),
  'heat:push': T('Gas cylinder', 'Tap one of the three ways to let the gas out, then read its temperature.'),
  'heat:runs': T('Heated cylinder', 'Tap a run to see the heat put in and how far the piston moved.'),
  'heat:paths': T('Pressure and volume', 'Tap a way to see it on the graph. Its row fills in and stays.'),
  'heat:bomb': T('Bomb calorimeter', 'Tap a fuel to burn it under water and read the rise in temperature.'),
  'heat:molds': T('Two vessels', 'Tap "After" to run the reaction in both. One piston is locked and one is free.'),
  'heat:squeeze': T('Two pistons', 'Tap a volume to press both gases to it.'),
  'heat:freezesum': T('Freezing water', 'This shows a mole of water freezing and what the surroundings receive.'),
  'heat:detour': T('Two routes', 'The dashed arrow is the hot reaction. The solid arrows go round through 298 K.'),
  'heat:stair': T('Energy stairs', f => (f.props?.set === 'ions' ? 'Tap a number to take that many steps.' : 'Each arrow is one step, with its energy beside it. An arrow marked ? has not been measured.')),
  'heat:mgas': T('Magnesium in chlorine', 'This is the metal and the gas before they react.'),
  'heat:which': T('Three formulas', 'Tap a formula to see what it takes and what it gives back.'),
  'heat:atoms': T('Molecule and atoms', 'This shows one molecule and the atoms it comes apart into.'),
  'heat:dissolve': T('Salt in water', 'Tap a salt to read the energy of its crystal and its dissolved ions.'),
  'heat:order': T('Water round an ion', 'Tap a salt. Pale water molecules are held still and blue ones tumble.'),
  'heat:oilwater': T('Butane in water', 'This shows one butane molecule and the water around it.'),
  'heat:spread': T('Drifting particles', 'Turn the Particles dial. The trace follows the share on the left.'),
  'heat:freeze': T('Cooling crystal', 'Turn the "Cool to" dial and watch each atom shake about its site.'),
  'heat:marker': T('Number dial', 'Drag the knob to select your number.'),
  'heat:selector': T('Answer list', 'Tap an option directly to select it.')
}, {
  block: ['Metal block', 'Drag one block onto another to join them. Tap the gap to separate.'],
  charge: ['Sample', (p, t) => `Drag a sample onto the mouth of the ${early(cupOf(t)) ? 'water bath' : 'calorimeter'}. Any dots count its molecules in moles.`],
  eqn: ['Reaction card', 'Drag into the stack. Tap to Flip, Duplicate, or Remove.'],
  bond: ['Bond card', 'Drag into a tray. Tap to Duplicate or Remove.'],
  shelf: ['Energy diagram', 'Drag it into the matching slot or tray.'],
  phase: ['Particle box', 'Drag it into order along the rail.'],
  stmt: ['Statement', 'Drag it into the matching slot or tray.'],
  shift: ['Change card', 'Dots show particles before and after. Drag it into a tray.'],
  tag: ['Name card', 'Drag it into the answer slot.'],
  note: ['Prediction card', 'Drag your choice into the prediction slot.'],
  gcard: ['Line card', 'Shows ΔG versus temperature. Drag it into the matching tray.'],
  num: ['Number card', 'Drag it into the answer slot.'],
  chip: ['Card', 'Drag it into the matching slot or tray.'],
  ptc: ['Particle', 'Drag it into a cell, then press "Log".']
});

const unit = f => () => import(`../../quests/unit05/${f}.js`);
const demo = (key, file, index, o) => addTourDemo(`heat:${key}`, () => stageDemo(unit(file), index, o));

/** A hand moving one dial in steps: for a tool whose film is the dial. `at` places the hand on the picture's drag zone. */
async function dialDemo(file, index, fid, dial, fractions, { gap = 1.3 } = {}) {
  const [MODEL, LAYOUT, mod] = await Promise.all([import('../model.js'), import('../layout.js'), unit(file)()]);
  const stage = mod.STAGES[index];
  const table = MODEL.createTable(stage.table, stage.title);
  const f = table.fixtures[fid];
  const box = LAYOUT.fixtureLayout(f).box;
  const d = f.dials[dial];
  const steps = fractions.map((fr, k) => {
    const value = Math.round(d.min + fr * (d.max - d.min));
    const along = f.kind === 'shelves' ? { x: box.x0 + f.size.w * 0.75, y: box.y0 + f.size.h - 11 - fr * (f.size.h - 24) }
      : { x: box.x0 + 6 + fr * (f.size.w - 10), y: box.y0 + f.size.h * 0.35 };
    return { at: 1 + k * gap, action: { setDial: { fixture: fid, dial, value } }, tap: along };
  });
  return { table, steps, loop: 1 + fractions.length * gap + 1.6 };
}
/** A table that only moves: a mechanism view with nothing to press. */
async function idleDemo(file, index) {
  const [MODEL, mod] = await Promise.all([import('../model.js'), unit(file)()]);
  const stage = mod.STAGES[index];
  return { table: MODEL.createTable(stage.table, stage.title), steps: [], loop: 8 };
}

demo('fx_pinned', 'q8-work', 0);
demo('fx_push', 'q8-work', 1, { max: 2 });
demo('fx_runs', 'q8-work', 2, { max: 2 });
demo('fx_paths', 'q8-work', 3, { max: 2 });
demo('fx_bomb', 'q8-work', 4, { max: 2 });
demo('fx_molds', 'q8-work', 5, { max: 2 });
demo('fx_squeeze', 'q8-work', 6, { max: 2 });
demo('fx_stair', 'q9-lattice', 0, { max: 2 });
demo('fx_mgas', 'q9-lattice', 3);
demo('fx_which', 'q9-lattice', 4, { max: 2 });
demo('fx_dissolve', 'q9-lattice', 6, { max: 2 });
demo('fx_order', 'q9-lattice', 7, { max: 2 });
addTourDemo('heat:fx_freezesum', () => idleDemo('q8-work', 7));
addTourDemo('heat:fx_detour', () => idleDemo('q8-work', 8));
addTourDemo('heat:fx_atoms', () => idleDemo('q9-lattice', 5));
addTourDemo('heat:fx_oilwater', () => idleDemo('q9-lattice', 8));
demo('fx_lattice', 'q1-flow', 0, { max: 1 });
demo('pc_block', 'q1-flow', 0, { max: 1 });
addTourDemo('heat:fx_lead', () => idleDemo('q1-flow', 1));
demo('pc_note', 'q1-flow', 1, { max: 1 });
demo('pc_charge', 'q1-flow', 3, { max: 2 });
demo('fx_cup', 'q2-calorimetry', 2, { max: 2 });
demo('pc_tag', 'q2-calorimetry', 7, { max: 2 });
addTourDemo('heat:fx_curve', () => dialDemo('q2-calorimetry', 9, 'heating', 'heat', [0, 0.35, 0.55, 0.8, 1]));
addTourDemo('heat:fx_shelves', () => dialDemo('q3-enthalpy', 0, 'chart', 'after', [0.5, 1, 0, 0.25]));
addTourDemo('heat:fx_rxn', () => idleDemo('q3-enthalpy', 3));
addTourDemo('heat:fx_well', () => dialDemo('q4-bonds', 1, 'crank', 'pull', [0.35, 0.7, 1]));
addTourDemo('heat:fx_marker', () => dialDemo('q4-bonds', 5, 'dH', 'value', [0.5, 0.9]));
demo('fx_ledger', 'q4-bonds', 2, { max: 4 });
demo('pc_bond', 'q4-bonds', 2, { max: 4 });
demo('fx_stack', 'q5-hess', 2, { max: 4 });
demo('pc_eqn', 'q5-hess', 2, { max: 4 });
addTourDemo('heat:fx_selector', () => dialDemo('q4-bonds', 1, 'after', 'value', [0.4, 1]));
demo('fx_chamber', 'q6-entropy', 1, { max: 3 });
demo('pc_shift', 'q6-entropy', 3, { max: 3 });
demo('pc_phase', 'q6-entropy', 5, { max: 3 });
addTourDemo('heat:fx_plot', () => dialDemo('q7-gibbs', 2, 'plot', 'temp', [0, 0.5, 1]));
demo('pc_gcard', 'q7-gibbs', 3, { max: 3 });
addTourDemo('heat:fx_spread', () => dialDemo('q6-entropy', 2, 'spread', 'n', [0, 0.34, 0.67, 1], { gap: 2.4 }));
addTourDemo('heat:fx_freeze', () => dialDemo('q6-entropy', 6, 'crystal', 'temp', [0, 0.5, 1], { gap: 2.4 }));
addTourDemo('heat:fx_ways', () => idleDemo('q7-gibbs', 1));
addTourDemo('heat:fx_warm', () => dialDemo('q6-entropy', 4, 'warmer', 'temp', [0, 0.5, 1]));
addTourDemo('*:rail', () => stageDemo(unit('q3-enthalpy'), 6, { max: 3 }));
addTourDemo('heat:predict', () => stageDemo(unit('q4-bonds'), 0, { max: 1 }));
addTourDemo('heat:predict_slot', () => stageDemo(unit('q8-work'), 0, { max: 1 }));

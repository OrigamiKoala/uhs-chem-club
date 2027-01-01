/**
 * kits/matter-tour-min.js — Mirrowen's Tour: a moving demonstration for every tool and as few words as will do.
 *
 * Each step is a few words under a short film of the tool being used (`table/tour-demo.js`): a real stage's table, played with its own
 * scripted solution, so the film is drawn by the bench's own painters and the particles in it move. The words say only what the film
 * cannot: which key, which piece. They explain how a tool works, never which move solves a stage. This file loads after the bench files and
 * replaces their longer words.
 */

import { addTourText } from '../tour.js';
import { addTourDemo, stageDemo } from '../tour-demo.js';

const T = (title, text) => ({ title, text, dials: false });

addTourText({
  'matter:press': T('Piston and tank', 'Drag the piston down, or press "Transfer" to move the flask contents into the tank.'),
  'matter:window': T('Particle view', 'Turn the "Heater" dial. "Read Molecule" names the molecules in the view.'),
  'matter:jarscale': T('Balance', 'Put a flask on the pan and press "Weigh".'),
  'matter:probe': T('Probe', 'Put a card in the slot and press the button to measure the energy.'),
  'matter:well': T('Bond', 'Drag one atom away from the other. The meter shows the energy.'),
  'matter:vapour': T('Flask and pressure reading', 'Put a liquid in the flask and press "Settle". The reading shows where pressure levels off.'),
  'matter:surface': T('Surface plate', 'Put a liquid in the slot and press "Test".'),
  'matter:cell': T('Equal boxes', 'Put a sample in the box and press "Weigh".'),
  'matter:solidtest': T('Tester', 'Put a sample in, pick a test if shown, and press the button.'),
  'matter:heatcurve': T('Heater and recorder', 'Press "Heat" to add energy. The pen plots temperature against heat added.'),
  'matter:cooler': T('Cooler', 'Put a sample in the slot and press "Cool".'),
  'matter:phasemap': T('Pressure and temperature', 'Pick a pressure with the dial and press "Heat".'),
  'matter:flask': T('Flask bench', 'Test the sample or add water and watch the particles.'),
  'matter:filter': T('Filter', 'Put a mixture in the slot and press "Filter".'),
  'matter:strip': T('Paper strip', 'Put an ink in the slot and press "Run Strip".'),
  'matter:still': T('Still', 'Press "Boil & Collect" to heat the flask and fill the next vial.'),
  'matter:boiler': T('Boiling flask', 'Put a card in the slot, set the "Dissolved" dial and press "Boil".'),
  'matter:gauges': T('Scales', 'A close view of three instruments. Read each one at the level of its liquid.'),
  'matter:fillings': T('Fill it five times', 'Pick a piece of glassware and press "Fill". Each dot is one filling.'),
  'matter:makeup': T('Volumetric flask', 'Press the button to make the solution. The readings describe what is in the flask.'),
  'matter:faulty': T('Two flasks', 'Pick a mistake and press "Make Both" to compare it with the solution made with care.'),
  'matter:acidpour': T('Acid and water', 'Pick what is already in the beaker, then press "Pour" to add the other liquid.'),
  'matter:lastdigit': T('Last digit', '"Shift Both" works the result again with both last digits one lower, then one higher.'),
  'matter:trace': T('Graph', 'The key draws a run on the graph. Runs already made stay on it.'),
  'matter:mates': T('Two molecules', 'Pick a pair, then press "Bring Together" to see how they meet.'),
  'matter:owners': T('Electron counter', 'Pick a compound, then press "Assign the Electrons" to give each shared pair to an atom.'),
  'matter:angles': T('Bond angle', 'Pick a pair, then press "Change" to turn the first molecule into the second.'),
  'matter:boxes': T('Particle views', 'Each view shows the particles in one sample.'),
  'matter:cuvette': T('Absorbance', 'Pick a sample and press "Read". The graph shows solutions of known concentration.'),
  'matter:plaque': T('Plate', 'Facts for the stage. It does not change.'),
  'matter:lead': T('Watch first', 'Watch how the particles move before you choose your prediction.'),
  'matter:mlead': T('Watch first', 'Watch the short preview clip before you choose your prediction.'),
  'matter:closedflask': T('Sealed flask', f => (f.props?.mode === 'heat' ? 'Tap a temperature to add a point to the graph. The mass of liquid left is printed.' : 'Tap an amount of water. Its vapor pressure is printed beside the sealed flask.')),
  'matter:vpiston': T('Vapor under a piston', 'Tap a volume to move the piston. Each one adds a point to the graph.'),
  'matter:boilpot': T('Boiling chamber', 'Tap an outside pressure. The chamber boils ethanol under it.'),
  'matter:xcount': T('Counted mixtures', 'Tap a mixture to see how many of its molecules are of each kind.'),
  'matter:warmsol': T('Warmed flask', 'Tap a temperature and read what changed.'),
  'matter:densol': T('Liter flask', 'This shows one liter of the solution and what is in it.'),
  'matter:mixvol': T('Two beakers', 'Tap "Mixed" to pour them together.'),
  'matter:loadsol': T('Vapor gauge', 'Tap each solution. Its row fills in and stays.'),
  'matter:duo': T('Two liquids', f => (f.props?.mode === 'vapor' ? 'The upper window is the vapor and the lower one is the liquid it came from.' : 'Tap a mixture to read the pressure of each vapor above it.')),
  'matter:devline': T('Pressure graph', 'Tap a flask. The dots were measured, and the dashed line is what Raoult\'s law predicts.'),
  'matter:coolbath': T('Freezing bath', 'Tap a bottle to see the temperature it freezes at.'),
  'matter:watchice': T('Ice and solution', 'Tap a temperature to read the vapor pressure over each one.'),
  'matter:ioncount': T('Solutions', f => (f.props?.mode === 'four' ? 'Tap a solution to see what is floating in it.' : 'This shows what is in the water and the temperature it freezes at.')),
  'matter:supercool': T('Cooling record', 'Tap to run the slow stretch back to earlier times.'),
  'matter:utube': T('U-tube', f => (f.props?.mode === 'rise' ? 'Tap a time to see the two levels and the water crossing the membrane.' : 'The solution on the right has stopped climbing. The rows give its height and pressure.')),
  'matter:presscell': T('Press cell', f => (f.props?.sys === 'sulfur' ? 'Tap a pressure and a temperature. The amber point moves, and the cell shows the phase.' : 'Tap a pressure. The amber point moves, and the cell shows the phase.')),
  'matter:lineplot': T('Straight-line graph', 'Tap two points, one in each row. The triangle shows the rise and the run.'),
  'matter:marker': T('Number dial', 'Drag the knob or click along the track to set your number.'),
  'matter:selector': T('Answer dial', 'Drag the knob or click along the track to pick your answer.')
}, {
  'matter:jar': ['Flask', 'Drag a flask into the instrument to test it.'],
  'matter:pbox': ['Molecule picture', 'The molecules in a flask. Pair each molecule picture with its matching flask.'],
  'matter:mol': ['Molecule card', 'Drag a card into the probe, then onto the rail or into a tray.'],
  'matter:liquid': ['Sample', 'Drag a sample into the instrument to test it.'],
  'matter:pack': ['Picture box', 'Compare the two arrangements and drag each box to its matching tray.'],
  'matter:solid': ['Solid sample', 'Drag a sample into the tester, then into a tray.'],
  'matter:hsamp': ['Sample card', 'Drag a sample card into the cooler to test it.'],
  'matter:sample': ['Sample', 'Drag a sample into the instrument to test it.'],
  'matter:smp': ['Sample card', 'Drag a sample card into the instrument to test it.'],
  'matter:note': ['Card', 'Drag your chosen card into the slot.'],
  'matter:tag': ['Name card', 'Drag each card into a tray or onto the rail.'],
  'matter:stmt': ['Statement', 'Drag each card into its matching slot.']
});

const unit = f => () => import(`../../quests/unit06/${f}.js`);
const demo = (key, file, index, o) => addTourDemo(`matter:${key}`, () => stageDemo(unit(file), index, o));
async function idleDemo(file, index) {
  const [MODEL, mod] = await Promise.all([import('../model.js'), unit(file)()]);
  const stage = mod.STAGES[index];
  return { table: MODEL.createTable(stage.table, stage.title), steps: [], loop: 8 };
}

demo('fx_press', 'q1-states', 0, { max: 1 });
demo('pc_matter_jar', 'q1-states', 0, { max: 1 });
demo('pc_matter_pbox', 'q1-states', 1, { max: 4 });
addTourDemo('matter:fx_lead', () => idleDemo('q1-states', 2));
addTourDemo('matter:fx_mlead', () => idleDemo('q1-states', 2));
demo('pc_matter_note', 'q1-states', 2, { max: 1 });
demo('fx_window', 'q1-states', 3, { max: 4 });
demo('pc_matter_tag', 'q1-states', 3, { max: 3 });
demo('pc_matter_stmt', 'q1-states', 4, { max: 3 });
demo('fx_jarscale', 'q1-states', 5, { max: 3 });
demo('fx_probe', 'q2-grip', 0, { max: 3 });
demo('pc_matter_mol', 'q2-grip', 0, { max: 3 });
demo('fx_well', 'q2-grip', 8, { max: 3 });
demo('fx_vapour', 'q3-boil', 1, { max: 3 });
demo('pc_matter_liquid', 'q3-boil', 1, { max: 3 });
demo('fx_surface', 'q3-boil', 7, { max: 3 });
demo('fx_selector', 'q3-boil', 7, { max: 4 });
demo('fx_cell', 'q4-solids', 4, { max: 3 });
demo('pc_matter_pack', 'q4-solids', 4, { max: 3 });
demo('fx_solidtest', 'q4-solids', 0, { max: 3 });
demo('pc_matter_solid', 'q4-solids', 0, { max: 3 });
demo('fx_marker', 'q5-crossing', 0, { max: 4 });
demo('fx_heatcurve', 'q5-crossing', 0, { max: 4 });
demo('fx_cooler', 'q5-crossing', 6, { max: 3 });
demo('pc_matter_hsamp', 'q5-crossing', 6, { max: 3 });
demo('fx_phasemap', 'q5-crossing', 7, { max: 3 });
demo('fx_flask', 'q6-solution', 1, { max: 3 });
demo('pc_matter_sample', 'q6-solution', 0, { max: 3 });
demo('fx_filter', 'q7-separate', 1, { max: 3 });
demo('pc_matter_smp', 'q7-separate', 1, { max: 3 });
demo('fx_strip', 'q7-separate', 2, { max: 3 });
demo('fx_still', 'q7-separate', 6, { max: 3 });
demo('fx_boiler', 'q7-separate', 7, { max: 3 });
demo('predict_slot', 'q10-closed', 0, { max: 1 });
demo('fx_closedflask', 'q10-closed', 2, { max: 4 });
demo('fx_vpiston', 'q10-closed', 3, { max: 4 });
demo('fx_lineplot', 'q10-closed', 4, { max: 1 });
demo('fx_boilpot', 'q10-closed', 5, { max: 1 });
demo('fx_presscell', 'q10-closed', 7, { max: 1 });
demo('fx_xcount', 'q8-fraction', 0, { max: 2 });
demo('fx_warmsol', 'q8-fraction', 1, { max: 2 });
demo('fx_mixvol', 'q8-fraction', 3, { max: 2 });
demo('fx_loadsol', 'q8-fraction', 5, { max: 2 });
demo('fx_duo', 'q8-fraction', 6, { max: 2 });
demo('fx_devline', 'q8-fraction', 8, { max: 2 });
demo('fx_coolbath', 'q9-particles', 0, { max: 2 });
demo('fx_watchice', 'q9-particles', 2, { max: 2 });
demo('fx_ioncount', 'q9-particles', 3, { max: 2 });
demo('fx_supercool', 'q9-particles', 5, { max: 2 });
demo('fx_utube', 'q9-particles', 6, { max: 2 });
addTourDemo('matter:fx_densol', () => idleDemo('q8-fraction', 2));

/** A hand moving a fixture's dials in turn: for a tool whose film is its dials. */
async function dialsDemo(file, index, fid, moves, { gap = 2.2 } = {}) {
  const [MODEL, LAYOUT, mod] = await Promise.all([import('../model.js'), import('../layout.js'), unit(file)()]);
  const stage = mod.STAGES[index];
  const table = MODEL.createTable(stage.table, stage.title);
  const f = table.fixtures[fid];
  const box = LAYOUT.fixtureLayout(f).box;
  const steps = moves.map(([dial, value], k) => ({ at: 1 + k * gap, action: { setDial: { fixture: fid, dial, value } }, tap: { x: box.x0 + 6 + (value - 1) / Math.max(1, f.dials[dial].max - 1) * (f.size.w - 10), y: box.y0 + 8 } }));
  return { table, steps, loop: 1 + moves.length * gap + 1.6 };
}
addTourDemo('matter:fx_bubble', () => dialsDemo('q3-boil', 5, 'inside', [['temp', 3], ['temp', 5], ['air', 2], ['temp', 3]]));
addTourDemo('matter:fx_soften', () => dialsDemo('q4-solids', 3, 'warm', [['heat', 3], ['heat', 5], ['heat', 6]]));
addTourDemo('matter:fx_trace', () => stageDemo(() => import('../../quests/unit05/q2-calorimetry.js'), 5, { max: 4, keep: a => a.run === 'temp' }));
addTourDemo('matter:fx_boxes', () => stageDemo(() => import('../../quests/unit08/q7-dissolve.js'), 5, { keep: () => false }));
addTourDemo('matter:fx_angles', () => stageDemo(() => import('../../quests/unit03/q6-shape.js'), 6, { max: 4, keep: a => a.run === 'ang' || a.setDial }));
addTourDemo('matter:fx_owners', () => stageDemo(() => import('../../quests/unit10/q1-halves.js'), 3, { max: 4, keep: a => a.run === 'own' || a.setDial }));
addTourDemo('matter:fx_mates', () => stageDemo(() => import('../../quests/unit06/q2-grip.js'), 4, { max: 4, keep: a => a.run === 'two' || a.setDial }));
/** Only the dial and the button of one tool: never the cards a stage asks for. */
const using = id => a => a.setDial?.fixture === id || a.run === id;
demo('fx_fillings', 'q11-measure', 1, { max: 4, keep: using('fill') });
demo('fx_makeup', 'q11-measure', 3, { max: 4, keep: using('make') });
demo('fx_acidpour', 'q11-measure', 4, { max: 4, keep: using('pour') });
demo('fx_lastdigit', 'q11-measure', 5, { max: 4, keep: using('last') });
demo('fx_faulty', 'q11-measure', 6, { max: 4, keep: a => a.setDial?.fixture === 'two' });
demo('fx_cuvette', 'q11-measure', 7, { max: 4, keep: using('light') });
demo('pc_matter_reason', 'q4-solids', 5, { max: 3 });

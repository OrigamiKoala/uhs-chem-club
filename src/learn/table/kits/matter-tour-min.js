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
  'matter:plaque': T('Plate', 'Facts for the stage. It does not change.'),
  'matter:lead': T('Watch first', 'Watch how the particles move before you choose your prediction.'),
  'matter:mlead': T('Watch first', 'Watch the short preview clip before you choose your prediction.'),
  'matter:closedflask': T('Sealed flask', f => (f.props?.mode === 'heat' ? 'Tap a temperature to add a point to the graph. The mass of liquid left is printed.' : 'Tap an amount of water. Its vapor pressure is printed beside the sealed flask.')),
  'matter:vpiston': T('Vapor under a piston', 'Tap a volume to move the piston. Each one adds a point to the graph.'),
  'matter:boilpot': T('Boiling chamber', 'Tap an outside pressure. The chamber boils ethanol under it.'),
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
demo('fx_well', 'q2-grip', 6, { max: 3 });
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
demo('fx_still', 'q7-separate', 5, { max: 3 });
demo('fx_boiler', 'q7-separate', 6, { max: 3 });
demo('predict_slot', 'q10-closed', 0, { max: 1 });
demo('fx_closedflask', 'q10-closed', 2, { max: 4 });
demo('fx_vpiston', 'q10-closed', 3, { max: 4 });
demo('fx_lineplot', 'q10-closed', 4, { max: 1 });
demo('fx_boilpot', 'q10-closed', 5, { max: 1 });
demo('fx_presscell', 'q10-closed', 7, { max: 1 });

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
demo('pc_matter_reason', 'q4-solids', 5, { max: 3 });

/**
 * kits/pans-tour-min.js — Teeter's Tour: a moving demonstration for every tool and as few words as will do.
 *
 * Each step is a few words under a short film of the tool being used (`table/tour-demo.js`): a real stage's table, played with its own
 * scripted solution, so the film is drawn by the bench's own painters. The words say only what the film cannot: which key, which piece.
 * They explain how a tool works, never which move solves a stage. This file loads after the other Tour files of the kit and replaces
 * their longer words.
 */

import { addTourText } from '../tour.js';
import { addTourDemo, stageDemo } from '../tour-demo.js';

const T = (title, text) => ({ title, text, dials: false });

const hasSquared = t => Object.values(t?.pieces || {}).some(p => p.kind === 'rtile' && p.props?.p > 1);
const hasFixtureKind = (t, k) => Object.values(t?.fixtures || {}).some(f => f.kind === k);
const hasEmptyIceSlot = t => Object.values(t?.zones?.slots || {}).some(
  s => s.id.includes('.c') && !Object.values(t?.pieces || {}).some(p => p.zone === `slot:${s.id}`)
);

addTourText({
  'pans:pan': T('Vessel', f => {
    if (f?.props?.tracer) return 'Press "Run" and watch the eight starred particles.';
    if (f?.props?.ghost) return 'Press "Run" and compare the solid lines with the dashed lines.';
    return 'Press "Run". Particles change color and the graph tracks their counts over time.';
  }),
  'pans:choice': T('Choice', f => f?.props?.placeholder ? `Select your answer (${f.props.placeholder}).` : 'Tap the option you choose.'),
  'pans:vsl': T('Vessels', f => {
    if (f?.noRun && f?.props?.showK && (f?.props?.pans?.length || 0) > 1) return 'Compare the K value printed on each vessel, then tap the vessel you choose.';
    if (f?.noRun) return 'Read the settled amounts from the bars and the equation beside them.';
    return `Press "${f?.runLabel || 'Settle'}" to let the vessels reach equilibrium. Each bar shows the amount of one substance.`;
  }),
  'pans:rig': T('Ratio board', (f, t) =>
    hasSquared(t)
      ? 'Set substances above and below the fraction line; ² squares that amount.'
      : 'Set substances above and below the fraction line to divide top by bottom.'
  ),
  'pans:qk': T('Test vessel', f =>
    f?.noRun
      ? 'Place a mixture card in the slot to compare Q against K.'
      : 'Place a mixture card in the slot, then press "Run".'
  ),
  'pans:vessel': T('Vessel', f => {
    const p = f?.props || {};
    const acts = [];
    if (f?.dials?.vol) acts.push('Drag the amber piston');
    if (p.heat) acts.push('Tap heat or cool');
    if (p.trap) acts.push('Tap "take out"');
    if (p.supply) acts.push('Tap the gas supply');
    if (p.answer) acts.push('tap the graph (higher / same / lower)');
    if (!acts.length) return f?.noRun ? 'Use the vessel readings and Q indicator to decide how each change shifts the balance.' : (p.catalyst ? 'Press "Run" to watch how fast and where the vessel settles.' : 'Press "Run" to watch where the vessel settles.');
    const line = `${acts.join(', then ')}${f?.noRun ? '.' : ', then press "Run".'}`;
    return line.charAt(0).toUpperCase() + line.slice(1);
  }),
  'pans:selector': T('Answer dial', 'Drag the knob or tap a label below the track to choose your answer.'),
  'pans:icebars': T('Vessel', f =>
    f?.noRun
      ? 'Compare the equilibrium bars with the dotted starting outlines.'
      : 'Press "Run". Each bar animates to equilibrium, leaving its start as a dotted outline.'
  ),
  'pans:clip': T('Demonstration', 'Watch how the particles move as the clip plays.'),
  'pans:kcheck': T('K analyzer', 'Place a reaction card on the tray, then press "Read K".'),
  'pans:kstack': T('Stack', 'Drag reaction cards onto the stack. Shared substances on opposite sides cancel out.'),
  'pans:stack': T('Stack', 'Drag reaction cards onto the stack. Shared substances on opposite sides cancel out.'),
  'pans:pgas': T('Gas box', 'More particles in the same box give higher pressure.'),
  'pans:beaker': T('Beaker', f => {
    if (f?.runLabel) return `Press "${f.runLabel}" to add solid until extra solid stays on the bottom.`;
    if (f?.dials?.c) return 'Drag or tap the "Sulfate added" dial at the bottom to add sulfate.';
    if (f?.props?.showDissolved) return 'Compare the dissolved salt amounts on each beaker, then tap your choice.';
    return 'Read the ion concentrations on each beaker and compare with the plate.';
  }),
  'pans:kspform': T('Expression', 'Click the arrows above or below each exponent (0 leaves a solid out).'),
  'pans:kbars': T('Vessel', f =>
    f?.noRun
      ? 'Read the settled bars and use the formula with the calculator.'
      : 'Press "Run" on each vessel to see how much product forms.'
  ),
  'pans:meet': T('Close-up', f => `Molecules fly and bounce; a spark marks two meeting. Press "${f?.runLabel || 'Double'}" and compare the counts.`),
  'pans:swap': T('Close-up', 'One reaction, close up: watch which atoms end up together.'),
  'pans:hill': T('Energy hill', 'A molecule reacts by climbing over the top; a ringed dot is climbing now.'),
  'pans:surface': T('Close-up', 'Watch ions break off the crystal into water and land back on it.'),
  'pans:pulls': T('Energy Bars', f =>
    f?.props?.water
      ? 'Press "Run" to dissolve the salt and compare the ΔH and TΔS bars.'
      : 'Compare the ΔH and TΔS bars (ΔG = ΔH − TΔS), then tap your choice.'
  )
}, {
  'pans:note': ['Cards', 'Drag one card to the slot.'],
  'pans:tag': ['Cards', (p, t) => hasFixtureKind(t, 'kbars')
    ? 'Drag each ΔG° card into the matching slot under its vessel.'
    : 'Read these cards; they give the starting amounts.'
  ],
  'pans:dgm': ['Diagram', 'A frozen vessel. Drag it to the slot.'],
  'pans:arw': ['Reaction arrow', 'Drag the arrow card that matches each vessel into its slot.'],
  'pans:rtile': ['Concentration card', 'Drag or tap to place it above or below the fraction line.'],
  'pans:mixc': ['Mixture card', (p, t) =>
    hasFixtureKind(t, 'qk')
      ? 'Place a mixture card in the test vessel to compare Q against K.'
      : hasFixtureKind(t, 'clip')
        ? 'Read the mixture amounts and K to make your prediction.'
        : 'Calculate Q from the amounts on each card, then sort it into a tray.'
  ],
  'pans:rxn': ['Reaction card', (p, t) =>
    (t?.tools || []).includes('scale')
      ? 'Select a card, use Flip or Double reaction, then place it on the K analyzer.'
      : 'Place a reaction on the K analyzer to measure its K.'
  ],
  'pans:ktile': ['K card', 'Drag the matching K value into the answer slot.'],
  'pans:ichip': ['Change card', (p, t) =>
    hasEmptyIceSlot(t)
      ? 'Drag a change card into each column of the Change row.'
      : 'The Change row is already filled; read the Equilibrium row at the bottom.'
  ],
  'pans:chip': ['Change card', 'Drag each change card into the tray for the direction it shifts the vessel.'],
  'pans:eqn': ['Reaction card', 'Drag two reaction cards onto the stack so their sum matches the target reaction.']
});

const unit = f => () => import(`../../quests/unit08/${f}.js`);
const demo = (key, file, index, o) => addTourDemo(`pans:${key}`, () => stageDemo(unit(file), index, o));

demo('fx_pan', 'q1-both', 0, { max: 3 });
demo('fx_choice', 'q2-k', 9, { max: 4 });
demo('fx_vsl', 'q2-k', 9, { max: 3 });
demo('fx_rig', 'q2-k', 1, { max: 4 });
demo('pc_pans_rtile', 'q2-k', 1, { max: 4 });
demo('fx_qk', 'q3-q', 2, { max: 3 });
demo('pc_pans_mixc', 'q3-q', 4, { max: 3 });
demo('fx_kcheck', 'q4-properties', 2, { max: 3 });
demo('pc_pans_rxn', 'q4-properties', 2, { max: 4 });
demo('pc_pans_ktile', 'q4-properties', 0, { max: 3 });
demo('fx_icebars', 'q5-ice', 0, { max: 4 });
demo('pc_pans_ichip', 'q5-ice', 4, { max: 4 });
demo('fx_vessel', 'q6-lean', 0, { max: 3 });
demo('fx_selector', 'q6-lean', 0, { max: 3 });
demo('pc_pans_chip', 'q6-lean', 8, { max: 3 });
demo('fx_beaker', 'q7-dissolve', 0, { max: 3 });
demo('fx_kspform', 'q7-dissolve', 1, { max: 3 });
demo('fx_kbars', 'q8-free', 1, { max: 3 });
demo('fx_pulls', 'q8-free', 4, { max: 3 });
demo('fx_stack', 'q8-free', 6, { max: 4 });
demo('pc_pans_eqn', 'q8-free', 6, { max: 4 });
demo('fx_clip', 'q4-properties', 1, { max: 1 });
demo('predict_slot', 'q9-slope', 0, { max: 1 });
demo('fx_gvessel', 'q9-slope', 1, { max: 1 });
demo('fx_bulbs', 'q9-slope', 3, { max: 1 });
demo('fx_lineplot', 'q9-slope', 5, { max: 1 });
demo('fx_kiln', 'q9-slope', 7, { max: 1 });
// The two olympiad benches: the table as it stands, and only the dials that read something. No answer is typed or placed here.
const look = (key, file, index) => demo(key, file, index, { keep: () => false }), read = (key, file, index) => demo(key, file, index, { keep: a => Boolean(a.setDial) });
look('fx_kpflask', 'q10-pressure', 1); read('fx_kpwalls', 'q10-pressure', 3); read('fx_kpsolid', 'q10-pressure', 6); look('fx_kpsum', 'q10-pressure', 7);
look('fx_slsalt', 'q11-select', 0); read('fx_sldrip', 'q11-select', 2); look('fx_slswap', 'q11-select', 3); look('fx_slligand', 'q11-select', 4); look('fx_slleast', 'q11-select', 7);
demo('fx_meet', 'q2-k', 2, { max: 1 });
demo('fx_swap', 'q5-ice', 0, { max: 1 });
demo('fx_hill', 'q6-lean', 4, { max: 2 });
demo('fx_surface', 'q7-dissolve', 0, { max: 2 });
demo('pc_pans_note', 'q1-both', 1, { max: 2 });
demo('pc_pans_tag', 'q2-k', 0, { max: 2 });
demo('pc_pans_arw', 'q1-both', 6, { max: 2 });

// What is true of every table: one drag, shown once.
addTourDemo('*:table', () => stageDemo(unit('q1-both'), 1, { max: 2 }));
addTourDemo('*:trays', () => stageDemo(unit('q4-properties'), 2, { max: 3 }));
addTourDemo('*:prediction', () => stageDemo(unit('q1-both'), 1, { max: 2 }));

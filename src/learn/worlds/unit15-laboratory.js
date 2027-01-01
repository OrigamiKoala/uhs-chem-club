/**
 * unit15-laboratory.js — Learn world 15: Touchstone (laboratory work). Spec: `docs/plans/usnco-coverage-and-quest-plan.md`, section 4.6.
 *
 * The one world played in the laboratory (`src/learn/lab/`) and not on the tabletop: sixteen experiments done by hand on a simulated bench. It has no
 * boss. Guidance fades from one instruction at a time (labs 1 to 4) to a procedure the student writes (labs 12 to 16). Ten are AP; the six marked `optional` are
 * Olympiad labs, and no required lab builds on one.
 */
const lab = (id, title, line, stageCount, load, extra = {}) => ({ id, title, line, arena: 'lab', play: 'lab', stageCount, status: 'live', module: load, ...extra });
const OLYMPIAD = { optional: true, beyondAp: true };

export const UNIT_15 = {
  id: 'unit15',
  order: 15,
  code: '15',
  unit: 'Unit 15',
  world: 'Touchstone',
  place: 'Assay house',
  title: 'Laboratory Chemistry',
  line: 'Weigh, titrate, filter, separate and time real experiments, then find the mistake.',
  brief: 'Do sixteen experiments by hand: make solutions, titrate, measure color, heat and rate, weigh precipitates, separate mixtures and name unknowns from your own readings.',

  quests: [
    lab('l03-titrate', 'Titrating Vinegar', 'A shipment of vinegar with no strength on the label.', 5, () => import('../quests/unit15/l03-titrate.js')),
    lab('l14-shell', 'Calcium Carbonate in Eggshell', 'How much of a shell is calcium carbonate?', 4, () => import('../quests/unit15/l14-shell.js'))
  ]
};


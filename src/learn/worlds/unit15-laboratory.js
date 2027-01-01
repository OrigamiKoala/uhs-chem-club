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
  place: 'Old laboratory',
  title: 'Laboratory Chemistry',
  line: 'Weigh, titrate, filter, separate and time real experiments, then find the mistake.',
  brief: 'Do sixteen experiments by hand: make solutions, titrate, measure color, heat and rate, weigh precipitates, separate mixtures and name unknowns from your own readings.',

  quests: [
    lab('l01-standard', 'Two Solutions of Copper', 'Make one solution by weighing and a second by diluting the first.', 5, () => import('../quests/unit15/l01-standard.js')),
    lab('l02-color', 'Copper in Brass', 'How much of a brass fitting is copper? Its color tells.', 5, () => import('../quests/unit15/l02-color.js')),
    lab('l03-titrate', 'Titrating Vinegar', 'A shipment of vinegar with no strength on the label.', 5, () => import('../quests/unit15/l03-titrate.js')),
    lab('l04-heat', 'A Salt for a Hand Warmer', 'Three salts, one cup, and a budget.', 5, () => import('../quests/unit15/l04-heat.js')),
    lab('l05-gravimetric', 'Sulfate by Mass', 'Take the sulfate out of a water sample as a solid, and weigh it.', 5, () => import('../quests/unit15/l05-gravimetric.js')),
    lab('l06-rate', 'The Fading Violet', 'Watch a dye lose its color, and find the order.', 5, () => import('../quests/unit15/l06-rate.js')),
    lab('l07-spots', 'Dyes in a Drink', 'Separate the colors of a drink on a strip of paper.', 5, () => import('../quests/unit15/l07-spots.js')),
    lab('l08-purify', 'Cleaning a Crude Acid', 'Recrystallize benzoic acid and test how pure it came out.', 5, () => import('../quests/unit15/l08-purify.js'), OLYMPIAD),
    lab('l09-peroxide', 'Peroxide from the Drugstore', 'Is the bottle as strong as its label says?', 5, () => import('../quests/unit15/l09-peroxide.js')),
    lab('l10-clock', 'The Iodine Clock', 'Colorless, colorless, then blue: what sets the time?', 5, () => import('../quests/unit15/l10-clock.js'), OLYMPIAD),
    lab('l11-iodometry', 'Copper by Iodine', 'Count copper ions you never touch.', 5, () => import('../quests/unit15/l11-iodometry.js'), OLYMPIAD),
    lab('l12-buffer', 'A Buffer to Order', 'Make a buffer of a given pH, and have it tested.', 4, () => import('../quests/unit15/l12-buffer.js')),
    lab('l13-bottles', 'Six Bottles', 'Six clear liquids, no labels, and nothing else but pH paper.', 4, () => import('../quests/unit15/l13-bottles.js'), OLYMPIAD),
    lab('l14-shell', 'Calcium Carbonate in Eggshell', 'How much of a shell is calcium carbonate?', 4, () => import('../quests/unit15/l14-shell.js')),
    lab('l15-mixture', 'Two Solids, One Jar', 'Take a mixture apart and weigh both halves.', 4, () => import('../quests/unit15/l15-mixture.js'), OLYMPIAD),
    lab('l16-two-ways', 'One Molar Mass, Two Ways', 'Which carbonate is in the jar?', 4, () => import('../quests/unit15/l16-two-ways.js'), OLYMPIAD)
  ]
};


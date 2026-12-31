/**
 * Unit 6 · Measuring and Making (q11-measure)
 *
 * The laboratory work behind every number the other benches hand over: read the glass, choose it, make the solution, write the right
 * digits, and see what one mistake does. ONE belief it breaks: that a careful calculation makes a careful measurement.
 *
 *   1  a cylinder, a buret and a thermometer, read between the marks          -> one digit past the marks; the meniscus
 *   2  five jobs, five pieces of glassware, each filled five times            -> which glass is exact
 *   3  a solution from a solid: mass, order of the steps                      -> dissolve first, then fill to the mark
 *   4  how much concentrated acid to take, typed                              -> M1V1 = M2V2, measured by pipet or buret
 *   5  acid into water, water into acid                                       -> why the acid goes in second
 *   6  three results and the digits each may keep                             -> significant figures
 *   7  PREDICT AND TEST five mistakes: too strong, too weak, unchanged        -> which quantity the mistake changed
 *   8  a sample too dark to read: diluted, read, worked back to percent       -> dilution factor
 *   9  SEALED: a written procedure with a step out of order and one missing
 *
 * The glass is `kits/matter-glass.js`; every figure is `engine/labdata.js`'s. This quest pays no XP, writes no Submission and never
 * reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { matterTable, plaqueFixture, tag, stmt, numCard } from '../../table/kits/matter.js';
import {
  gaugesFixture, fillingsFixture, fillingsRead, makeupFixture, makeupRead, stepsOf, faultyFixture, faultyRead, acidpourFixture, acidpourRead,
  lastdigitFixture, lastdigitRead, cuvetteFixture, cuvetteRead
} from '../../table/kits/matter-glass.js';
import { carryOut, faultWay, reported } from '../../engine/labdata.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bmeniscus\b/i, introducedAt: 1 },
  { term: /\bvolumetric flasks?\b/i, introducedAt: 2 },
  { term: /\bpipets?\b/i, introducedAt: 2 },
  { term: /\bburets?\b/i, introducedAt: 1 },
  { term: /\bsignificant figures?\b/i, introducedAt: 6 }
];

/** Molarity and dilution are the last bench's; absorbance and its straight line are Lanternfall's. */
export const BUILDS_ON = ['unit06/q6-solution', 'unit02/q9-absorb'];

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }
const widget = { type: 'table', label: 'The bench' };

/* ---- figures worked here (independent values are re-derived in tools/lib/mirrowen/q11-measure.mjs) ---- */
// Stage 1.
const GAUGES = [
  { kind: 'cylinder', title: 'Graduated cylinder', lo: 30, hi: 40, minor: 1, major: 10, level: 36.5, unit: 'mL' },
  { kind: 'buret', title: 'Buret', lo: 12, hi: 13, minor: 0.1, major: 1, level: 12.64, unit: 'mL' },
  { kind: 'thermometer', title: 'Thermometer', lo: 15, hi: 30, minor: 1, major: 5, level: 23.7, unit: '°C' }
];
const READS = [
  { id: 'c1', label: '36 mL' }, { id: 'c2', label: '36.5 mL', at: 'cyl' }, { id: 'c3', label: '36.50 mL' }, { id: 'b1', label: '12.6 mL' },
  { id: 'b2', label: '12.64 mL', at: 'bur' }, { id: 'b3', label: '13.36 mL' }, { id: 't1', label: '23.7 °C', at: 'thm' }, { id: 't2', label: '24 °C' }
];
const READ_SLOTS = [{ id: 'cyl', name: 'graduated cylinder', step: '1 mL', tail: 'tenth of a milliliter' }, { id: 'bur', name: 'buret', step: '0.1 mL', tail: 'hundredth of a milliliter' }, { id: 'thm', name: 'thermometer', step: '1 °C', tail: 'tenth of a degree' }];
// Stage 2.
const JOBS = [
  { id: 'ja', line: 'A: Make 250.0 mL of solution, exactly', glass: 'volflask', need: 'exactly 250.0 mL in one piece' },
  { id: 'jb', line: 'B: Move one 25.00 mL portion, exactly', glass: 'pipet', need: 'one exact portion moved to another flask' },
  { id: 'jc', line: 'C: Add drops until a color changes', glass: 'buret', need: 'drops let out one at a time and the volume read' },
  { id: 'jd', line: 'D: Measure 40 mL, to within 1 mL', glass: 'cylinder', need: '40 mL, to within 1 mL' },
  { id: 'je', line: 'E: Hold a solid as it dissolves', glass: 'beaker', need: 'only a container, and no exact volume' }
];
const GLASS_IDS = ['beaker', 'cylinder', 'pipet', 'buret', 'volflask'];
const GLASS_NAME = { beaker: 'Beaker', cylinder: 'Graduated cylinder', pipet: 'Pipet', buret: 'Buret', volflask: 'Volumetric flask' };
// Stage 3: 250.0 mL of 0.200 M NaCl.
const NACL = 58.44; const S3_ML = 250; const S3_M = 0.2; const S3_G = S3_M * (S3_ML / 1000) * NACL;
const S3_OPS = {
  right: { op: 'solid', g: 2.92, M: NACL }, heavy: { op: 'solid', g: 11.7, M: NACL }, half: { op: 'half' }, mark: { op: 'mark' }, pour: { op: 'pour', mL: 250 }, turn: { op: 'invert' }
};
const S3_SLOTS = ['p1', 'p2', 'p3', 'p4'];
// Stage 4: 250.0 mL of 0.300 M HCl from 6.00 M.
const ACID = { stock: 6, want: 0.3, mL: 250, takes: [5, 10, 15, 20] };
const ACID_ML = (ACID.want * ACID.mL) / ACID.stock;
// Stage 6.
const SUMS = [
  { name: 'Density', a: '4.81', b: '12.5', op: '/', unitA: 'g', unitB: 'mL', unit: 'g/mL', show: 5 },
  { name: 'Mass', a: '21.36', b: '19.1', op: '-', unitA: 'g', unitB: 'g', unit: 'g', show: 2 },
  { name: 'Moles', a: '0.151', b: '0.02482', op: '*', unitA: 'mol/L', unitB: 'L', unit: 'mol', show: 6 }
];
const DIGIT_CARDS = [
  { id: 'd1', slot: 'den', label: '0.38 g/mL' }, { id: 'd2', slot: 'den', label: '0.385 g/mL' }, { id: 'd3', slot: 'den', label: '0.3848 g/mL' },
  { id: 'm1', slot: 'mas', label: '2.3 g' }, { id: 'm2', slot: 'mas', label: '2.26 g' },
  { id: 'n1', slot: 'mol', label: '0.0037 mol' }, { id: 'n2', slot: 'mol', label: '0.00375 mol' }, { id: 'n3', slot: 'mol', label: '0.003748 mol' }
];
const DIGIT_SLOTS = ['den', 'mas', 'mol'];
const DIGIT_RIGHT = SUMS.map(s => `${reported(s.a, s.b, s.op)} ${s.unit}`);
// Stage 7: the same solution as stage 3, with one mistake each.
const SPEC = { grams: 2.92, M: NACL, mL: 250 };
const FAULTS = [
  { name: 'A', words: '0.30 g of the salt stayed on the weighing paper', fault: { lostG: 0.3 } },
  { name: 'B', words: 'Water was added past the mark', fault: { extraMl: 5 } },
  { name: 'C', words: 'Water was stopped below the mark', fault: { extraMl: -5 } },
  { name: 'D', words: 'The flask was still wet with pure water at the start', fault: {} },
  { name: 'E', words: 'The salt was damp: 0.40 g of the mass was water', fault: { lostG: 0.4 } }
];
const WAY_TRAYS = [{ id: 'strong', label: 'Too strong' }, { id: 'weak', label: 'Too weak' }, { id: 'same', label: 'Unchanged' }];
const FAULT_CARDS = FAULTS.map(q => ({ id: `f${q.name}`, label: `Mistake ${q.name}`, is: faultWay(SPEC, q.fault), q }));
// Stage 8: copper in an ore.
const ORE = { grams: 1.25, mL: 100, take: 10, made: 100, slope: 100, conc: 0.04, Cu: 63.55 };
const ORE_LOW = ORE.conc * ORE.take / ORE.made;
const ORE_PCT = (ORE.conc * (ORE.mL / 1000) * ORE.Cu / ORE.grams) * 100;
// Stage 9: 500.0 mL of 0.0500 M copper sulfate from 1.00 M, by pipet.
const LAST_ML = 500; const LAST_M = 0.05;
const LAST_OPS = {
  rinse: { op: 'rinse' }, mark: { op: 'mark' }, take: { op: 'stock', mL: 25, conc: 1 }, half: { op: 'half' }, turn: { op: 'invert' }, wide: { op: 'stock', mL: 50, conc: 1 }
};
const LAST_SLOTS = ['q1', 'q2', 'q3', 'q4', 'q5'];

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, w, h) => matterTable({ layout: 'as-drawn', ...spec, bounds: { w, h }, recorder: { at: { x: w - 3, y: 2.4 }, size: { w: 5, h: 3.4 } } });
const inSlot = (t, slot) => Object.values(t.pieces).find(p => p.zone === `slot:${slot}`) || null;
const trayOf = (t, id) => ((t.pieces[id]?.zone || '').startsWith('tray:') ? t.pieces[id].zone.slice(5) : null);
const stepSlots = (ids, x, y0, pitch = 15.5) => ids.map((id, i) => ({ id, row: 'steps', label: `Step ${i + 1}`, at: { x, y: y0 + i * pitch }, size: { w: 36, h: 11 } }));

/** What is wrong with a made solution, as the flask shows it; null when it is right. */
function flaskProblem(m, wantM, wantMl) {
  if (!m.mol) return 'The flask holds water and no solute.';
  if (!m.dissolved) return 'The salt is still lying at the bottom of the flask.';
  if (m.over) return `The flask holds ${m.mL.toFixed(1)} mL, which is past its ${wantMl.toFixed(1)} mL mark.`;
  if (m.under) return `The flask holds ${m.mL.toFixed(1)} mL, which is below its ${wantMl.toFixed(1)} mL mark.`;
  if (!m.mixed) return 'The solution is stronger at the bottom of the flask than at the top.';
  if (Math.abs(m.conc - wantM) > 0.01 * wantM) return `The flask holds ${m.conc.toFixed(3)} M, not ${wantM} M.`;
  return null;
}

/* ------------------------------------------------------------------
   THE NINE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => ({
    id: 's1-read',
    title: 'Between the Marks',
    briefing: {
      speaker: SPEAKER,
      title: 'Reading a Scale',
      body: 'Read a scale to one digit past its marks: count the marks, then estimate the last digit. In a glass tube, read the bottom of the curved surface, called the meniscus.',
      parts: [
        {
          title: 'Read What the Marks Give You',
          body: 'Every number you have used so far was measured by someone. Find what one mark is worth first. If the marks are $1\\text{ mL}$ apart, you know the whole milliliters for certain.'
        },
        {
          title: 'Then Estimate One More Digit',
          body: 'Judge how far the level stands between two marks, in tenths of the gap. That gives one more digit. Writing two more would claim something nobody could see.'
        },
        {
          title: 'The Meniscus',
          body: 'Water climbs the wall of a glass tube a little, so its surface curves. That curve is the meniscus. The volume marks are set for its lowest point, seen at eye level.'
        },
        {
          title: 'A Buret Counts Down',
          body: 'A buret lets liquid out at the bottom, so its zero is at the top and its numbers grow downward. The reading is the volume already let out.'
        }
      ]
    },
    prompt: 'What does each instrument read?',
    widget,
    table: tbl({
      pieces: READS.map((r, i) => tag(r.id, r.label, { x: 16 + (i % 4) * 37, y: 78 + Math.floor(i / 4) * 13.4 })),
      fixtures: [gaugesFixture('read', { x: 71, y: 25 }, GAUGES)],
      zones: { slots: READ_SLOTS.map((s, i) => ({ id: s.id, label: 'Reading', at: { x: 22 + i * 49, y: 57 }, size: { w: 30, h: 12.6 } })) }
    }, 142, 99),
    hints: [
      'Find two numbered marks on each scale and count the small marks between them.',
      'Compare the level with the marks just above and just below it, and judge the gap in tenths.',
      'A reading ends one digit past the smallest mark, so marks 0.1 apart give a digit in the hundredths.'
    ],
    check(state) {
      const t = state.table;
      const got = READ_SLOTS.map(s => ({ s, p: inSlot(t, s.id) }));
      const open = got.find(g => !g.p);
      if (open) return { ok: false, notYet: true, msg: `The ${open.s.name} has no reading yet.` };
      const wrong = got.find(g => READS.find(r => r.id === g.p.id).at !== g.s.id);
      if (!wrong) return { ok: true };
      const { s, p } = wrong; const own = { cyl: 'c', bur: 'b', thm: 't' }[s.id];
      if (p.id[0] !== own) return { ok: false, msg: `${p.label} is nowhere on the ${s.name}'s scale.` };
      if (p.id === 'b3') return { ok: false, msg: 'The numbers on the buret grow downward, and the level is above the middle of the gap from 12.6 to 12.7.' };
      if (p.id === 'c3') return { ok: false, msg: 'The cylinder\'s marks are 1 mL apart. Nobody can see hundredths of a milliliter between them.' };
      return { ok: false, msg: `The ${s.name}'s marks are ${s.step} apart, and the level stands between two of them. ${p.label} leaves out the ${s.tail}.` };
    },
    reward: {
      log: 'Cylinder 36.5 mL, buret 12.64 mL, thermometer 23.7 °C.',
      title: 'One Digit Past the Marks',
      body: 'The marks gave every digit but the last, and the last was estimated. The cylinder and the buret are read at the bottom of the meniscus, and the buret from the top down.'
    }
  }))(),

  /* ---------------------------------------------------------------- 2 */
  (() => ({
    id: 's2-glass',
    title: 'The Right Glass for the Job',
    briefing: {
      speaker: SPEAKER,
      title: 'Glassware',
      body: 'Some glassware holds or delivers one exact volume, and some only gives a rough idea. Fill each piece five times to see how closely the fillings agree.',
      parts: [
        {
          title: 'Not All Marks Are Equal',
          body: 'You can now read a scale. But a well-read scale is no use if the glass itself is rough. The lines on a beaker can be wrong by several milliliters.'
        },
        {
          title: 'Glass With One Mark',
          body: 'A volumetric flask has a long thin neck with one mark, and holds exactly that volume. A pipet also has one mark, and delivers one exact portion into another container.'
        },
        {
          title: 'Glass With Many Marks',
          body: 'A buret has a tap, so it can let out any volume, down to single drops, and you read how much left it. A graduated cylinder measures any volume, less closely.'
        }
      ]
    },
    prompt: 'Which piece of glassware suits each job?',
    widget,
    table: tbl({
      pieces: ['cylinder', 'volflask', 'beaker', 'buret', 'pipet'].map((g, i) => tag(g, GLASS_NAME[g], { x: 15.5 + i * 29.3, y: 101 })),
      fixtures: [
        fillingsFixture('fill', { x: 48, y: 35 }, GLASS_IDS, { w: 92, h: 66 }),
        plaqueFixture('jobs', 'Jobs', { x: 121, y: 35 }, JOBS.map(j => j.line), { w: 50 })
      ],
      zones: { slots: JOBS.map((j, i) => ({ id: j.id, label: `Job ${'ABCDE'[i]}`, at: { x: 15.5 + i * 29.3, y: 78.5 }, size: { w: 27.6, h: 12 } })) }
    }, 148, 109),
    hints: [
      'Pick each piece with the Glassware dial and press "Fill" to see how closely five fillings agree.',
      'Compare what each job needs with whether a piece measures one volume or any volume.',
      'Give the exact jobs to the pieces whose fillings agree closely, and the rough jobs to the others.'
    ],
    check(state) {
      const t = state.table;
      const got = JOBS.map((j, i) => ({ j, L: 'ABCDE'[i], p: inSlot(t, j.id) }));
      const open = got.find(g => !g.p);
      if (open) return { ok: false, notYet: true, msg: `Job ${open.L} has no glassware yet.` };
      const left = GLASS_IDS.find(g => !fillingsRead(t, 'fill').tried.includes(g));
      if (left) return { ok: false, notYet: true, msg: `Fill the ${GLASS_NAME[left].toLowerCase()} five times before you submit.` };
      const wrong = got.find(g => g.p.id !== g.j.glass);
      return wrong ? { ok: false, msg: `Job ${wrong.L} needs ${wrong.j.need}. That does not fit the ${GLASS_NAME[wrong.p.id].toLowerCase()}.` } : { ok: true };
    },
    reward: {
      log: 'Volumetric flask, pipet and buret for exact volumes; cylinder and beaker for rough ones.',
      title: 'Exact and Rough Glass',
      body: 'Use a volumetric flask to make an exact volume, a pipet to move one, and a buret to let out a volume you will read. A cylinder is close, and a beaker is only a container.'
    }
  }))(),

  /* ---------------------------------------------------------------- 3 */
  (() => ({
    id: 's3-solid',
    title: 'A Solution From a Solid',
    briefing: {
      speaker: SPEAKER,
      title: 'Making a Solution',
      body: 'Molarity uses the volume of the finished solution. So dissolve the solid in part of the water first, then add water until the total reaches the mark.',
      parts: [
        {
          title: 'Total Volume, Not Water Added',
          body: 'Molarity divides by the volume of the whole solution. Dissolved salt takes up a little space too, so adding $250\\text{ mL}$ of water to it makes slightly more than $250\\text{ mL}$.'
        },
        {
          title: 'Dissolve Before You Fill',
          body: 'Crystals take up a different volume from the ions they become. If you fill to the mark while crystals still lie in the flask, the level moves as they dissolve.'
        },
        {
          title: 'Mix at the End',
          body: 'The last water added sits on top. Close the flask and turn it over several times, so the solution is the same all the way through.'
        }
      ],
      worked: {
        find: 'the mass of $\\ce{KCl}$ in $500.0\\text{ mL}$ of $0.100\\text{ M}$ solution',
        key: [['M', 'molarity, in mol/L'], ['V', 'volume of solution, in L'], ['n', 'moles of solute']],
        steps: [
          { tex: 'n = M \\times V', say: 'Molarity is moles per liter, so molarity times liters gives the moles.' },
          { tex: 'n = \\hl{0.100} \\times \\hl{0.5000} = \\hl{0.0500\\text{ mol}}', say: 'Turn milliliters into liters first, then multiply.' },
          { tex: 'm = \\hl{0.0500\\text{ mol}} \\times \\hl{74.55\\text{ g/mol}} = \\hl{3.73\\text{ g}}', say: 'The molar mass turns moles into the grams to measure out.' }
        ]
      }
    },
    prompt: 'Which four steps, in order, make 250.0 mL of 0.200 M $\\ce{NaCl}$ ($58.44\\text{ g/mol}$)?',
    widget,
    table: tbl({
      pieces: [
        stmt('mark', 'Add water to the mark', { x: 20, y: 8 }), stmt('heavy', 'Add 11.7 g of NaCl', { x: 20, y: 22.4 }), stmt('turn', 'Close it and turn it over', { x: 20, y: 36.8 }),
        stmt('half', 'Half fill, swirl until clear', { x: 20, y: 51.2 }), stmt('right', 'Add 2.92 g of NaCl', { x: 20, y: 65.6 }), stmt('pour', 'Add 250 mL of water', { x: 20, y: 80 })
      ],
      fixtures: [makeupFixture('make', { x: 113, y: 44 }, { flaskMl: S3_ML, ops: S3_OPS, slots: S3_SLOTS, w: 58, h: 76, gate: { slots: S3_SLOTS }, gateMsg: 'Put a card in all four steps first.' })],
      zones: { slots: stepSlots(S3_SLOTS, 61, 11, 20.4) }
    }, 144, 88),
    hints: [
      'Work out the mass of salt first, from the molarity, the volume in liters and the molar mass.',
      'Compare the volume the flask shows when you fill to the mark with the volume when you add 250 mL of water.',
      'The solid has to be fully dissolved before the level is set, and mixing comes last.'
    ],
    check(state) {
      const t = state.table; const r = makeupRead(t, 'make');
      const open = S3_SLOTS.findIndex(s => !inSlot(t, s));
      if (open >= 0) return { ok: false, notYet: true, msg: `Step ${open + 1} is empty.` };
      if (!r.ran) return { ok: false, notYet: true, msg: 'Press "Make It" to carry out your steps.' };
      const bad = flaskProblem(r.made, S3_M, S3_ML);
      return bad ? { ok: false, msg: bad } : { ok: true };
    },
    reward: {
      log: '2.92 g of $\\ce{NaCl}$, dissolved, made up to 250.0 mL and mixed: 0.200 M.',
      title: 'Dissolve, Fill, Mix',
      body: 'The mass sets the moles and the mark on the volumetric flask sets the volume. Dissolving first keeps the level from moving afterward, and turning the flask over makes the solution even.',
      math: {
        find: 'the mass of $\\ce{NaCl}$ in $250.0\\text{ mL}$ of $0.200\\text{ M}$ solution',
        key: [['M', 'molarity, in mol/L'], ['V', 'volume of solution, in L'], ['n', 'moles of solute']],
        steps: [
          { tex: 'n = M \\times V', say: 'Moles per liter times liters gives moles.' },
          { tex: 'n = \\hl{0.200} \\times \\hl{0.2500} = \\hl{0.0500\\text{ mol}}', say: '$250.0\\text{ mL}$ is $0.2500\\text{ L}$.' },
          { tex: 'm = \\hl{0.0500\\text{ mol}} \\times \\hl{58.44\\text{ g/mol}} = \\hl{2.92\\text{ g}}', say: 'The molar mass turns moles into grams.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 4 */
  (() => ({
    id: 's4-acid',
    title: 'From a Concentrated Bottle',
    briefing: {
      speaker: SPEAKER,
      title: 'Diluting to an Exact Volume',
      body: 'Laboratories buy acids concentrated and dilute them. The small portion you take holds all the moles the final solution needs, so $M_1 V_1 = M_2 V_2$.',
      parts: [
        {
          title: 'How Much to Take',
          body: 'Work out the moles the final solution needs, then the volume of concentrated acid that holds them. That portion is small, so an error of one milliliter matters a lot.'
        },
        {
          title: 'Which Glass',
          body: 'Take the portion with a pipet or a buret, run it into a volumetric flask, and fill with water to the mark. A graduated cylinder would not be close enough.'
        },
        {
          title: 'Rinse It With the Solution',
          body: 'Rinse a pipet or a buret with the solution it will hold before you fill it. Drops of water left inside would dilute that solution, so it would deliver less acid than you planned.'
        }
      ],
      worked: {
        find: 'the volume of $12.0\\text{ M}$ acid that makes $500.0\\text{ mL}$ of $0.600\\text{ M}$',
        key: [['M_1, V_1', 'concentrated acid: molarity, volume to take'], ['M_2, V_2', 'final solution: molarity, total volume']],
        steps: [
          { tex: 'M_1 V_1 = M_2 V_2', say: 'Water adds no acid, so the moles taken equal the moles in the final flask.' },
          { tex: 'V_1 = \\frac{\\hl{M_2 V_2}}{\\hl{M_1}}', say: 'Divide both sides by the molarity of the concentrated acid.' },
          { tex: 'V_1 = \\frac{\\hl{0.600} \\times \\hl{500.0}}{\\hl{12.0}} = \\hl{25.0\\text{ mL}}', say: 'With milliliters on the right, the answer comes out in milliliters.' }
        ]
      }
    },
    prompt: 'What volume of 6.00 M $\\ce{HCl}$ makes 250.0 mL of 0.300 M $\\ce{HCl}$?',
    entry: { id: 'ml', label: 'Acid to take', unit: 'mL' },
    widget,
    table: tbl({
      pieces: [],
      fixtures: [
        makeupFixture('make', { x: 38, y: 34 }, { flaskMl: ACID.mL, take: { label: '6.00 M acid taken', steps: ACID.takes, conc: ACID.stock }, w: 70, h: 64, title: '250 mL volumetric flask' }),
        plaqueFixture('want', 'Wanted', { x: 98, y: 34 }, ['250.0 mL of 0.300 M acid', 'Bottle: 6.00 M acid'], { w: 44 })
      ],
      zones: {}
    }, 124, 68),
    hints: [
      'Make the solution with two different volumes of acid and compare the molarities.',
      'Find which two volumes on the dial give molarities just below and just above 0.300 M.',
      'The moles of acid in 250.0 mL of 0.300 M all have to come out of the 6.00 M bottle.'
    ],
    check(state) {
      const t = state.table; const v = entryNumber(t, 'ml');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the volume of acid in mL.' };
      if (Math.abs(v - ACID_ML) <= 0.1) return { ok: true };
      if (Math.abs(v - (ACID.mL - ACID_ML)) <= 0.6) return { ok: false, msg: `${v} mL is close to the volume of water in the flask, not the volume of acid.` };
      const m = v * ACID.stock / ACID.mL;
      return { ok: false, msg: v >= ACID.mL ? `${v} mL of acid would not fit in the 250 mL flask with any water.` : `${v} mL of 6.00 M acid made up to 250.0 mL is ${m.toFixed(3)} M.` };
    },
    reward: {
      log: '12.5 mL of 6.00 M acid made up to 250.0 mL is 0.300 M.',
      title: 'A Small, Exact Portion',
      body: 'The $12.5\\text{ mL}$ portion holds $0.0750\\text{ mol}$ of acid, and the same moles are in the finished $250.0\\text{ mL}$. A buret can deliver $12.50\\text{ mL}$ exactly.',
      math: {
        find: 'the volume of $6.00\\text{ M}$ acid that makes $250.0\\text{ mL}$ of $0.300\\text{ M}$',
        key: [['M_1, V_1', 'concentrated acid: molarity, volume to take'], ['M_2, V_2', 'final solution: molarity, total volume']],
        steps: [
          { tex: 'M_1 V_1 = M_2 V_2', say: 'The moles taken from the bottle equal the moles in the flask.' },
          { tex: 'V_1 = \\frac{\\hl{0.300} \\times \\hl{250.0}}{\\hl{6.00}}', say: 'Divide the moles needed by the molarity of the bottle.' },
          { tex: 'V_1 = \\hl{12.5\\text{ mL}}', say: 'This is the acid. Water makes up the rest, to the mark.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 5 */
  (() => ({
    id: 's5-order',
    title: 'Acid Into Water',
    choice: { slot: 'why', options: ['w1', 'w2', 'w3'] },
    briefing: {
      speaker: SPEAKER,
      title: 'Which Goes In First?',
      body: 'Mixing concentrated sulfuric acid with water gives off a lot of heat. Whether that is dangerous depends on how much liquid is there to take the heat up.',
      parts: [
        {
          title: 'Diluting Can Be Dangerous',
          body: 'You worked out how much acid to take. With a strong concentrated acid, the order of pouring also matters, because the mixing itself releases heat.'
        },
        {
          title: 'Heat and Mass',
          body: 'The same heat raises a small mass of liquid by many degrees and a large mass by few. Pour both ways and compare the heat, the mass of liquid and the temperature.'
        }
      ]
    },
    prompt: 'Why does pouring the acid into the water stay below boiling?',
    widget,
    table: tbl({
      pieces: [
        stmt('w1', 'The heat spreads through far more liquid', { x: 20, y: 94 }), stmt('w2', 'Pouring that way gives off no heat', { x: 60, y: 94 }), stmt('w3', 'The acid starts out colder than the water', { x: 100, y: 94 })
      ],
      fixtures: [acidpourFixture('pour', { x: 60, y: 35 }, { w: 104, h: 68 })],
      zones: { slots: [{ id: 'why', label: 'The reason', at: { x: 60, y: 78 }, size: { w: 36, h: 11.4 } }] }
    }, 120, 101),
    hints: [
      'Pour both ways, then read each row of the readings.',
      'Compare the grams of liquid that took up the heat in the two cases.',
      'More heat does not always mean a higher temperature, because the mass being heated matters too.'
    ],
    check(state) {
      const t = state.table; const p = inSlot(t, 'why'); const r = acidpourRead(t, 'pour');
      if (!r.both) return { ok: false, notYet: true, msg: `Pour with ${r.did('water') ? 'acid' : 'water'} already in the beaker too.` };
      if (!p) return { ok: false, notYet: true, msg: 'Choose a reason.' };
      if (p.id === 'w1') return { ok: true };
      if (p.id === 'w2') return { ok: false, msg: 'With water in the beaker, the readings show 13.1 kJ given off, more than the other way.' };
      return { ok: false, msg: 'The readings show the same starting temperature, 22 °C, both ways.' };
    },
    reward: {
      log: 'Acid into water: 50 °C. Water into acid: past 100 °C, and it spatters.',
      title: 'Always Add Acid to Water',
      body: 'With $100\\text{ mL}$ of water there, the heat spreads through a large mass and the liquid only warms. A little water landing in the acid boils at once and throws hot acid out.'
    }
  }))(),

  /* ---------------------------------------------------------------- 6 */
  (() => ({
    id: 's6-digits',
    title: 'How Many Digits to Keep',
    briefing: {
      speaker: SPEAKER,
      title: 'Significant Figures',
      body: 'When you multiply or divide, keep the fewest significant figures of the numbers you used. When you add or subtract, keep the fewest decimal places.',
      parts: [
        {
          title: 'What Your Calculator Does Not Know',
          body: 'The last digit of every reading is an estimate, as you saw in Stage 1. A calculator prints ten digits anyway. Most of them mean nothing.'
        },
        {
          title: 'Counting Significant Figures',
          body: 'Significant figures are the digits that were measured. Zeros in front do not count: $0.0250$ has three. Zeros at the end of a decimal do count: $25.00$ has four.'
        },
        {
          title: 'See Which Digits Hold',
          body: 'The instrument works each result again with both last digits one lower and one higher. Digits that stay the same are sure. The first digit that changes is the last one worth writing.'
        }
      ]
    },
    prompt: 'How should each result be written?',
    widget,
    table: tbl({
      pieces: DIGIT_CARDS.map((c, i) => tag(c.id, c.label, { x: [105, 133.5][i % 2], y: 10 + Math.floor(i / 2) * 20 })),
      fixtures: [lastdigitFixture('last', { x: 44, y: 32 }, SUMS, { w: 84, h: 60 })],
      zones: { slots: DIGIT_SLOTS.map((s, i) => ({ id: s, label: SUMS[i].name, at: { x: 16 + i * 30, y: 72 }, size: { w: 28, h: 12 } })) }
    }, 148, 84),
    hints: [
      'Pick each result with the dial and press "Shift Both" to see which digits stay the same.',
      'Count the significant figures in the two measurements, or the decimal places if one is subtracted from the other.',
      'The measurement with the fewest digits decides how many the result can keep.'
    ],
    check(state) {
      const t = state.table; const got = DIGIT_SLOTS.map((s, i) => ({ i, p: inSlot(t, s) }));
      const open = got.find(g => !g.p);
      if (open) return { ok: false, notYet: true, msg: `${SUMS[open.i].name} has no result yet.` };
      if (!lastdigitRead(t, 'last').all) return { ok: false, notYet: true, msg: 'Press "Shift Both" for all three results first.' };
      const wrong = got.find(g => g.p.label !== DIGIT_RIGHT[g.i]);
      if (!wrong) return { ok: true };
      const own = DIGIT_CARDS.find(c => c.id === wrong.p.id).slot === DIGIT_SLOTS[wrong.i];
      if (!own) return { ok: false, msg: `${wrong.p.label} is not a ${SUMS[wrong.i].name.toLowerCase()} from these measurements.` };
      const long = wrong.p.label.length > DIGIT_RIGHT[wrong.i].length;
      return { ok: false, msg: long ? `In ${SUMS[wrong.i].name}, ${wrong.p.label} keeps a digit past the first one that changed.` : `In ${SUMS[wrong.i].name}, ${wrong.p.label} drops a digit that the measurements do support.` };
    },
    reward: {
      log: 'Density 0.385 g/mL, mass 2.3 g, moles 0.00375 mol.',
      title: 'Digits You Can Defend',
      body: 'The density and the moles keep three significant figures, like their least exact measurement. The mass keeps one decimal place, because $19.1\\text{ g}$ was only read to the tenth.'
    }
  }))(),

  /* ---------------------------------------------------------------- 7 */
  (() => ({
    id: 's7-mistake',
    title: 'One Thing Went Wrong',
    briefing: {
      speaker: SPEAKER,
      title: 'Tracing a Mistake',
      body: 'Molarity is moles of solute over liters of solution. Ask which of the two a mistake changed, and in which direction.',
      parts: [
        {
          title: 'Follow the Mistake to the Fraction',
          body: 'In $M = \\frac{n}{V}$, fewer moles on top makes the solution weaker. A smaller volume underneath makes it stronger. Some mistakes change neither, and do no harm.'
        },
        {
          title: 'Predict, Then Test',
          body: 'Sort all five mistakes first. Then make the solution with each one and compare it with the solution made with care.'
        }
      ]
    },
    prompt: 'Is each flask of 0.200 M $\\ce{NaCl}$ too strong, too weak, or unchanged?',
    widget,
    table: tbl({
      pieces: FAULT_CARDS.map((c, i) => numCard(c.id, c.q.name, { x: 12 + i * 18, y: 82 }, 0)),
      fixtures: [faultyFixture('two', { x: 48, y: 37 }, { spec: SPEC, faults: FAULTS, w: 92, h: 72, gate: { placed: FAULT_CARDS.map(c => c.id) }, gateMsg: 'Sort all five mistakes first, then make the solutions to test your answers.' })],
      zones: { trays: WAY_TRAYS.map((tr, i) => ({ id: tr.id, label: tr.label, at: { x: 124, y: 17 + i * 27.5 }, size: { w: 53, h: 20.8 }, cell: 17.6, cellH: 10.4 })) }
    }, 152, 89),
    hints: [
      'Turn the Mistake dial and read what went wrong each time.',
      'Decide whether the mistake changed the moles of salt in the flask or the volume of the solution.',
      'Water already in the flask is only part of the water you would have added to reach the mark.'
    ],
    check(state) {
      const t = state.table; const r = faultyRead(t, 'two');
      const open = FAULT_CARDS.find(c => !trayOf(t, c.id));
      if (open) return { ok: false, notYet: true, msg: `${open.label} is not in a tray yet.` };
      if (!r.all) return { ok: false, notYet: true, msg: 'Make the solution with every mistake before you submit.' };
      const wrong = FAULT_CARDS.find(c => trayOf(t, c.id) !== c.is);
      if (!wrong) return { ok: true };
      const saw = { strong: 'a higher molarity than', weak: 'a lower molarity than', same: 'the same molarity as' }[wrong.is];
      return { ok: false, msg: `The flask with ${wrong.label} came out with ${saw} the careful one.` };
    },
    reward: {
      log: 'Lost or damp salt and extra water: too weak. Too little water: too strong. A wet flask: unchanged.',
      title: 'Moles or Volume',
      body: 'Salt left on the paper or damp salt put fewer moles in the flask, and passing or missing the mark changed the volume. A wet flask changed neither, because water was going in anyway.'
    }
  }))(),

  /* ---------------------------------------------------------------- 8 */
  (() => ({
    id: 's8-dark',
    title: 'Too Dark to Read',
    briefing: {
      speaker: SPEAKER,
      title: 'Dilute, Read, Work Back',
      body: 'Absorbance measures how much light a colored solution stops. If almost none gets through, dilute the sample by an exact amount, read that, and multiply back up.',
      parts: [
        {
          title: 'Absorbance and Concentration',
          body: 'More colored ions stop more light. Solutions of known concentration give points on a straight line, and the line turns any absorbance into a concentration.'
        },
        {
          title: 'Off the Scale',
          body: 'A very dark sample lets through so little light that the instrument cannot tell dark from darker. Its reading falls outside the points the line was drawn from.'
        },
        {
          title: 'Working Back',
          body: 'If $10.00\\text{ mL}$ was made up to $100.0\\text{ mL}$, the original was ten times as concentrated as what you read. From there, find the moles, the grams, and the percent of the ore.'
        }
      ],
      worked: {
        find: 'the percent iron in $2.00\\text{ g}$ of ore; the diluted sample reads $0.00300\\text{ M}$',
        steps: [
          { tex: '\\hl{0.00300\\text{ M}} \\times \\frac{\\hl{50.0\\text{ mL}}}{\\hl{5.00\\text{ mL}}} = \\hl{0.0300\\text{ M}}', say: 'Here $5.00\\text{ mL}$ was made up to $50.0\\text{ mL}$, so the original is ten times as strong.' },
          { tex: 'n = \\hl{0.0300\\text{ M}} \\times \\hl{0.2500\\text{ L}} = \\hl{0.00750\\text{ mol}}', say: 'All the iron was dissolved in $250.0\\text{ mL}$ of that original solution.' },
          { tex: 'm = \\hl{0.00750\\text{ mol}} \\times \\hl{55.85\\text{ g/mol}} = \\hl{0.419\\text{ g}}', say: 'Turn moles of iron into grams.' },
          { tex: '\\frac{\\hl{0.419\\text{ g}}}{\\hl{2.00\\text{ g}}} \\times 100\\% = \\hl{20.9\\%}', say: 'Divide by the mass of ore, and multiply by 100.' }
        ]
      }
    },
    prompt: 'What percent of the ore\'s mass is copper?',
    entry: { id: 'pct', label: 'Copper in the ore', unit: '%' },
    widget,
    table: tbl({
      pieces: [],
      fixtures: [
        cuvetteFixture('light', { x: 64, y: 33 }, { samples: [{ name: 'Original', conc: ORE.conc }, { name: 'Diluted', conc: ORE_LOW }], slope: ORE.slope, standards: [0.002, 0.006, 0.008], maxC: 0.01, w: 124, h: 62 }),
        plaqueFixture('ore', 'What was done', { x: 64, y: 80 }, ['1.25 g of ore dissolved and made up to 100.0 mL: the original', '10.00 mL of that made up to 100.0 mL: the diluted sample', 'Copper: 63.55 g/mol'], { w: 104 })
      ],
      zones: {}
    }, 128, 95),
    hints: [
      'Read both samples and use the one the instrument can measure.',
      'Go across from the absorbance to the line, then down to the concentration.',
      'The number from the graph belongs to the diluted sample, so work back to the original before finding the grams of copper.'
    ],
    check(state) {
      const t = state.table; const v = entryNumber(t, 'pct');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the percent of copper.' };
      if (Math.abs(v - ORE_PCT) <= 0.3) return { ok: true };
      if (Math.abs(v - ORE_PCT / 10) <= 0.05) return { ok: false, msg: `${v}% uses the diluted sample's concentration for the whole 100.0 mL that the ore was dissolved in.` };
      if (Math.abs(v - ORE_PCT * ORE.grams) <= 0.4) return { ok: false, msg: `${v} is 100 times the grams of copper. The ore had a mass of ${ORE.grams} g.` };
      return { ok: false, msg: `${v}% of ${ORE.grams} g is ${(v * ORE.grams / 100).toFixed(3)} g of copper. That does not match an absorbance of ${cuvetteRead(t, 'light') && (ORE_LOW * ORE.slope).toFixed(2)} for the diluted sample.` };
    },
    reward: {
      log: 'The diluted sample read 0.40, or 0.0040 M, so the ore is 20.3% copper.',
      title: 'Percent Metal From a Color',
      body: 'The graph gave the diluted concentration. Ten times that was the original, and its $100.0\\text{ mL}$ held all the copper from the ore, $0.254\\text{ g}$ out of $1.25\\text{ g}$.',
      math: {
        find: 'the percent copper in the ore',
        steps: [
          { tex: '\\hl{0.0040\\text{ M}} \\times \\frac{\\hl{100.0\\text{ mL}}}{\\hl{10.00\\text{ mL}}} = \\hl{0.040\\text{ M}}', say: 'The graph gives the diluted sample. The original was ten times as concentrated.' },
          { tex: 'n = \\hl{0.040\\text{ M}} \\times \\hl{0.1000\\text{ L}} = \\hl{0.0040\\text{ mol}}', say: 'The ore was dissolved in $100.0\\text{ mL}$, which is $0.1000\\text{ L}$.' },
          { tex: 'm = \\hl{0.0040\\text{ mol}} \\times \\hl{63.55\\text{ g/mol}} = \\hl{0.254\\text{ g}}', say: 'Turn moles of copper into grams.' },
          { tex: '\\frac{\\hl{0.254\\text{ g}}}{\\hl{1.25\\text{ g}}} \\times 100\\% = \\hl{20.3\\%}', say: 'Compare the copper with the whole piece of ore.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 9 */
  (() => ({
    id: 's9-sealed',
    title: 'Repair the Procedure',
    briefing: {
      speaker: SPEAKER,
      title: 'A Procedure With Two Faults',
      body: 'Someone wrote down how to make $500.0\\text{ mL}$ of $0.0500\\text{ M}$ $\\ce{CuSO4}$ from a $1.00\\text{ M}$ bottle. One step is out of order and one is missing.',
      parts: [
        {
          title: 'Walk Through It',
          body: 'Imagine doing each step in turn. After every step, ask what is in the flask, how much of it there is, and whether it is even all the way through.'
        },
        {
          title: 'Then Repair It',
          body: 'The written steps are in the slots. Move the one that is out of place and add the one that is missing. The flask shows its volume and nothing else.'
        }
      ]
    },
    prompt: 'What order of steps makes the solution correctly?',
    widget,
    table: tbl({
      pieces: [
        stmt('rinse', 'Rinse the pipet with the 1.00 M solution', { x: 61, y: 8 }, { zone: 'slot:q1', home: { x: 20, y: 8 } }), stmt('half', 'Half fill the flask and swirl', { x: 61, y: 25 }, { zone: 'slot:q2', home: { x: 20, y: 22.4 } }),
        stmt('mark', 'Add water to the mark', { x: 61, y: 42 }, { zone: 'slot:q3', home: { x: 20, y: 51.2 } }), stmt('take', 'Pipet 25.00 mL into the flask', { x: 61, y: 59 }, { zone: 'slot:q4', home: { x: 20, y: 65.6 } }),
        stmt('turn', 'Close it and turn it over', { x: 20, y: 36.8 }), stmt('wide', 'Pipet 50.00 mL into the flask', { x: 20, y: 78 })
      ],
      fixtures: [makeupFixture('make', { x: 113, y: 42 }, { flaskMl: LAST_ML, ops: LAST_OPS, slots: LAST_SLOTS, quiet: true, tint: '#3f7fae', w: 58, h: 74, title: '500 mL volumetric flask', gate: { slots: LAST_SLOTS }, gateMsg: 'Fill all five steps first.' })],
      zones: { slots: stepSlots(LAST_SLOTS, 61, 8, 17) }
    }, 144, 88),
    hints: [
      'Follow the volume in the flask from step to step.',
      'Find a step that changes the volume after the volume was already set to the mark.',
      'Once the water reaches the mark nothing more may go in, and the solution still has to be made even.'
    ],
    check(state) {
      const t = state.table; const r = makeupRead(t, 'make');
      const open = LAST_SLOTS.findIndex(s => !inSlot(t, s));
      if (open >= 0) return { ok: false, notYet: true, msg: `Step ${open + 1} is empty.` };
      if (!r.ran) return { ok: false, notYet: true, msg: 'Press "Make It" to carry out your steps.' };
      const m = r.made;
      if (m.over) return { ok: false, msg: `The flask ends with ${m.mL.toFixed(1)} mL, past its 500.0 mL mark.` };
      if (m.rinsed !== true) return { ok: false, msg: 'The pipet was still wet with water when it carried the 1.00 M solution.' };
      const bad = flaskProblem(m, LAST_M, LAST_ML);
      return bad ? { ok: false, msg: bad.replace(/The flask holds [\d.]+ M, not [\d.]+ M\./, 'The portion of 1.00 M solution holds twice the moles that were wanted.') } : { ok: true };
    },
    reward: {
      log: 'Rinse, pipet 25.00 mL, half fill, fill to the mark, mix: 0.0500 M.',
      title: 'A Procedure You Can Trust',
      body: 'The pipet step belonged before the mark, since anything added later overfills the flask. The missing step was mixing, which makes the solution even.'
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
      body: 'Read a scale one digit past its marks, and keep only the digits your measurements support. Exact volumes need a volumetric flask, a pipet or a buret. To trace a mistake, ask whether it changed the moles or the volume.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const slot = (piece, id) => put(piece, `slot:${id}`);
const dial = (fixture, value) => ({ setDial: { fixture, dial: 'pick', value } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const each = (fixture, n) => Array.from({ length: n }, (_, i) => [dial(fixture, i + 1), { run: fixture }]).flat();
const fileFaults = way => FAULT_CARDS.map(c => put(c.id, `tray:${way(c)}`));
const order = (ids, slots) => ids.map((id, i) => slot(id, slots[i]));

export const SOLUTIONS = [
  [slot('c2', 'cyl'), slot('b2', 'bur'), slot('t1', 'thm')],
  [...each('fill', 5), ...JOBS.map(j => slot(j.glass, j.id))],
  [...order(['right', 'half', 'mark', 'turn'], S3_SLOTS), { run: 'make' }],
  [dial('make', 2), { run: 'make' }, dial('make', 3), { run: 'make' }, typed('ml', '12.5')],
  [...each('pour', 2), slot('w1', 'why')],
  [...each('last', 3), slot('d2', 'den'), slot('m1', 'mas'), slot('n2', 'mol')],
  [...fileFaults(c => c.is), ...each('two', 5)],
  [dial('light', 1), { run: 'light' }, dial('light', 2), { run: 'light' }, typed('pct', '20.3')],
  [slot('take', 'q2'), slot('turn', 'q5'), { run: 'make' }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [slot('c1', 'cyl'), slot('b2', 'bur'), slot('t1', 'thm')],
  [...each('fill', 5), slot('cylinder', 'ja'), slot('pipet', 'jb'), slot('buret', 'jc'), slot('volflask', 'jd'), slot('beaker', 'je')],
  [...order(['right', 'pour', 'half', 'turn'], S3_SLOTS), { run: 'make' }],
  [dial('make', 2), { run: 'make' }, typed('ml', '20')],
  [...each('pour', 2), slot('w2', 'why')],
  [...each('last', 3), slot('d3', 'den'), slot('m1', 'mas'), slot('n2', 'mol')],
  [...fileFaults(c => (c.id === 'fD' ? 'weak' : c.is)), ...each('two', 5)],
  [dial('light', 2), { run: 'light' }, typed('pct', '2.03')],
  [slot('turn', 'q5'), { run: 'make' }]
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

/** Values the verifier holds to figures worked by hand. */
export const CHECKS = { GAUGES, READS, JOBS, S3_G, S3_OPS, ACID_ML, SUMS, DIGIT_RIGHT, SPEC, FAULT_CARDS, ORE, ORE_LOW, ORE_PCT, LAST_OPS, carryOut, stepsOf };

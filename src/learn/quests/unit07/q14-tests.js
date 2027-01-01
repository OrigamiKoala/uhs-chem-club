/**
 * Unit 7 · Bench 12 — Naming an Unknown (q14-tests), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, KET-5).
 *
 * How to find out which ions are in a solution, one solid at a time. Eight stages:
 *   1  hydrochloric acid on five ions                                          -> chloride takes silver and lead out first
 *   2  TYPED: the lead in a mixed chloride, from three masses                  -> ammonia dissolves silver chloride, hot water lead chloride
 *   3  hydrogen sulfide in acid and in base; why zinc waits for base           -> acid leaves few sulfide ions
 *   4  TYPED: the volume of base at which aluminum hydroxide is gone again
 *   5  four ions nobody has tested here, from their radii and outer electrons  -> soft ions fall with sulfide, hard ones with hydroxide
 *   6  an unknown negative ion, from four tests on three known ones
 *   7  a report: which ions must, may and cannot be there
 *   8  SEALED: the order of four reagents that takes four ions out one by one
 *
 * Every number is `engine/reactdata-tests.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { potTable } from '../../table/kits/pot.js';
import { stmt } from '../../table/kits/heat.js';
import { ionCard } from '../../table/kits/desc-parts.js';
import { ptchlorFixture, ptweighFixture, ptsulfFixture, ptbaseFixture, pthardFixture, ptanionFixture, ptreportFixture, pttrainFixture } from '../../table/kits/pot-tests.js';
import { CHLORIDE, N_PB, CAKE, M_TOTAL, M_AFTER_HOT, M_AGCL, M_PBCL2, V_CLEAR, V_MOST, NEW_IONS, fallsWith, X_IS, VERDICT, train, onePer } from '../../engine/reactdata-tests.js';
import { choiceShape, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [{ term: /\bqualitative analysis\b/i, introducedAt: 1 }];

export const BUILDS_ON = ['unit07/q13-colors', 'unit07/q9-hsab'];

export const ROOM = 'foundry';

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => potTable({ fixtures: [fixture], bounds: TYPED_BOUNDS }, { recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });
const choiceTable = (shape, fixture) => potTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture], bounds: { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h } }, { recorder: CHOICE_BOUNDS.recorder });
const REC = { recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } };
const zoneOf = (state, id, kind) => { const z = String(Object.values(state.table.pieces).find(p => p.id === id)?.zone); return z.startsWith(`${kind}:`) ? z.slice(kind.length + 1) : null; };
const trayAt = (id, label, at, size) => ({ id, label, at, size, cell: 23, cellH: 10 });
/** Cards sorted into trays: what each ion's tray should be, and one miss message an ion. */
const sortCheck = (want, { ask, says }) => state => {
  const ids = Object.keys(want), got = Object.fromEntries(ids.map(id => [id, zoneOf(state, id, 'tray')]));
  if (ids.some(id => !got[id])) return { ok: false, notYet: true, msg: ask };
  const wrong = ids.find(id => got[id] !== want[id]);
  return wrong ? { ok: false, msg: says[wrong] } : { ok: true };
};

const why = choiceShape(stmt, [['few', 'In acid, few sulfide ions are left'], ['zn', 'Acid takes up the zinc ions'], ['all', 'Zinc sulfide always dissolves'], ['none', 'Acid destroys hydrogen sulfide']]);
const anion = choiceShape(stmt, [['NO3', '$\\ce{NO3-}$'], ['Cl', '$\\ce{Cl-}$'], ['I', '$\\ce{I-}$'], ['CO3', '$\\ce{CO3^2-}$']]);

const SORT1 = Object.fromEntries(CHLORIDE.map(c => [c.id, c.solid ? 'solid' : 'water']));
const SORT5 = Object.fromEntries(NEW_IONS.map(i => [i.id, fallsWith(i)]));
const REAGENTS = [['CO3', '$\\ce{Na2CO3}$'], ['base', '$\\ce{H2S}$ in base'], ['HCl', '$\\ce{HCl}$'], ['acid', '$\\ce{H2S}$ in acid']];
const ORDER = ['HCl', 'acid', 'base', 'CO3'];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-chloride',
    title: 'Chloride First',
    briefing: {
      speaker: SPEAKER,
      body: 'Qualitative analysis finds out which ions are in a solution, one solid at a time. Hydrochloric acid goes in first because its chloride takes so few metal ions out.'
    },
    prompt: 'Which of these five ions fall when hydrochloric acid goes into a flask holding all of them, and which stay dissolved?',
    widget,
    table: potTable({
      pieces: CHLORIDE.map((c, i) => ionCard(c.id, `$${c.tex}$`, { x: 18 + i * 26, y: 78 })),
      fixtures: [ptchlorFixture('rack', { x: 62, y: 35 })],
      zones: { slots: [], trays: [trayAt('solid', 'In the solid', { x: 143, y: 17 }, { w: 36, h: 21 }), trayAt('water', 'Still dissolved', { x: 143, y: 52 }, { w: 36, h: 32 })] },
      bounds: { w: 164, h: 88 }
    }, REC),
    hints: [
      'Add the acid to all five tubes and look at the bottom of each.',
      'Compare each tube before the acid with the same tube after it.',
      'An ion that stays clear in its own tube will stay dissolved in the mixture as well.'
    ],
    check: sortCheck(SORT1, {
      ask: 'Place all five ions.',
      says: { Ag: 'Look at the silver tube after the acid. What is at the bottom?', Pb: 'Look at the lead tube after the acid. What is at the bottom?', Ba: 'Barium falls with sulfate. Does its tube show a solid with chloride?', Cu: 'The copper tube is still blue and clear after the acid. Where are its ions?', Zn: 'The zinc tube stays clear after the acid. Where are its ions?' }
    }),
    reward: {
      log: 'With chloride: $\\ce{AgCl}$ and $\\ce{PbCl2}$ fall; $\\ce{Ba^2+}$, $\\ce{Cu^2+}$ and $\\ce{Zn^2+}$ stay.',
      title: 'Two Out, Three Left',
      body: 'Filter now and the five ions are split in two: silver and lead on the paper, the rest in the liquid. Qualitative analysis goes on this way, one solid at a time.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-ammonia',
    title: 'Silver or Lead',
    briefing: {
      speaker: SPEAKER,
      body: 'Two white chlorides look the same on the paper. Hot water dissolves only one of them, and ammonia ties up silver ions and dissolves the other.',
      worked: {
        find: 'the moles of silver when hot water cuts $0.709$ g of chlorides to $0.287$ g',
        steps: [
          { tex: '\\hl{0.287}\\text{ g} \\longrightarrow 0\\text{ g}', say: 'Ammonia then dissolved all that hot water had left, so that solid was silver chloride.' },
          { tex: 'n(\\ce{Ag+}) = \\frac{\\hl{0.287}\\text{ g}}{\\hl{143.3}\\text{ g/mol}}', say: 'Each unit of $\\ce{AgCl}$ holds one silver ion.' },
          { tex: 'n(\\ce{Ag+}) = \\hl{2.00 \\times 10^{-3}\\text{ mol}}', say: 'Divide.' }
        ]
      }
    },
    prompt: 'How many moles of lead were in the dry solid?',
    entry: { id: 'n', label: 'Lead', unit: 'mol' },
    widget,
    table: typedTable(ptweighFixture('balance', TYPED_AT)),
    hints: [
      'Read the three masses, and note which of the two solvents took each chloride away.',
      'Compare the dry mass with the mass after hot water.',
      'If ammonia dissolves only silver chloride, the part that hot water took must be the other one.'
    ],
    check: typedCheck('n', N_PB, {
      ask: 'Type the moles of lead.', tol: 0.02,
      misses: [
        [CAKE.ag, 'That is the silver. Ammonia took the last solid away, so which chloride was that?'],
        [M_AFTER_HOT / M_PBCL2, 'The solid left after hot water went into ammonia. Is that how lead chloride behaves?'],
        [M_TOTAL / M_PBCL2, 'That counts the whole dry solid as lead chloride. Part of it was silver chloride.'],
        [(M_TOTAL - M_AFTER_HOT) / M_AGCL, 'The mass is right. Use the molar mass of the chloride that hot water dissolved.'],
        [M_TOTAL - M_AFTER_HOT, 'That is the mass of lead chloride in grams. The question asks for moles.']
      ],
      other: 'Find the mass that hot water dissolved, then decide which chloride it was.'
    }),
    reward: {
      log: 'Hot water dissolved $0.556$ g of $\\ce{PbCl2}$; ammonia dissolved $0.430$ g of $\\ce{AgCl}$.',
      title: 'Ammonia Tells Them Apart',
      body: 'The solid that went into ammonia was silver chloride, so the mass lost to hot water was all lead chloride. That mass held 2.00 mmol of lead.',
      math: {
        find: 'the moles of lead in the dry solid',
        steps: [
          { tex: `m(\\ce{PbCl2}) = \\hl{${M_TOTAL.toFixed(3)}} - \\hl{${M_AFTER_HOT.toFixed(3)}} = 0.556\\text{ g}`, say: 'Hot water dissolved this much, and ammonia showed that the rest was silver chloride.' },
          { tex: 'n(\\ce{Pb^2+}) = \\frac{0.556\\text{ g}}{\\hl{278.1}\\text{ g/mol}} = \\hl{2.00 \\times 10^{-3}\\text{ mol}}', say: 'Each unit of $\\ce{PbCl2}$ holds one lead ion.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-sulfide',
    title: 'Sulfide, Twice',
    choice: why.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Hydrogen sulfide gives up its two hydrogen ions a little at a time, and both steps can run backward. The same gas goes into all four beakers here.'
    },
    prompt: 'Why does zinc stay dissolved in acid when it falls in base?',
    widget,
    table: choiceTable(why, ptsulfFixture('beaker', CHOICE_AT)),
    hints: [
      'Set zinc in acid, then in base, and look at which form of the sulfur is in the water.',
      'Compare what hydrogen ions do to the two equations on the plate.',
      'A solid that is a little harder to form needs more of its negative ion before it can start.'
    ],
    check: choiceCheck('few', {
      zn: 'Zinc is the same free ion in both beakers. What changes is the sulfur.',
      all: 'Look at zinc in base. Did the solid dissolve there?',
      none: 'Copper sulfide still fell in acid, so some sulfide was there. How much?'
    }, 'Choose a reason.'),
    reward: {
      log: '$\\ce{CuS}$ falls in acid and in base; $\\ce{ZnS}$ only in base.',
      title: 'Acid Holds Sulfide Back',
      body: 'Hydrogen ions drive both steps back toward $\\ce{H2S}$, so very little $\\ce{S^2-}$ is left. That is enough for copper sulfide, which is far harder to dissolve, and too little for zinc.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-excess',
    title: 'A Solid That Goes Back',
    briefing: {
      speaker: SPEAKER,
      body: 'Most metal hydroxides fall and stay. Aluminum\'s falls, then takes one more hydroxide ion and dissolves again, which picks it out from magnesium or iron.',
      worked: {
        find: 'the volume of $0.500$ M $\\ce{NaOH}$ that clears $10.0$ mL of $0.300$ M $\\ce{Zn^2+}$',
        steps: [
          { tex: 'n(\\ce{Zn^2+}) = \\hl{10.0}\\text{ mL} \\times \\hl{0.300}\\text{ M} = 3.00\\text{ mmol}', say: 'Count the metal ions.' },
          { tex: 'n(\\ce{OH-}) = 3.00 \\times \\hl{4} = 12.0\\text{ mmol}', say: 'Two hydroxide ions make the solid and two more dissolve it as $\\ce{Zn(OH)4^2-}$.' },
          { tex: 'V = \\frac{12.0\\text{ mmol}}{\\hl{0.500}\\text{ M}} = \\hl{24.0\\text{ mL}}', say: 'Divide by the concentration in the burette.' }
        ]
      }
    },
    prompt: 'At what volume of $\\ce{NaOH}$ has the last of the aluminum hydroxide dissolved?',
    entry: { id: 'v', label: 'Volume added', unit: 'mL' },
    widget,
    table: typedTable(ptbaseFixture('run', TYPED_AT)),
    hints: [
      'Step through the three volumes and read how much solid there is at each one.',
      'Compare the hydroxide that makes one unit of the solid with the hydroxide that dissolves it again.',
      'Every aluminum ion ends up with the number of hydroxide ions shown in the last formula.'
    ],
    check: typedCheck('v', V_CLEAR, {
      ask: 'Type the volume.', tol: 0.02,
      misses: [
        [V_MOST, 'That is where there is the most solid. It takes more hydroxide to dissolve it again.'],
        [V_MOST / 3, 'That only dissolves the solid. Count the hydroxide that made it as well.'],
        [V_CLEAR / 4, 'Each aluminum ion takes more than one hydroxide ion. How many by the end?']
      ],
      other: 'Find the moles of aluminum ion, then the hydroxide each one holds in $\\ce{Al(OH)4-}$.'
    }),
    reward: {
      log: '$2.00$ mmol of $\\ce{Al^3+}$: most solid at $12.0$ mL, clear again at $16.0$ mL.',
      title: 'Clear Again at 16.0 mL',
      body: 'Three hydroxide ions brought each aluminum ion down and a fourth took it back into the water. A hydroxide that returns this way narrows an unknown to a few metals.',
      math: {
        find: 'the volume at which no aluminum hydroxide is left',
        steps: [
          { tex: 'n(\\ce{Al^3+}) = \\hl{20.0}\\text{ mL} \\times \\hl{0.100}\\text{ M} = 2.00\\text{ mmol}', say: 'Count the aluminum ions in the beaker.' },
          { tex: 'n(\\ce{OH-}) = 2.00 \\times \\hl{4} = 8.00\\text{ mmol}', say: 'Three to make the solid and one to dissolve it.' },
          { tex: 'V = \\frac{8.00\\text{ mmol}}{\\hl{0.500}\\text{ M}} = \\hl{16.0\\text{ mL}}', say: 'The solid was at its greatest at $12.0$ mL, so this is $4.0$ mL later.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-soft',
    title: 'The Reason for the Order',
    briefing: {
      speaker: SPEAKER,
      body: 'Sulfide is a large, soft ion and hydroxide a small, hard one. A metal ion with 18 or more outermost electrons is soft, and one with 8 or fewer is hard.'
    },
    prompt: 'Which of the four new ions fall with sulfide in acid, and which only with hydroxide?',
    widget,
    table: potTable({
      pieces: NEW_IONS.map((i, k) => ionCard(i.id, `$${i.tex}$`, { x: 20 + k * 30, y: 78 })),
      fixtures: [pthardFixture('ions', { x: 42, y: 35 })],
      zones: { slots: [], trays: [trayAt('S', 'Falls with sulfide in acid', { x: 111, y: 18 }, { w: 50, h: 26 }), trayAt('OH', 'Falls only with hydroxide', { x: 111, y: 51 }, { w: 50, h: 26 })] },
      bounds: { w: 138, h: 88 }
    }, REC),
    hints: [
      'Read the top four rows first, which already say what each ion falls with.',
      'Compare the outermost electrons of silver and lead with those of magnesium and aluminum.',
      'Soft ions hold a soft partner best, so decide for each new ion which kind it is.'
    ],
    check: sortCheck(SORT5, {
      ask: 'Place all four ions.',
      says: { Hg: 'Mercury(II) has as many outermost electrons as silver. What did silver fall with?', Cd: 'Cadmium has as many outermost electrons as silver. What did silver fall with?', Be: 'Beryllium is the smallest ion in the table, with only 2 outermost electrons. Is it soft?', Sc: 'Scandium has 8 outermost electrons, as aluminum has. What did aluminum fall with?' }
    }),
    reward: {
      log: 'Soft $\\ce{Hg^2+}$ and $\\ce{Cd^2+}$ fall with sulfide; hard $\\ce{Be^2+}$ and $\\ce{Sc^3+}$ only with hydroxide.',
      title: 'Soft With Soft',
      body: 'The order of the tests is hard and soft at work. Sulfide in acid takes out the soft ions, and the hard ones stay dissolved until hydroxide comes.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-anions',
    title: 'The Other Half of the Salt',
    choice: anion.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A negative ion is found the same way, with a metal ion that takes it down. Then comes a second reagent, to see whether the solid will dissolve again.'
    },
    prompt: 'Which negative ion is the unknown?',
    widget,
    table: choiceTable(anion, ptanionFixture('tube', CHOICE_AT)),
    hints: [
      'Run all four tests on the unknown, and note what ammonia does to its solid.',
      'Compare the unknown with chloride, which matches it in the first two tests.',
      'Ask which of the four holds soft silver ions too tightly for ammonia to take them.'
    ],
    check: choiceCheck(X_IS, {
      NO3: 'Nitrates all dissolve. Did silver bring down a solid here?',
      Cl: 'Chloride gives a white solid that ammonia dissolves. Is that what the unknown did?',
      CO3: 'Carbonate falls with barium as well. Did the unknown?'
    }, 'Choose an ion.'),
    reward: {
      log: '$\\ce{AgCl}$ white, dissolves in ammonia; $\\ce{AgI}$ yellow, does not.',
      title: 'Iodide',
      body: 'Iodide is the softest of these ions, so its solid with soft silver is the hardest to dissolve. Ammonia took silver back from chloride and could not take it from iodide.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-report',
    title: 'Must, May, Cannot',
    briefing: {
      speaker: SPEAKER,
      body: 'A test can prove an ion is there, prove it is not, or say nothing at all. Sodium\'s yellow flame is so strong that it covers a pale color beneath it.'
    },
    prompt: 'Which of these five ions must be in the solution, which may be, and which cannot be?',
    widget,
    table: potTable({
      pieces: [['K', '$\\ce{K+}$'], ['Cu', '$\\ce{Cu^2+}$'], ['Ba', '$\\ce{Ba^2+}$'], ['Ag', '$\\ce{Ag+}$'], ['Na', '$\\ce{Na+}$']].map(([id, label], i) => ionCard(id, label, { x: 18 + i * 29, y: 78 })),
      fixtures: [ptreportFixture('report', { x: 35, y: 35 })],
      zones: { slots: [], trays: [trayAt('must', 'Must be there', { x: 92, y: 17 }, { w: 36, h: 24 }), trayAt('cannot', 'Cannot be there', { x: 132, y: 17 }, { w: 36, h: 24 }), trayAt('may', 'May be there', { x: 112, y: 50 }, { w: 36, h: 24 })] },
      bounds: { w: 154, h: 88 }
    }, REC),
    hints: [
      'Take one ion at a time and ask what each of the four results says about it.',
      'Compare a result that would have to look different with one that would look the same either way.',
      'If the report would read the same with the ion and without it, nothing has been proved.'
    ],
    check: sortCheck(VERDICT, {
      ask: 'Place all five ions.',
      says: { Ba: 'Something fell with sulfate. Which of these five ions could do that once $\\ce{HCl}$ has shown no silver?', Na: 'The flame was strong yellow. Is there another ion here that burns that color?', K: 'Potassium burns pale violet. Could you have seen it in this flame?', Ag: 'What would $\\ce{HCl}$ have shown if silver were there?', Cu: 'What color would the solution be if copper(II) were there?' }
    }),
    reward: {
      log: '$\\ce{Ba^2+}$ and $\\ce{Na+}$ must be there; $\\ce{Ag+}$ and $\\ce{Cu^2+}$ cannot; $\\ce{K+}$ may.',
      title: 'One Ion Left Open',
      body: 'A clear tube ruled out silver and a colorless solution ruled out copper. Potassium stays open, because its violet would be lost in sodium\'s yellow and it forms no solid here.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-order',
    title: 'Four Ions, One Flask',
    briefing: {
      speaker: SPEAKER,
      body: 'Four metal ions share this flask, and every solid must come out holding just one of them. Nothing can be tried first, so the order has to be worked out.'
    },
    prompt: 'In what order should the four reagents go in, so that each takes out exactly one ion?',
    widget,
    table: potTable({
      pieces: REAGENTS.map(([id, label], i) => stmt(id, label, { x: 18 + i * 35.3, y: 79 })),
      fixtures: [pttrainFixture('flask', { x: 36, y: 35 })],
      zones: { slots: [1, 2, 3, 4].map(n => ({ id: `r${n}`, label: ['First', 'Second', 'Third', 'Last'][n - 1], at: { x: 110, y: 10 + (n - 1) * 17 }, size: { w: 36, h: 10 } })) },
      bounds: { w: 142, h: 90 }
    }, { recorder: { at: { x: 4, y: 87.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'For each reagent, list which of the four ions it would take out if it went in first.',
      'Compare the lengths of those lists with each other.',
      'A reagent that takes out many ions can only go in after the others have already been removed.'
    ],
    check(state) {
      const order = [1, 2, 3, 4].map(n => REAGENTS.map(r => r[0]).find(id => zoneOf(state, id, 'slot') === `r${n}`));
      if (order.some(r => !r)) return { ok: false, notYet: true, msg: 'Fill all four places.' };
      if (onePer(order)) return { ok: true };
      const out = train(order), at = out.findIndex(l => l.length !== 1), names = { Ag: 'silver', Cd: 'cadmium', Mn: 'manganese', Ba: 'barium' }, place = ['first', 'second', 'third', 'last'][at];
      return { ok: false, msg: out[at].length ? `The ${place} solid would hold ${out[at].map(i => names[i]).join(' and ')} together.` : `The ${place} reagent would find nothing left to take out.` };
    },
    reward: {
      log: '$\\ce{HCl}$: $\\ce{Ag+}$. $\\ce{H2S}$ in acid: $\\ce{Cd^2+}$. $\\ce{H2S}$ in base: $\\ce{Mn^2+}$. Carbonate: $\\ce{Ba^2+}$.',
      title: 'One at a Time',
      body: 'Each reagent takes out more kinds of ion than the one before it, so the choosiest goes first. Carbonate would have brought down all four at once.'
    }
  }
];

export const DEBRIEF = {
  title: 'Unknowns Named',
  body: 'Ions come out of a mixture in order, from the reagent that takes the fewest to the one that takes the most. Hard and soft explain the order, and a clear tube can prove as much as a solid does.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });
const sorted = want => Object.entries(want).map(([id, tray]) => put(id, `tray:${tray}`));
const inOrder = list => list.map((id, i) => put(id, `slot:r${i + 1}`));

export const SOLUTIONS = [
  [dial('rack', 'acid', 2), ...sorted(SORT1)],
  [dial('balance', 'step', 2), typed('n', '0.00200')],
  [dial('beaker', 'metal', 2), dial('beaker', 'water', 2), put('few')],
  [dial('run', 'v', 3), typed('v', '16.0')],
  sorted(SORT5),
  [dial('tube', 'ion', 4), dial('tube', 'test', 4), put('I')],
  sorted(VERDICT),
  inOrder(ORDER)
];

export const MISSES = [
  sorted({ ...SORT1, Ba: 'solid' }),
  [typed('n', '0.00300')],
  [put('zn')],
  [typed('v', '12.0')],
  sorted({ ...SORT5, Be: 'S' }),
  [put('Cl')],
  sorted({ ...VERDICT, K: 'cannot' }),
  inOrder(['HCl', 'base', 'acid', 'CO3'])
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { SORT1, N_PB, M_TOTAL, M_AFTER_HOT, V_CLEAR, V_MOST, SORT5, X_IS, VERDICT, ORDER };

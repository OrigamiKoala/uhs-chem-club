/**
 * Unit 7 · Bench 3 — Physical or Chemical (q3-change)
 *
 * The weighbridge pot of the foundry, on the pot kit (`table/kits/pot.js`) with this bench's own instruments (`table/kits/pot-change.js`):
 * a pot that does one change to whatever sample jar stands in it, a window of particles before and after, a balance that weighs the
 * whole pot, four lamps for the things a pot might do, and a Lid dial. Every reading is `engine/reactdata-change.js` `planChange`;
 * nothing on the table is authored. Eight stages and ONE click: the belief that burning loses mass.
 *
 *   1  sort four changes by whether a new substance is in the pot afterwards    -> physical change, chemical change
 *   2  pick the change that lit a lamp but made no new substance               -> evidence of reaction
 *   3  PREDICT: an open pot of steel wool burns; heavier, the same or lighter?  (the held model: burning loses mass)
 *   4  TEST: burn it and lay the chip for what the balance shows               -> an open pot GAINS: iron takes oxygen from the air
 *   5  three open burns sorted heavier or lighter                                -> a gas that leaves lightens it, a gas that joins weighs more
 *   6  sealed: type what a sealed pot weighs after the burn, past the dial       -> conservation of mass for a whole pot
 *   7  pick the change that leaves the same particles in the pot                 -> salt in water: the ions were there already
 *   8  sealed: three unlabelled samples sorted by what the window shows          -> a lamp is evidence, not proof
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable, chip, plaqueFixture, fixed } from '../../table/kits/pot.js';
import { cjar, changePotFixture, potScaleFixture, evidenceFixture, changeRead, scaleRead, lampsRead, LAMPS } from '../../table/kits/pot-change.js';
import { planChange, CASES } from '../../engine/reactdata-change.js';
import { pretty } from '../../engine/reactdata.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\bphysical changes?\b/i, introducedAt: 1 },
  { term: /\bchemical changes?\b/i, introducedAt: 1 },
  { term: /\bevidence of reaction\b/i, introducedAt: 2 },
  { term: /\bconservation of mass\b/i, introducedAt: 6 }
];

/** The conservation of mass is bench 1's: this bench uses it on a whole pot. */
export const BUILDS_ON = [];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit07/q3-change';

/* ------------------------------------------------------------------
   THE CASES (every figure is `planChange`)
   ------------------------------------------------------------------ */

const plan = (id, o) => planChange(id, o);

// Stage 3: the guess cards.
const GUESS = { more: 'Greater', same: 'The same', less: 'Less' };
const WOOL_OPEN = plan('wool');

// Stage 6: steel wool at two settings below the asked 83.7 g (1.5 mol of iron) with the oxygen that goes with it.
const WOOL_DIAL = { list: [27.9, 55.8], scales: [0.5, 1.0] };
const ASKED_SCALE = 1.5;
const ASKED = plan('wool', { sealed: true, scale: ASKED_SCALE });
const ASKED_IRON = ASKED.before.find(b => b.from === 'jar').grams;
const ASKED_OXYGEN = ASKED.before.find(b => b.from === 'sealed').grams;
const ASKED_TOTAL = ASKED.massAfter;

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const zoneOf = (t, id) => (t.pieces[id]?.zone || '').replace(/^(tray|slot):/, '');
const cardIn = (t, slot) => Object.values(t.pieces).find(p => p.zone === `slot:${slot}`) || null;
const nameOf = id => CASES[id].name;
const formulas = list => [...new Set(list.map(i => pretty(i.f.replace(/[+-]$/, m => (m === '+' ? '⁺' : '⁻')))))].join(', ');
const litNames = p => LAMPS.filter(([k]) => p.lamps[k]).map(([, n]) => n);
const GRAMS = x => `${fixed(x, 1)} g`;
const jarOf = (t, id) => t.pieces[id];

/** What the table shows of one change, before and after, in words for a refusal. */
function shown(id, sealed = false) {
  const p = plan(id, { sealed });
  const lamps = litNames(p);
  return `${nameOf(id)}: ${formulas(p.before)} before and ${formulas([...p.after, ...p.escaped])} after`
    + `${lamps.length ? `; signs shown: ${lamps.join(', ')}` : '; no sign shown'}`;
}

/** Whether a sample case has been run in the reaction vessel on this stage. */
const wasRun = (t, caseId) => t.recorder.rows.some(r => r.label.includes(`|${caseId}|`));

/** The first jar of `ids` filed in the wrong tray, plus how many are wrong; or 'open' when one is still not filed. */
function sortCheck(t, truth) {
  const unfiled = Object.keys(truth).filter(id => !zoneOf(t, id) || !(zoneOf(t, id) in { same: 1, new: 1, heavier: 1, lighter: 1 }));
  if (unfiled.length) return { open: true };
  const wrongs = Object.keys(truth).filter(id => zoneOf(t, id) !== truth[id]);
  return wrongs.length ? { wrong: wrongs[0], extra: wrongs.length - 1 } : { ok: true };
}

/* ------------------------------------------------------------------
   LAYOUT SHARED BY THE STAGES
   ------------------------------------------------------------------ */

const tbl = (spec, w, h, rec) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec || { x: w - 3, y: 2.5 }, size: { w: 5, h: 3.4 } } });
const POT_AT = { x: 30, y: 33 };
const POT_W = 56;
const TRAY_CELL = { cell: 21, cellH: 14 };

const NEW_TRAYS = [
  { id: 'same', label: 'Physical change', at: { x: 74, y: 21 }, size: { w: 24, h: 30 }, cell: 20, cellH: 14.5 },
  { id: 'new', label: 'Chemical change', at: { x: 101, y: 21 }, size: { w: 24, h: 30 }, cell: 20, cellH: 14.5 }
];

const J = (id, at, caseId, name, shownLine, extra) => cjar(id, name, at, caseId, { shown: shownLine }, extra);
const JARS = {
  ice: (at, id = 'ice') => J(id, at, 'ice', 'Ice', 'melts'),
  sugarwater: (at, id = 'sugarwater') => J(id, at, 'sugarwater', 'Sugar', 'in water'),
  saltwater: (at, id = 'saltwater') => J(id, at, 'saltwater', 'Salt', 'in water'),
  dryice: (at, id = 'dryice') => J(id, at, 'dryice', 'Dry ice', 'warms'),
  sugarheat: (at, id = 'sugarheat') => J(id, at, 'sugarheat', 'Sugar', 'heated'),
  wool: (at, id = 'wool') => J(id, at, 'wool', 'Steel wool', 'burned'),
  magnesium: (at, id = 'magnesium') => J(id, at, 'magnesium', 'Magnesium', 'burned'),
  wood: (at, id = 'wood') => J(id, at, 'wood', 'Wood shavings', 'burned')
};
const hidden = (id, at, caseId, letter) => cjar(id, `Sample ${letter}`, at, caseId);

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const pot = changePotFixture('pot', POT_AT, { w: POT_W });
    const truth = { ice: 'same', sugarwater: 'same', sugarheat: 'new', wool: 'new' };
    return {
      id: 's1-new',
      title: 'Same or New',
      briefing: {
        speaker: SPEAKER,
        body: 'In a physical change, the substance stays the same. In a chemical change, atoms rearrange to form a new substance.',
        parts: [
          {
            title: 'From Formulas to Changes',
            see: 'bond-molecule',
            body: 'In Bench 1, you saw how chemical formulas like $\\ce{H2O}$ and $\\ce{Fe2O3}$ identify substances. Next, check whether a change keeps the same formula or makes a new one.'
          },
          {
            title: 'Physical vs. Chemical',
            body: 'In a physical change, the same substance remains afterward, even if it melts or dissolves. In a chemical change (also called a chemical reaction), particles rearrange into a new substance with a new formula.'
          }
        ]
      },
      prompt: 'Which of these changes are physical, and which are chemical?',
      widget,
      table: tbl({
        pieces: [JARS.ice({ x: 74, y: 45 }), JARS.sugarwater({ x: 98, y: 45 }), JARS.sugarheat({ x: 74, y: 59 }), JARS.wool({ x: 98, y: 59 })],
        fixtures: [pot.fixture],
        zones: { slots: [...pot.slots], trays: NEW_TRAYS }
      }, 116, 68),
      hints: [
        'Look at the substances in the particle view before and after each change.',
        'Compare the particles in the particle view before the change with the particles after it.',
        'Think about whether the particles after the change are the same substance or a new one.'
      ],
      check(state) {
        const r = sortCheck(state.table, truth);
        if (r.open) return { ok: false, notYet: true, msg: 'Put every sample flask in one of the two trays.' };
        if (r.ok) {
          const unrun = Object.keys(truth).find(id => !wasRun(state.table, id));
          if (unrun) return { ok: false, notYet: true, msg: `Run ${nameOf(unrun)} in the reaction vessel before submitting.` };
          return { ok: true };
        }
        if (!wasRun(state.table, r.wrong)) return { ok: false, msg: `Run ${nameOf(r.wrong)} in the reaction vessel first to check its particles.` };
        const more = r.extra ? ` (${r.extra} more ${r.extra === 1 ? 'flask is' : 'flasks are'} in the wrong tray.)` : '';
        return { ok: false, msg: `${shown(r.wrong)}.${more}` };
      },
      reward: {
        log: 'Ice and dissolved sugar stayed the same substance; heated sugar and burned steel wool did not.',
        title: 'Physical or Chemical Change',
        body: 'Melted ice is still water and dissolved sugar is still sugar (physical changes). Heated sugar and burned steel wool form new substances, including iron ore, $\\ce{Fe2O3}$ (chemical changes).'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const pot = changePotFixture('pot', POT_AT, { w: POT_W });
    const lamps = evidenceFixture('lamps', 'pot', { x: 88, y: 17 }, { w: 50 });
    return {
      id: 's2-lamp',
      title: 'Visible Clues',
      briefing: {
        speaker: SPEAKER,
        fx: 'lamps',
        body: 'The Signs of a reaction panel lights up for gas, color change, solid forming, or temperature change. Watch both the signs and the particles.',
        parts: [
          {
            title: 'Visible Clues',
            body: 'In Stage 1, you checked the particles to tell physical and chemical changes apart. People often look for visible clues instead, like bubbles, a color change, a solid forming, or warmth.'
          },
          {
            title: 'Signs vs. Proof',
            fx: 'lamps',
            body: 'The "Signs of a reaction" panel lights up for those clues. Compare the signs with the particle view to see whether a clue alone proves a new substance formed.'
          }
        ]
      },
      prompt: 'Which change gives a sign of a reaction without making a new substance?',
      widget,
      table: tbl({
        pieces: [JARS.dryice({ x: 69, y: 41 }), JARS.wood({ x: 87, y: 41 }), JARS.wool({ x: 69, y: 56 }), JARS.sugarwater({ x: 87, y: 56 })],
        fixtures: [pot.fixture, lamps],
        zones: { slots: [...pot.slots, { id: 'pick', label: 'My pick', at: { x: 106, y: 48 }, size: { w: 20, h: 16 } }] }
      }, 118, 68, { x: 115, y: 65.5 }),
      hints: [
        'Look at the Signs of a reaction panel and the particles before and after.',
        'Compare which signs light up with whether the particle view shows a new substance.',
        'A sign tells you something happened, but only the particles show whether a new substance formed.'
      ],
      check(state) {
        const jar = cardIn(state.table, 'pick');
        if (!jar) return { ok: false, notYet: true, msg: 'Put a sample flask in the slot.' };
        if (!wasRun(state.table, jar.props.case)) return { ok: false, notYet: true, msg: 'Run this sample flask in the reaction vessel before submitting it.' };
        const p = plan(jar.props.case);
        if (p.newSubstance) return { ok: false, msg: `${shown(jar.props.case)}.` };
        if (!litNames(p).length) return { ok: false, msg: `${shown(jar.props.case)}.` };
        return { ok: true };
      },
      reward: {
        log: 'Dry ice lit the gas sign and is still carbon dioxide.',
        title: 'Evidence of Reaction',
        body: 'Dry ice gives off gas, yet it is still carbon dioxide. A visible sign is evidence of reaction, but only a new substance proves a chemical change.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'Steel Wool in an Open Vessel',
    choice: { slot: 'guess', options: ['more', 'same', 'less'] },
    // A PREDICT STAGE: the vessel is not on the table yet. The guess is made first and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Burned steel wool turns into iron oxide ($\ce{Fe2O3}$), a chemical change. Predict what happens to the vessel\'s mass when it burns open to the air.',
      parts: [
        {
          title: 'Now Track the Mass',
          body: 'In Stages 1 and 2, burning steel wool (iron, $\\ce{Fe}$) turned it into iron(III) oxide ($\\ce{Fe2O3}$), a chemical change. Next, track whether burning changes the total mass (amount of matter, in grams) inside the vessel.'
        },
        {
          title: 'An Open Lid',
          body: 'Imagine burning $55.8\\text{ g}$ of steel wool in a vessel whose lid is open to the air. Decide whether the mass inside the vessel afterward will be greater, the same, or less.'
        }
      ]
    },
    prompt: 'Predict: When steel wool burns in an open vessel, will the mass be greater, the same, or less?',
    widget,
    table: tbl({
      pieces: [
        chip('more', GUESS.more, { x: 74, y: 44 }), chip('same', GUESS.same, { x: 96, y: 44 }), chip('less', GUESS.less, { x: 96, y: 56 })
      ],
      fixtures: [plaqueFixture('what', 'The vessel (OPEN)', { x: 32, y: 18 }, ['LID OPEN TO THE AIR', 'Steel wool, 55.8 g'], { w: 54 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 94, y: 16 }, size: { w: 40, h: 14 } }] }
    }, 120, 64, { x: 62, y: 2.5 }),
    hints: [
      'Read all three predictions before you pick one.',
      'Think about what burning does to the steel wool and what an open lid lets in or out.',
      'Decide whether burning in open air adds mass, leaves it unchanged or takes mass away.'
    ],
    check(state) {
      const card = cardIn(state.table, 'guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = cardIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Prediction',
      body: 'Next, burn the steel wool in an open vessel and read the balance.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const pot = changePotFixture('pot', { x: 34, y: 31 }, { w: 64, hideAir: true });
    const bal = potScaleFixture('bal', 'pot', { x: 86, y: 18 });
    return {
      id: 's4-open',
      title: 'Burn It Open',
      choice: { slot: 'ans', options: ['air', 'heat', 'none'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Now burn the steel wool in the open vessel. Watch the balance and particle view to see what changed inside the flask.'
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        const guess = g && GUESS[g] ? `You guessed "${GUESS[g].toLowerCase()}". ` : '';
        return `${guess}What explains the balance reading after the steel wool burned?`;
      },
      widget,
      table: tbl({
        pieces: [
          JARS.wool({ x: 84, y: 44 }),
          chip('air', '$\\ce{O2}$ from air', { x: 120, y: 32 }),
          chip('heat', 'Heat added', { x: 120, y: 47 }),
          chip('none', 'Nothing added', { x: 120, y: 62 })
        ],
        fixtures: [pot.fixture, bal],
        zones: { slots: [...pot.slots, { id: 'ans', label: 'Cause', at: { x: 120, y: 12 }, size: { w: 30, h: 12 } }] }
      }, 136, 72, { x: 100, y: 2.5 }),
      hints: [
        'Look at the balance before and after the burn and at the particle view.',
        'Compare the mass on the balance before and after burning with the particles shown before and after.',
        'Look at which particles were not in the flask at the start but appear in the iron oxide afterwards.'
      ],
      check(state) {
        const card = cardIn(state.table, 'ans');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        const t = state.table;
        const r = changeRead(t, 'pot');
        if (!r.ran) return { ok: false, notYet: true, msg: 'Run the reaction vessel first so you can compare the balance before and after.' };
        if (card.id === 'air') return { ok: true };
        if (card.id === 'heat') return { ok: false, msg: `Heat adds no particles, yet the balance rose from ${GRAMS(r.plan.massBefore)} to ${GRAMS(r.plan.massAfter)}.` };
        return { ok: false, msg: `The balance rose from ${GRAMS(r.plan.massBefore)} to ${GRAMS(r.plan.massAfter)}, so something was added.` };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g && GUESS[g]
          ? (g === 'more' ? 'The balance agreed with your guess. ' : 'The balance disagreed with your guess. ')
          : '';
        return {
          log: 'The open vessel read 55.8 g before and 79.8 g after.',
          title: 'An Open Vessel Can Gain',
          body: `${verdict}The iron combined with oxygen from the air to form iron oxide, adding 24.0 g of oxygen to the vessel.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const pot = changePotFixture('pot', { x: 30, y: 33 }, { w: 56 });
    const bal = potScaleFixture('bal', 'pot', { x: 88, y: 11 }, { w: 52 });
    const truth = { wool: 'heavier', magnesium: 'heavier', wood: 'lighter' };
    return {
      id: 's5-lighter',
      title: 'Heavier or Lighter',
      briefing: {
        speaker: SPEAKER,
        body: 'Burning iron pulled oxygen gas in from the air and made the open vessel heavier. Test three open reactions to see what happens when gases enter versus escape.'
      },
      prompt: 'Which reactions make an open vessel gain mass and which make it lose mass?',
      widget,
      table: tbl({
        pieces: [JARS.wool({ x: 70, y: 28 }), JARS.magnesium({ x: 88, y: 28 }), JARS.wood({ x: 106, y: 28 })],
        fixtures: [pot.fixture, bal],
        zones: {
          slots: [...pot.slots],
          trays: [
            { id: 'heavier', label: 'Gains mass: gas in', at: { x: 74, y: 52 }, size: { w: 25, h: 28 }, cell: 20, cellH: 13.5 },
            { id: 'lighter', label: 'Loses mass: gas out', at: { x: 102, y: 52 }, size: { w: 25, h: 28 }, cell: 20, cellH: 13.5 }
          ]
        }
      }, 116, 68, { x: 113, y: 28 }),
      hints: [
        'Look at the balance before and after each reaction and at any gas entering or leaving.',
        'Compare the balance before and after, and check whether gas enters from the air or leaves the vessel.',
        'A reaction that takes a gas in from the air gains mass, and one that lets a gas out loses mass.'
      ],
      check(state) {
        const r = sortCheck(state.table, truth);
        if (r.open) return { ok: false, notYet: true, msg: 'Put every sample flask in one of the two trays.' };
        if (r.ok) {
          const unrun = Object.keys(truth).find(id => !wasRun(state.table, id));
          if (unrun) return { ok: false, notYet: true, msg: `Run ${nameOf(unrun)} in the reaction vessel before submitting.` };
          return { ok: true };
        }
        if (!wasRun(state.table, r.wrong)) return { ok: false, msg: `Run ${nameOf(r.wrong)} in the reaction vessel first to check its mass change.` };
        const p = plan(r.wrong);
        return { ok: false, msg: `${nameOf(r.wrong)}: the balance read ${GRAMS(p.massBefore)} before and ${GRAMS(p.massAfter)} after.` };
      },
      reward: {
        log: 'Steel wool and magnesium gained mass in the open vessel; wood shavings lost mass.',
        title: 'Gas In, Gas Out',
        body: 'Iron and magnesium take in oxygen from the air and gain mass. Wood gives off carbon dioxide and water vapor and loses mass.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const pot = changePotFixture('pot', { x: 36, y: 32 }, { caseId: 'wool', lid: 'dial', lidStart: 2, amounts: { label: 'Steel wool', ...WOOL_DIAL }, unit: 0.15, w: 68 });
    const bal = potScaleFixture('bal', 'pot', { x: 90, y: 32 });
    return {
      id: 's6-sealed',
      title: 'A Sealed Vessel',
      briefing: {
        speaker: SPEAKER,
        body: 'In a sealed vessel, nothing can enter or leave, so the total mass stays the same before and after the reaction. Test the sealed trials, then find the final mass for $83.7\\text{ g}$ of iron and $36.0\\text{ g}$ of oxygen.',
        parts: [
          {
            title: 'Sealing the Lid',
            body: 'In Stage 5, open vessels gained or lost mass only because gases crossed the open lid. What happens if you seal the lid so nothing can enter or leave?'
          },
          {
            title: 'Past the Dial',
            body: 'Test the sealed vessel at $27.9\\text{ g}$ and $55.8\\text{ g}$ of steel wool and watch the balance. Then work out the final mass inside for a larger sealed sample of $83.7\\text{ g}$ iron and $36.0\\text{ g}$ oxygen.'
          }
        ],
        worked: {
          find: 'the final mass inside a sealed vessel holding $24.3\\text{ g}$ $\\ce{Mg}$ and $16.0\\text{ g}$ $\\ce{O2}$',
          key: [['m', 'mass of contents, in grams']],
          steps: [
            { tex: 'm_{\\text{before}} = 24.3\\text{ g} + 16.0\\text{ g} = 40.3\\text{ g}', say: 'Combine the masses of all substances sealed inside before the reaction begins.' },
            { tex: 'm_{\\text{after}} = \\hl{m_{\\text{before}}} = \\hl{40.3\\text{ g}}', say: 'Because the lid is sealed, no gas enters or leaves, so the total mass stays the same.' }
          ]
        }
      },
      prompt: `What is the mass inside a sealed vessel after $${ASKED_IRON.toFixed(1)}\\text{ g}$ of steel wool burns with $${ASKED_OXYGEN.toFixed(1)}\\text{ g}$ of oxygen?`,
      entry: { id: 'g', label: 'Vessel after', unit: 'g' },
      widget,
      table: tbl({
        fixtures: [pot.fixture, bal],
        zones: { slots: [] }
      }, 110, 64),
      hints: [
        'Look at the balance before and after a burn when the lid is set to Sealed.',
        'Compare the balance before and after each burn when the lid is sealed.',
        'Nothing enters or leaves a sealed vessel, so the mass after equals the total mass loaded in.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'g');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the mass in grams.' };
        const sealedRuns = t.recorder.rows.filter(r => r.label.includes('|1|'));
        if (!sealedRuns.length) return { ok: false, notYet: true, msg: 'Run the vessel with the lid sealed first.' };
        if (Math.abs(v - ASKED_TOTAL) <= 0.15) return { ok: true };
        if (Math.abs(v - ASKED_IRON) <= 0.15) return { ok: false, msg: `${fixed(v, 1)} g is the steel wool alone; ${ASKED_OXYGEN.toFixed(1)} g of oxygen was sealed in with it.` };
        return { ok: false, msg: `${fixed(v, 1)} g does not match. In your sealed trial, the balance read the same before and after, and both ${ASKED_IRON.toFixed(1)} g of steel wool and ${ASKED_OXYGEN.toFixed(1)} g of oxygen start inside.` };
      },
      reward: {
        log: `${ASKED_IRON.toFixed(1)} g of iron and ${ASKED_OXYGEN.toFixed(1)} g of oxygen have a mass of ${ASKED_TOTAL.toFixed(1)} g as iron oxide.`,
        title: 'A Sealed Vessel Keeps Its Mass',
        body: `Because nothing enters or leaves a sealed vessel, total mass stays $${ASKED_TOTAL.toFixed(1)}\\text{ g}$. This law is conservation of mass.`,
        math: {
          find: 'the final mass inside the sealed vessel',
          steps: [
            { tex: 'm_{\\text{before}} = 83.7\\text{ g} + 36.0\\text{ g} = 119.7\\text{ g}', say: 'The steel wool and oxygen sealed inside together start at $119.7\\text{ g}$.' },
            { tex: 'm_{\\text{after}} = \\hl{m_{\\text{before}}} = \\hl{119.7\\text{ g}}', say: 'Nothing can cross the sealed lid, so the iron oxide formed has the same total mass.' }
          ]
        }
      }
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'A chemical change forms a new substance; a physical change does not. Visible signs are only evidence of reaction. In a sealed vessel, total mass never changes, so metal cannot appear from nowhere.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = id => ({ run: id });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const seat = id => put(id, 'slot:pot.in');
const file = (id, tray) => put(id, `tray:${tray}`);

export const SOLUTIONS = [
  [seat('ice'), run('pot'), file('ice', 'same'), seat('sugarwater'), run('pot'), file('sugarwater', 'same'), seat('sugarheat'), run('pot'), file('sugarheat', 'new'), seat('wool'), run('pot'), file('wool', 'new')],
  [seat('dryice'), run('pot'), put('dryice', 'slot:pick')],
  [put('less', 'slot:guess')],
  [seat('wool'), run('pot'), put('air', 'slot:ans')],
  [seat('wool'), run('pot'), file('wool', 'heavier'), seat('magnesium'), run('pot'), file('magnesium', 'heavier'), seat('wood'), run('pot'), file('wood', 'lighter')],
  [dial('pot', 'lid', 2), dial('pot', 'amount', 2), run('pot'), typed('g', ASKED_TOTAL.toFixed(1))]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [seat('ice'), run('pot'), file('ice', 'new'), file('sugarwater', 'same'), file('sugarheat', 'new'), file('wool', 'new')],
  [seat('wood'), run('pot'), put('wood', 'slot:pick')],
  [],
  [seat('wool'), run('pot'), put('heat', 'slot:ans')],
  [seat('wood'), run('pot'), file('wool', 'heavier'), file('magnesium', 'heavier'), file('wood', 'heavier')],
  [dial('pot', 'lid', 2), run('pot'), typed('g', ASKED_IRON.toFixed(1))]
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor, room: ROOM,
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = {
  GUESS, WOOL_DIAL, ASKED_SCALE, answers: { woolBefore: WOOL_OPEN.massBefore, woolAfter: WOOL_OPEN.massAfter, askedIron: ASKED_IRON, askedOxygen: ASKED_OXYGEN, askedTotal: ASKED_TOTAL }
};
export { changeRead, scaleRead, lampsRead };

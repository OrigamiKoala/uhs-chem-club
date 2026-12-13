/**
 * Unit 14 · Bench 2 — What Comes Off (q2-what-comes-off)
 *
 * The shield cell in Cinder Halo's second crater, on the nuke kit. Eight stages and ONE click: the belief that the biggest, heaviest
 * particle punches through the most. The shields answer it: the heavy alpha particle stops in paper and gamma, with no mass, goes
 * furthest, because a charged particle pulls electrons off every atom it passes (the trail of ions in the window) and spends its energy
 * doing it. Charged plates sort the three radiations first; the names are earned one stage at a time.
 *
 *   1  three sources between charged plates                           -> R runs straight: no charge, a gamma ray
 *   2  the same three                                                  -> Q bends to the positive plate: beta particles
 *   3  three new sources, after a briefing on what an alpha particle is -> the one bent a little toward negative: alpha
 *   4  PREDICT: which passes paper and aluminium most easily?
 *   5  TEST: shields of paper, aluminium and lead                       -> gamma; the dense trail of ions stops alpha
 *   6  a swallowed source in a strip of cells                          -> alpha does most harm beside it
 *   7  a source of two radiations, by shields alone                    -> alpha and gamma
 *   8  SEALED: three sealed sources sorted by shields alone
 *
 * This quest pays no XP.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { nukeTable, ncountFixture, keptCount, nsrc, nshield, ntissueFixture, nchoiceFixture, chosenIndex, note, plaqueFixture, nstopFixture } from '../../table/kits/nuke.js';
import { commas } from '../../table/kits/nuke-draw.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\bgamma rays?\b/i, introducedAt: 1 },
  { term: /\bbeta particles?\b/i, introducedAt: 1 },
  { term: /\balpha particles?\b/i, introducedAt: 2 },
  { term: /\bionizing\b/i, introducedAt: 4 }
];

/** Radiation, counts and the counter (bench 1); ions (Tallow `q4-ledger`). */
export const BUILDS_ON = ['unit14/q1-still-warm', 'unit01/q4-ledger'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit14/q2-what-comes-off';
const GUESS = { 'g-alpha': 'alpha', 'g-beta': 'beta', 'g-gamma': 'gamma' };
const widget = { type: 'table', label: 'The bench' };

export function toolNoteFor() { return null; }

const inSlot = (state, slot) => Object.values(state.table.pieces).find(p => p.zone === `slot:${slot}`) || null;
const seen = card => Boolean(card.props.seen);
const PLATES_AT = { x: 98, y: 28 };

/** Which way a source's tracks go between the plates, said as the table shows it. */
const BEND = {
  po210: 'tracks bend slightly toward the negative plate, so it is positive',
  po210b: 'tracks bend slightly toward the negative plate, so it is positive',
  sr90: 'tracks bend sharply toward the positive plate, so it is negative',
  co60s: 'tracks go straight between the plates, so it has no charge'
};
const platesMiss = (card, ask) => (seen(card) ? `${card.label}'s ${BEND[card.props.src]}.` : `${card.label} has not been run between the plates yet; ${ask}`);

const SHIELD_ROW = (y = 56.5) => [nshield('sh-paper', 'paper', { x: 66, y }), nshield('sh-al', 'aluminium', { x: 90, y }), nshield('sh-pb', 'lead', { x: 114, y })];

export const STAGES = [
  /* ---------------------------------------------------------------- 1: Gamma and Beta (merged) */
  (() => {
    const R = ncountFixture('rig', { x: 98, y: 24 }, { plates: true, h: 42, title: 'Counter, with charged plates' });
    return {
      id: 's1-plates',
      title: 'Between the Plates',
      briefing: { speaker: SPEAKER, body: 'Two charged plates sit above and below the beam: positive on top, negative on the bottom. Opposite charges attract, and like charges repel.' },
      prompt: 'Which source gives off uncharged radiation, and which gives off negatively charged particles?',
      widget,
      table: nukeTable({
        pieces: [
          nsrc('src-p', 'po210', { x: 12, y: 9 }, { text: 'Source P' }),
          nsrc('src-q', 'sr90', { x: 12, y: 24 }, { text: 'Source Q' }),
          nsrc('src-r', 'co60s', { x: 12, y: 39 }, { text: 'Source R' })
        ],
        fixtures: [R.fixture],
        zones: {
          slots: [
            R.slot,
            { id: 'gamma', label: 'Answer: no charge', at: { x: 38, y: 52 }, size: { w: 24, h: 11 } },
            { id: 'beta', label: 'Answer: negative', at: { x: 66, y: 52 }, size: { w: 24, h: 11 } }
          ]
        }
      }),
      hints: [
        'Look at which direction each source\'s tracks curve between the positive and negative plates.',
        'Notice which way each source\'s tracks bend between the positive and negative plates.',
        'An uncharged ray goes straight, while a negative particle bends toward the positive plate.'
      ],
      check(state) {
        const g = inSlot(state, 'gamma');
        const b = inSlot(state, 'beta');
        if (!g && !b) return { ok: false, notYet: true, msg: 'Place a source card in each answer slot.' };
        if (g && g.props.src !== 'co60s') return { ok: false, msg: platesMiss(g, 'run it to see where its tracks go.') };
        if (b && b.props.src !== 'sr90') return { ok: false, msg: platesMiss(b, 'run it to see where its tracks go.') };
        if (!g || !b) return { ok: false, notYet: true, msg: 'Fill both answer slots before submitting.' };
        if (!seen(g) || !seen(b)) return { ok: false, notYet: true, msg: 'Run both chosen sources between the plates first.' };
        return { ok: true };
      },
      reward: {
        log: 'R: gamma ray (no charge); Q: beta particle (negative).',
        title: 'Gamma Rays and Beta Particles',
        body: 'Source R gives off gamma rays, high-energy light with no charge. Source Q gives off beta particles, negatively charged electrons ejected when a neutron changes.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2: Alpha */
  (() => {
    const R = ncountFixture('rig', PLATES_AT, { plates: true, title: 'Counter, with charged plates' });
    return {
      id: 's2-alpha',
      title: 'Heavy and Positive',
      prompt: 'Which of these three new sources gives off positively charged alpha particles?',
      widget,
      table: nukeTable({
        pieces: [
          nsrc('src-s', 'sr90', { x: 12, y: 10 }, { text: 'Source S' }),
          nsrc('src-t', 'po210b', { x: 12, y: 26 }, { text: 'Source T' }),
          nsrc('src-u', 'co60s', { x: 12, y: 42 }, { text: 'Source U' })
        ],
        fixtures: [R.fixture],
        zones: { slots: [R.slot, { id: 'ans', label: 'Answer: alpha', at: { x: 38, y: 51 }, size: { w: 22, h: 12 } }] }
      }),
      hints: [
        'Look at the direction and sharpness of each new source\'s tracks between the plates.',
        'Watch which plate each beam bends toward and how sharply it turns.',
        'A positively charged particle bends toward the negative plate.'
      ],
      check(state) {
        const card = inSlot(state, 'ans');
        if (!card) return { ok: false, notYet: true, msg: 'Place a source card in the answer slot.' };
        if (!seen(card)) return { ok: false, notYet: true, msg: `${card.label} has not been run between the plates yet.` };
        if (card.props.src === 'po210b') return { ok: true };
        return { ok: false, msg: platesMiss(card, 'run it to see where its tracks go.') };
      },
      reward: {
        log: 'Source T: positive and bent only a little, alpha particles.',
        title: 'Alpha Particles',
        body: 'Source T bends slightly toward the negative plate because it is positive and heavy. Each alpha particle consists of 2 protons and 2 neutrons bound together.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3: Predict shields */
  {
    id: 's3-predict',
    title: 'Through or Not',
    choice: { slot: 'guess', options: ['g-alpha', 'g-beta', 'g-gamma'] },
    predict: true,
    prompt: 'Which radiation do you expect to pass most easily through paper and aluminum?',
    widget,
    table: nukeTable({
      pieces: [
        note('g-alpha', 'Alpha: heavy, charge $+2$', { x: 34, y: 12 }),
        note('g-beta', 'Beta: light electron, charge $-1$', { x: 34, y: 31 }),
        note('g-gamma', 'Gamma: no mass, no charge', { x: 34, y: 50 }),
        { ...nshield('ref-p', 'paper', { x: 96, y: 52 }), fixed: true },
        { ...nshield('ref-a', 'aluminium', { x: 122, y: 52 }), fixed: true }
      ],
      fixtures: [],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 112, y: 24 }, size: { w: 46, h: 15 } }] }
    }),
    hints: [
      'There is no wrong prediction, so choose the radiation you expect to pass through best.',
      'Compare the mass and charge listed on each of the three radiation cards.',
      'Decide whether mass or charge makes radiation more likely to be stopped by matter.'
    ],
    check(state) {
      if (!inSlot(state, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = inSlot(state, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Test your prediction with the shields next.' }
  },

  /* ---------------------------------------------------------------- 4: Test shields (with lead too) */
  (() => {
    const R = ncountFixture('rig', { x: 74, y: 21 }, { shields: true, w: 60, h: 38, title: 'Counter, with a shield slot' });
    const guess = () => GUESS[recall(QUEST_KEY)];
    return {
      id: 's4-shields',
      title: 'Paper, Aluminum, Lead',
      briefing: {
        speaker: SPEAKER,
        body: 'Radiation passing through matter can knock electrons off atoms, turning them into ions, and each knock costs the radiation some energy. Paper, aluminum and lead shields can sit between each source and the counter.'
      },
      get prompt() { const g = guess(); return `Which radiation passes through 5 mm of aluminum?${g ? ` You predicted ${g}.` : ''}`; },
      widget,
      table: nukeTable({
        pieces: [
          nsrc('src-a', 'po210', { x: 12, y: 8 }, { text: 'Alpha source' }),
          nsrc('src-b', 'sr90', { x: 12, y: 23 }, { text: 'Beta source' }),
          nsrc('src-g', 'co60s', { x: 12, y: 38 }, { text: 'Gamma source' }),
          ...SHIELD_ROW()
        ],
        fixtures: [R.fixture, nstopFixture('stop', { x: 127, y: 21 }, { of: 'rig', w: 42, h: 38 })],
        zones: { slots: [R.slot, R.shieldSlot, { id: 'ans', label: 'Answer: passes aluminum', at: { x: 36, y: 53 }, size: { w: 26, h: 11 } }] }
      }),
      hints: [
        'Look at the tracks and counts behind paper, aluminum, and lead for each source.',
        'Watch how many ions each track leaves behind and where each beam stops.',
        'Each ion a charged particle creates drains its energy, so ask which radiation creates the fewest ions.'
      ],
      check(state) {
        const card = inSlot(state, 'ans');
        if (!card) return { ok: false, notYet: true, msg: 'Place a source card in the answer slot.' };
        if (card.props.src === 'co60s') {
          const testedAl = keptCount(state.table, 'src-g', { shield: 'aluminium' }) != null;
          const testedPb = keptCount(state.table, 'src-g', { shield: 'lead' }) != null;
          if (!testedAl) return { ok: false, notYet: true, msg: 'Count the gamma source behind aluminum first.' };
          if (!testedPb) return { ok: false, notYet: true, msg: 'Test the gamma source behind lead too to see what slows it down.' };
          return { ok: true };
        }
        const c = keptCount(state.table, card.id, { shield: 'aluminium' });
        return { ok: false, msg: c != null ? `Behind aluminum, the ${card.label.toLowerCase()} counted ${commas(c)}, about the same as background.` : `Count the ${card.label.toLowerCase()} behind aluminum first.` };
      },
      get reward() {
        const g = guess();
        return {
          log: 'Gamma passed aluminum; only thick lead slowed it.',
          title: 'Ionizing Radiation',
          body: `${g ? `You predicted ${g}. ` : ''}Gamma passed through aluminum and only thick lead slowed it, while alpha and beta lost energy tearing electrons off atoms (ionizing radiation).`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5: Tissue strip */
  {
    id: 's5-inside',
    title: 'Inside the Body',
    prompt: 'Which radiation harms cells right beside a source inside the body the most?',
    widget,
    table: nukeTable({
      pieces: [],
      fixtures: [
        ntissueFixture('cells', { x: 54, y: 31 }, { w: 102, h: 48 }),
        nchoiceFixture('ans', 'Most harmful inside', { x: 128, y: 32 }, { options: ['Beta', 'Alpha', 'Gamma'], w: 38 })
      ]
    }),
    hints: [
      'Look at the broken-molecule trails for alpha, beta, and gamma along the strip of cells.',
      'Compare how many molecules each trail breaks in the first two cells beside the source.',
      'Cell damage depends on how many molecules break inside a cell, so look for the densest trail.'
    ],
    check(state) {
      const pick = chosenIndex(state.table, 'ans');
      if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
      const kind = Math.round(state.table.fixtures.cells.dials.kind.value);
      if (!kind) return { ok: false, notYet: true, msg: 'Inspect the radiation trails on the tissue strip first.' };
      if (pick === 2) return { ok: true };
      if (pick === 3) return { ok: false, msg: 'Look closely at how few molecules gamma breaks compared with the other trails.' };
      return { ok: false, msg: 'Beta spreads its broken molecules across many cells rather than concentrating them beside the source.' };
    },
    reward: { log: 'Alpha breaks 26 molecules in the first 2 cells.', title: 'Close and Dense', body: 'Alpha: inside the body, it dumps all its energy into the first two cells, breaking 26 molecules in one spot.' }
  },

  /* ---------------------------------------------------------------- 6: Mixed source (replaces redundant s8) */
  (() => {
    const R = ncountFixture('rig', { x: 72, y: 17 }, { shields: true, w: 56, h: 32, title: 'Counter, with a shield slot' });
    return {
      id: 's6-mixed',
      title: 'The Mixed Source',
      prompt: 'Which types of radiation does sealed drum source M give off?',
      widget,
      table: nukeTable({
        pieces: [
          nsrc('src-m', 'am241', { x: 12, y: 8 }, { text: 'Source M', hideLast: true }),
          nshield('sh-paper', 'paper', { x: 12, y: 24 }), nshield('sh-al', 'aluminium', { x: 12, y: 40 }), nshield('sh-pb', 'lead', { x: 12, y: 56 })
        ],
        fixtures: [
          R.fixture,
          nstopFixture('stop', { x: 72, y: 49 }, { of: 'rig', w: 56, h: 26 }),
          plaqueFixture('bg', 'Reference', { x: 131, y: 12 }, ['Background: ~25/min'], { w: 30 }),
          nchoiceFixture('ans', 'Source M gives off', { x: 131, y: 44 }, { options: ['Alpha only', 'Beta and gamma', 'Alpha and gamma', 'Alpha and beta'], w: 30 })
        ],
        zones: { slots: [R.slot, R.shieldSlot] }
      }),
      hints: [
        'Look at how Source M\'s count rate changes with no shield, paper, aluminum, and lead.',
        'Compare each count with background (~25/min) to see what each shield blocked.',
        'Paper stops alpha, aluminum stops beta, and only thick lead reduces gamma near background.'
      ],
      check(state) {
        const pick = chosenIndex(state.table, 'ans');
        if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the four choices.' };
        const t = state.table;
        const cnt = sh => keptCount(t, 'src-m', { shield: sh });
        const open = cnt('open'); const paper = cnt('paper'); const al = cnt('aluminium'); const pb = cnt('lead');
        if (pick === 3) {
          if (paper == null || al == null) return { ok: false, notYet: true, msg: 'Count Source M behind paper and aluminum first.' };
          if (pb == null) return { ok: false, notYet: true, msg: 'Test Source M behind lead too to see if lead blocks what passed aluminum.' };
          return { ok: true };
        }
        if (pick === 1) return { ok: false, msg: paper != null ? `Behind paper, Source M still counted ${commas(paper)}, far above background (25), so something passes paper.` : 'Count Source M behind paper first.' };
        if (pick === 2) return { ok: false, msg: open != null && paper != null ? `Paper dropped Source M from ${commas(open)} to ${commas(paper)}, so alpha was blocked.` : 'Count Source M both open and behind paper first.' };
        return { ok: false, msg: al != null && paper != null ? `Behind aluminum, Source M still counted ${commas(al)} (far above 25), nearly the same as behind paper (${commas(paper)}).` : 'Count Source M behind paper and aluminum first.' };
      },
      reward: { log: 'Sample M: alpha and gamma.', title: 'Two at Once', body: 'Alpha and gamma: paper blocked most of the count (alpha), aluminum changed almost nothing, and lead dropped the rest (gamma) to background.' }
    };
  })()
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [{ heading: 'What You Found', body: 'Three types of radiation leave unstable nuclei: heavy positive alpha, light negative beta, and uncharged gamma. Charged particles tear electrons off atoms and stop quickly, while uncharged gamma travels furthest.' }]
};

/* ---- scripts of the player's own actions ---- */
const put = (piece, to) => ({ place: { piece, to } });
const run = id => ({ run: id });
const choose = n => ({ setDial: { fixture: 'ans', dial: 'value', value: n } });
const S = 'slot:rig.sample'; const SH = 'slot:rig.shield';
const look = id => [put(id, S), run('rig')];

export const SOLUTIONS = [
  [...look('src-p'), ...look('src-q'), ...look('src-r'), put('src-r', 'slot:gamma'), put('src-q', 'slot:beta')],
  [...look('src-s'), ...look('src-t'), ...look('src-u'), put('src-t', 'slot:ans')],
  [put('g-alpha', 'slot:guess')],
  [put('sh-al', SH), ...look('src-a'), ...look('src-b'), ...look('src-g'), put('sh-pb', SH), run('rig'), put('src-g', 'slot:ans')],
  [{ setDial: { fixture: 'cells', dial: 'kind', value: 1 } }, { setDial: { fixture: 'cells', dial: 'kind', value: 2 } }, choose(2)],
  [...look('src-m'), put('sh-paper', SH), run('rig'), put('sh-al', SH), run('rig'), put('sh-pb', SH), run('rig'), choose(3)]
];

export const MISSES = [
  [...look('src-p'), put('src-p', 'slot:gamma')],
  [...look('src-u'), put('src-u', 'slot:ans')],
  [],
  [put('sh-al', SH), ...look('src-b'), put('src-b', 'slot:ans')],
  [choose(3)],
  [...look('src-m'), put('sh-paper', SH), run('rig'), choose(1)]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

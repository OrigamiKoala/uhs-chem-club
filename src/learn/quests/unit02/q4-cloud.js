/**
 * q4-cloud.js — Lanternfall, bench four: ORBITALS.
 *
 * The particle probe, on the crawler's lab bench. Bench three ended on a ladder that breaks for helium, because an electron is
 * not a bead on a rung, and this is where it is. A probe finds the electron once per shot and leaves a dot; one shot is a dot
 * and five hundred are a shape, drawn from the real hydrogen-like |psi|^2 and reproducible shot for shot.
 *
 * The fourth of Lanternfall's TABLETOPS (plan `bench-tabletop.md`, phase T4b), on the cloud kit (`table/kits/cloud.js`), reworked on
 * 2026-10-23 around ONE CLICK. Each press of a plate's Run key drops a dot (the exposure dial says one shot, fifty or five hundred);
 * films of one area, laid on a plate, count what they catch; strings of different wavelengths are put round the ring track and
 * sorted by whether they close; clouds are turned and tilted from the one view the table shares and sorted by shape. At `3D On`
 * the dots are real beads standing at their depth, so a cloud is a solid you turn (`cloud.js` `pilesOf`).
 *
 * THE CLICK. Most players picture the electron as a planet on a circular path round the nucleus. So the guess is asked first, with no
 * probe on the table (a ring, a ball or two lobes), and then 500 shots are laid over four outlines of the same area, one of which
 * is the planet's ring. The ring catches the fewest. The picture is a ball, thickest in the middle, and no path can be drawn through it.
 *
 * THE ORDER IS THE WHOLE DESIGN:
 *
 *   1  PREDICT: where five hundred shots at hydrogen's electron will land (no probe)  -> a guess before the evidence
 *   2  TEST: four outlines of one area laid on the plate; which catches the most     -> probability, orbital
 *   3  strings sorted by whether they close on a ring                                 -> standing wave, wave-particle duality
 *   4  a cloud turned until a slice through it is empty                               -> node, p and s orbitals
 *   5  five clouds sorted by shape                                                    -> d orbitals
 *
 * Cut on 2026-10-23 (problems doc T6, T7): the counting-ring stage (probability is now earned by the film stage), the second cloud
 * with a node (the node is met in the p cloud), the three p orbitals (stage 5 sorts them with the d clouds) and the uncertainty
 * principle (AP depth; the `Track Electron` key and the blur gauge stay in the kit, unused).
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  cloudTable, cloudPlate, viewFixture, ringTrack, cloudCard, ringTile, filmPiece,
  plateRead, ringRead, filmRead, trackRead, blurRead, blurAt, catchOf, axisOf, nodePm, shapeOf, FILMS, ringFits, RING_CIRCUMFERENCE_PM, BOHR_PM,
  SLICE_HALF
} from '../../table/kits/cloud.js';

export const meta = { stageCount: 6 };

/** Specific phrases first, so "p orbital" is read as the phrase and not as a stray "orbital". */
export const VOCABULARY = [
  { term: /\bd orbitals?\b/i, introducedAt: 6 },
  { term: /\bp orbitals?\b/i, introducedAt: 5 },
  { term: /\bs orbitals?\b/i, introducedAt: 2 },
  { term: /\bnodes?\b/i, introducedAt: 5 },
  { term: /\bstanding waves?\b/i, introducedAt: 4 },
  { term: /\borbitals?\b/i, introducedAt: 2 },
  { term: /\bprobabilit(?:y|ies)\b/i, introducedAt: 2 }
];

export const BUILDS_ON = ['unit02/q2-photon', 'unit02/q3-lines'];

const SPEAKER = 'Vess';

const QUEST_KEY = 'unit02/q4-cloud';
const GUESS_LABEL = { ring: 'On a ring', ball: 'In a ball', lobes: 'Two lobes' };

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const widget = { type: 'table', label: 'The bench' };

const tray = (id, label, at, size, cell = 19) => ({ id, label, at, size, cell });
const where = (t, id) => (t.pieces[id].zone || '').replace(/^(tray|slot):/, '');
const inTray = (t, id) => (t.pieces[id].zone || '').startsWith('tray:');

/** The ring track's six strings, in pm: 1, 1.33, 1.66, 2, 2.37 and 3 wavelengths go round it. */
const RING_STRINGS = [332, 250, 200, 166, 140, 111];

const ENOUGH_SHOTS = 200;

/** How much of the cloud a slice may leave on the plate and still be "almost nothing". */
const EMPTY_SLICE = 0.06;

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    title: 'Where Is the Electron?',
    // A PREDICT STAGE: the plate is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      parts: [
        { title: 'From Energy to Location', body: 'Bench 3 showed that hydrogen\'s electron sits only at fixed energy levels. Now we ask where around the nucleus (the atom\'s tiny positive center) that electron actually lives.' },
        { title: 'Mapping Measurements', body: 'A measurement locates an electron at one moment and leaves a dot. Older pictures drew the electron circling on a fixed ring, while some shapes have lobes (rounded regions jutting out from the center).' }
      ],
      body: 'Older pictures drew an electron circling the nucleus on a fixed ring. Now we locate hydrogen\'s electron 500 times and mark each position with a dot.'
    },
    prompt: 'Predict: If we locate hydrogen\'s electron five hundred times, what shape do the dots form?',
    widget,
    table: cloudTable({
      bounds: { w: 120, h: 66 },
      layout: 'as-drawn',
      pieces: [
        { ...filmPiece('pf1', 'RING', { x: 86, y: 18 }, 'ring'), fixed: true },
        { ...filmPiece('pf2', 'BALL', { x: 108, y: 18 }, 'disc'), fixed: true },
        { ...filmPiece('pf3', 'LOBES', { x: 97, y: 46 }, 'lobes'), fixed: true }
      ],
      fixtures: [{
        id: 'pplate', kind: 'cloud', label: 'BEACON ATOM', at: { x: 36, y: 33 }, size: { w: 66, h: 58 }, noRun: true, dials: {},
        props: { backdrop: true, orbital: '1s', seed: 1, extent: 5, pic: 38 }
      }],
      zones: {},
      prediction: {
        slot: { id: 'predict', label: 'My prediction', at: { x: 48, y: 18 }, size: { w: 30, h: 14 } },
        tokens: [
          { id: 'ring', label: 'On a ring', at: { x: 24, y: 48 }, r: 7 },
          { id: 'ball', label: 'In a ball', at: { x: 48, y: 48 }, r: 7 },
          { id: 'lobes', label: 'Two lobes', at: { x: 72, y: 48 }, r: 7 }
        ]
      }
    }),
    hints: [
      'Read all three predictions before you pick one.',
      'Think where the dots would land if the electron circled on a ring, and where they would land if it spread out around the center.',
      'Compare a flat circular path with a three-dimensional region pulled inward by the positive nucleus.'
    ],
    check(state) {
      if (!state.table.prediction?.token) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const token = state.table.prediction?.token;
      if (token) remember(QUEST_KEY, token);
    },
    reward: {
      log: 'Prediction made.',
      title: 'Prediction',
      body: 'Next, a plate marks where hydrogen\'s electron is found, measurement after measurement.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const a = cloudPlate('a', 'BEACON ATOM', { x: 36, y: 34 }, '1s', { film: true, pic: 40, w: 68 });
    const at = [[85, 19], [107, 19], [85, 48], [107, 48]];
    const shapes = ['ring', 'disc', 'hollow', 'lobes'];
    return {
      title: 'Measuring the Cloud',
      briefing: {
        speaker: SPEAKER,
        body: 'Now test your prediction by collecting 500 measurements on the plate. Place each same-size film ring over the dots to see where the electron lands most often.'
      },
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}", so in which region around the nucleus is hydrogen's electron found most often?`
          : 'In which region around the nucleus is hydrogen\'s electron found most often?';
      },
      widget,
      table: cloudTable({
        bounds: { w: 120, h: 68 },
        layout: 'as-drawn',
        pieces: shapes.map((s, i) => filmPiece(`f${i + 1}`, `FILM ${'ABCD'[i]}`, { x: at[i][0], y: at[i][1] }, s)),
        fixtures: [a.fixture],
        zones: { slots: a.slots }
      }),
      hints: [
        'Press "Measure" until the plate holds a few hundred dots, then place a film on it.',
        'Each film covers a region of the same area, so compare how many dots each one counts.',
        'The region where the dots lie thickest is where the electron is most likely to be found.'
      ],
      check(state) {
        const t = state.table;
        const f = filmRead(t, 'a');
        if (f.fired < ENOUGH_SHOTS) return { ok: false, notYet: true, msg: 'Take more measurements first. A few dots do not show where most of them fall.' };
        if (!f.shape) return { ok: false, notYet: true, msg: 'Place a film on the plate.' };
        const best = Math.max(...Object.keys(FILMS).map(k => catchOf(t, 'a', k)));
        if (f.caught === best) return { ok: true };
        return { ok: false, msg: `This film counts ${f.caught} of the ${f.fired} dots, and the dots lie thicker in another region.` };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 'ball'
          ? 'Your prediction held. '
          : 'The dots did not agree with your prediction. ';
        return {
          log: 'A ball of dots, thickest in the middle.',
          title: 'Orbital',
          body: `${verdict}Each measurement finds the electron somewhere else, so only the probability of finding it in each place can be given. The region where it is likely to be found is called an orbital (this round one is an s orbital).`,
          model: { type: 'orbital', orbital: '1s', dots: 220, caption: 'Hydrogen\'s electron after many measurements: a ball of dots, thickest in the middle. No path can be drawn through it.' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const b = cloudPlate('b', 'SAMPLE B', { x: 52, y: 36 }, '2s', { extent: 10, pic: 44, w: 98 });
    return {
      title: 'Particle and Wave',
      choice: { slot: 'ans', options: ['both', 'part', 'wave'] },
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'A Higher-Energy Cloud', body: 'An orbital is the cloud map showing where an electron is likely to be found. The round level-1 cloud is called $1s$; now inspect the higher-energy round cloud called $2s$.' },
          { title: 'Compare Both Scales', body: 'Take 1 measurement at a time to watch individual hits land, then set Measurements to 500 to see the spread-out ring pattern that builds up.' }
        ],
        body: 'Take 1 measurement and then 500 measurements on the $2s$ orbital (the higher-energy round cloud) to compare a single hit with the full pattern.'
      },
      prompt: 'From single hits and the 500-measurement pattern, how does an electron behave?',
      widget,
      table: cloudTable({
        bounds: { w: 136, h: 74 },
        layout: 'as-drawn',
        pieces: [
          { id: 'both', kind: 'tile', label: 'Both particle and wave', at: { x: 118, y: 27 }, props: { choice: 'both' } },
          { id: 'part', kind: 'tile', label: 'Only a particle', at: { x: 118, y: 46 }, props: { choice: 'part' } },
          { id: 'wave', kind: 'tile', label: 'Only a wave', at: { x: 118, y: 65 }, props: { choice: 'wave' } }
        ],
        fixtures: [b.fixture],
        zones: {
          slots: [{ id: 'ans', label: 'Answer', at: { x: 118, y: 9 }, size: { w: 28, h: 10 }, accepts: ['tile'] }]
        }
      }),
      hints: [
        'Press "Measure" at 1 measurement to see a single dot land, then turn Measurements to 500 and press "Measure" again.',
        'Notice that each individual measurement is a single localized point, while hundreds of measurements form wave-like rings.',
        'Think which kind of object lands at one sharp point, and which kind spreads into rings separated by empty gaps.'
      ],
      check(state) {
        const t = state.table;
        const r = plateRead(t, 'b');
        if (r.fired < ENOUGH_SHOTS) return { ok: false, notYet: true, msg: 'Take at least 500 measurements first so the overall ring pattern appears.' };
        const held = Object.values(t.pieces).find(p => p.zone === 'slot:ans');
        if (!held) return { ok: false, notYet: true, msg: 'Place one of the three cards in the Answer slot.' };
        if (held.id === 'both') return { ok: true };
        return { ok: false, msg: held.id === 'part' ? 'Each single hit is a point, yet hundreds of hits form wave-like rings with an empty gap between them.' : 'Hundreds of hits form a wave-like pattern, yet each single measurement lands as one discrete dot.' };
      },
      reward: {
        log: 'Single hits are dots; many hits form wave-like rings.',
        title: 'Wave-Particle Duality',
        body: 'Each measurement finds the electron at one point like a particle, yet the pattern of many measurements spreads in rings like a wave. Electrons act as both particles and waves.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const track = ringTrack('track', { x: 37, y: 45 }, { size: { w: 68, h: 48 } });
    const tiles = RING_STRINGS.map((pm, i) => ringTile(`s${pm}`, { x: 13 + i * 21, y: 10 }, pm));
    return {
      title: 'Waves That Fit',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Why Energy Levels Are Fixed', see: 'standing-ring', body: 'Why did Bench 3 allow only fixed energy levels? As a simplified model, picture an electron wave wrapped around a flat ring track: it reinforces only when crests meet crests after each lap.' },
          { title: 'Measuring in Picometers', body: 'Atomic sizes and wavelengths here are measured in picometers ($1\\text{ pm} = 10^{-12}\\text{ m}$, one trillionth of a meter). Waves that do not fit evenly cancel out.' }
        ],
        body: 'As a simplified model, picture an electron wave wrapped around a ring track, reinforcing only when crests meet crests. Sizes here are in picometers ($1\\text{ pm} = 10^{-12}\\text{ m}$).'
      },
      prompt: 'Which wavelengths grow stronger on this ring and which grow weaker?',
      widget,
      table: cloudTable({
        bounds: { w: 130, h: 74 },
        layout: 'as-drawn',
        pieces: tiles,
        fixtures: [track.fixture],
        zones: {
          slots: track.slots,
          trays: [tray('closes', 'Grows stronger', { x: 101, y: 30 }, { w: 54, h: 19 }, 18), tray('smears', 'Grows weaker', { x: 101, y: 57 }, { w: 54, h: 19 }, 18)]
        }
      }),
      hints: [
        'Drag a wave onto the ring track and watch whether the 3D wave grows taller or shrinks away.',
        'Compare wavelengths that divide the track circumference into a whole number of waves with those that do not.',
        'Ask what happens after one full lap when a crest returns to meet a crest versus a trough.'
      ],
      check(state) {
        const t = state.table;
        const ids = RING_STRINGS.map(pm => `s${pm}`);
        if (!ids.every(id => inTray(t, id))) return { ok: false, notYet: true, msg: 'Put every wave in a tray.' };
        const wrong = RING_STRINGS.find(pm => where(t, `s${pm}`) !== (ringFits(pm, RING_CIRCUMFERENCE_PM).fits ? 'closes' : 'smears'));
        if (wrong === undefined) return { ok: true };
        return { ok: false, msg: `The ${wrong} pm wave is in a tray that disagrees with what happens on the track.` };
      },
      reward: {
        log: 'Only whole numbers of wavelengths grow stronger.',
        title: 'Standing Wave',
        body: 'Only a whole number of wavelengths fits the ring as a standing wave, which explains why atoms allow only fixed energy levels.',
        model: {
          type: 'standing-wave',
          caption: 'A wave that does not fit cancels out; a whole number of wavelengths reinforces into a standing wave.'
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const orbitals = ['1s', '2pz', '2s', '2px'];
    const cards = orbitals.map((o, i) => cloudCard(`sp${i + 1}`, `CLOUD ${'ABCD'[i]}`, { x: 13 + i * 20, y: 15 }, o, { extent: 12 }));
    const v = viewFixture('view', { x: 106, y: 16 });
    return {
      title: 's and p Orbitals',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Shapes in Three Dimensions', body: 'In three dimensions, stable reinforcing waves (standing waves) create orbital shapes. While $s$ orbitals are round spheres, $p$ orbitals have two opposite lobes separated by a flat empty plane (a node) through the nucleus.' },
          { title: 'Inspecting From All Sides', body: 'A two-lobed cloud can look round when viewed end-on. Use the View joystick to rotate every cloud before sorting it.' }
        ],
        body: 'Standing waves in three dimensions produce spherical $s$ orbitals and two-lobed $p$ orbitals separated by a flat empty plane (a node).'
      },
      prompt: 'Which of these clouds are round $s$ orbitals, and which are two-lobed $p$ orbitals?',
      widget,
      table: cloudTable({
        bounds: { w: 130, h: 70 },
        layout: 'as-drawn',
        pieces: cards,
        fixtures: [v],
        zones: {
          trays: [
            tray('sorb', 's orbital (round)', { x: 34, y: 52 }, { w: 60, h: 24 }),
            tray('porb', 'p orbital (two lobes)', { x: 96, y: 52 }, { w: 60, h: 24 })
          ]
        }
      }),
      hints: [
        'Drag the joystick to turn all four clouds in 3D and check their shapes from multiple angles.',
        'An s orbital looks round from every angle; a p orbital shows two separate lobes with a gap through the middle.',
        'A cloud that looks round from one side can show two lobes from another, so judge each from more than one angle.'
      ],
      check(state) {
        const t = state.table;
        const ids = ['sp1', 'sp2', 'sp3', 'sp4'];
        if (!ids.every(id => inTray(t, id))) return { ok: false, notYet: true, msg: 'Put all four clouds in a tray.' };
        const want = { sp1: 'sorb', sp2: 'porb', sp3: 'sorb', sp4: 'porb' };
        const wrong = ids.find(id => where(t, id) !== want[id]);
        if (!wrong) return { ok: true };
        return { ok: false, msg: `${t.pieces[wrong].label} has a different shape when rotated from the side.` };
      },
      reward: {
        log: 'Spherical s orbitals separated from two-lobed p orbitals.',
        title: 'p Orbitals and Nodes',
        body: 'A p orbital has two lobes on opposite sides of the nucleus with a flat plane between them where the electron is never found: a node.',
        model: { type: 'orbital', orbital: '2pz', dots: 260, slice: true, caption: 'A p orbital: two lobes with an empty nodal plane between them.' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const orbitals = ['3pz', '3dxy', '3dz2', '3dx2y2', '3dyz'];
    const cards = orbitals.map((o, i) => cloudCard(`k${'abcde'[i]}`, `SAMPLE ${'ABCDE'[i]}`, { x: 11 + i * 18.5, y: 15 }, o, { extent: 24 }));
    const v = viewFixture('view', { x: 117, y: 16 });
    return {
      title: 'd Orbitals',
      briefing: {
        speaker: SPEAKER,
        body: 'Beyond one $s$ and three $p$ orbitals sit the five $d$ orbitals. Four have four lobes like a cloverleaf, and one has two lobes with a ring around its middle.'
      },
      prompt: 'Which cloud is a $p$ orbital, which are four-lobed $d$ orbitals, and which is the ringed $d$ orbital?',
      widget,
      table: cloudTable({
        bounds: { w: 142, h: 76 },
        layout: 'as-drawn',
        pieces: cards,
        fixtures: [v],
        zones: {
          trays: [
            tray('two', 'p orbital (two lobes)', { x: 22, y: 52 }, { w: 38, h: 24 }),
            tray('four', 'd orbital (four lobes)', { x: 70, y: 52 }, { w: 54, h: 24 }),
            tray('ring', 'd orbital (lobes + ring)', { x: 119, y: 52 }, { w: 38, h: 24 })
          ]
        }
      }),
      hints: [
        'Turn all five clouds with the joystick, then drag each one into a tray.',
        'Compare each cloud with the two-lobed p orbital, and look for four lobes or a ring around the middle.',
        'One side can hide a lobe behind another, so decide from the angle that shows the most separate parts.'
      ],
      check(state) {
        const t = state.table;
        const ids = ['ka', 'kb', 'kc', 'kd', 'ke'];
        if (!ids.every(id => inTray(t, id))) return { ok: false, notYet: true, msg: 'Put all five clouds in a tray.' };
        const name = { 'two lobes': 'two', 'four lobes': 'four', 'two lobes and a ring': 'ring' };
        const wrong = ids.find(id => where(t, id) !== name[shapeOf(t.pieces[id].props.orbital)]);
        if (!wrong) return { ok: true };
        return { ok: false, msg: `${t.pieces[wrong].label} shows a different number of lobes from another side than its tray names.` };
      },
      reward: {
        log: 'p orbital separated from four-lobed and ringed d orbitals.',
        title: 'd Orbitals',
        body: 'The two-lobed cloud is a p orbital. The other four (three with four lobes here, and one with two lobes and a ring around its middle) are d orbitals.',
        model: {
          type: 'd-orbitals',
          caption: 'The five d orbitals: four have four lobes, and one has two lobes with a ring around the middle.'
        },
        last: true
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
      body: 'An electron has no fixed path. It is found in an orbital, a region whose shape is round for s, two-lobed for p, and four-lobed or ringed for d. Each orbital is a standing wave of the electron.',
      orbitals: {
        types: ['s', 'p', 'd'],
        caption: 'The shapes of s, p and d orbitals.'
      }
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Atoms bond where their orbitals overlap, so the directions the orbitals point in set the shapes of molecules.'
    },
    {
      heading: 'Next',
      body: 'Next: three numbers that pick out each orbital, and how many electrons one orbital can hold.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by direct
   actions, by drag and by two taps. Shots are fired, views set, films and strings put where they go. Nothing here says
   what a plate counts or a ring closes.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const fire = id => [dial(id, 'burst', 3), { run: id }];
const goes = (id, tray) => [put(id, 'slot:track.tile'), put(id, `tray:${tray}`)];

export const SOLUTIONS = [
  [{ predict: 'ball' }],
  [...fire('a'), put('f2', 'slot:a.film')],
  [...fire('b'), put('both', 'slot:ans')],
  [].concat(...RING_STRINGS.map(pm => goes(`s${pm}`, ringFits(pm, RING_CIRCUMFERENCE_PM).fits ? 'closes' : 'smears'))),
  [put('sp1', 'tray:sorb'), put('sp2', 'tray:porb'), put('sp3', 'tray:sorb'), put('sp4', 'tray:porb')],
  [put('ka', 'tray:two'), put('kb', 'tray:four'), put('kc', 'tray:ring'), put('kd', 'tray:four'), put('ke', 'tray:four')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [...fire('a'), put('f1', 'slot:a.film')],
  [...fire('b'), put('part', 'slot:ans')],
  [].concat(...RING_STRINGS.map(pm => goes(`s${pm}`, 'closes'))),
  [put('sp1', 'tray:porb'), put('sp2', 'tray:porb'), put('sp3', 'tray:sorb'), put('sp4', 'tray:porb')],
  [put('ka', 'tray:four'), put('kb', 'tray:four'), put('kc', 'tray:four'), put('kd', 'tray:two'), put('ke', 'tray:four')]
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
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the planners. */
export { plateRead, ringRead, filmRead, trackRead, blurRead, blurAt, catchOf, axisOf, nodePm, shapeOf, FILMS, ringFits, RING_CIRCUMFERENCE_PM, BOHR_PM, SLICE_HALF, EMPTY_SLICE, RING_STRINGS, QUEST_KEY };

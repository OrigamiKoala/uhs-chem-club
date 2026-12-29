/**
 * The second game on the Learn road, and the second on the TABLETOP (plan
 * `bench-tabletop.md`, phase T1). Eight stages in the instrument room under the
 * evaporators: a beam and a detector you place yourself, a handful of particles to
 * pick out, an atom you load with electrons while a charge needle reads it live, a
 * tester you drop a sample into, and trays to sort into. A stage is graded on what is
 * on the table when Commit is pressed.
 *
 * THE ORDER IS THE WHOLE DESIGN. Every stage is a thing the player does with their
 * hands, and the concept arrives immediately afterwards as a reward card, connecting
 * the player's observation to the real chemistry:
 *
 *   1  PREDICT: lay the model of the atom you would bet on (no instrument yet) -> A Model Is a Guess
 *   2  TEST: fire a beam at a foil; detectors keep every hit -> The Nucleus · Mostly Empty Space
 *   3  send specks between charged plates and sort by what bends -> Protons & Neutrons
 *   4  load electrons until the needle rests on zero    -> Electrons & Electrical Neutrality
 *   5  load electrons onto shells                       -> Electron Shells & The Bohr Model
 *   6  test samples and tray them by what they do       -> Valence Electrons & Reactivity
 *   7  tray two specimens of equal weight               -> Atomic Number & Isotopes
 *   8  tray unknown specimens against a reference       -> Three Ways to Differ (isotope, ion, element)
 *
 * (A stage that pulled electrons off Sample A to a needle of +2 repeated the lesson of `q4-ledger` stage 5 and was cut; the word
 * "ion" is now earned by the reward card of the last stage.)
 *   -- debrief: subatomic model summary & preview of the periodic table.
 *
 * WORDS ARE FREE, PHENOMENA ARE DISCOVERED. Real words (proton, neutron, electron,
 * nucleus, shell) are used in play from the moment they help, and stage 3's card names
 * all three particles at once. The one exception is the particles themselves on stage 3,
 * which keep neutral labels (marked, blank) because telling those two apart IS the
 * discovery there; from stage 4 they are proton, neutron and electron outright.
 *
 * THE TABLE (`table/`, `kits/atoms.js`). The beam's counts are `corebench.js` `planBeam`,
 * the needle is protons against electrons on the table, the tester is the kit's model of
 * a ring with a spare or one short. A tray that holds more than it should prints the
 * stencilled `!` lamp. No stage declares an outcome; `SOLUTIONS` and `MISSES` are
 * scripts of the player's own actions, replayed by `verify:table`.
 *
 * WHAT THIS QUEST DOES NOT SAY. The core bench does not talk to the sampler scope's
 * catalogue. The player will finish this site holding a proton count for a dozen specimens
 * and no idea that the scope has been filing by exactly that number since site one. That
 * reveal belongs to `q3-catalogue`.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings. It reports
 * through `ctx` and nothing else.
 */

import { testerRunRect } from '../../table/kits/test-closeup.js';
import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { atomTable, piecesIn, needleReading, behaviourOf } from '../../table/kits/atoms.js';

export const meta = { stageCount: 7 };

/**
 * When each withheld word is earned.
 *
 * `introducedAt` is the stage whose REWARD CARD first names the term. That card may use it;
 * play copy may use it from the NEXT stage on. `verify:learn` reads this table; nothing
 * here is player-facing.
 */
export const VOCABULARY = [
  { term: /\bnucle(us|i|ar)\b/i, introducedAt: 2 },
  { term: /\bprotons?\b/i, introducedAt: 3 },
  { term: /\bneutrons?\b/i, introducedAt: 3 },
  { term: /\belectrons?\b/i, introducedAt: 4 },
  { term: /\bshells?\b/i, introducedAt: 5 },
  { term: /\bvalence\b/i, introducedAt: 6 },
  { term: /\batomic numbers?\b/i, introducedAt: 7 }
];

const SPEAKER = 'Vess';

/** The key the player's guess is kept under (`engine/predict.js`), and what each model card is called in the prompt. */
const QUEST_KEY = 'unit01/q2-core';
const MODEL_LABEL = { solid: 'Solid ball', even: 'Mass spread thinly through it', core: 'Small heavy center, mostly empty' };

/**
 * The legend lines. The keys of this table are pieces dragged and two keys pressed ("Fire Beam",
 * "Run Tester"), and a key whose label says what it does owes nothing. Kept so the quest
 * contract (`toolNoteFor`) holds.
 */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE PARTS
   Three sorts of thing a needle can be put on. The codes are the instrument's own, the
   readings are real, and none of them is named until stage 2's card names them. The sealed
   bench's boss (`boss-hopper`) reads this table for its probe.
   ------------------------------------------------------------------ */
export const PARTS = {
  marked: {
    code: '+ PARTICLE', mass: 1.0, charge: 1,
    note: 'Heavy, and it deflects the charge meter up every time.'
  },
  blank: {
    code: 'NEUTRAL PARTICLE', mass: 1.0, charge: 0,
    note: 'Same size and mass as a + particle, but the charge meter does not move for it at all.'
  },
  light: {
    code: 'OUTER PARTICLE', mass: 0.0005, charge: -1,
    note: 'Almost no mass, and it deflects the charge meter opposite to a + particle.'
  },
  core: {
    code: 'DENSE CENTER', mass: null, charge: null,
    note: 'The whole center at once, packed too tight to separate from here.'
  },
  whole: {
    code: 'WHOLE ATOM', mass: null, charge: null,
    note: 'The whole atom, edge to edge. Almost all of that width is empty.'
  }
};

export { behaviourOf };

/* ------------------------------------------------------------------
   THE TABLES
   One layout (120 x 64 units): the work along the top, the trays and the needle in the
   middle, the scratch corner bottom left.
   ------------------------------------------------------------------ */

const fit = (w, h) => ({ bounds: { w, h }, recorder: { at: { x: w - 0.5, y: h - 0.5 }, size: { w: 1, h: 1 } } });

const NAMES = { proton: 'Proton', neutron: 'Neutron', electron: 'Electron' };
const SPECK = { proton: 'Particle', neutron: 'Particle', electron: 'Outer' };

/** The six particles of stage 3, in the order they lie: the charge each carries (+1 or none). */
const SPECK_ORDER = [1, 0, 0, 1, 0, 1];

const part = (id, kind, x, y, named = true, zone = null, props = null) => ({
  id, kind, label: (named ? NAMES : SPECK)[kind], at: { x, y }, ...(zone ? { zone } : {}), ...(props ? { props } : {})
});

/** `n` electrons ids `${prefix}1..n` stacked into a zone (the zone lays them out). */
const electrons = (prefix, n, zone, from = 1) =>
  Array.from({ length: n }, (_, i) => part(`${prefix}${from + i}`, 'electron', 0, 0, true, zone));

const trayAt = (id, label, x, y, w, h, cap) => ({ id, label, at: { x, y }, size: { w, h }, ...(cap != null ? { cap } : {}) });
/** A round place round a fixed middle: pieces dropped in it snap onto these rings, closest in first. */
const orbitAt = (id, x, y, w, h, rings, radii) => ({ ...trayAt(id, '', x, y, w, h), orbit: { rings, radii } });
/** An individual shell orbit tray: concentric ring round a middle. */
const shellOrbit = (id, x, y, radius, cap, ringIndex) => ({
  ...trayAt(id, '', x, y, radius * 2, radius * 2, cap),
  orbit: { rings: [cap], radii: [radius], ringIndex }
});
/** A tray for specimens: wide pieces, so a wider pitch and a deeper tray. */
const specimenTray = (id, label, x, y = 38, w = 38, h = 20) => ({ id, label, at: { x, y }, size: { w, h }, cell: 19 });

const specimen = (id, label, x, y, props) => ({ id, kind: 'specimen', label, at: { x, y }, props });
const nucleus = (id, label, x, y, p, n) => ({ id, kind: 'nucleus', label, at: { x, y }, fixed: true, props: { p, n } });

/** The shell trays of an atom with a nucleus at the top left: one per shell, closest in first. */
const SHELLS = [
  trayAt('sh1', 'Shell 1', 14, 46, 20, 16, 2),
  trayAt('sh2', 'Shell 2', 48, 46, 40, 20, 8),
  trayAt('sh3', 'Shell 3', 98, 54, 40, 20, 8)
];
const SOURCE_TRAY = (label, n) => trayAt('src', label, 98, 24, 40, 30, n);

const needleFixture = (zones, nuc, at, range, size = { w: 40, h: 16 }) => ({
  id: 'needle', kind: 'needle', label: 'Charge', at, size, noRun: true, props: { zones, nucleus: nuc, range }
});

const inZone = (t, zone, kind) => piecesIn(t, zone, kind).length;
const placedOn = (t, zones) => zones.reduce((n, z) => n + inZone(t, z, 'electron'), 0);

/** The beam's three detectors (fixed pieces), with the angle each one sits at from the beam's line. */
const BEAM_DETECTORS = { detAhead: 0, detSide: 35, detBack: 180 };

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    title: 'What Is Inside?',
    // A PREDICT STAGE: the instrument is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Probing Inside an Atom',
          body: 'Breaking chemical bonds never splits an atom, so we cannot look inside with that tool. Instead, scientists fire fast particles through a very thin metal foil to see what lies inside.'
        },
        {
          title: 'Three Competing Models',
          body: 'A fast particle that hits something heavy bounces back, while one that meets empty space passes straight through. Pick the picture of the atom that matches what you expect.'
        }
      ],
      body: 'To find out what is inside an atom, fast particles are fired at a very thin metal foil. A particle that meets something heavy is turned back, while one that meets empty space goes straight on.'
    },
    prompt: 'Predict: Which picture of the atom do you expect the experiment to support?',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...fit(82, 50),
      pieces: [
        // The wrong model most players arrive with is a soft atom with its + spread evenly through it, so it is a card.
        { id: 'solid', kind: 'model', label: 'Solid ball', at: { x: 15, y: 12 }, props: { model: 'solid' } },
        { id: 'even', kind: 'model', label: 'Mass spread thinly through it', at: { x: 41, y: 12 }, props: { model: 'spread' } },
        { id: 'core', kind: 'model', label: 'Small heavy center, mostly empty', at: { x: 67, y: 12 }, props: { model: 'core' } }
      ],
      zones: {
        slots: [{ id: 'model', label: 'My prediction', at: { x: 41, y: 34 }, size: { w: 34, h: 18 } }]
      }
    }),
    hints: [
      'A solid ball stops particles that strike it, while empty space lets them pass straight through.',
      'Compare how mass spread evenly through an atom would deflect a fast particle compared with a dense lump.',
      'Pick the model whose particle path makes the most sense before we fire the beam.'
    ],
    check(state) {
      const model = piecesIn(state.table, 'slot:model')[0];
      if (!model) return { ok: false, notYet: true, msg: 'Choose a model card first.' };
      return { ok: true };
    },
    onClear(state) {
      const model = piecesIn(state.table, 'slot:model')[0];
      if (model) remember(QUEST_KEY, model.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'A Model Is a Guess',
      body: 'Each picture predicts where the particles go. Next, fire the beam and count.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'Fire Through It',
    // The guess comes back here, locked in: it is the first thing the player reads about the test.
    get prompt() {
      const guess = recall(QUEST_KEY);
      return guess && MODEL_LABEL[guess]
        ? `You predicted "${MODEL_LABEL[guess]}": which picture fits where the particles went?`
        : 'Which picture of the atom fits where the particles went?';
    },
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...fit(104, 58),
      pieces: [
        // Three detectors, one at every angle the beam is read at: nothing to carry about the table.
        { id: 'detBack', kind: 'detector', label: 'Back', at: { x: 27, y: 31 }, fixed: true },
        { id: 'detSide', kind: 'detector', label: 'Side', at: { x: 61, y: 10 }, fixed: true },
        { id: 'detAhead', kind: 'detector', label: 'Ahead', at: { x: 63, y: 24 }, fixed: true },
        { id: 'solid', kind: 'model', label: 'Solid ball', at: { x: 14, y: 49 }, props: { model: 'solid' } },
        { id: 'even', kind: 'model', label: 'Mass spread thinly through it', at: { x: 37, y: 49 }, props: { model: 'spread' } },
        { id: 'core', kind: 'model', label: 'Small heavy center, mostly empty', at: { x: 60, y: 49 }, props: { model: 'core' } }
      ],
      zones: {
        slots: [{ id: 'model', label: 'Fits the particles', at: { x: 88, y: 34 }, size: { w: 28, h: 24 } }]
      },
      fixtures: [{
        id: 'beam', kind: 'beam', label: 'Beam and foil', runLabel: 'Fire Beam', at: { x: 37, y: 21 }, size: { w: 68, h: 36 },
        props: { specimen: 'a', detectors: BEAM_DETECTORS, quiet: true, source: { x: 9, y: 21 }, foil: { x: 45, y: 21 } }
      }]
    }),
    hints: [
      'Press "Fire Beam" more than once.',
      'Compare the Ahead and Side counts with the Back count.',
      'Ask which picture lets almost every particle pass straight through yet sends a rare one straight back.'
    ],
    check(state) {
      const t = state.table;
      const model = piecesIn(t, 'slot:model')[0];
      if (!model) return { ok: false, notYet: true, msg: 'Choose a model card first.' };
      if (model.id === 'core') return { ok: true };
      if (model.id === 'solid') return { ok: false, msg: 'A solid atom would have stopped the particles. Most of them went straight through.' };
      return { ok: false, msg: 'Mass spread thinly would have nudged particles slightly and sent none straight back. One came straight back.' };
    },
    // The verdict on the guess opens the card; the card never says the guess was wrong in a way that costs anything.
    get reward() {
      const guess = recall(QUEST_KEY);
      const verdict = !guess || !MODEL_LABEL[guess] ? '' : guess === 'core'
        ? 'You predicted this one. '
        : 'Your prediction differed, which is how a model improves. ';
      return {
        log: 'Per 40 particles: most through, 2 turned aside, 1 straight back.',
        title: 'The Nucleus',
        body: `${verdict}Nearly every particle went straight through a mostly empty atom, while the few that came back met a small, heavy center called the nucleus.`,
        model: { type: 'rutherford-beam', caption: 'Most particles pass straight through the empty space; the few that pass close to the tiny, dense nucleus are turned aside, and one aimed straight at it is sent back.' }
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    title: 'What the Nucleus Holds',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Inside the Nucleus',
          see: 'plates-bend',
          body: 'The beam showed a tiny, heavy nucleus at the center of every atom. Here are six identical-looking particles taken out of a nucleus.'
        },
        {
          title: 'Testing for Electric Charge',
          body: 'Electric charge comes in two kinds, positive ($+$) and negative ($-$). Between charged plates, a positive particle curves toward the $-$ plate, while an uncharged particle goes straight.'
        }
      ],
      body: 'Electric charge comes in two kinds, positive ($+$) and negative ($-$). Between charged plates, a positive particle curves toward the $-$ plate, while an uncharged particle goes straight.'
    },
    prompt: 'Which of these nuclear particles carry a positive charge, and which carry no charge?',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...fit(106, 64),
      pieces: SPECK_ORDER.map((charge, i) => ({ id: `sp${i + 1}`, kind: 'speck', label: 'Particle', at: { x: 13 + i * 16, y: 6 }, props: { charge } })),
      zones: {
        trays: [
          trayAt('bed', 'Bed', 53, 27.5, 56, 7.5),
          trayAt('bends', 'Positive (+)', 27, 55, 48, 14),
          trayAt('straight', 'No charge (0)', 79, 55, 48, 14)
        ]
      },
      fixtures: [{
        id: 'field', kind: 'field', label: 'Charged plates', runLabel: 'Switch On', at: { x: 53, y: 26 }, size: { w: 94, h: 28 },
        props: { backdrop: true, bed: 'tray:bed' }
      }]
    }),
    hints: [
      'Put the particles on the Bed, press "Switch On", then sort them into the trays.',
      'Watch which particles curve toward the $-$ plate and which travel straight across.',
      'Only charged particles feel a pull between the plates, so compare each particle\'s path with the plate signs.'
    ],
    check(state) {
      const t = state.table;
      const specks = Object.values(t.pieces).filter(p => p.kind === 'speck');
      if (specks.some(p => !p.props.deflect)) return { ok: false, notYet: true, msg: 'A particle has not been through the plates yet.' };
      const where = id => (t.pieces[id].zone || '').replace('tray:', '');
      if (specks.some(p => !['bends', 'straight'].includes(where(p.id)))) return { ok: false, notYet: true, msg: 'Every particle needs a tray.' };
      if (specks.some(p => p.props.deflect === 'straight' && where(p.id) === 'bends')) return { ok: false, msg: 'The "Positive (+)" tray holds a particle that went straight.' };
      if (specks.some(p => p.props.deflect === 'bent' && where(p.id) === 'straight')) return { ok: false, msg: 'The "No charge (0)" tray holds a particle that bent.' };
      return { ok: true };
    },
    reward: {
      log: 'Three particles bent, three went straight.',
      model: { type: 'charge-plates', caption: 'A positive proton curves toward the negative plate; an uncharged neutron flies straight through.' },
      title: 'Protons and Neutrons',
      body: 'The positive ($+1$) particles that curved toward the $-$ plate are protons. The uncharged ($0$) particles that went straight are neutrons.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    title: 'The Charge Balance',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Balancing a Positive Nucleus',
          body: 'The nucleus holds positive protons ($+1$) and uncharged neutrons ($0$), so every nucleus is positive. Yet ordinary matter is electrically neutral (zero overall charge), so negative particles must cancel those protons.'
        },
        {
          title: 'Electrons and the Charge Meter',
          body: 'Those negative particles are electrons, sitting outside the nucleus with a charge of $-1$ and almost no mass. The charge meter adds up $+1$ for each proton and $-1$ for each electron.'
        }
      ],
      body: 'Around the positive nucleus are electrons, each with a charge of $-1$ and almost no mass. The charge meter adds up every charge on the atom.'
    },
    prompt: 'Place electrons on Sample D until the atom is electrically neutral.',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...fit(108, 62),
      // Sample D stands on the right, the electrons wait along the top, and the charge meter reads on the left.
      pieces: [
        nucleus('nuc', 'SAMPLE D', 76, 39, 8, 8),
        ...electrons('e', 10, 'tray:src')
      ],
      zones: {
        trays: [
          trayAt('src', 'Electrons', 54, 10.5, 102, 11, 10),
          orbitAt('atom', 76, 39, 42, 42, [2, 8], [12, 17])
        ]
      },
      fixtures: [needleFixture(['tray:atom'], 'nuc', { x: 24, y: 39 }, 10, { w: 40, h: 26 })]
    }),
    hints: [
      'Drag electrons from the tray onto Sample D and watch the charge meter.',
      'Each electron adds $-1$, and a neutral atom has a total charge of zero.',
      'Match the $-1$ charges of the electrons to the $+1$ charges of the protons in the nucleus.'
    ],
    check(state) {
      const placed = inZone(state.table, 'tray:atom', 'electron');
      if (placed === 0) return { ok: false, notYet: true, msg: 'Drag electrons from the tray onto Sample D first.' };
      const q = needleReading(state.table, 'needle');
      if (q === 0) return { ok: true };
      if (q > 0) return { ok: false, msg: `The charge meter still reads +${q}, because 8 protons outweigh ${placed} electron${placed === 1 ? '' : 's'}.` };
      return { ok: false, msg: `The charge meter reads ${q}, because ${placed} electrons outweigh 8 protons.` };
    },
    reward: {
      log: 'Sample D carries 8 electrons.',
      title: 'Neutral Atoms Balance',
      body: 'Eight electrons cancel eight protons. A neutral atom has equal numbers of each.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    title: 'Where the Electrons Sit',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Layers Around the Nucleus',
          see: 'shells-fill',
          body: 'You balanced Sample D\'s charge with electrons outside the nucleus. Electrons sit in shells, layers around the nucleus at set distances.'
        },
        {
          title: 'Compare Three Open Samples',
          body: 'Samples A, B, and C show how three other atoms arrange their electrons. Look at how many fit in each inner shell before the next shell begins.'
        }
      ],
      body: 'Electrons sit in shells, layers around the nucleus at set distances. Samples A, B, and C show how three other atoms fill theirs.'
    },
    prompt: 'How are the 11 electrons of Sample D arranged in its shells?',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...fit(118, 66),
      pieces: [
        nucleus('nuc', 'SAMPLE D', 59, 41, 11, 12),
        { ...specimen('r1', 'SAMPLE A', 16, 29, { p: 2, n: 2, rings: [2], maxRings: 3 }), fixed: true },
        { ...specimen('r2', 'SAMPLE B', 16, 51, { p: 10, n: 10, rings: [2, 8], maxRings: 3 }), fixed: true },
        { ...specimen('r3', 'SAMPLE C', 102, 40, { p: 13, n: 14, rings: [2, 8, 3], maxRings: 3 }), fixed: true },
        ...electrons('e', 11, 'tray:src')
      ],
      zones: {
        trays: [
          trayAt('src', 'Electrons', 59, 10.5, 112, 11, 11),
          shellOrbit('sh1', 59, 41, 12, 2, 0),
          shellOrbit('sh2', 59, 41, 17, 8, 1),
          shellOrbit('sh3', 59, 41, 22, 8, 2)
        ]
      }
    }),
    hints: [
      'Drag electrons from the tray onto the shells around Sample D.',
      'Compare the first and second shells of Samples A, B, and C.',
      'Find what the open samples have in common in their inner shells before any electron sits further out.'
    ],
    check(state) {
      const t = state.table;
      const rings = ['tray:sh1', 'tray:sh2', 'tray:sh3'].map(z => inZone(t, z, 'electron'));
      const placed = rings.reduce((n, r) => n + r, 0);
      if (placed !== 11) {
        return { ok: false, notYet: true, msg: `${placed} of the 11 electrons are on a shell. Drag the rest from the tray.` };
      }
      if (rings[0] > 2) {
        return { ok: false, msg: 'The first shell holds more than the first shell of any open sample.' };
      }
      if (rings[1] > 8) {
        return { ok: false, msg: 'The second shell holds more than the second shell of any open sample.' };
      }
      if (rings[0] < 2 || (rings[2] > 0 && rings[1] < 8)) {
        return { ok: false, msg: 'A shell further out has electrons while a closer one still has an open slot, which no open sample shows.' };
      }
      return { ok: true };
    },
    reward: {
      log: 'Sample D loaded 2 / 8 / 1.',
      model: { type: 'shell-fill', shells: [2, 8, 1], caption: 'A sodium atom: 11 electrons added in succession onto shells of 2, 8 and 1.' },
      title: 'Electron Shells',
      body: 'The first shell holds 2 and the next two hold 8 each, for the first 18 elements. A shell fills before the next begins, so 11 electrons sit 2, 8, 1.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    title: 'The Outer Shell Decides',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Valence Electrons',
          see: 'electron-transfer',
          body: 'Electrons in the outermost shell are valence electrons. They sit farthest from the nucleus and inner electrons partly cancel the nucleus\'s pull on them, so they take part in chemical reactions (changes when atoms meet).'
        },
        {
          title: 'The Electron Transfer Test',
          body: 'The electron transfer test holds a sample beside a partner atom and shows whether an outer electron leaves the sample, joins it, or neither. Test the samples and sort all five.'
        }
      ],
      body: 'Electrons in the outermost shell are valence electrons. The electron transfer test shows whether an outer electron leaves the sample, joins it, or neither.'
    },
    prompt: 'Test the samples and sort all five by what happens to their outer shell.',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...fit(120, 62),
      pieces: [
        specimen('s1', 'SAMPLE A', 14, 10, { p: 3, n: 4, rings: [2, 1] }),
        specimen('s2', 'SAMPLE B', 37, 10, { p: 17, n: 18, rings: [2, 8, 7] }),
        specimen('s3', 'SAMPLE C', 60, 10, { p: 10, n: 10, rings: [2, 8] }),
        specimen('s4', 'SAMPLE D', 83, 10, { p: 19, n: 20, rings: [2, 8, 8, 1] }),
        specimen('s5', 'SAMPLE E', 106, 10, { p: 9, n: 10, rings: [2, 7] })
      ],
      zones: {
        slots: [{ id: 'tester', label: 'Test slot', at: { x: 12, y: 51 } }],
        trays: [
          { ...specimenTray('gives', 'Loses an electron', 21, 31, 37, 16), cell: 17 },
          { ...specimenTray('takes', 'Gains an electron', 60, 31, 37, 16), cell: 17 },
          { ...specimenTray('inert', 'No change', 99, 31, 37, 16), cell: 17 }
        ]
      },
      fixtures: [{
        id: 'tester', kind: 'tester', label: 'Electron transfer test', runLabel: 'Run Test', at: { x: 69.5, y: 51 }, size: { w: 91, h: 20 },
        props: { slot: 'tester', runRect: testerRunRect(91, 20) }
      }]
    }),
    hints: [
      'Drop each sample into the electron transfer test slot and press "Run Test".',
      'Compare how many valence electrons are in the outer shell of each sample that loses, gains, or stays unchanged.',
      'Sort every sample into the tray that matches what happened in the test.'
    ],
    check(state) {
      const t = state.table;
      const where = id => (t.pieces[id].zone || '').replace('tray:', '');
      const want = { s1: 'gives', s2: 'takes', s3: 'inert', s4: 'gives', s5: 'takes' };
      const names = { s1: 'Sample A', s2: 'Sample B', s3: 'Sample C', s4: 'Sample D', s5: 'Sample E' };
      const idsAll = Object.keys(want);
      const missing = idsAll.filter(id => !['gives', 'takes', 'inert'].includes(where(id)));
      if (missing.length) {
        return { ok: false, notYet: true, msg: `${missing.length === 5 ? 'All five samples need a tray' : `${names[missing[0]]} still needs a tray`}.` };
      }
      const wrong = idsAll.find(id => where(id) !== want[id]);
      if (wrong) {
        return { ok: false, msg: `${names[wrong]} does not match what the electron transfer test shows for its outer shell.` };
      }
      return { ok: true };
    },
    reward: {
      log: 'Samples sorted by valence electrons.',
      title: 'Valence Electrons',
      body: 'One valence electron is weakly held and leaves easily, while a shell one electron short attracts one more. Full outer shells stay unchanged, for these light elements.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    title: 'Which Are the Same Element?',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'What Sets the Element?',
          body: 'Earlier we weighed atoms to tell elements apart, but two samples here share the same total of 13 protons and neutrons. Something more basic must decide which element an atom is.'
        },
        {
          title: 'Atomic Number',
          body: 'The number of protons in the nucleus is the atomic number. It alone decides which element an atom is, even when the neutron count changes.'
        }
      ],
      body: 'The number of protons in the nucleus is the atomic number. It alone decides which element an atom is.'
    },
    prompt: 'Which samples are the same element as Sample A?',
    widget: { type: 'table', label: 'The bench' },
    table: atomTable({
      ...fit(104, 56),
      pieces: [
        { ...specimen('sa', 'SAMPLE A', 12, 11, { p: 6, n: 6, rings: [2, 4], counts: true }), fixed: true },
        specimen('sb', 'SAMPLE B', 32, 11, { p: 6, n: 7, rings: [2, 4], counts: true }),
        specimen('sc', 'SAMPLE C', 52, 11, { p: 7, n: 6, rings: [2, 5], counts: true }),
        // The same total as Sample C, and a different element: mass cannot sort these.
        specimen('sd', 'SAMPLE D', 72, 11, { p: 5, n: 8, rings: [2, 3], counts: true }),
        // Heavier than Sample A and still its element.
        specimen('se', 'SAMPLE E', 92, 11, { p: 6, n: 8, rings: [2, 4], counts: true })
      ],
      zones: {
        trays: [
          specimenTray('same', 'Same element as Sample A', 27, 40, 48, 26),
          specimenTray('other', 'A different element', 77, 40, 48, 26)
        ]
      }
    }),
    hints: [
      'Compare each sample\'s particle counts with Sample A.',
      'Check whether proton count or total particle count separates the samples.',
      'Only one count decides the element, because neutrons can vary without changing it.'
    ],
    check(state) {
      const t = state.table;
      const where = id => (t.pieces[id].zone || '').replace('tray:', '');
      const want = { sb: 'same', sc: 'other', sd: 'other', se: 'same' };
      const names = { sb: 'Sample B', sc: 'Sample C', sd: 'Sample D', se: 'Sample E' };
      if (Object.keys(want).some(id => !['same', 'other'].includes(where(id)))) return { ok: false, notYet: true, msg: 'All four samples need a tray.' };
      const wrong = Object.keys(want).filter(id => where(id) !== want[id]);
      if (wrong.length) {
        return { ok: false, msg: `${names[wrong[0]]}'s proton count does not match its tray${wrong.length > 1 ? ', and neither does another sample\'s' : ''}.` };
      }
      return { ok: true };
    },
    reward: {
      log: 'Samples B and E match Sample A. Samples C and D do not.',
      title: 'Atomic Number',
      last: true,
      body: 'The samples with Sample A\'s atomic number are the same element, even with more or fewer neutrons.'
    }
  }
];

/* ------------------------------------------------------------------
   THE DEBRIEF
   Three short cards: what the player found, the model it adds up to, and
   what the next bench is about.
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: 'Vess',
  sections: [
    {
      heading: 'What You Found',
      body: 'An atom is mostly empty space with a nucleus at the center. The nucleus holds protons and neutrons, and electrons sit outside it in shells.'
    },
    {
      heading: 'Subatomic Particles',
      body: 'Protons (+1) determine the element. Neutrons (0) add mass. Electrons (-1) balance charge, and outer-shell electrons govern chemical reactivity.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const to = (piece, target) => ({ place: { piece, to: target } });
const run = id => ({ run: id });

/** Every electron id in `ids` into a zone. */
const moveAll = (ids, zone) => ids.map(id => to(id, zone));
const ids = (prefix, from, upto) => Array.from({ length: upto - from + 1 }, (_, i) => `${prefix}${from + i}`);

/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [to('core', 'slot:model')],
  [run('beam'), to('core', 'slot:model')],
  [...SPECK_ORDER.map((c, i) => to(`sp${i + 1}`, 'tray:bed')), run('field'), ...SPECK_ORDER.map((c, i) => to(`sp${i + 1}`, c ? 'tray:bends' : 'tray:straight'))],
  moveAll(ids('e', 1, 8), 'tray:atom'),
  [...moveAll(ids('e', 1, 2), 'tray:sh1'), ...moveAll(ids('e', 3, 10), 'tray:sh2'), to('e11', 'tray:sh3')],
  [
    to('s1', 'slot:tester'), run('tester'), to('s1', 'tray:gives'),
    to('s2', 'slot:tester'), run('tester'), to('s2', 'tray:takes'),
    to('s3', 'slot:tester'), run('tester'), to('s3', 'tray:inert'),
    to('s4', 'tray:gives'), to('s5', 'tray:takes')
  ],
  [to('sb', 'tray:same'), to('sc', 'tray:other'), to('sd', 'tray:other'), to('se', 'tray:same')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [run('beam'), to('even', 'slot:model')],
  [...SPECK_ORDER.map((c, i) => to(`sp${i + 1}`, 'tray:bed')), run('field'), ...SPECK_ORDER.map((c, i) => to(`sp${i + 1}`, 'tray:bends'))],
  moveAll(ids('e', 1, 5), 'tray:atom'),
  [...moveAll(ids('e', 1, 3), 'tray:sh1'), ...moveAll(ids('e', 4, 11), 'tray:sh2')],
  [to('s1', 'tray:gives'), to('s2', 'tray:takes'), to('s3', 'tray:inert'), to('s4', 'tray:inert'), to('s5', 'tray:takes')],
  [to('sb', 'tray:other'), to('sc', 'tray:other'), to('sd', 'tray:other'), to('se', 'tray:same')]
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

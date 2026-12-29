/**
 * q2-lattice.js — Ligar, bench two: STONE AND WIRE.
 *
 * The second bench on the world and its second TABLETOP (plan `bench-tabletop.md`, phase T3a). Bench one settled what a bond IS;
 * this one asks what a block of each kind actually DOES, because that is the only reason a bond type matters to anybody holding a
 * piece of salvage. The table is the ore drift's: blocks on the ledge, a hotplate that takes a block on its plate, a pair of leads
 * that clip across a block and light a lamp while a current passes, and a grid to build ions into.
 *
 * THE CLICK (2026-10-23 rollout). Almost everyone believes that salt, being made of charged particles, lets a current through. So the
 * quest opens on a prediction about a cold block of salt (the wrong idea is a card), and the next bench clips the leads on four
 * blocks, cold and molten: the salt stays dark until it is molten, the copper lights cold, and two more blocks never light. Only
 * then is the word "conduct" given, and the lattice is built by hand to show why the ions cannot move.
 *
 *   1  PREDICT: does a cold block of salt light the lamp?                   (no instrument; the wrong idea is a card)
 *   2  clip the leads on four blocks, cold and molten, and tray them        -> a current needs charged particles free to move
 *   3  heat the four blocks and rail them by melting point                  -> the four kinds of solid
 *   4  slide a layer of a built salt crystal and say what it does           -> why an ionic lattice is brittle
 *   5  find the one sealed block that holds at 900 degrees and passes none  -> a covalent network solid
 *   6  hammer a metal and two alloys                                        -> alloys are harder
 *   7  sort three alloys by where the added atoms sit                       -> substitutional and interstitial
 *   8  rail four new blocks by melting point from their pictures alone      -> structure predicts melting point
 *
 * Teaching pass 2026-11-12: "Alloys on the Hotplate" and "Do Alloys Conduct" (a third and fourth alloy stage, each a ranking of a
 * reading) were cut; the salt crystal of stage 4 stands built; stage 7 sorts the alloy blocks themselves, not name cards. The
 * pre-pass file is `archive/2026-11-11/ligar/q2-lattice.before.js`.
 *
 * THE TABLE (`table/`, `kits/bonds.js`). Nothing here is a switch with an outcome behind it. A block is MOLTEN exactly while it
 * stands on the hotplate at or past its melting point, so the temperature it gives way at is found by turning the dial and taking
 * the block off cools it; the leads' lamp is `conductionOf` for the block as it is right now. `SOLUTIONS` and `MISSES` are scripts
 * of the player's own actions, replayed by `verify:table` by drag and by two taps.
 *
 * `q1-joins` earned bond, ionic and covalent, so those are plain words here. What this quest has to earn is on `VOCABULARY`.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { applyNotes } from '../../table/notes.js';
import { createTable } from '../../table/model.js';
import { conductionOf } from '../../engine/joinbench.js';
import {
  bondsTable, slabPiece, hotplate, declOf, gridRead, piecesIn, guessCard, strikeOf
} from '../../table/kits/bonds.js';
import { predictStage, testPrompt, verdictLine } from './_ligar.js';

export const meta = { stageCount: 8 };

/**
 * When each withheld word is earned. Specific terms first: the schedule is
 * searched in order and the first match decides when a word becomes sayable.
 */
export const VOCABULARY = [
  { term: /\bsubstitutional\b/i, introducedAt: 8 },
  { term: /\binterstitial\b/i, introducedAt: 8 },
  { term: /\balloys?\b/i, introducedAt: 7 },
  { term: /\bmelting points?\b/i, introducedAt: 3 },
  { term: /\blattices?\b/i, introducedAt: 5 },
  { term: /\bbrittle\b/i, introducedAt: 5 },
  { term: /\bconduct\w*\b/i, introducedAt: 2 }
];

export const BUILDS_ON = ['unit03/q1-joins'];

/** The key the player's guess is kept under (`engine/predict.js`), and the cards it is chosen from. */
const SPEAKER = 'Vess';
const QUEST_KEY = 'unit03/q2-lattice';
const GUESSES = [
  ['lights', 'the lamp lights on the cold salt', ['The lamp lights', 'Salt has', 'charged particles']],
  ['dark', 'the lamp stays dark on the cold salt', ['The lamp stays dark', 'but would light if', 'the salt melted']],
  ['never', 'the lamp never lights on salt, cold or molten', ['The lamp never lights', 'on salt, cold', 'or molten']]
];

/**
 * The legend lines. A key whose label says what it does owes nothing, and this bench's tools are pieces you
 * lay on a block (a hammer, a pair of leads) and one key ("Slide a Layer"): every one says what it does.
 */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE BLOCKS
   `melt` is the one thing the bench is simply told, because a temperature is a measurement; everything
   else a block does is derived from its build (`bonds.js`, `joinbench.js` `planSlab`).
   ------------------------------------------------------------------ */

const SALT = { build: 'grid', melt: 801, tint: 'bone' };
const VENT = { build: 'clusters', melt: 115, tint: 'sand', cluster: 3, groups: 8 };
const ARCH = { build: 'web', melt: 1710, tint: 'iron' };
const COPPER = { build: 'metallic', melt: 1085, tint: 'rust' };
// The alloy blocks of stages 6 and 7 (`joinbench.js` `planSlab`): one kind of atom in rows, with a few atoms of another kind mixed in.
const BRASS = { build: 'metallic', alloy: 'sub', melt: 930, tint: 'rust' };
const IRON = { build: 'metallic', melt: 1538, tint: 'pale' };
const STEEL = { build: 'metallic', alloy: 'int', melt: 1450, tint: 'pale' };
const BRONZE = { build: 'metallic', alloy: 'sub', melt: 950, tint: 'rust' };
const sealed = (d, melt) => ({ ...d, melt, sealed: true });

/* ------------------------------------------------------------------
   THE TABLES
   One layout, so the furniture is always where the hand expects it (150 x 72 units): the hotplate across
   the top left, the blocks along y 44, the tools along y 61, and whatever a stage files things into down the right.
   ------------------------------------------------------------------ */

const PLATE_AT = { x: 42, y: 20 };
const PLATE_Y = 27;            // a block's middle when it lies on the plate
const bench2x2 = (i, x0 = 18, dx = 26, y0 = 49, dy = 17) => ({ x: x0 + (i % 2) * dx, y: y0 + Math.floor(i / 2) * dy });
const toolAt = (id, label, at) => ({ id, kind: id, label, at });
const leads = at => toolAt('leads', 'Leads', at);
const plate = (max, at = PLATE_AT, { w = 80, h = 34 } = {}) => hotplate('hp', at, { max, w, h });
const tray = (id, label, y, { x = 107, w = 46, h = 18 } = {}) => ({ id, label, at: { x, y }, size: { w, h }, cell: 22 });
const heat = value => ({ setDial: { fixture: 'hp', dial: 'heat', value } });

/** The twelve ions of stage 5: six sodium ions and six chlorine ions in two rows, and a 4 x 3 grid of cells. */
const CELLS = Array.from({ length: 3 }, (_, r) => Array.from({ length: 4 }, (_, c) => `g${r}${c}`));
const GRID_SLOTS = CELLS.flatMap((row, r) => row.map((id, c) => ({ id, label: '', at: { x: 22 + c * 14, y: 11 + r * 14 }, size: { w: 13.4, h: 13.4 } })));
/** The crystal stands built (teaching pass 2026-11-12: placing twelve ions by hand came before the idea and taught nothing): a sodium ion where row + column is even. */
const IONS = (() => {
  let na = 0;
  let cl = 0;
  return GRID_SLOTS.map((slot, k) => {
    const plus = (Math.floor(k / 4) + (k % 4)) % 2 === 0;
    return { id: plus ? `na${++na}` : `cl${++cl}`, kind: 'ion', label: plus ? 'Na' : 'Cl', at: slot.at, fixed: true, zone: `slot:${slot.id}`, props: { el: plus ? 'Na' : 'Cl', charge: plus ? 1 : -1, disk: true } };
  });
})();
/** What the slid crystal does: the cards of stage 5 and the slot one is laid in. */
const SLIDE_CARDS = [
  guessCard('hold', 'it holds together as before', ['It holds together', 'as before'], { x: 16, y: 14 }),
  guessCard('bend', 'it bends and stays in one piece', ['It bends and stays', 'in one piece'], { x: 43, y: 14 }),
  guessCard('split', 'it splits along the layer', ['It splits along', 'the layer'], { x: 70, y: 14 })
];
const SLIDE_SLOT = { id: 'guess', label: 'What happens', at: { x: 43, y: 38 }, size: { w: 30, h: 18 } };

/** The block standing in a tray, as pieces. */
const trayOf = (t, id) => piecesIn(t, `tray:${id}`, 'slab');
/** Which way a block carries a current, from its build alone: cold and molten, only molten, or never. */
const carries = d => (conductionOf(d, false) ? 'both' : conductionOf(d, true) ? 'molten' : 'never');

const UNTRAYED = 'Sort every block into a tray before you submit.';
const name = p => p.label.toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase());

/* ------------------------------------------------------------------
   THE FIVE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  predictStage({
    key: QUEST_KEY,
    title: 'Salt and the Lamp',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From Bonds to Solids',
          body: 'On the last bench, we saw how pairs of atoms form ionic or covalent bonds. When billions of bonded particles pack together, they build solid materials.'
        },
        {
          title: 'Electric Current',
          body: 'An electric current flows only when charged particles are free to move. Table salt ($\\ce{NaCl}$, sodium $\\ce{Na}$ and chlorine $\\ce{Cl}$) is packed with positive $\\ce{Na+}$ and negative $\\ce{Cl-}$ ions; molten means melted into a liquid.'
        }
      ],
      body: 'An electric current flows only when charged particles are free to move. Table salt ($\\ce{NaCl}$) is made of positive $\\ce{Na+}$ and negative $\\ce{Cl-}$ ions packed into a solid.'
    },
    prompt: 'Predict: If you wire a cold block of salt to a lamp, does the lamp light up?',
    cards: GUESSES,
    preview: 'salt-lamp',
    hints: [
      'A lamp lights only when charged particles can move from one wire to the other.',
      'Salt contains charged ions, so ask whether those ions can move while the salt is solid.',
      'Compare how tightly ions are held in a cold solid versus in a melted liquid.'
    ],
    reward: {
      title: 'Prediction Recorded',
      body: 'The next stage tests four blocks with the lamp, including salt.'
    }
  }),

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'Wire Each Block',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Testing Conduction',
          body: 'A material conducts electricity when it lets an electric current flow through it, which requires charged particles that are free to move.'
        },
        {
          title: 'Four Kinds of Solid',
          see: 'four-solids',
          body: 'A molecule is a separate group of covalently bonded atoms. The four solids are molecular (separate molecules), ionic (positive and negative ions), metal (metal atoms hold outer electrons weakly, so they move freely around positive ions), and covalent network (atoms covalently bonded across the whole solid).'
        },
        {
          title: 'Reading Each Block',
          body: 'Each block shows its particles, with $+$ or $-$ on any that carry a charge. Test every block both cold and molten on the hotplate.'
        }
      ],
      body: 'A material conducts electricity only if charged particles are free to move. The four solids are molecular (separate molecules), ionic (ions), metal (positive ions with free outer electrons), and covalent network (atoms covalently bonded throughout).'
    },
    get prompt() {
      return testPrompt(QUEST_KEY, GUESSES, 'which blocks conduct when cold, which only when molten, and which never conduct?');
    },
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 134, h: 80 },
      layout: 'as-drawn',
      pieces: [
        slabPiece('s1', 'IONIC SOLID', SALT, bench2x2(0)),
        slabPiece('s2', 'MOLECULAR SOLID', VENT, bench2x2(1)),
        slabPiece('s3', 'METAL', COPPER, bench2x2(2)),
        slabPiece('s4', 'NETWORK SOLID', ARCH, bench2x2(3)),
        leads({ x: 69, y: 57 })
      ],
      zones: { trays: [tray('both', 'Conducts cold', 16), tray('molten', 'Only when molten', 40), tray('never', 'Never conducts', 64)] },
      fixtures: [plate(2000)]
    }),
    hints: [
      'Drag the conductivity tester onto a block to test it cold, then melt it on the hotplate and test it again.',
      'Compare the pictures of blocks that lit the lamp with those that stayed dark: look for charged particles with motion streaks behind them.',
      'Electric current is moving charge, so check whether each block has charged particles and whether they are free to move.'
    ],
    check(state) {
      const t = state.table;
      const ids = ['s1', 's2', 's3', 's4'];
      const where = Object.fromEntries(ids.map(id => [id, ['both', 'molten', 'never'].find(k => trayOf(t, k).some(p => p.id === id)) || null]));
      if (ids.some(id => !where[id])) return { ok: false, notYet: true, msg: UNTRAYED };
      const wrong = ids.find(id => where[id] !== carries(declOf(t.pieces[id])));
      if (wrong) return { ok: false, msg: `${name(t.pieces[wrong])} is in the wrong tray: test it with the leads again, both cold and molten.` };
      return { ok: true };
    },
    get reward() {
      return {
        log: 'Ionic solid conducted only when molten. Metal conducted cold and molten. Molecular and network solids never conducted.',
        title: 'What Conducts',
        body: `${verdictLine(QUEST_KEY, 'dark')}The metal has free-moving electrons, so it conducts cold. The ionic solid's ions are locked in place until it melts. Molecular and network solids have no free charges, so they never conduct.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    title: 'Heat All Four',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Melting Point',
          body: 'Those same particle structures determine each solid\'s melting point, which is the temperature where it turns into a liquid.'
        },
        {
          title: 'How Heat Acts',
          body: 'Heating makes particles vibrate faster until they break free from their neighbors. Raise the hotplate dial to see the temperature and watch each block read MOLTEN once it melts.'
        }
      ],
      body: 'A solid\'s melting point is the temperature where it turns into a liquid. Heating makes particles vibrate faster until they break free from their neighbors.'
    },
    prompt: 'How do these four solids rank from lowest to highest melting point?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 118, h: 74 },
      layout: 'as-drawn',
      pieces: [
        slabPiece('s1', 'IONIC SOLID', SALT, { x: 16, y: 15 }),
        slabPiece('s2', 'MOLECULAR SOLID', VENT, { x: 44, y: 15 }),
        slabPiece('s3', 'METAL', COPPER, { x: 72, y: 15 }),
        slabPiece('s4', 'NETWORK SOLID', ARCH, { x: 100, y: 15 })
      ],
      zones: { rail: { id: 'rail', at: { x: 59, y: 15 }, size: { w: 110, h: 16 }, first: 'Melts lowest', last: 'Melts highest', items: ['s1', 's2', 's3', 's4'], start: ['s1', 's4', 's2', 's3'] } },
      fixtures: [plate(2000, { x: 59, y: 48 }, { w: 110, h: 38 })]
    }),
    hints: [
      'Drag the blocks onto the hotplate and turn up the heat dial; each block shows MOLTEN once it reaches its melting point.',
      'At one plate temperature, compare how strongly the particles in each picture vibrate, and which block has separate small groups.',
      'Melting frees particles from each other, so look at what holds neighboring particles together in each block.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      const melt = id => declOf(t.pieces[id]).melt;
      const want = order.slice().sort((a, b) => melt(a) - melt(b));
      if (order.length < 4) return { ok: false, notYet: true, msg: 'Put all four blocks back on the rail in order.' };
      if (order.join() === want.join()) return { ok: true };
      const k = order.findIndex((id, i) => id !== want[i]);
      return { ok: false, msg: 'One block is out of order on the rail: heat it beside its neighbor to see which melts first.' };
    },
    reward: {
      log: 'Molecular 115 C. Ionic 801 C. Metal 1085 C. Network 1710 C.',
      title: 'Melting Point',
      body: 'Molecular solids melt at the lowest temperature because only weak attractions between molecules break. Ionic solids and metals need far more heat to break strong bonds, and covalent network solids need the most.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    title: 'What Breaks When It Melts',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Why Melting Points Differ',
          body: 'The four solids melted at very different temperatures because melting breaks different kinds of attractions between particles.'
        },
        {
          title: 'Inside vs Between',
          see: 'imf-bond',
          body: 'In a molecular solid, strong covalent bonds stay inside each molecule, while weak intermolecular forces ("inter-" means between) attract neighboring molecules. Heat each block and watch what breaks.'
        }
      ],
      body: 'Melting a solid breaks whatever holds neighboring particles together, such as weak intermolecular forces between molecules or strong bonds throughout a solid. Heat each block and watch which links come apart.'
    },
    prompt: 'What has to break for each solid to melt?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 130, h: 78 },
      layout: 'as-drawn',
      pieces: [
        slabPiece('w1', 'IONIC SOLID', SALT, bench2x2(0, 26, 32)),
        slabPiece('w2', 'MOLECULAR SOLID', VENT, bench2x2(1, 26, 32)),
        slabPiece('w3', 'METAL', COPPER, bench2x2(2, 26, 32)),
        slabPiece('w4', 'NETWORK SOLID', ARCH, bench2x2(3, 26, 32))
      ],
      zones: {
        trays: [
          tray('imf', 'Weak forces between molecules', 16),
          tray('ionmet', 'Ionic or metallic bonds', 40),
          tray('covnet', 'Covalent bonds throughout', 64)
        ]
      },
      fixtures: [plate(2000)]
    }),
    hints: [
      'Set each block on the hotplate, raise the heat until it melts, and watch its particle picture.',
      'Compare which blocks break into intact small groups and which pull apart individual ions or bonded atoms.',
      'Stronger attractions between neighbors require higher melting points, so connect each block\'s melting temperature to what holds its particles together.'
    ],
    check(state) {
      const t = state.table;
      const want = { w1: 'ionmet', w2: 'imf', w3: 'ionmet', w4: 'covnet' };
      const ids = ['w1', 'w2', 'w3', 'w4'];
      const where = Object.fromEntries(ids.map(id => [id, ['imf', 'ionmet', 'covnet'].find(k => trayOf(t, k).some(p => p.id === id)) || null]));
      if (ids.some(id => !where[id])) return { ok: false, notYet: true, msg: UNTRAYED };
      const wrong = ids.find(id => where[id] !== want[id]);
      if (wrong) return { ok: false, msg: 'That block is in the wrong tray: look again at what holds its particles together.' };
      return { ok: true };
    },
    reward: {
      log: 'Molecular: weak intermolecular forces. Ionic and metal: strong ionic/metallic bonds. Network: covalent bonds throughout.',
      title: 'Why Melting Points Differ',
      body: 'Melting a molecular solid only overcomes weak intermolecular forces between molecules, so it melts lowest. Ionic solids and metals break strong bonds between ions, and covalent networks break covalent bonds everywhere.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    title: 'Slide a Layer',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Ionic Lattices',
          body: 'Melting tested how heat affects these solids; now test what happens when an ionic solid is struck. Its positive and negative ions alternate in a regular 3D pattern called a lattice (a crystal).'
        },
        {
          title: 'Striking a Crystal',
          body: 'Press "Slide a Layer" to shift the top row sideways by one ion, then predict what the shifted crystal does.'
        }
      ],
      body: 'In an ionic lattice, positive and negative ions alternate in a regular pattern. Press "Slide a Layer" to see what happens when one row shifts by one ion.'
    },
    choice: { slot: 'guess', options: ['hold', 'bend', 'split'] },
    prompt: 'What happens to a salt crystal when one layer of ions shifts over by one ion?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 86, h: 74 },
      layout: 'as-drawn',
      pieces: [...IONS, ...SLIDE_CARDS],
      zones: { slots: [...GRID_SLOTS, SLIDE_SLOT] },
      fixtures: [{
        id: 'grid', kind: 'lattice', label: 'Salt crystal', at: { x: 43, y: 60 }, size: { w: 58, h: 18 }, runLabel: 'Slide a Layer',
        props: { cells: CELLS, layer: 0, hideLabel: true }
      }],
      opts: { diskAtoms: true }
    }),
    hints: [
      'Press "Slide a Layer" to shift the top row of ions, then choose an answer.',
      'Compare which charges line up next to each other before and after the layer slides.',
      'Opposite charges attract and like charges repel, so think about what the shifted rows now do to each other.'
    ],
    check(state) {
      const t = state.table;
      const g = gridRead(t, 'grid');
      const card = piecesIn(t, `slot:${SLIDE_SLOT.id}`)[0];
      if (!g.slid) return { ok: false, notYet: true, msg: 'Press "Slide a Layer" first.' };
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer below.' };
      if (card.id === 'split') return { ok: true };
      return { ok: false, msg: `${g.faced} pairs of identical charges now sit face to face across the shifted row.` };
    },
    reward: {
      log: 'The slid layer put like charges side by side.',
      title: 'Why Salt Is Brittle',
      body: 'After the slide, ions with the same charge lined up and repelled each other, splitting the crystal. This is why an ionic lattice is brittle.',
      model: { type: 'crystal', cation: 'Na', anion: 'Cl', n: 3, caption: 'Sodium and chloride ions alternating in a crystal.' }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    title: 'Solid at 900 °C',
    briefing: {
      speaker: SPEAKER,
      body: 'A tunnel support must stay solid at $900^\\circ\\text{C}$ and never conduct electricity. Each sealed block hides its identity, so test all four on the hotplate and with the conductivity tester.'
    },
    prompt: 'Which sealed block stays solid at $900^\\circ\\text{C}$ and never conducts electricity?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 124, h: 72 },
      layout: 'as-drawn',
      pieces: [
        slabPiece('x1', 'BLOCK A', sealed(SALT, 770), { x: 14, y: 54 }),
        slabPiece('x2', 'BLOCK B', sealed(VENT, 80), { x: 37, y: 54 }),
        slabPiece('x3', 'BLOCK C', sealed(COPPER, 1085), { x: 60, y: 54 }),
        slabPiece('x4', 'BLOCK D', sealed(ARCH, 3550), { x: 83, y: 54 }),
        leads({ x: 110, y: 54 })
      ],
      zones: { slots: [{ id: 'liner', label: 'My answer', at: { x: 110, y: 20 }, size: { w: 24, h: 20 } }] },
      fixtures: [plate(1000, { x: 48, y: 20 }, { w: 92, h: 36 })]
    }),
    hints: [
      'Test each sealed block on the hotplate at 900 °C and with the conductivity tester.',
      'Check both whether each block melts at 900 °C and whether it lights the conductivity lamp.',
      'Think about which of the four solid types has a very high melting point and no free-moving charged particles.'
    ],
    check(state) {
      const t = state.table;
      const held = Object.values(t.pieces).find(p => p.kind === 'slab' && p.zone === 'slot:liner');
      if (!held) return { ok: false, notYet: true, msg: 'Put a block in the slot.' };
      const d = declOf(held);
      if (d.melt <= 900) return { ok: false, msg: `${name(held)} melts at or below 900 °C.` };
      if (conductionOf(d, false) || conductionOf(d, true)) return { ok: false, msg: `${name(held)} conducts electricity and lights the lamp.` };
      return { ok: true };
    },
    reward: {
      log: 'Block D: still solid at 900 °C, no current.',
      title: 'Covalent Network Solid',
      body: 'Block D is a covalent network solid. It melts only when covalent bonds break, and it has no free-moving charged particles, so it stays solid and never conducts.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    title: 'Hammer the Metals',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Why Pure Metals Bend',
          body: 'A metal conducts too well to be an insulating support, yet metals are useful for their strength. Unlike a brittle ionic crystal, a pure metal bends when struck because its atom rows slide while free electrons keep holding them together.'
        },,
        {
          title: 'Alloys',
          body: 'An alloy is a metal with atoms of another element mixed in. Two of these three blocks are alloys, so hammer all three to compare how they hold their shape.'
        }
      ],
      body: 'An alloy is a metal with atoms of another element mixed in. Two of these three blocks are alloys, so hammer all three to compare how they change shape.'
    },
    prompt: 'How much does each block change shape when hammered?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 116, h: 74 },
      layout: 'as-drawn',
      pieces: [
        slabPiece('m1', 'BLOCK A', COPPER, { x: 18, y: 18 }),
        slabPiece('m2', 'BLOCK B', STEEL, { x: 44, y: 18 }),
        slabPiece('m3', 'BLOCK C', BRASS, { x: 18, y: 44 }),
        toolAt('hammer', 'Hammer', { x: 44, y: 44 })
      ],
      zones: { trays: [tray('bends', 'Bends a lot', 15, { x: 88, w: 42, h: 16 }), tray('dents', 'Dents a little', 38, { x: 88, w: 42, h: 16 }), tray('holds', 'Does not give', 61, { x: 88, w: 42, h: 16 })] }
    }),
    hints: [
      'Drag the hammer onto each block to strike it, then check its picture.',
      'Compare how far the rows of atoms shifted in each struck block, and notice what else sits among the rows.',
      'A metal bends when its rows of atoms slide past each other, so ask what keeps a row from sliding.'
    ],
    check(state) {
      const t = state.table;
      const ids = ['m1', 'm2', 'm3'];
      const word = { bent: 'bends', dented: 'dents', held: 'holds' };
      const want = id => word[strikeOf(declOf(t.pieces[id]).build, declOf(t.pieces[id]).alloy)];
      const where = Object.fromEntries(ids.map(id => [id, ['bends', 'dents', 'holds'].find(k => trayOf(t, k).some(p => p.id === id)) || null]));
      if (ids.some(id => !where[id])) return { ok: false, notYet: true, msg: UNTRAYED };
      if (ids.some(id => !t.pieces[id].props.struck)) return { ok: false, notYet: true, msg: 'Strike every block before you submit.' };
      const wrong = ids.find(id => where[id] !== want(id));
      if (wrong) return { ok: false, msg: `${name(t.pieces[wrong])} is in the wrong tray: strike it with the hammer and compare how far its atom rows shifted.` };
      return { ok: true };
    },
    reward: {
      log: 'Block A bent most. Block C dented a little. Block B did not give.',
      title: 'Alloys',
      body: 'In the pure metal, rows of atoms slid easily, so it bent. In each alloy, the added atoms blocked the rows from sliding, making the alloy harder than the pure metal.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    title: 'Where the Atoms Go',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Two Ways to Mix Atoms',
          body: 'On the last stage, added atoms made each alloy harder by keeping the metal rows from sliding. Those added atoms can fit into a metal in two different ways.'
        },
        {
          title: 'Substitutional and Interstitial',
          body: 'In a substitutional alloy, similar-sized added atoms replace host metal atoms in the rows. In an interstitial alloy, much smaller added atoms sit in the gaps between the rows.'
        }
      ],
      body: 'An alloy is substitutional if added atoms replace host metal atoms in the rows, and interstitial if much smaller added atoms sit in the gaps between rows.'
    },
    prompt: 'Which alloys are substitutional, and which are interstitial?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 106, h: 64 },
      layout: 'as-drawn',
      pieces: [
        slabPiece('y1', 'BRASS', BRASS, { x: 18, y: 14 }),
        slabPiece('y2', 'STEEL', STEEL, { x: 53, y: 14 }),
        slabPiece('y3', 'BRONZE', BRONZE, { x: 88, y: 14 })
      ],
      zones: { trays: [tray('sub', 'Substitutional', 46, { x: 28, w: 46, h: 26 }), tray('int', 'Interstitial', 46, { x: 78, w: 46, h: 26 })] }
    }),
    hints: [
      'Each block shows the host metal atoms in rows and the added atoms in a different color.',
      'Compare the size of the added atoms with the size of the host metal atoms in each picture.',
      'Similar-sized atoms can replace host atoms in the rows, while much smaller atoms fit in the gaps between them.'
    ],
    check(state) {
      const t = state.table;
      const ids = ['y1', 'y2', 'y3'];
      const where = Object.fromEntries(ids.map(id => [id, ['sub', 'int'].find(k => trayOf(t, k).some(p => p.id === id)) || null]));
      if (ids.some(id => !where[id])) return { ok: false, notYet: true, msg: UNTRAYED };
      const wrong = ids.find(id => where[id] !== declOf(t.pieces[id]).alloy);
      if (wrong) return { ok: false, msg: `Look at the added atoms in ${name(t.pieces[wrong])} and compare their size and position with the host metal atoms.` };
      return { ok: true };
    },
    reward: {
      log: 'Brass and bronze: in the rows. Steel: in the gaps.',
      title: 'Substitutional and Interstitial Alloys',
      body: 'In brass and bronze, the added atoms are similar in size to the host atoms and replace them (substitutional alloys). In steel, the added atoms are much smaller and fit in the gaps (an interstitial alloy).',
      last: true
    }
  }
];

/** Legend line printed on the plate (`table/notes.js` places each block clear of everything else on the table). */
const NOTES = {};
applyNotes(STAGES, NOTES);

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: 'Vess',
  sections: [
    {
      heading: 'What You Found',
      body: 'A solid conducts electricity only if it has charged particles free to move. Metals have free electrons even when solid, while ionic solids only conduct once melted. Molecular and covalent network solids have no free charges.'
    },
    {
      heading: 'Melting and Breaking',
      body: 'Melting point depends on what holds the particles together: weakest between separate molecules, strongest in a covalent network. Ionic lattices split when layers slide, while metals bend unless an alloy\'s added atoms block the rows.'
    },
    {
      heading: 'Next',
      body: 'The next bench measures how far apart two bonded atoms sit and how much energy holds them.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the
   reducer by direct actions, by drag and by two taps. A block is slid onto the hotplate by setting it down
   inside the plate (`free:X,Y`), and the dial is turned to a setting; nothing here says what a block does.
   ------------------------------------------------------------------ */

/** Where the hotplate stands on stage `n`'s table as built. */
const plateBox = n => createTable(STAGES[n].table, STAGES[n].title).fixtures.hp;
const onPlate = (id, i, n) => {
  const hp = plateBox(n);
  const x0 = hp.at.x - hp.size.w / 2 + 12;
  const dx = (hp.size.w - 24) / 3;
  return { place: { piece: id, to: `free:${Math.round(x0 + i * dx)},${Math.round(hp.at.y + 7)}` } };
};
const into = (piece, trayId) => ({ place: { piece, to: `tray:${trayId}` } });
const clip = (block) => ({ join: ['leads', block] });
const guess = id => ({ place: { piece: id, to: 'slot:guess' } });
/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [guess('dark')],
  [
    clip('s1'), onPlate('s1', 0, 1), heat(825), into('s1', 'molten'),
    clip('s2'), onPlate('s2', 1, 1), into('s2', 'never'),
    heat(0), clip('s3'), onPlate('s3', 2, 1), heat(1100), into('s3', 'both'),
    clip('s4'), onPlate('s4', 3, 1), heat(1725), into('s4', 'never')
  ],
  [
    onPlate('s1', 0, 2), onPlate('s2', 1, 2), onPlate('s3', 2, 2), onPlate('s4', 3, 2), heat(125), heat(825), heat(1100), heat(1725),
    { place: { piece: 's2', to: 'rail:0' } }, { place: { piece: 's1', to: 'rail:1' } }, { place: { piece: 's3', to: 'rail:2' } }, { place: { piece: 's4', to: 'rail:3' } }
  ],
  [into('w1', 'ionmet'), into('w2', 'imf'), into('w3', 'ionmet'), into('w4', 'covnet')],
  [{ run: 'grid' }, guess('split')],
  [onPlate('x1', 0, 5), onPlate('x2', 1, 5), onPlate('x3', 2, 5), onPlate('x4', 3, 5), heat(900), clip('x4'), { place: { piece: 'x4', to: 'slot:liner' } }],
  [
    { join: ['hammer', 'm1'] }, { join: ['hammer', 'm2'] }, { join: ['hammer', 'm3'] },
    into('m1', 'bends'), into('m3', 'dents'), into('m2', 'holds')
  ],
  [into('y1', 'sub'), into('y2', 'int'), into('y3', 'sub')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [into('s1', 'both'), into('s2', 'never'), into('s3', 'both'), into('s4', 'never')],
  [{ place: { piece: 's4', to: 'rail:0' } }],
  [into('w1', 'imf'), into('w2', 'imf'), into('w3', 'ionmet'), into('w4', 'covnet')],
  [{ run: 'grid' }, guess('bend')],
  [{ place: { piece: 'x3', to: 'slot:liner' } }],
  [{ join: ['hammer', 'm1'] }, { join: ['hammer', 'm2'] }, { join: ['hammer', 'm3'] }, into('m1', 'dents'), into('m3', 'bends'), into('m2', 'holds')],
  [into('y1', 'int'), into('y2', 'int'), into('y3', 'sub')]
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

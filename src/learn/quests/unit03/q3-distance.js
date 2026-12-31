/**
 * q3-distance.js — Ligar, bench three: BOND ENERGY.
 *
 * The third bench on the world and its third TABLETOP (plan `bench-tabletop.md`, phase T3a). Benches one and two found out WHETHER
 * two atoms hold and what that builds. This one asks how far apart they sit and how much holds them: the player takes a pair in the
 * hand and pulls it apart, and the plot keeps a trace of the energy at every separation the hand passes through, so the curve is
 * something the player draws and its bottom is a place they find. (The plot is a graph, so it stays flat: a graph is drawn square-on.
 * The atoms on the track are drawn to scale beside it, and the reward of the click stage holds a solid model.)
 *
 * THE CLICK (2026-10-23 rollout). Students expect that more shared pairs means more crowding, so the atoms must sit FURTHER apart. The
 * quest asks for that prediction (the wrong idea is a card) once the player can read a well, then has them pull a single, a double and a
 * triple carbon pair and rail them by where each bottoms out: the more pairs, the shorter the bond.
 *
 *   1  drag an H-Cl pair along its curve and set a line at the bond energy   -> bond length, bond energy
 *   2  PREDICT: do more shared pairs sit further apart or closer?          (no instrument; the wrong idea is a card)
 *   3  drag three carbon pairs and rail them from the shortest bond        -> bond order (and lower, so stronger)
 *   4  melt three salts and rail them by melting point                     -> lattice energy
 *   6  rail four salts, never heated, by charges and centre distance       -> Coulomb's law
 *   -- debrief: what sets a bond's length and its strength.
 *
 * Teaching pass 2026-11-12: the hydrogen pair left at the lowest point of its curve moved to `q1-joins` stage 2 (why atoms bond);
 * stage 1 asks for the bond energy of one mole, not two; rails run from the smallest value on the left.
 *
 * Cut as repeats (2026-10-23): "squeezed" (the trace of stage 1 already climbs on the squeezed side, and the card says so), "two sizes"
 * (a prediction on bond length by atom size: a second prediction on the same plot), "deeper too" (the wells of stage 4 are the evidence
 * and its card says it), and the two-salt melt (stage 6 melts three).
 *
 * THE TABLE (`table/`, `kits/bonds.js`). A pair's separation is the position of the hand on a track (a dial), and `bonddata.js`
 * `planCurve` / `morse` say what the energy is there: the bottom of a well is where the pair was left, graded where it is left, and the
 * curve is drawn only over the stretch the hand has been through. No stage tells the bench where a bottom is. EVERY FIGURE IS A MEASURED
 * ONE: the pair cards and the salts draw real bond lengths, real bond energies, real ion radii and real melting points.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { applyNotes } from '../../table/notes.js';
import { PAIRS, LATTICES, planCurve, byLatticeEnergy, coulombIndex, IONS } from '../../engine/bonddata.js';
import { bondsTable, hotplate, pairTag, saltPiece, wellRead, piecesIn } from '../../table/kits/bonds.js';
import { predictStage, testPrompt, verdictLine, wells, wellRow } from './_ligar.js';
import { matterTable, numCard, plaqueFixture } from '../../table/kits/matter.js';
import { traceFixture, traceRead, sample } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 7 };

export const BUILDS_ON = ['unit03/q1-joins', 'unit03/q2-lattice', 'unit02/q8-trends'];

const SPEAKER = 'Vess';

/** The legend lines. Every key says what it does ("Release Pair C"), and the pieces are dragged. Kept so the quest contract holds. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   One fixture, the wells, holds a plot of energy against separation and a track for each pair's hand. A pair stage is
   that plot over the table, and a stage that files things has its rail under it (150 x 72 units).
   ------------------------------------------------------------------ */

const row = wellRow;

const tagAt = (id, label, pair, x) => pairTag(id, label, pair, { x, y: 61 });

/** Is the hand within `tol` pm of a pair's bottom? */
const moved = row => row.lo !== row.hi;

const RAIL = (items, start, first, last) => ({ id: 'rail', at: { x: 49, y: 64 }, size: { w: 90, h: 12 }, first, last, items, start });

/* ------------------------------------------------------------------
   THE FIVE STAGES
   ------------------------------------------------------------------ */

/** The key the player's guess is kept under (`engine/predict.js`), and the cards it is chosen from. */
const QUEST_KEY = 'unit03/q3-distance';
const GUESSES = [
  ['further', 'the two carbons sit farther apart', ['Farther apart', 'More pairs', 'fill the space']],
  ['same', 'the two carbons sit the same distance apart', ['The same distance', 'Both are carbon', 'atoms']],
  ['closer', 'the two carbons sit closer together', ['Closer together', 'More pairs', 'attract more']]
];

/** Stage 5: a Morse curve `de` kJ/mol deep at `r0` pm, and the four points offered for the lowest point of Br-Br (228 pm, 193 kJ/mol). */
export const well = (r, r0, de) => de * ((1 - Math.exp(-0.02 * (r - r0))) ** 2 - 1);
export const BROMINE = { r: 228, de: 193, points: [{ id: 'a', name: 'A', r: 228, E: -270 }, { id: 'b', name: 'B', r: 228, E: -193 }, { id: 'c', name: 'C', r: 170, E: -193 }, { id: 'd', name: 'D', r: 170, E: -270 }] };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    title: 'Pulling Apart',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Measuring Bond Strength',
          body: 'A mole is $6.02 \\times 10^{23}$ particles (6 followed by 23 zeros), and a kilojoule is $1000$ joules of energy. Here $\\ce{H-Cl}$ means hydrogen (H) and chlorine (Cl) joined by a single bond (the dash).'
        },
        {
          title: 'Reading the Curve',
          body: 'Potential energy is energy stored in where the atoms sit, set to zero when separated. The lowest point\'s distance ($\\text{pm}$) is the bond length, and its positive depth below zero ($\\text{kJ/mol}$) is the bond energy.'
        }
      ],
      body: 'Potential energy is zero when atoms are completely separated, and $\\text{kJ/mol}$ means kilojoules for one mole ($6.02 \\times 10^{23}$) of bonds. The lowest point gives the bond length ($\\text{pm}$), and its depth below zero is the bond energy.'
    },
    prompt: 'What is the bond energy of one mole of $\\ce{H-Cl}$ bonds?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 120, h: 72 },
      layout: 'as-drawn',
      fixtures: [wells('w', [row('a', 'H-Cl', 'Pair', 250)], {
        at: { x: 58, y: 34 }, size: { w: 110, h: 62 }, dmax: 330, top: 12, pitch: 9, margin: 10, discs: true, grab: 6,
        marker: { id: 'depth', label: 'Bond energy', max: 1000, step: 10 }, plot: { y0: 29, foot: 9 }
      })]
    }),
    hints: [
      'Drag the right-hand atom along the track to trace the curve, then turn the "Bond energy" dial to place a horizontal line.',
      'Compare the lowest point of the curve with the zero line, where the atoms are far apart.',
      'Breaking the bond lifts the atoms from the lowest point up to zero, so the bond energy equals that vertical drop.'
    ],
    check(state) {
      const r = wellRead(state.table, 'w');
      if (!moved(r.rows[0])) return { ok: false, notYet: true, msg: 'Drag the atom along the track to draw the curve.' };
      if (!r.marker) return { ok: false, notYet: true, msg: 'Set the "Bond energy" dial.' };
      const want = r.rows[0].de;
      if (Math.abs(r.marker - want) <= 12) return { ok: true };
      return r.marker < want
        ? { ok: false, msg: `A line ${r.marker} kJ/mol below zero sits above the lowest point of the curve.` }
        : { ok: false, msg: `A line ${r.marker} kJ/mol below zero sits below the lowest point of the curve; the pair never reaches energy that low.` };
    },
    reward: {
      log: 'The depth of the curve.',
      title: 'Bond Energy',
      body: 'The lowest point is about $431\\text{ kJ/mol}$ below zero, so breaking one mole of $\\ce{H-Cl}$ bonds takes $431\\text{ kJ}$. The atoms sit $127\\text{ pm}$ apart there, which is the bond length.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  predictStage({
    key: QUEST_KEY,
    title: 'More Pairs',
    briefing: {
      speaker: SPEAKER,
      body: 'On Bench 1, two atoms shared one, two, or three pairs of electrons. Now compare a single bond with a triple bond between two carbon atoms.'
    },
    prompt: 'Predict: Would a triple bond between two carbons be shorter or longer than a single bond?',
    cards: GUESSES,
    preview: 'cc-bonds',
    hints: [
      'Both nuclei are positive, and shared electrons are negative.',
      'Compare how much negative charge sits between the two carbon nuclei in a single bond versus a triple bond.',
      'Think about whether extra shared electrons pull the nuclei closer together or crowd them farther apart.'
    ],
    reward: {
      title: 'Prediction Recorded',
      body: 'The next stage lets you measure a single, a double, and a triple carbon–carbon bond.'
    }
  }),

  /* ---------------------------------------------------------------- 3 */
  {
    title: 'Three Curves',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Bond Order',
          body: 'Bond order is the number of electron pairs shared between two atoms: 1 for a single bond, 2 for a double bond, and 3 for a triple bond.'
        },
        {
          title: 'On the Track',
          body: 'Each slider track shows the shared electrons between two carbon atoms (2, 4, or 6 dots). Green lines show attraction to the nuclei, and gray arrows show repulsion between the nuclei.'
        }
      ],
      body: 'Bond order is the number of shared electron pairs (1 single, 2 double, 3 triple). Drag each carbon pair along its track to compare their bond lengths and curve depths.'
    },
    get prompt() {
      return testPrompt(QUEST_KEY, GUESSES, 'how do these three carbon–carbon bonds rank from shortest to longest?');
    },
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 128, h: 80 },
      layout: 'as-drawn',
      pieces: [tagAt('a', 'Pair A', 'C#C', 28), tagAt('b', 'Pair B', 'C-C', 64), tagAt('c', 'Pair C', 'C=C', 100)],
      zones: { rail: { id: 'rail', at: { x: 64, y: 13 }, size: { w: 116, h: 12 }, first: 'Shortest bond', last: 'Longest bond', items: ['a', 'b', 'c'], start: ['c', 'b', 'a'] } },
      fixtures: [wells('w', [row('a', 'C#C', 'Pair A', 240), row('b', 'C-C', 'Pair B', 240), row('c', 'C=C', 'Pair C', 240)], {
        at: { x: 64, y: 48 }, size: { w: 118, h: 50 }, dmax: 260, top: 8, pitch: 8, margin: 6, discs: 'rows', icon: 0.028, plot: { y0: 31, foot: 8 }
      })]
    }),
    hints: [
      'Drag each pair along its track to draw its curve, then arrange the pair cards on the rail.',
      'Compare where each curve\'s lowest point falls along the distance axis, and how deep it drops below zero.',
      'Bond length is the distance at the lowest point of a curve, so read that distance for each pair before ordering the cards.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < 3) return { ok: false, notYet: true, msg: 'Put all three pairs on the rail in order.' };
      const want = order.slice().sort((x, y) => PAIRS[t.pieces[x].props.pair].r0 - PAIRS[t.pieces[y].props.pair].r0);
      if (order.join() === want.join()) return { ok: true };
      const k = order.findIndex((id, i) => id !== want[i]);
      return { ok: false, msg: `${t.pieces[order[k]].label} is out of order: compare the distance at its curve's lowest point with its neighbor's.` };
    },
    get reward() {
      return {
        log: 'The more pairs shared, the shorter the bond.',
        title: 'Bond Order',
        body: `${verdictLine(QUEST_KEY, 'closer')}Higher bond order (more shared pairs) pulls the two carbon atoms closer together and lowers their energy, so the triple bond is shortest and has the deepest curve.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    title: 'Atom Size and Bond Length',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Same Bond Order, Different Atoms',
          body: 'When both atoms were carbon, higher bond order shortened the bond. Now all three pairs are single bonds (bond order 1), so only the size of the atoms changes.'
        },
        {
          title: 'Comparing Electron Shells',
          body: 'Hydrogen has 1 small electron shell, while chlorine has 3 shells. Drag $\\ce{H-H}$, $\\ce{H-Cl}$, and $\\ce{Cl-Cl}$ along their tracks to compare their bond lengths.'
        }
      ],
      body: 'All three pairs here are single bonds (bond order 1), so only atom size changes: hydrogen has 1 shell and chlorine has 3. Measure each curve to compare their bond lengths.'
    },
    prompt: 'How do these three single bonds rank from shortest to longest?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 128, h: 80 },
      layout: 'as-drawn',
      pieces: [tagAt('a', 'H–H', 'H-H', 28), tagAt('b', 'H–Cl', 'H-Cl', 64), tagAt('c', 'Cl–Cl', 'Cl-Cl', 100)],
      zones: { rail: { id: 'rail', at: { x: 64, y: 13 }, size: { w: 116, h: 12 }, first: 'Shortest bond', last: 'Longest bond', items: ['a', 'b', 'c'], start: ['c', 'a', 'b'] } },
      fixtures: [wells('w', [row('a', 'H-H', 'H–H', 240), row('b', 'H-Cl', 'H–Cl', 240), row('c', 'Cl-Cl', 'Cl–Cl', 240)], {
        at: { x: 64, y: 48 }, size: { w: 118, h: 50 }, dmax: 260, top: 9, pitch: 7.5, margin: 6, discs: 'rows', icon: 0.019, plot: { y0: 31, foot: 8 }
      })]
    }),
    hints: [
      'Drag each pair along its track to trace its energy curve, then place the cards on the rail.',
      'Compare the distance axis reading at the lowest point of each curve.',
      'Match each card to its lowest-point distance and order them from smallest distance to largest.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < 3) return { ok: false, notYet: true, msg: 'Put all three pairs on the rail in order.' };
      const want = order.slice().sort((x, y) => PAIRS[t.pieces[x].props.pair].r0 - PAIRS[t.pieces[y].props.pair].r0);
      if (order.join() === want.join()) return { ok: true };
      const k = order.findIndex((id, i) => id !== want[i]);
      return { ok: false, msg: `${t.pieces[order[k]].label} is out of order: compare the distance at its curve's lowest point with its neighbor's.` };
    },
    reward: {
      log: 'Smaller atoms formed shorter, stronger single bonds.',
      title: 'Atom Size',
      body: 'Smaller atoms have fewer electron shells, so their nuclei sit closer to the shared pair: $\\ce{H-H}$ ($74\\text{ pm}$) is shortest, $\\ce{H-Cl}$ ($127\\text{ pm}$) is middle, and $\\ce{Cl-Cl}$ ($199\\text{ pm}$) is longest.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => ({
    title: 'Placing the Lowest Point',
    choice: { slot: 'low', options: BROMINE.points.map(q => q.id) },
    briefing: {
      speaker: SPEAKER,
      parts: [
        { title: 'One Curve Is Drawn', body: 'The graph shows the energy curve for $\\ce{Cl-Cl}$. Its lowest point sits at the bond length, $199\\text{ pm}$, and $243\\text{ kJ/mol}$ below zero.' },
        { title: 'A Second Bond', body: 'Bromine atoms have one more electron shell than chlorine. You are given the length and the energy of the $\\ce{Br-Br}$ bond, and those two numbers fix where its lowest point goes.' }
      ],
      body: 'The graph shows the curve for $\\ce{Cl-Cl}$. A bond\'s length and energy together fix where the lowest point of its curve goes.'
    },
    prompt: 'Which point is the lowest point of the $\\ce{Br-Br}$ curve?',
    widget: { type: 'table', label: 'The bench' },
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 130, h: 106 }, recorder: { at: { x: 127, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: BROMINE.points.map((q, i) => numCard(q.id, q.name, { x: 34 + i * 19, y: 99 }, 0)),
      fixtures: [
        traceFixture('g', { x: 62, y: 34 }, {
          title: 'Energy against distance', runLabel: 'Draw the Curve', w: 120, h: 64,
          x: { min: 100, max: 400, step: 50, label: 'Distance between the two nuclei (pm)' }, y: { min: -300, max: 100, step: 100, label: 'Potential energy (kJ/mol)' },
          always: [{ pts: sample(r => well(r, 199, 243), 171, 400, 90), tag: 'Cl–Cl', at: [300, -20] }, ...BROMINE.points.map(q => ({ pts: [[q.r, q.E], [q.r, q.E]], dots: 'only', tag: q.name, at: [q.r, q.E] }))],
          runs: [{ name: 'Br–Br', tag: 'Br–Br', at: [203, -70], pts: sample(r => well(r, BROMINE.r, BROMINE.de), 198, 400, 90) }],
          gate: { slots: ['low'] }, gateMsg: 'Choose a point first, then draw the curve.'
        }),
        plaqueFixture('data', 'Br–Br bond', { x: 98, y: 79 }, ['Bond length: 228 pm', 'Bond energy: 193 kJ/mol'], { w: 50 })
      ],
      zones: { slots: [{ id: 'low', label: 'Lowest point', at: { x: 38, y: 76 }, size: { w: 22, h: 11 } }] }
    }),
    hints: [
      'Find the bond length on the axis along the bottom.',
      'Compare the two bond energies: which curve should reach further below zero?',
      'A bond that takes less energy to break has a lowest point closer to zero.'
    ],
    check(state) {
      const t = state.table; const p = Object.values(t.pieces).find(x => x.zone === 'slot:low');
      if (!p) return { ok: false, notYet: true, msg: 'Choose a point.' };
      if (!traceRead(t, 'g').ran) return { ok: false, notYet: true, msg: 'Press "Draw the Curve" to test your answer.' };
      const q = BROMINE.points.find(x => x.id === p.id);
      if (q.r === BROMINE.r && q.E === -BROMINE.de) return { ok: true };
      return { ok: false, msg: q.r !== BROMINE.r ? `Point ${q.name} is at ${q.r} pm, and the curve's lowest point is not there.` : `Point ${q.name} is at the right distance, but it is ${-q.E} kJ/mol below zero.` };
    },
    reward: {
      log: 'Longer and weaker: the lowest point moves right and up.',
      title: 'Two Numbers, One Point',
      body: 'The bond length sets how far across the lowest point is, and the bond energy sets how far below zero. $\\ce{Br-Br}$ is longer and weaker than $\\ce{Cl-Cl}$, so its point is further right and higher.'
    }
  }))(),

  /* ---------------------------------------------------------------- 6 */
  {
    title: 'Ionic Lattice Energy',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From Covalent to Ionic',
          body: 'Chemists call any ionic solid a salt. Lattice energy is the energy needed to pull a salt\'s positive and negative ions completely apart, and stronger attraction means a higher melting point.'
        },
        {
          title: 'Coulomb\'s Law',
          see: 'coulomb-pull',
          body: 'Coulomb\'s law says the attraction between two ions is proportional to $\\frac{|q_1 q_2|}{r}$: multiply the two ion charges ($q_1, q_2$, ignoring signs) and divide by the distance between their centers ($r$).'
        },
        {
          title: 'Melting a Salt',
          body: 'Heating makes ions vibrate faster until they break free from the lattice. Watch each salt card\'s ions on the hotplate as you raise the temperature.'
        }
      ],
      body: 'By Coulomb\'s law, attraction grows with the product of ion charges and shrinks with distance between ion centers. Lattice energy is the energy needed to pull an ionic solid\'s ions apart.'
    },
    prompt: 'How do these three ionic solids rank from lowest to highest melting point?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 114, h: 72 },
      layout: 'as-drawn',
      pieces: [
        saltPiece('a', 'NaCl', 'NaCl', { x: 24, y: 15 }),
        saltPiece('b', 'KCl', 'KCl', { x: 57, y: 15 }),
        saltPiece('c', 'MgO', 'MgO', { x: 90, y: 15 })
      ],
      zones: { rail: { id: 'rail', at: { x: 57, y: 15 }, size: { w: 104, h: 16 }, first: 'Melts lowest', last: 'Melts highest', labelsBelow: true, items: ['a', 'b', 'c'], start: ['a', 'c', 'b'] } },
      fixtures: [hotplate('hp', { x: 57, y: 47 }, { w: 102, h: 36, max: 3000 })]
    }),
    hints: [
      'Drag each salt onto the hotplate and raise the heat dial until it melts.',
      'Compare the ion charges and center-to-center distances printed on the salt that melted last with the other two.',
      'Melting pulls ions apart from their neighbors, so the solid with the strongest attraction melts at the highest temperature.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < 3) return { ok: false, notYet: true, msg: 'Put all three salts on the rail in order.' };
      const want = order.slice().sort((x, y) => LATTICES[t.pieces[x].props.lattice].melts - LATTICES[t.pieces[y].props.lattice].melts);
      if (order.join() === want.join()) return { ok: true };
      const k = order.findIndex((id, i) => id !== want[i]);
      return { ok: false, msg: `${t.pieces[order[k]].label} is out of order: heat it beside its neighbor on the rail to see which melts first.` };
    },
    reward: {
      log: 'Magnesium oxide took the most heat. Potassium chloride took the least.',
      title: 'Lattice Energy',
      body: '$\\ce{MgO}$ has $2+$ and $2-$ ions close together, so strong attraction gives it a much higher lattice energy and melting point than the $1+$ and $1-$ salts.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    title: 'A Salt Not Yet Heated',
    briefing: {
      speaker: SPEAKER,
      body: 'No hotplate this time. Use Coulomb\'s law ($\\frac{|q_1 q_2|}{r}$, charge product divided by center-to-center distance) to rank the four salt cards on the ranking rail.'
    },
    prompt: 'How do these four ionic solids rank from weakest to strongest attraction?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 114, h: 66 },
      layout: 'as-drawn',
      pieces: [
        saltPiece('a', 'NaCl', 'NaCl', { x: 18, y: 16 }),
        saltPiece('b', 'KCl', 'KCl', { x: 44, y: 16 }),
        saltPiece('c', 'MgO', 'MgO', { x: 70, y: 16 }),
        saltPiece('d', 'NaF', 'NaF', { x: 96, y: 16 })
      ],
      zones: { rail: { id: 'rail', at: { x: 57, y: 48 }, size: { w: 106, h: 20 }, first: 'Weakest attraction', last: 'Strongest attraction', items: ['a', 'b', 'c', 'd'], start: [] } }
    }),
    hints: [
      'Each card prints its ion charges and the distance between ion centers; arrange the cards on the rail.',
      'First compare the three $1+/1-$ salts by distance, then compare them with the $2+/2-$ salt.',
      'By Coulomb\'s law, larger ion charges and shorter distances both produce stronger attraction.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < 4) return { ok: false, notYet: true, msg: 'Put all four salts on the rail in order.' };
      const want = order.slice().sort((x, y) => LATTICES[t.pieces[x].props.lattice].energy - LATTICES[t.pieces[y].props.lattice].energy);
      if (order.join() === want.join()) return { ok: true };
      const k = order.findIndex((id, i) => id !== want[i]);
      return { ok: false, msg: `${t.pieces[order[k]].label} is out of order: compare its charges and distance between centers with its neighbor's.` };
    },
    reward: {
      log: 'Charges and distance ranked all four salts.',
      title: 'Coulomb\'s Law',
      body: 'Among the $1+/1-$ salts, $\\ce{KCl}$ has the farthest centers and $\\ce{NaF}$ the closest; $\\ce{MgO}$ has double the charge on each ion. Coulomb\'s law gives $\\ce{KCl}$, $\\ce{NaCl}$, $\\ce{NaF}$, $\\ce{MgO}$.',
      math: {
        find: 'the Coulomb ratio $\\frac{|q_1 q_2|}{r}$ for each salt',
        steps: [
          { tex: '\\text{attraction} \\propto \\frac{|q_1 q_2|}{r}', say: 'Ignore signs and multiply the ion charges, then divide by the distance between ion centers ($r$).' },
          { tex: '\\ce{KCl}:\\ \\frac{1 \\times 1}{319} \\approx \\hl{0.0031}', say: 'Both ions carry 1 charge and sit farthest apart, so $\\ce{KCl}$ has the weakest attraction.' },
          { tex: '\\ce{NaCl}:\\ \\frac{1 \\times 1}{283} \\approx \\hl{0.0035}', say: 'Same $1+/1-$ charges as $\\ce{KCl}$, but smaller sodium ions sit closer together.' },
          { tex: '\\ce{NaF}:\\ \\frac{1 \\times 1}{235} \\approx \\hl{0.0043}', say: 'Smaller fluoride ions bring the $1+/1-$ pair even closer than in $\\ce{NaCl}$.' },
          { tex: '\\ce{MgO}:\\ \\frac{2 \\times 2}{212} \\approx \\hl{0.0189}', say: 'Doubling both charges multiplies the top by 4, and the shorter distance increases the attraction even further.' }
        ]
      },
      last: true
    }
  }
];

/** How-to lines printed on the plate (`table/notes.js` places each block clear of everything else on the table). */
const NOTES = {};
applyNotes(STAGES, NOTES);

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'The lowest point of a pair\'s energy curve gives its bond length, and its depth below zero is the bond energy. Higher bond order and smaller atom size both make covalent bonds shorter and stronger.'
    },
    {
      heading: 'Ionic Solids',
      body: 'By Coulomb\'s law, ions attract more strongly when their charges are larger and their centers are closer, raising lattice energy and melting point.'
    },
    {
      heading: 'Next',
      body: 'We now know how strong bonds are, so the next bench asks how to draw where every outer-shell electron sits inside a molecule.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the
   reducer by direct actions, by drag and by two taps. A hand is moved by setting its dial; the plot keeps what the
   hand passed through, and nothing here says where a bottom is.
   ------------------------------------------------------------------ */

const hand = (row, value, fixture = 'w') => ({ setDial: { fixture, dial: row, value } });
const to = (piece, index) => ({ place: { piece, to: `rail:${index}` } });
const heat = value => ({ setDial: { fixture: 'hp', dial: 'heat', value } });
const onPlate = (id, i) => ({ place: { piece: id, to: `free:${[24, 57, 90][i]},55` } });
const guess = id => ({ place: { piece: id, to: 'slot:guess' } });

/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
const to3 = id => ({ place: { piece: id, to: 'slot:low' } });

export const SOLUTIONS = [
  [hand('a', 200), hand('a', 127), hand('a', 300), hand('depth', 430)],
  [guess('closer')],
  [hand('a', 120), hand('b', 154), hand('c', 134), to('a', 0), to('c', 1), to('b', 2)],
  [hand('a', 74), hand('b', 128), hand('c', 200), to('a', 0), to('b', 1), to('c', 2)],
  [to3('b'), { run: 'g' }],
  [onPlate('a', 0), onPlate('b', 1), onPlate('c', 2), heat(775), heat(825), heat(2875), to('b', 0), to('a', 1), to('c', 2)],
  [to('b', 0), to('a', 1), to('d', 2), to('c', 3)]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [hand('a', 127), hand('depth', 860)],
  [],
  [to('b', 0), to('c', 1), to('a', 2)],
  [to('c', 0), to('b', 1), to('a', 2)],
  [to3('a'), { run: 'g' }],
  [to('a', 0), to('b', 1), to('c', 2)],
  [to('b', 0), to('a', 1), to('c', 2), to('d', 3)]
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

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { planCurve, coulombIndex, IONS };

/** lab/lesson.js — The practice bench: every movement of the hands once, on things that do not matter, before the first lab. Shown once; the Controls card brings it back. */
import { perMl } from './reagents.js';

const full = (i, ml) => i.c.ml >= ml;
const LAB = {
  id: 'practice', guide: 'guided', lesson: true, sample: () => ({}),
  bench: () => ({
    tools: ['balance'], shelf: [{ id: 'blue', label: 'Blue water', kind: 'bottle', color: [0.3, 0.62, 0.95], perMl: perMl({ 'Cu+2': 0.15, 'SO4-2': 0.15 }) }],
    glass: [{ id: 'beaker', ware: 'beaker-100', label: 'Beaker' }, { id: 'flask', ware: 'flask-250', label: 'Flask' }, { id: 'pipet', ware: 'pipet-10', label: '$10.00\\ \\mathrm{mL}$ pipet' }, { id: 'buret', ware: 'buret-50', label: 'Buret' }]
  }),
  rows: [{ id: 'read', label: 'Buret', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }],
  steps: [
    { say: '**Carry.** Drag the beaker onto the balance and let go.', why: 'Or tap the beaker, then tap the balance. Every movement here has a way to do it with taps alone.', point: ['beaker', 'balance'], done: s => s.items.beaker.on === 'balance' },
    { say: 'Press the left key on the front of the balance to set it to zero.', why: 'The keys and knobs on an instrument work where they are.', point: ['balance'], done: s => s.tools.balance.tare > 10 },
    { say: '**Pour.** Drag the blue water over the beaker until it leans in. Keep hold and drag **up**.', why: 'It tips farther the higher you drag, and pours faster. Let go to stop. Put in about $60\\ \\mathrm{mL}$.', point: ['blue', 'beaker'], done: s => full(s.items.beaker, 45) },
    { say: 'Carry the beaker to the flask and pour in about a third of it.', why: 'Drag up only a little and it trickles. By taps: tap the beaker, tap the flask, then press and hold.', point: ['beaker', 'flask'], done: s => full(s.items.flask, 12) },
    { say: '**Swirl.** Pick up the flask and shake it from side to side.', why: 'Or tap it once and press Swirl beside it.', point: ['flask'], done: s => (s.items.flask.swirled || 0) > 0 },
    { say: '**Pipet.** Drag the pipet into the beaker, then drag **up** to draw until the curve reaches the ring.', why: 'It stops by itself at the ring, where it holds $10.00\\ \\mathrm{mL}$.', point: ['pipet', 'beaker'], done: s => s.items.pipet.c.ml > 9.9 || (s.did.drain || 0) > 0 },
    { say: 'Carry it over to the flask and drag **down** to let it out.', why: 'If you let go on the way, it keeps what it holds.', point: ['pipet', 'flask'], done: s => (s.did.drain || 0) > 0 && s.items.pipet.c.ml < 0.05 },
    { say: 'Carry the blue water to the **top** of the buret and fill it past the zero.', why: 'Aim at the upper half of the glass. The lower half is where a flask goes.', point: ['blue', 'buret'], done: s => full(s.items.buret, 45) },
    { say: 'Stand the flask at the foot of the buret, under its tap.', why: 'Drag it onto the lower half of the buret and let go.', point: ['flask', 'buret'], done: s => s.items.flask.on === 'buret' },
    { say: '**Tap.** Drag the white tap **up** to open it, and down again to close it. Run out a few milliliters.', why: 'It stays where you leave it, so watch it. Click it once for a single drop.', point: ['buret'], done: s => (s.did.tap || 0) >= 6 },
    { say: 'Close the tap, read the bottom of the curve in the close-up, and type it in the table.', why: 'The numbers grow downward, and each small line is $0.1\\ \\mathrm{mL}$. Judge the second decimal between two lines.', point: ['buret'], done: (s, r) => r.read !== undefined }
  ],
  result: null, truth: () => 1,
  *run(h) {
    yield* h.put('beaker', 'balance'); h.key('tare', 'balance'); yield; yield* h.pour('blue', 'beaker', 60); yield* h.home('beaker'); yield* h.pour('beaker', 'flask', 20); h.key('swirl', 'flask'); yield; h.key('draw', 'pipet', 'beaker'); yield; h.key('drain', 'pipet', 'flask'); yield;
    yield* h.fillTo('blue', 'buret', 51); yield* h.put('flask', 'buret'); for (let k = 0; k < 8; k++) { h.key('tap', 'buret', null, { n: 0.5 }); yield; } h.record('read');
  }
};
export const LESSON = { LAB, DEBRIEF: null, STAGES: [{ kind: 'do', title: 'Using your hands', prompt: 'How do you carry, pour, draw and drip on this bench?', hints: ['The things each step needs are marked in green.'], reward: { text: 'Those are all the movements there are. The Controls key on any lab brings this list back.' } }] };

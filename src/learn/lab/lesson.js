/** lab/lesson.js — The practice bench: every movement of the hands once, on things that do not matter, before the first lab. Shown once; Help in any lab brings it back. */
import { perMl } from './reagents.js';
import { levelRead } from './bench.js';

const full = (i, ml) => i.c.ml >= ml;
const LAB = {
  id: 'practice', guide: 'guided', lesson: true, sample: () => ({}),
  bench: () => ({
    tools: ['balance'], shelf: [{ id: 'blue', label: 'Blue water', kind: 'bottle', color: [0.3, 0.62, 0.95], perMl: perMl({ 'Cu+2': 0.15, 'SO4-2': 0.15 }) }],
    glass: [{ id: 'beaker', ware: 'beaker-100', label: 'Beaker' }, { id: 'flask', ware: 'flask-250', label: 'Flask' }, { id: 'pipet', ware: 'pipet-10', label: '$10.00\\ \\mathrm{mL}$ pipet' }, { id: 'buret', ware: 'buret-50', label: 'Buret' }]
  }),
  rows: [{ id: 'read', label: 'Buret reading', unit: '\\mathrm{mL}', dp: 2, eye: 'buret', again: 'That is not where the liquid stands. Find the number level with the lowest point of its surface. Numbers get larger going down, and each small line is $0.1\\ \\mathrm{mL}$.' }],
  // `point`: what the step needs; a thing stands on the bench from the first step that needs it. `rows`: what the step fills in.
  steps: [
    { say: '**Pick up the beaker.** Press on it, drag it onto the balance and let go.', why: 'The balance shows the mass of whatever stands on it. If you would rather not drag, tap the beaker and then tap the balance.', point: ['beaker', 'balance'], done: s => s.items.beaker.on === 'balance' },
    { say: 'Press the ZERO key on the front of the balance.', why: 'The display goes to $0.000$ with the beaker still on it, so from now on it counts only what you add.', point: ['balance'], done: s => s.tools.balance.tare > 10 },
    { say: '**Pour.** Drag the blue water over the beaker and hold it there. Then keep dragging **up** to tip it, until the beaker is about half full.', why: 'The farther up you drag, the faster it runs. Let go to stop.', point: ['blue', 'beaker'], done: s => full(s.items.beaker, 45) },
    { say: 'Pour about a third of the water from the beaker into the flask.', why: 'Drag up only a little and the water trickles.', point: ['beaker', 'flask'], done: s => full(s.items.flask, 12) },
    { say: '**Swirl.** Pick up the flask and shake it from side to side.', why: 'This is how you mix what is in it.', point: ['flask'], done: s => (s.items.flask.swirled || 0) > 0 },
    { say: '**Fill the pipet.** Drag its tip into the beaker, then drag **up** to draw water in.', why: 'A pipet is a glass tube that takes up one exact volume. This one stops by itself at the ring near its top, where it holds $10.00\\ \\mathrm{mL}$.', point: ['pipet', 'beaker'], done: s => s.items.pipet.c.ml > 9.9 || (s.did.drain || 0) > 0 },
    { say: '**Empty the pipet.** Drag it over to the flask, then drag **down** to let the water out.', why: 'If you let go on the way, the pipet keeps what it holds.', point: ['pipet', 'flask'], done: s => (s.did.drain || 0) > 0 && s.items.pipet.c.ml < 0.05 },
    { say: '**Fill the buret.** Drag the blue water to the **top** of it and pour until the water stands above the $0$ line.', why: 'A buret is a tall glass tube with a scale down its side and a tap at the bottom. It lets liquid out and shows how much has gone.', point: ['blue', 'buret'], done: s => levelRead(s.items.buret) <= 0 || (s.did.tap || 0) > 0 },
    { say: 'Drag the flask to the bottom of the buret, under its tap, and let go.', why: 'The flask will catch what runs out.', point: ['flask', 'buret'], done: s => s.items.flask.on === 'buret' },
    { say: '**Open the tap.** Drag the white tap **up** and let water run into the flask until it stands below the $0$ line. Then drag the tap **down** to close it.', why: 'The tap stays where you leave it. Clicking it once lets out a single drop.', point: ['buret'], done: s => (s.did.tap || 0) >= 3 && levelRead(s.items.buret) > 0.5 },
    { say: '**Write down a reading.** In the close-up, find the number level with the **lowest point** of the water\'s curved surface. Type it in the data table and press Enter.', why: 'The numbers get larger going down, because they count what has run out. Each small line is $0.1\\ \\mathrm{mL}$, so judge the second decimal by eye.', point: ['buret'], rows: ['read'], done: (s, r) => r.read !== undefined }
  ],
  result: null, truth: () => 1,
  *run(h) {
    yield* h.put('beaker', 'balance'); h.key('tare', 'balance'); yield; yield* h.pour('blue', 'beaker', 60); yield* h.home('beaker'); yield* h.pour('beaker', 'flask', 20); h.key('swirl', 'flask'); yield; h.key('draw', 'pipet', 'beaker'); yield; h.key('drain', 'pipet', 'flask'); yield;
    yield* h.fillTo('blue', 'buret', 54); yield* h.put('flask', 'buret'); for (let k = 0; k < 8; k++) { h.key('tap', 'buret', null, { n: 0.5 }); yield; } h.record('read');
  }
};
export const LESSON = { LAB, DEBRIEF: null, STAGES: [{ kind: 'do', title: 'Practice', prompt: 'Practice moving things before the first lab. Nothing here is graded.', hints: [], reward: { text: 'Those are all the movements the labs use. **Help**, on the card in every lab, lists them and lets you practice again.' } }] };

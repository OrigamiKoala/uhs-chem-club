/**
 * lab/tour.js — The tour of a lab's screen: what each part is, what goes into it and what is handed in. One part lit at a time, over the student's own lab.
 *
 * Shown once, before the practice bench, and again from Help. `stopsFor` writes the stops for the lab that is open, `placeCard` finds the card a spot clear of what it is about.
 */
const KEY = 'avalon_lab_tour';
export const toured = () => { try { return Boolean(localStorage.getItem(KEY)); } catch (e) { return true; } };
export const tourSeen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* private browsing */ } };
/** A script that drives the browser is shown the tour only when it asks. */
export const tourAsked = () => { try { return localStorage.getItem(KEY) === 'show'; } catch (e) { return false; } };

/** What the student does, and hands in, at each kind of stage. */
export const STAGE_DOES = {
  predict: '**Guess** the answer. A guess is never marked wrong.', do: '**Do the experiment** and fill in the data table.', calc: '**Work out the answer** from your own numbers and type it in.',
  fault: '**Say what one mistake would do** to the result, then watch it happen.', report: '**Compare** your result with the true value.', write: '**Write your own procedure**: the steps you plan to take.', answer: '**Give your answer** to the question.', model: '**Compare** your procedure with one that works.'
};
const STEPS = {
  guided: 'The question is at the top, and the step you are on is under it. When you have done a step, the next one appears by itself.', list: 'The question is at the top, and every step is listed under it. A step gets a tick when you have done it.',
  procedure: 'The question is at the top, and the procedure is under it. Work through it in order.', own: 'The question is at the top, and the procedure you wrote is under it.'
};
/** stopsFor(LAB, STAGES, { loupe: is there a scale to see close up }) -> [{ id, title, html, at (what is lit), tab (a phone's panel) }] */
export function stopsFor(LAB, STAGES, { loupe = true } = {}) {
  const own = LAB.guide === 'own';
  return [
    { id: 'stages', at: '.lab-top', title: `This lab has ${STAGES.length} stages`, list: STAGES.map(s => STAGE_DOES[s.kind]), after: 'The marks along the top show which stage you are on.' },
    { id: 'card', at: '.lab-card', title: 'What to do', text: STEPS[LAB.guide] },
    { id: 'bench', at: 'bench', title: 'The bench', text: `Press on a thing and drag it to pick it up. Let go over the place it belongs.${LAB.guide === 'guided' ? ' The things a step needs have green corners around them.' : ''}` },
    { id: 'data', at: '.lab-data', tab: 'data', title: own ? 'Notebook' : 'Data table', text: own ? 'Your measurements go here. **Record the dials** copies down what every instrument shows, and you can type a reading or a note of your own.' : 'Your measurements go here. **Record** copies the number an instrument is showing. Where there is an empty box, read the scale on the glass yourself, type the number and press Enter.' },
    ...(loupe ? [{ id: 'loupe', at: '.lab-loupe', loupe: true, title: 'Close-up', text: 'Pick up glass that has a fine scale and a close-up of it opens here. Read the scale at the lowest point of the liquid\'s curved surface.' }] : []),
    { id: 'help', at: '[data-do="help"]', title: 'Help', text: 'The first time you need an instrument, you are shown what it is and how it is used. **Help** shows any of them again, and this tour too. **Hint** gives a clue about the stage you are on.' },
    { id: 'submit', at: '[data-do="go"]', title: 'Submit', text: `${LAB.guide === 'guided' ? 'This button appears when every step is done. ' : ''}Press **Submit** to hand in a stage. If something is missing or wrong, it says what, and you can put it right and submit again.` }
  ];
}

/** Where the card goes: beside what is lit if there is room, else over or under it, else inside it at the top. Boxes are { l, t, w, h } in pixels. */
export function placeCard(hole, card, W, H, gap = 16, edge = 12) {
  const cx = Math.max(edge, Math.min(W - card.w - edge, hole.l + hole.w / 2 - card.w / 2)); const cy = Math.max(edge, Math.min(H - card.h - edge, hole.t + Math.min(hole.h / 2 - card.h / 2, 40)));
  for (const [x, y] of [[hole.l + hole.w + gap, cy], [hole.l - gap - card.w, cy], [cx, hole.t + hole.h + gap], [cx, hole.t - gap - card.h]]) if (x >= edge && y >= edge && x + card.w <= W - edge && y + card.h <= H - edge) return [x, y];
  return [cx, Math.max(edge, Math.min(H - card.h - edge, hole.t + gap))];
}

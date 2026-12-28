/**
 * chamber/route.js — A short synthesis planned on one board: the start, what is added at each arrow, the structure a step has to give, and the
 * temperature of the flask it is made in. A site that uses it imports this file in its `index.js`.
 *
 *   kind: 'route'
 *   route  { line: [ITEM], energy: {...} }        ITEMs stand left to right in the order the synthesis runs
 *     { id: 'start', name: 'Start', cards: [CARD] }              a place for a molecule
 *     { id: 'first', name: 'Reagent 1', over: true, cards }      a place on an arrow, for what is added
 *     { id: 'heat', name: 'Flask', over: true, flask: true, note?: 'text on the arrow' }      set with the thermometer: `energy` as in `energy.js`, `ask: 'set'`
 *     { show: 'SMILES', name: 'Target' }                         a molecule that is given
 *     { show: null, name: 'After step 1' }                       one that is not, and is left for the student to work out
 *   CARD   { id, mol: 'SMILES' } or { id, label: 'text' }, and `miss`: why it is wrong, on every card but the right one
 *   answer { route: { start: 'a', ... }, most: 'B', share: 0.85, temp: -78 }        payload { route: { start: 'a', ... }, temp, ran }
 *
 * A place is tapped to open its cards and a card is tapped to put it there. The plan is read from its start, and the first place that is
 * wrong gives the reason. What the flask holds is worked out by `energy.js` from the two barriers; nothing here says which product wins.
 */
import { addKind } from './grade.js';
import { addPanel } from './chamber.js';
import { flask, endMix } from './energy.js';
import { smilesSvg } from '../../ui/molecule-text.js';
import { renderMath } from '../../ui/math.js';
import { esc } from '../../ui/layout.js';

const placesOf = R => R.line.filter(p => p.cards);
const heatOf = R => R.line.find(p => p.flask);

addKind('route', {
  ask: 'Fill every place on the plan, and run the flask.',
  blank: p => !p?.full,
  solution: stage => ({ route: { ...stage.answer.route }, temp: stage.answer.temp, ran: true, full: true }),
  grade(stage, scene, p) {
    const A = stage.answer;
    for (const at of stage.route.line) {
      if (at.cards && p.route[at.id] !== A.route[at.id]) return { ok: false, generic: false, msg: at.cards.find(c => c.id === p.route[at.id])?.miss || 'One place on the plan is still wrong.' };
      if (!at.flask) continue; const m = endMix(stage.route.energy, p.temp); if (m[A.most] >= (A.share || 0.8)) continue;
      return { ok: false, generic: false, msg: m.start > 0.5 ? 'Most molecules have not crossed either barrier. The flask was too cold for the time it had.' : at.miss };
    }
    return { ok: true };
  }
});

addPanel('route', (host, stage, onChange) => {
  const R = stage.route; const heat = heatOf(R); const put = {}; let open = null; let locked = false; let oven = null; let heated = { temp: R.energy.temp, ran: false };
  const face = c => (c.mol ? `<span class="ch-route-mol">${smilesSvg(c.mol)}</span>` : `<span class="ch-route-word">${renderMath(c.label)}</span>`);
  const minus = t => String(t).replace('-', '\u2212');
  host.innerHTML = `<div class="ch-route">
    <div class="ch-route-line" role="group" aria-label="The plan, from its start to its target">${R.line.map(p => {
      if (p.show !== undefined) return `<div class="ch-route-at is-given"><span class="ch-route-name">${esc(p.name)}</span>${p.show ? face({ mol: p.show }) : '<span class="ch-route-word">?</span>'}</div>`;
      return `<button type="button" class="ch-route-at${p.over ? ' is-over' : ''}" data-at="${p.id}" aria-expanded="false"><span class="ch-route-name">${esc(p.name)}</span>${p.note ? `<span class="ch-route-note">${renderMath(p.note)}</span>` : ''}<span class="ch-route-in" data-in="${p.id}"></span></button>`;
    }).join('')}</div>
    <div class="ch-route-tray" data-tray></div>
  </div>`;
  const q = s => host.querySelector(s); const tray = q('[data-tray]');

  function show() {
    for (const p of placesOf(R)) { const c = p.cards.find(k => k.id === put[p.id]); q(`[data-in="${p.id}"]`).innerHTML = c ? face(c) : ''; }
    if (heat) q(`[data-in="${heat.id}"]`).innerHTML = heated.ran ? `<span class="ch-route-word">${minus(heated.temp)} \u00b0C</span>` : '';
    for (const b of host.querySelectorAll('[data-at]')) { const on = b.dataset.at === open; b.classList.toggle('is-open', on); b.setAttribute('aria-expanded', String(on)); b.classList.toggle('is-set', Boolean(put[b.dataset.at]) || (b.dataset.at === heat?.id && heated.ran)); }
    for (const b of tray.querySelectorAll('[data-card]')) { const on = b.dataset.card === put[open]; b.classList.toggle('selected', on); b.setAttribute('aria-checked', String(on)); }
  }
  function lay(id) {
    if (open === id) return; oven?.dispose(); oven = null; open = id; const p = R.line.find(k => k.id === id);
    if (p.flask) {
      tray.innerHTML = '<div class="ch-route-flask"></div>'; const was = { ...heated };
      oven = flask(tray.querySelector('.ch-route-flask'), { energy: R.energy }, () => { if (!oven) return; const now = oven.payload(); heated = { temp: now.temp, ran: now.ran }; show(); onChange(); });
      if (was.ran) oven.set({ temp: was.temp, ran: true }); heated = was; if (locked) oven.lock(true);
    } else {
      tray.innerHTML = `<div class="ch-route-cards${p.cards[0].mol ? ' is-drawn' : ''}" role="radiogroup" aria-label="${esc(p.name)}">${p.cards.map((c, k) => `<button type="button" class="choice-option" role="radio" aria-checked="false" data-card="${esc(c.id)}"${c.mol ? ` aria-label="Drawing ${k + 1}"` : ''}>${face(c)}</button>`).join('')}</div>`;
      for (const b of tray.querySelectorAll('[data-card]')) { b.disabled = locked; b.addEventListener('click', () => { put[open] = b.dataset.card; show(); onChange(); }); }
    }
    show();
  }
  for (const b of host.querySelectorAll('[data-at]')) b.addEventListener('click', () => lay(b.dataset.at));
  const first = R.line.find(p => p.id).id; lay(first);

  return {
    payload: () => ({ route: { ...put }, temp: heated.temp, ran: heated.ran, full: placesOf(R).every(p => put[p.id]) && (!heat || heated.ran) }),
    set(p) { Object.assign(put, p.route); heated = { temp: p.temp, ran: Boolean(p.ran) }; const k = open; open = null; lay(k); onChange(); },
    clear() { for (const k of Object.keys(put)) delete put[k]; heated = { temp: R.energy.temp, ran: false }; open = null; lay(first); },
    lock(on) { locked = on; oven?.lock(on); for (const b of tray.querySelectorAll('[data-card]')) b.disabled = on; },
    dispose() { oven?.dispose(); }
  };
}, { area: 'glass' });

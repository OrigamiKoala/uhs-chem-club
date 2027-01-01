/**
 * bench-practice.js — what a bench asks once its debrief is over.
 *
 * On a computational bench, the guided worked problem opens first, followed by
 * two short practice problems from the question bank. All of it is skippable at
 * every point and gates nothing: the player leaves for the next bench either
 * way. No XP — an answer only moves the cosmetic mastery record the Drill Deck
 * keeps.
 */

import { showModal, closeModal } from './modal.js';
import { esc } from './layout.js';
import { renderMath } from './math.js';
import { session } from '../session.js';
import { getWorld } from '../learn/curriculum.js';
import { benchProblems, benchWorked } from '../learn/bank.js';
import { normalizePractice, recordAnswer, withShuffledOptions, mulberry32 } from '../learn/drills.js';
import { mountWorked } from './worked-problem.js';
import { toggleCalculator, closeCalculator, CALC_ICON } from './calculator.js';

/** True when the bench has anything to ask. */
export function hasBenchPractice(worldId, questId) {
  const world = getWorld(worldId);
  return Boolean(world && (benchProblems(world, questId).length || benchWorked(world, questId)));
}

/**
 * Run the bench's problems in the shared modal. Resolves when the player
 * finishes or skips; it never rejects.
 */
export function runBenchPractice(worldId, questId) {
  const world = getWorld(worldId);
  if (!world || typeof document === 'undefined') return Promise.resolve();
  const rng = mulberry32((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0);
  const problems = benchProblems(world, questId).map(p => withShuffledOptions(p, rng));
  const worked = benchWorked(world, questId);
  if (!problems.length && !worked) return Promise.resolve();

  return new Promise(resolve => {
    let settled = false;
    let view = null;
    const modalEl = document.getElementById('modal-container');
    modalEl?.classList.add('modal-fullscreen-practice');
    const finish = () => {
      if (settled) return;
      settled = true;
      closeCalculator();
      modalEl?.classList.remove('modal-fullscreen-practice', 'modal-worked');
      view?.dispose();
      resolve();
    };
    const leave = () => closeModal(finish);

    const note = (id, ok) => {
      const p = (session.practice = normalizePractice(session.practice));
      recordAnswer(p, id, ok);
      session.savePractice?.();
    };

    function askProblem(n) {
      if (n >= problems.length) { leave(); return; }
      const q = problems[n];
      let picked = null;
      showModal(`
        <div class="quest-modal-head lq-modal-head">
          <div>
            <div class="eyebrow lit">${renderMath(q.questTitle)}${q.beyondAp ? ' · Beyond AP' : ''}</div>
            <h2 id="bp-title" class="section-title">Practice</h2>
          </div>
          <div class="bp-head-right">
            <button type="button" class="btn-secondary quest-btn-sm lq-practice-calc" data-calc title="Open scientific calculator" aria-label="Open scientific calculator">${CALC_ICON}</button>
            <span class="tag live">${n + 1} / ${problems.length}</span>
          </div>
        </div>
        <p class="lq-practice-question">${renderMath(q.question)}</p>
        <div class="lq-practice-options" role="group" aria-label="Answers">
          ${q.options.map((o, idx) => `<button type="button" class="choice-option lq-practice-opt" data-opt="${esc(o.id)}"><span class="lq-practice-opt-key" aria-hidden="true">${String.fromCharCode(65 + idx)}</span><span class="lq-practice-opt-text">${renderMath(o.label)}</span></button>`).join('')}
        </div>
        <div class="lq-practice-feedback" role="status" aria-live="polite"></div>
        <div class="lq-practice-keys">
          <button type="button" class="btn-secondary" data-skip>Skip Set</button>
          <button type="button" class="btn-primary" data-next hidden>Next</button>
        </div>
      `, { labelledBy: 'bp-title', onClose: finish });

      const modal = document.getElementById('modal-container');
      modal.querySelector('[data-calc]')?.addEventListener('click', () => toggleCalculator());
      modal.querySelector('[data-skip]').addEventListener('click', leave);
      modal.querySelectorAll('[data-opt]').forEach(btn => btn.addEventListener('click', () => {
        if (picked !== null) return;
        picked = btn.dataset.opt;
        const ok = picked === q.answer;
        note(q.id, ok);
        modal.querySelectorAll('[data-opt]').forEach(b => {
          if (b.dataset.opt === q.answer) b.classList.add('correct');
          else if (b === btn) b.classList.add('incorrect');
          b.disabled = true;
        });
        modal.querySelector('.lq-practice-feedback').innerHTML = `
          <div class="lq-practice-verdict ${ok ? 'correct' : 'incorrect'}">
            <span class="lq-practice-mark" aria-hidden="true">${ok ? '✓' : '✗'}</span>
            <span class="lq-practice-verdict-body"><strong>${ok ? 'Correct.' : 'Not this one.'}</strong> ${renderMath(q.explanation)}</span>
          </div>`;
        const next = modal.querySelector('[data-next]');
        next.hidden = false;
        next.textContent = n + 1 < problems.length ? 'Next' : 'Finish';
        next.addEventListener('click', () => askProblem(n + 1));
        next.focus({ preventScroll: true });
      }));
    }

    function afterWorked() {
      closeCalculator();
      view?.dispose();
      view = null;
      modalEl?.classList.remove('modal-worked');
      if (problems.length) askProblem(0);
      else leave();
    }

    function startWorked() {
      modalEl?.classList.add('modal-worked');
      showModal('<div id="bp-host" class="bp-host"></div>', { labelledBy: 'bp-title', onClose: finish });
      const host = document.getElementById('bp-host');
      if (!host) { afterWorked(); return; }
      view = mountWorked(host, worked, {
        onDone: () => { note(worked.id, true); afterWorked(); },
        onLeave: afterWorked
      });
    }

    if (worked) startWorked();
    else askProblem(0);
  });
}

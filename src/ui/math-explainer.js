/**
 * math-explainer.js — a worked calculation shown one line at a time.
 *
 * Built for a student who knows what algebra is but loses the thread on a long problem. Every math explainer has the same shape:
 *
 *   find   what the calculation is for, in words ("the heat the water took in, $q$")
 *   key    optional: what each letter stands for, with its unit, so nobody has to remember it
 *   steps  one line of math each, revealed one at a time with "Next step". Every line carries one plain sentence saying what was done
 *          to the line before it AND why. In the newest line, the part that just changed is lit (wrap it in `\hl{...}` in `tex`);
 *          older lines stay on screen, unlit, so the whole chain can be read back.
 *
 * Two places use it:
 *   - the reward card, after a stage is solved (`reward.math`): the stage's own numbers, step by step. It shares the reward card's
 *     explainer spot with `reward.model` / `reward.anim`, and a stage has at most one of them (`verify:mathx`).
 *   - the briefing, before a stage (`briefing.worked`): the same method on a neighbouring case, never this stage's numbers.
 *
 * Spec, as a quest writes it (LaTeX in JS strings needs doubled backslashes):
 *   { find: 'the heat the bath took in, $q$',
 *     key: [['q', 'heat, in J'], ['m', 'mass, in g']],
 *     steps: [{ tex: 'q = C\\,\\Delta T', say: 'Start from the rule that links heat to a temperature rise.' }, ...] }
 * `tex` is raw LaTeX with no `$`; `say`, `find` and the key's words may hold `$...$`. `\cancel{...}` strikes a unit that cancels.
 */

import { renderMath, renderLatexRaw } from './math.js';

/** The lit colour of a change: the signal amber of `tokens.css` (`--accent-amber`). KaTeX takes a literal colour, not a CSS variable. */
const LIT = '#e59b24';

/** `\hl{x}` lit in the newest line, plain in the older ones. */
export function texFor(tex, lit) {
  return String(tex || '').replace(/\\hl\{/g, lit ? `\\textcolor{${LIT}}{` : '{');
}

/** Plain text of a spec, for checks and reports that read a worked case as words. */
export function mathText(spec) {
  if (!spec || typeof spec !== 'object') return '';
  const parts = [spec.find || ''];
  for (const [sym, words] of spec.key || []) parts.push(`${sym} ${words}`);
  for (const st of spec.steps || []) parts.push(texFor(st.tex, false), st.say || '');
  return parts.join(' ');
}

/** True when `spec` has the shape above: a find line and at least two steps, each with math and a reason. */
export function isMathSpec(spec) {
  return Boolean(spec && typeof spec === 'object' && typeof spec.find === 'string' && spec.find.trim()
    && Array.isArray(spec.steps) && spec.steps.length >= 2
    && spec.steps.every(st => st && typeof st.tex === 'string' && st.tex.trim() && typeof st.say === 'string' && st.say.trim()));
}

const stepHtml = (st, lit) => `
  <li class="lq-mathx-step${lit ? ' is-new' : ''}">
    <div class="lq-mathx-eq">${renderLatexRaw(texFor(st.tex, lit), true)}</div>
    <p class="lq-mathx-say">${renderMath(st.say)}</p>
  </li>`;

/**
 * The explainer's markup with the first `shown` steps out. Pure, so a check can render it in Node.
 * @param {object} spec
 * @param {number} [shown=1]
 */
export function mathExplainerHtml(spec, shown = 1) {
  if (!isMathSpec(spec)) return '';
  const n = spec.steps.length;
  const k = Math.max(1, Math.min(n, shown));
  const key = (spec.key || []).filter(e => Array.isArray(e) && e.length >= 2);
  const done = k >= n;
  return `
    <div class="lq-mathx" role="group" aria-label="Worked math">
      <p class="lq-mathx-find"><span class="lq-mathx-tag">Find</span> ${renderMath(spec.find)}</p>
      ${key.length ? `<dl class="lq-mathx-key">${key.map(([sym, words]) => `<div><dt>${renderLatexRaw(sym, false)}</dt><dd>${renderMath(words)}</dd></div>`).join('')}</dl>` : ''}
      <ol class="lq-mathx-steps" aria-live="polite">${spec.steps.slice(0, k).map((st, i) => stepHtml(st, i === k - 1)).join('')}</ol>
      <div class="lq-mathx-keys">
        <span class="lq-mathx-count">Step ${k} of ${n}</span>
        <button type="button" class="btn-secondary lq-mathx-next" data-mathx="${done ? 'again' : 'next'}">${done ? 'Start over' : 'Next step'}</button>
      </div>
    </div>`;
}

/**
 * Put a math explainer into `host` (appended) and run its Next step key.
 * @returns {{dispose(): void}}
 */
export function mountMathExplainer(host, spec) {
  if (!host || !isMathSpec(spec)) return { dispose() {} };
  const wrap = document.createElement('div');
  wrap.className = 'lq-mathx-host';
  let shown = 1;
  const draw = focus => {
    wrap.innerHTML = mathExplainerHtml(spec, shown);
    const key = wrap.querySelector('.lq-mathx-next');
    key?.addEventListener('click', ev => {
      // The bench and the tour listen for keys and clicks of their own; this key belongs to the explainer alone.
      ev.stopPropagation();
      shown = key.dataset.mathx === 'again' ? 1 : shown + 1;
      draw(true);
    });
    if (focus) key?.focus();
    // The newest line is the one to read: keep it in view when the card scrolls.
    if (focus) wrap.querySelector('.lq-mathx-step.is-new')?.scrollIntoView?.({ block: 'nearest' });
  };
  draw(false);
  host.appendChild(wrap);
  return { dispose() { wrap.remove(); } };
}

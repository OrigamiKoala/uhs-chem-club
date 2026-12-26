/**
 * stagerunner.js — The stage loop every table-driven bench quest shares.
 *
 * Tallow's and Ligar's quests each carry their own copy of the same hundred
 * lines: build a `LearnFrame`, load a stage, render the keys and the answer
 * widget, grade on Commit, report a clear, run the debrief, dispose. Lanternfall
 * has nine quests on four instruments, so the loop is written once here and a
 * quest supplies only what is its own: its stage table, its instrument, what
 * its keys do and what its readout says.
 *
 * WHAT IT OWNS
 *   - the `LearnFrame` and its stage lifecycle (load, submit, next, debrief),
 *   - the answer widgets, one implementation each: `number`, `decimal`,
 *     `choice`, `bins`, `order`, `pick`, `table` and `none`,
 *   - the key legend under the keys (`toolNotes`),
 *   - the dial for a tuned lamp, which prints the wavelength it is set to.
 *
 * WHAT IT NEVER DOES
 *   - read an answer. `stage.check(state)` is the quest's, and this passes it
 *     the state the widgets built.
 *   - award XP or touch the campaign rails. Progress goes through `ctx`.
 *
 * The widgets build exactly the state `verify:learn` hands `check()`:
 * `state.number`, `state.decimal`, `state.choice`, `state.bins`, `state.order`
 * and `state.sample`.
 *
 * `order` is a rail the player drags pieces along (`railview.js`); the
 * arrangement on the rail IS `state.order`, and it starts as a fixed shuffle
 * that is never the declared order (`widget.start` names another start when
 * the shuffle happens to land on a stage's answer; `verify:table` checks).
 * `widget.rail: {first, last}` are the plain labels at its left and right end. `table` is the tabletop (`table/`,
 * `engine/table2d.js`): a stage declares `table: {kit, pieces, zones,
 * fixtures, tools}` and `check(state)` reads `state.table`, the `TableState`.
 * Its `choice` mirrors the prediction token, so a prediction is still a choice.
 */

import { LearnFrame, toolNotes, clampSentences } from './frame.js';
import { resolveEncounter } from './foes.js';
import { dialMarkup, bindDial, paintDial } from './dial.js';
import { railMarkup, bindRail } from './railview.js';
import { startArrangement } from '../table/rail.js';
import { createTable, apply as applyTable } from '../table/model.js';
import { attachChoice, choiceOf, pickAction, viewOf } from '../table/choice.js';
import { tourSteps } from '../table/tour.js';
import { getKit } from '../table/kits/index.js';
import { Tabletop, benchesAre3D } from './instruments.js';
import { esc } from '../../ui/layout.js';
import { renderMath } from '../../ui/math.js';
import { soundscape } from '../../audio/soundscape.js';
import { mysteryFor } from '../../story/quest-story.js';
import { consumeIntro } from '../../story/intro-shown.js';

function initStageTable(stage) {
  let t = attachChoice(createTable(stage.table, stage.title), stage.choice, `stage "${stage.title}"`);
  if (Array.isArray(stage.initActions)) {
    for (const act of stage.initActions) t = applyTable(t, act);
  }
  return t;
}

/** The blank answer state every widget builds into. */
export function blankAnswer(stage) {
  const w = stage.widget || {};
  return {
    number: w.type === 'number' ? w.min : null,
    decimal: w.type === 'decimal' ? w.min : null,
    choice: null,
    bins: {},
    // A rail starts in a fixed shuffle, never the declared order: the answer is
    // the arrangement as it stands, so an untouched rail must not be right.
    order: w.type === 'order'
      ? (w.start ? w.start.slice() : startArrangement(w.items.map(o => o.id), stage.title))
      : [],
    picks: [],
    sample: null,
    ...(w.type === 'table' ? { table: initStageTable(stage) } : {})
  };
}

/** What a move changes about a table, as one string: everything but what the last action said and what is in the hand. */
const tableBody = t => JSON.stringify({ ...t, last: null, carry: null });
/** The number a stage's field holds (`stage.entry`), read as a decimal; NaN when it is empty or not a number. */
export const entryNumber = (table, id) => {
  const t = String(table.entries?.[id] ?? '').trim().replace(',', '.');
  if (t === '') return NaN;
  const frac = /^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/.exec(t);
  if (frac) {
    const den = Number(frac[2]);
    return den === 0 ? NaN : Number(frac[1]) / den;
  }
  return Number(t);
};

/**
 * The end state of a table stage from a script of actions (a `SOLUTIONS` or
 * `MISSES` entry), for a quest's `stateFor`. A stage that is not a table
 * passes its overrides through untouched, so a quest can call this for every
 * stage.
 */
export function stateFromScript(stage, overrides) {
  if (!Array.isArray(overrides)) return { ...blankAnswer(stage), ...overrides };
  const base = blankAnswer(stage);
  const table = overrides.reduce((t, action) => applyTable(t, action), base.table);
  return { ...base, table, choice: table.prediction?.token ?? null };
}

/** A decimal kept to the step's own number of places, so 0.1 + 0.2 is 0.3. */
export function roundTo(x, step) {
  const places = Math.max(0, (String(step).split('.')[1] || '').length);
  return Number(x.toFixed(places));
}

/**
 * @param {HTMLElement} container
 * @param {object} ctx the host's context (`reportStage`, `reportComplete`, `exit`, ...)
 * @param {{
 *   STAGES: object[], DEBRIEF: object,
 *   blankState: (stage: object) => object,
 *   setup?: (runner: object) => void,   // builds the instrument, once, before stage one
 *   tableHost?: () => HTMLElement,       // where a table stage draws (default: the instrument host)
 *   room?: string,                       // the named room (`rooms.js`) a table stands in where no world is under it
 *   toolNoteFor?: (id: string, stageNumber: number) => object|null,
 *   onLoad: (stage: object, i: number, runner: object) => void,
 *   onDispose?: () => void,
 *   onWidgetChange?: (runner: object) => void,
 *   onFinish?: () => void,   (after the last stage's reward, in place of the debrief and practice)
 * }} cfg
 */
export function createRunner(container, ctx, cfg) {
  const { STAGES } = cfg;
  const questKey = ctx?.world?.id && ctx?.quest?.id ? `${ctx.world.id}/${ctx.quest.id}` : '';
  let caseAsked = false;
  const frame = new LearnFrame(container, {
    stageCount: STAGES.length,
    rewards: STAGES.map(s => s.reward),
    quest: ctx?.quest,
    world: ctx?.world,
    onSubmit: () => submit(),
    onEntry: (id, value) => act({ type: { entry: id, value } }),
    onNext: () => next(),
    onJump: i => loadStage(i),
    onExit: () => ctx.exit()
  });

  let index = typeof ctx.initialStage === 'number'
    ? Math.max(0, Math.min(ctx.initialStage, STAGES.length - 1))
    : (ctx.isComplete ? 0 : Math.min(ctx.stagesCleared, STAGES.length - 1));
  let cleared = ctx.isComplete ? STAGES.length : ctx.stagesCleared;
  let state = null;
  let busy = false;
  // Set once this visit's answer is accepted: the choice bar then stops taking picks, so the marked answer stays the one graded.
  let answered = false;
  let disposed = false;
  let dialTeardowns = [];
  let railTeardown = null;
  let tabletop = null;
  // UNDO. Every action returns a new table, so taking one back is keeping the one before it: `history` is the tables this stage has been
  // through (oldest first), `holdBase` the table a piece was lifted from, so that Undo takes a whole move back, not just its first tap.
  let history = [];
  let holdBase = null;
  let lastDial = null;
  const UNDO_DEPTH = 60;

  const runner = {
    frame,
    get state() { return state; },
    get index() { return index; },
    get stage() { return STAGES[index]; },
    get busy() { return busy; },
    set busy(v) { busy = v; },
    get disposed() { return disposed; },
    loadStage,
    renderWidget,
    setControls,
    act,
    get tabletop() { return tabletop; },
    readout,
    setPairedReadout: (l, r) => frame.setPairedReadout(l, r),
    plotPoint: (x, y) => frame.plotPoint(x, y),
    logReading: d => frame.logReading(d),
    clack: () => soundscape.playToggleClack?.(),
    dispose
  };

  /* ---------------- lifecycle ---------------- */

  function loadStage(i) {
    index = i;
    answered = false;
    ctx.onStageChange?.(i);
    history = [];
    holdBase = null;
    lastDial = null;
    const stage = STAGES[i];
    state = { ...blankAnswer(stage), ...cfg.blankState(stage) };

    frame.setCleared(cleared);
    frame.setStage({
      ...stage,
      index: i,
      title: stage.title,
      prompt: stage.prompt,
      briefing: stage.briefing,
      hints: stage.hints,
      commitLabel: 'Submit',
      // A stage that declares an `encounter` is a fight (foes.js); one that does
      // not plays exactly as it always has.
      encounter: resolveEncounter(stage)
    });

    cfg.onLoad(stage, i, runner);
    renderWidget();
    syncTabletop(stage);

    // Stage briefings always trigger (including on replay); the generic tabletop Tour only auto-opens on first run.
    const brief = () => {
      if (frame.disposed || index !== i) return;
      if (stage.briefing || (stage.widget?.type === 'table' && !ctx.isComplete && cleared <= i)) frame.showBriefing();
    };
    // A quest opens on its question (`story/quest-story.js` `mystery`), once each time it is opened at stage 1, before
    // any briefing; the debrief answers it.
    // A scene in the world that has just asked it (`three/mystery/director.js`) counts as asking.
    const mystery = i === 0 && !caseAsked && !ctx.skipCaseOpen && questKey && !consumeIntro(questKey) ? mysteryFor(questKey) : '';
    if (mystery && typeof document !== 'undefined' && !globalThis.__LQ_TEST__) {
      caseAsked = true;
      import('../../ui/case-open.js')
        .then(m => m.showCaseOpen({ mystery, title: ctx.quest?.title || '' }))
        .catch(() => null)
        .then(brief);
      return;
    }
    brief();
  }

  function next() {
    // A field check (`src/npc/checks/`) ends on its reward card: no story animation, no practice.
    if (index >= STAGES.length - 1 && cfg.onFinish) { cfg.onFinish(); return; }
    if (index >= STAGES.length - 1) {
      // The quest ends on its story animation, which is Vess's debrief said over a scene (`story/quest-story.js`); a quest that
      // has none yet ends on the debrief card. Either way the player then leaves.
      const key = ctx.world && ctx.quest ? `${ctx.world.id}/${ctx.quest.id}` : null;
      // After the debrief the bench opens its worked problem (on a computational bench) and then asks its two practice
      // problems from the question bank. All of it is skippable and gates nothing; the player leaves either way.
      const leave = () => {
        if (!key || typeof document === 'undefined' || globalThis.__LQ_TEST__) { ctx.exit(); return; }
        import('../../ui/bench-practice.js')
          .then(m => (m.hasBenchPractice(ctx.world.id, ctx.quest.id) ? m.runBenchPractice(ctx.world.id, ctx.quest.id) : null))
          .catch(() => null)
          .then(() => { if (!frame.disposed) ctx.exit(); });
      };
      const card = () => frame.showDebrief(cfg.DEBRIEF, leave);
      if (!key || typeof document === 'undefined') { card(); return; }
      import('../../ui/story-anim.js')
        .then(m => (m.hasStory(key) ? m.playQuestStory(key).then(() => true) : false))
        .catch(() => false)
        .then(played => (played ? leave() : card()));
      return;
    }
    loadStage(index + 1);
  }

  function submit() {
    if (busy) return;
    const stage = STAGES[index];
    const result = stage.check(state);
    if (!result.ok) {
      if (result.notYet) frame.note(result.msg);
      else {
        frame.miss(result.msg);
        // A kit may replay the cause on its instruments (the steps that led to this table), so the reason is seen as well as read.
        try { getKit(state.table?.kit)?.onMiss?.(state.table, result.msg); tabletop?.changed?.(); } catch (err) { /* a replay is never worth a failed submit */ }
      }
      return;
    }
    frame.clearBanner();
    answered = true;
    if (index + 1 > cleared) {
      cleared = index + 1;
      ctx.reportStage(index);
    }
    // A predict stage keeps the guess for the stage that tests it (`predict.js`).
    try { stage.onClear?.(state); } catch (err) { /* a guess is never worth a failed stage */ }
    frame.setCleared(cleared);
    frame.clear({ ...stage.reward, last: index === STAGES.length - 1 });
    if (index === STAGES.length - 1) ctx.reportComplete();
  }

  /* ---------------- keys ---------------- */

  /**
   * Put the stage's keys under the prompt. `parts` is HTML the quest built from
   * its own keys; the legend for any key that needs one is added here, and every
   * `[data-tool]` button is wired to `onTool`.
   */
  function setControls(parts, onTool, extra = {}) {
    const stage = STAGES[index];
    dialTeardowns.forEach(t => t());
    dialTeardowns = [];
    const legend = toolNotes(
      (stage.controls || []).map(id => cfg.toolNoteFor?.(id, index + 1)).filter(Boolean)
    );
    frame.setControls(`${parts.join('')}${legend}`);
    // A harness may ask to hear the stage's tool handler (tools/verify-quest-run.mjs).
    globalThis.__LQ_TEST__?.tool?.(onTool);
    const host = frame.el.controls;
    host.querySelectorAll('[data-tool]').forEach(btn => {
      btn.addEventListener('click', () => onTool?.(btn.dataset.tool, btn));
    });
    if (extra.dials) runner.bindDials(extra.dials);
  }

  /* ---------------- dials ----------------

     A bench can carry more than one dial (a lamp's wavelength and its
     brightness), so each lives in its own wrapper and is bound and painted
     through that wrapper; the shared dial helpers look for the first knob in
     whatever element they are handed. */

  /** Markup for one dial in its own wrapper. */
  runner.dialHtml = (id, o) =>
    `<div class="lq-dialwrap" data-dialwrap="${id}">${dialMarkup({ ...o, id: `dial-${id}` })}</div>`;

  /** Wire every dial the stage drew: `{ id: { min, max, onChange } }`. */
  runner.bindDials = specs => {
    for (const [id, spec] of Object.entries(specs || {})) {
      const wrap = frame.el.controls.querySelector(`[data-dialwrap="${id}"]`);
      if (wrap) dialTeardowns.push(bindDial(wrap, spec));
    }
  };

  /** Turn a dial's cap to `value`. `text` replaces the printed readout (a wavelength in nm). */
  runner.paintDial = (id, value, { min, max, text } = {}) => {
    const wrap = frame.el.controls.querySelector(`[data-dialwrap="${id}"]`);
    if (!wrap) return;
    paintDial(wrap, value, { min, max });
    if (text != null) {
      const readout = wrap.querySelector('.lq-dial-value');
      if (readout) readout.textContent = text;
    }
  };

  /* ---------------- readout ---------------- */

  function readout(head, body, opts = {}) {
    if (head == null) {
      frame.setReadout(`
        <div class="lq-readout-card lq-readout-idle">
          <div class="lq-readout-head">${renderMath(opts.idleHead || 'Bench // standby')}</div>
          <p class="lq-readout-line">${renderMath(clampSentences(opts.idle || '', 2))}</p>
        </div>
      `);
      return;
    }
    frame.setReadout(`
      <div class="lq-readout-card">
        <div class="lq-readout-head">${renderMath(head)}</div>
        ${opts.code ? `<div class="lq-readout-code">${renderMath(opts.code)}</div>` : ''}
        <p class="lq-readout-line">${renderMath(clampSentences(body, 2))}</p>
      </div>
    `);
  }

  /* ---------------- answer widgets ---------------- */

  function renderWidget() {
    const stage = STAGES[index];
    const w = stage.widget;
    railTeardown?.();
    railTeardown = null;
    // The table is its own picture (the instrument host); it asks no widget.
    if (!w || w.type === 'none' || w.type === 'table') { frame.setWidget(''); return; }

    const changed = () => cfg.onWidgetChange?.(runner);

    if (w.type === 'number' || w.type === 'decimal') {
      const key = w.type;
      const step = w.step || 1;
      const show = v => (w.type === 'decimal' ? roundTo(v, step).toFixed(Math.max(0, (String(step).split('.')[1] || '').length)) : String(v));
      frame.setWidget(`
        <div class="lq-answer">
          <span class="form-label">${renderMath(w.label)}</span>
          <div class="lq-number">
            <button type="button" class="btn-secondary quest-btn-sm" data-num="-1" aria-label="Lower">&minus;</button>
            <span class="lq-number-value" aria-live="polite">${show(state[key])}</span>
            <button type="button" class="btn-secondary quest-btn-sm" data-num="1" aria-label="Raise">+</button>
          </div>
          <p class="form-help">Steps of ${step}, between ${w.min} and ${w.max}.</p>
        </div>
      `);
      frame.el.widget.querySelectorAll('[data-num]').forEach(btn => {
        btn.addEventListener('click', () => {
          const next = state[key] + Number(btn.dataset.num) * step;
          state[key] = roundTo(Math.max(w.min, Math.min(w.max, next)), step);
          frame.el.widget.querySelector('.lq-number-value').textContent = show(state[key]);
          runner.clack();
          changed();
        });
      });
      return;
    }

    if (w.type === 'choice') {
      frame.setWidget(`
        <div class="lq-answer">
          <span class="form-label">${renderMath(w.label)}</span>
          <div class="lq-bin-keys">
            ${w.options.map(o => `
              <button type="button" class="choice-option lq-bin-key" data-choice="${esc(o.id)}">
                <span class="lq-bin-label">${renderMath(o.label)}</span>
                ${o.note ? `<span class="lq-bin-note">${renderMath(o.note)}</span>` : ''}
              </button>
            `).join('')}
          </div>
        </div>
      `);
      frame.el.widget.querySelectorAll('[data-choice]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.choice = btn.dataset.choice;
          frame.el.widget.querySelectorAll('[data-choice]')
            .forEach(o => o.classList.toggle('selected', o === btn));
          runner.clack();
          changed();
        });
      });
      return;
    }

    if (w.type === 'bins') {
      const rows = w.rows || w.items || stage.samples || [];
      frame.setWidget(`
        <div class="lq-answer">
          <span class="form-label">${renderMath(w.label || 'Your answer')}</span>
          <div class="lq-bins">
            ${rows.map(r => `
              <div class="lq-bin-row" data-row="${esc(r.id)}">
                <span class="lq-bin-sample">${renderMath(r.label)}</span>
                <div class="lq-bin-keys">
                  ${(w.bins || []).map(b => `
                    <button type="button" class="choice-option lq-bin-key" data-bin="${esc(b.id)}">
                      <span class="lq-bin-label">${renderMath(b.label)}</span>
                      ${b.note ? `<span class="lq-bin-note">${renderMath(b.note)}</span>` : ''}
                    </button>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `);
      frame.el.widget.querySelectorAll('[data-bin]').forEach(btn => {
        btn.addEventListener('click', () => {
          const row = btn.closest('[data-row]');
          state.bins[row.dataset.row] = btn.dataset.bin;
          row.querySelectorAll('[data-bin]').forEach(o => o.classList.toggle('selected', o === btn));
          runner.clack();
          changed();
        });
      });
      return;
    }

    if (w.type === 'order') {
      frame.setWidget(railMarkup(w, state.order));
      const rail = bindRail(frame.el.widget, {
        items: w.items,
        order: state.order,
        // The arrangement on the rail is the answer, in the shape every
        // `check()` already reads.
        onOrder: order => { state.order = order; },
        onMoved: () => { runner.clack(); changed(); }
      });
      railTeardown = rail.dispose;
      return;
    }

    if (w.type === 'multi') {
      frame.setWidget(`
        <div class="lq-answer">
          <span class="form-label">${renderMath(w.label)}</span>
          <div class="lq-bin-keys">
            ${w.options.map(o => `
              <button type="button" class="choice-option lq-bin-key" data-multi="${esc(o.id)}" aria-pressed="false">
                <span class="lq-bin-label">${renderMath(o.label)}</span>
                ${o.note ? `<span class="lq-bin-note">${renderMath(o.note)}</span>` : ''}
              </button>
            `).join('')}
          </div>
          <p class="form-help">Pick every one that applies.</p>
        </div>
      `);
      frame.el.widget.querySelectorAll('[data-multi]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.multi;
          const at = state.picks.indexOf(id);
          if (at >= 0) state.picks.splice(at, 1); else state.picks.push(id);
          btn.classList.toggle('selected', at < 0);
          btn.setAttribute('aria-pressed', String(at < 0));
          runner.clack();
          changed();
        });
      });
      return;
    }

    if (w.type === 'pick') {
      frame.setWidget(`
        <div class="lq-answer">
          <span class="form-label">${esc(w.label || 'Logged')}</span>
          <div class="lq-answer-value">${state.sample ? esc(labelOf(state.sample)) : '—'}</div>
          <p class="form-help">${esc(w.help || 'Tap a sample on the bench to pick it.')}</p>
        </div>
      `);
    }
  }

  function labelOf(id) {
    const stage = STAGES[index];
    const bench = stage.rigs || stage.samples || stage.specimens || stage.boxes || [];
    return bench.find(b => b.id === id)?.label || id;
  }

  /** Quests call this from `onSelect` when the widget is `pick`. */
  runner.pick = id => {
    state.sample = id;
    if (STAGES[index].widget?.type === 'pick') renderWidget();
  };

  /* ---------------- the table ----------------

     A table stage is graded on `state.table`. Every view dispatches here, and
     `apply` (table/model.js) is the only thing that changes it. */

  /** Put a table on the bench again (an undo, a restart) and tell everything that shows it. */
  function showTable(table) {
    state.table = table;
    state.choice = table.prediction?.token ?? null;
    frame.clearBanner();
    tabletop?.setState?.(viewOf(state.table), { undo: history.length });
    showChoice();
    const e = STAGES[index]?.entry;
    if (e) frame.setEntry(table.entries?.[e.id] ?? '');
    cfg.onWidgetChange?.(runner);
    return state.table;
  }

  /** Take the last move back: a piece in the hand is put down where it was first, then the move before it. */
  function undo() {
    const prev = holdBase || history.pop();
    holdBase = null;
    lastDial = null;
    return prev ? showTable(prev) : state.table;
  }

  /** Clear the table to how the stage opened. The table it had is kept, so even this can be undone. */
  function restart() {
    const stage = STAGES[index];
    history.push(holdBase || state.table);
    holdBase = null;
    lastDial = null;
    frame.unsolve?.();
    return showTable(initStageTable(stage));
  }

  /** Dispatch one table action; returns the new `TableState`. */
  function act(action) {
    if (!state?.table) return null;
    const verb = action && typeof action === 'object' ? Object.keys(action)[0] : null;
    if (verb === 'undo') return undo();
    if (verb === 'restart') return restart();
    if (verb && verb !== 'type') frame.clearBanner();
    const before = state.table;
    const after = applyTable(before, action);
    if (verb === 'pick') {
      // The start of a move: remember the table it began from.
      if (action.pick && !before.carry.held) holdBase = before;
      else if (!action.pick && holdBase && !after.carry.held) holdBase = null;
    } else {
      const moved = tableBody(before) !== tableBody(after);
      // A dial dragged is many `setDial`s in a second: one step back, not forty.
      const dialKey = verb === 'setDial' ? `${action.setDial.fixture}.${action.setDial.dial}` : verb === 'type' ? `entry.${action.type.entry}` : null;
      const same = dialKey && lastDial && lastDial.key === dialKey && Date.now() - lastDial.t < 1500;
      if (moved && !same) {
        history.push(holdBase || before);
        if (history.length > UNDO_DEPTH) history.shift();
      }
      lastDial = dialKey ? { key: dialKey, t: Date.now() } : null;
      holdBase = null;
    }
    state.table = after;
    state.choice = state.table.prediction?.token ?? null;
    // A pair that does not hold drifts apart, and the planner's reason is on screen before anything
    // else answers (a stage that grades the reason itself sets `table.opts.explain: false`).
    const last = state.table.last;
    if (last?.verb && last.joined === false && last.reason && state.table.opts?.explain !== false) frame.note(last.reason);
    else if ((last?.verb === 'run' || last?.verb === 'place') && last.ok === false && last.reason) frame.note(last.reason);
    else if (last?.joined === true || last?.verb === 'split' || (last?.ok === true && (last.verb === 'place' || last.verb === 'run' || last.verb === 'setDial' || last.verb === 'pick' || last.verb === 'predict' || last.verb === 'reorder'))) frame.clearBanner();
    tabletop?.setState?.(viewOf(state.table), { undo: history.length });
    showChoice();
    cfg.onWidgetChange?.(runner);
    return state.table;
  }

  /** The choice bar above Submit (`table/choice.js`): the stage's answer cards as buttons, the one in the slot marked. */
  function showChoice() {
    const c = STAGES[index]?.widget?.type === 'table' ? choiceOf(state?.table) : null;
    frame.setChoice?.(c, id => {
      if (answered) return;
      const action = state?.table && pickAction(state.table, id);
      if (action) { runner.clack(); act(action); }
    });
  }

  /** Build the tabletop for a table stage, or take it down when the stage is not one. */
  function syncTabletop(stage) {
    if (stage.widget?.type !== 'table') {
      frame.setChoice?.(null);
      frame.setTourSteps(null);
      tabletop?.dispose();
      tabletop = null;
      frame.setTableMode(false);
      return;
    }
    if (!tabletop) {
      // BUILT (T4): the card gives way to a prompt strip and a foot dock while the
      // player is leaned in over the plate (frame.js table mode). Drawn: the
      // tabletop is part of the deck, as every other widget is.
      const built = benchesAre3D();
      if (built) {
        frame.setTableMode(true, {
          onStand: () => tabletop?.leaveLean?.(),
          onLean: () => tabletop?.leanIn?.()
        });
      }
      tabletop = Tabletop(cfg.tableHost ? cfg.tableHost() : frame.instrumentHost, {
        onAction: action => { runner.clack(); act(action); },
        // Tools the stage names are keys on the table; the legend is the quest's.
        tools: stage.table.tools || [],
        toolHost: built ? frame.el.tableKeys : undefined,
        onLeanChange: leaning => frame.setLeaning(leaning),
        onCarry: label => frame.setCarry(label),
        // A quest with no world under it stands its table in a room of its own (`rooms.js`).
        room: cfg.room,
        // Whose benches these are (`unit03`): a kit dresses its pieces in that world's own gear (`ligar-props.js`).
        skin: ctx?.world?.id || cfg.skin || (typeof location !== 'undefined' && location.hash.match(/unit\d+/)?.[0]) || null
      });
    }
    // The choice bar first: the table is framed in the glass it leaves.
    showChoice();
    tabletop.setState(viewOf(state.table), { stageIndex: index, newStage: true, undo: history.length });
    // A built bench takes a while to stand up; say so until its first frames are drawn, so a black pane is not read as a broken one.
    if (benchesAre3D() && typeof document !== 'undefined' && !(tabletop.elapsed > 0.1) && !document.querySelector('.lq-building')) {
      const note = document.createElement('p');
      note.className = 'lq-building';
      note.setAttribute('role', 'status');
      note.textContent = 'Building the bench';
      document.body.appendChild(note);
      const t0 = Date.now();
      const poll = setInterval(() => {
        // `elapsed` only counts once the world has loaded and the table is being drawn.
        if (disposed || !tabletop || tabletop.elapsed > 0.1 || Date.now() - t0 > 60000) { clearInterval(poll); note.remove(); }
      }, 100);
    }
    // The Tour explains each instrument and kind of piece on this stage's table.
    // A briefing teaches before the stage that needs it (at most two sentences, with an optional worked case as `worked`, a math explainer spec); it is the Tour's first step on any stage that has one.
    const briefIntro = typeof stage.briefing === 'string' ? stage.briefing : (stage.briefing?.parts || stage.briefing?.body);
    frame.setTourSteps(stage.noTour ? [] : tourSteps(viewOf(state.table), briefIntro ? { intro: briefIntro, speaker: stage.briefing?.speaker || 'Vess', worked: stage.briefing?.worked || null, fx: stage.briefing?.fx || null, see: stage.briefing?.see || null } : {}), viewOf(state.table), tabletop);
  }

  // Ctrl+Z (or Cmd+Z) is Undo on a table, wherever the focus is except a field being typed in.
  const onUndoKey = e => {
    if (!(e.key === 'z' || e.key === 'Z') || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    if (!state?.table || STAGES[index]?.widget?.type !== 'table') return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    e.preventDefault?.();
    act({ undo: true });
  };
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('keydown', onUndoKey);

  /* ---------------- go ---------------- */

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('keydown', onUndoKey);
    dialTeardowns.forEach(t => t());
    railTeardown?.();
    tabletop?.dispose();
    tabletop = null;
    frame.setTableMode(false);
    cfg.onDispose?.();
    frame.dispose();
    if (typeof window !== 'undefined' && window.__lqRunner?.frame === frame) delete window.__lqRunner;
  }

  globalThis.__LQ_TEST__?.runner?.(runner);
  cfg.setup?.(runner);

  /**
   * The first stage is loaded by `start()`, called by the quest once it holds
   * the runner. Loading it here would run the quest's own `onLoad` before the
   * quest's `runner` variable was assigned, and anything in it that reads the
   * runner would fault on the first stage of every quest.
   */
  runner.start = () => { if (!disposed) loadStage(index); };
  // Development / automation only: open any stage (`__lqStage(n)`, 1-based) or drive the active stage (`__lqRunner`).
  if ((import.meta.env?.DEV || (typeof navigator !== 'undefined' && navigator.webdriver)) && typeof window !== 'undefined') {
    window.__lqStage = n => { if (!disposed) loadStage(n - 1); };
    window.__lqRunner = {
      loadStage: n => { if (!disposed) loadStage(n); },
      act: action => { if (!disposed) act(action); },
      submit: () => { if (!disposed) submit(); },
      next: () => { if (!disposed) next(); },
      setState: patch => { if (!disposed) { Object.assign(state, patch); renderWidget(); syncTabletop(STAGES[index]); } },
      state: () => state,
      stage: () => STAGES[index],
      index: () => index,
      frame
    };
  }
  return runner;
}

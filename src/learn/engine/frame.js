/**
 * frame.js — The chrome a Learn quest is played inside.
 *
 * Every Learn quest needs the same furniture: a rail of stage lamps, a briefing
 * you can reopen, a prompt, a readout, whatever the stage's answer widget is, a
 * Commit key, a miss banner that names what went wrong, and a reward card that
 * appears only AFTER the solve. This builds all of it and hands the quest module
 * the empty regions it fills.
 *
 * What the frame does NOT do: chemistry, grading or content. It never sees an
 * answer. The quest module calls `clear()` or `miss()` and the frame reacts.
 *
 * The hint ladder here is the same bargain the campaign strikes (CLAUDE.md,
 * "Hints are earned, not bought"): rung 1 is free, rung 2 opens after one miss or
 * 45 seconds of looking, rung 3 after two misses. Nobody is stranded, and nobody
 * is handed the answer before they have looked. Hints cost nothing, because this
 * track pays nothing — there is no currency here to tax.
 */

import { showModal, closeModal } from '../../ui/modal.js';
import { esc } from '../../ui/layout.js';
import { renderMath, stripMath } from '../../ui/math.js';
import { mountMathExplainer } from '../../ui/math-explainer.js';
import { soundscape } from '../../audio/soundscape.js';
import { session } from '../../session.js';
import { phoneView } from '../../ui/phone-view.js';
import { createTransmissionElement } from '../../ui/transmission.js';
import { benchDeployment, activeBenchViewer, onBenchViewer } from './bench-host.js';
import { benchesAre3D } from './instruments.js';
import { mirrorBenchKeys } from './bench-keys.js';
import { mirrorBenchReadings } from './bench-readings.js';
import { Encounter } from './encounter.js';
import { storyFor } from './stage-story.js';
import { mysteryFor } from '../../story/quest-story.js';
import { glossaryFor, needsFor } from '../glossary/index.js';
import { getKit } from '../table/kits/index.js';
import { fixtureLayout } from '../table/layout.js';
import { hasConcept, CONCEPTS, progressAt, paintConcept, LOGICAL_W, LOGICAL_H } from '../concepts/index.js';
import { PRIMERS } from './primers.js';
import { BenchLog } from './benchlog.js';
import { FormulaSlate } from './slate.js';
import { TrendPlot, pairedReadoutMarkup } from './trendplot.js';
import {
  PanelRig, createBenchAnchor, createPanelGantry, disposeGantry
} from '../../three/world-ui.js';

const RUNG2_AFTER_MS = 45000;

const CALC_ICON = '<svg class="lq-calc-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>';

function escSuper(s) {
  return renderMath(s);
}

/**
 * The key legend: what every control on this stage's plate actually DOES, in
 * one plain sentence each.
 *
 * A KEY WHOSE LABEL DOES NOT SAY WHAT IT DOES CARRIES ONE SENTENCE. A key
 * reading "Read Needle" tells a player who has never seen a needle nothing at
 * all, and a prompt that then asks them to read one is asking them to already
 * know — so that one gets a line, beside the key, for as long as the stage
 * offers it, not once, not in a tooltip, and not only in a hint they have to
 * earn.
 *
 * A KEY WHOSE LABEL DOES SAY IT CARRIES NOTHING. "Tip Sample" tips the sample.
 * "Strike It" strikes it. "Reset Sample" resets the sample. Every bench once
 * opened with a panel of such sentences restating its own key caps back at the
 * player, which is a manual standing between them and the instrument and
 * teaches nothing pressing the key once would not. A quest declines a legend by
 * leaving the control out of its `TOOL_TEXT`, and this returns nothing at all
 * rather than an empty "What these do" heading.
 *
 * `verify:learn` still runs every legend that EXISTS through the same
 * withheld-vocabulary gate as every other player-facing string.
 *
 * @param {Array<{key: string, what: string}>} items
 */
export function toolNotes(items) {
  const list = (items || []).filter(it => it && it.key && it.what);
  if (!list.length) return '';
  // Where the bench is built, the keys this legend names are no longer beside
  // it: they are engraved caps on the bench (see `bench-keys.js`), and "these"
  // would point at nothing. The legend says where they went.
  const heading = benchesAre3D() ? 'Keys on the bench' : 'What these do';
  return `
    <div class="lq-tool-notes">
      <span class="form-label">${heading}</span>
      <dl>
        ${list.map(it => `
          <div class="lq-tool-note">
            <dt>${renderMath(it.key)}</dt>
            <dd>${renderMath(it.what)}</dd>
          </div>
        `).join('')}
      </dl>
    </div>
  `;
}

/**
 * A sorting answer, laid out as a matrix rather than a stack.
 *
 * A bins widget asks the same question of every sample on the bench — "which
 * of these is it?" — and every quest draws it the plain way: each sample's row
 * carries every bin's key, and every key carries its label AND its one-line
 * note. Four pairs sorted three ways was twelve full-width two-line keys, and
 * the same three notes printed four times over pushed Commit a screen and a
 * half below the prompt. The notes are the same on every row, so they are
 * read once: this lifts them into a legend over the rows, ties each key to
 * its line with `aria-describedby`, and marks the list so the stylesheet can
 * lay each row out as one line of short keys beside the sample's name.
 *
 * Nothing is re-authored. The keys, their data attributes and the quest's own
 * handlers are exactly the ones the quest wrote; a row of one sample, where
 * nothing repeats, is left alone.
 *
 * @param {HTMLElement} root the answer region, just filled
 */
let legendSeq = 0;
function compactBins(root) {
  root?.querySelectorAll?.('.lq-bins').forEach(list => {
    const rows = list.querySelectorAll('.lq-bin-row');
    if (rows.length < 2) return;
    const lines = [];
    const ids = new Map();
    rows[0].querySelectorAll('.lq-bin-key').forEach(key => {
      const bin = key.dataset.bin;
      // The quest's own rendered markup is copied, not its text: a label or note holding a formula keeps its KaTeX.
      const labelEl = key.querySelector('.lq-bin-label');
      const noteEl = key.querySelector('.lq-bin-note');
      const label = labelEl?.innerHTML.trim();
      const note = noteEl?.innerHTML.trim();
      if (!bin || !labelEl?.textContent.trim() || !noteEl?.textContent.trim() || ids.has(bin)) return;
      const id = `lq-bin-legend-${++legendSeq}`;
      ids.set(bin, id);
      lines.push(`<div class="lq-bin-legend-line" id="${id}"><dt>${label}</dt><dd>${note}</dd></div>`);
    });
    if (!lines.length) return;
    list.insertAdjacentHTML('beforebegin', `<dl class="lq-bin-legend">${lines.join('')}</dl>`);
    list.classList.add('lq-bins-matrix');
    list.querySelectorAll('.lq-bin-key').forEach(key => {
      const id = ids.get(key.dataset.bin);
      if (id) key.setAttribute('aria-describedby', id);
    });
  });
}

/**
 * What a quest's chosen key looks like, read back for a screen reader.
 *
 * Every quest marks a selection the same two ways: `selected` on an answer key
 * (`[data-choice]`, `[data-bin]`, `[data-choice-val]`) and `lit` on a view key
 * (`[data-field]`). Those keys are toggles, so each carries `aria-pressed` from
 * the moment it is drawn, false until the class says otherwise. Any other
 * button that picks up one of those classes is treated the same way. The dial
 * is left alone: its lit segments are a gauge, not keys.
 */
const TOGGLE_KEYS = '[data-choice], [data-bin], [data-choice-val], [data-field]';

function syncPressed(root) {
  root?.querySelectorAll?.('button').forEach(btn => {
    if (btn.closest('.lq-dial')) return;
    const on = btn.classList.contains('selected') || btn.classList.contains('lit');
    if (!on && !btn.hasAttribute('aria-pressed') && !btn.matches(TOGGLE_KEYS)) return;
    const value = on ? 'true' : 'false';
    if (btn.getAttribute('aria-pressed') !== value) btn.setAttribute('aria-pressed', value);
  });
}

/**
 * A stepper's "Lower" and "Raise" say nothing about WHAT they lower. Each is
 * named after the field it sits under, using that field's own visible label,
 * so a screen reader hears "Lower crossed grains" where the eye reads a minus
 * sign under "Crossed grains". A key a quest already named is left as it is.
 */
function nameSteppers(root) {
  root?.querySelectorAll?.('.lq-number').forEach(num => {
    const label = num.closest('.lq-answer')?.querySelector('.form-label')?.textContent.trim();
    if (!label) return;
    // "Crossed grains" reads as "Lower crossed grains"; a label that opens on a
    // code or an acronym ("CAT number") keeps its capitals.
    const field = /^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label;
    num.querySelectorAll('button[data-num]').forEach(btn => {
      const verb = btn.getAttribute('aria-label');
      if (verb === 'Lower' || verb === 'Raise') btn.setAttribute('aria-label', `${verb} ${field}`);
    });
  });
}

/**
 * Where each region of the frame is bolted, in the bench's own local frame.
 *
 * Read these against the station layout in `bench3d.js`: stations run along x at
 * 0.92 m centres with their trays at z = 0, so every screen here sits behind
 * them (z negative) and above them, cantilevered off the gantry. Nothing
 * overlaps the working surface, and no two panels overlap each other — the same
 * physics the props on the flat are held to.
 *
 * `px` is the authored CSS size. Dividing by PX_PER_M (760) gives the physical
 * size, so the deck below is a 0.74 x 0.87 m console screen: big enough to read
 * standing at the bench, small enough to belong to it.
 *
 * THE SCREENS HANG LOWER THAN THEY USED TO, AND THAT IS A FIX, NOT A TASTE.
 * The gantry was tall enough that the tops of all four plates came out above
 * the fixed HUD band — the player saw the bottom half of a briefing with no way
 * to scroll the world to reach the rest of it, because a CSS3D plane is not
 * clipped and gives no sign that anything is missing. `npm run verify:bench`
 * now measures every plate through the real projection at every aspect the
 * product supports and fails the build if one runs under the chrome.
 *
 * They are also FIXED. Nothing animates a panel's height, and nothing may: a
 * readout that drifts up and down while you are reading it is the instrument
 * moving, which no instrument does.
 */
export const PANEL_LAYOUT = {
  comms: {
    widthPx: 700, heightPx: 460,
    position: [0, 1.46, -0.44], rotation: [0, 0, 0], tilt: -0.06,
    designator: 'CMS-00'
  }
};

/**
 * At most `n` sentences of `text`, for a bench readout. Never use it on a reward or a briefing: a sentence it drops is one the
 * student never sees and the writer never hears about. Those are kept short where they are written (`verify:math`, check 8).
 */
export function clampSentences(text, n) {
  // A sentence ends at a stop followed by a space: the point in "1.5 L" or "8.31" does not end one.
  // Math (`$...$`) is set aside first, so a stop inside a formula never cuts it in half.
  const held = [];
  const plain = String(text || '').trim().replace(/\$\$[\s\S]+?\$\$|\$[^$]+\$/g, m => `\u0000${held.push(m) - 1}\u0000`);
  const parts = plain.split(/(?<=[.!?]["')\]]*)\s+/);
  return parts.slice(0, n).join(' ').trim().replace(/\u0000(\d+)\u0000/g, (_, i) => held[Number(i)]);
}

export class LearnFrame {
  /**
   * @param {HTMLElement} container the host screen's mount point
   * @param {{
   *   stageCount: number,
   *   speaker?: string,
   *   onSubmit: () => void,
   *   onNext: () => void,
   *   onJump?: (stageIndex: number) => void,
   *   onExit: () => void
   * }} opts
   */
  constructor(container, opts) {
    this.container = container;
    this.opts = opts;
    this.stageCount = opts.stageCount;
    this.cleared = 0;
    this.stage = null;
    this.misses = 0;
    this.rung = 0;
    this.solved = false;
    this.openedAt = 0;
    this.disposed = false;
    // The reward card of every stage, by index, as the frame learns them: from
    // `opts.rewards` if the quest hands over the whole list, from a stage that
    // carries its `reward`, and from every `clear()`. Findings gathers these up.
    this.findings = Array.isArray(opts.rewards) ? opts.rewards.slice() : [];

    this.build();
  }

  build() {
    // THE PANEL FOLDS AWAY ONLY WHERE THERE IS SOMETHING BEHIND IT. Over a bench
    // built in the world, hiding the panel hands the player the whole glass and
    // the instrument they are standing at. On a page-tier bench the instrument
    // IS the page, and folding the panel folded the instrument away with it.
    this.canHidePanel = Boolean(this.container.closest?.('.learn-quest-overworld'));

    // The way out is the host bar's "Leave Bench" link (screens/learn-quest.js),
    // which is on screen whether the panel is folded or not. The frame carries
    // no second exit: three ways out of one bench was two too many.
    this.container.innerHTML = `
      <section class="lq">
        <div class="lq-rail" role="group" aria-label="Stages">
          ${Array.from({ length: this.stageCount }, (_, i) =>
            `<button type="button" class="lq-lamp" data-lamp="${i}" disabled><em>${String(i + 1).padStart(2, '0')}</em></button>`
          ).join('')}
        </div>

        <div class="lq-dock-bar hidden" id="lq-dock-bar">
          <button type="button" class="btn-secondary quest-btn-sm lq-reopen-btn stage-reopen-btn" data-act="open-panel" title="Open stage panel" aria-label="Open stage panel">Stage Panel</button>
          <button type="button" class="btn-secondary quest-btn-sm lq-dock-calc" data-act="calc" title="Open scientific calculator" aria-label="Open scientific calculator">${CALC_ICON}</button>
          <button type="button" class="btn-primary quest-btn-sm lq-dock-commit" data-act="submit" title="Submit answer">Submit</button>
        </div>

        <div class="lq-body">
          <div class="lq-stage">
            <div class="lq-stage-head">
              <div class="lq-stage-id">
                <h2 class="lq-stage-title"></h2>
                <span class="eyebrow lq-stage-count"></span>
              </div>
              <div class="lq-stage-actions"></div>
            </div>
            <div class="lq-prompt-strip" aria-hidden="true"></div>
            <div class="lq-controls"></div>
            <div class="lq-scope"></div>
          </div>

          <aside class="lq-deck plate">
            <div class="lq-prompt"></div>
            <div class="lq-bench-guide" hidden></div>
            <div class="lq-foe" hidden></div>
            <div class="lq-deck-body">
              <div class="lq-readout"></div>
              <div class="lq-trendplot-slot" hidden></div>
              <div class="lq-device-slot" hidden><div class="lq-trendplot-panel"><canvas class="lq-device-canvas" width="360" height="120"></canvas></div></div>
              <div class="lq-benchlog-slot" hidden></div>
              <div class="lq-slate-host" hidden></div>
              <div class="lq-widget"></div>
              <div class="lq-hints"></div>
            </div>
            <div class="lq-deck-foot">
              <div class="lq-banner" role="status" aria-live="polite"></div>
              <div class="lq-pickbar" role="radiogroup" hidden></div>
              <div class="lq-actions">
                <button type="button" class="btn-secondary lq-hint-key" data-act="hint">Hint</button>
                <button type="button" class="btn-secondary lq-calc-key" data-act="calc" title="Open scientific calculator" aria-label="Open scientific calculator">${CALC_ICON}</button>
                <button type="button" class="btn-primary lq-commit" data-act="submit">Submit</button>
              </div>
            </div>
          </aside>
        </div>
      </section>
    `;

    const q = sel => this.container.querySelector(sel);
    this.el = {
      rail: q('.lq-rail'),
      count: q('.lq-stage-count'),
      title: q('.lq-stage-title'),
      promptStrip: q('.lq-prompt-strip'),
      dock: q('.lq-dock-bar'),
      dockCommit: q('.lq-dock-commit'),
      stageActions: q('.lq-stage-actions'),
      controls: q('.lq-controls'),
      scope: q('.lq-scope'),
      prompt: q('.lq-prompt'),
      benchGuide: q('.lq-bench-guide'),
      foe: q('.lq-foe'),
      deckBody: q('.lq-deck-body'),
      readout: q('.lq-readout'),
      trendplot: q('.lq-trendplot-slot'),
      device: q('.lq-device-slot'),
      benchlog: q('.lq-benchlog-slot'),
      slate: q('.lq-slate-host'),
      banner: q('.lq-banner'),
      widget: q('.lq-widget'),
      actions: q('.lq-actions'),
      pickbar: q('.lq-pickbar'),
      hints: q('.lq-hints'),
      commit: q('.lq-commit'),
      hintKey: q('.lq-hint-key')
    };

    if (this.el.benchlog) {
      this.benchLog = new BenchLog(this.el.benchlog, {
        onSelect: entry => {
          if (this.slate?.activeSlotId && entry?.data) {
            for (const [k, v] of Object.entries(entry.data)) {
              if (typeof v === 'number') {
                this.slate.fillActiveSlot(v, '', k);
                break;
              }
            }
          }
        }
      });
    }

    if (this.el.slate) {
      this.slate = new FormulaSlate(this.el.slate, {
        onError: msg => this.note(msg),
        onApply: (val, unit) => {
          const numInput = this.el.widget?.querySelector('input[type="number"], .lq-number input');
          if (numInput) {
            numInput.value = val;
            numInput.dispatchEvent(new Event('input', { bubbles: true }));
            numInput.dispatchEvent(new Event('change', { bubbles: true }));
          } else {
            const disp = this.el.widget?.querySelector('#num-display, [data-num-display]');
            if (disp) disp.textContent = String(val);
          }
          this.opts.onSlateApply?.(val, unit);
        }
      });
    }

    this.viewerUnsub = onBenchViewer(viewer => {
      if (this.stage) this.updateBenchGuide(this.stage);
      // The tour was asked for before the bench stood up; give it a moment to
      // finish building its dial and keys, then run it.
      if (viewer && this.tourPending !== undefined) {
        const force = this.tourPending;
        this.tourPending = undefined;
        setTimeout(() => { if (!this.disposed) this.showBriefing(force); }, 700);
      }
    });

    this.onClick = e => {
      if (e.target.closest('.lq-banner') && !e.target.closest('button, a, [data-act]')) {
        this.clearBanner();
        return;
      }
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'more') { this.setMore(Boolean(this.el.more?.hidden)); return; }
      if (e.target.closest('.lq-more')?.contains(e.target.closest('button'))) this.setMore(false);
      if (act === 'put-away') { this.clearBanner(); this.el.tableMsg?.classList.add('is-away'); return; }
      if (act === 'dismiss-hints') { this.el.hints?.classList.add('is-dismissed'); return; }
      if (act === 'submit') this.opts.onSubmit();
      else if (act === 'next') this.opts.onNext();
      else if (act === 'hint') this.takeHint();
      else if (act === 'calc') this.toggleCalculator();
      else if (act === 'objective' || act === 'guide') this.showBriefing(true);
      else if (act === 'exit') this.opts.onExit?.();
      else if (act === 'reward') this.showFindings();
      else if (act === 'glossary') this.showFindings(e.target.closest('[data-act]')?.dataset.term);
      else if (act === 'primer') this.showPrimers();
      else if (act === 'close-panel') this.setPanelClosed(true);
      else if (act === 'open-panel') this.setPanelClosed(false);
      else if (act === 'stand') this.tableCbs?.onStand?.();
      else if (act === 'lean') this.tableCbs?.onLean?.();
      else if (act === 'reset-view') activeBenchViewer()?.resetView?.();
      else if (act === 'slice-explainer') import('../../ui/slice-explainer.js').then(m => m.showSliceExplainerModal());

      // Any stage already cleared can be walked back into. This is a study road
      // and re-reading is the point of it; there is no XP here for a replay to
      // farm, which is the only reason the campaign has to bolt this shut.
      const lamp = e.target.closest('.lq-lamp:not([disabled])');
      if (lamp && this.opts.onJump) this.opts.onJump(Number(lamp.dataset.lamp));
    };
    this.container.addEventListener('click', this.onClick);

    // Quests mark a chosen key with a class and nothing else, which a screen
    // reader cannot see. The frame reads those classes back into `aria-pressed`
    // and names the steppers, whenever the answer region or the tool plate
    // changes, so no quest has to remember to.
    if (typeof MutationObserver === 'function') {
      this.a11yObserver = new MutationObserver(() => this.queueA11y());
      for (const el of [this.el.widget, this.el.controls]) {
        this.a11yObserver.observe(el, {
          childList: true, subtree: true, attributes: true, attributeFilter: ['class']
        });
      }
    }

    // The foe plate. It OBSERVES the stage (a stage began, a commit missed or
    // cleared, the bench was worked) and returns nothing this frame reads, so it
    // cannot refuse a correct answer. See encounter.js.
    this.encounter = new Encounter(this.el.foe);

    this.deployPanels();

    // WHERE THE BENCH IS BUILT, ITS KEYS ARE ON IT. Every key a quest puts on
    // the tool plate is mirrored onto the bench as an engraved cap, and a press
    // there presses the key here — so the quest's handlers, and its grading,
    // are the ones it always had. The plate keeps only the legend.
    if (benchesAre3D()) {
      this.benchKeys = mirrorBenchKeys(this.el.controls);
      // The log, the plot and the device stand on the bench too, so folding the
      // plates away to look at the instrument does not take the readings with it.
      this.benchReadings = mirrorBenchReadings(this);
    }

    // Held to the glass: see `fitDeck`. Scroll is listened for in the capture
    // phase because the page that scrolls is a container, not the window.
    this.el.deck = q('.lq-deck');
    this.onFit = () => {
      if (this.tableWantOn != null) {
        this.setTableMode(this.tableWantOn, this.tableCbs);
      }
      if (this.fitQueued) return;
      this.fitQueued = true;
      requestAnimationFrame(() => { this.fitQueued = false; this.fitDeck(); });
    };
    window.addEventListener('resize', this.onFit);
    window.addEventListener('scroll', this.onFit, { capture: true, passive: true });
    this.onFit();
  }

  /**
   * Hold the deck to the glass that is left below it.
   *
   * Beside the bench the deck is sticky, and its CSS bound assumes it is
   * already stuck under the HUD. It is not, until the page has scrolled: at the
   * top of a stage the host bar and the stage rail stand above it, and a deck
   * bounded as though they did not would still put Commit below the fold. So
   * the bound is measured from where the deck's top actually is, and re-taken
   * as the page moves. The top of the deck never moves because of this; only
   * its bottom edge tracks the bottom of the glass. Stacked under the bench
   * (narrow windows, phones) the deck is part of the page and is left alone.
   */
  fitDeck() {
    const deck = this.el.deck;
    if (this.disposed || !deck || this.diegetic || this.container.closest?.('.learn-quest-overworld')) return;
    if (getComputedStyle(deck).position !== 'sticky') {
      deck.style.maxHeight = '';
      return;
    }
    // No floor. A landscape phone leaves about 346 px of glass, and a deck held
    // to a 300 px minimum below a host bar and a rail ran Commit off the bottom
    // of it. The deck is never taller than the glass it has; its body scrolls.
    const vh = window.visualViewport?.height || window.innerHeight;
    const top = Math.max(0, deck.getBoundingClientRect().top);
    deck.style.maxHeight = `${Math.max(0, Math.floor(vh - top - 14))}px`;
  }

  /** Re-read selection state and stepper names once the DOM settles. */
  queueA11y() {
    if (this.a11yQueued || this.disposed) return;
    this.a11yQueued = true;
    Promise.resolve().then(() => {
      this.a11yQueued = false;
      if (this.disposed) return;
      for (const el of [this.el.widget, this.el.controls]) {
        syncPressed(el);
        nameSteppers(el);
      }
    });
  }

  /* ---------------- diegesis ---------------- */

  /**
   * Bolt the frame to the bench, when the player is standing at one.
   *
   * NOTHING IS REBUILT HERE. The markup above is already correct, already
   * styled and already wired; this moves the finished nodes onto screens that
   * are physically present in the world and leaves every string, every class and
   * every handler exactly as it was. That is the whole reason the frame can be
   * diegetic without a single word of copy being retyped.
   *
   * Off a walkable world — T3 and below, and the verifier — `benchDeployment()`
   * is null, this returns immediately, and the frame is the page it has always
   * been.
   */
  setPanelClosed(closed) {
    // Only a built bench has anything behind the panel to reveal.
    if (closed && !this.canHidePanel) return;
    const body = this.container.querySelector('.lq-body');
    const dock = this.el.dock;
    if (closed && this.el.commit && this.el.dockCommit) {
      this.el.dockCommit.disabled = this.el.commit.disabled;
      this.el.dockCommit.textContent = this.el.commit.textContent;
    }
    body?.classList.toggle('hidden', closed);
    dock?.classList.toggle('hidden', !closed);
    soundscape.playNavRelayClick?.();
    // The key that was pressed has just been hidden; keep focus on the one that
    // undoes it, so a keyboard player is never left holding nothing.
    const next = closed
      ? dock?.querySelector('.lq-reopen-btn')
      : this.el.stageActions?.querySelector('[data-act="close-panel"]');
    next?.focus?.();
  }

  deployPanels() {
    if (benchesAre3D() || this.container.closest?.('.learn-quest-overworld')) return;
    let deployment = null;
    try {
      deployment = benchDeployment();
    } catch (err) {
      deployment = null;
    }
    if (!deployment || !deployment.scene) return;

    const q = sel => this.container.querySelector(sel);
    const root = q('.lq');
    if (!root) return;

    this.anchor = createBenchAnchor(deployment);
    deployment.scene.add(this.anchor);

    this.gantry = createPanelGantry();
    this.anchor.add(this.gantry);

    this.rig = new PanelRig(deployment.scene, this.anchor);
    this.panelWrappers = [];

    /**
     * Move a set of live nodes onto one screen. The wrapper carries the same
     * click handler the container carries, because a node that has left the
     * container has left that listener behind with it.
     */
    const mount = (id, nodes, extraClass = '') => {
      const wrap = document.createElement('div');
      wrap.className = `lq-world-panel lq-world-${id} ${extraClass}`.trim();
      for (const n of nodes) if (n) wrap.appendChild(n);
      wrap.addEventListener('click', this.onClick);
      this.panelWrappers.push(wrap);
      return this.rig.add(id, wrap, PANEL_LAYOUT[id]);
    };

    // The comms head: a transmission and a findings card are messages arriving
    // at the bench, so they land on their own screen above it rather than in a
    // dialog over the world. `#modal-container` is relocated whole, so focus
    // handling, Escape-to-dismiss and every caller of showModal are untouched.
    const modal = document.getElementById('modal-container');
    if (modal) {
      this.modalHome = modal.parentNode;
      this.modalNextSibling = modal.nextSibling;
      this.commsPanel = mount('comms', [modal], 'lq-world-comms');
      this.commsPanel.setVisible(false);
      // The head is only lit while there is something on it. A blank screen
      // hanging over the bench would be a prop with nothing to say.
      this.commsObserver = new MutationObserver(() => this.syncComms());
      this.commsObserver.observe(modal, { attributes: true, attributeFilter: ['class'] });
    }

    // The page shell keeps the instrument host and nothing else: with the deck,
    // the rail and the controls gone to the bench, what is left would otherwise
    // draw an empty card over the world.
    root.classList.add('lq-diegetic');
    this.diegetic = true;
  }

  /** Raise the comms head exactly while a message is on it. */
  syncComms() {
    if (!this.commsPanel) return;
    const modal = document.getElementById('modal-container');
    const open = Boolean(modal && !modal.classList.contains('hidden'));
    this.commsPanel.setVisible(open);
  }

  /** Put the relocated nodes back where the page expects them. */
  retirePanels() {
    if (!this.diegetic) return;
    this.commsObserver?.disconnect();
    this.commsObserver = null;

    const modal = document.getElementById('modal-container');
    if (modal && this.modalHome) {
      // Returned before the rig is torn down, or disposing the comms panel
      // would take the application's only modal host down with it.
      this.modalHome.insertBefore(modal, this.modalNextSibling || null);
      modal.style.cssText = '';
    }
    this.modalHome = null;
    this.commsPanel = null;

    this.rig?.dispose();
    this.rig = null;
    if (this.gantry) {
      this.anchor?.remove(this.gantry);
      disposeGantry(this.gantry);
      this.gantry = null;
    }
    if (this.anchor) {
      this.anchor.parent?.remove(this.anchor);
      this.anchor = null;
    }
    this.panelWrappers = [];
    this.diegetic = false;
  }


  /* ---------------- table mode ---------------- */

  /**
   * TABLE MODE: the frame while the player is leaned in over a built tabletop.
   *
   * The card at the bottom-left, the stage rail and the tool plate give way to
   * two bars in screen space, the layout `.lq-prompt` and `.lq-deck-foot` already
   * use at T1 to T3: a PROMPT STRIP under the HUD (Leave Bench, the objective,
   * the stage dots) and a FOOT DOCK (Stand, Tour, Findings, the table's keys,
   * Hint and Commit). The miss banner, the hints and a reward card float in a
   * message plate over the dock, so no bar ever changes height while the player
   * reads it (a screen bolted to a bench never moves). The readings live on the
   * paper strip on the table (`table3d.js`); the briefing stays docked left on
   * stage 1 only, as `showBriefing` already does.
   *
   * NOTHING IS REBUILT. The finished nodes are moved, with their handlers, and
   * moved back when the mode ends; `PANEL_LAYOUT` and the card are untouched for
   * every bench that is not a table.
   *
   * ON A PHONE, either way up (`phoneView`, `styles/mobile-bench.css`), the bars keep only what every stage needs. The stage lamps,
   * Tour, Findings, Primer and Calculator go into a sheet behind one More key, and the choice bar and the message plate stand beside
   * the table (sideways) or under it (upright), never on it: `bench3d.js` `measureLeanReserve` frames the table in what is left.
   *
   * @param {boolean} on
   * @param {{onStand?: () => void, onLean?: () => void}} [cbs]
   */
  setTableMode(on, cbs = {}) {
    if (this.disposed && on) return;
    const phone = Boolean(phoneView());
    if (on && this.tableMode && phone !== this.tablePhone) this.setTableMode(false);
    this.tableWantOn = on;
    this.tableCbs = cbs;
    if (on === Boolean(this.tableMode)) return;
    const root = this.container.querySelector('.lq');
    if (!root) return;

    if (!on) {
      this.setMore(false);
      this.stripWatch?.disconnect();
      this.stripWatch = null;
      for (const m of (this.tableMoved || []).reverse()) {
        if (m.parent) m.parent.insertBefore(m.node, m.next && m.next.parentNode === m.parent ? m.next : null);
      }
      this.tableMoved = [];
      this.el.tableStrip?.remove();
      this.el.tableDock?.remove();
      this.el.tableStrip = this.el.tableDock = this.el.tableKeys = this.el.tableMsg = this.el.stand = this.el.carry = this.el.more = null;
      root.classList.remove('lq-table-mode');
      this.tableMode = false;
      this.updateStageActions();
      return;
    }

    this.tableMode = true;
    this.tablePhone = phone;
    this.tableMoved = [];
    const move = (node, to) => {
      if (!node || !to) return;
      this.tableMoved.push({ node, parent: node.parentNode, next: node.nextSibling });
      to.appendChild(node);
    };

    const strip = document.createElement('div');
    strip.className = 'lq-tstrip';
    strip.setAttribute('role', 'region');
    strip.setAttribute('aria-label', 'Stage');
    const dock = document.createElement('div');
    dock.className = 'lq-tdock';
    dock.innerHTML = `
      <div class="lq-tside"><div class="lq-tmsg">${phone ? '<button type="button" class="lq-tmsg-close" data-act="put-away">Hide</button>' : ''}</div><div class="lq-tchoice"></div></div>
      ${phone ? '<div class="lq-more" id="lq-more" hidden><div class="lq-more-stages"></div><div class="lq-more-keys"></div></div>' : ''}
      <div class="lq-tdock-row">
        <div class="lq-tdock-left">
          ${phone ? '<button type="button" class="btn-secondary quest-btn-sm" data-act="more" aria-expanded="false" aria-controls="lq-more">More</button>' : ''}
          <span class="lq-carry" hidden></span>
        </div>
        <div class="lq-tkeys"></div>
        <div class="lq-tdock-right"></div>
      </div>`;
    const q = sel => dock.querySelector(sel);
    this.el.tableStrip = strip;
    this.el.tableDock = dock;
    this.el.tableMsg = q('.lq-tmsg');
    this.el.tableKeys = q('.lq-tkeys');
    this.el.stand = null;
    this.el.carry = q('.lq-carry');
    this.el.more = q('.lq-more');

    // The one exit stays where it always was in spirit: the host bar's Leave Bench.
    move(this.container.closest?.('.screen-container')?.querySelector('.learn-host-bar'), strip);
    move(this.el.prompt, strip);
    move(this.el.rail, phone ? q('.lq-more-stages') : strip);
    move(this.el.stageActions, phone ? q('.lq-more-keys') : q('.lq-tdock-left'));
    if (phone) {
      this.el.tableCount = document.createElement('span');
      this.el.tableCount.className = 'lq-tcount';
      strip.appendChild(this.el.tableCount);
      this.updateTableCount();
    }
    move(this.el.actions, q('.lq-tdock-right'));
    move(this.el.pickbar, q('.lq-tchoice'));
    // A fight's plate (Integrity, what the foe says) rides in the strip, one line: the foe's body is on the table itself.
    move(this.el.foe, strip);
    move(this.el.banner, this.el.tableMsg);
    move(this.el.hints, this.el.tableMsg);
    move(this.el.widget, this.el.tableMsg);

    root.appendChild(strip);
    root.appendChild(dock);
    root.classList.add('lq-table-mode');
    this.updateStageActions();
    // A boss's plate hangs from the strip on a phone, however many lines the objective takes.
    if (phone && typeof ResizeObserver === 'function') {
      this.stripWatch = new ResizeObserver(() => document.documentElement.style.setProperty('--lq-strip-b', `${Math.ceil(strip.getBoundingClientRect().bottom)}px`));
      this.stripWatch.observe(strip);
    }
  }

  /** The phone's More sheet: the stage lamps and the keys a stage can be worked without. A press anywhere else puts it away. */
  setMore(open) {
    const sheet = this.el.more;
    if (!sheet || sheet.hidden === !open) return;
    sheet.hidden = !open;
    this.el.tableDock?.querySelector('[data-act="more"]')?.setAttribute('aria-expanded', String(open));
    if (open) {
      this.onAway = ev => { if (!ev.target.closest?.('.lq-more, [data-act="more"]')) this.setMore(false); };
      document.addEventListener('pointerdown', this.onAway, true);
    } else if (this.onAway) {
      document.removeEventListener('pointerdown', this.onAway, true);
      this.onAway = null;
    }
  }

  updateTableCount() {
    if (this.el.tableCount && this.stage) this.el.tableCount.innerHTML = `<b>${this.stage.index + 1}</b>/${this.stageCount}`;
  }

  /** The Stand / Lean In key follows whether the player is leaned over the table. */
  setLeaning(leaning) {
    const b = this.el.stand;
    if (!b) return;
    b.dataset.act = leaning ? 'stand' : 'lean';
    b.textContent = leaning ? 'Stand' : 'Lean In';
  }

  /**
   * The choice bar (`table/choice.js`): a stage's answer cards as one row of buttons over Submit, the one picked marked.
   * `c` is `choiceOf(table)` or null (no bar); `onPick(id)` is called with the option pressed.
   */
  setChoice(c, onPick = null) {
    const bar = this.el.pickbar;
    if (!bar) return;
    this.onPick = onPick;
    if (!c) {
      bar.hidden = true;
      bar.innerHTML = '';
      bar.dataset.key = '';
      return;
    }
    // Rebuilt only when the question changes; a pick only moves the mark, so focus stays on the key pressed.
    const key = `${c.slot}|${c.options.map(o => `${o.id}:${o.label}`).join('|')}`;
    if (bar.dataset.key !== key) {
      bar.dataset.key = key;
      const head = c.label && c.label !== ' ' ? c.label : (c.predict ? 'My prediction' : 'Answer');
      bar.setAttribute('aria-label', stripMath(head));
      const long = c.options.some(o => stripMath(o.label).length > 28);
      bar.classList.toggle('lq-pickbar-long', long);
      // The question is already in the prompt strip: the bar prints a heading only for a prediction, which is not graded.
      bar.innerHTML = `${c.predict ? `<span class="lq-pickbar-head">${renderMath(head)}</span>` : ''}<div class="lq-pickbar-keys">${c.options.map(o =>
        `<button type="button" class="lq-pick" role="radio" aria-checked="false" data-pick="${esc(o.id)}">${renderMath(o.label)}</button>`).join('')}</div>`;
      bar.querySelectorAll('.lq-pick').forEach(b => b.addEventListener('click', () => this.onPick?.(b.dataset.pick)));
      bar.addEventListener('keydown', this.onPickKey ||= ev => this.pickKey(ev));
    }
    bar.querySelectorAll('.lq-pick').forEach(b => {
      const on = b.dataset.pick === c.picked;
      b.classList.toggle('picked', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      // One stop in the tab order: the picked key, or the first.
      b.tabIndex = on || (!c.picked && b === bar.querySelector('.lq-pick')) ? 0 : -1;
    });
    bar.hidden = false;
  }

  /** Arrow keys move between the choice keys, as in any radio group; Space or Enter presses one. */
  pickKey(ev) {
    const keys = [...(this.el.pickbar?.querySelectorAll('.lq-pick') || [])];
    const at = keys.indexOf(ev.target);
    if (at < 0) return;
    const step = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
    // The bench's own keys never see a key pressed here.
    ev.stopPropagation();
    if (!step) return;
    ev.preventDefault();
    const next = keys[(at + step + keys.length) % keys.length];
    next.focus();
    this.onPick?.(next.dataset.pick);
  }

  /** The carry slot: a field item on the player, not yet on the table. `null` empties it. */
  setCarry(label) {
    const c = this.el.carry;
    if (!c) return;
    c.hidden = !label;
    c.textContent = label ? `Carrying ${label}` : '';
  }

  /** Put text in the stage's number field without announcing it (an undo, a restart). */
  setEntry(text) {
    if (this.el.entry && this.el.entry.value !== text) this.el.entry.value = text;
  }

  /** The element the quest's instrument renders into. */
  get instrumentHost() {
    return this.el.scope;
  }

  /* ---------------- per-stage setup ---------------- */

  /**
   * @param {{
   *   index: number, title: string, prompt: string,
   *   briefing?: {speaker: string, body: string},
   *   hints: string[], commitLabel?: string
   * }} stage
   */
  setStage(stage) {
    this.closeTour?.();
    if (typeof document !== 'undefined') {
      import('../../ui/calculator.js').then(m => m.closeCalculator()).catch(() => {});
    }
    const advancing = this.stage !== null;
    if (this.activeBriefingTx?.destroy) {
      this.activeBriefingTx.destroy();
      this.activeBriefingTx = null;
    }
    this.stage = stage;
    this.el.tableMsg?.classList.remove('is-away');
    this.dropModel();
    const briefBody = typeof stage.briefing === 'string' ? stage.briefing : stage.briefing?.body;
    if (briefBody) this.benchIntro = briefBody;
    if (this.isPredictStage()) (this.predictIndices ||= new Set()).add(stage.index);
    if (stage.reward) this.findings[stage.index] = stage.reward;
    this.misses = 0;
    this.rung = 0;
    this.solved = false;
    this.openedAt = Date.now();

    // The rail shows where the player is; this is the one line that says it.
    this.el.count.textContent = `Stage ${stage.index + 1} of ${this.stageCount}`;
    this.updateTableCount();
    this.el.title.innerHTML = renderMath(stage.title);
    // Stage 1 leads with the question the quest answers (`quest-story.js` `mystery`); a quest without one keeps its lead line.
    const caseKey = this.opts.world?.id && this.opts.quest?.id ? `${this.opts.world.id}/${this.opts.quest.id}` : '';
    const story = (stage.index === 0 && caseKey && mysteryFor(caseKey)) || storyFor(this.currentQuestId(), stage.index);
    const fmtPrompt = s => renderMath(s || '');
    this.el.prompt.innerHTML = `${story ? `<p class="lq-story">${renderMath(story)}</p>` : ''}<p class="lq-prompt-body">${fmtPrompt(stage.prompt)}</p>`;
    // The objective again, over the bench, for a layout that stacks the deck
    // underneath it. Hidden from a screen reader: the deck's copy is the real one.
    if (this.el.promptStrip) this.el.promptStrip.innerHTML = fmtPrompt(stage.prompt || '');
    this.el.readout.innerHTML = '';
    this.bannerSeq = (this.bannerSeq || 0) + 1;
    this.el.banner.innerHTML = '';
    this.el.hints.innerHTML = '';
    this.el.hints.classList.remove('is-dismissed');
    this.el.controls.innerHTML = '';
    this.el.widget.innerHTML = '';
    if (this.el.deckBody) this.el.deckBody.scrollTop = 0;

    // Everything a solve or a miss changed is put back. The main Commit key is
    // rebuilt; the docked one is the same node for the life of the frame, so its
    // action, label and enabled state are reset by hand. A docked key left on
    // "next" from the stage before skipped the stage it was pressed on.
    const commitLabel = stage.commitLabel || 'Submit';
    this.encounter.begin(stage.encounter || null, { index: stage.index, count: this.stageCount });
    // A stage that asks for a number (`stage.entry`) gets a field to type it in, ahead of the keys.
    const e = stage.entry;
    const entryHtml = e
      ? `<label class="lq-entry"><span class="lq-entry-label">${renderMath(e.label)}</span><input class="form-input lq-entry-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="12" data-entry="${esc(e.id)}" data-unit="${esc(e.unit || '')}" aria-label="${esc(stripMath(e.label))}"><span class="lq-entry-unit">${renderMath(e.unit || '')}</span></label>`
      : '';
    const hintHtml = this.isPredictStage() ? '' : '<button type="button" class="btn-secondary lq-hint-key" data-act="hint">Hint</button>';
    this.el.actions.innerHTML = `
      ${entryHtml}
      ${hintHtml}
      <button type="button" class="btn-secondary lq-calc-key" data-act="calc" title="Open scientific calculator" aria-label="Open scientific calculator">${CALC_ICON}</button>
      <button type="button" class="btn-primary lq-commit" data-act="submit">${esc(commitLabel)}</button>
    `;
    this.el.commit = this.el.actions.querySelector('.lq-commit');
    this.el.hintKey = this.el.actions.querySelector('.lq-hint-key');
    this.el.entry = this.el.actions.querySelector('.lq-entry-input');
    if (this.el.entry) {
      // Letters typed here are the player's answer, not the bench's keys.
      this.el.entry.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.key === 'Enter') { ev.preventDefault(); this.opts.onSubmit(); }
      });
      this.el.entry.addEventListener('focus', () => this.el.entry?.select());
      this.el.entry.addEventListener('input', () => this.opts.onEntry?.(this.el.entry.dataset.entry, this.el.entry.value));
    }

    const dockCommit = this.el.dockCommit;
    if (dockCommit) {
      dockCommit.dataset.act = 'submit';
      dockCommit.textContent = commitLabel;
      dockCommit.disabled = false;
    }

    activeBenchViewer()?.hideInstrumentHalos();
    this.updateBenchGuide(stage);
    this.benchLog?.setStage(stage);
    this.slate?.setStage(stage);
    this.setDevice(null);

    if (stage.trendPlot && this.el.trendplot) {
      this.el.trendplot.innerHTML = '<div class="lq-trendplot-panel"><canvas class="lq-trendplot-canvas" width="280" height="140"></canvas></div>';
      this.el.trendplot.hidden = false;
      const canvas = this.el.trendplot.querySelector('canvas');
      this.trendPlot = new TrendPlot(canvas, stage.trendPlot);
    } else {
      if (this.el.trendplot) {
        this.el.trendplot.innerHTML = '';
        this.el.trendplot.hidden = true;
      }
      this.trendPlot = null;
    }

    this.updateStageActions();
    this.updateRail();
    this.onFit?.();
    // Walking to the next stage should bring the bench back into view — on a
    // phone the Next key sits below it. Arriving at the quest should not move
    // the page at all.
    if (advancing) this.container.querySelector('.lq')?.scrollIntoView({ block: 'nearest' });

  }

  /**
   * A DEVICE is a small picture drawn off the stage's own figures (the seesaw, the mole map),
   * painted onto the card so it is there on every tier, built bench or drawn one.
   * `paint(ctx, w, h)` draws the whole picture; call again to redraw. Cleared with the stage.
   */
  setDevice(paint) {
    const slot = this.el.device;
    const canvas = slot?.querySelector('canvas');
    const ctx = canvas?.getContext?.('2d');
    if (!slot || !ctx) return;
    slot.hidden = !paint;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!paint) return;
    ctx.fillStyle = '#0d0c0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    paint(ctx, canvas.width, canvas.height);
  }

  /**
   * Everything the stage's readings cards hold, as data, for the 3D bench's
   * board: the log's rows and columns, and whichever of the plot and the device
   * canvases are showing. The cards stay the source of truth.
   */
  readingsSnapshot() {
    const snap = this.benchLog ? this.benchLog.snapshot() : { columns: [], rows: [] };
    const pictures = [];
    for (const [id, slot] of [['device', this.el.device], ['trend', this.el.trendplot]]) {
      if (!slot || slot.hidden) continue;
      const canvas = slot.querySelector?.('canvas');
      if (canvas) pictures.push({ id, canvas });
    }
    return { ...snap, pictures };
  }

  logReading(data) {
    return this.benchLog?.addEntry(data);
  }

  setPairedReadout(left, right) {
    this.el.readout.innerHTML = pairedReadoutMarkup(left, right);
  }

  plotPoint(x, y) {
    this.trendPlot?.addPoint(x, y);
  }

  currentQuestId() {
    if (this.opts.questId) return this.opts.questId;
    if (typeof this.opts.quest === 'string') return this.opts.quest;
    if (this.opts.quest?.id) return this.opts.quest.id;
    if (this.stage?.questId) return this.stage.questId;
    if (typeof window !== 'undefined' && window.location?.hash) {
      const parts = window.location.hash.split('/');
      if (parts[1] === 'learn' && parts[3]) return parts[3];
    }
    return '';
  }

  updateBenchGuide(stage) {
    if (!this.el.benchGuide) return;
    this.el.benchGuide.hidden = true;
    this.el.benchGuide.innerHTML = '';
  }

  updateStageActions() {
    if (!this.el.stageActions) return;
    this.el.stageActions.innerHTML = `
      <button type="button" class="btn-secondary quest-btn-sm" data-act="objective" title="Replay the instrument tour">Tour</button>
      <button type="button" class="btn-secondary quest-btn-sm" data-act="reward" title="View discovered concepts and findings">Findings</button>
      ${this.stage && needsFor(this.currentQuestId(), this.stage.index + 1).length ? '<button type="button" class="btn-secondary quest-btn-sm" data-act="primer" title="A short hands-on refresher for this stage">Primer</button>' : ''}
      ${this.tableMode && this.tablePhone && !this.stage?.entry ? '<button type="button" class="btn-secondary quest-btn-sm" data-act="calc">Calculator</button>' : ''}
      ${this.canHidePanel && !this.tableMode ? '<button type="button" class="btn-secondary quest-btn-sm lq-close-btn" data-act="close-panel" title="Fold stage panel" aria-label="Fold stage panel">Fold Panel</button>' : ''}
    `;
  }

  /** The bench was worked: the foe on `id` answers, from the instrument's own planner. */
  foeReact(id, probe, quiet = false) { this.encounter?.react(id, probe, quiet); }

  setControls(html) {
    this.el.controls.innerHTML = html;
    syncPressed(this.el.controls);
    nameSteppers(this.el.controls);
  }
  setWidget(html) {
    this.el.widget.innerHTML = html;
    this.encounter?.decorate(this.el.widget);
    compactBins(this.el.widget);
    syncPressed(this.el.widget);
    nameSteppers(this.el.widget);
  }
  setReadout(html) {
    // A reading is a line or two: the caller clamps the text BEFORE rendering it
    // (`stagerunner.js` `readout`). Clamping here would rebuild each line from its
    // textContent and throw the rendered formulas away.
    this.el.readout.innerHTML = html;
  }

  setCommitEnabled(on) {
    if (this.el.commit) this.el.commit.disabled = !on;
    if (this.el.dockCommit) this.el.dockCommit.disabled = !on;
  }

  setCleared(n) {
    this.cleared = n;
    this.updateRail();
  }

  updateRail() {
    const idx = this.stage ? this.stage.index : 0;
    this.el.rail.querySelectorAll('.lq-lamp').forEach((lamp, i) => {
      lamp.classList.toggle('done', i < this.cleared);
      lamp.classList.toggle('here', i === idx);
      const open = Boolean(this.opts.onJump) && i !== idx && i <= this.cleared;
      lamp.disabled = !open;
      lamp.setAttribute('aria-label', `Stage ${i + 1}${i < this.cleared ? ', cleared' : ''}`);
      if (i === idx) lamp.setAttribute('aria-current', 'step');
      else lamp.removeAttribute('aria-current');
    });
  }

  /* ---------------- outcome ---------------- */

  /** A wrong commit. The message names what went wrong and where to go looking. */
  miss(message) {
    this.misses++;
    soundscape.playMissBuzzer?.();
    if (this.el.entry) {
      this.el.entry.value = '';
      this.opts.onEntry?.(this.el.entry.dataset.entry, '');
    }
    this.announce(`
      <div class="stage-error-banner">
        <span class="banner-mark" aria-hidden="true">!!</span>
        <span class="banner-body">${renderMath(message)}</span>
      </div>
    `);
    // The reason is on its way to the banner; the foe answers after it.
    this.encounter?.onMiss();
  }

  /**
   * Put a message in the live banner so that it is heard EVERY time.
   *
   * A polite live region announces a change, and the same wrong answer twice
   * writes the same words twice, which is no change at all: the second miss
   * was silent. So the banner is emptied first and filled a beat later, which
   * a screen reader hears as new text. The sequence number drops a fill that a
   * newer write (a solve, a stage change) has already overtaken.
   */
  announce(html) {
    const seq = this.bannerSeq = (this.bannerSeq || 0) + 1;
    this.el.banner.innerHTML = '';
    setTimeout(() => {
      if (this.disposed || seq !== this.bannerSeq) return;
      this.el.banner.innerHTML = html;
      this.el.tableMsg?.classList.remove('is-away');
      this.el.banner.parentElement?.scrollTo?.(0, 0);
    }, 60);
  }

  clearBanner() {
    this.bannerSeq = (this.bannerSeq || 0) + 1;
    this.el.banner.innerHTML = '';
  }

  /**
   * A message that is not a wrong answer: an instrument reading back, or a tool
   * asking for a selection. It must not count as a miss, or fumbling a button
   * would open the hint ladder the player has not earned yet.
   */
  note(message) {
    this.announce(`
      <div class="stage-error-banner soft">
        <span class="banner-body">${renderMath(message)}</span>
      </div>
    `);
  }

  /**
   * A correct commit. The reward card is the payoff, so it lands here and not in
   * the briefing: concepts are earned, never handed out in advance.
   * @param {{title: string, body: string, log?: string, last?: boolean}} reward
   */
  clear(reward) {
    this.solved = true;
    if (reward && this.stage) this.findings[this.stage.index] = reward;
    soundscape.playBondSnap?.();
    this.encounter?.onClear();
    this.el.hints.innerHTML = '';
    this.el.hints.classList.remove('is-dismissed');
    this.updateStageActions();
    this.bannerSeq = (this.bannerSeq || 0) + 1;
    this.el.banner.innerHTML = `
      <div class="stage-error-banner stage-success-banner">
        <span class="banner-body">${renderMath(reward.log || 'Logged.')}</span>
      </div>
    `;
    const hideTitle = this.isPredictStage() || reward.title === 'Prediction';
    this.el.widget.innerHTML = `
      <div class="lq-reward">
        <p class="lq-reward-body">${hideTitle ? '' : `<strong>${renderMath(reward.title)}.</strong> `}${renderMath(reward.body)}</p>
      </div>
    `;
    this.el.actions.innerHTML = `
      <button type="button" class="btn-primary lq-commit" data-act="next">${reward.last ? 'Finish' : 'Next Stage'}</button>
    `;
    this.el.commit = this.el.actions.querySelector('.lq-commit');
    this.reveal(this.el.widget.firstElementChild);
    // Once the player has found out how something is built, they get to turn it over in their hands (`ui/model-viewer.js`).
    this.dropModel();
    this.el.tableMsg?.classList.remove('is-away');
    if (reward.model) {
      const host = this.el.widget.querySelector('.lq-reward');
      const spec = reward.model;
      import('../../ui/model-viewer.js').then(m => {
        if (this.disposed || !host?.isConnected) return;
        this.modelView = m.mountModel(host, spec);
      }).catch(err => console.error('Model failed to mount:', err));
    } else if (reward.math) {
      // A math explainer takes the same spot: the stage's own calculation, one line at a time (`ui/math-explainer.js`).
      this.modelView = mountMathExplainer(this.el.widget.querySelector('.lq-reward'), reward.math);
    } else if (reward.anim) {
      const host = this.el.widget.querySelector('.lq-reward');
      const kind = reward.anim;
      import('../../ui/mirrowen-explainers.js').then(m => {
        if (this.disposed || !host?.isConnected) return;
        this.modelView = m.mountMirrowenExplainer(host, kind);
      }).catch(err => console.error('Explainer failed to mount:', err));
    }
    const dockCommit = this.el.dockCommit;
    if (dockCommit) {
      dockCommit.textContent = reward.last ? 'Finish' : 'Next Stage';
      dockCommit.dataset.act = 'next';
      dockCommit.disabled = false;
    }
    // Focus follows whichever of the two keys the player can actually see.
    const dockShown = this.el.dock && !this.el.dock.classList.contains('hidden');
    (dockShown ? dockCommit : this.el.commit)?.focus();
  }

  /** Restore a solved stage back to active when the player presses Restart. */
  unsolve() {
    if (!this.solved || !this.stage) return;
    this.solved = false;
    this.dropModel();
    this.el.widget.innerHTML = '';
    this.el.banner.innerHTML = '';
    const commitLabel = this.stage.commitLabel || 'Submit';
    const e = this.stage.entry;
    const entryHtml = e
      ? `<label class="lq-entry"><span class="lq-entry-label">${renderMath(e.label)}</span><input class="form-input lq-entry-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="12" data-entry="${esc(e.id)}" data-unit="${esc(e.unit || '')}" aria-label="${esc(stripMath(e.label))}"><span class="lq-entry-unit">${renderMath(e.unit || '')}</span></label>`
      : '';
    const hintHtml = this.isPredictStage() ? '' : '<button type="button" class="btn-secondary lq-hint-key" data-act="hint">Hint</button>';
    this.el.actions.innerHTML = `
      ${entryHtml}
      ${hintHtml}
      <button type="button" class="btn-secondary lq-calc-key" data-act="calc" title="Open scientific calculator" aria-label="Open scientific calculator">${CALC_ICON}</button>
      <button type="button" class="btn-primary lq-commit" data-act="submit">${esc(commitLabel)}</button>
    `;
    this.el.commit = this.el.actions.querySelector('.lq-commit');
    this.el.hintKey = this.el.actions.querySelector('.lq-hint-key');
    this.el.entry = this.el.actions.querySelector('.lq-entry-input');
    if (this.el.entry) {
      this.el.entry.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.key === 'Enter') { ev.preventDefault(); this.opts.onSubmit(); }
      });
      this.el.entry.addEventListener('focus', () => this.el.entry?.select());
      this.el.entry.addEventListener('input', () => this.opts.onEntry?.(this.el.entry.dataset.entry, this.el.entry.value));
    }
    const dockCommit = this.el.dockCommit;
    if (dockCommit) {
      dockCommit.dataset.act = 'submit';
      dockCommit.textContent = commitLabel;
      dockCommit.disabled = false;
    }
    this.updateStageActions();
  }

  /* ---------------- hints ---------------- */

  /** Is the current stage a prediction (ungraded hypothesis)? */
  isPredictStage() {
    return Boolean(this.stage?.predict || this.stage?.table?.predict);
  }

  /** Which rung the player has earned: rung 2 opens right after rung 1; rung 3 after two wrong answers. */
  availableRung() {
    if (this.isPredictStage()) return 1;
    if (this.misses >= 2) return 3;
    return 2;
  }

  takeHint() {
    if (!this.stage || this.solved) return;
    const plate = this.el.tableMsg;
    if (plate?.classList.contains('is-away') && this.el.hints.querySelector('.lq-hint')) {
      plate.classList.remove('is-away');
      this.el.hints.classList.remove('is-dismissed');
      return;
    }
    if (this.el.hints.classList.contains('is-dismissed') && this.el.hints.querySelector('.lq-hint')) {
      this.el.hints.classList.remove('is-dismissed');
      this.reveal(this.el.hints.lastElementChild);
      return;
    }
    const hints = this.stage.hints || [];
    const allowed = Math.min(this.availableRung(), hints.length);
    // One waiting line at most: a second press replaces it rather than
    // stacking the same sentence under itself.
    this.el.hints.querySelector('.lq-hint-wait')?.remove();
    if (this.rung >= allowed) {
      this.ensureHintsBar();
      this.el.hints.insertAdjacentHTML('beforeend',
        `<p class="lq-hint lq-hint-wait">${esc(this.waitLine(hints.length))}</p>`);
      this.reveal(this.el.hints.lastElementChild);
      return;
    }
    this.rung++;
    plate?.classList.remove('is-away');
    this.el.hints.classList.remove('is-dismissed');
    this.ensureHintsBar();
    soundscape.playCrtTick?.();
    this.el.hints.insertAdjacentHTML('beforeend',
      `<p class="lq-hint"><span class="lq-hint-rung">${this.rung}</span><span class="lq-hint-text">${renderMath(hints[this.rung - 1])}</span>${this.hintTermButton(hints[this.rung - 1])}</p>`);
    this.reveal(this.el.hints.lastElementChild);
  }

  ensureHintsBar() {
    if (!this.el.hints || this.el.hints.querySelector('.lq-hints-bar')) return;
    this.el.hints.insertAdjacentHTML('afterbegin',
      '<div class="lq-hints-bar"><button type="button" class="lq-hints-dismiss" data-act="dismiss-hints" aria-label="Dismiss hints">Dismiss</button></div>');
  }

  toggleCalculator() {
    import('../../ui/calculator.js').then(m => {
      m.toggleCalculator({ targetInput: this.el.entry });
    }).catch(err => console.error('Calculator failed to open:', err));
  }

  /** A "What is this?" key on a hint that uses a glossary term: it opens the Glossary at that term. */
  hintTermButton(text) {
    const g = glossaryFor(this.currentQuestId());
    const t = g?.terms.find(x => x.re.test(text));
    return t ? ` <button type="button" class="btn-chip" data-act="glossary" data-term="${esc(t.id)}">Glossary: ${renderMath(t.term)}</button>` : '';
  }

  /**
   * What opens the next rung, stated as the ladder in `availableRung` actually
   * works: rung 2 after one wrong answer or 45 seconds on the stage, rung 3
   * only after two wrong answers.
   */
  waitLine(total) {
    if (this.isPredictStage()) return 'That is the only hint for a prediction.';
    const next = this.rung + 1;
    if (next > total) return 'That is every hint for this stage.';
    if (next <= 2) {
      const secs = Math.max(1, Math.ceil((RUNG2_AFTER_MS - (Date.now() - this.openedAt)) / 1000));
      return `Next hint in ${secs} s (or after a wrong answer).`;
    }
    const left = Math.max(1, 2 - this.misses);
    return left === 1
      ? 'The last hint opens after one more wrong answer.'
      : 'The last hint opens after two wrong answers.';
  }

  /**
   * Bring something that has just arrived in the deck's body into view.
   *
   * Where the deck is held to the height of the glass its body scrolls, and a
   * hint or a reward card that lands below the fold is one the player never
   * sees arrive. Only the body moves: scrolling the element into view would
   * also scroll the page, which drags the bench out from beside the deck.
   */
  reveal(el) {
    const body = this.el.deckBody;
    if (!el || !body || body.scrollHeight <= body.clientHeight + 1) return;
    const b = body.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.bottom > b.bottom) body.scrollTop += Math.min(r.bottom - b.bottom + 8, r.top - b.top);
    else if (r.top < b.top) body.scrollTop -= b.top - r.top + 8;
  }

  /* ---------------- briefing ---------------- */

  /**
   * The instrument tour: one instrument per step, highlighted on the bench,
   * Next to move on, like a how-to. Called bare it shows only what this player
   * has not met (each kind of control once; each quest's own bench once), so a
   * stage that introduces nothing new opens straight onto the bench. `force`
   * replays all of it.
   */
  /** The steps the Tour gives for the table on this stage (`table/tour.js`), or null when the stage is not a table. */
  setTourSteps(steps, table = null, tabletop = null) {
    this.tourSteps = Array.isArray(steps) ? steps : null;
    this.tourTable = table;
    this.tourTabletop = tabletop;
  }

  /**
   * An animated clip for a Tour step: the instrument's own painter run on a small canvas while the kit's demonstration (`kit.demoOf`) uses it.
   * Returns the markup, and `startTourClip` brings it to life once it is in the page. A step with no instrument, or a kit with no demonstration, has none.
   */
  tourClipMarkup(st) {
    const kit = this.tourTable && st.fx ? getKit(this.tourTable.kit) : null;
    const f = kit && this.tourTable.fixtures?.[st.fx];
    if (!f || !kit.demoOf || !kit.paintFixture) return '';
    return '<canvas class="lq-tour-clip" data-clip="1" width="320" height="180" style="display:block;width:100%;max-width:320px;margin:0 auto 10px;background:#100f0c;border:1px solid var(--plate-500)"></canvas>';
  }

  startTourClip(st) {
    const cv = document.querySelector('canvas[data-clip]');
    const kit = this.tourTable && st.fx ? getKit(this.tourTable.kit) : null;
    const f = kit && this.tourTable.fixtures?.[st.fx];
    if (!cv || !f || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const lay = fixtureLayout(f);
    const sc = Math.min(cv.width / f.size.w, cv.height / f.size.h);
    const ox = (cv.width - f.size.w * sc) / 2; const oy = (cv.height - f.size.h * sc) / 2;
    const b = { sc, X: v => ox + (v - lay.box.x0) * sc, Y: v => oy + (v - lay.box.y0) * sc, lay, clock: 0, sk: 'tour' };
    const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const t0 = performance.now();
    const frame = () => {
      if (!cv.isConnected) return;
      const t = still ? 2.4 : (performance.now() - t0) / 1000;
      b.clock = t;
      ctx.clearRect(0, 0, cv.width, cv.height);
      try { kit.paintFixture(ctx, kit.demoOf(f, t), this.tourTable, b); } catch { /* a clip that cannot draw is just not shown */ }
      if (!still) requestAnimationFrame(frame);
    };
    frame();
  }

  /**
   * The picture that goes with a briefing step (`st.see`, concepts/index.js): the idea happening on a neighbouring case, drawn above
   * the words so the student sees what they mean. Returns markup; `startConcept` animates it once it is in the page.
   */
  conceptMarkup(st) {
    if (!st?.see || !hasConcept(st.see)) return '';
    return `<canvas class="lq-concept" data-concept="${esc(st.see)}" width="${LOGICAL_W}" height="${LOGICAL_H}" role="img" aria-label="${esc(CONCEPTS[st.see].alt)}"></canvas>`;
  }

  /** Loop the concept picture inside `root` until it leaves the page; reduced motion shows the last frame, which carries the idea. */
  startConcept(root) {
    const cv = root?.querySelector?.('canvas[data-concept]');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const id = cv.dataset.concept;
    const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const t0 = performance.now();
    const draw = () => {
      if (!cv.isConnected) return;
      const t = (performance.now() - t0) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      try { paintConcept(id, ctx, cv.width, cv.height, still ? 1 : progressAt(id, t), still ? 0 : t); } catch { /* a picture that cannot draw is just not shown */ }
      if (!still) requestAnimationFrame(draw);
    };
    draw();
  }

  showBriefing(force = false) {
    const viewer = activeBenchViewer();
    if (this.tourSteps) {
      // A table explains every instrument and kind of piece it holds, one step each. In the built world the bench has to be
      // standing first, so the tour waits for it as it always has.
      if (benchesAre3D() && !viewer) { this.tourPending = force; return; }
      // Opening by itself: only what this player has not met. Replayed with the Tour key: this stage's tools, without the lines that
      // are true of every table and were said once at the start.
      let steps = this.tourSteps.filter(st => (force ? !st.once : !session.hasFlag(st.flag)));
      if (!steps.length && force) steps = this.tourSteps;
      if (!steps.length) return;
      if (!force) steps.forEach(st => session.setFlag(st.flag, true));
      this.runTour(steps);
      return;
    }
    if (!viewer?.getAvailableInstruments) {
      if (benchesAre3D()) this.tourPending = force;
      return;
    }
    const have = new Map(viewer.getAvailableInstruments().map(i => [i.kind, i]));
    const quest = this.currentQuestId() || 'bench';
    const bench = have.get('stations');
    const body = this.benchIntro || '';
    // The briefing body names the whole bench in a sentence or two. The bench
    // step keeps only its opening sentence; each key then gets its own step
    // with only the clause that names it, so no step explains two tools.
    const opening = (body.match(/^.*?[.!?](?=\s|$)/) || [bench?.desc || ''])[0];
    const clauseFor = label => {
      const quoted = `"${label}"`;
      const clause = body.split(/(?:,\s*(?:and\s+)?|\s+and\s+(?=")|;\s*)/).find(c => c.includes(quoted));
      if (!clause) return `Press "${label}" to use it on the sample you have selected.`;
      const own = clause.split(/(?<=[.!?])\s+/).find(c => c.includes(quoted)) || clause;
      const text = own.trim().replace(/[.!?]+$/, '');
      return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
    };
    const keySteps = have.get('keys') && typeof viewer.getKeyList === 'function'
      ? viewer.getKeyList().map(k => ({
          flag: `tour_key_${quest}_${k.id}`, kind: 'key', id: k.id,
          name: k.label, desc: clauseFor(k.label)
        }))
      : [];
    const steps = [
      bench && { flag: `tour_bench_${quest}`, kind: 'stations', name: 'The bench', desc: opening },
      have.get('dial') && { flag: 'tour_dial', kind: 'dial', name: have.get('dial').name, desc: have.get('dial').desc },
      ...keySteps
    ].filter(st => st && (force || !session.hasFlag(st.flag)));
    if (!steps.length) return;
    if (!force) steps.forEach(st => session.setFlag(st.flag, true));

    this.runTour(steps);
  }

  /**
   * Step through `steps` (`{name, desc, fx?, pc?, tool?, isBriefing?}`).
   * On a tabletop, highlights the actual tool on screen with a live animated pointer and a compact
   * callout card positioned beside it so the bench stays visible. Falls back to the modal for non-table benches.
   */
  runTour(steps) {
    this.closeTour?.();
    if (this.tourTabletop && this.tourTable) {
      this.runTableTour(steps);
      return;
    }
    let i = 0;
    const leave = () => {
      stopDemo?.();
      activeBenchViewer()?.hideInstrumentHalos();
      closeModal();
      soundscape.playNavRelayClick?.();
    };
    let stopDemo = null;
    const render = () => {
      stopDemo?.(); stopDemo = null;
      const st = steps[i];
      const last = i === steps.length - 1;
      if (st.kind) activeBenchViewer()?.showInstrumentHalos(st.kind, st.id);
      showModal(`
        <div class="lq-brief-card">
          <div class="lq-brief-head">
            <span class="eyebrow lit" id="lq-briefing-title">${renderMath(st.name)}</span>
            ${steps.length > 1 ? `<span class="tag live">${i + 1} / ${steps.length}</span>` : ''}
          </div>
          ${this.conceptMarkup(st)}
          <p class="lq-brief-text">${escSuper(st.desc)}</p>
          ${st.math ? '<div class="lq-mathx-slot"></div>' : ''}
          <div class="debrief-controls-left lq-modal-keys">
            ${steps.length > 1 ? `<button type="button" class="btn-secondary" data-tour="back" ${i === 0 ? 'disabled' : ''}>Back</button>` : ''}
            ${last ? '' : '<button type="button" class="btn-secondary" data-tour="skip">Skip</button>'}
            <button type="button" class="btn-primary" data-tour="${last ? 'skip' : 'next'}">${last ? 'Done' : 'Next'}</button>
          </div>
        </div>
      `, {
        labelledBy: 'lq-briefing-title',
        onClose: () => { stopDemo?.(); activeBenchViewer()?.hideInstrumentHalos(); }
      });
      document.querySelectorAll('[data-tour]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.tour;
          if (act === 'skip') { leave(); return; }
          i = Math.max(0, Math.min(steps.length - 1, i + (act === 'next' ? 1 : -1)));
          soundscape.playCrtTick?.();
          render();
        });
      });
      document.querySelector('#modal-container [data-tour="next"], #modal-container [data-tour="skip"]:last-of-type')?.focus();
      this.startConcept(document.querySelector('#modal-container'));
      if (st.math) mountMathExplainer(document.querySelector('#modal-container .lq-mathx-slot'), st.math);
    };
    render();
  }

  /** Compute viewport rect `{left, top, width, height}` for a tabletop tour step, or null. */
  tourTargetRect(st) {
    const tt = this.tourTabletop;
    const t = this.tourTable;
    if (!tt || !t || !st) return null;
    if (st.fx && t.fixtures?.[st.fx] && tt.screenRectOf) {
      const f = t.fixtures[st.fx];
      const box = { ...fixtureLayout(f).box };
      const slotId = f.props?.slot;
      const sl = slotId && t.zones?.slots?.[slotId];
      if (sl) {
        const sr = sl.r || 6;
        box.x0 = Math.min(box.x0, sl.at.x - sr);
        box.y0 = Math.min(box.y0, sl.at.y - sr);
        box.x1 = Math.max(box.x1, sl.at.x + sr);
        box.y1 = Math.max(box.y1, sl.at.y + sr);
      }
      return tt.screenRectOf(box);
    }
    if (st.drum && t.zones?.containers?.[st.drum] && tt.screenRectOf) {
      const c = t.zones.containers[st.drum];
      const r = c.r || 7;
      return tt.screenRectOf({ x0: c.at.x - r, y0: c.at.y - r, x1: c.at.x + r, y1: c.at.y + r });
    }
    if (st.pc && t.pieces?.[st.pc] && tt.screenRectOf) {
      const live = tt.state?.pieces?.[st.pc] || t.pieces[st.pc];
      const at = tt.posOf?.(st.pc) || live.at;
      const kit = getKit(t.kit);
      const sz = kit?.kinds?.[live.kind]?.size;
      const hw = sz?.w ? sz.w / 2 + 1 : 4.5;
      const hh = sz?.h ? sz.h / 2 + 1 : 4.5;
      const box = { x0: at.x - hw, y0: at.y - hh, x1: at.x + hw, y1: at.y + hh };
      if (live.kind === 'atom') {
        const other = Object.values((tt.state || t).pieces || {}).find(q => q.id !== live.id && !q.hidden && q.kind === 'atom');
        if (other) {
          const oa = tt.posOf?.(other.id) || other.at;
          box.x0 = Math.min(box.x0, oa.x - hw);
          box.y0 = Math.min(box.y0, oa.y - hh);
          box.x1 = Math.max(box.x1, oa.x + hw);
          box.y1 = Math.max(box.y1, oa.y + hh);
        }
      }
      return tt.screenRectOf(box);
    }
    if (st.tool) {
      const el = document.querySelector(`[data-tool="${st.tool}"]`);
      const r = el?.getBoundingClientRect?.();
      if (r && r.width > 0) return { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    return null;
  }

  /** In-place tabletop tour: spotlight around the actual tool, animated sample pointer, and compact callout beside it. */
  runTableTour(steps) {
    let i = 0;
    let stopDemo = null;
    const overlay = document.createElement('div');
    overlay.id = 'lq-tour-overlay';
    overlay.className = 'lq-tour-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'false');
    overlay.innerHTML = `
      <div class="lq-tour-spotlight" aria-hidden="true"></div>
      <div class="lq-tour-pointer" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle class="lq-tour-pulse" cx="4" cy="4" r="9" stroke="#e59b24" stroke-width="2" opacity="0"/>
          <path d="M3 2 L14 15 L8.5 14 L5.5 21 Z" fill="#dcd6cc" stroke="#100f0c" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>
      </div>
      <div class="lq-tour-card" aria-labelledby="lq-tour-title"></div>
    `;
    document.body.appendChild(overlay);

    const spot = overlay.querySelector('.lq-tour-spotlight');
    const ptr = overlay.querySelector('.lq-tour-pointer');
    const pulse = overlay.querySelector('.lq-tour-pulse');
    const ptrPath = overlay.querySelector('.lq-tour-pointer path');
    const card = overlay.querySelector('.lq-tour-card');

    const updatePointer = p => {
      if (!p) { ptr.style.opacity = '0'; return; }
      ptr.style.opacity = '1';
      ptr.style.transform = `translate3d(${Math.round(p.x - 3)}px, ${Math.round(p.y - 2)}px, 0)`;
      if (ptrPath) ptrPath.setAttribute('fill', p.pressing ? '#e59b24' : '#dcd6cc');
      if (pulse) pulse.setAttribute('opacity', p.pressing ? '0.9' : '0');
    };

    const positionCard = rect => {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const pad = 8;
      const cw = card.offsetWidth || 290;
      const ch = card.offsetHeight || 130;
      // The card's top row sits under the prompt strip, never on it: the
      // strip carries the stage lamps and the objective the tour is about.
      const strip = document.querySelector('.lq-tstrip');
      const stripRect = strip ? strip.getBoundingClientRect() : null;
      const stripBottom = stripRect && stripRect.height > 0 ? stripRect.bottom : 0;
      const topY = Math.max(12, Math.min(vh - ch - 20, Math.max(76, stripBottom + 10)));
      // On a phone the stylesheet docks the card beside the table or under it, and the table is framed clear of it.
      const docked = Boolean(phoneView());
      if (docked) card.style.left = card.style.top = '';
      if (!rect && docked) { spot.style.display = 'none'; return; }
      if (!rect) {
        spot.style.display = 'none';
        card.style.left = `${Math.max(12, vw - cw - 20)}px`;
        card.style.top = `${topY}px`;
        return;
      }
      spot.style.display = 'block';
      const sx = Math.max(4, rect.left - pad);
      const sy = Math.max(4, rect.top - pad);
      const sw = Math.min(vw - sx - 4, rect.width + pad * 2);
      const sh = Math.min(vh - sy - 4, rect.height + pad * 2);
      spot.style.left = `${sx}px`;
      spot.style.top = `${sy}px`;
      spot.style.width = `${sw}px`;
      spot.style.height = `${sh}px`;
      if (docked) return;

      // Keep the tour card in a steady anchor (top-right) so the Next button stays in place across steps;
      // only move it if the spotlight overlaps that anchor.
      const overlaps = (x, y) => !(x + cw + 8 < sx || x > sx + sw + 8 || y + ch + 8 < sy || y > sy + sh + 8);
      const anchors = [
        [Math.max(12, vw - cw - 20), topY],
        [Math.max(12, vw - cw - 20), Math.max(12, vh - ch - 84)],
        [16, topY],
        [16, Math.max(12, vh - ch - 84)]
      ];
      const chosen = anchors.find(([ax, ay]) => !overlaps(ax, ay)) || anchors[0];
      card.style.left = `${Math.round(chosen[0])}px`;
      card.style.top = `${Math.round(chosen[1])}px`;
    };

    const leave = () => {
      stopDemo?.(); stopDemo = null;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      clearInterval(follow);
      overlay.remove();
      this.closeTour = null;
      soundscape.playNavRelayClick?.();
    };
    this.closeTour = leave;

    const onResize = () => positionCard(this.tourTargetRect(steps[i]));
    const onKey = e => {
      if (e.key === 'Escape') { leave(); }
      else if (e.key === 'ArrowRight') {
        if (i >= steps.length - 1) leave();
        else { i++; soundscape.playCrtTick?.(); render(); }
      } else if (e.key === 'ArrowLeft' && i > 0) {
        i--; soundscape.playCrtTick?.(); render();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    // A phone re-frames the table round each card, so the frame drawn on a tool follows it there.
    const follow = setInterval(() => { if (phoneView()) onResize(); }, 200);

    const render = () => {
      stopDemo?.(); stopDemo = null;
      updatePointer(null);
      const st = steps[i];
      const last = i === steps.length - 1;
      card.innerHTML = `
        <div class="lq-brief-head">
          <span class="eyebrow lit" id="lq-tour-title">${renderMath(st.name)}</span>
          ${steps.length > 1 ? `<span class="tag live">${i + 1} / ${steps.length}</span>` : ''}
        </div>
        ${this.conceptMarkup(st)}
        <p class="lq-tour-text">${escSuper(st.desc)}</p>
        ${st.math ? '<div class="lq-mathx-slot"></div>' : ''}
        <div class="lq-tour-actions">
          ${i > 0 ? '<button type="button" class="btn-secondary" data-tour="back">Back</button>' : ''}
          ${last ? '' : '<button type="button" class="btn-secondary" data-tour="skip">Skip</button>'}
          <button type="button" class="btn-primary" data-tour="${last ? 'skip' : 'next'}">${last ? 'Done' : 'Next'}</button>
        </div>
      `;
      card.querySelectorAll('[data-tour]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.tour;
          if (act === 'skip') { leave(); return; }
          i = Math.max(0, Math.min(steps.length - 1, i + (act === 'next' ? 1 : -1)));
          soundscape.playCrtTick?.();
          render();
        });
      });
      if (st.math) mountMathExplainer(card.querySelector('.lq-mathx-slot'), st.math);
      positionCard(this.tourTargetRect(st));
      card.querySelector('[data-tour="next"], [data-tour="skip"]:last-of-type')?.focus();
      this.startConcept(card);

      if (!st.isBriefing && (st.fx || st.pc || st.tool || st.demo || st.drum)) {
        const mine = i;
        import('../table/tour-demo.js')
          .then(m => m.playLiveTourDemo(this.tourTabletop, this.tourTable, st, updatePointer))
          .then(stop => { if (mine === i && overlay.isConnected) stopDemo = stop; else stop?.(); })
          .catch(() => {});
      }
    };
    render();
  }

  /** The reward cards of every stage cleared so far, in stage order. */
  clearedFindings() {
    const here = this.stage ? this.stage.index : -1;
    const out = [];
    this.findings.forEach((r, i) => {
      if (!r || !r.title || r.title === 'Prediction' || r.title === 'Now test it' || r.title === 'Prediction locked in' || this.predictIndices?.has(i)) return;
      if ((i < this.cleared && (here < 0 || i < here)) || (this.solved && i === here)) out.push({ index: i, reward: r });
    });
    return out;
  }

  /**
   * Findings is the gathering-up: every card the player has earned on this
   * bench so far, in the order they earned them, so the words each stage
   * named can be read together rather than one at a time.
   */
  /** The glossary block inside Findings: every term of this world met so far, the focused one first. */
  glossaryHtml(focusId = null) {
    const g0 = glossaryFor(this.currentQuestId());
    if (!g0) return '';
    const sorted = [...g0.terms].sort((a, b) => a.term.localeCompare(b.term));
    const terms = focusId
      ? [...sorted.filter(t => t.id === focusId), ...sorted.filter(t => t.id !== focusId)]
      : sorted;
    return `
      <div class="lq-glossary-title-wrap" style="margin-top: 1rem;">
        <h3 class="section-title">Glossary</h3>
        <span class="lq-glossary-count">${terms.length} terms</span>
      </div>
      <div class="lq-glossary-search-wrap">
        <input type="search" id="lq-glossary-filter" class="form-input lq-glossary-search" placeholder="Filter terms..." aria-label="Filter glossary terms" autocomplete="off">
      </div>
      <dl class="lq-glossary" id="lq-glossary-list">
        ${terms.map(t => `
          <div class="lq-glossary-entry${focusId && t.id === focusId ? ' is-focus' : ''}" data-term-text="${esc(stripMath(t.term + ' ' + t.gloss).toLowerCase())}">
            <dt class="lq-glossary-term">${renderMath(t.term)}</dt>
            <dd class="lq-glossary-def">${renderMath(t.gloss)}</dd>
          </div>`).join('')}
      </dl>`;
  }

  wireGlossary() {
    const filter = document.getElementById('lq-glossary-filter');
    if (filter) {
      filter.addEventListener('input', () => {
        const q = filter.value.trim().toLowerCase();
        document.querySelectorAll('#lq-glossary-list .lq-glossary-entry').forEach(row => {
          row.hidden = Boolean(q) && !row.dataset.termText.includes(q);
        });
      });
    }
    document.querySelector('#lq-glossary-list .is-focus')?.scrollIntoView?.({ block: 'nearest' });
  }

  /** The Primer key: the hands-on refreshers this stage assumes (maths, earlier ideas). */
  showPrimers() {
    const ids = this.stage ? needsFor(this.currentQuestId(), this.stage.index + 1) : [];
    const list = ids.map(i => PRIMERS[i]).filter(Boolean);
    if (!list.length) return;
    showModal(`
      <div class="quest-modal-head lq-modal-head" style="display: flex; justify-content: space-between; align-items: center;">
        <h2 id="lq-primer-title" class="section-title">Primer</h2>
        <button type="button" class="btn-chip" data-lq-close aria-label="Close dialog">Close</button>
      </div>
      <div class="lq-primers">${list.map((p, k) => `<section data-primer="${k}"><h3>${renderMath(p.title)}</h3>${p.html}</section>`).join('')}</div>
    `, { labelledBy: 'lq-primer-title' });
    list.forEach((p, k) => { const root = document.querySelector(`[data-primer="${k}"]`); if (root) p.wire(root); });
    document.querySelectorAll('[data-lq-close]').forEach(btn => btn.addEventListener('click', () => closeModal()));
  }

  showFindings(focusId = null) {
    const list = this.clearedFindings();
    const gloss = this.glossaryHtml(focusId);
    const found = list.length
      ? `<ol class="lq-findings">
        ${list.map(({ index, reward }) => `
          <li class="lq-finding">
            <h3 class="lq-finding-head">Stage ${index + 1}. ${renderMath(reward.title)}</h3>
            <p class="lq-finding-body">${renderMath(reward.body)}</p>
          </li>
        `).join('')}
      </ol>`
      : '<p class="lq-finding-body">No findings recorded yet.</p>';
    showModal(`
      <div class="quest-modal-head lq-modal-head" style="display: flex; justify-content: space-between; align-items: center;">
        <h2 id="lq-findings-title" class="section-title">What you found</h2>
        <button type="button" class="btn-chip" data-lq-close aria-label="Close dialog">Close</button>
      </div>
      ${focusId ? gloss + found : found + gloss}
      <div class="debrief-controls-left lq-modal-keys">
        <button type="button" class="btn-primary" data-lq-close>Close</button>
      </div>
    `, {
      labelledBy: 'lq-findings-title'
    });
    this.wireGlossary();
    document.querySelectorAll('[data-lq-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeModal();
        soundscape.playNavRelayClick?.();
      });
    });
  }

  /**
   * The debrief: an RPG dialogue stepper, the way the campaign epilogue works.
   * This is where the Learn track finally says the words out loud — the intuition
   * has already been built by then, which is the only order that works.
   *
   * IT CAN BE LEFT AT ANY POINT, AND LEAVING IT LOSES NOTHING. The quest records
   * completion when the last stage is solved, before this opens, so this card
   * carries no progress of its own. Escape, a press on the backdrop, `Close` and
   * `Close Channel` all end it the same way, and `onDone` runs exactly once
   * however it ends.
   * @param {{speaker: string, sections: Array<{heading: string, body: string}>}} debrief
   */
  showDebrief(debrief, onDone) {
    let i = 0;
    const total = debrief.sections.length;
    let debriefTx = null;
    let debriefOrbitalView = null;
    let finished = false;

    const cleanupTx = () => {
      if (debriefTx?.destroy) {
        debriefTx.destroy();
        debriefTx = null;
      }
      if (debriefOrbitalView?.dispose) {
        try { debriefOrbitalView.dispose(); } catch (e) {}
        debriefOrbitalView = null;
      }
    };

    const finish = () => {
      // A disposed frame must not send the player anywhere.
      if (finished || this.disposed) { finished = true; return; }
      finished = true;
      cleanupTx();
      soundscape.playNavRelayClick?.();
      onDone?.();
    };

    const render = () => {
      cleanupTx();
      const s = debrief.sections[i];
      const speaker = debrief.speaker || 'Vess';
      const last = i >= total - 1;

      // Stepping re-opens the card over itself; `showModal` drops the old
      // card's handlers without running its onClose, so a step is never a leave.
      showModal(`
        <div class="quest-modal-head lq-modal-head">
          <div>
            <div class="eyebrow lit">${esc(speaker)}</div>
            <h2 id="lq-debrief-title" class="section-title">${renderMath(s.heading)}</h2>
          </div>
          <span class="tag live">${i + 1} / ${total}</span>
        </div>
        <div id="lq-debrief-transmission" class="lq-modal-tx"></div>
        ${s.orbitals ? '<div id="lq-debrief-orbitals" style="margin: 0.5rem 0 1rem; border: 1px solid var(--plate-400); border-radius: 0; overflow: hidden; background: #0d0c0a;"></div>' : ''}
        <div class="debrief-controls-left lq-modal-keys">
          <button type="button" class="btn-secondary" data-step="-1" ${i === 0 ? 'disabled' : ''}>Back</button>
          ${last
            ? '<button type="button" class="btn-primary" data-step="done">Close Channel</button>'
            : `<button type="button" class="btn-secondary" data-step="done">Close</button>
               <button type="button" class="btn-primary" data-step="1">Next</button>`}
        </div>
      `, {
        labelledBy: 'lq-debrief-title',
        onClose: finish
      });

      debriefTx = createTransmissionElement({
        speaker,
        text: s.body,
        variant: 'hero'
      });
      document.getElementById('lq-debrief-transmission')?.appendChild(debriefTx.element);

      if (s.orbitals) {
        const host = document.getElementById('lq-debrief-orbitals');
        if (host) {
          const still = Boolean(session.reduceMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
          import('../../ui/model-viewer.js').then(m => {
            if (this.disposed || !host.isConnected) return;
            debriefOrbitalView = m.mountDebriefOrbitalViewer(host, s.orbitals, still);
          }).catch(err => console.error('Debrief orbital viewer failed:', err));
        }
      }

      document.querySelectorAll('[data-step]').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = btn.dataset.step;
          if (v === 'done') {
            closeModal(finish);
            return;
          }
          i = Math.max(0, Math.min(total - 1, i + Number(v)));
          soundscape.playCrtTick?.();
          render();
        });
      });
      // The first key in the card is Back, which is disabled on the first page;
      // start the player on the key that moves them on.
      document.querySelector('#modal-container .lq-modal-keys .btn-primary')?.focus();
    };

    render();
  }

  /** Give back the reward model's renderer, if one is standing. */
  dropModel() {
    try { this.modelView?.dispose(); } catch (err) { /* gone */ }
    this.modelView = null;
  }

  dispose() {
    this.disposed = true;
    this.dropModel();
    if (this.activeBriefingTx?.destroy) {
      this.activeBriefingTx.destroy();
      this.activeBriefingTx = null;
    }
    // Every step is guarded, and the stage's own bars (the prompt strip and foot dock of table mode) are taken
    // down whatever else faults: a half-disposed frame left them standing over the world with nothing behind them.
    const guard = fn => { try { fn(); } catch (err) { console.error('Frame teardown step failed:', err); } };
    guard(() => this.viewerUnsub?.());
    guard(() => activeBenchViewer()?.hideInstrumentHalos());
    guard(() => this.setTableMode(false));
    guard(() => this.container.removeEventListener('click', this.onClick));
    guard(() => { this.a11yObserver?.disconnect(); this.a11yObserver = null; });
    guard(() => { this.benchKeys?.dispose(); this.benchKeys = null; });
    guard(() => { this.benchReadings?.dispose(); this.benchReadings = null; });
    guard(() => this.encounter?.dispose());
    guard(() => window.removeEventListener('resize', this.onFit));
    guard(() => window.removeEventListener('scroll', this.onFit, { capture: true }));
    guard(() => this.closeTour?.());
    guard(() => closeModal());
    guard(() => { import('../../ui/calculator.js').then(m => m.closeCalculator()).catch(() => {}); });
    guard(() => this.retirePanels());
    guard(() => { this.el.tableStrip?.remove(); this.el.tableDock?.remove(); });
    this.container.innerHTML = '';
  }
}

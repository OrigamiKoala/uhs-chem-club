/**
 * chamber/chamber.js — Runs a section of a site: one stage at a time over one molecule view.
 *
 * It takes a site's data (`site.js`) and does the rest: lead cards, the prompt, touch, hints, grading, the reaction the student's own arrows
 * cause, the reward, a boss's Integrity, and what has been cleared. It pays no XP. `mountChamber(container, ctx, SITE)` is what a site's
 * `mount` returns; `ctx` comes from `screens/learn-quest.js`, or from any screen that wants one stage (`screens/demo.js`).
 *
 * `energy: {...}` on a stage or a card stands the energy graph beside the molecule (`energy.js`). A site's own kinds of answer register their
 * grading with `addKind` (`grade.js`) and their controls with `addPanel` here. A stage whose answer is given some other way can still have a
 * glass panel beside it to read from: `panel: 'spectrum'` (`spectrum.js`), or `panelAfter` to bring it on once the
 * stage is answered. `vibrate: [...]` keeps its bonds stretching (`vibrate.js`).
 */
import { esc } from '../../ui/layout.js';
import { renderMath, stripMath } from '../../ui/math.js';
import { mountMathExplainer } from '../../ui/math-explainer.js';
import { showModal, closeModal } from '../../ui/modal.js';
import { soundscape } from '../../audio/soundscape.js';
import { tierManager } from '../../three/tier.js';
import { glossaryFor, needsFor } from '../glossary/index.js';
import { PRIMERS } from '../engine/primers.js';
import { BossHud } from '../engine/boss-hud.js';
import { foeOf } from './foe.js';
import { assaultsOff } from '../fight/known.js';
import { fightFlat } from '../fight/flat.js';
import { loadSprite } from '../fight/view2d.js';
import { Foe2D } from './foe2d.js';
import { Eye, freeBox } from './eye.js';
import { Touch } from './touch.js';
import { grade, stepsOf } from './grade.js';
import { between, columnsFor } from './scene.js';
import { KEY_BAR } from './look.js';
import { paintThumbs, THUMB } from './thumb.js';
import { shaker } from './vibrate.js';
import { stagesOf, openScene, answeredScene, hasScene, advance, adopt, runSteps, playOf } from './site.js';

const STEP_SECONDS = 2.4;
const INTEGRITY = 3;
const TIPS = {
  arrows: 'Drag from an electron pair (two dots, or a bond) to where it goes. Tap an arrow to remove it.',
  half: 'Drag from a single electron (one dot) or a bond to where one electron goes. Tap an arrow to remove it.',
  pick: 'Tap a place to mark it. Tap again to unmark it.',
  rank: 'Tap the places in order, first to last.',
  molecule: 'Tap anywhere on a molecule to mark it. Tap again to unmark it.',
  'rank-molecule': 'Tap the molecules in order, first to last.',
  spectrum: 'Tap a peak to mark it. Tap it again to unmark it.',
  place: 'Tap the sheet to set a line on it. Drag to move the line.',
  ph: 'Drag the pH and watch which form there is most of.',
  sketch: 'Choose an atom, then tap the atom it joins. Tap a bond to make it double.'
};
/** Pixels kept free under the lowest molecule for its name. */
const TAG_ROOM = 18;
/** How long (ms) the loading plate waits for a boss's body; after that it comes when it comes. */
const FOE_PATIENCE = 9000;

/** Which tip and which memory of it a stage goes by: marking a molecule is not marking an atom. */
const wayOf = S => (S.touch?.includes('molecule') ? (S.kind === 'rank' ? 'rank-molecule' : 'molecule') : S.ask === 'place' ? 'place' : S.half ? 'half' : S.kind);
/** Prose with `**word**` for a term met for the first time. */
const rich = t => renderMath(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const calm = () => { try { return localStorage.getItem('avalon_motion_pref') === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const TOUCHED = { arrows: ['atom', 'lp', 'bond'], pick: ['atom', 'lp', 'bond'], rank: ['atom', 'lp', 'bond'] };

/* ------------------------------------------------------------------ panels */

const PANELS = new Map();
/**
 * Controls for a kind of answer that is not given on the molecule: factory(host, stage, onChange, glass) -> { payload(), clear(), lock(on), dispose?() },
 * and `set(payload)`, which `verify:chamber` answers it with. `reveal()` runs once the stage is answered and may return names for the atoms on the
 * glass, { 'C1': 'a' }. `glass` is what stands on the glass: { scene(), redraw(), put(scene, onTap), arm(site) }.
 * `area: 'glass'` gives it a panel beside the molecule instead of a place in the card. A lead card shows one with `panel: 'energy'` (its kind).
 */
export function addPanel(kind, factory, { area = 'card' } = {}) { PANELS.set(kind, { factory, area }); }

addPanel('choice', (host, stage, onChange) => {
  let picked = null;
  const drawn = Boolean(stage.options[0].mols); const face = (o, k) => (drawn ? `<canvas width="${THUMB.w}" height="${THUMB.h}" role="img" aria-label="Drawing ${k + 1}"></canvas>` : `<span>${renderMath(o.label)}</span>`);
  host.innerHTML = `<div class="ch-options${drawn ? ' is-drawn' : ''}" role="radiogroup">${stage.options.map((o, k) => `<button type="button" class="choice-option" role="radio" aria-checked="false" data-id="${esc(o.id)}">${face(o, k)}</button>`).join('')}</div>`;
  const keys = [...host.querySelectorAll('.choice-option')]; if (drawn) paintThumbs([...host.querySelectorAll('canvas')], stage.options);
  const show = () => keys.forEach(k => { const on = k.dataset.id === picked; k.classList.toggle('selected', on); k.setAttribute('aria-checked', String(on)); });
  keys.forEach(k => k.addEventListener('click', () => { picked = k.dataset.id; show(); onChange(); }));
  return { payload: () => ({ choice: picked }), clear() { picked = null; show(); }, lock(on) { keys.forEach(k => { k.disabled = on; }); } };
});
addPanel('number', (host, stage, onChange) => {
  host.innerHTML = `<label class="ch-number"><input type="text" inputmode="decimal" autocomplete="off" class="form-input" aria-label="Your answer"><span>${stage.unit ? renderMath(stage.unit) : ''}</span></label>`;
  const box = host.querySelector('input'); box.addEventListener('input', onChange);
  return { payload: () => { const t = box.value.trim().replace(/\u2212/g, '-').replace(/,/g, ''); return { value: t === '' ? NaN : Number(t) }; }, clear() { box.value = ''; }, lock(on) { box.disabled = on; } };
});

/* ------------------------------------------------------------------ the chamber */

/**
 * @param {HTMLElement} container
 * @param {{ quest, stage, done: Set<number>, initialStage?: number, reportStage(n), reportComplete(), exit(), onStageChange?(n), where?(sectionIndex), finish?: { label, go } }} ctx
 * @param {object} SITE
 */
export function mountChamber(container, ctx, SITE) {
  const all = stagesOf(SITE); const done = ctx.done || new Set(); const flat3 = !tierManager.is3D() || !ctx.stage; const off = [];
  const chart = ctx.quest?.sections || []; const rungs = new Map(); const eye = new Eye();
  let at = null; let phase = 'work'; let card = 0; let step = 0; let scene = null; let start = null; let lastScenes = null; let panel = null; let play = null; let boss = null; let dead = false; let raf = 0; let view = null; let clock = 0; let cloudOn = true; let math = null; let side = null; let shake = null; let foe = null; let still = null;

  container.innerHTML = `
    <div class="ch-root">
      <div class="ch-view" data-view></div>
      <div class="ch-panel hidden" data-panel></div>
      <div class="quest-hud-overlay ch-hud">
        <div class="quest-hud-top">
          <div class="quest-nav-cluster">
            <button type="button" class="btn-secondary quest-btn-sm" data-do="leave">Leave</button>
            <button type="button" class="btn-secondary quest-btn-sm" data-do="prev" aria-label="Previous stage">Back</button>
            <button type="button" class="btn-secondary quest-btn-sm" data-do="next" aria-label="Next stage">Next</button>
            <span class="stage-counter" data-count></span>
            <div class="stage-pill-track" data-dots></div>
          </div>
          <div class="colormap-legend" data-key><div class="ch-key-words"><span class="ch-neg">Electron-rich</span><span class="ch-pos">Electron-poor</span></div><div class="ch-key-bar" style="background: ${KEY_BAR}"></div></div>
        </div>
        <div class="stage-card-wrap">
          <div class="stage-dock-bar hidden" data-dock><button type="button" class="btn-secondary quest-btn-sm stage-reopen-btn" data-do="show">Question</button><button type="button" class="btn-primary quest-btn-sm" data-do="go2">Submit</button></div>
          <div class="stage-prompt-card" data-card>
            <div class="stage-header"><div class="stage-title" data-title></div><button type="button" class="btn-secondary quest-btn-sm" data-do="hide">Hide</button></div>
            <div class="stage-instruction" data-text aria-live="polite"></div>
            <div data-answer></div>
            <div class="stage-tip" data-tip></div>
            <div data-say aria-live="polite"></div>
            <div data-hints></div>
            <div data-math></div>
            <div class="stage-toolbar"><div class="stage-toolbar-left" data-tools></div><div class="stage-toolbar-right"><button type="button" class="btn-primary quest-btn-sm" data-do="go">Submit</button></div></div>
          </div>
        </div>
      </div>
    </div>`;
  const q = s => container.querySelector(s); const el = n => q(`[data-${n}]`); const key = n => q(`[data-do="${n}"]`);
  const touch = new Touch(el('view'), eye, { flat: flat3 });

  const section = () => all[at].sectionIndex; const mates = () => all.filter(s => s.sectionIndex === section());
  const isBoss = () => Boolean(chart[section()]?.boss); const cleared = n => done.has(n); const furthest = () => { const m = mates(); const k = m.findIndex(s => !cleared(s.n)); return k < 0 ? m.length - 1 : k; };

  /* ---------------------------------------------------------------- view */

  /** The part of the glass no panel covers, less a line's height when the molecules have names under them. */
  function openBox() {
    const r = touch.canvas.getBoundingClientRect(); const W = r.width || window.innerWidth; const H = r.height || window.innerHeight;
    const seen = s => { const e = q(s); if (!e || e.classList.contains('hidden')) return null; const k = e.getBoundingClientRect(); return k.width > 1 && k.height > 1 ? { l: k.left - r.left, t: k.top - r.top, r: k.right - r.left, b: k.bottom - r.top, w: k.width } : null; };
    const plate = boss?.hud.root?.isConnected ? boss.hud.root.getBoundingClientRect() : null;
    const box = freeBox(W, H, {
      top: seen('.quest-hud-top'), card: seen('[data-card]') || seen('[data-dock]'), panel: seen('[data-panel]'),
      plate: plate && plate.height > 1 ? { l: plate.left - r.left, t: plate.top - r.top, r: plate.right - r.left, b: plate.bottom - r.top, w: plate.width } : null
    });
    if (scene?.tags) box.h -= TAG_ROOM;
    return { W, H, box };
  }
  /** On a narrow screen a panel fills the strip between the buttons and the card, whatever their heights are; the style sheet places it elsewhere. */
  function fitPanel() {
    const p = q('[data-panel]'); if (!p) return; const open = !p.classList.contains('hidden'); const over = open && p.classList.contains('is-over'); let top = ''; let height = ''; let left = ''; let right = '';
    p.classList.toggle('is-alone', !scene); const W = window.innerWidth; const H = window.innerHeight; const rect = e => { const r = e?.getBoundingClientRect(); return r && r.width > 1 && r.height > 1 ? r : null; };
    const bar = rect(q('.quest-hud-top')); const c = q('[data-card]'); const k = rect(c && !c.classList.contains('hidden') ? c : q('[data-dock]')); const plate = boss?.hud.root?.isConnected ? rect(boss.hud.root) : null;
    const beside = k && bar && k.left > W * 0.4 && k.width < W * 0.6; // a phone held sideways, its card at the right
    // A boss's plate lies over the glass, so the sheets start below it, unless it stands over the card.
    const under = plate && plate.top < H * 0.4 && !(beside && plate.left > k.left - 20) ? plate.bottom : 0; const part = over && scene ? (beside ? 0.6 : 0.54) : 1;
    // Panels that are worked by hand stand beside such a card at their full height; a sheet leaves room for the molecule under it.
    if (open && beside && (over || p.querySelector('.ch-energy, .ch-route'))) { const from = Math.max(bar.bottom, under) + 4; left = '4px'; right = `${Math.round(W - k.left + 6)}px`; top = `${Math.round(from)}px`; height = `${Math.round((H - from - 6) * part)}px`; }
    else if (open && W <= 760 && bar && k) { const from = Math.max(bar.bottom, under); const h = k.top - from - 12; if (h > 40) { top = `${Math.round(from + 6)}px`; height = `${Math.round(part < 1 ? Math.max(130, h * part) : Math.max(200, h))}px`; } }
    else if (over && under) { const h = H - under - 6; top = `${Math.round(under + 6)}px`; height = `${Math.round(Math.min(part < 1 ? 460 : 620, h * (part < 1 ? 0.56 : 0.92)))}px`; }
    for (const [name, v] of Object.entries({ top, height, left, right })) if (p.style[name] !== v) p.style[name] = v;
  }
  let boxAge = 1; let laid = null;
  /** A stage with the columns its molecules were first set out in, so they stand where they stood once it is answered. */
  const full = S => (laid && S.stack === 'fit' ? { ...S, stack: laid } : S);
  function tick(dt) {
    if (dead) return; boxAge += dt;
    if (boxAge > 0.15) { boxAge = 0; fitPanel(); const { W, H, box } = openBox(); touch.resize(W, H); const was = JSON.stringify([eye.W, eye.H, eye.want]); eye.setGlass(W, H, box); if (was !== JSON.stringify([W, H, box])) touch.dirty = true; }
    if (eye.step(dt)) touch.dirty = true;
    still?.update(dt, eye);
    if (shake && !play) { shake.t += dt; shake.step(shake.t); touch.dirty = true; view?.moved(scene); }
    if (play) {
      play.t += dt / play.seconds; const t = Math.min(1, play.t); const f = scene.drawing ? { t, k: 0, p: null } : { ...between(play.from, play.to, t), t };
      touch.frame = f; touch.dirty = true; if (view && !scene.drawing) view.setFrame(scene, f);
      if (play.t >= 1) { const end = play.end; play = null; touch.frame = null; end(); }
    }
    touch.paint(dt);
  }

  function show(next, opts = {}) {
    scene = next; shake = scene && !scene.drawing && opts.vibrate ? { t: 0, ...shaker(scene, opts.vibrate, calm() ? 0.35 : 1) } : null; el('key').classList.toggle('hidden', !scene || scene.drawing || opts.cloud === false || Boolean(scene.off?.has('map')));
    touch.cloud = cloudOn && opts.cloud !== false; touch.set(scene, opts); touch.eye.fixed = Boolean(scene?.drawing);
    view?.setScene(scene, { cloud: opts.cloud !== false }); view?.setCloud(cloudOn);
  }
  /** Run steps from the scene on the glass, one after another, then `then`. */
  function run(steps, opts, then) {
    if (!steps.length || !scene) { then?.(); return; }
    const [arrows, ...rest] = steps; const to = advance(scene, arrows); if (to.error) { console.error(`Chamber: ${to.error}`); then?.(); return; }
    touch.locked = true; touch.arrows = arrows.become ? [] : arrows.map(a => ({ ...a })); touch.dirty = true;
    play = { t: 0, seconds: calm() ? 0.05 : STEP_SECONDS, from: scene, to, end() { show(to, opts); touch.locked = true; soundscape.playBondSnap?.(); run(rest, opts, then); } };
  }

  /* ---------------------------------------------------------------- stage */

  const lead = () => all[at].lead || [];
  function load(n, { skipLead = false } = {}) {
    if (n < 0 || n >= all.length) return;
    const from = at === null ? -1 : section(); at = n; step = 0; play = null; card = 0; ctx.onStageChange?.(n);
    if (from !== section()) enter();
    phase = !skipLead && lead().length && !cleared(n) ? 'lead' : 'work'; el('card').classList.remove('hidden'); el('dock').classList.add('hidden'); fill();
  }
  /** Coming to a section: a boss brings its health plate and a fresh rig. */
  function enter() {
    boss?.hud.dispose(); boss = null; drain(); standFoe(); if (!isBoss()) return;
    const total = mates().length; boss = { left: INTEGRITY, hud: new BossHud({ name: chart[section()].title, maxHp: total * 100, total, integrity: INTEGRITY }) }; boss.hud.setPhase(0, total); boss.hud.setRig(INTEGRITY, INTEGRITY); boss.hud.showIntro(); ready4(foeOf(chart[section()]));
  }

  /** The body of the boss whose section this is, behind the molecules (`foe3d.js`; the still of it at 3D Off, `foe2d.js`). */
  function standFoe() {
    foe = null; view?.setFoe(null); still?.dispose(); still = null; const it = foeOf(chart[section()]); if (!it || dead) return Promise.resolve(); const opts = { shed: it.shed, calm: calm() }; const here = section();
    if (flat3) { still = foe = new Foe2D(el('view'), it.id, opts); foe.motion.stand(all[at].inSection); return Promise.resolve(); }
    if (!view) return Promise.resolve();
    return import('./foe3d.js').then(m => m.loadFoe(it.id).then(f => { if (dead || section() !== here || foe) return; foe = new m.Foe3D(f, opts); foe.motion.stand(all[at].inSection); view.setFoe(foe); ctx.stage.warmActiveQuest?.(); })).catch(e => console.warn('Chamber: a boss came without its body.', e));
  }

  /**
   * The boss comes at the player for the phase just solved (`../fight/`): in its own bog at 3D On, in pixels at 3D Off. Once for each phase; the
   * phase is already won, so nothing here can lose it.
   */
  const fought = new Set(); let assault = null, coming = false, bog = null;
  function comeAt(S, m, last) {
    const it = foeOf(chart[section()]), at0 = `${section()}.${S.inSection}`; if (!it || coming || fought.has(at0) || calm() || assaultsOff()) return; fought.add(at0); hold(true); const gone = () => dead || all[at] !== S || phase !== 'done';
    const o = { stage: ctx.stage, id: it.id, species: it.id, shed: it.shed, place: 'bog', index: S.inSection, total: m.length, last, clean: boss.left === INTEGRITY, dead: gone, onEnd: () => { assault = null; hold(false); key('go').focus({ preventScroll: true }); } };
    new Promise(r => setTimeout(r, 420)).then(() => (gone() ? null : flat3 || !ctx.stage ? fightFlat(o) : (bog || ready4(it))?.then(b => b?.run(o)))).then(f => { if (!f) hold(false); else if (dead) f.dispose(); else if (coming) assault = f; }).catch(e => { console.warn('The assault could not start:', e); document.body.classList.remove('fight-on'); hold(false); });
  }
  /** While the boss is on its way the next phase waits. */
  function hold(on) { coming = on; if (!dead) key('go').disabled = key('go2').disabled = on; }
  /** What a fight needs is fetched and built while the first phase is being worked. */
  function ready4(it) {
    if (!it || calm() || assaultsOff()) return null; if (flat3 || !ctx.stage) { loadSprite(it.id).catch(() => {}); return null; }
    let mine = null; const left = () => dead || bog !== mine; mine = bog = import('../fight/bog3d.js').then(b => b.Bog.build(ctx.stage, { id: it.id, species: it.id, shed: it.shed }, left)); mine.catch(() => { if (bog === mine) bog = null; }); return mine;
  }
  function drain() { const was = bog; bog = null; was?.then(b => b?.dispose()).catch(() => {}); }

  /** Draw the card and the glass for where things stand. */
  function fill() {
    const S = all[at]; const m = mates(); panel?.dispose?.(); panel = null; side?.dispose?.(); side = null; math?.dispose(); math = null; el('answer').innerHTML = ''; el('panel').innerHTML = ''; el('panel').classList.add('hidden'); el('math').innerHTML = ''; say();
    el('count').innerHTML = `<span class="ch-section">${esc(stripMath(chart[section()]?.title || SITE.title || ''))} </span><strong>${S.inSection + 1}</strong>/${m.length}`;
    const free = !boss; el('dots').classList.toggle('hidden', m.length < 2 || Boolean(boss)); // a boss's plate counts its own phases
    el('dots').innerHTML = m.map((s, k) => { const ok = free && k <= furthest(); return `<button type="button" class="stage-dot${cleared(s.n) ? ' completed' : ''}${s.n === at ? ' active' : ''}${ok ? ' clickable' : ''}" data-to="${s.n}" ${ok ? '' : 'disabled'} aria-label="Stage ${k + 1}"${s.n === at ? ' aria-current="step"' : ''}></button>`; }).join('');
    key('prev').disabled = !free || S.inSection === 0; key('next').disabled = !free || S.inSection >= furthest(); for (const k of ['prev', 'next']) key(k).classList.toggle('hidden', m.length < 2);
    if (phase === 'lead') { fillLead(); return; }
    el('title').textContent = stripMath(S.title); el('text').innerHTML = renderMath(S.prompt); el('tip').textContent = TIPS[wayOf(S)] && !learned(wayOf(S)) ? TIPS[wayOf(S)] : '';
    laid = null; if (S.stack === 'fit') { const { box } = openBox(); laid = columnsFor(S, box.w, box.h * (S.panel || S.panelAfter ? 0.46 : 1)); }
    start = openScene(full(S)); eye.home(); lastScenes = null; frameFor(S); show(start, optsOf(S)); touch.locked = false;
    const P = PANELS.get(S.kind); if (P) { const host = P.area === 'glass' ? el('panel') : el('answer'); if (P.area === 'glass') host.classList.remove('hidden'); panel = P.factory(host, S, () => say(), glass); }
    if (S.panel && S.panel !== S.kind) { el('panel').classList.remove('hidden'); side = PANELS.get(S.panel).factory(el('panel'), S, () => {}, glass); }
    touch.onChange = () => say(); tools(); hints(); label('Submit'); key('go').disabled = false; key('go2').disabled = false;
  }
  /** For a panel that moves what is on the glass (`twist.js`): the scene, and drawing it again once it has been changed. */
  const glass = { scene: () => scene, redraw() { touch.dirty = true; view?.setScene(scene, { cloud: scene && !scene.loose && all[at].cloud !== false }); },
    /** For a panel that builds what is on the glass (`sketch.js`): put a scene there, whose places call `onTap` when tapped, and ring one of them. */
    put(next, onTap) { show(next, { mode: 'tap', kinds: ['atom', 'bond'], cloud: false }); touch.onTap = onTap; touch.locked = false; eye.frame([next, { sites: [{ at: [2, 1.05, 0] }] }], { fixed: true }); },
    arm(id) { touch.armed = id; touch.dirty = true; }
  };
  touch.onSpin = () => glass.redraw();
  const optsOf = S => ({ mode: TOUCHED[S.kind] ? S.kind : null, kinds: S.touch || (S.half ? ['atom', 'e', 'bond'] : TOUCHED[S.kind]), one: S.one, half: S.half, cloud: S.cloud, vibrate: S.vibrate });
  /** Stand back far enough for every scene this stage will show, so nothing drifts off the glass when a molecule leaves. */
  function frameFor(spec, steps = playOf(spec)) { const first = openScene(full(spec.tagsAfter && !spec.tags ? { ...spec, tags: spec.tagsAfter } : spec)); if (!first) return; const list = spec.after?.mols ? [first] : runSteps(first, steps); eye.frame(list.error ? [first] : list, { fixed: Boolean(first.drawing) }); touch.dirty = true; }
  const learned = k => { try { return sessionStorage.getItem(`avalon_chamber_${k}`) === '1'; } catch (e) { return false; } };

  function fillLead() {
    const c = lead()[card]; const S = all[at]; const spec = hasScene(c) ? c : null; el('title').textContent = stripMath(S.title); el('text').innerHTML = rich(c.text); el('tip').textContent = ''; el('hints').innerHTML = '';
    eye.home(); if (spec) { frameFor(spec, c.play || []); show(openScene(spec), { cloud: c.cloud, vibrate: c.vibrate }); } else show(null);
    panel?.dispose?.(); panel = null; side?.dispose?.(); side = null; el('panel').innerHTML = ''; el('panel').classList.toggle('hidden', !c.panel); if (c.panel) { panel = PANELS.get(c.panel).factory(el('panel'), c, () => {}, glass); panel.lock(true); }
    touch.sites = Array.isArray(c.mark) ? [...c.mark] : Object.keys(c.mark || {}); touch.names = Array.isArray(c.mark) ? null : c.mark || null;
    touch.locked = true; label(card < lead().length - 1 ? 'Next' : 'Start'); key('go').disabled = key('go2').disabled = false;
    el('tools').innerHTML = `${card > 0 ? '<button type="button" class="btn-secondary quest-btn-sm" data-do="lead-back">Back</button>' : ''}${c.play ? '<button type="button" class="btn-secondary quest-btn-sm" data-do="lead-play">Play again</button>' : ''}${more('', ' ch-phone')}`;
    if (c.play) run(c.play, { cloud: c.cloud });
  }

  /** Keys a stage can be worked without. A laptop shows them in the row; a phone keeps them behind More, with the stages and Hide (`mobile-bench.css`). */
  function more(keys, only = '') {
    const m = mates(); const stages = m.length > 1 && !boss ? m.map((s, k) => `<button type="button" class="btn-secondary quest-btn-sm ch-phone ch-stage" data-to="${s.n}" aria-label="Stage ${k + 1}"${s.n === at ? ' aria-current="step"' : ''}${k <= furthest() ? '' : ' disabled'}>${k + 1}</button>`).join('') : '';
    return `<button type="button" class="btn-secondary quest-btn-sm ch-phone" data-do="more" aria-expanded="false">More</button><div class="ch-more-list${only}">${keys}<button type="button" class="btn-secondary quest-btn-sm ch-phone" data-do="hide">Hide question</button>${stages ? `<div class="ch-stages ch-phone">${stages}</div>` : ''}</div>`;
  }

  function tools() {
    const S = all[at]; const has = glossaryFor(ctx.quest?.id)?.terms.length; const primer = needsFor(ctx.quest?.id, at + 1).length; const b = (d, t, x = '') => `<button type="button" class="btn-secondary quest-btn-sm" data-do="${d}"${x}>${t}</button>`;
    q('.ch-root').classList.toggle('is-done', phase === 'done');
    el('tools').innerHTML = phase === 'done'
      ? (lastScenes?.steps.length ? b('replay', 'Play again') : '') + more(has ? b('terms', 'Glossary') : '', ' ch-phone')
      : [S.hints?.length ? b('hint', '') : '', TOUCHED[S.kind] || panel ? b('clear', 'Clear') : ''].join('') + more([lead().length ? b('lead', 'Lesson') : '', primer ? b('primer', 'Primer') : '', has ? b('terms', 'Glossary') : '', scene && !scene.drawing && S.cloud !== false && !S.hide?.includes('map') ? b('cloud', 'Charge map', ` aria-pressed="${cloudOn}"`) : ''].join(''));
    hints();
  }
  function hints() {
    const S = all[at]; const n = rungs.get(at) || 0; const list = S.hints || []; const k = key('hint');
    if (k) { k.textContent = n < list.length ? `Hint ${n + 1}/${list.length}` : 'No hints left'; k.disabled = n >= list.length; }
    el('hints').innerHTML = phase === 'work' && n ? `<div class="hint-banner">${list.slice(0, n).map((t, i) => `<div class="hint-rung${i === n - 1 ? ' fresh' : ''}"><span class="hint-rung-text">${rich(t)}</span></div>`).join('')}</div>` : '';
  }
  const label = t => { key('go').textContent = t; key('go2').textContent = t; };
  function say(kind = null, title = '', body = '') { el('say').innerHTML = kind ? `<div class="stage-error-banner${kind === 'good' ? ' stage-success-banner' : kind === 'soft' ? ' soft' : ''}"><div class="banner-content">${title ? `<div class="banner-title">${esc(title)}</div>` : ''}<div class="banner-body">${rich(body)}</div></div></div>` : ''; }

  /* ---------------------------------------------------------------- answering */

  const payload = () => panel ? { ...touch.payload(), ...panel.payload() } : touch.payload();
  function submit() {
    const S = all[at]; const p = payload(); const v = grade(S, scene, p, step);
    if (v.notYet) { say('soft', '', v.msg); reopen(); return; }
    if (!v.ok) { miss(v.msg); return; }
    say(); try { if (TIPS[wayOf(S)]) sessionStorage.setItem(`avalon_chamber_${wayOf(S)}`, '1'); } catch (e) { /* the tip shows again */ }
    phase = 'busy'; touch.locked = true; panel?.lock(true); key('go').disabled = key('go2').disabled = true;
    if (S.kind === 'arrows') {
      const mine = adopt(S, scene, p.arrows, step); if (mine.scene !== scene) { scene = mine.scene; touch.scene = scene; }
      if (!lastScenes) lastScenes = { scene, steps: [] }; lastScenes.steps.push(mine.arrows);
      run([mine.arrows], { cloud: S.cloud }, () => {
        step += 1; if (step < stepsOf(S)) { phase = 'work'; show(scene, optsOf(S)); touch.locked = false; key('go').disabled = key('go2').disabled = false; say('good', `Step ${step} of ${stepsOf(S)}`, 'The molecule has changed. Draw what happens next.'); reopen(); } else win();
      });
    } else if (S.after) {
      const open = S.after.mols ? openScene(S.after) : scene; if (S.after.mols) frameFor(S.after, S.after.play || []); show(open, { cloud: S.cloud, vibrate: S.after.vibrate }); lastScenes = { scene: open, steps: S.after.play || [] }; run(lastScenes.steps, { cloud: S.cloud }, win);
    } else { bare(); win(); }
  }
  /** What the stage held back comes on to the glass, with the student's marks still on it. */
  function bare() { const S = all[at]; if (!hasScene(S) || !(S.hide?.length || S.tagsAfter || S.linksAfter)) return; const marks = [...touch.sites]; show(answeredScene(full(S)), optsOf(S)); touch.sites = marks; touch.locked = true; }
  function miss(msg) {
    soundscape.playMissBuzzer?.(); touch.shake(); const c = el('card'); c.classList.remove('error-state'); void c.offsetWidth; c.classList.add('error-state'); reopen();
    if (!boss) { say('bad', 'Not yet', msg); return; }
    boss.left -= 1; boss.hud.setRig(boss.left, INTEGRITY, { hit: true }); foe?.motion.strike();
    if (boss.left > 0) { say('bad', 'Not yet', msg); return; }
    // Out of Integrity: the trial starts over from its first phase. Hints already opened stay open.
    const first = mates()[0].n; boss.left = INTEGRITY; boss.hud.setRig(INTEGRITY, INTEGRITY); boss.hud.setHp(boss.hud.maxHp); boss.hud.setPhase(0, mates().length); load(first, { skipLead: true }); foe?.motion.stand(0); say('bad', 'Integrity lost', `${msg} The trial starts again from its first phase.`);
  }
  function win() {
    const S = all[at]; const m = mates(); const lastHere = S.inSection === m.length - 1; phase = 'done'; touch.locked = true; soundscape.playPylonWake?.();
    if (boss) { boss.hud.hit(); boss.hud.setHp((m.length - S.inSection - 1) * 100); if (lastHere) { boss.hud.defeat(); foe?.motion.end(); m.forEach(s => clear(s.n)); } else { boss.hud.setPhase(S.inSection + 1, m.length); foe?.motion.hit(); } } else clear(at);
        if (done.size >= all.length) ctx.reportComplete?.();
    noted();
    el('text').innerHTML = renderMath(S.prompt); el('tip').textContent = ''; el('hints').innerHTML = ''; say('good', '', S.reward?.text || ''); if (S.reward?.math) math = mountMathExplainer(el('math'), S.reward.math);
    tools(); label(lastHere ? endOf().label : 'Next'); key('go').disabled = key('go2').disabled = false; reopen(); key('go').focus({ preventScroll: true }); if (boss) comeAt(S, m, lastHere);
    if (!boss) el('dots').querySelector(`[data-to="${at}"]`)?.classList.add('completed');
  }
  /** A panel's names for the atoms, put beside them in whichever molecule on the glass the panel is about. */
  function noted() {
    const S = all[at]; if (S.panelAfter) { el('panel').classList.remove('hidden'); side = PANELS.get(S.panelAfter).factory(el('panel'), S, () => {}, glass); boxAge = 1; }
    const names = { ...(side?.reveal?.() || {}), ...(panel?.reveal?.() || {}) }; if (!scene || !Object.keys(names).length) return; const mols = S.after?.mols || S.mols || {};
    const mol = Object.keys(mols).find(m => (mols[m].smiles || mols[m]) === S.spectrum?.of); if (mol) { touch.notes = Object.fromEntries(Object.entries(names).map(([id, t]) => [`${mol}.${id}`, t])); touch.dirty = true; }
  }
  function clear(n) { if (done.has(n)) return; done.add(n); ctx.reportStage?.(n); }
  /** What the last key of a section does: on to the next section if it is worked here, else back outside. */
  function endOf() {
    if (ctx.finish) return ctx.finish; const here = section(); const next = chart[here + 1]; const spot = k => chart[k]?.station ?? k;
    return next && spot(here + 1) === spot(here) ? { label: 'Next section', go: () => load(all.find(s => s.sectionIndex === here + 1).n) } : { label: 'Leave station', go: () => ctx.exit?.() };
  }
  function go() {
    if (phase === 'busy' || coming) return; const S = all[at]; // a replay or a lead card's run is cut short
    if (phase === 'lead') { play = null; touch.frame = null; if (card < lead().length - 1) { card += 1; fillLead(); } else { phase = 'work'; fill(); } return; }
    if (phase === 'done') { if (S.inSection < mates().length - 1) load(at + 1); else endOf().go(); return; }
    submit();
  }
  function reopen() { el('card').classList.remove('hidden'); el('dock').classList.add('hidden'); boxAge = 1; }

  function terms() {
    const list = [...(glossaryFor(ctx.quest?.id)?.terms || [])].sort((a, b) => a.term.localeCompare(b.term));
    showModal(`<div class="quest-modal-head lq-modal-head" style="display: flex; justify-content: space-between; align-items: center;"><h2 id="ch-terms" class="section-title">Glossary</h2><button type="button" class="btn-chip" data-ch-close>Close</button></div><dl class="lq-glossary">${list.map(t => `<div class="lq-glossary-entry"><dt class="lq-glossary-term">${renderMath(t.term)}</dt><dd class="lq-glossary-def">${renderMath(t.gloss)}</dd></div>`).join('')}</dl>`, { labelledBy: 'ch-terms' });
    document.querySelector('[data-ch-close]')?.addEventListener('click', () => closeModal());
  }
  function primers() {
    const list = needsFor(ctx.quest?.id, at + 1).map(i => PRIMERS[i]).filter(Boolean); if (!list.length) return;
    showModal(`<div class="quest-modal-head lq-modal-head" style="display: flex; justify-content: space-between; align-items: center;"><h2 id="ch-primer" class="section-title">Primer</h2><button type="button" class="btn-chip" data-ch-close>Close</button></div><div class="lq-primers">${list.map((p, k) => `<section data-primer="${k}"><h3>${renderMath(p.title)}</h3>${p.html}</section>`).join('')}</div>`, { labelledBy: 'ch-primer' });
    list.forEach((p, k) => { const root = document.querySelector(`[data-primer="${k}"]`); if (root) p.wire(root); }); document.querySelector('[data-ch-close]')?.addEventListener('click', () => closeModal());
  }

  const DO = {
    leave: () => ctx.exit?.(), prev: () => load(at - 1), next: () => load(at + 1), go, go2: go,
    hide() { el('card').classList.add('hidden'); el('dock').classList.remove('hidden'); boxAge = 1; }, show: reopen,
    more() { const list = q('.ch-more-list'); const open = list.classList.toggle('is-open'); key('more').setAttribute('aria-expanded', String(open)); boxAge = 1; },
    hint() { rungs.set(at, Math.min((rungs.get(at) || 0) + 1, all[at].hints.length)); hints(); boxAge = 1; }, clear() { touch.clear(); panel?.clear(); say(); }, terms, primer: primers,
    cloud() { cloudOn = !cloudOn; touch.cloud = cloudOn; touch.dirty = true; view?.setCloud(cloudOn); key('cloud').setAttribute('aria-pressed', String(cloudOn)); },
    lead() { phase = 'lead'; card = 0; fill(); }, 'lead-back'() { play = null; touch.frame = null; card -= 1; fillLead(); }, 'lead-play'() { if (!play) fillLead(); },
    replay() { if (play || !lastScenes) return; const o = { cloud: all[at].cloud }; show(lastScenes.scene, o); run(lastScenes.steps, o); }
  };
  container.addEventListener('click', onClick);
  function onClick(e) { const d = e.target.closest('[data-do]'); if (d && !d.disabled) { soundscape.playCrtTick?.(); DO[d.dataset.do]?.(); return; } const t = e.target.closest('[data-to]'); if (t && !t.disabled) load(Number(t.dataset.to)); }
  function onKey(e) { if (e.key === 'Enter' && e.target?.matches?.('.ch-number input')) go(); }
  container.addEventListener('keydown', onKey); off.push(() => { container.removeEventListener('click', onClick); container.removeEventListener('keydown', onKey); });

  const from = Math.max(0, Math.min(all.length - 1, ctx.initialStage || 0));
  const ready = (flat3 ? Promise.resolve() : import('./view3d.js').then(({ View3D }) => { if (dead) return; view = new View3D(eye); view.onTick = tick; view.setScene(scene, { cloud: all[at].cloud !== false }); ctx.stage.setQuestScene(view); return Promise.race([standFoe(), new Promise(r => { setTimeout(r, FOE_PATIENCE); })]); }));
  load(isBossAt(from) ? all.find(s => s.sectionIndex === all[from].sectionIndex).n : from);
  function isBossAt(n) { return Boolean(chart[all[n].sectionIndex]?.boss); }
  const loop = t => { if (dead) return; const dt = Math.min(0.05, clock ? (t - clock) / 1000 : 0.016); clock = t; if (!view) tick(dt); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  // Development only: open any stage of the site (1-based), on its lead cards if asked, and reach the glass to answer it for a still.
  if (typeof window !== 'undefined' && (import.meta.env?.DEV || globalThis.navigator?.webdriver)) { window.__lqStage = (n, { lead = false } = {}) => { if (!dead) load(n - 1, { skipLead: !lead }); }; window.__chamber = { touch, eye, panel: () => panel, stage: () => all[at], win: () => win(), fight: () => assault }; }

  return {
    ready,
    /** For `verify:chamber`, which works the stages by touch. */
    test: { touch, panel: () => panel, side: () => side },
    dispose() { dead = true; assault?.dispose(); drain(); cancelAnimationFrame(raf); off.forEach(f => f()); boss?.hud.dispose(); still?.dispose(); panel?.dispose?.(); side?.dispose?.(); math?.dispose(); touch.dispose(); container.innerHTML = ''; }
  };
}

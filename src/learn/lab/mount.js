/**
 * lab/mount.js — Runs a laboratory quest: a question, a bench worked by hand, a data table, a calculation from the student's own numbers, one mistake, a report.
 *
 * `mountLab(container, ctx, { LAB, STAGES, DEBRIEF })` is what a lab's `mount` returns; `ctx` is the one every quest gets (`screens/learn-quest.js`). LAB is the experiment
 * (`quests/unit15/`): its sample, its bench, its rows, its steps, its sums and a script of its hands. STAGES are the prompts.
 *
 * Stage kinds: `predict` (never graded), `do` (the bench), `calc`, `fault` (say what a mistake does, then watch it done), `report` (percent error); and for a lab whose
 * procedure is the student's own, `write`, `do`, `answer` (the one thing graded) and `model`. What is typed as a procedure stays on the device (`store.js`).
 *
 * THE HANDS. Drag a thing to carry it. Over something it can pour into it locks on: drag up to tip it, let go to stop (`gesture.js`). A tap's lever drags open and stays open.
 * The same by taps alone: tap a thing, tap what to use it on, then
 * press and hold it to pour. A tapped thing offers, beside it, only what has no movement of its own (wash, lid, rinse). There is no panel of controls.
 */
import { esc } from '../../ui/layout.js';
import { renderMath, stripMath } from '../../ui/math.js';
import { mountMathExplainer } from '../../ui/math-explainer.js';
import { showModal, closeModal } from '../../ui/modal.js';
import { soundscape } from '../../audio/soundscape.js';
import { tierManager } from '../../three/tier.js';
import { session } from '../../session.js';
import { glossaryFor, needsFor } from '../glossary/index.js';
import { PRIMERS } from '../engine/primers.js';
import { loadEngine } from './engine.js';
import { createBench, act, keysFor, keysOn, displays, show as shown, levelRead, wareOf, under, kindOf } from './bench.js';
import { Show, unseen, nameOfKind, INTROS } from './introduce.js';
import { grown } from './sticker.js';
import { places, standing, boxes, poised, WAND } from './layout.js';
import { Grip, Tap, Shake, modeFor, plainKeys, reach, leverAt, CONTROLS, FACE, LEVER_PX, flowWord, tapFlow } from './gesture.js';
import { Glides, carryStep, leanStep } from './carry.js';
import { Eye, around } from './eye.js';
import { View2D, LEAN } from './view2d.js';
import { paintLoupe, hasLoupe } from './loupe.js';
import { Hands } from './hands.js';
import { stopsFor, placeCard, toured, tourSeen, tourAsked } from './tour.js';
import { seedOf } from './samples.js';
import { load as openBook, save as keepBook, known, meet } from './store.js';

const rich = t => renderMath(String(t || '')).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const calm = () => { try { return localStorage.getItem('avalon_motion_pref') === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const unit = u => (u ? `<span class="lab-unit">${renderMath(u.startsWith('$') ? u : `$${u}$`)}</span>` : '');
const number = t => { const v = String(t ?? '').trim().replace(/\u2212/g, '-').replace(/,/g, '').replace(/%$/, ''); return v === '' ? NaN : Number(v); };
const fixed = (v, dp) => (Array.isArray(v) ? `${v.length} points` : Number.isFinite(v) ? v.toFixed(dp) : '');
/** The movements in words, for Help. */
const MOVES = [
  ['Carry', 'Press on a thing and drag it. Let go over a balance, a hot plate or a stand to set it there, or anywhere else to put it back.'], ['Pour', 'Hold it over a vessel until it settles above the opening, then drag up to tip it. The farther up you drag, the faster it runs. Let go to stop.'],
  ['Swirl', 'Pick up the vessel and shake it from side to side.'], ['Pipet', 'Carry its tip into a liquid and drag up to draw. Carry it to the next vessel and drag down to let it out.'],
  ['Tap of a buret', 'Drag the white tap up to open it and down to close it. It stays where you leave it. One click lets one drop fall, and the mouse wheel moves it a little at a time.'], ['Instruments', 'Press the keys and turn the knobs on the instruments themselves.'],
  ['Slower', 'Hold Shift to move everything more slowly.'], ['Without dragging', 'Tap a thing, then tap what to use it on. Press and hold it to pour: the longer you hold, the faster it runs. A short press gives the least it can.'], ['Look', 'Drag the empty wall to move along the bench.']
];
/** Percent a value is off from the true one. */
export const percentError = (got, truth) => Math.abs(got - truth) / Math.abs(truth) * 100;

export function mountBench(container, ctx, { LAB, STAGES, DEBRIEF }) {
  const flat = !tierManager.is3D() || !ctx.stage; const done = ctx.done || new Set(); const off = []; const rungs = new Map(); const eye = new Eye(); eye.calm = calm(); const glides = new Glides(eye.calm); const book = openBook(LAB.id);
  let at = 0; let phase = 'work'; let dead = false; let raf = 0; let clock = 0; let view = null; let bench = null; let sample = null; let L = null; let first = null; let active = null; let math = null; let replay = null; let holding = null; let drag = null; let tab = 'steps'; let note = ''; let pickChoice = null; let ran = false; let given = {};
  const hand = { held: null, over: null, tilt: 0, at: null, taps: {}, point: [] }; let grip = null; let tap = null; let carrying = null; const shake = new Shake(); const S = () => STAGES[at]; const keep = () => keepBook(LAB.id, book);
  const seed = () => seedOf(`${session.player?.player_id || session.player?.username || 'guest'}|${LAB.id}|${book.tries}`);

  container.innerHTML = `
    <div class="lab-root${LAB.lesson ? " is-lesson" : ""}" data-tab="steps">
      <div class="lab-view" data-view></div>
      <div class="lab-top"><div class="quest-nav-cluster">
        <button type="button" class="btn-secondary quest-btn-sm" data-do="leave">Leave</button><button type="button" class="btn-secondary quest-btn-sm" data-do="prev">Back</button><button type="button" class="btn-secondary quest-btn-sm" data-do="next">Next</button>
        <span class="stage-counter" data-count></span><div class="stage-pill-track" data-dots></div></div></div>
      <div class="lab-tabs" role="tablist"><button type="button" role="tab" data-tab="steps">Steps</button><button type="button" role="tab" data-tab="data">Data</button></div>
      <section class="lab-card" data-card aria-label="What to do"><div class="lab-scroll">
        <div class="lab-title" data-title></div><p class="lab-prompt" data-text aria-live="polite"></p><div data-body></div><div data-say aria-live="polite"></div><div data-hints></div><div data-math></div></div>
        <div class="lab-tools"><div data-tools></div><button type="button" class="btn-primary quest-btn-sm" data-do="go">Submit</button></div></section>
      <div class="lab-hand" data-hand><canvas class="lab-loupe hidden" data-loupe aria-hidden="true"></canvas><div class="lab-said" data-note aria-live="polite"></div></div>
      <div class="lab-marks" data-marks aria-hidden="true"></div><div class="lab-tags" data-tags aria-hidden="true"></div><div class="lab-finger hidden" data-finger aria-hidden="true"></div><section class="lab-intro" data-intro aria-live="polite"></section><div class="lab-keys hidden" data-keys role="group"></div><div class="lab-shelf" data-shelf role="group" aria-label="Everything on the bench"></div>
      <section class="lab-data" data-data aria-label="Data table"></section>
      <div class="lab-tour hidden" data-tour></div>
    </div>`;
  const root = container.querySelector('.lab-root'); const el = n => root.querySelector(`[data-${n}]`); const key = n => root.querySelector(`[data-do="${n}"]`);

  /* ---------------------------------------------------------------- the bench */

  /** The bench as the student finds it. Bottles are the large ones, so what is printed on them can be read. */
  function fresh(fault = false) { const b = createBench(LAB.bench(sample, { fault }), seed()); const narrow = window.innerWidth < 761; for (const i of Object.values(b.items)) if (i.bottle) i.ware += `@${grown(i.ware, narrow)}`; return b; }
  function setOut(fault = false) { sample = LAB.sample(seed()); bench = fresh(fault); drop(); glides.clear(); L = places(bench, window.innerWidth < 761); eye.limit = L.width / 2; eye.slide = 0; redraw(); wide(true); }
  function drop() { hand.held = null; hand.over = null; hand.tilt = 0; hand.at = null; grip = null; carrying = null; shutTap(); }
  function shutTap() { if (tap) { tap = null; hand.taps = {}; } }
  /** What the bench was last drawn with: the hand, and whatever is still on its way to where it belongs. */
  let drawn = hand;
  /** What the practice bench has not brought out yet: a thing stands on it from the step that first needs it. */
  const away = new Set();
  function bringOut() { if (!LAB.lesson) return; away.clear(); const out = new Set(LAB.steps.slice(0, stepNow() + 1).flatMap(k => k.point || [])); for (const id of [...Object.keys(bench.items), ...Object.keys(bench.tools)]) if (!out.has(id)) away.add(id); }
  function redraw() {
    if (show) { view?.set(show.s, show.hand, show.L); return; } if (!view || !L) return; drawn = { ...hand, away, point: carrying ? hand.point : pointed() };
    if (replay) glides.clear(); else { drawn.moving = {}; for (const i of Object.values(bench.items)) { const p = glides.place(i.id, standing(bench, L, i.id, hand), hand.held === i.id && Boolean(hand.at)); if (p) drawn.moving[i.id] = p; } }
    view.set(bench, drawn, L); marks();
  }
  /** Corners round what a step needs (green) and what the hand is on (amber), for the built bench and the drawn one. The practice bench names them as well. */
  const marked = new Map();
  function marks() {
    const box = el('marks'); if (box.parentNode !== surface) surface.append(box); const want = new Map();
    if (!show && view && eye.now && (working() || tour)) { const put = (id, tone) => { if (id && !want.has(id) && (bench.items[id] || bench.tools[id]) && !away.has(id)) want.set(id, tone); }; if (!hand.at) { put(hand.held, 'on'); } put(hand.over, 'on'); for (const id of drawn.point || []) if (id !== hand.held || !hand.at) put(id, 'next'); }
    for (const [id, m] of marked) if (!want.has(id)) { m.remove(); marked.delete(id); } if (!want.size) return; const all = boxes(bench, L, drawn);
    const names = [];
    for (const [id, tone] of want) {
      const b = all.find(q => q.id === id); let m = marked.get(id); if (!m) { m = document.createElement('div'); m.className = 'lab-mark'; if (LAB.lesson) m.innerHTML = `<span>${renderMath((bench.items[id] || bench.tools[id]).label)}</span>`; box.append(m); marked.set(id, m); } const tall = bench.items[id] && wareOf(bench.items[id]).stand;
      const [x, base, k] = view.project(b.x, tall ? 0 : b.y, b.z); const [, top] = view.project(b.x, b.y + b.h, b.z); const w = (b.w + (tall ? 5 : 0.8)) * k; const t = Math.max(eye.box.t, top - 6); m.dataset.tone = tone; m.style.transform = `translate(${(x - w).toFixed(1)}px, ${t.toFixed(1)}px)`; m.style.width = `${(w * 2).toFixed(1)}px`; m.style.height = `${Math.max(12, base - t + (bench.tools[id] ? 1.2 : 0.6) * k).toFixed(1)}px`;
      const word = m.firstElementChild; if (word) { m.wide ||= word.offsetWidth; const r = { x, w: m.wide / 2 + 4, y: base + (bench.tools[id] ? 1.2 : 0.6) * k + 5 }; let low = 0; for (const q of names) if (Math.abs(q.x - r.x) < q.w + r.w && Math.abs(q.y - r.y - low) < 27) low = q.y + 29 - r.y; r.y += low; names.push(r); word.style.marginTop = `${low.toFixed(1)}px`; }
    }
  }

  /* ---------------------------------------------------------------- an instrument met for the first time */

  /** Shown one at a time (`introduce.js`): in a guided lab when its step comes, in the others before the work begins. Nothing on the bench carries its name after that. */
  let show = null; let queue = []; const robot = Boolean(globalThis.navigator?.webdriver); const asked = (() => { try { return localStorage.getItem('avalon_lab_intros') === 'show'; } catch (e) { return false; } })();
  function due() {
    if (robot && !asked) return []; const q = [...Object.values(bench.tools), ...Object.values(bench.items).filter(i => !i.bottle)]; const here = LAB.guide === 'guided' ? LAB.steps[stepNow()]?.point || [] : null; const later = new Set(here ? LAB.steps.flatMap(k => k.point || []) : []);
    const kinds = unseen(q.filter(i => !here || here.includes(i.id) || !later.has(i.id)).map(kindOf), known()); return kinds.filter(k => !kinds.some(o => INTROS[o].covers?.includes(k)));
  }
  /** A step that comes due in the middle of a pour waits until the hands are empty. */
  let soon = 0; const busy = () => Boolean(drag || grip || carrying || tap || hand.at || glides.busy);
  function introduce() { soon = 0; if (show || tour || !working()) return; if (busy()) { soon = 0.5; return; } const list = due(); if (list.length) present(list); }
  function present(list) { drop(); stopHold(); queue = list; let n = 0; const next = () => { if (n >= queue.length) { finishShow(); return; } show = new Show(queue[n], { narrow: phoneNow(), calm: calm() }); show.at = n; root.classList.add('is-intro'); card(); fit(); eye.slide = 0; eye.look(show.frame(), true); redraw(); }; present.next = () => { meet(queue[n]); for (const k of INTROS[queue[n]].covers || []) meet(k); n++; next(); }; next(); }
  function hush() { show = null; queue = []; root.classList.remove('is-intro'); el('tags').innerHTML = ''; el('finger').classList.add('hidden'); }
  function finishShow() { hush(); eye.slide = 0; fit(); wide(true); redraw(); hands(); steps(); shelf(); el('view').focus?.(); }
  function card() {
    const d = show.def; const last = show.at === queue.length - 1; el('intro').innerHTML = `<div class="lab-intro-words"><h2 class="lab-intro-name">${renderMath(d.name)}</h2><p>${rich(d.use)}</p></div><div class="lab-intro-keys">${queue.length > 1 ? `<span class="lab-step-count">${show.at + 1} of ${queue.length}</span>` : ''}<button type="button" class="btn-secondary quest-btn-sm" data-do="replay">Show again</button><button type="button" class="btn-primary quest-btn-sm" data-do="met">${queue.again ? 'Done' : last ? 'Start' : 'Next'}</button></div>`; root.querySelector('[data-do="met"]').focus({ preventScroll: true });
  }
  /** The name beside the instrument until the hands start, and the finger that works it. */
  function caption() {
    const box = el('tags'); if (box.parentNode !== surface) surface.append(box); const q = show.L.ids[show.subject]; if (show.naming) { if (!box.firstChild) { box.innerHTML = `<span>${renderMath(show.def.name)}</span>`; } const [x, y] = view.project(q.x, q.y, q.z + 3); box.firstChild.style.transform = `translate(-50%, 0) translate(${x.toFixed(0)}px, ${(y + 12).toFixed(0)}px)`; } else if (box.firstChild) box.innerHTML = '';
    const f = show.finger; const dot = el('finger'); dot.classList.toggle('hidden', !f); if (!f) return; if (dot.parentNode !== surface) surface.append(dot); let x; let y; if (f.on) { [x, y] = spotOf(show.s.tools[f.on] || show.s.items[f.on], f.control, show.L); y -= (f.up || 0) * eye.scale; } else [x, y] = view.project(f.x, f.y, f.z); dot.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; dot.classList.toggle('is-down', Boolean(f.down));
  }
  /** Where on the glass a key, a knob or a tap's lever is. */
  function spotOf(q, c, at = L) { const p = at.ids[q.id]; if (c === 'lever') { const k = leverAt(q); return view.project(p.x + k.x, p.y + k.y, p.z + k.z); } const k = CONTROLS[q.kind][c]; if (flat) { const f = FACE[q.kind][c].at; return view.project(p.x + f[0] + f[2] / 2, p.y + f[1] + f[3] / 2, p.z); } return view.project(p.x + k.x, p.y + k.y, p.z + k.z); }
  function playShow(dt) { show.step(dt); if (show.flow) { view.flow(show.flow); show.flow = null; } view.set(show.s, show.hand, show.L); view.dirty = true; caption(); }
  const pointed = () => (tour && LAB.guide === 'guided' ? LAB.steps[0].point : LAB.guide === 'guided' && S().kind === 'do' && phase === 'work' ? LAB.steps[stepNow()]?.point || [] : []);
  const stepNow = () => { const k = LAB.steps.findIndex((q, n) => !reached(n)); return k < 0 ? LAB.steps.length : k; };
  let high = 0; const reached = n => n < high;
  /** Steps are ticked in order, and a step once reached stays reached. */
  function climb() { for (const r of LAB.rows) if (r.auto) { const v = r.auto(bench); if (v !== null && v !== book.rows[r.id]) { book.rows = { ...book.rows, [r.id]: v }; keep(); data(); } } const was = high; while (high < LAB.steps.length && LAB.steps[high].done(bench, book.rows, sample)) high++; if (high !== was) soundscape.playCrtTick?.(); return high !== was; }

  function wide(jump = false) {
    if (!L || show) return; const all = boxes(bench, L, hand); const w = phoneNow() ? Math.min(L.width + 6, eye.to.w / 4.3) : L.width + 8; const low = all.filter(b => !(bench.items[b.id] && wareOf(bench.items[b.id]).stand)); const top = Math.max(38, ...low.map(b => b.y + b.h - (L.ids[b.id]?.z < -10 ? L.ids[b.id].z * LEAN : 0))) + 3; const foot = phoneNow() ? 13 : 10;
    // Height to spare goes mostly over the shelf, so the worktop sits low on the glass the way a bench does.
    const spare = Math.max(0, w * eye.to.h / eye.to.w - top - foot); eye.look({ x: 0, y: (top - foot) / 2 + spare * 0.2, w, h: top + foot }, jump);
  }
  function near() {
    const ids = [hand.held, hand.over].filter(Boolean); if (!ids.length || carrying || eye.calmAfter) /* the view keeps still under a hand that is carrying */ { eye.calmAfter = false; wide(); return; } const all = boxes(bench, L, { ...hand, at: null, tilt: 0.7 }); const list = all.filter(b => ids.includes(b.id));
    for (const id of ids) { const host = bench.items[id]?.on || (bench.items[id] && wareOf(bench.items[id]).stand ? under(bench, id)?.id : null) || (bench.tools[id] ? under(bench, id)?.id : null); const b = host && all.find(q => q.id === host); if (b) list.push(b); }
    const r = around(list.map(b => (bench.items[b.id] && wareOf(bench.items[b.id]).stand ? { ...b, w: 6, ...(hand.over === b.id && !bench.tools[hand.held] && !wareOf(bench.items[hand.held]).stand && bench.items[hand.held].bottle ? { y: b.y + b.h - 14, h: 14 } : { y: 0, h: 33 }) } : b)), 6, 34); if (phoneNow()) { r.h += 6; r.y -= 3; } if (hand.over || !eye.slide) eye.slide = 0; const now = eye.now; if (!hand.over && now && r.x - r.w / 2 > now.x - now.w / 2 && r.x + r.w / 2 < now.x + now.w / 2) return; eye.look({ ...r, x: r.x });
  }

  /** One act, and everything that follows from it on the screen. */
  function doit(action, quiet = false) {
    let next; try { next = act(bench, action); } catch (e) { console.error(e); return false; } bench = next; note = bench.note || ''; if (bench.stop) { soundscape.playMissBuzzer?.(); stopHold(); }
    const m = bench.moved; if (m) view?.flow(m);
    const up = climb(); if (action.do === 'put' || action.do === 'home' || action.do === 'stand' || action.do === 'unstand') { hand.over = null; hand.tilt = 0; grip = null; } void quiet;
    redraw(); hands(); dataLive(); if (up) { steps(); data(); shelf(); introduce(); finished(); } return !bench.stop;
  }
  function choose(id) { // one tap
    if (!working()) return; shutTap(); if (id === hand.held && !hand.over) { drop(); } else if (hand.held && hand.held !== id) { const a = hand.held; const k = modeFor(bench, a, id) ? [a, id] : modeFor(bench, id, a) ? [id, a] : null; if (k) bring(...k); else { drop(); hand.held = id; } } else { const was = hand.over; drop(); hand.held = was === id ? was : id; }
    note = ''; after();
  }
  function bring(a, b) { const keys = keysFor(bench, a, b); const mode = modeFor(bench, a, b); drop(); hand.held = a; if (mode?.kind === 'place' && keys.length === 1 && ['put', 'stand', 'vial', 'dip'].includes(keys[0].id)) { doit({ do: keys[0].id, a, b }); drop(); hand.held = b; } else { hand.over = b; grip = mode && mode.kind !== 'place' ? new Grip(bench, a, b, mode) : null; } }
  function after() { near(); redraw(); hands(); shelf(); }
  const working = () => S().kind === 'do' && phase === 'work' && !replay && !show && !tour;

  /* ---------------------------------------------------------------- the tour */

  /** Over whatever stage is open: the bench stage is put up with everything out, and what was there comes back when the tour ends. `then`: what follows the first showing. */
  let tour = null;
  function startTour(then = null) {
    if (tour || replay) return; if (show) finishShow(); given = Object.fromEntries([...root.querySelectorAll('[data-blank],[data-slot]')].map(i => [i.dataset.blank || i.dataset.slot, i.value])); drop(); stopHold(); wide(); const sort = i => ['buret', 'cylinder', 'volumetric'].indexOf(wareOf(i).kind); const fine = Object.values(bench.items).filter(i => !i.bottle && hasLoupe(bench, i.id) && sort(i) >= 0).sort((p, q) => sort(p) - sort(q))[0]; /* what the close-up is of: that glass with something in it, on a bench of the tour's own */ const wet = Object.values(bench.items).filter(i => i.bottle && i.perMl).sort((p, q) => (q.id === 'water') - (p.id === 'water'))[0]; const W = fine && wareOf(fine); const filled = fine && wet ? act(bench, { do: 'pour', a: wet.id, b: fine.id, n: W.ring ? W.volumeTo(W.ring) : W.nominal * 0.63 }) : bench;
    tour = { n: 0, then, at, phase, say: el('say').innerHTML, loupe: fine?.id, filled, stops: stopsFor(LAB, STAGES, { loupe: Boolean(fine) }) }; at = STAGES.findIndex(s => s.kind === 'do'); phase = 'work'; root.classList.add('is-tour'); for (const q of ['.lab-top', '.lab-tabs', '.lab-card', '.lab-data', '.lab-view', '.lab-shelf']) root.querySelector(q).inert = true; fill(); redraw(); tourTo(0);
  }
  function tourTo(n) {
    if (!tour || n < 0) return; if (n >= tour.stops.length) { endTour(); return; } tour.n = n; const q = tour.stops[n]; if (phoneNow()) setTab(q.tab || 'steps'); hands(); const last = n === tour.stops.length - 1;
    el('tour').innerHTML = `<div class="lab-tour-hole"></div><section class="lab-tour-card" role="dialog" aria-modal="true" aria-labelledby="lab-tour-title"><h2 class="lab-intro-name" id="lab-tour-title">${esc(q.title)}</h2>${q.list ? `<ol>${q.list.map(t => `<li>${rich(t)}</li>`).join('')}</ol>` : ''}<p>${rich(q.text || q.after)}</p><div class="lab-tour-keys"><span class="lab-step-count">${n + 1} of ${tour.stops.length}</span>${last ? '' : '<button type="button" class="btn-secondary quest-btn-sm" data-do="tourEnd">Skip</button>'}${n ? '<button type="button" class="btn-secondary quest-btn-sm" data-do="tourBack">Back</button>' : ''}<button type="button" class="btn-primary quest-btn-sm" data-do="tourNext">${last ? 'Done' : 'Next'}</button></div></section>`;
    el('tour').classList.remove('hidden'); placeTour(); requestAnimationFrame(placeTour); root.querySelector('[data-do="tourNext"]').focus({ preventScroll: true });
  }
  /** Lights the part the stop is about and puts the card clear of it. */
  function placeTour() {
    if (!tour || dead) return; const q = tour.stops[tour.n]; const R = root.getBoundingClientRect(); const C = root.querySelector('.lab-tour-card'); const hole = root.querySelector('.lab-tour-hole'); if (!C || !hole) return; let b; const t = root.querySelector(q.at === 'bench' ? '.lab-view' : q.at).getBoundingClientRect();
    if (q.at === 'bench') b = { l: t.left - R.left + eye.to.l, t: t.top - R.top + eye.to.t, w: eye.to.w, h: eye.to.h }; else b = { l: t.left - R.left - 6, t: t.top - R.top - 6, w: t.width + 12, h: t.height + 12 };
    const l = Math.max(2, b.l); const top = Math.max(2, b.t); b = { l, t: top, w: Math.min(R.width - 2, b.l + b.w) - l, h: Math.min(R.height - 2, b.t + b.h) - top }; for (const [k, v] of [['left', b.l], ['top', b.t], ['width', b.w], ['height', b.h]]) hole.style[k] = `${Math.round(v)}px`;
    const hud = document.getElementById('hud')?.getBoundingClientRect(); const roof = hud && hud.top <= 0 && hud.bottom < R.height * 0.3 ? hud.bottom : 0; const [x, y] = placeCard(b, { w: C.offsetWidth, h: C.offsetHeight }, R.width, R.height); C.style.left = `${Math.round(x)}px`; C.style.top = `${Math.round(Math.max(roof + 8, y))}px`;
  }
  function endTour() {
    const q = tour; if (!q) return; tour = null; tourSeen(); root.classList.remove('is-tour'); el('tour').classList.add('hidden'); el('tour').innerHTML = ''; root.querySelectorAll('[inert]').forEach(e => { e.inert = false; }); at = q.at; phase = q.phase; if (q.then) { q.then(); return; }
    fill(); setTab('steps'); if (phase === 'done') praise(); else if (q.say) { el('say').innerHTML = q.say; if (phase === 'retry') key('go').textContent = 'Back to the bench'; } redraw(); key('help')?.focus({ preventScroll: true }); introduce();
  }

  /* ---------------------------------------------------------------- the hands panel */

  function keysNow() { if (!hand.held) return []; return plainKeys(hand.over ? keysFor(bench, hand.held, hand.over) : keysOn(bench, hand.held)); }
  const isTap = id => { const i = bench?.items[id]; return Boolean(i && wareOf(i).stand); };
  const loupeOf = () => { if (grip?.mode.kind === 'pipet' && hasLoupe(bench, hand.held)) return hand.held; const t = bench.tools[hand.over] || null; if (hand.over) return t ? hand.over : hasLoupe(bench, hand.over) ? hand.over : hasLoupe(bench, hand.held) ? hand.held : null; if (!hand.held) return null; if (hasLoupe(bench, hand.held)) return hand.held; const on = bench.items[hand.held]?.on; return on && hasLoupe(bench, on) ? on : null; };
  /** A close-up is for a scale that has to be read finer than the eye can on the bench. A beaker's marks are on the beaker, and a balance has its own window, except on a phone's small glass. */
  const worth = id => { if (!id) return null; const i = bench.items[id]; return i ? (['buret', 'cylinder', 'pipet', 'volumetric', 'plate'].includes(i.ware === 'plate' ? 'plate' : wareOf(i).kind) ? id : null) : phoneNow() ? id : null; };
  const phoneNow = () => getComputedStyle(root).getPropertyValue('--lab-phone').trim() === '1';
  /** Somebody working from a keyboard has no finger to drag with, so they get every movement as a key. */
  let keyed = false; let keyText = ''; const BUILT_IN = ['tare', 'heat', 'nm', 'blank', 'start'];
  function hands() {
    const keys = working() && !carrying && !tap && !(grip && grip.tilt > 0.2) ? (keyed && hand.held ? (hand.over ? keysFor(bench, hand.held, hand.over) : keysOn(bench, hand.held)) : keysNow().filter(k => !BUILT_IN.includes(k.id))) : []; const list = keys.map(k => `<button type="button" class="btn-secondary quest-btn-sm" data-key="${esc(JSON.stringify({ do: k.id, n: k.n, v: k.v, b: k.b }))}">${esc(k.label)}</button>`).join('');
    if (list !== keyText) { keyText = list; el('keys').innerHTML = list; el('keys').classList.toggle('hidden', !list); } if (list) beside();
    const say = bench?.stop ? `<div class="lab-stop">${rich(bench.stop)}</div>` : note ? rich(note) : ''; if (el('note').innerHTML !== say) el('note').innerHTML = say; root.classList.toggle('has-note', Boolean(say));
    const q = tour ? tour.stops[tour.n].loupe && tour.loupe : worth(loupeOf()); const c = el('loupe'); if (c.classList.contains('hidden') === Boolean(q)) { c.classList.toggle('hidden', !q); root.classList.toggle('has-loupe', Boolean(q)); if (phoneNow()) { fit(); near(); } } if (q) paintLoupe(c, tour ? tour.filled : bench, q);
  }
  /** Puts the few keys a thing has next to it, on the glass. */
  function beside() { if (!hand.held || !view) return; const b = box(hand.over || hand.held); const k = el('keys'); if (!b) return; const q = bench.items[hand.over || hand.held]; if (q && wareOf(q).stand) b.w = 6.5 * b.k; const e = eye.box; const w = k.offsetWidth || 150; const h = k.offsetHeight || 80; const right = b.x + b.w + 12 + w < e.l + e.w; const x = right ? b.x + b.w + 12 : b.x - b.w - 12 - w; const y = Math.max(e.t + 4, Math.min(e.t + e.h - h - 4, (Math.max(b.top, e.t) + Math.min(b.base, e.t + e.h)) / 2 - h / 2)); const r = surface.getBoundingClientRect(); k.style.left = `${Math.round(Math.max(e.l + 4, Math.min(e.l + e.w - w - 4, x)) + r.left)}px`; k.style.top = `${Math.round(y + r.top)}px`; }
  function shelf() {
    const on = id => `${id === hand.held ? ' is-held' : ''}${id === hand.over ? ' is-over' : ''}${pointed().includes(id) ? ' is-pointed' : ''}`;
    el('shelf').innerHTML = [...Object.values(bench.items).filter(i => !i.bottle), ...Object.values(bench.tools), ...Object.values(bench.items).filter(i => i.bottle)].filter(q => !away.has(q.id)).map(q => `<button type="button" class="lab-chip${on(q.id)}" data-thing="${esc(q.id)}" aria-pressed="${q.id === hand.held}">${renderMath(twin(q))}</button>`).join('');
  }
  /** For a keyboard and a screen reader: things with one name are counted. */
  const twin = q => { const same = Object.values(bench.items).filter(i => i.label === q.label); return same.length > 1 ? `${q.label} ${same.indexOf(q) + 1}` : q.label; };
  const press = k => { const q = JSON.parse(k.dataset.key); return { action: { ...q, a: hand.held, b: q.b || hand.over || undefined } }; };
  function startHold(k) { doit(press(k).action); }
  function stopHold() { if (holding) { clearInterval(holding.timer); holding = null; } }

  /* ---------------------------------------------------------------- the data table */

  /** In a guided lab a row comes out with the step that fills it, so there is never an empty box nobody has explained. */
  const rowsShown = () => { if (LAB.guide !== 'guided' || S().kind !== 'do' || phase !== 'work' || tour) return LAB.rows; const out = new Set(LAB.steps.slice(0, stepNow() + 1).flatMap(k => k.rows || [])); return LAB.rows.filter(r => out.has(r.id) || book.rows[r.id] !== undefined); };
  function data() {
    const box = el('data'); const here = S(); const can = working() || Boolean(tour); const free = LAB.guide === 'own';
    if (here.kind === 'do' && !free && !rowsShown().length && phoneNow()) { box.innerHTML = '<div class="lab-title">Data table</div><div class="lab-scroll"><p class="lab-why">Nothing to record yet.</p></div>'; box.classList.remove('hidden'); return; } // a phone has a tab for it, and a tab is never empty
    if (here.kind === 'predict' || here.kind === 'write' || (!free && !rowsShown().length)) { box.innerHTML = ''; box.classList.add('hidden'); return; } box.classList.remove('hidden');
    const fault = here.kind === 'fault' && book.faultRows; const head = free ? 'Notebook' : 'Data table';
    const rows = free ? book.notes.map((n, k) => `<tr><td>${renderMath(n.label)}</td><td class="lab-num">${esc(n.text)}</td><td>${can ? `<button type="button" class="lab-x" data-drop="${k}" aria-label="Remove this line">Remove</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="3" class="lab-empty">Nothing recorded yet.</td></tr>'
      : rowsShown().map(r => { const v = book.rows[r.id]; const cell = can && !r.auto ? (r.eye || r.value ? `<input class="form-input lab-in" type="text" inputmode="decimal" autocomplete="off" data-row="${r.id}" value="${v === undefined ? '' : fixed(v, r.dp)}" aria-label="${esc(stripMath(r.label))}">` : `<span class="lab-num" data-cell="${r.id}">${v === undefined ? '' : fixed(v, r.dp)}</span><button type="button" class="btn-secondary quest-btn-sm" data-rec="${r.id}">Record</button>`) : `<span class="lab-num">${v === undefined ? '' : fixed(v, r.dp)}</span>`; return `<tr class="${v === undefined ? '' : 'is-in'}"><td>${renderMath(r.label)} ${unit(r.unit)}</td><td class="lab-cell">${cell}</td>${fault ? `<td class="lab-num lab-bad">${fixed(book.faultRows[r.id], r.dp)}</td>` : ''}</tr>`; }).join('');
    const derived = (LAB.derived || []).filter(d => here.kind !== 'do' && d.show(book.rows)).map(d => `<tr><td>${renderMath(d.label)}</td><td class="lab-num">${esc(d.show(book.rows))}</td></tr>`).join('');
    box.innerHTML = `<div class="lab-title">${head}</div><div class="lab-scroll">${here.plots || LAB.plots && ['do', 'calc', 'fault'].includes(here.kind) ? '<div data-plots class="lab-plots"></div>' : ''}<table>${fault ? '<tr><th></th><th>Yours</th><th>With the mistake</th></tr>' : ''}${rows}${derived}</table><p class="lab-note" data-dnote aria-live="polite"></p>${free && can ? `<div class="lab-free"><button type="button" class="btn-secondary quest-btn-sm" data-do="log">Record the dials</button><div class="lab-free-row"><input class="form-input" type="text" data-free placeholder="Write a reading or a note" aria-label="A reading or a note" maxlength="120"><button type="button" class="btn-secondary quest-btn-sm" data-do="jot">Add</button></div></div>` : ''}</div>`;
    LAB.plots?.(el('plots'), book.rows, here);
  }
  const dataLive = () => { for (const r of LAB.rows) if (r.live) { const c = root.querySelector(`[data-cell="${r.id}"]`); if (c && book.rows[r.id] === undefined) c.textContent = ''; } };
  const dnote = t => { const n = el('dnote'); if (n) n.innerHTML = rich(t); };
  function record(id) {
    const r = LAB.rows.find(q => q.id === id); const d = r.get ? { value: r.get(bench) } : displays(bench).find(q => q.id === r.from); if (Array.isArray(d?.value)) { if (d.value.length < 5) { dnote('There are too few points yet. Log the run first.'); return; } const bad = r.check?.(bench, d.value, sample, book.rows); if (bad) { dnote(bad); return; } book.rows = { ...book.rows, [id]: structuredClone(d.value) }; keep(); climb(); data(); steps(); return; } if (!d || d.value === null || d.value === undefined || !Number.isFinite(d.value)) { dnote(d?.value === Infinity ? 'The reading is over the top of the instrument\'s range, so it tells you nothing but "too much".' : 'There is nothing on that instrument to record yet.'); return; }
    const why = r.check?.(bench, d.value, sample, book.rows) || (r.range && (d.value < r.range[0] || d.value > r.range[1]) ? r.off || 'That reading is far from what this step should give. Look at what is on the instrument.' : null); if (why) { dnote(why); return; }
    book.rows = { ...book.rows, [id]: d.value }; keep(); climb(); data(); steps(); soundscape.playCrtTick?.();
  }
  /** A reading taken by eye is compared with where the liquid stands, so a slip of the eye is caught and a bad titration is not. */
  function typed(input) {
    const r = LAB.rows.find(q => q.id === input.dataset.row); const v = number(input.value); if (input.value.trim() === '') { const q = { ...book.rows }; delete q[r.id]; book.rows = q; keep(); data(); return; }
    if (!Number.isFinite(v)) { dnote('Type the reading as a number.'); return; } if (book.rows[r.id] === v) return;
    const truth = r.value ? r.value(bench) : levelRead(bench.items[r.eye]); const tol = r.tol ?? 0.05; if (truth === null || truth === undefined) { dnote('There is nothing there to read yet.'); return; } if (!r.value && truth < -0.005) { dnote('The liquid still stands above the $0$ line, where there is no scale to read. Let some out through the tap first.'); return; }
    if (Math.abs(v - truth) > tol + 1e-9) { dnote(r.again || 'Look again with your eye level with the bottom of the curve: the numbers grow downward, and each small line is $0.1\\ \\mathrm{mL}$.'); return; }
    book.rows = { ...book.rows, [r.id]: v }; keep(); climb(); data(); steps(); soundscape.playCrtTick?.(); finished();
  }
  /** The practice bench hands nothing in: its last step ends it. */
  function finished() { if (LAB.lesson && phase === 'work' && S().kind === 'do' && stepNow() >= LAB.steps.length) setTimeout(() => { if (!dead && phase === 'work') win(); }, 0); }

  /* ---------------------------------------------------------------- stages */

  function load(n) {
    if (n < 0 || n >= STAGES.length) return; at = n; phase = 'work'; note = ''; pickChoice = null; ran = false; given = {}; ctx.onStageChange?.(n); replay = null; if (show) hush(); stopHold(); const kind = S().kind;
    if (kind === 'do' && !S().keep) { book.rows = kind === 'do' && done.has(n) ? book.rows : {}; if (!done.has(n)) { book.notes = []; } high = 0; setOut(); climb(); }
    else if (!bench || kind === 'fault' || kind === 'predict' || kind === 'write') { setOut(); }
    if (['calc', 'fault', 'report', 'answer'].includes(kind) && LAB.guide !== 'own' && LAB.rows.some(r => book.rows[r.id] === undefined)) careful();
    drop(); wide(true); setTab('steps'); fill(); S().load?.({ book, bench }); introduce();
  }
  /** A stage opened without the bench having been worked (a second visit, another device) goes on with a careful run's readings. */
  function careful() { const h = new Hands(fresh(), LAB); for (const _ of LAB.run(h, { sample })) void _; book.rows = h.rows; bench = h.s; keep(); }

  function fill() {
    const s = S(); math?.dispose?.(); math = null; el('math').innerHTML = ''; say(); el('title').textContent = stripMath(s.title); el('text').innerHTML = rich(s.prompt); el('count').innerHTML = `<strong>${at + 1}</strong>/${STAGES.length}`;
    const furthest = STAGES.findIndex((_, k) => !done.has(k)); const open = furthest < 0 ? STAGES.length - 1 : furthest; 
    el('dots').innerHTML = STAGES.map((q, k) => `<button type="button" class="stage-dot${done.has(k) ? ' completed' : ''}${k === at ? ' active' : ''}${k <= open ? ' clickable' : ''}" data-to="${k}" ${k <= open ? '' : 'disabled'} aria-label="Stage ${k + 1}"${k === at ? ' aria-current="step"' : ''}></button>`).join('');
    key('prev').disabled = at === 0; key('next').disabled = at >= open; root.dataset.kind = s.kind; root.classList.toggle('is-done', phase === 'done'); body(); hints(); tools(); data(); hands(); shelf(); fit();
  }
  /** In a guided lab there is nothing to hand in until every step is done, so the key for it is not there either. */
  const ripe = () => tour || phase !== 'work' || S().kind !== 'do' || LAB.guide !== 'guided' || stepNow() >= LAB.steps.length || LAB.rows.every(r => book.rows[r.id] !== undefined);
  function body() {
    let s = S(); const B = el('body'); key('go').textContent = phase === 'done' ? (LAB.lesson ? 'Start the lab' : at < STAGES.length - 1 ? 'Next' : 'Finish') : 'Submit'; key('go').disabled = false; key('go').classList.toggle('hidden', !ripe());
    const options = (list, picked) => `<div class="ch-options" role="radiogroup">${list.map(o => `<button type="button" class="choice-option${o.id === picked ? ' selected' : ''}" role="radio" aria-checked="${o.id === picked}" data-pick="${esc(o.id)}"${phase === 'done' ? ' disabled' : ''}><span>${renderMath(o.label)}</span></button>`).join('')}</div>`;
    const blank = (id, label, u, v = given[id] ?? '') => `<label class="lab-blank"><span>${renderMath(label)}</span><span class="lab-blank-row"><input type="text" inputmode="decimal" autocomplete="off" class="form-input" data-blank="${id}" value="${esc(v)}"${phase === 'done' ? ' disabled' : ''}>${unit(u)}</span></label>`;
    if (typeof s.facts === 'function') s = { ...s, facts: s.facts(sample) }; if (s.kind === 'predict') { B.innerHTML = (s.facts ? `<p class="lab-facts">${rich(s.facts)}</p>` : '') + (s.options ? options(s.options, pickChoice ?? book.guess) : blank('guess', s.label || 'Your guess', s.unit, given.guess ?? book.guess ?? '')); pickChoice ??= book.guess; return; }
    if (s.kind === 'do') { steps(); return; }
    if (s.kind === 'calc') { const list = s.calc ? LAB.calc.filter(c => s.calc.includes(c.id)) : LAB.calc; B.innerHTML = `${s.facts ? `<p class="lab-facts">${rich(s.facts)}</p>` : ''}${list.map(c => (c.options ? `<div class="lab-blank"><span>${renderMath(c.label)}</span>${options(c.options, pickChoice)}</div>` : blank(c.id, c.label, c.unit))).join('')}`; return; }
    if (s.kind === 'fault') { const two = ran ? `<table class="lab-two"><tr><td>Careful run</td><td class="lab-num">${fixed((LAB.shown || LAB.result)(book.rows, sample), LAB.dp)}</td><td>${unit(LAB.resultUnit)}</td></tr><tr><td>With the mistake</td><td class="lab-num">${fixed((LAB.shown || LAB.result)(book.faultRows, sample), LAB.dp)}</td><td>${unit(LAB.resultUnit)}</td></tr></table>` : ''; B.innerHTML = `${options(s.options || [{ id: 'high', label: 'Too high' }, { id: 'low', label: 'Too low' }, { id: 'same', label: 'Unchanged' }], pickChoice)}<button type="button" class="btn-secondary quest-btn-sm" data-do="fault"${pickChoice && !replay ? '' : ' disabled'}>${ran ? 'Run it again' : 'Run it with the mistake'}</button>${s.facts ? `<p class="lab-facts">${rich(s.facts)}</p>` : ''}${ran && !s.hideResult ? `<div class="lab-facts">${rich(LAB.shownLabel || LAB.resultLabel)}</div>${two}` : ''}`; return; }
    if (s.kind === 'report') { const got = LAB.result(book.rows, sample); const T = LAB.truth(sample, bench, book.rows); B.innerHTML = `<table class="lab-two"><tr><td>${renderMath(LAB.resultLabel)}, your result</td><td class="lab-num">${fixed(got, LAB.dp)}</td><td>${unit(LAB.resultUnit)}</td></tr><tr><td>${renderMath(LAB.truthLabel || 'True value')}</td><td class="lab-num">${fixed(T, LAB.dp)}</td><td>${unit(LAB.resultUnit)}</td></tr></table>${blank('error', 'Percent error', '\\%')}`; return; }
    if (s.kind === 'write') { B.innerHTML = `<textarea class="form-input lab-write" data-write rows="9" maxlength="4000" aria-label="Your procedure">${esc(book.text)}</textarea><p class="lab-note">Only you see this. It stays on this device.</p>${shelfList()}`; return; }
    if (s.kind === 'answer') { const A = LAB.answer; B.innerHTML = A.slots ? `<div class="lab-slots">${A.slots(sample).map(q => `<label><span>${renderMath(q.label)}</span><select class="form-input" data-slot="${esc(q.id)}"${phase === 'done' ? ' disabled' : ''}><option value="">Choose</option>${A.options(sample).map(o => `<option value="${esc(o.id)}"${given[q.id] === o.id ? ' selected' : ''}>${esc(stripMath(o.label))}</option>`).join('')}</select></label>`).join('')}</div>` : A.options ? options(A.options(sample), pickChoice) : A.vessel ? `<p class="lab-facts">${rich(A.vessel(bench, sample))}</p>` : blank('answer', A.label, A.unit); return; }
    if (s.kind === 'model') { const wrote = book.text.trim(); B.innerHTML = `<div class="lab-pair"><div><h3>Yours</h3><div class="lab-mine">${wrote ? esc(wrote) : 'You did not write one.'}</div></div><div><h3>One way that works</h3><ol>${(typeof LAB.model === 'function' ? LAB.model(sample) : LAB.model).map(t => `<li>${rich(t)}</li>`).join('')}</ol></div></div>`; }
  }
  const shelfList = () => `<div class="lab-list"><h3>On the bench</h3><ul>${[...Object.values(bench.items), ...Object.values(bench.tools)].map(q => `<li>${renderMath(q.label)}${q.about ? `: ${rich(q.about)}` : ''}</li>`).join('')}</ul></div>`;
  /** What the lab says about the work: one step at a time, the whole list, a printed procedure, or only what the student wrote. */
  function steps() {
    if (S().kind !== 'do') return; const B = el('body'); const open = S().open && phase === 'work' ? `<div class="lab-open"><p>${rich(S().open.ask)}</p></div>` : ''; const again = phase === 'work' ? `<div class="lab-row"><button type="button" class="btn-secondary quest-btn-sm" data-do="restart">Start over</button></div>` : ''; const now = tour ? 0 : stepNow(); bringOut(); key('go').classList.toggle('hidden', !ripe());
    if (LAB.guide === 'guided') { const q = LAB.steps[now]; B.innerHTML = `<div class="lab-step-count">${now < LAB.steps.length ? `Step ${now + 1} of ${LAB.steps.length}` : `All ${LAB.steps.length} steps are done`}</div>${q ? `<p class="lab-step">${rich(q.say)}</p><p class="lab-why">${rich(q.why)}</p>${q.rows && phoneNow() ? '<div class="lab-row"><button type="button" class="btn-secondary quest-btn-sm" data-tab="data">Open the data table</button></div>' : ''}` : phase === 'work' ? '<p class="lab-step">Your data table is full. Press **Submit** to hand it in.</p>'.replace(/\*\*(.+?)\*\*/, '<strong>$1</strong>') : ''}${again}`; }
    else if (LAB.guide === 'list') B.innerHTML = `${open}<ol class="lab-steps">${LAB.steps.map((q, k) => `<li class="${reached(k) ? 'is-in' : ''}">${rich(q.say)}</li>`).join('')}</ol>${again}`;
    else if (LAB.guide === 'procedure') B.innerHTML = `${open}<ol class="lab-steps">${LAB.steps.map(q => `<li>${rich(q.say)}</li>`).join('')}</ol>${again}`;
    else B.innerHTML = `<div class="lab-mine">${book.text.trim() ? esc(book.text.trim()) : 'You did not write a procedure.'}</div>${again}`;
    if (hand.point !== pointed()) { redraw(); shelf(); }
  }

  function tools() {
    const b = (d, t, x = '') => `<button type="button" class="btn-secondary quest-btn-sm" data-do="${d}"${x}>${t}</button>`; const list = S().hints || [];
    el('tools').innerHTML = [phase === 'work' && list.length ? b('hint', `Hint ${Math.min((rungs.get(at) || 0) + 1, list.length)}/${list.length}`, (rungs.get(at) || 0) >= list.length ? ' disabled' : '') : '', LAB.lesson && phase === 'work' ? b('skip', 'Skip this') : '', b('help', 'Help'), needsFor(ctx.quest?.id, at + 1).length ? b('primer', 'Primer') : ''].join('');
  }
  function hints() { const n = rungs.get(at) || 0; const list = S().hints || []; el('hints').innerHTML = phase === 'work' && n ? `<div class="hint-banner">${list.slice(0, n).map((t, i) => `<div class="hint-rung${i === n - 1 ? ' fresh' : ''}"><span class="hint-rung-text">${rich(t)}</span></div>`).join('')}</div>` : ''; }
  function say(kind = null, title = '', text = '') { el('say').innerHTML = kind ? `<div class="stage-error-banner${kind === 'good' ? ' stage-success-banner' : kind === 'soft' ? ' soft' : ''}"><div class="banner-content">${title ? `<div class="banner-title">${esc(title)}</div>` : ''}<div class="banner-body">${rich(text)}</div></div></div>` : ''; if (kind) { setTab('steps'); el('say').scrollIntoView?.({ block: 'nearest' }); } }

  /* ---------------------------------------------------------------- answering */

  const blanks = () => Object.fromEntries([...root.querySelectorAll('[data-blank]')].map(i => [i.dataset.blank, number(i.value)]));
  function submit() {
    const s = S(); given = Object.fromEntries([...root.querySelectorAll('[data-blank],[data-slot]')].map(i => [i.dataset.blank || i.dataset.slot, i.value]));
    if (s.kind === 'predict') { const v = s.options ? pickChoice : root.querySelector('[data-blank]')?.value.trim(); if (!v) { say('soft', '', s.options ? 'Choose one first.' : 'Type a guess first. It is not graded.'); return; } book.guess = v; keep(); win(); return; }
    if (s.kind === 'do') {
      const miss = LAB.guide === 'own' ? null : LAB.rows.find(r => book.rows[r.id] === undefined); if (miss) { say('soft', '', `The data table is not full yet: ${miss.label}.`); return; } if (LAB.guide === 'own' && !LAB.ready(bench, book)) { say('soft', '', LAB.notReady); return; }
      const why = LAB.quality?.(book.rows, sample, bench); if (why) { say('soft', '', why); return; } win(); return;
    }
    if (s.kind === 'calc') { const got = blanks(); for (const c of s.calc ? LAB.calc.filter(q => s.calc.includes(q.id)) : LAB.calc) { if (c.options) { if (!pickChoice) { say('soft', '', 'Choose one first.'); return; } if (pickChoice !== (typeof c.answer === 'function' ? c.answer(book.rows, sample) : c.answer)) { fail(c.miss || 'Look at your own numbers again.'); return; } continue; } const v = got[c.id]; const want = c.answer(book.rows, sample); if (!Number.isFinite(v)) { say('soft', '', `Type a number for: ${c.label}.`); return; } const diff = Math.abs(v - want); if (diff > Math.max(Math.abs(want) * (c.tol ?? 0.01), c.abs || 0) + 1e-9) { const k = v / want; fail(c.slips?.(v, want, book.rows, sample) || (Math.abs(Math.log10(Math.abs(k || 1)) - Math.round(Math.log10(Math.abs(k || 1)))) < 0.01 && Math.round(Math.log10(Math.abs(k || 1))) !== 0 ? `${c.label}: the digits are right and the size is not. Check milliliters against liters, and where the decimal point sits.` : `${c.label}: that does not follow from the numbers in your table. Work it through once more.`)); return; } } win(); return; }
    if (s.kind === 'fault') { if (!ran) { say('soft', '', 'Choose what the mistake does, then run it and see.'); return; } if (pickChoice !== s.answer) { fail(s.miss || 'The run says otherwise. Compare the two results, work out why, then choose again.'); return; } win(); return; }
    if (s.kind === 'report') { const v = blanks().error; if (!Number.isFinite(v)) { say('soft', '', 'Type the percent error first.'); return; } const want = percentError(Number(fixed(LAB.result(book.rows, sample), LAB.dp)), Number(fixed(LAB.truth(sample, bench, book.rows), LAB.dp))); const exact = percentError(LAB.result(book.rows, sample), LAB.truth(sample, bench, book.rows)); if (Math.min(Math.abs(Math.abs(v) - want), Math.abs(Math.abs(v) - exact)) > 0.15 + want * 0.02) { fail('Percent error is how far your result is from the true value, divided by the true value, times 100.'); return; } win(); return; }
    if (s.kind === 'write') { book.text = root.querySelector('[data-write]')?.value || ''; keep(); win(); return; }
    if (s.kind === 'answer') { answer(); return; }
    if (s.kind === 'model') win();
  }
  function answer() {
    const A = LAB.answer; let v; if (A.slots) { const got = Object.fromEntries([...root.querySelectorAll('[data-slot]')].map(q => [q.dataset.slot, q.value])); if (Object.values(got).some(x => !x)) { say('soft', '', 'Name every one first.'); return; } v = A.grade(got, sample, bench); } else if (A.options) { if (!pickChoice) { say('soft', '', 'Choose one first.'); return; } v = A.grade(pickChoice, sample, bench); }
    else if (A.vessel) { v = A.grade(bench, sample); bench = v.bench || bench; redraw(); } else { const x = blanks().answer; if (!Number.isFinite(x)) { say('soft', '', 'Type your answer first.'); return; } const T = LAB.truth(sample, bench, book.rows); const e = percentError(x, T); v = { ok: e <= A.tol * 100 + 1e-9, text: `Your answer is ${e.toFixed(1)}% ${x > T ? 'above' : 'below'} the true value, $${T.toFixed(LAB.dp)}$.` }; }
    if (v.soft) { say('soft', '', v.text); return; } if (v.ok) { book.verdict = v.text; keep(); win(v.text); return; }
    soundscape.playMissBuzzer?.(); book.tries += 1; keep(); say('bad', 'Not yet', `${v.text} The lab has set out a new sample. Change your procedure, then run it again.`); key('go').textContent = 'Back to the bench'; phase = 'retry';
  }
  function fail(text) { soundscape.playMissBuzzer?.(); const c = el('card'); c.classList.remove('error-state'); void c.offsetWidth; c.classList.add('error-state'); say('bad', 'Not yet', text); }
  function win(extra = '') {
    const s = S(); phase = 'done'; stopHold(); drop(); told = extra; if (!done.has(at)) { done.add(at); ctx.reportStage?.(at); } if (done.size >= STAGES.length) ctx.reportComplete?.(); soundscape.playPylonWake?.(); fill(); wide(); redraw();
    praise(extra); key('go').focus({ preventScroll: true });
  }
  let told = '';
  function praise(extra = told) {
    const s = S(); const R = s.reward || {}; const text = typeof R.text === 'function' ? R.text(book, sample) : R.text || ''; say('good', '', [extra, text].filter(Boolean).join(' ')); if (R.math) { const spec = typeof R.math === 'function' ? R.math(book.rows, sample) : R.math; if (spec) math = mountMathExplainer(el('math'), spec); }
  }
  function go() {
    if (phase === 'retry') { load(STAGES.findIndex(s => s.kind === 'do')); book.rows = {}; book.notes = []; high = 0; setOut(); fill(); return; }
    if (phase !== 'done') { submit(); return; } if (at < STAGES.length - 1) { load(at + 1); return; } finish();
  }
  function finish() {
    const k = ctx.world && ctx.quest ? `${ctx.world.id}/${ctx.quest.id}` : null; const leave = () => { if (!k) { ctx.exit?.(); return; } import('../../ui/bench-practice.js').then(m => (m.hasBenchPractice(ctx.world.id, ctx.quest.id) ? m.runBenchPractice(ctx.world.id, ctx.quest.id) : null)).catch(() => null).then(() => { if (!dead) ctx.exit?.(); }); };
    const card = () => { if (!DEBRIEF) { leave(); return; } showModal(`<h2 class="section-title">${esc(stripMath(ctx.quest?.title || ''))}</h2><p>${rich(DEBRIEF)}</p><button type="button" class="btn-primary" data-lab-close>Leave</button>`, {}); document.querySelector('[data-lab-close]')?.addEventListener('click', () => { closeModal(); leave(); }); };
    if (!k) { card(); return; } import('../../ui/story-anim.js').then(m => (m.hasStory(k) ? m.playQuestStory(k).then(() => true) : false)).catch(() => false).then(played => { if (!dead) (played ? leave : card)(); });
  }

  /** The lab run again by a script, with the mistake in it, for the student to watch. */
  function runFault() {
    say(); setOut(true); const h = new Hands(bench, LAB, (s, a) => { bench = s; if (s.moved) view?.flow(s.moved); const pair = a.a && a.b && (s.items[a.b] || s.tools[a.b]) ? [a.a, a.b] : [a.a, null]; if (hand.held !== pair[0] || hand.over !== pair[1]) { hand.held = pair[0]; hand.over = pair[1]; hand.at = null; near(); } hand.tilt = /^(pour|scoop|tip|filter|wash|back)$/.test(a.do) && s.items[a.a] ? 1.25 : 0; hand.taps = a.do === 'tap' ? { [a.a]: 0.5 } : {}; redraw(); }); const it = LAB.run(h, { fault: true, sample });
    replay = { left: 0, step() { const t0 = performance.now(); try { for (let n = 0; n < 3; n++) { if (it.next().done) { book.faultRows = h.rows; keep(); replay = null; ran = true; hand.taps = {}; drop(); wide(); redraw(); body(); data(); hands(); return; } if (performance.now() - t0 > 24) break; } } catch (e) { console.error(e); replay = null; } hands(); } }; body(); note = ''; hands();
  }

  /* ---------------------------------------------------------------- words */

  const modal = (id, title, html) => { showModal(`<div class="quest-modal-head lq-modal-head" style="display: flex; justify-content: space-between; align-items: center;"><h2 id="${id}" class="section-title">${title}</h2><button type="button" class="btn-chip" data-ch-close>Close</button></div>${html}`, { labelledBy: id, cardClass: 'lq-modal' }); document.querySelector('[data-ch-close]')?.addEventListener('click', () => closeModal()); };
  /** Everything that explains the bench, behind one key that is always there: the tour, each instrument, the movements, and the words met so far. */
  function help() {
    const kinds = [...new Set([...Object.values(bench.tools), ...Object.values(bench.items).filter(i => !i.bottle)].filter(q => !away.has(q.id)).map(kindOf))].filter(k => INTROS[k]); const list = glossaryFor(ctx.quest?.id)?.terms || []; const dl = pairs => `<dl class="lq-glossary">${pairs.map(([a, b]) => `<div class="lq-glossary-entry"><dt class="lq-glossary-term">${a}</dt><dd class="lq-glossary-def">${b}</dd></div>`).join('')}</dl>`; const h = t => `<h3 class="lab-title lab-words-head">${t}</h3>`;
    modal('lab-help', 'Help', `<div class="lab-kit"><button type="button" class="btn-secondary quest-btn-sm" data-help="tour">Tour of the lab screen</button>${ctx.practice ? `<button type="button" class="btn-secondary quest-btn-sm" data-help="practice">Practice the movements</button>` : ''}</div>${ctx.practice && S().kind === 'do' && phase === 'work' ? '<p class="lab-why lab-help-note">Practicing sets this bench out again from the start.</p>' : ''}${kinds.length ? `${h('See an instrument used')}<div class="lab-kit">${kinds.map(k => `<button type="button" class="btn-secondary quest-btn-sm" data-kit="${k}">${renderMath(nameOfKind(k))}</button>`).join('')}</div>` : ''}${h('Movements')}${dl(MOVES)}${list.length ? `${h('Words')}${dl([...list].sort((a, b) => a.term.localeCompare(b.term)).map(t => [renderMath(t.term), renderMath(t.gloss)]))}` : ''}`);
    document.querySelector('[data-help="tour"]')?.addEventListener('click', () => { closeModal(); if (LAB.lesson) ctx.tour?.(); else startTour(); }); document.querySelector('[data-help="practice"]')?.addEventListener('click', () => { closeModal(); ctx.practice(at); }); document.querySelectorAll('[data-kit]').forEach(q => q.addEventListener('click', () => { const k = q.dataset.kit; closeModal(); present(Object.assign([k], { again: true })); }));
  }
  const primers = () => { const list = needsFor(ctx.quest?.id, at + 1).map(i => PRIMERS[i]).filter(Boolean); if (!list.length) return; modal('lab-primer', 'Primer', `<div class="lq-primers">${list.map((p, k) => `<section data-primer="${k}"><h3>${renderMath(p.title)}</h3>${p.html}</section>`).join('')}</div>`); list.forEach((p, k) => { const r = document.querySelector(`[data-primer="${k}"]`); if (r) p.wire(r); }); };

  /* ---------------------------------------------------------------- fingers */

  function setTab(t) { tab = t; root.dataset.tab = t; root.querySelectorAll('.lab-tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t))); requestAnimationFrame(() => { if (!dead) { fit(); hands(); } }); }
  const DO = {
    leave: () => (ctx.leave || ctx.exit)?.(), prev: () => load(at - 1), next: () => load(at + 1), go, hint() { rungs.set(at, Math.min((rungs.get(at) || 0) + 1, S().hints.length)); hints(); tools(); }, help, primer: primers, skip: () => ctx.skip?.(), fault: runFault,
    restart() { book.rows = {}; book.notes = []; high = 0; keep(); setOut(); climb(); fill(); },
    met() { present.next?.(); }, replay() { show?.again(); }, tourNext: () => tourTo(tour.n + 1), tourBack: () => tourTo(tour.n - 1), tourEnd: () => endTour(),
    log() { const list = displays(bench).filter(d => d.value !== null && d.id !== 'paper' || d.id === 'paper'); const have = list.filter(d => d.of || d.id === 'watch' || d.id === 'syringe').filter(d => d.value !== null); if (!have.length) { dnote('There is nothing on a dial to record yet.'); return; } for (const d of have) { const of = bench.items[d.of]; book.notes.push({ label: of ? `${d.label}, ${of.label}` : d.label, text: `${d.text || shown(d)}${d.unit ? ` ${d.unit}` : ''}` }); } book.notes = book.notes.slice(-60); keep(); data(); },
    jot() { const q = root.querySelector('[data-free]'); const t = q?.value.trim(); if (!t) return; book.notes.push({ label: 'Note', text: t }); keep(); data(); }
  };
  const onClick = e => {
    if (e.target.closest('[data-key]')) { if (e.detail === 0) { const k = e.target.closest('[data-key]'); doit(press(k).action); } return; } // a key pressed with a finger is handled on the way down
    const t = e.target.closest('[data-do],[data-to],[data-pick],[data-thing],[data-rec],[data-drop],[data-tab]'); if (!t || t.disabled || t === root) return; const d = t.dataset;
    if (d.do) { soundscape.playCrtTick?.(); DO[d.do]?.(); } else if (d.to !== undefined) load(Number(d.to)); else if (d.thing) { keyed = e.detail === 0; choose(d.thing); } else if (d.rec) record(d.rec); else if (d.drop !== undefined) { book.notes.splice(Number(d.drop), 1); keep(); data(); } else if (d.pick) { pickChoice = d.pick; if (S().kind === 'fault' && phase === 'work') say(); const was = new Map([...root.querySelectorAll('[data-blank]')].map(q => [q.dataset.blank, q.value])); body(); for (const [k, v] of was) { const q = root.querySelector(`[data-blank="${k}"]`); if (q) q.value = v; } } else if (d.tab) { setTab(d.tab); }
  };
  const onDown = e => { const k = e.target.closest?.('[data-key]'); if (k && !k.disabled) { e.preventDefault(); startHold(k); } };
  const onChange = e => { if (e.target.dataset?.row) typed(e.target); if (e.target.dataset?.write !== undefined) { book.text = e.target.value; keep(); } };
  const onKey = e => { if (e.key !== 'Enter') return; if (e.target.dataset?.row) { typed(e.target); } else if (e.target.dataset?.blank) go(); else if (e.target.dataset?.free !== undefined) DO.jot(); };
  const surface = el('view'); const where = e => { const r = surface.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  /** The thing under a finger: the smallest box it is in, nearest the front, with room round small things. */
  function hit(x, y, not = null) {
    let best = null; for (const b of boxes(bench, L, drawn)) { if (b.id === not || away.has(b.id)) continue; const [cx, base, k] = view.project(b.x, b.y, b.z); const pad = 7; const w = Math.max(13, b.w * k) + pad; const top = base - b.h * k - pad; if (x < cx - w || x > cx + w || y > base + pad || y < top) continue; const score = b.w * b.h * (b.small ? 0.35 : 1) + Math.abs(x - cx) * 0.4 - b.z * 2; if (!best || score < best.score) best = { id: b.id, score }; } return best?.id || null;
  }
  /** A key, a knob or a tap's lever under a finger. */
  function control(x, y) {
    let best = null; const see = (c, q) => { const [cx, cy, k] = view.project(q.x + c.x, q.y + c.y, q.z + c.z); const d = Math.hypot(x - cx, y - cy); const r = Math.max(15, c.r * k); if (d < r && (!best || d / r < best.d)) best = { ...q, c, d: d / r }; };
    for (const i of Object.values(bench.items)) { const c = away.has(i.id) ? null : leverAt(i); if (c) see(c, { ...L.ids[i.id], id: i.id, lever: true }); } for (const t of Object.values(bench.tools).filter(q => !away.has(q.id))) (CONTROLS[t.kind] || []).forEach((c, n) => { const q = { ...L.ids[t.id], id: t.id, tool: t }; if (!flat) { see(c, q); return; } const f = FACE[t.kind][n].at; const [cx, cy, k] = view.project(q.x + f[0] + f[2] / 2, q.y + f[1] + f[3] / 2, q.z); const d = Math.max(Math.abs(x - cx) / Math.max(14, f[2] * k / 2 + 3), Math.abs(y - cy) / Math.max(14, f[3] * k / 2 + 3)); if (d < 1 && (!best || d < best.d)) best = { ...q, c, d }; }); return best;
  }
  const box = id => { const b = boxes(bench, L, { held: null }).find(q => q.id === id); if (!b) return null; const i = bench.items[id]; const [cx, base, k] = view.project(b.x, i && wareOf(i).stand ? 0 : b.y, b.z); const [, top] = view.project(b.x, b.y + b.h, b.z); return { x: cx, w: b.w * k, top, base, k }; };
  function openTap(id, v) { if (!tap || tap.id !== id) { tap = new Tap(id, wareOf(bench.items[id]).kind); } tap.open = Math.max(0, Math.min(1, v)); hand.taps = { [id]: tap.open }; if (tap.open <= 0.03) shutTap(); view.dirty = true; }
  /** Taken hold of where it is drawn, even on its way somewhere. Of an instrument that is dipped, the part that is dipped. */
  function pick(id) {
    const on = glides.at(id); drop(); hand.held = id; const r = standing(bench, L, id, {}); const t = bench.tools[id]; if (!t) { hand.at = { ...(on || r), x: (on || r).x, sway: 0, tilt: on?.tilt || 0 }; return; }
    const w = WAND[t.kind]; const host = t.in && bench.items[t.in] ? standing(bench, L, t.in, {}) : null; hand.at = w ? { x: host ? host.x : r.x + w[0], y: host ? host.y + 1 : r.y + w[1], z: host ? host.z : r.z + w[2], tilt: 0, sway: 0 } : null;
  }
  const turn = (d, n) => { const q = d.ctl; if (q.c.knob) doit({ do: 'heat', a: q.id, v: Math.max(0, Math.min(2, q.tool.level + n)) }); };
  const pd = e => {
    if (e.button || drag) return; keyed = false; const [x, y] = where(e); const ctl = working() ? control(x, y) : null; const id = working() && !ctl ? hit(x, y) : null; drag = { x, y, x0: x, y0: y, id, ctl, far: false, pid: e.pointerId, t0: performance.now() }; surface.setPointerCapture?.(e.pointerId);
    if (!ctl) { if (grip && !carrying && (id === hand.held || id === hand.over)) { drag.squeeze = true; } return; } note = ''; if (ctl.lever) { const open = tap?.id === ctl.id ? tap.open : 0; if (hand.held !== ctl.id || hand.over) { const keep = tap; drop(); if (keep?.id === ctl.id) { tap = keep; hand.taps = { [ctl.id]: keep.open }; } hand.held = ctl.id; near(); shelf(); } drag.open = open; } else { if (hand.held !== ctl.id || hand.over) { drop(); hand.held = ctl.id; near(); shelf(); } if (ctl.c.act) { const go = () => doit({ a: ctl.id, ...ctl.c.act }); go(); if (ctl.c.again) { const t0 = performance.now(); holding = { timer: setInterval(() => { if (performance.now() - t0 > 320) go(); }, 110) }; } } } hands();
  };
  const pm = e => {
    const [x, y] = where(e); if (!drag) { if (e.pointerType === 'mouse' && working()) { const c = control(x, y); surface.style.cursor = c ? (c.lever || c.c.knob ? 'ns-resize' : 'pointer') : hit(x, y) ? 'grab' : 'default'; const over = c ? null : hit(x, y); const q = over && (bench.items[over] || bench.tools[over]); surface.title = c ? (c.lever ? 'Drag up to open the tap. Click for one drop.' : c.c.hint) : q ? stripMath(q.label) : ''; } return; }
    if (e.pointerId !== drag.pid) return; const d = drag; if (Math.hypot(x - d.x0, y - d.y0) > 6) d.far = true;
    if (d.ctl) { if (d.far && d.ctl.lever) openTap(d.ctl.id, d.open + (d.y0 - y) / LEVER_PX * (e.shiftKey ? 0.25 : 1)); else if (d.far && d.ctl.c.knob && !d.turned) { d.turned = true; turn(d, y < d.y0 ? 1 : -1); } if (d.far) hands(); d.x = x; d.y = y; return; }
    if (!d.far) return; if (d.squeeze) { d.squeeze = false; grip?.rest(); } if (!d.id) { eye.push(-(x - d.x) / eye.scale); d.x = x; d.y = y; return; }
    if ((bench.items[d.id] && wareOf(bench.items[d.id]).stand) || (bench.tools[d.id] && !WAND[bench.tools[d.id].kind])) { if (!d.told) { d.told = true; choose(d.id); } return; } // a stand stays where it is
    if (!carrying) { note = ''; pick(d.id); carrying = { id: d.id, exit: null, free: 0 }; shake.clear(); surface.style.cursor = 'grabbing'; const q = hand.at; const [px, py, k] = view.project(q.x, q.y, q.z); /* where on it the finger is, in centimeters; a probe is held by its handle */ carrying.gx = bench.tools[d.id] ? 0 : (d.x0 - px) / k; carrying.gy = bench.tools[d.id] ? -(WAND[bench.tools[d.id].kind][3] || 0) : (d.y0 - py) / k; near(); shelf(); hands(); }
    d.x = x; d.y = y; d.shift = e.shiftKey; follow(x, y, e.shiftKey);
  };
  /** The thing in the hand goes where the finger goes, and locks on when it gets to something it can be tipped into. */
  function follow(x, y, slow) {
    const c = carrying; if (grip) { if (Math.abs(x - c.x0) > c.room) { c.exit = hand.over; c.exitAt = [x, y]; grip = null; hand.over = null; hand.tilt = 0; c.free = 0; } else { if (grip.mode.kind === 'pipet') { const dx = x - (c.lx ?? x); const dy = y - (c.ly ?? y); if (Math.abs(dx) > Math.abs(dy)) grip.y0 += dy; } c.lx = x; c.ly = y; /* a pipet on its way out sideways neither draws nor lets go */ if (grip.mode.kind === 'pipet' && Math.abs(x - c.x0) > c.room * 0.4) grip.rest(); else grip.finger(y, slow); return; } }
    const r = reach(bench, c.id, x, y, box); if (!r || r.id !== c.exit) c.exit = null; hand.point = r && r.id !== c.exit ? [r.id] : []; c.to = r && r.id !== c.exit ? r : null;
    const now = performance.now(); if (x !== c.px || y !== c.py) { c.v = Math.hypot(x - (c.px ?? x), y - (c.py ?? y)) / Math.max(4, now - (c.pt || now - 16)); c.px = x; c.py = y; c.pt = now; } else if (now - c.pt > 60) c.v = 0; if (c.to?.id !== c.cand) { c.cand = c.to?.id; c.since = now; }
    if (c.to && c.to.mode.kind !== 'place' && now - c.since > 90 && c.v < 0.25) { const b = box(c.to.id); hand.over = c.to.id; grip = new Grip(bench, c.id, c.to.id, c.to.mode); grip.lock(y, surface.clientHeight || 600); c.x0 = b.x; c.y0 = y; c.lx = x; c.ly = y; c.room = b.w + Math.max(70, 9 * b.k); if (Math.abs(x - b.x) > c.room) c.room = Math.abs(x - b.x) + 40; note = ''; near(); hands(); return; }
    const i = bench.items[c.id]; if (i && !i.bottle && shake.move(x, performance.now()) && i.c.ml > 0.2) { const own = keysOn(bench, c.id); const k = own.find(q => q.id === 'swirl') || own.find(q => q.id === 'invert'); if (k) doit({ do: k.id, a: c.id }); }
    hands(); view.dirty = true;
  }
  /** Let go: what was poured stops, and the thing goes back, or stays where it was set down. */
  function letGo(cancel = false) {
    const c = carrying; if (!c) return; const to = c.to; const over = grip ? hand.over : null; const tipped = grip?.mode.kind === 'tip'; grip?.rest(); surface.style.cursor = 'default'; carrying = null; hand.point = [];
    if (!cancel && !over && to?.mode.kind === 'place') { const act1 = { do: to.mode.key.id, a: c.id, b: to.id, ...(to.mode.key.v !== undefined ? { v: to.mode.key.v } : {}) }; drop(); const on = bench.items[c.id]?.on; if (act1.do !== 'put' || on !== to.id) doit(act1); hand.held = bench.tools[to.id] ? to.id : c.id; if (bench.tools[c.id]) hand.held = c.id; }
    else if (over && tipped && !cancel && keysFor(bench, c.id, over).length) { bring(c.id, over); }
    else { const i = bench.items[c.id]; const far = i?.on && !over; const was = hand.at; drop(); if (far && !cancel) doit({ do: 'home', a: c.id }); else if (i?.in && !cancel) doit({ do: 'unstand', a: c.id }); hand.held = c.id; if (was && bench.tools[c.id]) hand.at = was; /* glass is taken home in an arc (carry.js); a probe goes back along its cord */ }
    if (!hand.over) eye.calmAfter = true; after();
  }
  const pu = e => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pid)) return; const d = drag; drag = null; stopHold();
    if (d.ctl) { if (d.ctl.lever && !d.far && e.type !== 'pointercancel') { if (d.open > 0.03 || performance.now() - d.t0 > 400) shutTap(); else doit({ do: 'tap', a: d.ctl.id, n: 0.05 }); } else if (d.ctl.c.knob && !d.far) doit({ do: 'heat', a: d.ctl.id, v: (bench.tools[d.ctl.id].level + 1) % 3 }); hands(); redraw(); return; }
    if (d.squeeze && grip) { const quick = performance.now() - d.t0 < 260; const k = grip.mode.kind; if (quick && k === 'pipet') { const v = keysFor(bench, hand.held, hand.over).find(q => q.id === (bench.items[hand.held].c.ml > 0.01 ? 'drain' : 'draw')); if (v) doit({ do: v.id, a: hand.held, b: hand.over }); } else if (quick && k === 'tip') { doit({ do: 'tip', a: hand.held, b: hand.over }); } else if (quick) { const m = grip.mode; doit({ do: m.verb, a: hand.held, b: hand.over, n: k === 'powder' ? m.lo * 2 : 0.05 }); } grip?.rest(); hands(); return; }
    if (carrying) { letGo(e.type === 'pointercancel'); return; } if (!d.far) { if (d.id) choose(d.id); else if (hand.held && working()) { drop(); after(); wide(); } }
  };
  const wheel = e => { if (!working()) return; const [x, y] = where(e); const c = control(x, y); if (!c) return; e.preventDefault(); const up = e.deltaY < 0 ? 1 : -1; if (c.lever) { const open = tap?.id === c.id ? tap.open : 0; if (hand.held !== c.id) { drop(); hand.held = c.id; near(); } openTap(c.id, open + up * 0.03); } else if (c.c.again) doit({ do: 'nm', a: c.id, n: up * 10 }); else if (c.c.knob) { doit({ do: 'heat', a: c.id, v: Math.max(0, Math.min(2, c.tool.level + up)) }); } hands(); };
  const esc2 = e => { if (e.key === 'Escape' && tour) { e.preventDefault(); e.stopPropagation(); endTour(); return; } if (e.key !== 'Escape' || (!carrying && !tap)) return; e.preventDefault(); e.stopPropagation(); if (carrying) { drag = null; letGo(true); } else { shutTap(); hands(); redraw(); } };
  surface.addEventListener('wheel', wheel, { passive: false }); window.addEventListener('keydown', esc2, true); off.push(() => window.removeEventListener('keydown', esc2, true));
  root.addEventListener('click', onClick); root.addEventListener('pointerdown', onDown); root.addEventListener('change', onChange); root.addEventListener('keydown', onKey); surface.addEventListener('pointerdown', pd); surface.addEventListener('pointermove', pm); surface.addEventListener('pointerup', pu); surface.addEventListener('pointercancel', pu); window.addEventListener('pointerup', stopHold); window.addEventListener('pointercancel', stopHold); window.addEventListener('blur', stopHold);
  off.push(() => { window.removeEventListener('pointerup', stopHold); window.removeEventListener('pointercancel', stopHold); window.removeEventListener('blur', stopHold); });

  /* ---------------------------------------------------------------- frames */

  /** The part of the glass no panel covers. */
  function fit() {
    const r = surface.getBoundingClientRect(); const W = Math.round(r.width) || window.innerWidth; const H = Math.round(r.height) || window.innerHeight; const at2 = s => { const q = root.querySelector(s); const b = q?.getBoundingClientRect(); return b && b.width > 1 && b.height > 1 ? b : null; };
    const phone = phoneNow(); const q0 = !el('loupe').classList.contains('hidden'); let l = 0; let t = 0; let R = W; let b = H; if (!phone) { const c = at2('.lab-card'); const d = at2('.lab-data'); const top = at2('.lab-top'); if (c) l = c.right - r.left + 24; if (d) { R = d.left - r.left - 24; root.style.setProperty('--lab-under', `${Math.round(d.bottom - r.top + 12)}px`); } else { root.style.removeProperty('--lab-under'); if (c && S().kind === 'do') R = W - (c.width + c.left - r.left) - 24; /* the data table's column is kept for it */ } b = H - 20; if (top) t = top.bottom - r.top + 12; } else { const top = at2('.lab-top'); if (top) t = Math.max(0, top.bottom - r.top + 4); if (q0) R = W - 112; }
    if (show && !phone) { const c = at2('.lab-intro'); if (c) b = c.top - r.top - 14; }
    const was = eye.W; if (eye.setGlass(W, H, { l, t, w: Math.max(80, R - l), h: Math.max(80, b - t) })) { view?.resize(W, H); if (view) view.dirty = true; if (show) eye.look(show.frame(), true); else if (!hand.held) wide(was <= 1); } if (tour) placeTour();
  }
  function tick(dt) {
    if (dead || !view) return; const looking = eye.step(dt); view.lively = Boolean(looking || show || replay || grip || tap || drag || hand.at || glides.busy); if (looking) { view.dirty = true; if (keyText) beside(); marks(); } if (!show && glides.busy) { glides.step(dt); redraw(); } if (show) { playShow(dt); return; } if (soon && !busy() && (soon -= dt) <= 0) introduce(); work(dt);
    if (replay) { replay.left -= dt; if (replay.left <= 0) { replay.left = 0.045; replay.step(); } }
  }
  /** The hand between two pictures: what it holds moves, tips and pours. */
  function work(dt) {
    if (carrying?.to && !grip && drag) follow(drag.x, drag.y, drag.shift); // a finger that has come to rest over something sends no more moves
    if (carrying && !grip && drag?.far && !eye.calmAfter) { const b = eye.box; const edge = Math.min(46, b.w * 0.12); const go = drag.x < b.l + edge ? -1 : drag.x > b.l + b.w - edge ? 1 : 0; if (go && eye.now.w < L.width) { eye.push(go * dt * 45); follow(drag.x, drag.y, drag.shift); view.dirty = true; } } // what is carried to the edge brings the bench along
    if (!hand.held && !tap) return; if (!replay && working()) {
      if (drag && !drag.far) { const held = (performance.now() - drag.t0) / 1000; if (drag.squeeze && grip && held > 0.26) { if (grip.mode.kind === 'pipet') grip.signal = bench.items[hand.held].c.ml > 0.01 && !drag.drew ? -1 : (drag.drew = true, 1); else grip.slide(0.36 + (held - 0.26) * 0.14); } else if (drag.ctl?.lever && drag.open <= 0.03 && held > 0.4) openTap(drag.ctl.id, 0.08 + (held - 0.4) * 0.22); }
      if (grip) { const was = grip.tilt; const a = grip.step(dt, bench); hand.tilt = grip.tilt; if (a && !doit(a)) { grip.rest(); grip.tilt *= 0.5; if (carrying) { const id = carrying.id; drag = null; letGo(true); hand.held = id; } } else if (Math.abs(was - (grip?.tilt ?? 0)) > 1e-3) view.dirty = true; if (a && grip && /over the top|full|Nothing|empty|overflow/.test(note)) { /* said on the panel */ } }
      if (tap) { const a = tap.step(dt); if (a) { doit(a); if (/run out|full|empty|pressure/i.test(note)) shutTap(); } }
    }
    if (!hand.at || !hand.held) return; const c = carrying; const at = hand.at;
    if (grip && hand.over) { const want = poised(bench, L, hand.held, hand.over, hand.tilt); const k = box(hand.over).k; const B = bench.items[hand.over] ? wareOf(bench.items[hand.over]) : null; leanStep(at, want, drag && c ? (drag.x - c.x0) / k : 0, drag && c ? (c.y0 - drag.y) / k : 0, B ? B.rim || B.R : 3, dt, eye.calm); if (bench.items[hand.held]?.kind === 'dropper') at.tilt += (want.tilt - at.tilt) * (1 - Math.exp(-dt * 12)); else at.tilt = hand.tilt; }
    else if (c && drag) { c.free += dt; carryStep(at, z => { const k = view.project(at.x, at.y, z)[2]; return view.unproject(drag.x - c.gx * k, drag.y - c.gy * k, z); }, dt, c.free, eye.calm); }
    else if (!c) { const t = bench.tools[hand.held]; const home = L.ids[hand.held]; const w = t && WAND[t.kind]; let far = 0; if (w) for (const [q, v] of [['x', home.x + w[0]], ['y', home.y + w[1]], ['z', home.z + w[2]]]) { far = Math.max(far, Math.abs(v - at[q])); at[q] += (v - at[q]) * (eye.calm ? 1 : 1 - Math.exp(-dt * 13)); } if (far < 0.05) hand.at = null; }
    redraw();
  }
  // The next frame is asked for first: a fault in one of them is then one bad frame, and not a bench that never moves again.
  const loop = t => { if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.12, clock ? (t - clock) / 1000 : 0.016); clock = t; tick(dt); if (view instanceof View2D) view.update(dt); };
  const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (!dead && bench) { fit(); hands(); } }); sized?.observe(surface); for (const q of ['card', 'data']) sized?.observe(el(q)); off.push(() => sized?.disconnect());

  const ready = Promise.all([loadEngine(), flat ? null : import('./view3d.js')]).then(([, m]) => {
    if (dead) return null; view = flat ? new View2D(surface, eye) : new m.View3D(eye, { world: ctx.stage.activeWorld, stage: ctx.stage }); const from = Math.max(0, Math.min(STAGES.length - 1, ctx.initialStage || 0)); load(from); fit(); wide(true); if (ctx.tourFirst) startTour(typeof ctx.tourFirst === 'function' ? ctx.tourFirst : null); raf = requestAnimationFrame(loop); if (!flat) { ctx.stage.setQuestScene(view); return view.ready; } return null;
  });
  // Development only: open a stage for a still, and reach the bench to work it.
  if (typeof window !== 'undefined' && (import.meta.env?.DEV || globalThis.navigator?.webdriver)) { window.__lqStage = n => { if (!dead) load(n - 1); }; window.__lab = { stage3d: () => ctx.stage, lesson: Boolean(LAB.lesson), step: () => high, grip: () => (grip ? { on: [grip.a, grip.b], kind: grip.mode.kind, signal: grip.signal, tilt: grip.tilt, rate: grip.rate } : null), note: () => note, show: () => show, tour: () => (tour ? tour.stops[tour.n].id : null), startTour: () => startTour(), away: () => [...away], /* where a thing is drawn in this picture, where what is held is on the glass, and the finger */ drawnAt: id => { const p = standing(bench, L, id, drawn); return { x: p.x, y: p.y, z: p.z }; }, heldAt: () => (hand.at ? view.project(hand.at.x, hand.at.y, hand.at.z) : null), finger: () => (drag ? [drag.x, drag.y] : null), close: () => finishShow(), introduce: list => { present(list); }, spot(id, c = null) { if (c !== null) return spotOf(bench.items[id] || bench.tools[id], c); const b = box(id); return [b.x, b.top, b.base, b.k]; }, bench: () => bench, hand, eye, view: () => view, choose, doit: a => doit(a), book, stage: () => S(), win: () => win(), /* the lab's own script, worked to its nth act */ play(n, fault = false) { let last = null; setOut(fault); const h = new Hands(bench, LAB, (s, a) => { last = a; }); let k = 0; for (const _ of LAB.run(h, { fault, sample })) { void _; if (++k >= n) break; } bench = h.s; book.rows = h.rows; climb(); drop(); if (last) { hand.held = last.a; hand.over = last.b || null; hand.tilt = last.b && /^(pour|scoop|tip|filter|wash)$/.test(last.do) ? 1.3 : 0; } near(); redraw(); hands(); shelf(); steps(); data(); return [k, last]; }, set(b, h = {}) { bench = b; Object.assign(hand, h); after(); } }; }

  return { ready, dispose() { dead = true; stopHold(); cancelAnimationFrame(raf); off.forEach(f => f()); math?.dispose?.(); if (flat) view?.dispose(); container.innerHTML = ''; } };
}

const KNOWN = 'avalon_lab_controls';
/** A lab, with the practice bench in front of it for somebody who has not used these hands before. */
export function mountLab(container, ctx, lab) {
  let now = null; let dead = false; const swap = make => { now?.dispose(); now = null; if (!dead) now = make(); return now?.ready; };
  const learned = () => { try { return Boolean(localStorage.getItem(KNOWN)); } catch (e) { return true; } }; const keep = () => { try { localStorage.setItem(KNOWN, '1'); } catch (e) { /* private browsing */ } };
  const real = (from, x = {}) => mountBench(container, { ...ctx, initialStage: from ?? ctx.initialStage, practice: at => swap(() => lesson(at)), ...x }, lab);
  const lesson = from => { const on = () => { keep(); swap(() => real(from)); }; return mountPractice(container, { ...ctx, quest: null, world: null, done: new Set(), initialStage: 0, reportStage: null, reportComplete: null, onStageChange: null, skip: on, exit: on, leave: ctx.exit, tour: () => swap(() => real(from, { tourFirst: () => swap(() => lesson(from)) })) }); };
  // The first time: a tour of the screen over the lab itself, then the movements on the practice bench, then the lab from its beginning.
  const asked = (() => { try { return localStorage.getItem(KNOWN) === 'show'; } catch (e) { return false; } })(); const robot = globalThis.navigator?.webdriver; const first = asked || (!learned() && !robot); const shown = tourAsked() || (!toured() && !robot); const m = () => import('./lesson.js');
  function mountPractice(box, c) { let inner = null; let gone = false; const ready = m().then(({ LESSON }) => { if (gone) return null; inner = mountBench(box, c, LESSON); return inner.ready; }); return { ready, dispose() { gone = true; inner?.dispose(); } }; }
  const ready = swap(() => (shown ? real(ctx.initialStage, first ? { tourFirst: () => swap(() => lesson(ctx.initialStage)) } : { tourFirst: true }) : first ? lesson(ctx.initialStage) : real())); return { ready, dispose() { dead = true; now?.dispose(); } };
}

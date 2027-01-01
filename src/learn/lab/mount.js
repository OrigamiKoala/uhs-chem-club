/**
 * lab/mount.js — Runs a laboratory quest: a question, a bench worked by hand, a data table, a calculation from the student's own numbers, one mistake, a report.
 *
 * `mountLab(container, ctx, { LAB, STAGES, DEBRIEF })` is what a lab's `mount` returns; `ctx` is the one every quest gets (`screens/learn-quest.js`). LAB is the experiment
 * (`quests/unit15/`): its sample, its bench, its rows, its steps, its sums and a script of its hands. STAGES are the prompts.
 *
 * Stage kinds: `predict` (never graded), `do` (the bench), `calc`, `fault` (say what a mistake does, then watch it done), `report` (percent error); and for a lab whose
 * procedure is the student's own, `write`, `do`, `answer` (the one thing graded) and `model`. What is typed as a procedure stays on the device (`store.js`).
 *
 * THE HANDS. Tap a thing, then tap what to use it on; or drag the one onto the other. Either way the same keys come up, and a key is an action (`bench.js`). A key marked
 * `hold` goes on while it is pressed; one tap is one measure of it.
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
import { createBench, act, keysFor, keysOn, displays, show as shown, levelRead, wareOf, under } from './bench.js';
import { places, standing, boxes } from './layout.js';
import { Eye, around } from './eye.js';
import { View2D } from './view2d.js';
import { paintLoupe, hasLoupe } from './loupe.js';
import { Hands } from './hands.js';
import { seedOf } from './samples.js';
import { load as openBook, save as keepBook } from './store.js';

const rich = t => renderMath(String(t || '')).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const calm = () => { try { return localStorage.getItem('avalon_motion_pref') === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const unit = u => (u ? `<span class="lab-unit">${renderMath(u.startsWith('$') ? u : `$${u}$`)}</span>` : '');
const number = t => { const v = String(t ?? '').trim().replace(/\u2212/g, '-').replace(/,/g, '').replace(/%$/, ''); return v === '' ? NaN : Number(v); };
const fixed = (v, dp) => (Number.isFinite(v) ? v.toFixed(dp) : '');
/** Percent a value is off from the true one. */
export const percentError = (got, truth) => Math.abs(got - truth) / Math.abs(truth) * 100;

export function mountLab(container, ctx, { LAB, STAGES, DEBRIEF }) {
  const flat = !tierManager.is3D() || !ctx.stage; const done = ctx.done || new Set(); const off = []; const rungs = new Map(); const eye = new Eye(); eye.calm = calm(); const book = openBook(LAB.id);
  let at = 0; let phase = 'work'; let dead = false; let raf = 0; let clock = 0; let view = null; let bench = null; let sample = null; let L = null; let first = null; let active = null; let math = null; let replay = null; let holding = null; let drag = null; let tab = 'steps'; let note = ''; let pickChoice = null; let ran = false; let given = {};
  const hand = { held: null, over: null, lift: 0, pouring: 0, point: [] }; const S = () => STAGES[at]; const keep = () => keepBook(LAB.id, book);
  const seed = () => seedOf(`${session.player?.player_id || session.player?.username || 'guest'}|${LAB.id}|${book.tries}`);

  container.innerHTML = `
    <div class="lab-root" data-tab="steps">
      <div class="lab-view" data-view></div>
      <div class="lab-top"><div class="quest-nav-cluster">
        <button type="button" class="btn-secondary quest-btn-sm" data-do="leave">Leave</button><button type="button" class="btn-secondary quest-btn-sm" data-do="prev">Back</button><button type="button" class="btn-secondary quest-btn-sm" data-do="next">Next</button>
        <span class="stage-counter" data-count></span><div class="stage-pill-track" data-dots></div></div></div>
      <div class="lab-tabs" role="tablist"><button type="button" role="tab" data-tab="steps">Steps</button><button type="button" role="tab" data-tab="hands">Hands</button><button type="button" role="tab" data-tab="data">Data</button></div>
      <section class="lab-card" data-card aria-label="What to do"><div class="lab-scroll">
        <div class="lab-title" data-title></div><p class="lab-prompt" data-text aria-live="polite"></p><div data-body></div><div data-say aria-live="polite"></div><div data-hints></div><div data-math></div></div>
        <div class="lab-tools"><div data-tools></div><button type="button" class="btn-primary quest-btn-sm" data-do="go">Submit</button></div></section>
      <section class="lab-hand" data-hand aria-label="Your hands"><div class="lab-hand-row"><canvas class="lab-loupe" data-loupe aria-hidden="true"></canvas><div class="lab-hand-side"><div class="lab-hand-name" data-name aria-live="polite"></div><div class="lab-keys" data-keys></div><div class="lab-note" data-note aria-live="polite"></div></div></div><div class="lab-shelf" data-shelf role="group" aria-label="Everything on the bench"></div></section>
      <section class="lab-data" data-data aria-label="Data table"></section>
    </div>`;
  const root = container.querySelector('.lab-root'); const el = n => root.querySelector(`[data-${n}]`); const key = n => root.querySelector(`[data-do="${n}"]`);

  /* ---------------------------------------------------------------- the bench */

  function setOut(fault = false) { sample = LAB.sample(seed()); bench = createBench(LAB.bench(sample, { fault }), seed()); drop(); L = places(bench, window.innerWidth < 761); eye.limit = L.width / 2; eye.slide = 0; redraw(); wide(true); }
  function drop() { hand.held = null; hand.over = null; hand.lift = 0; hand.pouring = 0; }
  function redraw() { view?.set(bench, { ...hand, point: pointed() }, L); }
  const pointed = () => (LAB.guide === 'guided' && S().kind === 'do' && phase === 'work' ? LAB.steps[stepNow()]?.point || [] : []);
  const stepNow = () => { const k = LAB.steps.findIndex((q, n) => !reached(n)); return k < 0 ? LAB.steps.length : k; };
  let high = 0; const reached = n => n < high;
  /** Steps are ticked in order, and a step once reached stays reached. */
  function climb() { const was = high; while (high < LAB.steps.length && LAB.steps[high].done(bench, book.rows, sample)) high++; if (high !== was) soundscape.playCrtTick?.(); return high !== was; }

  function wide(jump = false) {
    if (!L) return; const all = boxes(bench, L, hand); const narrow = eye.box.w < eye.box.h * 1.15; const w = narrow ? Math.min(L.width + 8, 62) : L.width + 10; const low = all.filter(b => !(bench.items[b.id] && wareOf(bench.items[b.id]).stand)); const top = Math.max(38, ...low.map(b => b.y + b.h)) + 3; eye.look({ x: 0, y: top / 2 - 2, w, h: top + 8 }, jump);
  }
  function near() {
    const ids = [hand.held, hand.over].filter(Boolean); if (!ids.length) { wide(); return; } const all = boxes(bench, L, { ...hand, lift: hand.over ? 1 : 0 }); const list = all.filter(b => ids.includes(b.id));
    for (const id of ids) { const host = bench.items[id]?.on || (bench.items[id] && wareOf(bench.items[id]).stand ? under(bench, id)?.id : null) || (bench.tools[id] ? under(bench, id)?.id : null); const b = host && all.find(q => q.id === host); if (b) list.push(b); }
    const r = around(list.map(b => (bench.items[b.id] && wareOf(bench.items[b.id]).stand ? { ...b, w: 6, ...(hand.over === b.id && !bench.tools[hand.held] && !wareOf(bench.items[hand.held]).stand && bench.items[hand.held].bottle ? { y: b.y + b.h - 14, h: 14 } : { y: 0, h: 33 }) } : b)), 6, 34); if (hand.over || !eye.slide) eye.slide = 0; const now = eye.now; if (!hand.over && now && r.x - r.w / 2 > now.x - now.w / 2 && r.x + r.w / 2 < now.x + now.w / 2) return; eye.look({ ...r, x: r.x });
  }

  /** One act, and everything that follows from it on the screen. */
  function doit(action, quiet = false) {
    let next; try { next = act(bench, action); } catch (e) { console.error(e); return false; } bench = next; note = bench.note || ''; if (bench.stop) { soundscape.playMissBuzzer?.(); stopHold(); }
    const m = bench.moved; if (m) { view?.flow(m); hand.pouring = 0.3; if (!quiet) soundscape.playCrtTick?.(); }
    const up = climb(); if (action.do === 'put' || action.do === 'home' || action.do === 'stand' || action.do === 'unstand') { hand.over = null; hand.lift = 0; }
    redraw(); hands(); dataLive(); if (up) { steps(); } return !bench.stop;
  }
  function choose(id) { // one tap
    if (!working()) return; if (id === hand.held && !hand.over) { drop(); } else if (hand.held && hand.held !== id) { const k = keysFor(bench, hand.held, id); if (k.length) bring(hand.held, id, k); else { const back = keysFor(bench, id, hand.held); if (back.length) bring(id, hand.held, back); else { drop(); hand.held = id; hand.lift = 1; } } } else { const was = hand.over; drop(); hand.held = was === id ? was : id; hand.lift = 1; }
    note = ''; after();
  }
  function bring(a, b, keys) { hand.held = a; hand.over = b; hand.lift = 0; if (keys.length === 1 && ['put', 'stand', 'vial'].includes(keys[0].id)) { const k = keys[0]; doit({ do: k.id, a, b }); drop(); hand.held = b; hand.lift = 1; } setTab('hands'); }
  function after() { near(); redraw(); hands(); shelf(); if (hand.held) setTab('hands'); }
  const working = () => S().kind === 'do' && phase === 'work' && !replay;

  /* ---------------------------------------------------------------- the hands panel */

  function keysNow() { return hand.held ? (hand.over ? keysFor(bench, hand.held, hand.over) : keysOn(bench, hand.held)) : []; }
  const nameOf = id => { const q = bench.items[id] || bench.tools[id]; return q ? q.label : ''; };
  const loupeOf = () => { const t = bench.tools[hand.over] || null; if (hand.over) return t ? hand.over : hasLoupe(bench, hand.over) ? hand.over : hasLoupe(bench, hand.held) ? hand.held : null; if (!hand.held) return null; if (hasLoupe(bench, hand.held)) return hand.held; const on = bench.items[hand.held]?.on; return on && hasLoupe(bench, on) ? on : null; };
  let keyText = '';
  function hands() {
    const keys = keysNow(); const list = keys.map(k => `<button type="button" class="btn-secondary quest-btn-sm${k.hold ? ' is-hold' : ''}${k.on ? ' is-on' : ''}" data-key="${esc(JSON.stringify({ do: k.id, n: k.n, v: k.v, b: k.b, hold: k.hold ? 1 : undefined }))}">${esc(k.label)}</button>`).join('');
    if (list !== keyText) { keyText = list; el('keys').innerHTML = list; }
    el('name').innerHTML = hand.held ? (hand.over ? `${renderMath(nameOf(hand.held))} <span class="lab-over">over</span> ${renderMath(nameOf(hand.over))}` : renderMath(nameOf(hand.held))) : 'Nothing in hand';
    const say = bench?.stop ? `<div class="lab-stop">${rich(bench.stop)}</div>` : note ? rich(note) : !hand.held ? (working() ? 'Tap a thing to pick it up, then tap what to use it on. Or drag one onto the other.' : '') : !hand.over && working() ? 'Now tap what to use it on.' : ''; if (el('note').innerHTML !== say) el('note').innerHTML = say;
    const q = loupeOf(); const c = el('loupe'); c.classList.toggle('hidden', !q); if (q) paintLoupe(c, bench, q);
  }
  function shelf() {
    const on = id => `${id === hand.held ? ' is-held' : ''}${id === hand.over ? ' is-over' : ''}${pointed().includes(id) ? ' is-pointed' : ''}`;
    el('shelf').innerHTML = [...Object.values(bench.items).filter(i => !i.bottle), ...Object.values(bench.tools), ...Object.values(bench.items).filter(i => i.bottle)].map(q => `<button type="button" class="lab-chip${on(q.id)}" data-thing="${esc(q.id)}" aria-pressed="${q.id === hand.held}">${renderMath(q.label)}</button>`).join('');
  }
  const press = k => { const q = JSON.parse(k.dataset.key); const { hold, ...a } = q; return { hold, action: { ...a, a: hand.held, b: q.b || hand.over || undefined } }; };
  function startHold(k) { const { hold, action } = press(k); const go = () => { if (!doit(action)) { stopHold(); return false; } return true; }; if (!go() || !hold) return; const t0 = performance.now(); holding = { timer: setInterval(() => { if (performance.now() - t0 > 320) { if (!go()) stopHold(); } }, 110) }; }
  function stopHold() { if (holding) { clearInterval(holding.timer); holding = null; } }

  /* ---------------------------------------------------------------- the data table */

  const rowsShown = () => (LAB.guide === 'own' ? [...LAB.rows] : LAB.rows);
  function data() {
    const box = el('data'); const here = S(); const can = working(); const free = LAB.guide === 'own';
    if (here.kind === 'predict' || here.kind === 'write') { box.innerHTML = ''; box.classList.add('hidden'); return; } box.classList.remove('hidden');
    const fault = here.kind === 'fault' && book.faultRows; const head = free ? 'Notebook' : 'Data table';
    const rows = free ? book.notes.map((n, k) => `<tr><td>${renderMath(n.label)}</td><td class="lab-num">${esc(n.text)}</td><td>${can ? `<button type="button" class="lab-x" data-drop="${k}" aria-label="Remove this line">Remove</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="3" class="lab-empty">Nothing recorded yet.</td></tr>'
      : rowsShown().map(r => { const v = book.rows[r.id]; const cell = can ? (r.eye ? `<input class="form-input lab-in" type="text" inputmode="decimal" autocomplete="off" data-row="${r.id}" value="${v === undefined ? '' : fixed(v, r.dp)}" aria-label="${esc(stripMath(r.label))}">` : `<span class="lab-num" data-cell="${r.id}">${v === undefined ? '' : fixed(v, r.dp)}</span><button type="button" class="btn-secondary quest-btn-sm" data-rec="${r.id}">Record</button>`) : `<span class="lab-num">${v === undefined ? '' : fixed(v, r.dp)}</span>`; return `<tr class="${v === undefined ? '' : 'is-in'}"><td>${renderMath(r.label)} ${unit(r.unit)}</td><td class="lab-cell">${cell}</td>${fault ? `<td class="lab-num lab-bad">${fixed(book.faultRows[r.id], r.dp)}</td>` : ''}</tr>`; }).join('');
    const derived = (LAB.derived || []).filter(d => here.kind !== 'do' && d.show(book.rows)).map(d => `<tr><td>${renderMath(d.label)}</td><td class="lab-num">${esc(d.show(book.rows))}</td></tr>`).join('');
    box.innerHTML = `<div class="lab-title">${head}</div><div class="lab-scroll">${here.plots || LAB.plots && ['do', 'calc', 'fault'].includes(here.kind) ? '<div data-plots class="lab-plots"></div>' : ''}<table>${fault ? '<tr><th></th><th>Yours</th><th>With the mistake</th></tr>' : ''}${rows}${derived}</table><p class="lab-note" data-dnote aria-live="polite"></p>${free && can ? `<div class="lab-free"><button type="button" class="btn-secondary quest-btn-sm" data-do="log">Record the dials</button><div class="lab-free-row"><input class="form-input" type="text" data-free placeholder="Write a reading or a note" aria-label="A reading or a note" maxlength="120"><button type="button" class="btn-secondary quest-btn-sm" data-do="jot">Add</button></div></div>` : ''}</div>`;
    LAB.plots?.(el('plots'), book.rows, here);
  }
  const dataLive = () => { for (const r of LAB.rows) if (r.live) { const c = root.querySelector(`[data-cell="${r.id}"]`); if (c && book.rows[r.id] === undefined) c.textContent = ''; } };
  const dnote = t => { const n = el('dnote'); if (n) n.innerHTML = rich(t); };
  function record(id) {
    const r = LAB.rows.find(q => q.id === id); const d = displays(bench).find(q => q.id === r.from); if (!d || d.value === null || d.value === undefined || !Number.isFinite(d.value)) { dnote(d?.value === Infinity ? 'The reading is over the top of the instrument\'s range, so it tells you nothing but "too much".' : 'There is nothing on that instrument to record yet.'); return; }
    const why = r.check?.(bench, d.value, sample, book.rows) || (r.range && (d.value < r.range[0] || d.value > r.range[1]) ? r.off || 'That reading is far from what this step should give. Look at what is on the instrument.' : null); if (why) { dnote(why); return; }
    book.rows = { ...book.rows, [id]: d.value }; keep(); climb(); data(); steps(); soundscape.playCrtTick?.();
  }
  /** A reading taken by eye is compared with where the liquid stands, so a slip of the eye is caught and a bad titration is not. */
  function typed(input) {
    const r = LAB.rows.find(q => q.id === input.dataset.row); const v = number(input.value); if (input.value.trim() === '') { const q = { ...book.rows }; delete q[r.id]; book.rows = q; keep(); data(); return; }
    if (!Number.isFinite(v)) { dnote('Type the reading as a number.'); return; } if (book.rows[r.id] === v) return;
    const truth = r.value ? r.value(bench) : levelRead(bench.items[r.eye]); const tol = r.tol ?? 0.05; if (truth === null || truth === undefined) { dnote('There is nothing there to read yet.'); return; }
    if (Math.abs(v - truth) > tol + 1e-9) { dnote(r.again || 'Look again with your eye level with the bottom of the curve: the numbers grow downward, and each small line is $0.1\\ \\mathrm{mL}$.'); return; }
    book.rows = { ...book.rows, [r.id]: v }; keep(); climb(); data(); steps(); soundscape.playCrtTick?.();
  }

  /* ---------------------------------------------------------------- stages */

  function load(n) {
    if (n < 0 || n >= STAGES.length) return; at = n; phase = 'work'; note = ''; pickChoice = null; ran = false; given = {}; ctx.onStageChange?.(n); replay = null; stopHold(); const kind = S().kind;
    if (kind === 'do' && !S().keep) { book.rows = kind === 'do' && done.has(n) ? book.rows : {}; if (!done.has(n)) { book.notes = []; } high = 0; setOut(); climb(); }
    else if (!bench || kind === 'fault' || kind === 'predict' || kind === 'write') { setOut(); }
    if (['calc', 'fault', 'report', 'answer'].includes(kind) && LAB.guide !== 'own' && LAB.rows.some(r => book.rows[r.id] === undefined)) careful();
    drop(); wide(true); setTab('steps'); fill(); S().load?.({ book, bench });
  }
  /** A stage opened without the bench having been worked (a second visit, another device) goes on with a careful run's readings. */
  function careful() { const h = new Hands(createBench(LAB.bench(sample, {}), seed()), LAB); for (const _ of LAB.run(h, { sample })) void _; book.rows = h.rows; bench = h.s; keep(); }

  function fill() {
    const s = S(); math?.dispose?.(); math = null; el('math').innerHTML = ''; say(); el('title').textContent = stripMath(s.title); el('text').innerHTML = rich(s.prompt); el('count').innerHTML = `<strong>${at + 1}</strong>/${STAGES.length}`;
    const furthest = STAGES.findIndex((_, k) => !done.has(k)); const open = furthest < 0 ? STAGES.length - 1 : furthest; 
    el('dots').innerHTML = STAGES.map((q, k) => `<button type="button" class="stage-dot${done.has(k) ? ' completed' : ''}${k === at ? ' active' : ''}${k <= open ? ' clickable' : ''}" data-to="${k}" ${k <= open ? '' : 'disabled'} aria-label="Stage ${k + 1}"${k === at ? ' aria-current="step"' : ''}></button>`).join('');
    key('prev').disabled = at === 0; key('next').disabled = at >= open; root.dataset.kind = s.kind; root.classList.toggle('is-done', phase === 'done'); body(); hints(); tools(); data(); hands(); shelf(); fit();
  }
  function body() {
    const s = S(); const B = el('body'); key('go').textContent = phase === 'done' ? (at < STAGES.length - 1 ? 'Next' : 'Finish') : 'Submit'; key('go').disabled = false;
    const options = (list, picked) => `<div class="ch-options" role="radiogroup">${list.map(o => `<button type="button" class="choice-option${o.id === picked ? ' selected' : ''}" role="radio" aria-checked="${o.id === picked}" data-pick="${esc(o.id)}"${phase === 'done' ? ' disabled' : ''}><span>${renderMath(o.label)}</span></button>`).join('')}</div>`;
    const blank = (id, label, u, v = given[id] ?? '') => `<label class="lab-blank"><span>${renderMath(label)}</span><span class="lab-blank-row"><input type="text" inputmode="decimal" autocomplete="off" class="form-input" data-blank="${id}" value="${esc(v)}"${phase === 'done' ? ' disabled' : ''}>${unit(u)}</span></label>`;
    if (s.kind === 'predict') { B.innerHTML = (s.facts ? `<p class="lab-facts">${rich(s.facts)}</p>` : '') + (s.options ? options(s.options, pickChoice ?? book.guess) : blank('guess', s.label || 'Your guess', s.unit, book.guess ?? '')); pickChoice ??= book.guess; return; }
    if (s.kind === 'do') { steps(); return; }
    if (s.kind === 'calc') { const list = s.calc ? LAB.calc.filter(c => s.calc.includes(c.id)) : LAB.calc; B.innerHTML = `${s.facts ? `<p class="lab-facts">${rich(s.facts)}</p>` : ''}${list.map(c => (c.options ? `<div class="lab-blank"><span>${renderMath(c.label)}</span>${options(c.options, pickChoice)}</div>` : blank(c.id, c.label, c.unit))).join('')}`; return; }
    if (s.kind === 'fault') { const two = ran ? `<table class="lab-two"><tr><td>Careful run</td><td class="lab-num">${fixed(LAB.result(book.rows, sample), LAB.dp)}</td><td>${unit(LAB.resultUnit)}</td></tr><tr><td>With the mistake</td><td class="lab-num">${fixed(LAB.result(book.faultRows, sample), LAB.dp)}</td><td>${unit(LAB.resultUnit)}</td></tr></table>` : ''; B.innerHTML = `${options(s.options || [{ id: 'high', label: 'Too high' }, { id: 'low', label: 'Too low' }, { id: 'same', label: 'Unchanged' }], pickChoice)}<button type="button" class="btn-secondary quest-btn-sm" data-do="fault"${pickChoice && !replay ? '' : ' disabled'}>${ran ? 'Run it again' : 'Run it with the mistake'}</button>${s.facts ? `<p class="lab-facts">${rich(s.facts)}</p>` : ''}${ran && !s.hideResult ? `<div class="lab-facts">${rich(LAB.resultLabel)}</div>${two}` : ''}`; return; }
    if (s.kind === 'report') { const got = LAB.result(book.rows, sample); const T = LAB.truth(sample, bench); B.innerHTML = `<table class="lab-two"><tr><td>${renderMath(LAB.resultLabel)}, your result</td><td class="lab-num">${fixed(got, LAB.dp)}</td><td>${unit(LAB.resultUnit)}</td></tr><tr><td>${renderMath(LAB.truthLabel || 'True value')}</td><td class="lab-num">${fixed(T, LAB.dp)}</td><td>${unit(LAB.resultUnit)}</td></tr></table>${blank('error', 'Percent error', '\\%')}`; return; }
    if (s.kind === 'write') { B.innerHTML = `<textarea class="form-input lab-write" data-write rows="9" maxlength="4000" aria-label="Your procedure">${esc(book.text)}</textarea><p class="lab-note">Only you see this. It stays on this device.</p>${shelfList()}`; return; }
    if (s.kind === 'answer') { const A = LAB.answer; B.innerHTML = A.slots ? `<div class="lab-slots">${A.slots(sample).map(q => `<label><span>${renderMath(q.label)}</span><select class="form-input" data-slot="${esc(q.id)}"${phase === 'done' ? ' disabled' : ''}><option value="">Choose</option>${A.options(sample).map(o => `<option value="${esc(o.id)}"${given[q.id] === o.id ? ' selected' : ''}>${esc(stripMath(o.label))}</option>`).join('')}</select></label>`).join('')}</div>` : A.options ? options(A.options(sample), pickChoice) : A.vessel ? `<p class="lab-facts">${rich(A.vessel(bench, sample))}</p>` : blank('answer', A.label, A.unit); return; }
    if (s.kind === 'model') { const wrote = book.text.trim(); B.innerHTML = `<div class="lab-pair"><div><h3>Yours</h3><div class="lab-mine">${wrote ? esc(wrote) : 'You did not write one.'}</div></div><div><h3>One way that works</h3><ol>${LAB.model.map(t => `<li>${rich(t)}</li>`).join('')}</ol></div></div>`; }
  }
  const shelfList = () => `<div class="lab-list"><h3>On the bench</h3><ul>${[...Object.values(bench.items), ...Object.values(bench.tools)].map(q => `<li>${renderMath(q.label)}${q.about ? `: ${rich(q.about)}` : ''}</li>`).join('')}</ul></div>`;
  /** What the lab says about the work: one step at a time, the whole list, a printed procedure, or only what the student wrote. */
  function steps() {
    if (S().kind !== 'do') return; const B = el('body'); const open = S().open && phase === 'work' ? `<div class="lab-open"><p>${rich(S().open.ask)}</p></div>` : ''; const again = phase === 'work' ? '<button type="button" class="btn-secondary quest-btn-sm" data-do="restart">Start over</button>' : ''; const now = stepNow();
    if (LAB.guide === 'guided') { const q = LAB.steps[now]; B.innerHTML = `<div class="lab-step-count">${now < LAB.steps.length ? `Step ${now + 1} of ${LAB.steps.length}` : 'Every step is done.'}</div>${q ? `<p class="lab-step">${rich(q.say)}</p><p class="lab-why">${rich(q.why)}</p>` : ''}${again}`; }
    else if (LAB.guide === 'list') B.innerHTML = `${open}<ol class="lab-steps">${LAB.steps.map((q, k) => `<li class="${reached(k) ? 'is-in' : ''}">${rich(q.say)}</li>`).join('')}</ol>${again}`;
    else if (LAB.guide === 'procedure') B.innerHTML = `${open}<ol class="lab-steps">${LAB.steps.map(q => `<li>${rich(q.say)}</li>`).join('')}</ol>${again}`;
    else B.innerHTML = `<div class="lab-mine">${book.text.trim() ? esc(book.text.trim()) : 'You did not write a procedure.'}</div>${again}`;
    if (hand.point !== pointed()) { redraw(); shelf(); }
  }

  function tools() {
    const b = (d, t, x = '') => `<button type="button" class="btn-secondary quest-btn-sm" data-do="${d}"${x}>${t}</button>`; const list = S().hints || [];
    el('tools').innerHTML = [phase === 'work' && list.length ? b('hint', `Hint ${Math.min((rungs.get(at) || 0) + 1, list.length)}/${list.length}`, (rungs.get(at) || 0) >= list.length ? ' disabled' : '') : '', needsFor(ctx.quest?.id, at + 1).length ? b('primer', 'Primer') : '', glossaryFor(ctx.quest?.id)?.terms.length ? b('terms', 'Glossary') : ''].join('');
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
    if (s.kind === 'report') { const v = blanks().error; if (!Number.isFinite(v)) { say('soft', '', 'Type the percent error first.'); return; } const want = percentError(Number(fixed(LAB.result(book.rows, sample), LAB.dp)), Number(fixed(LAB.truth(sample, bench), LAB.dp))); const exact = percentError(LAB.result(book.rows, sample), LAB.truth(sample, bench)); if (Math.min(Math.abs(Math.abs(v) - want), Math.abs(Math.abs(v) - exact)) > 0.15 + want * 0.02) { fail('Percent error is how far your result is from the true value, divided by the true value, times 100.'); return; } win(); return; }
    if (s.kind === 'write') { book.text = root.querySelector('[data-write]')?.value || ''; keep(); win(); return; }
    if (s.kind === 'answer') { answer(); return; }
    if (s.kind === 'model') win();
  }
  function answer() {
    const A = LAB.answer; let v; if (A.slots) { const got = Object.fromEntries([...root.querySelectorAll('[data-slot]')].map(q => [q.dataset.slot, q.value])); if (Object.values(got).some(x => !x)) { say('soft', '', 'Name every one first.'); return; } v = A.grade(got, sample, bench); } else if (A.options) { if (!pickChoice) { say('soft', '', 'Choose one first.'); return; } v = A.grade(pickChoice, sample, bench); }
    else if (A.vessel) { v = A.grade(bench, sample); bench = v.bench || bench; redraw(); } else { const x = blanks().answer; if (!Number.isFinite(x)) { say('soft', '', 'Type your answer first.'); return; } const T = LAB.truth(sample, bench); const e = percentError(x, T); v = { ok: e <= A.tol * 100 + 1e-9, text: `Your answer is ${e.toFixed(1)}% ${x > T ? 'above' : 'below'} the true value, $${T.toFixed(LAB.dp)}$.` }; }
    if (v.soft) { say('soft', '', v.text); return; } if (v.ok) { book.verdict = v.text; keep(); win(v.text); return; }
    soundscape.playMissBuzzer?.(); book.tries += 1; keep(); say('bad', 'Not yet', `${v.text} The lab has set out a new sample. Change your procedure, then run it again.`); key('go').textContent = 'Back to the bench'; phase = 'retry';
  }
  function fail(text) { soundscape.playMissBuzzer?.(); const c = el('card'); c.classList.remove('error-state'); void c.offsetWidth; c.classList.add('error-state'); say('bad', 'Not yet', text); }
  function win(extra = '') {
    const s = S(); phase = 'done'; stopHold(); drop(); if (!done.has(at)) { done.add(at); ctx.reportStage?.(at); } if (done.size >= STAGES.length) ctx.reportComplete?.(); soundscape.playPylonWake?.(); fill(); wide(); redraw();
    const R = s.reward || {}; const text = typeof R.text === 'function' ? R.text(book, sample) : R.text || ''; say('good', '', [extra, text].filter(Boolean).join(' ')); if (R.math) { const spec = typeof R.math === 'function' ? R.math(book.rows, sample) : R.math; if (spec) math = mountMathExplainer(el('math'), spec); } key('go').focus({ preventScroll: true });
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
    say(); setOut(true); const h = new Hands(bench, LAB, (s, a) => { bench = s; if (s.moved) view?.flow(s.moved); const pair = a.a && a.b && (s.items[a.b] || s.tools[a.b]) ? [a.a, a.b] : [a.a, null]; if (hand.held !== pair[0] || hand.over !== pair[1]) { hand.held = pair[0]; hand.over = pair[1]; near(); } hand.lift = 1; hand.pouring = 0.3; redraw(); }); const it = LAB.run(h, { fault: true, sample });
    replay = { left: 0, step() { const t0 = performance.now(); try { for (let n = 0; n < 3; n++) { if (it.next().done) { book.faultRows = h.rows; keep(); replay = null; ran = true; drop(); wide(); redraw(); body(); data(); hands(); return; } if (performance.now() - t0 > 24) break; } } catch (e) { console.error(e); replay = null; } hands(); } }; body(); note = ''; hands();
  }

  /* ---------------------------------------------------------------- words */

  const modal = (id, title, html) => { showModal(`<div class="quest-modal-head lq-modal-head" style="display: flex; justify-content: space-between; align-items: center;"><h2 id="${id}" class="section-title">${title}</h2><button type="button" class="btn-chip" data-ch-close>Close</button></div>${html}`, { labelledBy: id, cardClass: 'lq-modal' }); document.querySelector('[data-ch-close]')?.addEventListener('click', () => closeModal()); };
  const terms = () => modal('lab-terms', 'Glossary', `<dl class="lq-glossary">${[...(glossaryFor(ctx.quest?.id)?.terms || [])].sort((a, b) => a.term.localeCompare(b.term)).map(t => `<div class="lq-glossary-entry"><dt class="lq-glossary-term">${renderMath(t.term)}</dt><dd class="lq-glossary-def">${renderMath(t.def)}</dd></div>`).join('')}</dl>`);
  const primers = () => { const list = needsFor(ctx.quest?.id, at + 1).map(i => PRIMERS[i]).filter(Boolean); if (!list.length) return; modal('lab-primer', 'Primer', `<div class="lq-primers">${list.map((p, k) => `<section data-primer="${k}"><h3>${renderMath(p.title)}</h3>${p.html}</section>`).join('')}</div>`); list.forEach((p, k) => { const r = document.querySelector(`[data-primer="${k}"]`); if (r) p.wire(r); }); };

  /* ---------------------------------------------------------------- fingers */

  function setTab(t) { tab = t; root.dataset.tab = t; root.querySelectorAll('.lab-tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t))); requestAnimationFrame(() => { if (!dead) { fit(); hands(); } }); }
  const DO = {
    leave: () => ctx.exit?.(), prev: () => load(at - 1), next: () => load(at + 1), go, hint() { rungs.set(at, Math.min((rungs.get(at) || 0) + 1, S().hints.length)); hints(); tools(); }, terms, primer: primers, fault: runFault,
    restart() { book.rows = {}; book.notes = []; high = 0; keep(); setOut(); climb(); fill(); },
    log() { const list = displays(bench).filter(d => d.value !== null && d.id !== 'paper' || d.id === 'paper'); const have = list.filter(d => d.of || d.id === 'watch' || d.id === 'syringe').filter(d => d.value !== null); if (!have.length) { dnote('There is nothing on a dial to record yet.'); return; } for (const d of have) { const of = bench.items[d.of]; book.notes.push({ label: of ? `${d.label}, ${of.label}` : d.label, text: `${d.text || shown(d)}${d.unit ? ` ${d.unit}` : ''}` }); } book.notes = book.notes.slice(-60); keep(); data(); },
    jot() { const q = root.querySelector('[data-free]'); const t = q?.value.trim(); if (!t) return; book.notes.push({ label: 'Note', text: t }); keep(); data(); }
  };
  const onClick = e => {
    if (e.target.closest('[data-key]')) { if (e.detail === 0) { const k = e.target.closest('[data-key]'); doit(press(k).action); } return; } // a key pressed with a finger is handled on the way down
    const t = e.target.closest('[data-do],[data-to],[data-pick],[data-thing],[data-rec],[data-drop],[data-tab]'); if (!t || t.disabled || t === root) return; const d = t.dataset;
    if (d.do) { soundscape.playCrtTick?.(); DO[d.do]?.(); } else if (d.to !== undefined) load(Number(d.to)); else if (d.thing) choose(d.thing); else if (d.rec) record(d.rec); else if (d.drop !== undefined) { book.notes.splice(Number(d.drop), 1); keep(); data(); } else if (d.pick) { pickChoice = d.pick; if (S().kind === 'fault' && phase === 'work') say(); const was = new Map([...root.querySelectorAll('[data-blank]')].map(q => [q.dataset.blank, q.value])); body(); for (const [k, v] of was) { const q = root.querySelector(`[data-blank="${k}"]`); if (q) q.value = v; } } else if (d.tab) { setTab(d.tab); }
  };
  const onDown = e => { const k = e.target.closest?.('[data-key]'); if (k && !k.disabled) { e.preventDefault(); startHold(k); } };
  const onChange = e => { if (e.target.dataset?.row) typed(e.target); if (e.target.dataset?.write !== undefined) { book.text = e.target.value; keep(); } };
  const onKey = e => { if (e.key !== 'Enter') return; if (e.target.dataset?.row) { typed(e.target); } else if (e.target.dataset?.blank) go(); else if (e.target.dataset?.free !== undefined) DO.jot(); };
  const surface = el('view'); const where = e => { const r = surface.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  /** The thing under a finger: the smallest box it is in, nearest the front, with room round small things. */
  function hit(x, y, not = null) {
    let best = null; for (const b of boxes(bench, L, hand)) { if (b.id === not) continue; const [cx, base, k] = view.project(b.x, b.y, b.z); const pad = 7; const w = Math.max(13, b.w * k) + pad; const top = base - b.h * k - pad; if (x < cx - w || x > cx + w || y > base + pad || y < top) continue; const score = b.w * b.h * (b.small ? 0.35 : 1) + Math.abs(x - cx) * 0.4 - b.z * 2; if (!best || score < best.score) best = { id: b.id, score }; } return best?.id || null;
  }
  const pd = e => { if (e.button) return; const [x, y] = where(e); const id = working() ? hit(x, y) : null; drag = { x, y, x0: x, y0: y, id, far: false, pid: e.pointerId }; surface.setPointerCapture?.(e.pointerId); };
  const pm = e => { const [x, y] = where(e); if (!drag) { if (e.pointerType === 'mouse' && working()) surface.style.cursor = hit(x, y) ? 'pointer' : 'default'; return; } if (Math.hypot(x - drag.x0, y - drag.y0) > 9) drag.far = true; if (drag.far) { if (drag.id) { if (hand.held !== drag.id || hand.over) { drop(); hand.held = drag.id; hand.lift = 1; hands(); } const b = hit(x, y, drag.id); hand.point = b ? [b] : []; view.set(bench, { ...hand, point: b && keysFor(bench, drag.id, b).length ? [b] : [], finger: [x, y] }, L); } else eye.push(-(x - drag.x) / eye.scale); } drag.x = x; drag.y = y; };
  const pu = () => { if (!drag) return; const d = drag; drag = null; if (!d.far) { if (d.id) choose(d.id); else if (hand.held && working()) { drop(); after(); wide(); } return; } if (d.id) { const b = hit(d.x, d.y, d.id); if (b) { const k = keysFor(bench, d.id, b); if (k.length) { bring(d.id, b, k); after(); return; } } after(); } };
  root.addEventListener('click', onClick); root.addEventListener('pointerdown', onDown); root.addEventListener('change', onChange); root.addEventListener('keydown', onKey); surface.addEventListener('pointerdown', pd); surface.addEventListener('pointermove', pm); surface.addEventListener('pointerup', pu); surface.addEventListener('pointercancel', pu); window.addEventListener('pointerup', stopHold); window.addEventListener('pointercancel', stopHold); window.addEventListener('blur', stopHold);
  off.push(() => { window.removeEventListener('pointerup', stopHold); window.removeEventListener('pointercancel', stopHold); window.removeEventListener('blur', stopHold); });

  /* ---------------------------------------------------------------- frames */

  /** The part of the glass no panel covers. */
  function fit() {
    const r = surface.getBoundingClientRect(); const W = Math.round(r.width) || window.innerWidth; const H = Math.round(r.height) || window.innerHeight; const at2 = s => { const q = root.querySelector(s); const b = q?.getBoundingClientRect(); return b && b.width > 1 && b.height > 1 ? b : null; };
    const phone = getComputedStyle(root).getPropertyValue('--lab-phone').trim() === '1'; let l = 0; let t = 0; let R = W; let b = H; if (!phone) { const c = at2('.lab-card'); const d = at2('.lab-data'); const h = at2('.lab-hand'); const top = at2('.lab-top'); if (c) l = c.right - r.left + 10; if (d) R = d.left - r.left - 10; if (h) b = h.top - r.top - 8; if (top) t = top.bottom - r.top + 6; }
    const was = eye.W; if (eye.setGlass(W, H, { l, t, w: Math.max(80, R - l), h: Math.max(80, b - t) })) { view?.resize(W, H); if (view) view.dirty = true; if (!hand.held) wide(was <= 1); }
  }
  function tick(dt) {
    if (dead || !view) return; if (eye.step(dt)) view.dirty = true; if (hand.held && hand.lift < 1) { hand.lift = Math.min(1, hand.lift + dt * (eye.calm ? 99 : 3.4)); redraw(); } if (hand.pouring > 0) { hand.pouring -= dt; if (hand.pouring <= 0) { hand.pouring = 0; redraw(); } }
    if (replay) { replay.left -= dt; if (replay.left <= 0) { replay.left = 0.045; replay.step(); } }
  }
  const loop = t => { if (dead) return; const dt = Math.min(0.05, clock ? (t - clock) / 1000 : 0.016); clock = t; tick(dt); if (view instanceof View2D) view.update(dt); raf = requestAnimationFrame(loop); };
  const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (!dead && bench) { fit(); hands(); } }); sized?.observe(surface); for (const q of ['card', 'hand', 'data']) sized?.observe(el(q)); off.push(() => sized?.disconnect());

  const ready = Promise.all([loadEngine(), flat ? null : import('./view3d.js')]).then(([, m]) => {
    if (dead) return null; view = flat ? new View2D(surface, eye) : new m.View3D(eye, { world: ctx.stage.activeWorld, stage: ctx.stage }); const from = Math.max(0, Math.min(STAGES.length - 1, ctx.initialStage || 0)); load(from); fit(); wide(true); raf = requestAnimationFrame(loop); if (!flat) { ctx.stage.setQuestScene(view); return view.ready; } return null;
  });
  // Development only: open a stage for a still, and reach the bench to work it.
  if (typeof window !== 'undefined' && (import.meta.env?.DEV || globalThis.navigator?.webdriver)) { window.__lqStage = n => { if (!dead) load(n - 1); }; window.__lab = { bench: () => bench, hand, eye, view: () => view, choose, doit: a => doit(a), book, stage: () => S(), win: () => win(), /* the lab's own script, worked to its nth act */ play(n, fault = false) { let last = null; setOut(fault); const h = new Hands(bench, LAB, (s, a) => { last = a; }); let k = 0; for (const _ of LAB.run(h, { fault, sample })) { void _; if (++k >= n) break; } bench = h.s; book.rows = h.rows; climb(); drop(); if (last) { hand.held = last.a; hand.over = last.b || null; hand.lift = 1; } after(); steps(); data(); return [k, last]; }, set(b, h = {}) { bench = b; Object.assign(hand, h); after(); } }; }

  return { ready, dispose() { dead = true; stopHold(); cancelAnimationFrame(raf); off.forEach(f => f()); math?.dispose?.(); if (flat) view?.dispose(); container.innerHTML = ''; } };
}

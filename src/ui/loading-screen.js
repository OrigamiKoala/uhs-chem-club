/**
 * loading-screen.js — The plate that covers the screen while a 3D scene is built.
 *
 * WHY IT EXISTS. Building a world, a bench or the Charge Gardens chamber runs on
 * the main thread for anywhere from a fraction of a second to several seconds,
 * and while it runs the page cannot paint or answer a click. Without a cover the
 * player's click looks ignored. So every heavy scene change goes through here:
 *
 *   1. `beginLoading()` puts the plate up synchronously.
 *   2. `afterPaint()` resolves once the browser has actually drawn it. Heavy work
 *      must start only after this, or the plate is never seen.
 *   3. The work runs. Anything it starts that finishes later (a shader compile,
 *      a quest module download) is added with `holdLoading(promise)`.
 *   4. When the last hold ends, the plate stays up until the stage has drawn a
 *      few frames of the new scene: the first frame of a new scene is itself a
 *      stall (textures upload, programs link), and it happens under the plate.
 *
 * What the plate shows is a salt crystal growing (public/loading/crystal.js),
 * drawn in a worker so it keeps moving while the main thread is blocked. The
 * page starts it before this file has arrived (index.html) and it follows the
 * plate by watching for `is-active`, so nothing here has to drive it. Where a
 * worker cannot draw, a bar shows instead; its sweep is a CSS transform
 * animation, which the browser also runs off the main thread.
 *
 * Loadable in plain Node (no DOM): every call is a no-op there.
 */

import { LOADING_FACTS } from './loading-facts.js';
import { onArrival } from '../three/arrivals.js';

const HAS_DOM = typeof document !== 'undefined' && typeof window !== 'undefined';

/** Frames of the new scene to draw under the plate before lifting it. */
const SETTLE_FRAMES = 3;
/** If the 3D loop is not running (3D Off, tab hidden), stop waiting for frames after this many animation ticks. */
const NO_FRAME_TICKS = 12;
/** Once shown, the plate stays at least this long, so a quick change reads as a load rather than a flicker. */
const MIN_VISIBLE_MS = 300;
/** The first plate on a phone held upright asks the player to turn it (index.html `.loading-turn`): long enough to read. */
const MIN_TURN_MS = 2000;
/** Never leave the player stuck behind the plate if something never settles. */
const MAX_VISIBLE_MS = 20000;
/** ... counted from the last thing that arrived, so a slow line is waited for, up to this long in all. */
const MAX_WAIT_MS = 90000;
/** How long each chemistry fun fact stays on screen before rotating to the next. */
const FACT_ROTATE_MS = 10000;

let el = null;
let factEl = null;
let factTimer = null;
let factsActive = false;
let factBag = [];
let lastFactIndex = -1;
let holds = 0;
let shownAt = 0;
let stageFrames = 0;
/** Frames drawn whole: nothing in them was still waiting for its shader (gpu/renderer.js installSmoothDraws). */
let wholeFrames = 0;
let settleRun = 0;
let capTimer = null;
/** Waiting for the plate to lift (afterLoading). */
let lifted = [];

function now() {
  return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
}

function nextFact() {
  if (!LOADING_FACTS.length) return '';
  if (!factBag.length) {
    factBag = LOADING_FACTS.map((_, i) => i);
    for (let i = factBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [factBag[i], factBag[j]] = [factBag[j], factBag[i]];
    }
    if (factBag.length > 1 && factBag[factBag.length - 1] === lastFactIndex) {
      [factBag[0], factBag[factBag.length - 1]] = [factBag[factBag.length - 1], factBag[0]];
    }
  }
  const idx = factBag.pop();
  lastFactIndex = idx;
  return LOADING_FACTS[idx];
}

function getFactEl(p) {
  if (factEl && factEl.isConnected) return factEl;
  factEl = p.querySelector?.('.loading-fact') ?? null;
  if (!factEl && typeof document.createElement === 'function') {
    const host = p.querySelector?.('.loading-plate');
    if (host?.appendChild) {
      factEl = document.createElement('p');
      factEl.className = 'loading-fact';
      factEl.setAttribute('aria-live', 'off');
      host.appendChild(factEl);
    }
  }
  return factEl;
}

function showNextFact(p) {
  const node = getFactEl(p);
  if (node) node.textContent = nextFact();
}

function scheduleNextFact(p) {
  clearTimeout(factTimer);
  factTimer = setTimeout(() => {
    if (!factsActive || !isLoading()) return;
    showNextFact(p);
    scheduleNextFact(p);
  }, FACT_ROTATE_MS);
}

function startFacts(p) {
  if (factsActive) return;
  factsActive = true;
  showNextFact(p);
  scheduleNextFact(p);
}

function stopFacts() {
  factsActive = false;
  clearTimeout(factTimer);
  factTimer = null;
}

function plate() {
  if (!HAS_DOM) return null;
  if (el && el.isConnected) return el;
  el = document.getElementById('loading-screen');
  if (!el) {
    el = document.createElement('div');
    el.id = 'loading-screen';
    el.className = 'loading-screen';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="loading-plate"><span class="loading-label">Loading</span>'
      + '<span class="loading-track" aria-hidden="true"><span class="loading-sweep"></span></span>'
      + '<p class="loading-fact" aria-live="off"></p></div>';
    document.body.appendChild(el);
  }
  return el;
}

/** Is the plate that is up the first one, on a phone held upright? */
function askingToTurn() {
  return Boolean(el?.classList.contains('is-first') && window.matchMedia?.('(pointer: coarse) and (hover: none) and (orientation: portrait)').matches);
}

function show() {
  const p = plate();
  if (!p) return;
  if (!p.classList.contains('is-active')) {
    shownAt = now();
    p.classList.add('is-active');
    p.setAttribute('aria-busy', 'true');
  }
  startFacts(p);
  clearTimeout(capTimer);
  capTimer = setTimeout(forceHide, MAX_VISIBLE_MS);
}

function hide() {
  const p = plate();
  if (!p) return;
  p.classList.remove('is-active');
  stopFacts();
  // Only the first plate carries the rotate picture. Taken off once this one has faded, so it does not change on its way out.
  if (p.classList.contains('is-first')) setTimeout(() => p.classList.remove('is-first'), 400);
  p.removeAttribute('aria-busy');
  clearTimeout(capTimer);
  capTimer = null;
  for (const go of lifted.splice(0)) go();
}

function forceHide() {
  holds = 0;
  settleRun++;
  hide();
}

/** Lift the plate once the stage has drawn the new scene (or is not drawing at all). */
function settle() {
  const run = ++settleRun;
  const startFrames = stageFrames;
  const startWhole = wholeFrames;
  let ticks = 0;
  const tick = () => {
    if (run !== settleRun || holds > 0) return;
    ticks++;
    const drawn = stageFrames - startFrames;
    const ready = wholeFrames - startWhole >= SETTLE_FRAMES || (drawn === 0 && ticks >= NO_FRAME_TICKS);
    if (!ready) { requestAnimationFrame(tick); return; }
    const wait = (askingToTurn() ? MIN_TURN_MS : MIN_VISIBLE_MS) - (now() - shownAt);
    if (wait > 0) {
      setTimeout(() => { if (run === settleRun && holds === 0) hide(); }, wait);
      return;
    }
    hide();
  };
  requestAnimationFrame(tick);
}

/** True while the plate is up. */
export function isLoading() {
  return Boolean(el && el.classList.contains('is-active'));
}

/** True while the plate is up and something it covers is still being done: not yet settling, so nothing waits for a frame to be drawn. */
export function loadingHeld() {
  return holds > 0 && isLoading();
}

/**
 * Put the plate up now. Returns `end()`; call it once when the work it covers
 * has been done. The plate lifts when every open hold has ended.
 */
export function beginLoading() {
  if (!HAS_DOM) return () => {};
  holds++;
  settleRun++;
  show();
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    holds = Math.max(0, holds - 1);
    if (holds === 0) settle();
  };
}

/**
 * Keep the plate up until `promise` settles — but only if it is already up.
 * Work that runs without a plate (a world built during a flight) is not given one.
 */
export function holdLoading(promise) {
  if (!HAS_DOM || !isLoading() || !promise || typeof promise.then !== 'function') return promise;
  const end = beginLoading();
  promise.then(end, end);
  return promise;
}

// While a place's pictures keep coming, the plate is not given up on.
onArrival(() => {
  if (!isLoading() || now() - shownAt > MAX_WAIT_MS) return;
  clearTimeout(capTimer);
  capTimer = setTimeout(forceHide, MAX_VISIBLE_MS);
});

/** Resolves once the plate is down (at once if it is not up). For downloads the screen can do without, so they never slow the ones it needs. */
export function afterLoading() {
  return isLoading() ? new Promise(resolve => lifted.push(resolve)) : Promise.resolve();
}

/** Resolves after the browser has painted what is on screen now (two animation frames + macrotask so queued input flushes). */
export function afterPaint() {
  if (!HAS_DOM) return Promise.resolve();
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0))));
}

/**
 * Put the plate up, wait for it to be drawn, then run `work`. If `work` returns
 * a promise the plate stays up until it settles. Resolves with what `work` returned.
 */
export function runWithLoading(work) {
  const end = beginLoading();
  return afterPaint()
    .then(() => work())
    .then(
      v => { end(); return v; },
      err => { end(); console.error('Loading step failed:', err); return undefined; }
    );
}

/**
 * Called by the stage for every frame it draws. `whole` is false while something in the scene is still waiting for
 * its shader (it is drawn a few frames late rather than stopping the frame): the plate waits for whole frames.
 */
export function noteStageFrame(whole = true) {
  stageFrames++;
  if (whole) wholeFrames++;
}

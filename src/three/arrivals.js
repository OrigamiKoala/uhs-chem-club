/**
 * arrivals.js — what a place is still waiting for, and how much of it is in hand at once.
 *
 * WHY. A world used to be shown when its shapes and shaders were built, while its photographs were still on their way: the player landed on
 * bare stand-ins and watched bark, ground and leaves turn sharp. Now everything a place asks for from the network is counted here, and whoever
 * shows the place (the loading plate, the flight) waits for `allArrived()`.
 *
 * NOT ALL AT ONCE. A world is up to a hundred and fifty pictures. Decoded, a 2048 picture is 16 MB; asked for together they stood in memory
 * together, which is what closed the tab on a phone. So only a few are decoded at a time (`DECODES`), and while two worlds would stand in memory
 * (a flight from one to another, until the first is out of sight) none are: `holdDecodes()`. What has been downloaded waits compressed.
 *
 * Loadable in plain Node: nothing here touches the page.
 */

let waiting = 0;
let lastArrival = 0;
let waiters = [];
const listeners = new Set();
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Nothing has come for this long: whoever waits stops waiting, and what is missing keeps its stand-in. */
const PATIENCE_MS = 15000;

function settle() {
  if (waiting > 0) return;
  // What arrives often asks for more (a list, then what it lists), so quiet has to last a moment.
  setTimeout(() => { if (waiting === 0) for (const go of waiters.splice(0)) go(); }, 30);
}

const coming = new Map();   // promise -> what it is
/** What is still to come, by name. */
export const outstanding = () => [...coming.values()];

/** Count `promise` among what is still to come; `what` names it, should it never come. Returns it. */
export function expect(promise, what = 'something') {
  if (!promise || typeof promise.then !== 'function') return promise;
  waiting++;
  lastArrival = now();
  coming.set(promise, what);
  const came = () => { waiting--; coming.delete(promise); lastArrival = now(); for (const fn of listeners) fn(); settle(); };
  promise.then(came, came);
  return promise;
}

/** Something is still being done for what is to come (a shader was built): whoever waits goes on waiting. */
export function stillAtIt() { lastArrival = now(); for (const fn of listeners) fn(); }

/** How many things are still to come. */
export const expected = () => waiting;

/** Called each time something arrives (the loading plate: work is still being done). */
export function onArrival(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** Resolves when nothing is still to come, or nothing has come for `patience` ms. */
export function allArrived(patience = PATIENCE_MS) {
  if (waiting === 0) return Promise.resolve();
  return new Promise(resolve => {
    let over = false;
    const done = () => { if (!over) { over = true; clearInterval(watch); resolve(); } };
    const watch = setInterval(() => { if (!held && now() - lastArrival > patience) { console.warn('Not waited for any longer:', outstanding().slice(0, 6).join(', ')); done(); } }, 500);
    waiters.push(done);
  });
}

/* ------------------------------------------------------------------ decoding, a few at a time */

let DECODES = 6;
/** A phone decodes fewer at once (stage.js). */
export function setDecodes(n) { DECODES = Math.max(1, n); }

let held = 0, decoding = 0;
const queue = [];
function pump() {
  while (queue.length && decoding < DECODES) {
    const i = held ? queue.findIndex(q => q.early) : 0;
    if (i < 0) return;
    const { work, resolve, reject } = queue.splice(i, 1)[0];
    decoding++;
    Promise.resolve().then(work).then(resolve, reject).finally(() => { decoding--; pump(); });
  }
}
/** Run `work` (a decode) when its turn comes. `early`: a world cannot be built without it, so it is never held. */
export function decodeInTurn(work, early = false) {
  return new Promise((resolve, reject) => { queue.push({ work, resolve, reject, early }); pump(); });
}
/** Keep decoded pictures from piling up until `release()` is called. */
export function holdDecodes() {
  held++;
  let open = false;
  return () => { if (open) return; open = true; held--; lastArrival = now(); pump(); };
}

/** Is a world's code and what it is built from being brought in now? Pictures asked for meanwhile are `early`. */
let preparing = 0;
export const isPreparing = () => preparing > 0;
export function whilePreparing(promise) {
  preparing++;
  const end = () => { preparing--; };
  promise.then(end, end);
  return promise;
}

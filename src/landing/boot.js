/**
 * boot.js — puts the landing page up. It is written into index.html itself, with the picture's code beside it (build/landing-inline.mjs),
 * so the page is there and moving before the game's own files have arrived.
 *
 * It owns what belongs to the page: the canvas behind it, the scroll that runs the journey, the pointer that moves the stars, and where the
 * tagline and keys go meanwhile. The picture is drawn in a worker, or here where a browser cannot do that. With no WebGL 2 the page is the
 * name, the tagline and the keys over a still sky, and does not scroll.
 *
 * The app reaches it through `window.__sky` (src/ui/landing-sky.js).
 */
import { LAST, journeyAt, follow } from './pace.js';

const root = document.documentElement;
const kept = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const still = () => calm.matches || kept('avalon_motion_pref') === 'true';
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let canvas = null, tell = null, worker = null, mode = null, page = null, p = 0, last = 0, frame = 0, drawn;
let ready; const whenDrawn = new Promise(r => { ready = r; });

/** The canvas and whatever draws on it. */
function light() {
  if (canvas || root.classList.contains('no-sky')) return;
  const tag = document.getElementById('journey-src'); if (!tag) { dark(); return; }
  canvas = document.createElement('canvas'); canvas.id = 'sky'; canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);
  const o = { type: 'init', small: Math.min(screen.width, screen.height) < 600, still: still(), ...glass(), ...clock() };
  const heard = m => { if (m === 'drawn') { root.classList.add('sky-drawn'); drawn = true; ready(); } else dark(); };
  const here = () => { try { const go = new Function(`${tag.textContent};return JOURNEY.start`)(); tell = go(canvas, o, heard); tell({ ...o, type: 'size' }); tell({ ...o, type: 'to' }); } catch (e) { console.warn('landing picture:', e); dark(); } };
  if (!window.Worker || !canvas.transferControlToOffscreen) { here(); return; }
  try {
    const url = URL.createObjectURL(new Blob([tag.textContent], { type: 'text/javascript' }));
    worker = new Worker(url); setTimeout(() => URL.revokeObjectURL(url), 5000);
    worker.onmessage = e => heard(e.data); worker.onerror = e => { console.warn('landing picture:', e.message); dark(); };
    const off = canvas.transferControlToOffscreen();
    worker.postMessage({ ...o, canvas: off }, [off]);
    tell = m => worker?.postMessage(m);
  } catch (e) { dark(); }
}
/** Nothing can draw: the page is its words over a still sky. */
function dark() { root.classList.add('no-sky'); ready(); put(); lay(); }
function put() {
  if (worker) worker.terminate(); else tell?.({ type: 'end' });
  worker = tell = null; canvas?.remove(); canvas = null; drawn = false; root.classList.remove('sky-drawn');
}

/* ---- the page over it */

const $ = q => page?.querySelector(q);
let keys = [];

/** The canvas's size and where the name goes on it, read from the heading that holds its place. */
function glass() {
  const h = $('.landing-wordmark'), w = canvas?.clientWidth || window.innerWidth, H = canvas?.clientHeight || window.innerHeight;
  let word = null;
  if (h) { const r = h.getBoundingClientRect(), s = getComputedStyle(h), em = parseFloat(s.fontSize); word = { x: w / 2, y: r.top + r.height / 2, em, gap: Math.round(parseFloat(s.letterSpacing) / em * 100) / 100 || 0 }; }
  const g = $('.landing-tagline')?.getBoundingClientRect(), moved = g ? new DOMMatrix(getComputedStyle($('.landing-tagline')).transform).f : 0;
  return { w, h: H, dpr: window.devicePixelRatio || 1, word, tag: g && { x: g.left + g.width / 2, y: g.top + g.height / 2 - moved, w: g.width, h: g.height } };
}
/** Read where everything rests, then set it for the present moment. */
function lay() {
  const box = $('.landing-actions');
  if (box) {
    for (const k of box.children) k.style.cssText = '';
    box.style.cssText = '';
    const b = box.getBoundingClientRect();
    keys = root.classList.contains('no-sky') ? [] : [...box.children].map(el => { const r = el.getBoundingClientRect(); return { el, x: r.left, y: r.top, w: r.width, h: r.height, f: parseFloat(getComputedStyle(el).fontSize) }; });
    if (keys.length) { box.style.width = `${b.width}px`; box.style.height = `${b.height}px`; }
  }
  tell?.({ type: 'size', ...glass() });
  show();
}
/** The keys go to the corner while the ship flies, and come back at the end. */
function show() {
  const end = ramp(5.72, 6, p), away = ramp(.1, .52, p) * (1 - ramp(5.45, 5.9, p)), narrow = window.innerWidth < 520;
  const tag = $('.landing-tagline'), cue = $('.landing-cue');
  if (tag) { const o = Math.max(1 - ramp(.03, .26, p), end); tag.style.opacity = o; tag.style.transform = o < 1 ? `translateY(${(1 - o) * (p > 3 ? 14 : -14)}px)` : ''; }
  if (cue) cue.style.opacity = 1 - ramp(.01, .12, p);
  let x = narrow ? 12 : 20;
  for (const k of keys) {
    if (!away) { k.el.style.cssText = ''; k.el.style.position = 'absolute'; Object.assign(k.el.style, { left: `${k.x}px`, top: `${k.y}px`, width: `${k.w}px`, height: `${k.h}px` }); continue; }
    const W = narrow ? 92 : 116, H = narrow ? 40 : 38, m = (a, b) => a + (b - a) * away;
    k.el.style.cssText = `position:absolute;left:${m(k.x, x)}px;top:${m(k.y, narrow ? 12 : 15)}px;width:${m(k.w, W)}px;height:${m(k.h, H)}px;font-size:${m(k.f, narrow ? 12 : 12.8)}px;padding:0`;
    x += W + 8;
  }
}

/** How far down the page has been scrolled, in scenes. */
function clock() {
  if (mode !== 'journey') return { p: 0, words: 0 };
  const run = (page?.offsetHeight ?? 0) - window.innerHeight;
  return { p: run > 10 ? journeyAt(window.scrollY / run * LAST) : 0, words: 1 };
}
function scrolled() {
  const c = clock(); tell?.({ type: 'to', ...c });
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
}
function step(now) {
  frame = 0; const to = clock().p, dt = Math.min(.05, (now - last) / 1000); last = now;
  p = still() ? Math.round(to) : follow(p, to, dt); show();
  if (Math.abs(p - to) > 1e-4 && !still()) frame = requestAnimationFrame(step);
}

let sized = 0;
window.addEventListener('scroll', () => { if (mode === 'journey') scrolled(); }, { passive: true });
window.addEventListener('resize', () => { if (mode) { cancelAnimationFrame(sized); sized = requestAnimationFrame(() => { lay(); scrolled(); }); } });
window.addEventListener('pointermove', e => { if (tell) tell({ type: 'stir', x: e.clientX / window.innerWidth, y: e.clientY / (canvas?.clientHeight || window.innerHeight) }); }, { passive: true });
window.addEventListener('pointerdown', e => { if (tell) tell({ type: 'stir', x: e.clientX / window.innerWidth, y: e.clientY / (canvas?.clientHeight || window.innerHeight), jump: true }); }, { passive: true });
window.addEventListener('touchmove', e => { const t = e.touches[0]; if (tell && t) tell({ type: 'stir', x: t.clientX / window.innerWidth, y: t.clientY / (canvas?.clientHeight || window.innerHeight) }); }, { passive: true });
for (const t of ['touchend', 'touchcancel']) window.addEventListener(t, e => { if (!e.touches.length) tell?.({ type: 'leave' }); }, { passive: true });
root.addEventListener('mouseleave', () => tell?.({ type: 'leave' }));
document.addEventListener('visibilitychange', () => tell?.({ type: 'run', on: !document.hidden }));
calm.addEventListener?.('change', () => tell?.({ type: 'still', still: still() }));

window.__sky = {
  /** 'journey' for the landing page, 'sky' for the pages that only stand in front of it, null for everything else. */
  show(next) {
    const at = document.querySelector('.m-landing'), same = next === mode && at === page;
    mode = next; page = next === 'journey' ? at : null;
    document.body.classList.toggle('has-landing-sky', Boolean(next));
    if (!next) { put(); return; }
    if (!canvas) light();
    if (same) return;
    p = clock().p; lay(); scrolled();
  },
  /** Settles once the sky has been drawn, or will not be. */
  drawn: () => (drawn ? Promise.resolve() : whenDrawn)
};

if (root.classList.contains('sky-on')) window.__sky.show(root.classList.contains('sky-first') ? 'journey' : 'sky');
if (root.classList.contains('sky-first')) document.addEventListener('click', e => {
  // A key pressed before the game's files are here: say so, instead of seeming to ignore it.
  if (!root.classList.contains('app-in') && e.target.closest?.('.landing-btn')) document.getElementById('loading-screen')?.classList.add('is-active');
});

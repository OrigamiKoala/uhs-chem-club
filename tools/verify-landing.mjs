#!/usr/bin/env node
/**
 * verify-landing.mjs — the landing video comes first, and never holds up the page.
 *
 * It is megabytes long. It was once put up with the page, then fetched whole after the loading plate had lifted, so on an ordinary
 * line the homepage stood still for seconds. This plays src/ui/landing-reel.js against a stand-in page and fails unless:
 *   1. index.html asks for the video and its first frame before any of the app's own files, and only where they are shown;
 *   2. the first frame is up at once and the video that index.html began is the one put on the page, playing, while it still arrives;
 *   3. nothing holds the plate for it, and it shows only once it is drawing;
 *   4. what the page can do without waits for it, but never for good;
 *   5. going between the pages that share it neither restarts it nor fetches it twice, and leaving drops the download;
 *   6. a failed download, a refused play() or reduced motion leaves the picture up;
 *   7. the file can be played from its start (its index comes before its pictures), and has a scene from every world.
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, f), 'utf8');
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };

/* ---- a stand-in page */
const wait = globalThis.setTimeout;
const breathe = () => new Promise(r => wait(r, 5));
let clock = 0, rafQ = [], timers = [];
globalThis.requestAnimationFrame = fn => rafQ.push(fn);
globalThis.setTimeout = (fn, ms = 0) => { timers.push({ fn, at: clock + ms }); return timers.length; };
globalThis.clearTimeout = () => {};
Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
class El {
  constructor(tag) { this.tag = tag; this.kids = []; this.set = new Set(); this.isConnected = true; this.paused = true; this.plays = 0; }
  get classList() { const s = this.set; return { add: c => s.add(c), remove: c => s.delete(c), contains: c => s.has(c), toggle: (c, on) => (on ? s.add(c) : s.delete(c)) }; }
  set className(v) { this.set = new Set(v.split(' ')); }
  get firstChild() { return this.kids[0] ?? null; }
  appendChild(k) { this.kids.push(k); k.parent = this; }
  insertBefore(k, ref) { this.kids.splice(Math.max(0, this.kids.indexOf(ref)), 0, k); k.parent = this; }
  remove() { this.parent?.kids.splice(this.parent.kids.indexOf(this), 1); }
  setAttribute() {} removeAttribute(k) { if (k === 'src') this.src = undefined; } querySelector() { return null; }
  addEventListener(type, fn) { (this.on ??= {})[type] = fn; }
  load() { this.loads = (this.loads ?? 0) + 1; }
  requestVideoFrameCallback(fn) { this.drawn = fn; }
  play() { this.plays++; if (refuse) return Promise.reject(new Error('refused')); this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
let refuse = false, motion = false;
const made = [];
const plate = new El('div'), body = new El('body');
globalThis.window = { matchMedia: () => ({ matches: motion }), addEventListener() {} };
globalThis.document = { body, createElement: t => { const e = new El(t); if (t === 'video') made.push(e); return e; }, getElementById: () => plate, addEventListener() {} };
globalThis.fetch = url => { fails.push(`the backdrop fetched ${url} itself: a fetched video cannot play until all of it is here.`); return new Promise(() => {}); };
console.warn = () => {};

const L = await import('../src/ui/loading-screen.js');
const { syncLandingReel, reelMoving } = await import('../src/ui/landing-reel.js');
const tick = async (n = 60) => {
  for (let i = 0; i < n; i++) { clock += 16; const q = rafQ; rafQ = []; q.forEach(f => f()); const t = timers; timers = []; for (const x of t) (x.at <= clock ? x.fn() : timers.push(x)); }
  await breathe();
};
const reel = () => body.kids.find(k => k.id === 'landing-backdrop');
const video = () => reel()?.kids.find(k => k.tag === 'video');
const still = () => reel()?.kids.find(k => k.tag === 'img');
const VIDEO = '/art/landing-reel.mp4';
/** Has it settled? */
const watch = p => { const w = { done: false }; p.then(() => { w.done = true; }); return w; };

/* ---- what index.html begins, run as the browser would run it */
const html = read('index.html');
const early = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m => m[1].includes('landing-reel.mp4'));
check(early, 'index.html must ask for the landing video itself: from the app it would wait for the app to arrive.');
check(early && early.index < html.search(/<link[^>]*(?:rel="stylesheet"|fonts\.g)/) && early.index < html.search(/<script type="module"/), 'index.html must ask for the landing video before its stylesheets, fonts and scripts.');
function open(hash, { token = null, still = false, saveData = false } = {}) {
  const got = { video: null, picture: null };
  const win = { location: { hash }, matchMedia: () => ({ matches: false }) };
  const doc = { createElement: t => new El(t), head: { appendChild: l => { got.picture = l.href; } } };
  const store = { getItem: k => (k === 'avalon_session_token' ? token : k === 'avalon_motion_pref' ? String(still) : null) };
  new Function('window', 'document', 'localStorage', 'navigator', early?.[1] ?? '')(win, doc, store, { connection: { saveData } });
  got.video = win.__landingVideo ?? null;
  return got;
}
for (const h of ['', '#', '#/', '#/landing', '#/login', '#/register', '#/login?next=1']) {
  const g = open(h);
  check(g.video?.src === VIDEO && g.video.preload === 'metadata' && g.video.muted && g.video.playsInline && g.picture, `index.html must ask for the opening of the video (preload metadata: all of it slows the app's own files) and its first frame at "${h}".`);
}
for (const [h, o, why] of [['#/learn', {}, 'a page without the backdrop'], ['#/loginx', {}, 'a page without the backdrop'], ['#/', { token: 't' }, 'someone signed in, who goes straight aboard'], ['#/', { still: true }, 'someone who asked for less motion'], ['#/', { saveData: true }, 'someone saving data']]) check(!open(h, o).video, `index.html fetches the landing video for ${why}.`);
check(open('#/landing', { token: 't' }).video, 'the landing page shows the video to someone signed in too.');

/* ---- a slow first visit */
const end = L.beginLoading();
window.__landingVideo = open('#/').video;
const begun = window.__landingVideo;
const spare = watch(reelMoving());
await tick(5);
check(!spare.done, 'what the page can do without must wait for the video from the start.');
syncLandingReel(true);
const v = video();
check(/landing-reel\.jpg$/.test(still()?.src ?? ''), 'the first frame must be up as soon as the page is.');
check(v && v === begun && made.length === 0, 'the video index.html began must be the one put on the page: another would fetch it twice.');
check(v?.plays === 1 && v.preload === 'auto' && v.muted && v.loop && v.playsInline, 'the video must play as soon as it is on the page, muted, looping and in place, without waiting for all of it.');
check(v && !v.set.has('is-playing'), 'the video must stay clear until it has drawn a frame, or the backdrop blinks.');
syncLandingReel(true); // to sign-in, with the plate still up
end();
await tick();
check(!L.isLoading(), 'the loading plate waits for the landing video.');
check(!spare.done, 'what the page can do without must wait until the video is moving.');
v?.drawn?.();
await tick(1);
check(v?.set.has('is-playing'), 'the video must come in once it is drawing.');
check(spare.done, 'once the video is moving the rest must be asked for.');
check(still(), 'the picture must stay under the video.');
syncLandingReel(true);
check(video() === v && v?.plays === 1, 'going between these pages must not restart the video.');
syncLandingReel(false);
check(!reel() && v?.paused && v.src === undefined && v.loads === 1, 'leaving must take the backdrop down, stop the video and drop its download.');

/* ---- coming back, a broken line, a refusal, a line too slow, reduced motion */
const fresh = async () => { made.length = 0; syncLandingReel(true); await tick(5); };
await fresh();
check(made.length === 1 && video()?.src === VIDEO && video().plays === 1, 'coming back to these pages must bring the video again.');
video()?.on?.error?.();
check(still() && !video(), 'a failed download must leave the picture up.');
syncLandingReel(true);
check(made.length === 2 && video(), 'after a failed download the next of these pages must try again.');
const slow = watch(reelMoving());
await tick(700);
check(slow.done, 'a video that never moves must not hold the rest for good.');
syncLandingReel(false);
refuse = true;
await fresh();
check(still() && !video()?.set.has('is-playing'), 'if the browser will not play it, the picture must show.');
syncLandingReel(false);
refuse = false; motion = true;
await fresh();
check(still() && made.length === 0, 'with reduced motion only the picture is fetched.');
const none = watch(reelMoving());
await tick(1);
check(none.done, 'where there is no video nothing may wait for it.');
syncLandingReel(false);
window.__landingVideo = begun; begun.src = VIDEO;
syncLandingReel(false);
check(!window.__landingVideo && begun.src === undefined, 'a first page without the backdrop must drop the video index.html began.');

/* ---- the files, and where else they are named */
const poster = join(root, 'public/art/landing-reel.jpg');
check(existsSync(poster) && statSync(poster).size < 150e3, 'public/art/landing-reel.jpg must exist and stay under 150 KB: it is what the page opens on.');
const film = join(root, 'public/art/landing-reel.mp4');
check(existsSync(film), 'public/art/landing-reel.mp4 is missing.');
if (existsSync(film)) {
  const b = readFileSync(film);
  check(b.indexOf('moov') > 0 && b.indexOf('moov') < b.indexOf('mdat'), 'landing-reel.mp4 has its index at its end, so none of it plays until all of it is here: make it with -movflags +faststart.');
}
// Seven worlds were once missing from it.
const reelScript = read('tools/landing-media/make-reel.mjs');
const unseen = Object.keys(JSON.parse(read('src/ui/cutscene/films.json')).films).filter(f => f.startsWith('unit') && !reelScript.includes(`film: '${f}'`));
check(!unseen.length, `tools/landing-media/make-reel.mjs has no scene from ${unseen.join(', ')}: the landing video shows every world.`);
check(/reelMoving\(\)\.then\(\(\) => \{\s*for \(const f of \[[^\]]*JetBrains Mono/.test(read('src/main.js')), 'src/main.js: the faces for the benches\' canvases must wait for the landing video.');
const css = read('src/styles/main.css');
check(/\.landing-reel-video\s*\{[^}]*opacity:\s*0;[^}]*transition:\s*opacity/.test(css) && /\.landing-reel-video\.is-playing\s*\{[^}]*opacity:\s*1/.test(css), 'src/styles/main.css: the video must fade in over its first frame.');

if (fails.length) {
  console.error(`verify-landing: ${fails.length} problem(s)`);
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log('verify-landing: OK (video asked for first, played while it arrives, its first frame up until then, dropped on leaving)');
process.exit(0);

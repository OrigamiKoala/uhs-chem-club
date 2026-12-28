#!/usr/bin/env node
/**
 * verify-landing.mjs — the landing video never holds up the page.
 *
 * It is megabytes long. It used to be a <video autoplay> put up with the page, so on a slow line it took bandwidth from the app's own
 * files while the loading plate was up. This plays src/ui/landing-reel.js against a stand-in page and fails unless:
 *   1. the first frame is up at once, and no video is asked for while the loading plate is up;
 *   2. nothing holds the plate for it;
 *   3. it plays only when all of it has arrived, and shows only once it is drawing;
 *   4. going between the pages that share it neither restarts it nor fetches it twice, and leaving drops the download;
 *   5. a failed download, a refused play() or reduced motion leaves the picture up;
 *   6. the video has a scene from every world.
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
  setAttribute() {} removeAttribute() {} querySelector() { return null; } addEventListener() {}
  requestVideoFrameCallback(fn) { this.drawn = fn; }
  play() { this.plays++; if (refuse) return Promise.reject(new Error('refused')); this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
let refuse = false, asked = [], motion = false;
const plate = new El('div'), body = new El('body');
globalThis.window = { matchMedia: () => ({ matches: motion }), addEventListener() {} };
globalThis.document = { body, createElement: t => new El(t), getElementById: () => plate, addEventListener() {} };
const live = new Set();
URL.createObjectURL = () => { const u = `blob:${Math.random()}`; live.add(u); return u; };
URL.revokeObjectURL = u => live.delete(u);
globalThis.fetch = (url, opt = {}) => new Promise((resolve, reject) => {
  const a = { url, opt, aborted: false };
  a.arrive = () => resolve({ ok: true, blob: async () => ({}) });
  a.break = () => reject(new Error('network'));
  opt.signal?.addEventListener('abort', () => { a.aborted = true; reject(Object.assign(new Error('stopped'), { name: 'AbortError' })); });
  asked.push(a);
});
console.warn = () => {};

const L = await import('../src/ui/loading-screen.js');
const { syncLandingReel } = await import('../src/ui/landing-reel.js');
const tick = async (n = 60) => {
  for (let i = 0; i < n; i++) { clock += 16; const q = rafQ; rafQ = []; q.forEach(f => f()); const t = timers; timers = []; for (const x of t) (x.at <= clock ? x.fn() : timers.push(x)); }
  await breathe();
};
const reel = () => body.kids.find(k => k.id === 'landing-backdrop');
const video = () => reel()?.kids.find(k => k.tag === 'video');
const still = () => reel()?.kids.find(k => k.tag === 'img');
const videos = () => asked.filter(a => /\.mp4$/.test(a.url));

/* ---- a slow first visit */
const end = L.beginLoading();
syncLandingReel(true);
check(/landing-reel\.jpg$/.test(still()?.src ?? ''), 'the first frame must be up as soon as the page is.');
check(!video(), 'no <video> may be on the page before the video has arrived.');
syncLandingReel(true); // to sign-in, with the plate still up
await tick();
check(videos().length === 0, 'the video is asked for while the loading plate is up: it slows the files the page needs.');
end();
await tick();
check(!L.isLoading(), 'the loading plate waits for the landing video.');
check(videos().length === 1, `the video must be asked for once when the plate lifts (asked ${videos().length} times).`);
check(videos()[0]?.opt.priority === 'low', 'the video must be fetched at low priority.');
syncLandingReel(true);
await tick();
check(videos().length === 1 && !video(), 'while it is still arriving the picture stays, and a move between these pages must not fetch it again.');
videos()[0]?.arrive();
await tick();
const v = video();
check(v?.plays === 1 && v.muted && v.loop && v.playsInline, 'once arrived the video must play, muted, looping and in place.');
check(v && !v.set.has('is-playing'), 'the video must stay clear until it has drawn a frame, or the backdrop blinks.');
v?.drawn?.();
check(v?.set.has('is-playing'), 'the video must come in once it is drawing.');
check(still(), 'the picture must stay under the video.');
syncLandingReel(true);
check(video() === v && v?.plays === 1, 'going between these pages must not restart the video.');
syncLandingReel(false);
check(!reel() && v?.paused && live.size === 0, 'leaving must take the backdrop down, stop the video and let its memory go.');

/* ---- leaving part-way, a broken line, a refusal, reduced motion */
const fresh = async () => { asked = []; syncLandingReel(true); await tick(); };
await fresh();
syncLandingReel(false);
await tick();
check(videos()[0]?.aborted && !reel(), 'leaving part-way must drop the download.');
await fresh();
videos()[0]?.break();
await tick();
check(still() && !video(), 'a failed download must leave the picture up.');
syncLandingReel(true);
await tick();
check(videos().length === 2, 'after a failed download the next of these pages must try again.');
syncLandingReel(false);
refuse = true;
await fresh();
videos()[0]?.arrive();
await tick();
check(still() && !video()?.set.has('is-playing'), 'if the browser will not play it, the picture must show.');
syncLandingReel(false);
refuse = false; motion = true;
await fresh();
check(still() && videos().length === 0, 'with reduced motion only the picture is fetched.');
syncLandingReel(false);

/* ---- the files, and where else they are named */
const poster = join(root, 'public/art/landing-reel.jpg');
check(existsSync(poster) && statSync(poster).size < 150e3, 'public/art/landing-reel.jpg must exist and stay under 150 KB: it is what the page opens on.');
check(existsSync(join(root, 'public/art/landing-reel.mp4')), 'public/art/landing-reel.mp4 is missing.');
// Seven worlds were once missing from it.
const reelScript = read('tools/landing-media/make-reel.mjs');
const unseen = Object.keys(JSON.parse(read('src/ui/cutscene/films.json')).films).filter(f => f.startsWith('unit') && !reelScript.includes(`film: '${f}'`));
check(!unseen.length, `tools/landing-media/make-reel.mjs has no scene from ${unseen.join(', ')}: the landing video shows every world.`);
const html = read('index.html');
check(!/landing-reel\.mp4/.test(html), 'index.html must not ask for the video.');
check(/preload[\s\S]{0,80}landing-reel\.jpg/.test(html), 'index.html must ask for the first frame early.');
const css = read('src/styles/main.css');
check(/\.landing-reel-video\s*\{[^}]*opacity:\s*0;[^}]*transition:\s*opacity/.test(css) && /\.landing-reel-video\.is-playing\s*\{[^}]*opacity:\s*1/.test(css), 'src/styles/main.css: the video must fade in over its first frame.');

if (fails.length) {
  console.error(`verify-landing: ${fails.length} problem(s)`);
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log('verify-landing: OK (first frame at once, video after the plate and only when whole, dropped on leaving)');
process.exit(0);

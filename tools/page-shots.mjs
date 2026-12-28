#!/usr/bin/env node
/**
 * page-shots.mjs — screenshot every page that is not a Learn bench, and measure what is out of place on it.
 *
 * Needs the dev server on :3013 (`avalon-nohmr` in .claude/launch.json; BASE to change). Signs in as a local guest, opens each page,
 * writes `<out>/<page>-<mode>-<view>.png` (a page that scrolls also gets `-b`, `-c`... further down), and prints each defect it
 * can measure: text cut off by its box, two pieces of text or two keys on top of each other, and anything past the edge of the glass.
 *
 *   node tools/page-shots.mjs <outdir>                       every page, 3D On and Off, laptop and both phone holds
 *   node tools/page-shots.mjs <outdir> bridge settings       these pages
 *
 * MODES=on,off  VIEWS=desktop,upright,sideways,small,wide pick a part. SHOTS=0 measures only. DEPTH=8 goes further down long pages (3 screens by default).
 * DETECT=1 also runs the Impeccable checker on each page as it is drawn (contrast, tiny text, cramped padding and other rules that
 * cannot be read from the source) and writes its findings to `<out>/detect.json`.
 * One run is one browser. To go faster, run up to three at once with a different VIEWS or MODES and a different CDP port each.
 * Exits 1 when anything was found.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import os, { setPriority } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';

/** Pages the checker was asked for and could not read: a clean count means nothing for them. */
let unchecked = 0;
try { setPriority(10); } catch (e) { /* not permitted */ }

const args = process.argv.slice(2);
const out = args.shift();
if (!out) { console.error('usage: node tools/page-shots.mjs <outdir> [page ...]'); process.exit(1); }
const BASE = (process.env.BASE || 'http://localhost:3013/').replace(/\/?$/, '/');
const SIZES = { desktop: [1440, 900], wide: [1920, 1080], upright: [390, 844], sideways: [844, 390], small: [667, 375] };
const views = (process.env.VIEWS || 'desktop,upright,sideways').split(',');
const modes = (process.env.MODES || 'on,off').split(',');
const DETECT = process.env.DETECT === '1';
const DEPTH = Number(process.env.DEPTH || 3);
const SHOTS = process.env.SHOTS !== '0';
const PORT = Number(process.env.CDP || 9333);
const DETECTOR = path.join(os.homedir(), '.claude/skills/impeccable/scripts/impeccable');

/** name: [route, signed in?, keys to press in order once it is drawn (selectors; a name in quotes is the words on a key)] */
export const PAGES = {
  landing: ['/', false], register: ['/register', false], login: ['/login', false], 'not-found': ['/no-such-page', false],
  onboarding: ['/onboarding', true], bridge: ['/bridge', true], starmap: ['/starmap', true], contracts: ['/contracts', true],
  casefile: ['/casefile', true], prologue: ['/casefile', true, ['"Prologue"']], inbox: ['/inbox', true], learn: ['/learn', true],
  briefing: ['/learn/unit09', true], world: ['/learn/unit09', true, ['.cutscene-close']],
  'world-quests': ['/learn/unit09', true, ['.cutscene-close', '#learn-sites-trigger']],
  'world-worked': ['/learn/unit09', true, ['.cutscene-close', '#learn-sites-trigger', '[data-learn-tab="worked"]']],
  drills: ['/drills', true], practice: ['/drills/unit09', true], 'drill-question': ['/drills', true, ['[data-start="run"]']],
  'drill-answer': ['/drills', true, ['[data-start="run"]', '.drill-opt']], calculator: ['/drills', true, ['[data-start="run"]', '#drill-calc-btn']],
  worked: ['/drills', true, ['[data-worked]']], cargo: ['/cargo', true], quarters: ['/quarters', true],
  manual: ['/quarters', true, ['#btn-open-field-manual, #btn-open-field-manual-sub, #btn-open-field-manual-t4']],
  settings: ['/settings', true], tour: ['/bridge', true, ['@tour']], info: ['/info', true], demo: ['/demo', false], admin: ['/admin', true]
};
const names = args.length ? args : Object.keys(PAGES);
for (const n of names) if (!PAGES[n]) { console.error(`no page "${n}". Pages: ${Object.keys(PAGES).join(', ')}`); process.exit(1); }

/** Runs in the page: text cut off, text or keys on top of each other, anything off the glass. */
function measure(scrolled) {
  const found = []; const W = innerWidth; const H = innerHeight;
  const label = e => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} "${(e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 36)}"`;
  const shown = e => e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest('[aria-hidden="true"], .loading-screen, .katex-mathml, .sr-only, .visually-hidden, svg');
  /** The part of a box that its scrolling and clipping parents let through. */
  const clip = (r, e) => {
    const b = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const q = p.getBoundingClientRect();
      if (s.overflowX !== 'visible') { b.l = Math.max(b.l, q.left); b.r = Math.min(b.r, q.right); }
      if (s.overflowY !== 'visible') { b.t = Math.max(b.t, q.top); b.b = Math.min(b.b, q.bottom); }
      if (s.position === 'fixed') break;
    }
    return b.r - b.l > 2 && b.b - b.t > 2 ? b : null;
  };
  const texts = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const e = n.parentElement; if (!n.data.trim() || !e || /^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(e.tagName) || !shown(e)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.height < 2) continue;
      // Trim the empty space above and below the letters.
      const pad = Math.max(0, (r.height - parseFloat(getComputedStyle(e).fontSize) * 0.8) / 2);
      const b = clip({ left: r.left, right: r.right, top: r.top + pad, bottom: r.bottom - pad }, e);
      if (b) texts.push({ e, ...b });
      if (r.right > W + 2 && r.left < W && r.top < H && r.bottom > 0 && !e.closest('.lq-tstrip')) { const q = clip(r, e); if (q && q.r > W + 2) found.push(['off the glass', label(e)]); }
    }
    const s = getComputedStyle(e);
    if (s.overflowX !== 'visible' && s.overflowX !== 'auto' && s.overflowX !== 'scroll' && e.scrollWidth > e.clientWidth + 2 && e.clientWidth) found.push(['text cut off', label(e)]);
    else if (s.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 4 && e.clientHeight) found.push(['text cut off', label(e)]);
  }
  /** The bar that stays put while the page scrolls, if this is in one. */
  const pinned = e => { for (let p = e; p && p !== document.body; p = p.parentElement) if (p.matches('.hud') || getComputedStyle(p).position === 'sticky') return p; return null; };
  const over = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 3 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 3;
  // Only what can be seen: the thing on top at its own middle.
  const top = x => { const h = document.elementFromPoint((x.l + x.r) / 2, (x.t + x.b) / 2); return h && (h === x.e || x.e.contains(h) || h.contains(x.e)); };
  const seen = texts.filter(top);
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
    const a = seen[i]; const b = seen[j];
    if (a.e === b.e || a.e.closest('.katex') && b.e.closest('.katex')) continue;
    if (scrolled && pinned(a.e) !== pinned(b.e)) continue; // the page slides under a pinned bar
    if (over(a, b)) found.push(['text on text', `${label(a.e)} / ${label(b.e)}`]);
  }
  const keys = [...document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')].filter(shown)
    // A link that wraps is one box per line; the show/hide key inside a password box is meant to be there.
    .flatMap(e => [...(getComputedStyle(e).display === 'inline' ? e.getClientRects() : [e.getBoundingClientRect()])].map(r => { const b = clip(r, e); return b && { e, ...b }; })).filter(b => b && top(b));
  for (let i = 0; i < keys.length; i++) {
    const a = keys[i]; const s = getComputedStyle(a.e);
    if (s.position === 'fixed' || document.documentElement.scrollWidth <= W) { if (a.l < -2 || a.r > W + 2) found.push(['off the glass', label(a.e)]); }
    for (let j = i + 1; j < keys.length; j++) { const b = keys[j]; if (Boolean(a.e.closest('.scoured-calc-panel')) !== Boolean(b.e.closest('.scoured-calc-panel'))) continue; // the calculator floats and can be dragged away
      if (scrolled && pinned(a.e) !== pinned(b.e)) continue;
      if (a.e.parentElement === b.e.parentElement && a.e.matches('input') && b.e.matches('.reveal-btn')) continue; if (!a.e.contains(b.e) && !b.e.contains(a.e) && over(a, b)) found.push(['key on key', `${label(a.e)} / ${label(b.e)}`]); }
  }
  if (document.documentElement.scrollWidth > W + 2) found.push(['page wider than the glass', `${document.documentElement.scrollWidth} in ${W}`]);
  const uniq = new Map(found.map(f => [f.join('|'), f]));
  return [...uniq.values()].slice(0, 30);
}

/** The tallest thing on the page that scrolls down, moved to `y`; answers how far it can go. */
function scrollTo(y) {
  const list = [document.scrollingElement, document.body, ...document.querySelectorAll('body *')].filter(e => {
    if (e.scrollHeight <= e.clientHeight + 24 || e.clientHeight < innerHeight * 0.3 || e.clientWidth < innerWidth * 0.3) return false;
    return e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY) && e.checkVisibility?.();
  });
  const el = list.sort((a, b) => b.scrollHeight - b.clientHeight - (a.scrollHeight - a.clientHeight))[0];
  if (!el) return { step: 0, max: 0 };
  el.scrollTop = y;
  return { step: Math.round(el.clientHeight * 0.85), max: el.scrollHeight - el.clientHeight };
}

/** Wait until the page has stopped changing for half a second (3 s at most, for a page that never rests). */
async function still(page) {
  await page.evaluate(() => document.fonts.ready.then(() => new Promise(res => {
    const t0 = performance.now(); let last = ''; let since = t0;
    const id = setInterval(() => {
      const now = performance.now(); const sig = [...document.querySelectorAll('#app *')].slice(0, 400).map(e => { const r = e.getBoundingClientRect(); return `${r.x | 0},${r.y | 0},${r.width | 0},${getComputedStyle(e).opacity}`; }).join();
      if (sig !== last) { last = sig; since = now; }
      if (now - since > 500 && now - t0 > 700 || now - t0 > 3000) { clearInterval(id); res(); }
    }, 100);
  })));
}

const detect = () => new Promise(res => execFile(DETECTOR, ['detect', '--cdp', String(PORT), '--target', BASE.replace(/\/$/, ''), '--json'], { maxBuffer: 1 << 26, timeout: 120000 }, (err, so, se) => {
  try { res(JSON.parse(so)); } catch (e) { unchecked++; console.log('  checker did not run:', String(se || err).slice(0, 300)); res([]); }
}));

if (SHOTS || DETECT) fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', `--remote-debugging-port=${PORT}`] });
let bad = 0; const all = [];
for (const mode of modes) for (const view of views) {
  const [width, height] = SIZES[view]; const phone = view !== 'desktop' && view !== 'wide';
  for (const auth of [false, true]) {
    const list = names.filter(n => PAGES[n][1] === auth); if (!list.length) continue;
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log('  pageerror', String(e).slice(0, 200)));
    await page.goto(BASE); await page.waitForTimeout(1200);
    await page.evaluate(async ({ mode, auth }) => {
      const { session } = await import('/src/session.js');
      if (auth) {
        const { WORLDS } = await import('/src/learn/curriculum.js');
        session.startGuest();
        session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' };
        session.setFlag?.('story_onboarding_completed', true); session.setFlag?.('siteTourDone', true);
        session.learn = session.learn || {};
        for (const w of WORLDS.slice(0, 9)) for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() };
        session.saveLearn?.(); session.saveSession?.();
      }
      session.setGfxTier?.(mode === 'off' ? 'T1' : 'T4', true);
      if (mode === 'off') (await import('/src/three/tier.js')).tierManager.choose3D(false);
      window.__skipVoyage = true;
    }, { mode, auth });
    for (const name of list) {
      await page.evaluate(async ({ route, admin, first }) => {
        (await import('/src/session.js')).session.setFlag?.('story_onboarding_completed', !first);
        if (admin) (await import('/src/session.js')).session.isAdmin = true;
        // Leave whatever the last page had open, then go. The same address twice still draws the page again.
        const tour = await import('/src/ui/site-tour.js'); if (tour.isSiteTourActive()) tour.closeSiteTour();
        document.querySelector('.cutscene-close')?.click();
        window.__skipVoyage = true;
        if (window.location.hash === '#' + route) window.dispatchEvent(new HashChangeEvent('hashchange')); else window.location.hash = '#' + route;
      }, { route: PAGES[name][0], admin: name === 'admin', first: name === 'onboarding' });
      await page.waitForTimeout(250);
      await page.waitForFunction(() => { const l = document.querySelector('.loading-screen.is-active'); return !l || getComputedStyle(l).opacity === '0'; }, null, { timeout: 120000, polling: 250 }).catch(() => console.log('  still loading', name));
      await still(page);
      for (const key of PAGES[name][2] || []) {
        const hit = await page.evaluate(async k => {
          if (k === '@tour') { (await import('/src/ui/site-tour.js')).startSiteTour({ force: true }); return true; }
          const e = k[0] === '"' ? [...document.querySelectorAll('button, a')].find(x => `"${x.textContent.trim()}"` === k) : [...document.querySelectorAll(k)].find(x => x.checkVisibility());
          e?.click(); return Boolean(e);
        }, key);
        if (!hit && key !== '.cutscene-close') console.log(`  ${name} (${mode} ${view}): no key ${key}`);
        await still(page);
      }
      const tag = `${name}-${mode}-${view}`;
      const at = await page.evaluate(() => location.hash);
      if (at !== '#' + PAGES[name][0]) console.log(`  ${tag} went to ${at}`);
      const seen = new Set();
      for (let i = 0, y = 0; i < DEPTH; i++) {
        const { step, max } = await page.evaluate(scrollTo, y); if (i) await page.waitForTimeout(250);
        if (SHOTS) await page.screenshot({ path: `${out}/${tag}${i ? '-' + 'abcdefgh'[i] : ''}.png` });
        for (const f of await page.evaluate(measure, y > 0)) { const k = f.join(': '); if (!seen.has(k)) { seen.add(k); bad++; console.log(`${tag}  ${k}`); } }
        if (y >= max || !step) break;
        y = Math.min(max, y + step);
      }
      if (DETECT) { await page.evaluate(scrollTo, 0); for (const f of await detect()) all.push({ page: tag, ...f }); }
    }
    await ctx.close();
  }
}
await browser.close();
if (DETECT) { fs.writeFileSync(path.join(out, 'detect.json'), JSON.stringify(all, null, 1)); console.log(`checker: ${all.length} findings${unchecked ? `, but it did not run on ${unchecked} page(s)` : ''}`); }
console.log(`${bad} measured defect${bad === 1 ? '' : 's'}`);
process.exit(bad || all.length || unchecked ? 1 : 0);

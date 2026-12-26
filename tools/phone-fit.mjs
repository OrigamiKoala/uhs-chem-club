#!/usr/bin/env node
/**
 * phone-fit.mjs — Is anything standing on the table or the molecule on a phone, and is every key on the glass?
 *
 * Opens stages at phone sizes, held upright and sideways, in a headless browser and measures them. It fails when a plate (strip, dock,
 * answers, message, tour card, Thornmere's question card) covers the table's used zone or a molecule, when a key or a line of text is cut
 * off or runs off the glass, or when a key is too small to press. Needs the dev server on :3013 (`avalon-nohmr`; BASE to change).
 *
 *   node tools/phone-fit.mjs                          one bench of every world, every stage (some minutes)
 *   node tools/phone-fit.mjs unit09/q1-handover ...   these benches, every stage
 *   node tools/phone-fit.mjs --all                    every live bench (several minutes)
 *
 * One browser and one page, turned to each size in place: several 3D pages at once can freeze a laptop, so a second run is refused.
 *
 * STAGES=1-20 takes a stage range, so a long site can be done in pieces of about a minute. MODE=off measures the 3D Off page instead.
 * VIEWS=upright,sideways,small-upright,small picks the sizes (default all four). SHOTS=dir keeps a picture of every stage that fails.
 * Each stage is measured as it opens, with a miss or hint up, with the More sheet's keys counted, and with its tour or lesson cards open.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import os, { setPriority } from 'node:os';
try { setPriority(10); } catch (e) { /* not permitted */ }

const BASE = (process.env.BASE || 'http://localhost:3013/').replace(/\/?$/, '/');
const SIZES = { upright: [390, 844], sideways: [844, 390], 'small-upright': [375, 667], small: [667, 375] };
const views = (process.env.VIEWS || Object.keys(SIZES).join(',')).split(',');
const [from, to] = (process.env.STAGES || '1-999').split('-').map(Number); const last = to || from;
const OFF = process.env.MODE === 'off';
const args = process.argv.slice(2);
const { WORLDS } = await import('../src/learn/curriculum.js');
const live = WORLDS.map(w => (w.quests || []).filter(q => q.status === 'live').map(q => `${w.id}/${q.id}`));
const targets = args[0] === '--all' ? live.flat() : args.length ? args : live.filter(l => l.length).flatMap(l => (l[0].startsWith('unit13') ? l : [l[1] || l[0]]));
if (process.env.SHOTS) fs.mkdirSync(process.env.SHOTS, { recursive: true });

const LOCK = path.join(os.tmpdir(), 'avalon-phone-fit.pid');
try { const pid = Number(fs.readFileSync(LOCK, 'utf8')); process.kill(pid, 0); console.error(`phone-fit is already running (${pid}).`); process.exit(1); } catch (e) { /* no run, or a dead one */ }
fs.writeFileSync(LOCK, String(process.pid)); process.on('exit', () => fs.rmSync(LOCK, { force: true }));
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });

/** Runs in the page: what covers what, now. */
function measure() {
  const out = []; const W = innerWidth; const H = innerHeight;
  const box = e => { const r = e?.getBoundingClientRect?.(); return r && r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden' ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  const name = e => (e.getAttribute('aria-label') || e.textContent || e.className).trim().replace(/\s+/g, ' ').slice(0, 40);
  const hit = (a, b, slack = 3) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > slack && Math.min(a.b, b.b) - Math.max(a.t, b.t) > slack;
  const plates = ['.lq-tstrip', '.lq-tdock-row', '.lq-tchoice', '.lq-tmsg', '.lq-tour-card', '.boss-hud', '.ch-root .quest-nav-cluster', '.ch-root [data-card]'].map(s => [s, box(document.querySelector(s))]).filter(p => p[1]);
  // The thing being worked on.
  const things = [];
  const ch = window.__chamber;
  if (document.querySelector('.ch-root') && ch?.touch.scene) {
    for (const s of ch.touch.scene.sites) { const p = ch.eye.project(s.at); things.push(['molecule', { l: p.x - 7, r: p.x + 7, t: p.y - 7, b: p.y + 7 }]); }
  }
  const v = window.__activeBenchViewer;
  if (v?.leaning && v.leanZones && v.root) {
    const V = v.camera.position.constructor; const xs = []; const ys = [];
    v.camera.updateMatrixWorld(true);
    for (const z of v.leanZones) for (const [x, y] of [[z.x0, z.z0], [z.x1, z.z0], [z.x0, z.z1], [z.x1, z.z1]]) { const p = new V(x, 0.895, y); v.root.localToWorld(p); p.project(v.camera); xs.push((p.x + 1) / 2 * W); ys.push((1 - p.y) / 2 * H); }
    const t = { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
    things.push(['table', t]);
    if (t.r - t.l < W * 0.35 && t.b - t.t < H * 0.35) out.push(`the table is only ${Math.round(t.r - t.l)} by ${Math.round(t.b - t.t)} px`);
  } else if (!document.querySelector('.ch-root')) out.push('no table on the glass');
  const seen = new Set();
  for (const [what, r] of things) {
    if (r.l < -4 || r.t < -4 || r.r > W + 4 || r.b > H + 4) seen.add(`the ${what} runs off the glass`);
    for (const [s, p] of plates) if (hit(r, p)) seen.add(`${s} stands on the ${what}`);
  }
  for (let i = 0; i < plates.length; i++) {
    const [s, p] = plates[i];
    if (p.l < -1 || p.t < -1 || p.r > W + 1 || p.b > H + 1) seen.add(`${s} runs off the glass`);
    for (const [s2, p2] of plates.slice(i + 1)) if (hit(p, p2) && !(s2 === '.lq-tour-card' || s === '.lq-tour-card') && !(s === '.lq-tstrip' && s2 === '.boss-hud' && W > H)) seen.add(`${s} and ${s2} overlap`);
  }
  for (const e of document.querySelectorAll('.lq-tstrip :is(a, button), .lq-tstrip .lq-prompt-body, .lq-tdock button, .lq-tour-card button, .ch-root button, .ch-root .stage-counter')) {
    const r = box(e); if (!r) continue;
    const scroller = e.closest('.lq-tmsg, .lq-tchoice, .lq-more, [data-card], .lq-tour-card'); const row = e.closest('.lq-tkeys');
    if (r.l < -1 || r.r > W + 1 || (!scroller && (r.t < -1 || r.b > H + 1))) seen.add(`"${name(e)}" runs off the glass`);
    const rb = box(row); if (rb && (r.r > rb.r + 2 || r.l < rb.l - 2)) seen.add(`"${name(e)}" is scrolled out of sight in the dock`);
    if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth) seen.add(`"${name(e)}" is cut off`);
    if (e.tagName === 'BUTTON' && r.b - r.t < 30) seen.add(`"${name(e)}" is ${Math.round(r.b - r.t)} px tall`);
  }
  const words = box(document.querySelector('.lq-tstrip .lq-prompt-body')); const boss = box(document.querySelector('.boss-hud'));
  if (words && boss && hit(words, boss)) seen.add('the boss plate stands on the question');
  const answers = document.querySelector('.lq-tchoice');
  if (box(answers) && !box(document.querySelector('.lq-tmsg')) && answers.scrollHeight > answers.clientHeight + 2) seen.add('the answers do not all show at once');
  return [...out, ...seen];
}

/** The same question of the 3D Off page: one question, the whole table, the answer key on the glass, no broken words. */
function measureOff() {
  const W = innerWidth; const H = innerHeight; const seen = new Set();
  const box = q => { const e = typeof q === 'string' ? document.querySelector(q) : q; const r = e?.getBoundingClientRect(); return r && r.width > 1 && r.height > 1 ? r : null; };
  const asked = ['.lq-prompt-strip', '.lq-prompt'].filter(q => box(q)).length + (document.querySelector('.lq-reward') ? 1 : 0);
  if (!asked) seen.add('the question is not shown'); if (asked > 1 && !document.querySelector('.lq-reward')) seen.add('the question is shown twice');
  document.querySelector('.learn-quest-2d').scrollTop = 0;
  const t = box('.table-aperture canvas'); const top = box('.learn-host-bar');
  if (!t) seen.add('no table on the glass');
  else { if (t.left < 0 || t.right > W || t.top < top.bottom - 1 || t.bottom > H) seen.add('the table does not all show'); if (t.width < W * 0.45) seen.add(`the table is only ${Math.round(t.width)} px wide`); }
  const go = box('.lq-commit'); if (go && (go.bottom > H + 1 || go.top < 0)) seen.add('Submit is off the glass'); if (go && t && go.top < t.bottom - 3 && go.left < t.right - 3) seen.add('Submit stands on the table');
  for (const e of document.querySelectorAll('.learn-quest-2d :is(button, a):not([aria-label^="Glossary"])')) { const r = box(e); if (!r || e.closest(".gloss, [class*=gloss]") || /^Glossary/.test(e.getAttribute("aria-label") || e.textContent.trim())) continue; const n = `"${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40)}"`;
    if (r.left < -1 || r.right > W + 1) seen.add(`${n} runs off the glass`); if (e.scrollWidth > e.clientWidth + 2) seen.add(`${n} is cut off`); if (r.height < 30) seen.add(`${n} is ${Math.round(r.height)} px tall`);
    if (r.height > 60 && e.textContent.trim().length < 14 && !e.querySelector('canvas, svg, img')) seen.add(`${n} is broken over several lines`); }
  if (document.querySelector('.learn-quest-2d').scrollWidth > W + 1) seen.add('the page slides sideways');
  return [...seen];
}

let failures = 0; let measured = 0;
async function run() {
  const [width, height] = SIZES[views[0]];
  const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
  await page.goto(BASE); await page.waitForFunction(() => window.__goDirect || document.querySelector('#app > *'), null, { timeout: 30000 }); await page.waitForTimeout(800);
  if (OFF) await page.evaluate(() => { document.documentElement.dataset.fitOff = '1'; });
  // The chamber's drawing and its model are framed by the same eye, so the drawing measures both, faster.
  await page.evaluate(async chamberOnly => {
    const { session } = await import('/src/session.js'); const { WORLDS } = await import('/src/learn/curriculum.js');
    session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.setFlag?.('siteTourDone', true);
    session.learn = session.learn || {}; for (const w of WORLDS) for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() };
    if (document.documentElement.dataset.fitOff) (await import('/src/three/tier.js')).tierManager.choose3D(false); session.saveLearn?.(); session.saveSession?.(); session.setGfxTier?.(chamberOnly ? 'T1' : 'T4', true); window.__skipVoyage = true; try { sessionStorage.setItem('avalon_pwa_popup_dismissed', '1'); } catch (e) { /* none */ }
  }, targets.every(t => t.startsWith('unit13')));
  // Through the emulator: Chromium will not resize a headless window that it counts as maximized.
  const cdp = await page.context().newCDPSession(page);
  const turn = (w, h) => cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true, screenOrientation: w > h ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } });
  const check = async where => { for (const view of views) { if (views.length > 1) await turn(...SIZES[view]); await checkOne(view, where); } };
  const checkOne = async (view, where) => {
    let bad = [];
    // The camera eases: measure once it rests, and count a fault only if it is still there a while later.
    for (let k = 0; k < 9; k++) {
      await page.waitForTimeout(k ? 220 : 160);
      if (!OFF && k < 8 && !await page.evaluate(() => { const v = window.__activeBenchViewer; return document.querySelector('.ch-root') || !v?.leaning || v.isLeanSettled?.() !== false; })) continue;
      bad = await page.evaluate(OFF && !await page.$('.ch-root') ? measureOff : measure); if (!bad.length) break;
    }
    measured++;
    if (!bad.length) return;
    failures += bad.length; for (const b of bad) console.log(`  FAIL ${view} ${where}: ${b}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${where.replace(/\W+/g, '-')}-${view}.png` });
  };
  for (const key of targets) {
    await page.evaluate(k => { window.__prevRunner = window.__lqRunner || null; window.__skipVoyage = true; delete window.__chamber; if (window.__goDirect) window.__goDirect(k); else location.hash = `#/learn/${k}`; }, key);
    try {
      await page.waitForFunction(() => {
        if (document.querySelector('.loading-screen.is-active')) return false;
        return document.querySelector('.ch-root') ? Boolean(window.__chamber) : Boolean(window.__lqRunner && window.__lqRunner !== window.__prevRunner && (document.querySelector('.learn-quest-2d') || window.__activeBenchViewer?.leaning && window.__activeBenchViewer.isLeanSettled?.()));
      }, null, { timeout: 45000, polling: 150 });
    } catch (e) { failures++; console.log(`  FAIL ${key}: never opened`); continue; }
    const chamber = Boolean(await page.$('.ch-root'));
    const total = await page.evaluate(async ({ k, ch }) => { const { WORLDS } = await import('/src/learn/curriculum.js'); const q = WORLDS.flatMap(w => (w.quests || []).map(q => [`${w.id}/${q.id}`, q])).find(e => e[0] === k)[1]; return ch ? q.stageCount : window.__lqRunner.frame.stageCount; }, { k: key, ch: chamber });
    if (!chamber) await page.waitForTimeout(900);
    for (let n = Math.max(1, from); n <= Math.min(total, last); n++) {
      if (chamber) {
        await page.evaluate(k => window.__lqStage(k, { lead: true }), n);
        for (let c = 1; c < 12 && await page.evaluate(() => /^(Next|Start)$/.test(document.querySelector('[data-do="go"]').textContent)); c++) { await check(`${key} stage ${n} lesson card ${c}`); await page.evaluate(() => document.querySelector('[data-do="go"]').click()); }
        await check(`${key} stage ${n}`);
        await page.evaluate(() => document.querySelector('[data-do="hint"]')?.click()); await check(`${key} stage ${n} with a hint`);
        continue;
      }
      await page.evaluate(k => { window.__lqRunner.frame.closeTour?.(); window.__lqStage(k); }, n);
      await page.waitForTimeout(150);
      for (let c = 1; c < 12 && await page.$('.lq-tour-card'); c++) { if (c === 1) await check(`${key} stage ${n} tour card ${c}`); await page.evaluate(() => (document.querySelector('.lq-tour-card [data-tour="next"]') || document.querySelector('.lq-tour-card [data-tour="skip"]')).click()); }
      await check(`${key} stage ${n}`);
      if (n % 3 === 1) { await page.evaluate(() => { const f = window.__lqRunner.frame; f.takeHint(); f.miss('Look again at which particle holds the proton once the two have met, then compare it with the one it left.'); }); await check(`${key} stage ${n} with a hint and a miss`); }
    }
  }
  await page.context().close();
}
const t0 = Date.now();
await run();
await browser.close();
console.log(`phone-fit: ${measured} layouts measured in ${Math.round((Date.now() - t0) / 1000)} s, ${failures} fault(s).`);
process.exit(failures ? 1 : 0);

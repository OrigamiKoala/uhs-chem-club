#!/usr/bin/env node
/**
 * bench-shots.mjs — screenshot Learn benches stage by stage, headless, for looking at layouts.
 *
 * Needs a dev server running (default http://localhost:3013, the `avalon-nohmr` entry in .claude/launch.json; set BASE to change).
 * Signs in as a local guest, marks every quest complete so any bench opens, opens each bench, closes the briefing and tour
 * bubbles, and jumps through stages with `window.__lqStage(n)`. Writes `<out>/<unit>-<quest>-s<n>.png` (1440x900).
 *
 *   node tools/bench-shots.mjs <outdir> unit09/q1-handover            all stages of one bench
 *   node tools/bench-shots.mjs <outdir> unit09/q1-handover:1,3 unit01/q2-core:2
 *   node tools/bench-shots.mjs <outdir> --all                         every live bench (slow: about a minute a bench)
 *   node tools/bench-shots.mjs <outdir> --world unit09                every bench of one world
 *
 * Env: MODE=off shoots the 3D Off (2D) table; WAIT=ms per stage (default 3500); BASE=url; SHARDS=n splits --all/--world into
 * n parallel browsers (default 1; 3 is fine on a desktop GPU).
 * Then `python3 tools/bench-sheet.py sheet.png <outdir>/unit09-*.png` lays shots out as one contact sheet to read at a glance.
 * Shots are for looking only: they are not a check, and a jump with __lqStage skips whatever earlier stages set up.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { setPriority } from 'node:os';

// Low priority, set before the browser starts so it and its GPU process inherit it: the person's own browser and
// desktop come first while this runs.
try { setPriority(10); } catch (e) { /* not permitted */ }

const args = process.argv.slice(2);
const out = args.shift();
if (!out) { console.error('usage: node tools/bench-shots.mjs <outdir> <unit/quest[:stages]> ... | --all | --world <unitNN>'); process.exit(1); }
const BASE = (process.env.BASE || 'http://localhost:3013/').replace(/\/?$/, '/');
const MODE = process.env.MODE || 'on';
const WAIT = Number(process.env.WAIT || 3500);

let targets = args;
if (args[0] === '--all' || args[0] === '--world') {
  const { WORLDS } = await import('../src/learn/curriculum.js');
  targets = [];
  for (const w of WORLDS) {
    if (args[0] === '--world' && w.id !== args[1]) continue;
    for (const q of w.quests || []) if (q.status === 'live') targets.push(`${w.id}/${q.id}`);
  }
  const shards = Number(process.env.SHARDS || 1);
  if (shards > 1) {
    const me = fileURLToPath(import.meta.url);
    const runs = Array.from({ length: shards }, (_, i) => targets.filter((_, j) => j % shards === i)).filter(t => t.length);
    await Promise.all(runs.map(t => new Promise(res => {
      const ch = spawn(process.execPath, [me, out, ...t], { stdio: 'inherit', env: { ...process.env, SHARDS: '1' } });
      ch.on('exit', res);
    })));
    process.exit(0);
  }
}

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
page.on('pageerror', e => console.log('  pageerror', String(e).slice(0, 200)));

await page.goto(BASE);
await page.waitForTimeout(1500);
await page.evaluate(async mode => {
  const { session } = await import('/src/session.js');
  const { WORLDS } = await import('/src/learn/curriculum.js');
  session.startGuest();
  session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' };
  session.setFlag?.('story_onboarding_completed', true);
  session.learn = session.learn || {};
  for (const w of WORLDS) for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() };
  session.saveLearn?.();
  session.saveSession?.();
  session.setGfxTier?.(mode === 'off' ? 'T1' : 'T4', true);
  window.__skipVoyage = true;
}, MODE);

/** Close the briefing card and any tour bubble. */
async function dismiss(pause) {
  for (let i = 0; i < 6; i++) {
    const hit = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && /^(start|skip|begin|continue|got it|close|done)$/i.test(x.textContent.trim()));
      if (!b) return false;
      b.click();
      return true;
    });
    if (!hit) break;
    await page.waitForTimeout(pause);
  }
}

/** Wait until no loading screen shows and (at 3D On) the camera has leaned in and arrived, then a beat for textures. */
async function settled(timeout) {
  await page.waitForFunction(mode => {
    const ls = document.querySelector('.loading-screen.is-active');
    if (ls && ls.offsetParent !== null && getComputedStyle(ls).opacity !== '0') return false;
    if (mode === 'off') return true;
    const v = window.__activeBenchViewer;
    return Boolean(v && v.leaning && v.isLeanSettled?.());
  }, MODE, { timeout, polling: 250 }).catch(() => console.log('  (not settled: shot anyway)'));
  await page.waitForTimeout(1200);
}

for (const t of targets) {
  const [qpath, st] = t.split(':');
  const [unit, qid] = qpath.split('/');
  // Travel directly to the bench, bypassing pre-flight briefing modal, voyage flight, and full page reload.
  await page.evaluate(({ unit, qid }) => {
    window.__prevLqRunner = window.__lqRunner || null;
    window.__skipVoyage = true;
    if (window.__goDirect) window.__goDirect(`${unit}/${qid}`);
    else window.location.hash = `#/learn/${unit}/${qid}`;
  }, { unit, qid });
  try {
    await page.waitForFunction(() => window.__lqRunner && window.__lqRunner !== window.__prevLqRunner && document.querySelector('.lq-tstrip, .lq-prompt'), null, { timeout: 60000, polling: 200 });
  } catch {
    console.log('  no bench', t);
    await page.screenshot({ path: `${out}/${unit}-${qid}-FAIL.png` });
    continue;
  }
  await settled(240000);
  await dismiss(500);
  const n = await page.$$eval('.lq-rail button, .lq-rail [data-stage], .lq-rail > *', els => els.length).catch(() => 0);
  const stages = st ? st.split(',').map(Number) : Array.from({ length: Math.max(1, n) }, (_, i) => i + 1);
  for (const s of stages) {
    await page.evaluate(k => window.__lqStage?.(k), s);
    await page.waitForTimeout(WAIT);
    await dismiss(700);
    await settled(20000);
    await page.screenshot({ path: `${out}/${unit}-${qid}-s${s}.png` });
    console.log('  shot', unit, qid, s);
  }
}
await browser.close();

#!/usr/bin/env node
/**
 * lab-shots.mjs — Pictures of the laboratory (`src/learn/lab/`) for looking at, headless, on a dev server at :3013 (BASE to change).
 *
 *   node tools/lab-shots.mjs <outdir> l03-titrate:2 l03-titrate:2@40 l03-titrate:2!pipet@5 ...
 *       a lab's stage, or that stage with the lab's own script worked to its 40th act, or an instrument's first showing 5 seconds in
 *
 * Env: MODE=off (3D Off), VIEW=desktop|upright|sideways, TIER=T2 (quicker in software), AVALON_CHROME=path (a Chromium here, drawn in software), WAIT=ms, BARE=1 (no panels), DPR=2 (a Retina screen), FILL=1 (finish the stage first).
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const [out, ...targets] = process.argv.slice(2); if (!out || !targets.length) { console.error('usage: node tools/lab-shots.mjs <outdir> <lab>:<stage>[@acts] ...'); process.exit(1); } fs.mkdirSync(out, { recursive: true });
const MODE = process.env.MODE || 'on'; const VIEW = process.env.VIEW || 'desktop'; const view = { desktop: { width: 1440, height: 900 }, upright: { width: 390, height: 844 }, sideways: { width: 844, height: 390 } }[VIEW]; const CHROME = process.env.AVALON_CHROME; const WAIT = Number(process.env.WAIT || 900);
const browser = await chromium.launch({ headless: true, ...(CHROME ? { executablePath: CHROME } : {}), args: CHROME ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const page = await (await browser.newContext({ viewport: view, deviceScaleFactor: Number(process.env.DPR || 1), ...(VIEW === 'desktop' ? {} : { isMobile: true, hasTouch: true }) })).newPage(); page.on('pageerror', e => console.log('  pageerror', String(e.stack || e).slice(0, 400))); page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) console.log('  console', m.text().slice(0, 400)); });
await page.goto(process.env.BASE || 'http://localhost:3013/'); await page.waitForFunction(() => window.__goDirect, null, { timeout: 90000 }).catch(() => {}); await page.waitForTimeout(800);
await page.evaluate(async ([mode, tier]) => { const { session } = await import('/src/session.js'); const { WORLDS } = await import('/src/learn/curriculum.js'); session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.learn = session.learn || {}; for (const w of WORLDS) for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() }; session.saveLearn?.(); session.saveSession?.(); session.setGfxTier?.(mode === 'off' ? 'T1' : tier, true); if (mode === 'off') (await import('/src/three/tier.js')).tierManager.choose3D(false); window.__skipVoyage = true; }, [MODE, process.env.TIER || 'T4']);
let open = null;
for (const t of targets) {
  const [, id, stage, kind, acts] = t.match(/^([\w-]+):(\d+)(?:!(\w+))?(?:@([\d.]+))?$/); if (id !== open) { await page.evaluate(q => window.__goDirect(`unit15/${q}`), id); await page.waitForFunction(() => document.querySelector('.lab-root') && window.__lab?.bench(), null, { timeout: Number(process.env.LIMIT || 240000), polling: 250 }).catch(async e => { await page.screenshot({ path: `${out}/${id}-stuck.png` }); throw e; }); open = id; }
  await page.evaluate(([n, a, q]) => { if (q) { if (window.__lab.show()) window.__lab.close(); window.__lab.introduce([q]); for (let k = 0; k < a * 30; k++) window.__lab.show().step(1 / 30); return; } window.__lqStage(n); if (a) console.log(JSON.stringify(window.__lab.play(a))); }, [Number(stage), Number(acts || 0), kind]); if (process.env.FILL) await page.evaluate(() => window.__lab.win());
  await page.waitForFunction(() => { const ls = document.querySelector('.loading-screen.is-active'); return !ls || getComputedStyle(ls).opacity === '0'; }, null, { timeout: Number(process.env.LIMIT || 240000), polling: 250 }).catch(() => console.log('  (still loading: shot anyway)'));
  if (process.env.BARE) await page.addStyleTag({ content: '.lab-root > :not(.lab-view) { visibility: hidden !important; } #hud, .hud { visibility: hidden !important; }' }); await page.waitForTimeout(WAIT); const file = `${out}/${id}-s${stage}${kind ? `-${kind}` : ''}${acts ? `-a${acts}` : ''}-${MODE}-${VIEW}.png`; await page.screenshot({ path: file }); console.log('shot', file);
}
await browser.close();

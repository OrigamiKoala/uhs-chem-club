#!/usr/bin/env node
/**
 * intro-shots.mjs — play the quests' opening scenes in a headless browser and photograph the moments that matter: before it
 * happens, half way, done, what is left, the speaker, the question. For looking at; `verify:intros` is the check.
 *
 *   node tools/intro-shots.mjs <outdir> <world>[/quest[,quest]] ... [--flat] [--size=1280x720] [--phone] [--at=wide0,wide1,wide2,after,tell,ask]
 *
 * It is the real game with a guest player: 3D On, or the pixel game with --flat. The scene is held still for each picture, so what is
 * saved is what a player sees at that moment, line card and all. One browser at a time; starts its own server and closes it.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import base from '../vite.config.js';
import { introWorld } from '../src/npc/intros.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2), flag = (k, d) => { const a = args.find(s => s === `--${k}` || s.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const [out, ...picks] = args.filter(a => !a.startsWith('--'));
const flat = Boolean(flag('flat')), phone = Boolean(flag('phone'));
const [W, H] = String(flag('size', phone ? '390x844' : '1280x720')).split('x').map(Number);
const MOMENTS = { wide0: ['event', 0.35], wide1: ['event', 0.55, true], wide2: ['event', 0.97, true], after: ['after', 0.7], tell: ['tell', 0.8], ask: ['ask', 0.8] };
const want = String(flag('at', 'wide0,wide1,wide2,after,tell,ask')).split(',');
fs.mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('..', import.meta.url)), port = Number(flag('port', 3032));
const t0 = Date.now(), at = s => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
const server = await createServer({ ...base, configFile: false, root, cacheDir: `${root}node_modules/.vite-stills-${port}`, logLevel: 'error', server: { port, hmr: false, watch: null, fs: { strict: false } } });
await server.listen();
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const done = async code => { await browser.close().catch(() => {}); await server.close().catch(() => {}); process.exit(code); };
process.on('SIGINT', () => done(1)); process.on('SIGTERM', () => done(1));
let bad = 0;
try {
  for (const pick of picks) {
    const [key, qs] = pick.split('/'), iw = introWorld(key), quests = qs ? qs.split(',') : Object.keys(iw.intros);
    const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true, isMobile: true } : {}) })).newPage();
    page.setDefaultTimeout(120000);
    const seen = new Set(), say = s => { if (!seen.has(s)) { seen.add(s); console.log(s); } };
    page.on('pageerror', e => { bad++; say(`pageerror ${String(e.stack || e).slice(0, 500)}`); });
    page.on('console', m => { if (m.type() === 'error') say(`error ${m.text().slice(0, 400)}`); });
    await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(1200);
    await page.evaluate(async ({ unit, flat }) => {
      const { session } = await import('/src/session.js'); const { WORLDS } = await import('/src/learn/curriculum.js');
      session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.learn = session.learn || {};
      for (const w of WORLDS) { if (w.id !== unit) for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() }; session.setFlag?.(`intro_${w.id}`, true); }
      session.saveLearn?.(); session.saveSession?.(); (await import('/src/three/tier.js')).tierManager.choose3D(!flat); window.__skipVoyage = true;
      window.location.hash = `#/learn/${unit}`;
    }, { unit: iw.worldId, flat });
    // The player's own handle on the scene that is playing, whichever game it is.
    const D = flat ? 'window.__pixelIntro' : 'window.__avalonStage.director';
    if (!flat) {
      const find = `Object.values(window.__avalonStage || {}).find(v => v?.scene?.name === '${key}')`;
      await page.waitForFunction(`(() => { const w = ${find}; return w?.crew?.sim?.members?.every(m => w.crew.bodies.get(m.id)?.ready); })()`, null, { timeout: 120000 });
      await page.waitForFunction(() => { const l = document.querySelector('.loading-screen'); return !l || !l.classList.contains('is-active') || getComputedStyle(l).opacity === '0'; }, null, { timeout: 120000 }).catch(() => at('still loading'));
      await page.evaluate(f => { const w = (0, eval)(f); return Promise.race([Promise.all([w.packsReady, w.scansReady, w.skinsReady, w.bake?.ready, new Promise(r => setTimeout(r, 2500))]), new Promise(r => setTimeout(r, 40000))]).then(() => 0); }, find);
      await page.evaluate(`void (window.__world = ${find})`);   // void: or the whole world comes back over the wire
    } else await page.waitForFunction(() => Boolean(window.__pixelPlayIntro), null, { timeout: 60000 });
    at(`${key} loaded`);
    for (const q of quests) {
      const began = await page.evaluate(async ({ q, unit, flat }) => {
        document.querySelectorAll('.modal-overlay, #modal-root > *').forEach(n => n.remove());
        window.__k = 1; window.__over = false;
        let p;
        if (flat) p = window.__pixelPlayIntro(q);
        else {
          const S = window.__avalonStage, s = window.__world.data.sites.find(x => x.questId === q);
          p = S.playIntro(s, unit);
          const d = S.director;
          if (d && !d.__held) { d.__held = true; const u = d.update.bind(d); d.update = dt => u(dt * window.__k); }
        }
        p.then(ok => { window.__over = true; window.__ok = ok; });
        await new Promise(r => setTimeout(r, 50));
        return !window.__over;
      }, { q, unit: iw.worldId, flat }).catch(e => String(e.message).slice(0, 200));
      if (began !== true) { bad++; at(`${key}/${q}: did not play (${began})`); continue; }
      for (const name of want) {
        const [id, t, part] = MOMENTS[name];
        const got = await page.evaluate(async ({ D, id, t, part, flat }) => {
          const { advanceLineCard, isLineCardOpen } = await import('/src/ui/npc-card.js');
          const d = () => (0, eval)(D), order = ['event', 'after', 'tell', 'ask'], end = performance.now() + 20000;
          while (performance.now() < end && !window.__over) {
            const s = d()?.shot;
            if (s) {
              const want = part ? 0.5 + s.run * t : t;
              if (s.id === id && d().t >= want && d().black < 0.01) { window.__k = 0; break; }
              if (order.indexOf(s.id) > order.indexOf(id)) return 'none';
              if (s.id !== id && s.lines && isLineCardOpen()) advanceLineCard();
              // The rest of the scene is run through quickly.
              window.__k = s.id === id && want - d().t < 0.6 ? 1 : 3;
            }
            await new Promise(requestAnimationFrame);
          }
          if (window.__over) return 'over';
          if (window.__k) return 'late';

          document.querySelector('[data-act="skip"]')?.click();   // the world's briefing film, playing over the first scene
          document.querySelectorAll('.modal-overlay, #modal-root > *').forEach(n => n.remove());
          if (!flat) { const { drawsSettled } = await import('/src/three/gpu/renderer.js'); let calm = 0; const by = performance.now() + 15000; while (calm < 12 && performance.now() < by) { await new Promise(requestAnimationFrame); calm = drawsSettled(window.__avalonStage.renderer) ? calm + 1 : 0; } }
          return 'yes';
        }, { D, id, t, part, flat });
        if (got === 'yes') await page.screenshot({ path: `${out}/${key}-${q}-${want.indexOf(name)}${name}.jpg`, type: 'jpeg', quality: 88 });
        else if (got !== 'none') { bad++; at(`${key}/${q} ${name}: ${got}`); }
        await page.evaluate(() => { window.__k = 1; });
      }
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => window.__over, null, { timeout: 10000 }).catch(() => { bad++; at(`${key}/${q}: did not end`); });
      await page.waitForTimeout(500);
      at(`${key}/${q}`);
    }
    await page.context().close();
  }
} catch (e) { console.log('failed', e.stack); await done(1); }
at(bad ? `${bad} problem(s)` : 'done');
await done(bad ? 1 : 0);

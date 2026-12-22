#!/usr/bin/env node
/**
 * bench-extract.mjs — extract all static information a student sees from a Learn bench:
 *   - tour text (briefing + every tabletop tour step)
 *   - hints (all 3 rungs)
 *   - error messages (blank-submit, MISSES results, and static check() message strings)
 *   - reward text (title, log, body, worked math steps, anim/model metadata, and quest debrief)
 *   - screenshot of the bench before solve (`<unit>-<quest>-s<n>-before.png`)
 *   - screenshot of the bench after solve (`<unit>-<quest>-s<n>-after.png`)
 *   - static image of the math/visual animation (`<unit>-<quest>-s<n>-explainer.png`)
 *
 * Travels directly to each bench via `window.__goDirect`, bypassing the pre-flight briefing modal and voyage travel.
 *
 *   node tools/bench-extract.mjs <outdir> unit09/q1-handover            all stages of one bench (text + screenshots)
 *   node tools/bench-extract.mjs <outdir> unit09/q1-handover:1,3        specific stages
 *   node tools/bench-extract.mjs <outdir> --world unit09                every live bench of one world
 *   node tools/bench-extract.mjs <outdir> --all                         every live bench
 *   node tools/bench-extract.mjs <outdir> unit09/q1-handover --text-only   extract JSON + Markdown without launching a browser
 *
 * Outputs per bench:
 *   <outdir>/<unit>-<quest>.json
 *   <outdir>/<unit>-<quest>.md
 *   <outdir>/<unit>-<quest>-s<n>-before.png
 *   <outdir>/<unit>-<quest>-s<n>-after.png
 *   <outdir>/<unit>-<quest>-s<n>-explainer.png   (when stage has reward.math, reward.anim, or reward.model)
 *
 * Env: BASE=http://localhost:3013/ (dev server); MODE=on|off (3D On/Off); WAIT=ms (default 2500); ANIM_WAIT=ms (default 2200).
 */
import fs from 'node:fs';
import path from 'node:path';
import { setPriority } from 'node:os';
import { installUiStub } from './lib/ui-stub.mjs';

try { setPriority(10); } catch (e) { /* not permitted */ }

const rawArgs = process.argv.slice(2);
const textOnly = rawArgs.includes('--text-only');
const args = rawArgs.filter(a => a !== '--text-only');
const out = args.shift();
if (!out || !args.length) {
  console.error('usage: node tools/bench-extract.mjs <outdir> <unit/quest[:stages]> ... | --world <unitNN> | --all [--text-only]');
  process.exit(1);
}

const BASE = (process.env.BASE || 'http://localhost:3013/').replace(/\/?$/, '/');
const MODE = process.env.MODE || 'on';
const WAIT = Number(process.env.WAIT || 2500);
const ANIM_WAIT = Number(process.env.ANIM_WAIT || 2200);

installUiStub();
const { allQuests, getWorld } = await import('../src/learn/curriculum.js');
const MODEL = await import('../src/learn/table/model.js');
const { attachChoice, viewOf, choiceOf } = await import('../src/learn/table/choice.js');
const { tourSteps } = await import('../src/learn/table/tour.js');
const { blankAnswer, stateFromScript } = await import('../src/learn/engine/stagerunner.js');
const { mysteryFor, questStory } = await import('../src/story/quest-story.js');

const allLive = allQuests().filter(q => q.status === 'live');
const questMap = new Map(allLive.map(q => [q.key, q]));

let targets = args;
if (args[0] === '--all' || args[0] === '--world') {
  targets = [];
  for (const q of allLive) {
    if (args[0] === '--world' && q.worldId !== args[1]) continue;
    targets.push(q.key);
  }
}

fs.mkdirSync(out, { recursive: true });

/** Extract quoted/template error message literals from a stage's check() source as a static fallback. */
function extractStaticMessages(checkFn) {
  if (typeof checkFn !== 'function') return [];
  const src = checkFn.toString();
  const outMsgs = [];
  const re = /\bmsg\s*:\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const s = m[2].replace(/\\\\/g, '\\').replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, '\n').trim();
    if (s && !outMsgs.includes(s)) outMsgs.push(s);
  }
  return outMsgs;
}

/** Normalize briefing field to a plain structured object. */
function extractBriefing(briefing) {
  if (!briefing) return null;
  if (typeof briefing === 'string') return { speaker: 'Vess', body: briefing, worked: null };
  return {
    speaker: briefing.speaker || 'Vess',
    body: briefing.body || (Array.isArray(briefing.parts) ? briefing.parts.join(' ') : '') || '',
    worked: briefing.worked || null
  };
}

/** Normalize reward field to a plain structured object. */
function extractReward(reward) {
  if (!reward) return null;
  const explainerKind = reward.math ? 'math' : reward.anim ? 'anim' : reward.model ? 'model' : null;
  return {
    title: reward.title || '',
    log: reward.log || '',
    body: reward.body || '',
    explainerKind,
    math: reward.math || null,
    anim: reward.anim || null,
    model: reward.model || null
  };
}

/** Extract all static text/data for a quest's selected stages without needing a browser. */
async function extractStaticQuest(qpath, stageFilter) {
  const q = questMap.get(qpath);
  if (!q) throw new Error(`Unknown or non-live quest: ${qpath}`);
  const mod = await q.module();
  const stages = mod.STAGES || [];
  const solutions = mod.SOLUTIONS || [];
  const misses = mod.MISSES || [];
  const indices = stageFilter
    ? stageFilter.map(n => n - 1).filter(i => i >= 0 && i < stages.length)
    : stages.map((_, i) => i);

  const world = getWorld(q.worldId);
  const story = questStory?.(q.key) || null;
  const stageEntries = [];

  for (const i of indices) {
    const st = stages[i];
    const briefing = extractBriefing(st.briefing);
    let tableSpec = st.table;
    if (typeof tableSpec === 'function') {
      try { tableSpec = tableSpec(); } catch { tableSpec = null; }
    }

    let tour = [];
    let choice = null;
    if (tableSpec && typeof tableSpec === 'object') {
      try {
        const t = MODEL.createTable(tableSpec, st.title);
        if (st.choice) attachChoice(t, st.choice, `${q.key} s${i + 1}`);
        const c = choiceOf(t);
        if (c) choice = { label: c.label, predict: c.predict, options: c.options.map(o => o.label) };
        const briefIntro = typeof st.briefing === 'string' ? st.briefing : (st.briefing?.parts || st.briefing?.body);
        const steps = st.noTour ? [] : tourSteps(
          viewOf(t),
          briefIntro ? { intro: briefIntro, speaker: st.briefing?.speaker || 'Vess', worked: st.briefing?.worked || null, fx: st.briefing?.fx || null, see: st.briefing?.see || null } : {}
        );
        tour = steps.map((step, idx) => ({
          step: idx + 1,
          title: step.title || step.name || '',
          speaker: step.speaker || null,
          isBriefing: Boolean(step.isBriefing),
          text: step.desc || step.text || '',
          worked: step.math || step.worked || null
        }));
      } catch (e) {
        tour = [{ step: 1, title: 'Error', text: `Could not build tour: ${e.message}` }];
      }
    }

    // Error messages: blank submit + MISSES[i] + static check() message literals
    const errors = { blank: null, misses: [], staticMessages: extractStaticMessages(st.check) };
    if (typeof st.check === 'function') {
      try {
        const blank = mod.stateFor ? mod.stateFor(i, {}) : blankAnswer(st);
        const res = st.check(blank);
        if (res && !res.ok && res.msg) errors.blank = { notYet: Boolean(res.notYet), msg: res.msg };
      } catch { /* ignore */ }

      const missEntry = misses[i];
      const missScripts = Array.isArray(missEntry) && missEntry.length > 0 && Array.isArray(missEntry[0])
        ? missEntry
        : (missEntry !== undefined ? [missEntry] : []);
      for (const script of missScripts) {
        try {
          const ms = mod.stateFor ? mod.stateFor(i, script) : stateFromScript(st, script);
          const res = st.check(ms);
          if (res && !res.ok && res.msg) {
            errors.misses.push({ notYet: Boolean(res.notYet), msg: res.msg });
          }
        } catch { /* ignore */ }
      }
    }

    stageEntries.push({
      stage: i + 1,
      title: st.title || '',
      predict: Boolean(st.predict),
      boss: Boolean(st.encounter),
      typed: Boolean(st.entry),
      prompt: st.prompt || '',
      choice,
      briefing,
      tour,
      hints: (st.hints || []).map(h => (typeof h === 'string' ? h : String(h?.text ?? h ?? ''))),
      errors,
      reward: extractReward(st.reward),
      hasSolution: solutions[i] !== undefined,
      screenshots: { before: null, after: null, explainer: null }
    });
  }

  return {
    key: q.key,
    unit: q.worldId,
    questId: q.id,
    worldName: world?.world || q.worldId,
    title: q.title || q.id,
    mystery: mysteryFor?.(q.key) || '',
    debrief: mod.DEBRIEF || null,
    storyDebrief: story?.slides ? story.slides.map(sl => ({ speaker: sl.speaker || 'Vess', text: sl.text || sl.body || '' })) : null,
    stages: stageEntries
  };
}

/** Render a quest extraction object as readable Markdown. */
function renderMarkdown(data) {
  const lines = [];
  lines.push(`# ${data.key} — ${data.title} (${data.worldName})`);
  lines.push('');
  if (data.mystery) {
    lines.push(`**Question card:** ${data.mystery}`);
    lines.push('');
  }
  for (const s of data.stages) {
    const tags = [s.predict && 'predict', s.boss && 'boss', s.typed && 'typed'].filter(Boolean).join(', ');
    lines.push(`## Stage ${s.stage}: ${s.title}${tags ? ` [${tags}]` : ''}`);
    lines.push('');
    lines.push(`**Prompt:** ${s.prompt}`);
    if (s.choice) lines.push(`**Choices (${s.choice.label || 'Pick'}):** ${s.choice.options.join(' | ')}`);
    lines.push('');

    if (s.tour.length) {
      lines.push('### Tour');
      for (const t of s.tour) {
        const prefix = t.isBriefing ? `Step ${t.step} (${t.speaker || 'Vess'} briefing)` : `Step ${t.step} (${t.title})`;
        lines.push(`- **${prefix}:** ${t.text}`);
        if (t.worked?.steps) {
          lines.push(`  - Worked example — Find: ${t.worked.find}`);
          for (const ws of t.worked.steps) lines.push(`    - \`${ws.tex}\` — ${ws.say}`);
        }
      }
      lines.push('');
    }

    if (s.hints.length) {
      lines.push('### Hints');
      s.hints.forEach((h, idx) => lines.push(`${idx + 1}. ${h}`));
      lines.push('');
    }

    lines.push('### Error Messages');
    if (s.errors.blank) lines.push(`- **Blank submit${s.errors.blank.notYet ? ' (notYet)' : ''}:** ${s.errors.blank.msg}`);
    for (const m of s.errors.misses) lines.push(`- **Miss${m.notYet ? ' (notYet)' : ''}:** ${m.msg}`);
    const seen = new Set([s.errors.blank?.msg, ...s.errors.misses.map(m => m.msg)].filter(Boolean));
    for (const sm of s.errors.staticMessages) {
      if (!seen.has(sm)) lines.push(`- **Other check():** ${sm}`);
    }
    if (!s.errors.blank && !s.errors.misses.length && !s.errors.staticMessages.length) lines.push('- *(none)*');
    lines.push('');

    if (s.reward) {
      lines.push('### Reward');
      if (s.reward.title) lines.push(`- **Title:** ${s.reward.title}`);
      if (s.reward.log) lines.push(`- **Log:** ${s.reward.log}`);
      if (s.reward.body) lines.push(`- **Body:** ${s.reward.body}`);
      if (s.reward.math) {
        lines.push(`- **Math explainer (Find):** ${s.reward.math.find}`);
        for (const ms of s.reward.math.steps || []) lines.push(`  - \`${ms.tex}\` — ${ms.say}`);
      } else if (s.reward.anim) {
        lines.push(`- **Visual animation:** \`${typeof s.reward.anim === 'string' ? s.reward.anim : JSON.stringify(s.reward.anim)}\``);
      } else if (s.reward.model) {
        lines.push(`- **3D model:** \`${JSON.stringify(s.reward.model)}\``);
      }
      lines.push('');
    }

    if (s.screenshots.before || s.screenshots.after || s.screenshots.explainer) {
      lines.push('### Screenshots');
      if (s.screenshots.before) lines.push(`- Before solve: ![Before solve](${s.screenshots.before})`);
      if (s.screenshots.after) lines.push(`- After solve: ![After solve](${s.screenshots.after})`);
      if (s.screenshots.explainer) lines.push(`- Explainer: ![Explainer](${s.screenshots.explainer})`);
      lines.push('');
    }
  }

  if (data.debrief || data.storyDebrief) {
    lines.push('## Debrief');
    if (data.debrief?.title) lines.push(`**${data.debrief.title}**`);
    if (data.debrief?.body) lines.push(data.debrief.body);
    if (data.storyDebrief?.length) {
      for (const sl of data.storyDebrief) lines.push(`- **${sl.speaker}:** ${sl.text}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

// 1. Extract all static data in Node first
const extracted = [];
for (const t of targets) {
  const [qpath, st] = t.split(':');
  const stageFilter = st ? st.split(',').map(Number) : null;
  const data = await extractStaticQuest(qpath, stageFilter);
  extracted.push({ data, stageFilter });
}

// 2. Capture before-solve, after-solve, and explainer screenshots in Playwright (unless --text-only)
if (!textOnly) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
  });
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

  async function settled(timeout) {
    await page.waitForFunction(mode => {
      const ls = document.querySelector('.loading-screen.is-active');
      if (ls && ls.offsetParent !== null && getComputedStyle(ls).opacity !== '0') return false;
      if (mode === 'off') return true;
      const v = window.__activeBenchViewer;
      return Boolean(v && v.leaning && v.isLeanSettled?.());
    }, MODE, { timeout, polling: 250 }).catch(() => console.log('  (not settled: shot anyway)'));
    await page.waitForTimeout(900);
  }

  for (const { data } of extracted) {
    const { unit, questId } = data;
    await page.evaluate(({ unit, questId }) => {
      window.__prevLqRunner = window.__lqRunner || null;
      window.__skipVoyage = true;
      if (window.__goDirect) window.__goDirect(`${unit}/${questId}`);
      else window.location.hash = `#/learn/${unit}/${questId}`;
    }, { unit, questId });

    try {
      await page.waitForFunction(
        () => window.__lqRunner && window.__lqRunner !== window.__prevLqRunner && document.querySelector('.lq-tstrip, .lq-prompt'),
        null,
        { timeout: 60000, polling: 200 }
      );
    } catch {
      console.log('  no bench', data.key);
      continue;
    }
    await settled(240000);
    await dismiss(400);

    for (const st of data.stages) {
      const s = st.stage;
      await page.evaluate(k => window.__lqStage?.(k), s);
      await page.waitForTimeout(WAIT);
      await dismiss(500);
      await settled(20000);

      // 1. Bench before solve
      const beforeFile = `${unit}-${questId}-s${s}-before.png`;
      await page.screenshot({ path: path.join(out, beforeFile) });
      st.screenshots.before = beforeFile;

      // 2. Apply SOLUTIONS[s - 1] to the live bench
      const solved = await page.evaluate(async ({ key, idx }) => {
        const r = window.__lqRunner;
        if (!r) return false;
        const { allQuests } = await import('/src/learn/curriculum.js');
        const MODEL = await import('/src/learn/table/model.js');
        const q = allQuests().find(x => x.key === key);
        if (!q) return false;
        const mod = await q.module();
        const sol = mod.SOLUTIONS?.[idx];
        if (sol === undefined) return false;
        if (Array.isArray(sol) && r.state()?.table) {
          for (const step of sol) {
            for (const action of MODEL.expandStep(r.state().table, step, 'tap')) {
              r.act(action);
            }
          }
        } else if (sol && typeof sol === 'object') {
          r.setState(sol);
        }
        return true;
      }, { key: data.key, idx: s - 1 });

      if (solved) {
        await page.waitForTimeout(WAIT);
        await settled(15000);

        // 3. Bench after solve (before reward overlay covers it)
        const afterFile = `${unit}-${questId}-s${s}-after.png`;
        await page.screenshot({ path: path.join(out, afterFile) });
        st.screenshots.after = afterFile;

        // 4. Submit to open reward card & capture math/visual explainer static image
        if (st.reward?.explainerKind) {
          await page.evaluate(() => window.__lqRunner?.submit?.());
          await page.waitForSelector('.lq-reward', { timeout: 10000 }).catch(() => {});

          if (st.reward.explainerKind === 'math') {
            await page.waitForSelector('.lq-mathx', { timeout: 5000 }).catch(() => {});
            // Reveal every step so the static image shows the complete worked derivation
            await page.evaluate(() => {
              for (let k = 0; k < 20; k++) {
                const btn = document.querySelector('.lq-mathx .lq-mathx-next');
                if (!btn || btn.dataset.mathx === 'again') break;
                btn.click();
              }
            });
            await page.waitForTimeout(300);
            const mathEl = await page.$('.lq-mathx');
            const expFile = `${unit}-${questId}-s${s}-explainer.png`;
            if (mathEl) await mathEl.screenshot({ path: path.join(out, expFile) });
            else await page.screenshot({ path: path.join(out, expFile) });
            st.screenshots.explainer = expFile;
          } else {
            // Visual animation (`reward.anim`) or 3D model (`reward.model`): wait for a representative frame
            await page.waitForTimeout(ANIM_WAIT);
            const rewardEl = await page.$('.lq-reward');
            const expFile = `${unit}-${questId}-s${s}-explainer.png`;
            if (rewardEl) await rewardEl.screenshot({ path: path.join(out, expFile) });
            else await page.screenshot({ path: path.join(out, expFile) });
            st.screenshots.explainer = expFile;
          }
        }
      }
      console.log('  extracted', unit, questId, `s${s}`, st.screenshots);
    }
  }
  await browser.close();
}

// 3. Write JSON and Markdown per bench
for (const { data } of extracted) {
  const base = `${data.unit}-${data.questId}`;
  fs.writeFileSync(path.join(out, `${base}.json`), JSON.stringify(data, null, 2) + '\n');
  fs.writeFileSync(path.join(out, `${base}.md`), renderMarkdown(data));
  console.log(`wrote ${path.join(out, base)}.json and .md (${data.stages.length} stage(s))`);
}

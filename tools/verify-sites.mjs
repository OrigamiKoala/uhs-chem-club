#!/usr/bin/env node
/**
 * verify-sites.mjs — The game's own pages open, save and reopen a chamber site.
 *
 * `verify:chamber` works the stages; this works what is around them. The practice site (`sites/_template`) stands in for Thornmere's first
 * site, so the check does not wait for a real one: the quest page mounts it, stages are saved, a shut station sends the player back, the
 * next station opens, a finished site opens the next site, and the world's list links each open station. Also the demo page and `#/quest`.
 */
import { installMiniDom, setBox } from './lib/mini-dom.mjs';

const { document, frame } = installMiniDom(); document.compatMode = 'CSS1Compat'; setBox(1440, 900);
const bad = []; let count = 0; const ok = (yes, msg) => { count++; if (!yes) bad.push(msg); return yes; };
globalThis.fetch = async () => { throw new Error('offline'); };

const { tierManager } = await import('../src/three/tier.js'); tierManager.currentTier = 'T1';
const { session } = await import('../src/session.js'); session.startGuest?.();
const { getWorld } = await import('../src/learn/curriculum.js');
const P = await import('../src/learn/progress.js');
const St = await import('../src/learn/chamber/stations.js');
const { renderQuestRowHtml } = await import('../src/screens/learn-world.js');
const { renderLearnQuest, disposeLearnQuest } = await import('../src/screens/learn-quest.js');

const world = getWorld('unit13'); const [one, two] = world.quests; const template = await import('../src/learn/sites/_template/index.js');
const SECTIONS = [{ ...template.CHART.sections[0], station: 0 }, { ...template.CHART.sections[1], station: 1 }];
const [A, B] = SECTIONS.map(s => s.stages);
Object.assign(one, { status: 'live', sections: SECTIONS, stageCount: A + B, module: () => import('../src/learn/sites/_template/index.js') });
Object.assign(two, { status: 'live', module: () => import('../src/learn/sites/_template/index.js') });
world.status = 'live';

const host = document.createElement('div'); document.body.appendChild(host);
const settle = async () => { for (let k = 0; k < 40; k++) { await new Promise(r => setTimeout(r, 0)); frame(1 / 30); } };
const open = async questId => { window.location.hash = `#/learn/unit13/${questId}`; renderLearnQuest(host, { worldId: 'unit13', questId }); await settle(); return window.location.hash; };
const mounted = () => Boolean(host.querySelector('[data-do="go"]'));

const row = () => { const e = document.createElement('ul'); e.innerHTML = renderQuestRowHtml(world, one, one.id, { compact: true }); return { links: e.querySelectorAll('a.learn-station-key').map(a => a.dataset.questId).join(), shut: e.querySelectorAll('.learn-station-key.is-shut').length }; };

const [k1, k2] = St.benchKeys(one);
{ const r = row(); ok(r.links === k1 && r.shut === 1, `the list links ${r.links || 'nothing'} and shuts ${r.shut} stations at the start`); }
ok(k1 === 's1-basics@1' && k2 === 's1-basics@2', `the site's stations are ${St.benchKeys(one)}`);
ok(St.benchStatus(world, k1) === 'open' && St.benchStatus(world, k2) === 'locked', 'the first station is not open, or the second is not shut');
ok(P.questStatus(world, two) === 'locked', 'the second site is open before the first is done');
ok(await open(k2) === '#/learn/unit13' && !host.querySelector('[data-do="go"]'), 'a shut station can be opened by its address');
ok(await open(k1) === `#/learn/unit13/${k1}` && mounted(), 'the first station does not mount');
ok(!host.querySelector('.learn-host-bar'), 'the bench bar is drawn over the chamber');
disposeLearnQuest();
await open(one.id); ok(mounted(), 'the plain site address does not open the station to work at next'); disposeLearnQuest();

for (let n = 0; n < A; n++) P.markStage('unit13', one.id, n);
ok(St.isBenchComplete(world, k1) && !St.isBenchComplete(world, k2), 'a finished section does not finish its station');
ok(St.benchStatus(world, k2) === 'open', 'finishing a station does not open the next');
{ const r = row(); ok(r.links === `${k1},${k2}` && r.shut === 0, `the list links ${r.links} once both stations are open`); }
ok(St.stationStart(one, 1) === A, 'the second station does not start at its own first stage'); ok(St.benchFor(one) === k2, 'the site does not send the player to the next station');
ok(await open(k2) === `#/learn/unit13/${k2}` && mounted(), 'the second station does not mount once open');
ok(P.questStatus(world, two) === 'locked', 'the second site opens before the first one\'s boss is beaten'); disposeLearnQuest();

for (let n = A; n < A + B; n++) P.markStage('unit13', one.id, n); P.markQuestComplete('unit13', one.id);
ok(P.isQuestComplete(one) && P.questStatus(world, two) === 'open', 'finishing the first site does not open the second');
ok(await open(k1) === `#/learn/unit13/${k1}` && mounted(), 'a finished station cannot be replayed'); disposeLearnQuest();

{ const { renderDemo } = await import('../src/screens/demo.js'); window.location.hash = '#/demo'; host.innerHTML = ''; renderDemo(host); await settle(); ok(mounted(), 'the demo does not mount');
  // Leaving it: the listener is on the window, and the 3D view (a stand-in here) goes back to the stage, whichever of the two moved first.
  const { stage } = await import('../src/three/stage.js');
  for (const mode of ['quest', 'ship']) {
    renderDemo(host); await settle(); let gone = 0; stage.activeQuestViewer = { dispose() { gone++; } }; stage.mode = mode;
    for (const f of [...(window.on.hashchange || [])]) f(); ok(gone === 1 && !stage.activeQuestViewer, `leaving the demo keeps its 3D view (${mode})`); ok(stage.mode !== 'quest', 'the stage still thinks it is in the demo'); if (mode === 'ship') ok(stage.mode === 'ship', 'leaving the demo pulls the stage off the ship');
  }
  window.location.hash = '#/'; }
{ const src = (await import('node:fs')).readFileSync(new URL('../src/router.js', import.meta.url), 'utf8'); ok(/'\/quest':[^\n]*#\/contracts/.test(src), 'an old #/quest link does not lead to the contracts board'); }

if (bad.length) { console.error(`verify:sites: ${bad.length} of ${count} checks failed\n`); for (const b of bad) console.error(`  ${b}`); process.exit(1); }
console.log(`verify:sites: ${count} checks passed.`); process.exit(0);

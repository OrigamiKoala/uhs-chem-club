/**
 * verify-galaxy.mjs — the star map's chart is laid out, hit and DRAWN in Node.
 *
 * A chart that overlaps its own worlds, hides one off the edge, cannot be
 * tapped, or throws on the phone's canvas size is a blank screen in a
 * student's hands, so each of those is a failure here.
 *
 * Run with `npm run verify:galaxy`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeCtx } from './lib/ctx-stub.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
const fail = m => { console.error(`  FAIL ${m}`); failures++; };
const ok = m => console.log(`  ok   ${m}`);

const G = await import('../src/ui/galaxy-map.js');
const { WORLDS } = await import('../src/learn/curriculum.js');
const { EPISODES } = await import('../src/story/saga.js');

const list = WORLDS.map(w => ({ id: w.id, act: EPISODES[w.id]?.act || 'act1' }));
const systems = G.layoutSystems(list);
const lanes = G.layoutLanes(systems);

/* ---- layout ---- */
{
  systems.length === 15 ? ok('15 systems, one a Learn world') : fail(`expected 15 systems, got ${systems.length}`);
  lanes.length === systems.length - 1 ? ok('one jump lane between each pair on the road') : fail('lane count wrong');

  let min = Infinity;
  for (let i = 0; i < systems.length; i++) for (let j = i + 1; j < systems.length; j++) {
    min = Math.min(min, Math.hypot(systems[i].x - systems[j].x, systems[i].y - systems[j].y));
  }
  min >= 60 ? ok(`no two worlds closer than ${Math.round(min)} units`) : fail(`two worlds only ${Math.round(min)} units apart`);

  const out = systems.filter(s => s.x < 70 || s.x > G.GALAXY_W - 70 || s.y < 50 || s.y > G.GALAXY_H - 50);
  out.length ? fail(`worlds too near the edge: ${out.map(s => s.id)}`) : ok('every world sits inside the chart with room for its label');

  // Distributed across multiple scattered star systems (no central black-hole track).
  const starIds = new Set(systems.map(s => s.system?.id).filter(Boolean));
  starIds.size >= 4 ? ok(`worlds distributed across ${starIds.size} star systems`) : fail(`expected >= 4 star systems, got ${starIds.size}`);

  // Star systems and planets are static (no orbital or drift animation).
  const s0 = G.starPos(systems[0].system, 0);
  const s1 = G.starPos(systems[0].system, 5000);
  Math.hypot(s1.x - s0.x, s1.y - s0.y) === 0 ? ok('star systems remain static over time') : fail('star systems moved over time');

  const p0 = G.planetPos(systems[0], 0);
  const p1 = G.planetPos(systems[0], 5000);
  Math.hypot(p1.x - p0.x, p1.y - p0.y) === 0 ? ok('planets remain static around their stars over time') : fail('planets moved over time');

  const a = JSON.stringify(G.layoutSystems(list));
  a !== JSON.stringify(G.layoutSystems(list)) ? ok('layout generates a new random positioning on each open') : fail('layout is identical on every open');
  const sA = JSON.stringify(G.layoutSystems(list, 'verify-seed'));
  sA === JSON.stringify(G.layoutSystems(list, 'verify-seed')) ? ok('seeded layout is deterministic when a seed is given') : fail('seeded layout is not deterministic');
}

/* ---- every world has a look ---- */
{
  const missing = list.filter(s => !G.WORLD_LOOK[s.id]).map(s => s.id);
  missing.length ? fail(`worlds with no planet look: ${missing}`) : ok('every system has its own planet palette');
  const kinds = new Set(list.map(s => G.lookFor(s.id).kind));
  kinds.size === list.length ? ok('no two worlds share a surface painter') : fail('two worlds share a surface kind');
}

/* ---- hit testing, at the phone view and the wide view ---- */
for (const [w, h] of [[340, 280], [960, 560]]) {
  const fit = G.fitScale(w, h);
  const views = [
    { k: fit, cx: G.GALAXY_W / 2, cy: G.GALAXY_H / 2 },
    G.clampView({ k: fit * 3, cx: systems[7].x, cy: systems[7].y }, w, h)
  ];
  let bad = 0;
  views.forEach((view, vi) => {
    for (const s of systems) {
      const p = G.worldToScreen(view, w, h, s.x, s.y);
      if (p.x < 0 || p.y < 0 || p.x > w || p.y > h) continue; // off screen at this zoom
      const hit = G.hitSystem(systems, view, w, h, p.x, p.y);
      if (!hit || hit.id !== s.id) bad++;
    }
    // round trip
    const s = systems[3];
    const p = G.worldToScreen(view, w, h, s.x, s.y);
    const back = G.screenToWorld(view, w, h, p.x, p.y);
    if (Math.hypot(back.x - s.x, back.y - s.y) > 1e-6) bad++;
  });
  bad ? fail(`${w}x${h}: ${bad} hit-test failure(s)`) : ok(`${w}x${h}: every visible world is tappable at its own centre, and screen <-> world round-trips`);

  const pr = G.planetPx(views[0], w, h);
  pr >= 5 ? ok(`${w}x${h}: a planet is ${pr.toFixed(1)} px at full view (never a speck)`) : fail('planet too small to tap');
}

/* ---- draw it ---- */
{
  const states = ['complete', 'open', 'locked', 'charted'];
  const nodes = systems.map((s, i) => {
    const w = WORLDS.find(x => x.id === s.id);
    return {
      ...s, code: w.code, name: w.world, place: w.place,
      state: states[i % 4],
      quests: w.quests.map((q, n) => ({ done: n % 2 === 0, live: true }))
    };
  });
  for (const [w, h, label] of [[340, 280, 'phone'], [960, 560, 'wide']]) {
    const fit = G.fitScale(w, h);
    const p4 = G.planetPos(systems[4], 1234);
    const p14 = G.planetPos(systems[13], 1234);
    for (const [vlabel, view] of [
      ['whole map', { k: fit, cx: G.GALAXY_W / 2, cy: G.GALAXY_H / 2 }],
      ['zoomed in', G.clampView({ k: fit * 4.2, cx: p4.x, cy: p4.y }, w, h)],
      ['zoomed far', G.clampView({ k: fit * 9, cx: p14.x, cy: p14.y }, w, h)]
    ]) {
      const ctx = makeCtx(w, h);
      let threw = null;
      try {
        G.drawGalaxy(ctx, { nodes, lanes, view, w, h, time: 1234, animate: true, selectedId: nodes[4].id, hoverId: nodes[6].id, acts: [{ id: 'act1', label: 'Act I' }, { id: 'act4', label: 'Act IV' }] });
      } catch (e) { threw = e; }
      const st = ctx.stats;
      const minCalls = vlabel === 'whole map' ? 300 : vlabel === 'zoomed far' ? 30 : 80;
      if (threw) fail(`${label} ${vlabel}: draw threw ${threw.stack?.split('\n')[1] || threw}`);
      else if (st.nan) fail(`${label} ${vlabel}: ${st.nan} NaN coordinate(s)`);
      else if (st.calls < minCalls) fail(`${label} ${vlabel}: only ${st.calls} draw calls`);
      else ok(`${label} ${vlabel}: drawn (${st.calls} calls, no NaN)`);
      if (label === 'wide' && vlabel === 'whole map') {
        const names = nodes.filter(n => st.text.includes(n.name.toUpperCase()));
        names.length === nodes.length ? ok('wide whole map prints every world\'s name') : fail(`names missing from the wide chart: ${nodes.filter(n => !st.text.includes(n.name.toUpperCase())).map(n => n.name)}`);
      }
    }
  }
  // 3D terminal overlay size (538x330): every world name must stay visible regardless of which world is selected.
  {
    const w = 538; const h = 330;
    const view = { k: G.fitScale(w, h), cx: G.GALAXY_W / 2, cy: G.GALAXY_H / 2 };
    let missing = [];
    for (const sel of [nodes[0].id, nodes[5].id, nodes[13].id]) {
      const ctx = makeCtx(w, h);
      G.drawGalaxy(ctx, { nodes, lanes, view, w, h, time: 0, animate: false, selectedId: sel });
      const miss = nodes.filter(n => !ctx.stats.text.includes(n.name.toUpperCase())).map(n => n.name);
      if (miss.length) missing.push(`${sel}: ${miss.join(', ')}`);
    }
    missing.length === 0 ? ok('3D terminal (538x330) prints all 15 world names regardless of selection') : fail(`names dropped at 538x330: ${missing.join(' | ')}`);
  }
}

/* ---- nothing printed on the chart covers anything else, whatever the random layout, size or zoom ---- */
{
  const named = WORLDS.map(w => ({ id: w.id, act: EPISODES[w.id]?.act || 'act1', name: w.world, code: w.code, place: w.place }));
  const meet = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const covers = (b, x, y, r) => Math.hypot(Math.max(b.x0, Math.min(x, b.x1)) - x, Math.max(b.y0, Math.min(y, b.y1)) - y) < r;
  const bad = new Set();
  const LAYOUTS = 40;
  for (let seed = 0; seed < LAYOUTS; seed++) {
    const nodes = G.layoutSystems(named, `labels-${seed}`);
    for (const [w, h] of [[538, 330], [538, 355], [960, 560], [1072, 544], [340, 280]]) {
      for (const zoom of [1, 1.7, 3, 6]) {
        const view = { k: G.fitScale(w, h) * zoom, cx: G.GALAXY_W / 2, cy: G.GALAXY_H / 2 };
        const where = `layout ${seed}, ${w}x${h}, zoom ${zoom}`;
        const r = G.planetPx(view, w, h);
        const labels = G.placeLabels(nodes, view, w, h, { selectedId: nodes[seed % nodes.length].id });
        const all = [...labels.entries()];
        if (all.length !== nodes.length) bad.add(`${where}: ${nodes.length - all.length} label(s) left off`);
        all.forEach(([id, a], i) => {
          for (const [other, b] of all.slice(i + 1)) if (meet(a, b)) bad.add(`${where}: ${id} over ${other}`);
          for (const n of nodes) if (covers(a, n.x * view.k, n.y * view.k, r)) bad.add(`${where}: ${id}'s label on planet ${n.id}`);
          for (const n of nodes) if (covers(a, n.system.baseX * view.k, n.system.baseY * view.k, 4)) bad.add(`${where}: ${id}'s label on a star`);
        });
      }
    }
  }
  bad.size
    ? fail(`star map labels overlap or are missing (${bad.size}): ${[...bad].slice(0, 6).join(' | ')}`)
    : ok(`${LAYOUTS} random layouts at 5 sizes and 4 zooms: every label printed, none over another, a planet or a star`);
}

/* ---- sizing & CSS aspect-ratio guard ---- */
{
  // 2D desktop (screen-container): chart must stay tall enough for overlap-free labels (fitScale >= 0.6).
  const h2d = G.computeChartHeight(1072, { inTerminal: false, viewportHeight: 800 });
  const k2d = G.fitScale(1072, h2d);
  h2d >= 420 && k2d >= 0.6
    ? ok(`2D desktop (1072px wide, 800px tall viewport): chart height ${h2d}px, fitScale ${k2d.toFixed(2)}`)
    : fail(`2D desktop chart too crushed: height=${h2d}px, fitScale=${k2d.toFixed(2)}`);

  const hTerm = G.computeChartHeight(538, { inTerminal: true, roomInTerminal: 426 });
  hTerm >= 300 && hTerm <= 426
    ? ok(`3D terminal (538px wide): chart height ${hTerm}px fits above plate`)
    : fail(`3D terminal chart height unexpected: ${hTerm}px`);

  const hPhone = G.computeChartHeight(350, { inTerminal: false, viewportHeight: 667 });
  hPhone >= 280 && hPhone <= 340
    ? ok(`2D portrait phone (350px wide): chart height ${hPhone}px`)
    : fail(`2D portrait phone chart height unexpected: ${hPhone}px`);

  const hLand = G.computeChartHeight(520, { isLandscapePhone: true, roomInLandscape: 240 });
  hLand === 240
    ? ok(`landscape phone: chart height ${hLand}px matches available glass`)
    : fail(`landscape phone chart height unexpected: ${hLand}px`);

  // CSS must never set a non-zero min-height on .galaxy-canvas (which stretches the backing buffer vertically).
  const css = fs.readFileSync(path.join(root, 'src/styles/galaxy.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const badMinH = [...css.matchAll(/\.galaxy-canvas\s*\{[^}]*min-height\s*:\s*([^;}\s]+)/g)]
    .map(m => m[1])
    .filter(v => !/^0(px|rem|em|%)?$/.test(v));
  badMinH.length === 0
    ? ok('galaxy.css does not set a non-zero min-height on .galaxy-canvas')
    : fail(`galaxy.css sets non-zero min-height on .galaxy-canvas (${badMinH.join(', ')}), which stretches the canvas`);
}

/* ---- the screen wires it, and it cannot pay XP ---- */
{
  const star = fs.readFileSync(path.join(root, 'src/screens/starmap.js'), 'utf8');
  /mountGalaxyMap/.test(star) && /data-galaxy-root/.test(star) ? ok('the star map screen mounts the chart') : fail('starmap.js does not mount the chart');
  for (const f of ['src/ui/galaxy-map.js']) {
    const src = fs.readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    /addXp|gradeStage|completeQuest|recordProgress|api\.|session\./.test(src) ? fail(`${f} reads or writes game state`) : ok(`${f} reads no game state of its own`);
    /shadowBlur|shadowColor/.test(src) ? fail(`${f} draws a glow`) : ok(`${f} draws no glow`);
  }
}

if (failures) { console.log(`\nGALAXY FAILED (${failures})`); process.exit(1); }
console.log('\nGALAXY OK');
process.exit(0);

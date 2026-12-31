#!/usr/bin/env node
/**
 * verify-intros.mjs — the quests' opening scenes and the damage they leave, at 3D On (`src/three/mystery/`) and 3D Off
 * (`src/pixel/intro-scene.js`), from the one set of data (`src/npc/intros/`).
 *
 *   WORDS     every walk-up quest has a scene; the person in it is the one who writes the email after it, so nobody writes out of
 *             the blue; lines are short, plain, without "!", emoji, machine-sounding phrases or a trade word the player has not met;
 *             each speaker says something of their own (I, my), not only a report; no line is used twice.
 *   PACE      at most 9 seconds of a scene have nothing to read, and most of that is the event itself.
 *   EVENT     what happened can be seen: every event is drawn by both games, looks different after than before in both, runs
 *             at any moment without a bad number, and no two in a world look the same.
 *   PLACE     each stands clear of walls, bays, posts, leads' ground and the others; every camera can see what it is for and has room
 *             round it; the speaker's marks are on the crew's walk.
 *   PLAYING   every scene played start to finish in both games: a shot is only ever cut to in the black, the camera stays where it is
 *             but for a slow drift, and nobody (speaker, figure or passer-by) is ever seen to jump, appear or vanish. After it the
 *             damage is still there, the player is at the bench, the crew are on their rounds; it goes when the quest is solved.
 *
 *   node tools/verify-intros.mjs [world ...]      each world in its own process, three at a time
 */
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
const { installDomShim } = await import('./lib/dom-shim.mjs');
installDomShim({ tier: 'T4' });

const args = process.argv.slice(2), at = args.indexOf('--one'), one = at >= 0 ? args[at + 1] : null;
let errors = 0;
const fail = m => { errors++; console.log(`  FAIL ${m}`); };
const ok = m => console.log(`  ok   ${m}`);
const { INTRO_WORLDS } = await import('../src/npc/intros.js');
const { SPOTS } = await import('../src/npc/intros/spots.js');
const { EVENTS, shotsOf, quietSeconds } = await import('../src/npc/intros/scene-plan.js');
const { CREW_WORLDS, walkFor } = await import('../src/npc/crews.js');

if (one) await world(one);
else {
  const picks = INTRO_WORLDS.filter(w => !args.length || args.includes(w.key));
  console.log('Opening scenes\n');
  await data(picks);
  const todo = picks.filter(w => Object.keys(w.intros).length).map(w => w.key);
  let scenes = 0;
  const next = async () => {
    for (let k = todo.shift(); k; k = todo.shift()) await new Promise(res => {
      const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', k]);
      let out = '', err = '';
      p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
      p.on('close', code => {
        const n = /^PLAYED (\d+)$/m.exec(out);
        process.stdout.write(out.replace(/^PLAYED .*\n/m, ''));
        if (n) scenes += Number(n[1]);
        if (code || !n) { errors++; if (!/FAIL/.test(out)) console.log(`  FAIL ${k}: ${err.trim().split('\n').slice(-6).join('\n       ')}`); }
        res();
      });
    });
  };
  await Promise.all(Array.from({ length: Math.min(3, cpus().length) }, next));
  if (!errors) ok(`${scenes} scenes placed and played in both games: nobody seen to jump or vanish, the damage left standing until the quest is solved`);
}
if (errors) { console.log(`\nINTROS FAILED (${errors} errors)`); process.exit(1); }
if (!one) console.log('\nIntros verified.');
process.exit(0);

/* ------------------------------------------------------------------ words, pace, events */

async function data(worlds) {
  const { QUEST_STORY } = await import('../src/story/quest-story.js');
  const { WORLDS } = await import('../src/learn/curriculum.js');
  const { makeKit, buildProp, PROP_KINDS } = await import('../src/three/mystery/props.js');
  const { makeEffect, effectFits, EFFECT_KINDS } = await import('../src/three/mystery/effects.js');
  const { buildEvent } = await import('../src/three/mystery/events.js');
  const { pixelEvent, Pen, PIXEL_KINDS } = await import('../src/pixel/intro-events.js');
  const { PixelCtx } = await import('./lib/pixel-ctx.mjs');
  const { readdirSync, readFileSync } = await import('node:fs');
  const writer = new Map();
  for (const f of readdirSync(new URL('../src/npc/messages/', import.meta.url)).filter(f => f.endsWith('.js'))) {
    for (const v of Object.values(await import(`../src/npc/messages/${f}`))) for (const m of Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []) if (m?.questKey && m.fromId) writer.set(m.questKey, m.fromId);
  }
  const words = s => String(s).trim().split(/\s+/).length, sentences = s => (String(s).match(/[.!?]+(?=\s|$)/g) || []).length;
  const JARGON = /\b(dispatch|rig|rigs|rigged|rigging|off-world|off world|shuttle|shuttles|freighter|freighters|relay|relays|console|transmitter|beacon|beacons|clearance|transmitted|hull|hatch|bay|pad|pads|landing pad|skiff|skiffs|barge|barges|outpost|colony|headquarters|bunk|bunkhouse|sector|sub-zero|cistern|cisterns|dike|dikes|quay|bollard|gantry|sluice|manifold|impeller|flange|turnbuckle|turnbuckles|condensate|calipers|manifest|manifests|breaker|breakers|feeder|winch|winches|pylon|pylons|carapace|vessel|signal strip|signal hut|tally|tallyman|reagent)\b/i;
  const MACHINE = /—|–|;|\bnot just\b|\bisn[’']t just\b|\btestament\b|\bdelve\b|\bcrucial\b|\bvital\b|\bseamless|\bunravel|\bmore than ever\b|\bat stake\b|\bevery second counts\b|\brace against\b|\bcounting on (you|us)\b|\btapestry\b|\bensure\b|\butiliz|\bmoreover\b|\bfurthermore\b|\bit[’']s not (about )?[^.]*, it[’']s\b|\bwe need your help\b/i;
  // The sprites every puff, spark and flame is made of: their size has to be in the position handed back (nothing showed until 2026-12-30).
  const sprites = readFileSync(new URL('../src/three/gpu/points.js', import.meta.url), 'utf8').match(/function pointsSetupVertex[\s\S]*?\n}/)?.[0] || '';
  if (!/return vec4\(mvp\.xy\.add\(off\)/.test(sprites) || /addAssign/.test(sprites.replace(/\/\/.*/g, ''))) fail('gpu/points.js: a sprite\'s size must be part of the position it returns, or steam, smoke and fire are drawn with no size');
  const kit = makeKit(), said = new Map();
  let n = 0, quiet = 0;
  for (const iw of worlds) {
    const cfg = CREW_WORLDS.find(w => w.key === iw.key), crew = new Set(cfg?.crew.map(c => c.id));
    if (!cfg) { fail(`${iw.key}: not a crew world`); continue; }
    const W = WORLDS.find(w => w.id === iw.worldId), looks = [];
    if (Object.keys(iw.intros).length) for (const q of W.quests) if (q.status === 'live' && q.arena !== 'boss' && !q.optional && QUEST_STORY[`${iw.worldId}/${q.id}`]?.mystery && !iw.intros[q.id]) fail(`${iw.worldId}/${q.id}: opens with no scene`);
    for (const [q, s] of Object.entries(iw.intros)) {
      const key = `${iw.worldId}/${q}`, story = QUEST_STORY[key];
      n++;
      if (!story?.mystery) { fail(`${key}: no such quest, or no question to ask`); continue; }
      if (q.startsWith('boss-')) fail(`${key}: a boss opens on its fight, not a scene`);
      if (!crew.has(s.who)) fail(`${key}: ${s.who} is not one of the crew`);
      if (writer.get(key) && writer.get(key) !== s.who) fail(`${key}: ${writer.get(key)} writes the email after it but ${s.who} is in the scene`);
      if (!Array.isArray(s.tell) || s.tell.length < 2 || s.tell.length > 3) fail(`${key}: a scene has two or three lines`);
      if (!/\b(I|I[’']\w+|my|me|we|our|us)\b/i.test((s.tell || []).join(' '))) fail(`${key}: the speaker says nothing of their own`);
      for (const line of s.tell || []) {
        if (words(line) > 25 || sentences(line) > 2) fail(`${key}: over 25 words or 2 sentences: "${line}"`);
        if (/!/.test(line) || /\p{Extended_Pictographic}/u.test(line)) fail(`${key}: "!" or an emoji: "${line}"`);
        for (const [re, what] of [[JARGON, 'a trade word'], [MACHINE, 'a machine-sounding phrase']]) { const m = line.match(re); if (m) fail(`${key}: ${what} "${m[0]}" in "${line}"`); }
        if (said.has(line)) fail(`${key}: says the same as ${said.get(line)}: "${line}"`);
        said.set(line, key);
      }
      for (const part of story.mystery.match(/[^.?]+[.?]+/g) || []) if (words(part) > 25) fail(`${key}: question sentence over 25 words`);
      const kind = s.event?.kind;
      if (!EVENTS[kind] || !PIXEL_KINDS.includes(kind)) { fail(`${key}: unknown event "${kind}"`); continue; }
      const idle = quietSeconds(s);
      quiet = Math.max(quiet, idle);
      if (idle > 9) fail(`${key}: ${idle.toFixed(1)} s with nothing to read (at most 9)`);
      if (EVENTS[kind] < idle * 0.45) fail(`${key}: most of its quiet time is not the event`);
      // 3D: any moment of it, and what is there after is not what was there before.
      try {
        const ev = buildEvent(kit, s.event, () => 0), marks = [];
        for (const [p, run] of [[0, 0], [0.13, 0.6], [0.5, 2], [0.86, 3], [1, null]]) {
          ev.set(p, 1.7, run);
          let m = state(ev.group);
          ev.set(p, 1.95, run);
          m = m.concat(state(ev.group));   // two moments of the clock: a lamp that blinks is lit in one of them
          if (m.some(v => !Number.isFinite(v))) { fail(`${key}: a bad number at ${p}`); break; }
          if (p === 0 || p === 1) marks.push(m);
        }
        const moved = marks[0].reduce((a, v, i) => a + (Math.abs(v - marks[1][i]) > 0.02 ? 1 : 0), 0);
        if (marks.length === 2 && moved < 2) fail(`${key}: in 3D it looks the same after as before`);
        for (const f of ['foot', 'size', 'height']) if (!(ev[f] > 0)) fail(`${key}: no ${f}`);
      } catch (err) { fail(`${key}: its 3D event throws: ${err.message}`); continue; }
      // Pixels: the same.
      const px = pixelEvent(s.event), pen = new Pen(), paint = (p, t = 1.7) => { const c = new PixelCtx(120, 96); px.flat(pen.at(c, 60, 66), p, t); c.globalAlpha = 1; px.up(pen.at(c, 60, 66), p, t, p < 1 ? 2 : null); if (c.odd) fail(`${key}: ${c.odd} bad pixels drawn at ${p}`); return c.rgb; };
      const before = paint(0), after = paint(1);
      paint(0.4);
      const changed = Math.max(differ(before, after), differ(paint(0, 1.95), paint(1, 1.95)));
      if (changed < 14) fail(`${key}: in pixels it looks the same after as before (${changed} pixels)`);
      for (const [o, rgb] of looks) if (differ(rgb, after) < 60) fail(`${key}: leaves the same picture as ${o}`);
      looks.push([q, after]);
    }
    for (const [i, def] of (iw.symptom?.props || []).entries()) {
      const label = `${iw.key} trouble ${i}`;
      if (!PROP_KINDS.includes(def.kind)) { fail(`${label}: unknown prop "${def.kind}"`); continue; }
      const prop = buildProp(kit, def.kind, def.opts || {});
      for (const e of def.effects || []) {
        if (!EFFECT_KINDS.includes(e.kind) || !effectFits(prop, e)) { fail(`${label}: effect "${e.kind}" does not fit a ${def.kind}`); continue; }
        const fx = makeEffect(kit, prop, e);
        for (let k = 0; k < 40; k++) fx.update(0.05, k * 0.05, k < 25);
      }
    }
    if (iw.symptom?.lamps && !['sputter', 'dim'].includes(iw.symptom.lamps)) fail(`${iw.key}: unknown lamp trouble "${iw.symptom.lamps}"`);
  }
  if (new Set(INTRO_WORLDS.map(w => w.style)).size !== INTRO_WORLDS.length) fail('two worlds share a STYLE line');
  if (!errors) ok(`${n} scenes: the one who speaks is the one who writes after, short plain lines, at most ${quiet.toFixed(1)} s with nothing to read, and what happened shows in both games`);
}

/** Pixels that are not the same colour in two pictures. */
function differ(a, b) { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; }

/** Everything about a group that shows, as numbers. */
function state(group) {
  const out = [];
  group.traverse(o => {
    out.push(o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.scale.x, o.scale.y, o.scale.z);
    if (o.isInstancedMesh) for (let i = 0; i < o.instanceMatrix.array.length; i += 7) out.push(o.instanceMatrix.array[i]);
    else if (o.geometry?.attributes?.position && o.userData.noMerge) for (let i = 0; i < o.geometry.attributes.position.array.length; i += 31) out.push(o.geometry.attributes.position.array[i]);
    if (o.material?.emissiveIntensity !== undefined) out.push(o.material.emissiveIntensity);
    if (o.material?.opacity !== undefined) out.push(o.material.opacity);
    if (o.material?.color?.r !== undefined) out.push(o.material.color.r, o.material.color.g);
  });
  return out;
}

/* ------------------------------------------------------------------ one world: places, and every scene played */

async function world(key) {
  const { sightOf, eventPoints, inTheWay, placer } = await import('./lib/scene-sight.mjs');
  const iw = INTRO_WORLDS.find(w => w.key === key), cfg = CREW_WORLDS.find(w => w.key === key), S = SPOTS[key];
  const mod = await import(`../src/three/${cfg.module}.js`);
  const { bayBoxes } = await import('../src/three/bench-bay.js');
  const { WalkGrid, bayRects, CrewSim } = await import('../src/npc/crew-sim.js');
  const { simPostsOf } = await import('../src/npc/crews.js');
  const { makeKit, buildProp } = await import('../src/three/mystery/props.js');
  const { buildEvent } = await import('../src/three/mystery/events.js');
  const w = new mod[cfg.className](null), walk = () => new WalkGrid(w, bayRects(w, bayBoxes), walkFor(cfg.key, w));
  const grid = walk(), sight = sightOf(w), kit = makeKit(), H = (x, z) => w.getTerrainHeight(x, z);
  const posts = Object.values(cfg.posts).map(p => p.pos), placed = [];
  const share = (c, pts) => pts.filter(p => sight.clear(c.slice(0, 3), p)).length / pts.length;
  const clearOf = (label, x, z, r) => {
    for (const p of posts) if (Math.hypot(p[0] - x, p[1] - z) < r + 0.6) fail(`${label} stands on a crew post`);
    for (const o of placed) if (Math.hypot(o.x - x, o.z - z) < o.r + r + 0.5) fail(`${label} overlaps ${o.label}`);
    placed.push({ x, z, r, label });
  };
  for (const [q, s] of Object.entries(iw.intros)) {
    const label = `${key}/${q}`, p = S?.quests?.[q];
    if (!p) { fail(`${label}: no place for it (node tools/npc/pick-spots.mjs ${key} --quest ${q})`); continue; }
    const [x, z] = p.pos, y = p.y ?? H(x, z), ev = buildEvent(kit, s.event, () => 0), put = placer(x, y, z, p.face);
    if (p.foot > 0 && Math.abs(p.foot - ev.foot) > 0.06) fail(`${label}: it has changed size since it was placed (${p.foot} then, ${ev.foot.toFixed(2)} now): pick its spot again`);
    clearOf(label, x, z, p.foot || 1);
    const site = w.data.sites.find(t => t.questId === q), a = site.approachPos || site.pos, d = Math.hypot(a[0] - x, a[2] - z);
    if (d > (s.at ? 60 : 32)) fail(`${label}: ${d.toFixed(0)} m from its bench`);
    if (p.foot > 0 && d < p.foot + 1.2) fail(`${label}: in the way of its bench`);
    const pts = eventPoints(ev, put), head = [p.mark[0], H(...p.mark) + 1.5, p.mark[1]];
    for (const [cam, least, look] of [['wide', 0.7, pts], ['after', 0.55, pts], ['close', 0.55, pts.slice(0, 5)]]) {
      const c = p.cams?.[cam];
      if (!c) { fail(`${label}: no ${cam} camera`); continue; }
      if (sight.room(c.slice(0, 3)) < 0.4) fail(`${label}: the ${cam} camera is in or against something`);
      if (share(c, look) < least) fail(`${label}: the ${cam} camera sees ${Math.round(share(c, look) * 100)} % of it`);
      // The question is asked over a picture of what is left: a spot picked before the event's `rest` moved looks at the old place.
      const aim = cam === 'close' ? put(ev.rest) : null;
      if (aim && Math.hypot(c[3] - aim[0], c[4] - aim[1], c[5] - aim[2]) > 0.35) fail(`${label}: the question's camera looks ${Math.hypot(c[3] - aim[0], c[4] - aim[1], c[5] - aim[2]).toFixed(1)} m from what is left (node tools/npc/pick-spots.mjs <world> --quest <quest>)`);
      if (inTheWay(sight, c, ev, put, cam === 'wide' ? 0.75 : 0.45)) fail(`${label}: a post stands across the ${cam} camera's view of it`);
    }
    if (ev.outdoors && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !sight.clear([x + a * ev.foot, y + 3, z + b * ev.foot], [x + a * ev.foot, y + 45, z + b * ev.foot]))) fail(`${label}: it belongs under the sky and stands under a roof`);
    if (ev.wet) { const c = put([ev.wet[0], 0, ev.wet[1]]); for (const n of ['mark', 'deed']) if (p[n] && Math.hypot(p[n][0] - c[0], p[n][1] - c[2]) < ev.wet[2]) fail(`${label}: "${n}" is standing in what was spilt`); }
    if (!sight.clear(p.cams.face.slice(0, 3), head)) fail(`${label}: the speaker's face is behind something`);
    for (const n of ['mark', 'enter', ...(s.deed ? ['deed', 'away'] : [])]) {
      if (!p[n]) { fail(`${label}: no "${n}" place`); continue; }
      if (n !== 'away' && grid.blockedAt(p[n][0], p[n][1], 0.2)) fail(`${label}: "${n}" is not on the walk`);
      if (p.foot > 0 && Math.hypot(p[n][0] - x, p[n][1] - z) < p.foot + 0.2) fail(`${label}: "${n}" is inside what happened`);
    }
  }
  (iw.symptom?.props || []).forEach((def, i) => { const p = S?.world?.[i]; if (!p) fail(`${key} trouble ${i}: no place`); else clearOf(`${key} trouble ${i}`, p.pos[0], p.pos[1], buildProp(kit, def.kind, def.opts || {}).radius); });
  if (errors) return;

  /* Played, both ways. */
  const THREE = await import('three');
  const { MysterySite } = await import('../src/three/mystery/site.js');
  const { Director } = await import('../src/three/mystery/director.js');
  const { isLineCardOpen, advanceLineCard } = await import('../src/ui/npc-card.js');
  const { session } = await import('../src/session.js');
  page();
  session.learn = {};
  w.mystery = new MysterySite(w, key);
  for (const c of w.mystery.colliders) w.colliders.push(c);
  const g2 = walk(), sim = new CrewSim(g2, cfg.crew, simPostsOf(cfg.posts));
  w.crew = { grid: g2, sim, bodies: new Map(cfg.crew.map(c => [c.id, { ready: true }])) };
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 500), director = new Director({ camera, fpsControls: null });
  const shots = await play(Object.keys(iw.intros), {
    name: '3D', player: director, seats: 1.9,
    begin(q) {
      const site = w.data.sites.find(s => s.questId === q), a = site.approachPos || site.pos;
      camera.position.set(a[0], H(a[0], a[2]) + 1.6, a[2]); camera.lookAt(site.pos[0], camera.position.y - 0.4, site.pos[2]);
      if (!director.canPlay(w, iw.worldId, q)) return null;
      return director.play(w, site, iw.worldId, q);
    },
    step(dt) { sim.update(dt); director.update(dt); w.mystery.update(dt); },
    people() { const m = sim.members.map(o => [o.id, o.x, o.z]), c = w.mystery.cloak; if (c && director.figure) m.push(['the figure', c.group.position.x, c.group.position.z]); return m; },
    eye: () => [camera.position.x, camera.position.y, camera.position.z],
    end(q) {
      const site = w.data.sites.find(s => s.questId === q), a = site.approachPos || site.pos;
      if (Math.hypot(camera.position.x - a[0], camera.position.z - a[2]) > 0.5) fail(`${key}/${q}: the player is not back at the bench`);
      if (sim.members.some(m => m.scripted)) fail(`${key}/${q}: someone was left in the scene`);
      if (w.mystery.lamp?.on) fail(`${key}/${q}: the scene's light was left on`);
      w.mystery.update(0.1);
      if (w.mystery.quests.get(q).p !== 1) fail(`${key}/${q}: the damage is not there after the scene`);
    }
  });
  // Solved: put right over a few seconds, and then gone for good.
  const solve = (site, label) => {
    const [q, e] = [...(site.quests || site.items)][0];
    site.update(0.1);
    const was = e.p ?? 1;
    session.learn[`${iw.worldId}/${q}`] = { stages: [0], completedAt: 1 };
    let last = was, jump = 0;
    if (site.quests) { const { x, z } = e; site.quests.forEach(o => { o.p ??= 1; }); eye.value.set(x, z); }
    for (let i = 0; i < 300; i++) { site.update(1 / 30); jump = Math.max(jump, Math.abs(e.p - last)); last = e.p; }
    if (e.p !== 0) fail(`${key}/${q}: still broken ${label} after its quest is solved`);
    if (jump > 0.05) fail(`${key}/${q}: put right in one jump ${label}`);
    session.learn = {};
  };
  const { eyeAt: eye } = await import('../src/three/dissolve.js');
  solve(w.mystery, 'at 3D On');

  const { placeForWorld } = await import('../src/pixel/places.js');
  const { decodePlace } = await import('../src/pixel/map-data.js');
  const { PixelCrew } = await import('../src/pixel/crew.js');
  const { PixelDamage, PixelIntro } = await import('../src/pixel/intro-scene.js');
  const { findPath } = await import('../src/pixel/path.js');
  const { readFileSync } = await import('node:fs');
  const place = decodePlace(JSON.parse(readFileSync(new URL(`../src/pixel/maps/${placeForWorld(iw.worldId)}.json`, import.meta.url), 'utf8')));
  const xz = s => { const a = s.approachPos || s.pos; return [a[0], a[2]]; }, land = w.data.spawn.pos || w.data.spawn;
  const damage = new PixelDamage(key, place, [[land[0], land[2] ?? land[1]], ...w.data.sites.map(xz)]), crew = new PixelCrew(place, key, w.data, [...damage.items.values()].filter(e => e.solid).map(e => ({ x: e.x, z: e.z, radius: e.r })));
  const game = { refit() {} }, intro = new PixelIntro(place, crew, damage, iw.worldId, () => game), far = { x: -9999, z: -9999 };
  const n2 = await play(Object.keys(iw.intros), {
    name: 'pixels', player: intro, seats: 3.2,
    begin: q => (intro.canPlay(q) ? intro.play(q) : null),
    step(dt) { damage.update(dt); crew.update(dt, far); intro.update(dt); },
    people: () => [...crew.members.filter(m => !m.away).map(m => [m.id, m.x, m.z]), ...(intro.shot && intro.figure ? [['the figure', intro.figure.x, intro.figure.z]] : [])],
    eye: () => { const v = intro.view(); return v ? [v.x, v.z, v.tall] : [0, 0, 0]; },
    end(q) { if (intro.view()) fail(`${key}/${q}: the pixel view was not given back`); if (crew.members.some(m => m.scripted || m.away)) fail(`${key}/${q}: someone was left in the pixel scene`); damage.update(0.1); if (damage.items.get(q).p !== 1) fail(`${key}/${q}: the damage is not on the pixel map after the scene`); damage.sprites(); }
  });
  // Nothing lying about shuts the player off from a bench on the pixel map.
  const sp = w.data.spawn.pos || w.data.spawn, from = place.nearestWalkable(sp[0], sp[2] ?? sp[1]) || place.spawn;
  const closed = k => damage.blocks(place.bounds.minX + (k % place.w + 0.5) * place.cell, place.bounds.minZ + (Math.floor(k / place.w) + 0.5) * place.cell);
  for (const s of w.data.sites) {
    const a = s.approachPos || s.pos, open = place.nearestWalkable(a[0], a[2]);
    if (!open || damage.blocks(...open)) { fail(`${key}/${s.questId}: what happened lies across the bench on the pixel map`); continue; }
    if (findPath(place, from[0], from[1], ...open) && !findPath(place, from[0], from[1], ...open, { closed })) fail(`${key}/${s.questId}: no way to the bench round the damage on the pixel map`);
  }
  solve(damage, 'at 3D Off');
  if (shots && n2 === shots) console.log(`PLAYED ${shots}`);

  /** Play each scene through a game's own player, watching every frame a player would see. */
  async function play(quests, G) {
    let n = 0;
    const realTimeout = globalThis.setTimeout, dt = 1 / 30;
    globalThis.setTimeout = (fn, _ms, ...a) => { setImmediate(() => fn(...a)); return 0; };
    try {
      for (const q of quests) {
        const label = `${key}/${q} (${G.name})`, told = new Set(), plan = shotsOf(iw.intros[q], 'x').map(s => s.id), ran = [];
        let done = false, frames = 0, was = null;
        const p = G.begin(q);
        if (!p) { fail(`${label}: cannot play`); continue; }
        p.then(() => { done = true; });
        const say = m => { if (!told.has(m)) { told.add(m); fail(`${label}: ${m}`); } };
        while (!done && frames < 30 * 60) {
          G.step(dt);
          frames++;
          if (isLineCardOpen() && frames % 12 === 0) advanceLineCard();
          await new Promise(r => setImmediate(r));
          const now = { shot: G.player.shot, black: G.player.black, eye: G.eye(), people: new Map(G.people().map(([id, x, z]) => [id, [x, z]])) };
          if (now.shot && now.shot !== was?.shot) { ran.push(now.shot.id); if (now.black < 0.95) say(`cut to "${now.shot.id}" in plain sight`); }
          if (now.eye.some(v => !Number.isFinite(v))) say('the view went to a bad number');
          if (was && now.shot && was.shot === now.shot && now.black < 0.95 && was.black < 0.95) {
            if (Math.hypot(...now.eye.map((v, i) => v - was.eye[i])) > 0.03) say('the camera travels');
            for (const [id, at] of now.people) { const b = was.people.get(id); if (!b) say(`${id} appears out of nowhere`); else if (Math.hypot(at[0] - b[0], at[1] - b[1]) > G.seats * dt + 0.02) say(`${id} jumps ${Math.hypot(at[0] - b[0], at[1] - b[1]).toFixed(1)} m`); }
            for (const id of was.people.keys()) if (!now.people.has(id)) say(`${id} vanishes`);
          }
          was = now;
        }
        if (!done) { say('never ends'); G.player.skip(); continue; }
        if (ran.join() !== plan.join()) say(`played ${ran.join(', ')} instead of ${plan.join(', ')}`);
        G.end(q);
        n++;
      }
    } finally { globalThis.setTimeout = realTimeout; }
    return n;
  }
}

/** The shim's elements answer `querySelector` with nothing; the line card and the bars need something to write to. */
function page() {
  const make = document.createElement;
  const el = () => { const e = make('div'), kids = new Map(); e.querySelector = sel => { if (!kids.has(sel)) kids.set(sel, el()); return kids.get(sel); }; e.append = (...c) => c.forEach(x => e.appendChild(x)); return e; };
  document.createElement = tag => (String(tag).toLowerCase() === 'canvas' ? make(tag) : el());
  document.head = document.head || el();
  document.body.append = (...c) => c.forEach(x => document.body.appendChild(x));
  globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || (() => 0);
}

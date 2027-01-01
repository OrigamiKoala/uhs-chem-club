#!/usr/bin/env node
/**
 * pick-spots.mjs — choose where every opening scene stands and where its cameras go (an authoring aid; `verify:intros` is
 * the real check).
 *
 *   node tools/npc/pick-spots.mjs [world ...] [--quest q1-grain]     writes src/npc/intros/spots.js (all worlds when none named)
 *
 * For each quest with a scene (`src/npc/intros/<world>.js`) it builds the event itself, so its real size is what is placed, and
 * tries open ground near the bench in every direction for a spot where all four shots see what they are meant to:
 *   pos, face, y   where the event stands, which way it faces (towards the wide camera), and its height when it is not on the ground
 *   foot           its solid part, a wall to the crew and the player
 *   cams           wide, after, face, close: [x, y, z, lookX, lookY, lookZ]
 *   mark, enter    where the speaker stands, and where they walk in from
 *   deed, away     where a hooded figure stands or sets off from, and the way it goes
 * Every sight line is tested against everything solid drawn in the world (`tools/lib/scene-sight.mjs`). For the world's own trouble
 * (`SYMPTOM.props`): spots 10 to 40 m from the landing, by a landmark of the kind named in `near` where one is.
 * Worlds not named keep the spots they have. Each world is worked out in its own process, three at a time.
 */
import { writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = f => { const i = args.indexOf(f); return i >= 0 ? args.splice(i, 2)[1] : null; };
const one = flag('--one'), onlyQuest = flag('--quest');

if (!one) {
  const { INTRO_WORLDS } = await import('../../src/npc/intros.js');
  const { SPOTS } = await import('../../src/npc/intros/spots.js');
  const out = { ...SPOTS }, todo = INTRO_WORLDS.map(w => w.key).filter(k => !args.length || args.includes(k));
  let failed = false;
  const next = async () => {
    for (let key = todo.shift(); key; key = todo.shift()) {
      await new Promise(done => {
        const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', key, ...(onlyQuest ? ['--quest', onlyQuest] : [])], { stdio: ['ignore', 'pipe', 'inherit'] });
        let text = '';
        p.stdout.on('data', d => { text += d; });
        p.on('close', code => {
          const line = text.split('\n').find(l => l.startsWith('SPOTS '));
          console.log(text.split('\n').filter(l => l && !l.startsWith('SPOTS ')).join('\n'));
          if (code || !line) { failed = true; console.error(`${key}: the picker stopped`); } else out[key] = JSON.parse(line.slice(6));
          done();
        });
      });
    }
  };
  await Promise.all([next(), next(), next()]);
  const rows = Object.entries(out).map(([k, w]) => `  ${JSON.stringify(k)}: { "quests": {\n${Object.entries(w.quests).map(([q, s]) => `    ${JSON.stringify(q)}: ${JSON.stringify(s)}`).join(',\n')}\n  }, "world": ${JSON.stringify(w.world)} }`);
  writeFileSync(new URL('../../src/npc/intros/spots.js', import.meta.url), `/** Written by \`tools/npc/pick-spots.mjs\`; held by \`verify:intros\`. Where each scene stands and its cameras, and where each world's own trouble stands. */\nexport const SPOTS = {\n${rows.join(',\n')}\n};\n`);
  process.exit(failed ? 1 : 0);
}

const { sightOf, eventPoints, inTheWay, placer } = await import('../lib/scene-sight.mjs');
const { CREW_WORLDS, walkFor } = await import('../../src/npc/crews.js');
const { introWorld } = await import('../../src/npc/intros.js');
const { SPOTS: OLD } = await import('../../src/npc/intros/spots.js');
const { makeKit, buildProp } = await import('../../src/three/mystery/props.js');
const { buildEvent } = await import('../../src/three/mystery/events.js');
const { leadsFor } = await import('../../src/npc/leads.js');
// The worlds are imported before the bench bay, as pick-posts does: the other order trips an import cycle.
await import(`../../src/three/${CREW_WORLDS[0].module}.js`);
const { bayBoxes } = await import('../../src/three/bench-bay.js');
const { WalkGrid, bayRects } = await import('../../src/npc/crew-sim.js');
const { leadThings } = await import('../lib/lead-spots.mjs');
const X = await import('../../src/three/ship-exterior.js');

const iw = introWorld(one), cfg = CREW_WORLDS.find(w => w.key === one), kit = makeKit();
const r2 = v => Math.round(v * 100) / 100, R2 = a => a.map(r2);
const mod = await import(`../../src/three/${cfg.module}.js`);
const world = new mod[cfg.className](null);
const grid = new WalkGrid(world, bayRects(world, bayBoxes), walkFor(cfg.key, world));
const sight = sightOf(world);
const H = (x, z) => world.getTerrainHeight(x, z);
const posts = Object.values(cfg.posts).map(p => p.pos);
const items = Object.values(cfg.tasks || {}).map(t => t.item?.pos).filter(Boolean);
const leads = leadsFor(one).filter(l => !l.legacy).flatMap(leadThings);
const sites = world.data.sites.map(s => { const p = s.approachPos || s.pos; return { q: s.questId, a: [p[0], p[2]] }; });
const sp = world.data.spawn.pos || world.data.spawn, spawnAt = [sp[0], sp[2]];
const marks = (world.data.landmarks || []).map(l => ({ kind: l.asset || l.id, p: l.pos || l.position })).filter(m => m.p).map(m => ({ kind: m.kind, x: m.p[0], z: m.p.length > 2 ? m.p[2] : m.p[1] }));
// Clear of where the Avalon lands (hull, ramp and ramp foot), so nothing here pushes the ship off its pad.
const landing = X.solveLanding(world, X.landingPrefsFor(world));
const standClear = { minX: X.RAMP_FOOT.x - 1.4, maxX: X.RAMP_FOOT.x + 4.5, minZ: X.RAMP_FOOT.z - 2.2, maxZ: X.RAMP_FOOT.z + 2.2 };
const shipRects = [X.SHIP_FOOTPRINT.body, X.SHIP_FOOTPRINT.ramp, standClear].map(r => X.localRectToWorld(landing, r));
const offShip = (x, z, r) => shipRects.every(b => Math.hypot(Math.max(b.minX, Math.min(x, b.maxX)) - x, Math.max(b.minZ, Math.min(z, b.maxZ)) - z) > r + 0.8);
const taken = [];

/** Cells reachable from `from`, with walking distance, by a flood on the grid. */
function flood(from) {
  const [si, sj] = grid.cellOf(...from), dist = new Float32Array(grid.NI * grid.NJ).fill(Infinity), q = [];
  outer: for (let r = 0; r < 10; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) if (grid.open(si + di, sj + dj)) { dist[(si + di) * grid.NJ + sj + dj] = 0; q.push([si + di, sj + dj]); break outer; }
  for (let h = 0; h < q.length; h++) {
    const [i, j] = q[h], d = dist[i * grid.NJ + j];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + a, nj = j + b; if (grid.open(ni, nj) && dist[ni * grid.NJ + nj] === Infinity) { dist[ni * grid.NJ + nj] = d + 0.5; q.push([ni, nj]); } }
  }
  return q.map(([i, j]) => ({ c: grid.center(i, j), d: dist[i * grid.NJ + j] }));
}
const clear = (x, z, r) => !grid.blockedAt(x, z, r);
const line = (a, b, r = 0.3) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.35)); for (let i = 0; i <= n; i++) if (!clear(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r)) return false; return true; };
const openSky = (x, y, z) => sight.clear([x, y + 3, z], [x, y + 45, z]);
const share = (from, pts) => pts.reduce((s, p) => s + (sight.clear(from, p) ? 1 : 0), 0) / pts.length;
const dir = a => [Math.sin(a), Math.cos(a)];

/** The scene stood at (x, z) facing `face`, or null with the reason: every camera and mark, and how good it is. */
function stage(x, y, z, face, ev, intro, onWater) {
  const inEvent = (px, pz, r) => !onWater?.over && Math.hypot(px - x, pz - z) < ev.foot + r;
  const stand = (px, pz, r = 0.35) => clear(px, pz, r) && !inEvent(px, pz, r);
  const place = placer(x, y, z, face), pts = eventPoints(ev, place), focus = place(ev.focus), rest = place(ev.rest);
  if (ev.outdoors && ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => openSky(x + a * ev.foot, y, z + b * ev.foot))) return null;
  const pool = ev.wet ? [...place([ev.wet[0], 0, ev.wet[1]]), ev.wet[2]] : null, dry = (px, pz) => !pool || Math.hypot(px - pool[0], pz - pool[2]) > pool[3] + 0.1;
  const post = (c, part) => inTheWay(sight, c, ev, place, part);
  const D = ev.size * 1.55 + 1.7, up = Math.max(1.5, Math.min(3.4, 1.1 + ev.size * 0.45));
  const cam = (a, d, h, look) => { const [sx, cz] = dir(face + a), px = x + sx * d, pz = z + cz * d; const g = onWater?.over ? y : Math.max(y, clear(px, pz, 0) ? H(px, pz) : y); return [px, g + h, pz, ...look]; };
  const ok = c => sight.room(c.slice(0, 3)) > 0.45;
  let wide = null, bw = 0;
  for (const a of [0, 0.25, -0.25]) for (const [d, h] of [[D, up], [D * 0.85, up * 1.15], [D * 0.72, up * 1.3]]) { const c = cam(a, d, h, [focus[0], focus[1] * 0.75 + y * 0.25 + 0.1, focus[2]]); if (!ok(c)) continue; const v = share(c, pts) - (D - d) * 0.04 - Math.abs(a) * 0.1; if (v > bw && !post(c, 0.8)) { bw = v; wide = c; } }
  if (!wide || bw < 0.72) return null;
  // The speaker: at the near side of it, to one side, with room for a camera beyond them.
  let best = null, bs = -1e9;
  const reach = onWater ? ev.size * 0.6 : ev.foot + 0.75;
  const spots = onWater ? onWater.marks.map(m => [m, Math.atan2(m[0] - x, m[1] - z) - face]) : [0.75, -0.75, 1.05, -1.05, 0.5, -0.5, 1.4, -1.4].flatMap(a => [reach, reach + 0.6, ...(pool ? [reach + 1.2, reach + 1.8] : [])].map(r => { const [sx, cz] = dir(face + a); return [[x + sx * r, z + cz * r], a]; }));
  for (const [m, a] of spots) {
    if (!stand(...m) || !dry(...m)) continue;
    const my = H(...m), out = Math.atan2(m[0] - x, m[1] - z), head = [m[0], my + 1.5, m[1]], side = a >= 0 ? 1 : -1;
    // From beyond the speaker, with what happened behind them: they stand to one side of the picture, it fills the other.
    let faceCam = null, fv = 0;
    for (const s of [side, -side]) for (const back of [1.75, 1.5]) for (const off of [0.75, 0.45, 1.05]) {
      const [ox, oz] = dir(out), px = m[0] + ox * back + oz * off * s, pz = m[1] + oz * back - ox * off * s, py = my + 1.62;
      const to = [head[0] + (focus[0] - head[0]) * 0.12, head[1] - 0.12, head[2] + (focus[2] - head[2]) * 0.12];
      // Look a little past them towards the damage, so both are in the picture.
      const yawP = Math.atan2(head[0] - px, head[2] - pz), yawE = Math.atan2(focus[0] - px, focus[2] - pz), turn = Math.atan2(Math.sin(yawE - yawP), Math.cos(yawE - yawP));
      if (Math.abs(turn) < 0.14 || Math.abs(turn) > 0.8) continue;
      const yaw = yawP + turn * 0.42, len = Math.hypot(to[0] - px, to[2] - pz), c = [px, py, pz, px + Math.sin(yaw) * len, to[1], pz + Math.cos(yaw) * len];
      if (!ok(c) || !sight.clear(c.slice(0, 3), head) || !sight.clear(c.slice(0, 3), [m[0], my + 0.9, m[1]])) continue;
      const v = 0.5 + share(c.slice(0, 3), pts) * 0.5;
      if (v > fv) { fv = v; faceCam = c; }
    }
    if (!faceCam || fv < 0.72) continue;
    let enter = null;
    for (const w of [2.8, 2.3, 1.9]) { for (const t of [1.1, 1.6, 0.6, 2.1, -1.1, -0.6, -1.6]) { const [sx, cz] = dir(out + t * side), e = [m[0] + sx * w, m[1] + cz * w]; if (stand(...e, 0.3) && line(e, m) && (onWater || Math.hypot(e[0] - x, e[1] - z) > ev.foot + 0.5)) { enter = e; break; } } if (enter) break; }
    if (!enter) continue;
    // Now, from the other side of the wide one, nearer: what is left, with the speaker coming into it.
    let after = null, av = 0;
    for (const t of [-0.55, -0.35, -0.8, 0.3, 0.55]) for (const [d, h] of [[D * 0.8, up * 0.8], [D * 0.65, up * 0.95], [D * 0.95, up]]) { const c = cam(t * side, d, h, [rest[0] * 0.8 + m[0] * 0.2, rest[1] * 0.7 + y * 0.3 + 0.15, rest[2] * 0.8 + m[1] * 0.2]); if (!ok(c) || Math.hypot(c[0] - m[0], c[2] - m[1]) < 1.6) continue; const v = share(c, pts) * 0.8 + (sight.clear(c.slice(0, 3), head) ? 0.2 : 0); if (v > av && !post(c, 0.55)) { av = v; after = c; } }
    let close = null, cv = 0;
    for (const t of [-0.35, -0.7, 0, 0.35]) for (const [d, h] of [[Math.max(ev.foot + 1.3, ev.size * 0.95), 1.75], [Math.max(ev.foot + 0.9, ev.size * 0.75), 2.1], [ev.foot + 1.9, 1.7]]) { const c = cam(t * side, onWater ? d * 0.9 : d, h, rest); if (!ok(c) || Math.hypot(c[0] - m[0], c[2] - m[1]) < 0.9) continue; const v = share(c, pts.slice(0, 5)); if (v > cv && !post(c, 0.5)) { cv = v; close = c; } }
    if (!after || av < 0.7 || !close || cv < 0.6) continue;
    const inWide = sight.clear(wide.slice(0, 3), head) ? 0.3 : 0, s = fv + av + cv + inWide - Math.abs(Math.abs(a) - 0.8) * 0.2;
    if (s > bs) { bs = s; best = { mark: m, enter, cams: { wide, after, face: faceCam, close }, s }; }
  }
  if (!best) return null;
  if (intro.deed) {
    let d = null, ds = -1;
    const at = onWater ? onWater.marks.map(m => [m, Math.atan2(m[0] - x, m[1] - z)]) : [1.9, -1.9, 2.3, -2.3, 1.5, -1.5, 2.7].flatMap(a => [0.5, 0.8].map(k => { const w = face + a, [sx, cz] = dir(w); return [[x + sx * (ev.foot + k), z + cz * (ev.foot + k)], w]; }));
    for (const [p, w] of at) {
      if (!stand(...p, 0.3) || !dry(...p)) continue;
      const seen = sight.clear(wide.slice(0, 3), [p[0], H(...p) + 1.35, p[1]]) ? 1 : 0;
      if (!seen) continue;
      for (const t of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
        const [sx, cz] = dir(w + t), len = intro.deed === 'carry' ? 8.4 : 0.8, a = [p[0] + sx * len, p[1] + cz * len];
        if (intro.deed === 'carry' && !line(p, a)) continue;
        const s = 1 - Math.abs(t) * 0.2 - Math.abs(Math.abs(Math.atan2(Math.sin(w - face), Math.cos(w - face))) - 1.9) * 0.1;
        if (s > ds) { ds = s; d = { deed: p, away: a }; }
      }
    }
    if (!d) return null;
    Object.assign(best, d);
  }
  return { ...best, score: bw * 3 + best.s };
}

const shut = iw.symptom?.keepOut || [];
const keptOut = (x, z, r) => shut.some(([x0, z0, x1, z1, foot = 0]) => r > foot && x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
const result = { quests: { ...(OLD[one]?.quests || {}) }, world: [] };
for (const q of Object.keys(result.quests)) if (!iw.intros[q] || !onlyQuest) delete result.quests[q];
if (onlyQuest) for (const [q, s] of Object.entries(OLD[one].quests)) if (q !== onlyQuest && iw.intros[q]) { result.quests[q] = s; taken.push({ x: s.pos[0], z: s.pos[1], r: s.foot, size: s.foot + 1 }); }

const built = Object.entries(iw.intros).filter(([q]) => !onlyQuest || q === onlyQuest).map(([q, intro]) => ({ q, intro, ev: buildEvent(kit, intro.event, () => 0) }));
// The ones that need the most room choose first.
built.sort((a, b) => (b.intro.at ? 99 : b.ev.foot) - (a.intro.at ? 99 : a.ev.foot));
for (const { q, intro, ev } of built) {
  const site = sites.find(s => s.q === q);
  if (!site) { console.log(`${one}/${q}: no bench`); continue; }
  let best = null, bs = -1e9, tried = 0;
  if (intro.at) {
    // On the water: the event is where the scene says, and the people are on the nearest ground to it.
    const [x, z] = intro.at, y = intro.level;
    const near = flood(site.a).map(o => o.c).filter(c => Math.hypot(c[0] - x, c[1] - z) < ev.size * 2.6).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)).filter((_, i) => i % 3 === 0).slice(0, 60);
    for (let k = 0; k < 24; k++) { const s = stage(x, y, z, k / 24 * Math.PI * 2, ev, intro, { marks: near, over: true }); if (s && s.score > bs) { bs = s.score; best = { ...s, x, z, y, face: k / 24 * Math.PI * 2 }; } }
  } else {
    const cells = flood(site.a).filter(({ c: [x, z], d }) => d >= 3 && d <= 60 && clear(x, z, ev.foot + 0.3) && offShip(x, z, ev.foot) && !keptOut(x, z, ev.foot) &&
      posts.every(p => Math.hypot(p[0] - x, p[1] - z) > ev.foot + 0.8) && items.every(p => Math.hypot(p[0] - x, p[1] - z) > ev.foot + 0.8) && leads.every(l => Math.hypot(l.pos[0] - x, l.pos[1] - z) > ev.foot + l.r + 1.05) &&
      taken.every(t => Math.hypot(t.x - x, t.z - z) > Math.max(t.r + ev.foot + 1.2, 4)) && Math.hypot(spawnAt[0] - x, spawnAt[1] - z) > ev.foot + 5 &&
      sites.every(s => Math.hypot(s.a[0] - x, s.a[1] - z) > ev.foot + (s.q === q ? 2.2 : 4)));
    const rank = cells.map(o => {
      const [x, z] = o.c, y = H(x, z); let rough = 0;
      for (let i = 0; i < 8; i++) { const [sx, cz] = dir(i * Math.PI / 4); rough = Math.max(rough, Math.abs(H(x + sx * ev.foot, z + cz * ev.foot) - y)); }
      return { ...o, y, cost: Math.abs(o.d - 12) * 0.05 + (o.d > 26 ? (o.d - 26) * 0.08 : 0) + rough * 4 + taken.reduce((s, t) => s + Math.max(0, 2 - Math.hypot(t.x - x, t.z - z) / (t.size + ev.size)) * 0.5, 0) + Math.abs(Math.sin(x * 7.1 + z * 3.3)) * 0.2, rough };
    }).filter(o => o.rough < 0.45).sort((a, b) => a.cost - b.cost);
    for (const o of rank) {
      if (best && 6.3 - o.cost < bs) break;
      if (tried++ > 900) break;
      for (let k = 0; k < 16; k++) { const face = k / 16 * Math.PI * 2, s = stage(o.c[0], o.y, o.c[1], face, ev, intro, null); if (s && s.score - o.cost > bs) { bs = s.score - o.cost; best = { ...s, x: o.c[0], z: o.c[1], face, d: o.d }; } }
    }
    // Nowhere near on the walk itself: beside it, on open ground the crew can stand next to (a reed bed, a yard behind a rail).
    if (!best || best.d > 26) {
      const walk = flood(site.a).filter(o => o.d <= 34), was = best, wasScore = bs, seenAt = new Set();
      const open = [];
      for (const o of walk) for (let k = 0; k < 12; k++) for (const out of [ev.foot + 0.8, ev.foot + 1.6]) {
        const [sx, cz] = dir(k * Math.PI / 6), x = Math.round((o.c[0] + sx * out) * 2) / 2, z = Math.round((o.c[1] + cz * out) * 2) / 2, id = `${x},${z}`;
        if (seenAt.has(id)) continue; seenAt.add(id);
        const y = H(x, z), gy = H(...o.c);
        if (!(y <= gy + 0.5 && y >= gy - 1.1)) continue;
        let rough = 0;
        for (let i = 0; i < 8; i++) { const [a, b] = dir(i * Math.PI / 4); rough = Math.max(rough, Math.abs(H(x + a * ev.foot, z + b * ev.foot) - y)); }
        if (rough > 0.35 || sight.room([x, y + 1.0, z]) < Math.min(0.95, ev.foot * 0.8) || !offShip(x, z, ev.foot) || keptOut(x, z, ev.foot)) continue;
        if ([0, 1, 2, 3, 4, 5, 6, 7].some(i => { const [a, b] = dir(i * Math.PI / 4); return !sight.clear([x, y + 0.7, z], [x + a * ev.foot, y + 0.5, z + b * ev.foot]); })) continue;
        if (posts.some(p => Math.hypot(p[0] - x, p[1] - z) < ev.foot + 0.8) || items.some(p => Math.hypot(p[0] - x, p[1] - z) < ev.foot + 0.8) || leads.some(l => Math.hypot(l.pos[0] - x, l.pos[1] - z) < ev.foot + l.r + 1.05) || taken.some(t => Math.hypot(t.x - x, t.z - z) < Math.max(t.r + ev.foot + 1.2, 4)) || sites.some(s => Math.hypot(s.a[0] - x, s.a[1] - z) < ev.foot + 2)) continue;
        open.push({ c: [x, z], y, d: o.d, cost: Math.abs(o.d - 12) * 0.05 + rough * 3 });
      }
      open.sort((a, b) => a.cost - b.cost);
      for (const o of open.slice(0, 700)) {
        if (best !== was && 6.3 - o.cost < bs) break;
        const marks = walk.map(w => w.c).filter(c => { const e = Math.hypot(c[0] - o.c[0], c[1] - o.c[1]); return e > ev.foot + 0.5 && e < ev.foot + 2.2; });
        for (let k = 0; k < 16; k++) { const face = k / 16 * Math.PI * 2, s = stage(o.c[0], o.y, o.c[1], face, ev, intro, { marks }); if (s && s.score - o.cost > Math.max(bs, wasScore)) { bs = s.score - o.cost; best = { ...s, x: o.c[0], z: o.c[1], face, d: o.d, beside: true }; } }
      }
    }
    if (!best && process.env.WHY) { const all = flood(site.a), n = f => all.filter(f).length; console.log(q, 'foot', ev.foot, 'reachable', all.length, 'within 60', n(o => o.d <= 60), 'clear', n(({ c, d }) => d <= 60 && clear(...c, ev.foot + 0.3)), 'off posts', n(({ c, d }) => d <= 60 && clear(...c, ev.foot + 0.3) && posts.every(p => Math.hypot(p[0] - c[0], p[1] - c[1]) > ev.foot + 0.8)), 'off sites', n(({ c, d }) => d <= 60 && clear(...c, ev.foot + 0.3) && sites.every(s => Math.hypot(s.a[0] - c[0], s.a[1] - c[1]) > ev.foot + (s.q === q ? 2.2 : 4))), 'off taken', n(({ c, d }) => d <= 60 && clear(...c, ev.foot + 0.3) && taken.every(t => Math.hypot(t.x - c[0], t.z - c[1]) > Math.max(t.r + ev.foot + 1.2, 4)))); }
    if (!best) { console.log(`${one}/${q}: NO SPOT (foot ${ev.foot}, ${rank.length} places tried)`); continue; }
  }
  if (!best) { console.log(`${one}/${q}: NO SPOT on the water`); continue; }
  taken.push({ x: best.x, z: best.z, r: ev.foot, size: ev.size });
  const c = best.cams;
  result.quests[q] = { pos: R2([best.x, best.z]), face: r2(best.face), ...(intro.at ? { y: intro.level } : {}), foot: r2(intro.at ? 0 : ev.foot), mark: R2(best.mark), enter: R2(best.enter), ...(best.deed ? { deed: R2(best.deed), away: R2(best.away) } : {}), cams: { wide: R2(c.wide), after: R2(c.after), face: R2(c.face), close: R2(c.close) } };
  console.log(`  ${one}/${q}: score ${bs.toFixed(2)}, ${best.d ? `${best.d.toFixed(0)} m from its bench${best.beside ? ', beside the walk' : ''}` : 'on the water'}`);
}
if (onlyQuest) result.world = OLD[one].world;
else {
  const near = flood(spawnAt);
  (iw.symptom?.props || []).forEach((def, i) => {
    const R = buildProp(kit, def.kind, def.opts || {}).radius;
    let best = null, bs = Infinity;
    for (const { c: [x, z], d } of near) {
      if (d < 10 || d > 40 || !clear(x, z, R + 0.6) || !offShip(x, z, R) || Math.hypot(x - spawnAt[0], z - spawnAt[1]) < 8 || posts.some(p => Math.hypot(p[0] - x, p[1] - z) < 3) || items.some(p => Math.hypot(p[0] - x, p[1] - z) < 3) ||
        leads.some(l => Math.hypot(l.pos[0] - x, l.pos[1] - z) < R + l.r + 1.05) || taken.some(t => Math.hypot(t.x - x, t.z - z) < Math.max(t.r + R + 3, t.size + R + 1.5)) || sites.some(s => Math.hypot(s.a[0] - x, s.a[1] - z) < 6)) continue;
      const s = Math.abs(d - (16 + i * 9)) + (def.near && marks.some(m => m.kind === def.near && Math.hypot(m.x - x, m.z - z) < 8) ? -6 : 0) + Math.abs(Math.sin(x * 5.3 + z * 2.1));
      if (s < bs) { bs = s; best = [x, z]; }
    }
    if (!best) { console.log(`${one} symptom ${i}: no spot`); result.world.push(null); return; }
    taken.push({ x: best[0], z: best[1], r: R, size: R });
    // Turned to face the landing, so it is seen from the way in.
    result.world.push({ pos: R2(best), face: r2(Math.atan2(spawnAt[0] - best[0], spawnAt[1] - best[1])) });
  });
}
console.log(`${one}: ${Object.keys(result.quests).length} of ${Object.keys(iw.intros).length} scenes placed`);
console.log(`SPOTS ${JSON.stringify(result)}`);

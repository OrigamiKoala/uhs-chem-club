/**
 * country-checks.mjs — Thornmere beyond the swamp (`verify:thornmere` section 6): the tracks, the gates, the regions that are built as the
 * player nears them, and the ATV. Every finished region (`map-plan.js` REGIONS, `built`) is held to all of it, so a new one needs nothing here.
 */

import { findOverlaps } from '../overlap.mjs';

/** What the world may cost to draw from any one place in a region. The owner raised the triangles for the photoreal forest (2026-12-22; 501k measured). */
// Small parts have meshes of their own beside the large ones, and what the ring's edge crosses is drawn as itself and as its plain copy (ring.js).
// 580k until 2026-12-30: the swamp's own ground (39k) keeps its full shape for 110 m from a region too, where it used to turn plain 20 m from the player.
export const BUDGET = Object.freeze({ draws: 250, tris: 615000 });
/** ... and from within the swamp, where the tar works of site 1 stands round the rooms (raised for the forest too: 806k measured). */
export const SWAMP_BUDGET = Object.freeze({ draws: 290, tris: 850000 });
const STEP_MS = 8;

const MAP = await import('../../../src/three/thornmere/map-plan.js');
const PLAN = await import('../../../src/three/thornmere/site-plan.js');
const { covered } = await import('../../../src/three/thornmere/cover.js');
const { consolidateStatic } = await import('../../../src/three/materials/pbr-kit.js');
const { ATV_PARK, BOUNDS, GATES, MAP_BOUND, REGIONS, REGION_HOSTS, TRACKS, TRACK_CLEAR, TRACK_HALF } = MAP;

/** The walk's own solids test, with the discs in a hash so that a flood of a million cells takes seconds. */
export function solidsOf(world, skip = () => false) {
  const cell = 4, map = new Map();
  for (const c of world.colliders) {
    if (skip(c)) continue;
    const m = c.radius + 1.2;
    for (let i = Math.floor((c.x - m) / cell); i <= Math.floor((c.x + m) / cell); i++) for (let j = Math.floor((c.z - m) / cell); j <= Math.floor((c.z + m) / cell); j++) { const k = i * 4096 + j; if (!map.has(k)) map.set(k, []); map.get(k).push(c); }
  }
  return (x, z, r) => {
    for (const c of map.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell)) || []) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.radius + r) ** 2) return true;
    return world.offLimits(x, z, r);
  };
}
/** Everywhere a disc of radius `r` can get to from `from`, on a half-metre grid over the whole map. */
export function flood(solid, from, r, step = 0.5) {
  const N = Math.round(2 * MAP_BOUND / step), seen = new Uint8Array((N + 1) ** 2), ix = v => Math.round((v + MAP_BOUND) / step), at = i => -MAP_BOUND + i * step;
  const q = [ix(from[1]) * (N + 1) + ix(from[0])]; seen[q[0]] = 1;
  let edge = 0;
  while (q.length) {
    const k = q.pop(), i = k % (N + 1), j = (k - i) / (N + 1);
    if (i === 0 || j === 0 || i === N || j === N) { edge++; continue; }
    for (const d of [1, -1, N + 1, -N - 1]) { const n = k + d; if (seen[n]) continue; const a = n % (N + 1), b = (n - a) / (N + 1); if (solid(at(a), at(b), r)) continue; seen[n] = 1; q.push(n); }
  }
  const has = (x, z) => seen[ix(z) * (N + 1) + ix(x)] === 1;
  return { has, near: (x, z, d) => { for (let u = -d; u <= d; u += step) for (let v = -d; v <= d; v += step) if (u * u + v * v <= d * d && has(x + u, z + v)) return true; return false; }, edge, cells(fn) { for (let k = 0; k < seen.length; k++) if (seen[k]) { const i = k % (N + 1); fn(at(i), at((k - i) / (N + 1))); } } };
}

/** The walk's controls as the ATV sees them, with no page behind them. */
function handsOn(THREE, world, solid) {
  const camera = new THREE.PerspectiveCamera(); camera.position.set(ATV_PARK.x, 7, ATV_PARK.z);
  const c = {
    camera, moveForward: false, moveBackward: false, moveLeft: false, moveRight: false, analogMove: { x: 0, y: 0 }, analogLook: { x: 0, y: 0 }, lookRate: { yaw: 2.7, pitch: 1.9 },
    boundaryBounds: BOUNDS, basePosition: new THREE.Vector3(), euler: new THREE.Euler(0, 0, 0, 'YXZ'), eyeHeight: 1.6, walkGrid: null,
    testCollision: (x, z) => solid(x, z, 0.25), groundAt: (x, z) => world.getTerrainHeight(x, z), releaseKeys() {}, nearestFreeSpot: () => null
  };
  world.vehicle.controls = c;
  return c;
}

/** Drive along `way` ([x, z] points) with the stick, looking a little ahead; the time it took, or where it stuck. */
function driveAlong(world, c, way, { onFrame = null, stopAt = 5 } = {}) {
  const v = world.vehicle, dt = 1 / 60; let leg = 0, t = 0, still = 0;
  const pts = []; for (let i = 0; i + 1 < way.length; i++) { const [a, b] = [way[i], way[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 1.5)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  pts.push(way[way.length - 1]);
  const end = pts[pts.length - 1];
  while (t < 240) {
    if (Math.hypot(end[0] - v.x, end[1] - v.z) < stopAt) return { ok: true, t };
    let best = leg, bd = Infinity; for (let i = leg; i < Math.min(pts.length, leg + 14); i++) { const d = Math.hypot(pts[i][0] - v.x, pts[i][1] - v.z); if (d < bd) { bd = d; best = i; } } leg = best;
    const aim = pts[Math.min(pts.length - 1, leg + 2 + Math.round(Math.abs(v.speed) * 0.22))];
    const want = Math.atan2(aim[0] - v.x, aim[1] - v.z), off = Math.atan2(Math.sin(want - v.yaw), Math.cos(want - v.yaw));
    c.analogMove.x = -Math.max(-1, Math.min(1, off * 2.6)); c.analogMove.y = Math.abs(off) > 0.9 ? 0.25 : Math.abs(off) > 0.45 ? 0.6 : 1;
    // It brakes for a bend, as a person does: the most the way turns in the stretch it needs to slow down in.
    const head = i => Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), ahead = Math.min(pts.length - 2, leg + 3 + Math.round(v.speed * v.speed / 14));
    let bend = 0; for (let i = leg + 1; i <= ahead; i++) { const d = head(i) - head(Math.max(leg, i - 5)); bend = Math.max(bend, Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))); }
    const most = bend > 1.2 ? 3 : bend > 0.6 ? 5 : bend > 0.3 ? 8 : Infinity;
    if (v.speed > most) c.analogMove.y = v.speed > most + 1 ? -1 : 0; else if (most < Infinity) c.analogMove.y = Math.min(c.analogMove.y, 0.5);
    v.drive(dt, c); t += dt; onFrame?.(v, c, t);
    still = Math.abs(v.speed) < 0.3 ? still + dt : 0;
    if (still > 3) return { ok: false, t, at: [v.x, v.z] };
  }
  return { ok: false, t, at: [v.x, v.z] };
}

const pairsOf = hits => { const out = new Map(); for (const h of hits) { const k = [h.a, h.b].sort().join(' <-> '); if (!out.has(k) || out.get(k).depth < h.depth) out.set(k, h); } return [...out.entries()]; };

export async function runCountryChecks({ THREE, World, data, check, SHAPE, only = null, place = null }) {
  const does = part => !only || only === part;
  if (only === 'swamp') return;
  console.log('\nThornmere — the country round the swamp\n');
  const bake = World.prototype.bakeStatics;
  World.prototype.bakeStatics = function () {};
  let w; try { w = new World(null); } finally { World.prototype.bakeStatics = bake; }
  const country = w.country, open = REGIONS.filter(r => r.built && (!place || r.key === place));
  if (place && !open.length) { check(false, '', `no finished region is called "${place}"`); return; }
  const spawn = [data.spawn.pos[0], data.spawn.pos[2]];
  check(w.bounds.minX === -MAP_BOUND && 2 * MAP_BOUND >= 500, `the world says how far it runs: ${2 * MAP_BOUND} m across`);

  if (does('tracks')) {
  // Every track: its whole width and 1.5 m either side, clear from end to end; never steeper than the ATV climbs.
  {
    const bad = new Set(); let steep = 0;
    const solid = solidsOf(w, c => w.vehicle.discs.includes(c));
    for (const s of country.gates) s.open = true;
    for (const t of TRACKS) for (let i = 0; i < t.line.length; i++) {
      const p = t.line[i];
      if (i) steep = Math.max(steep, Math.abs(w.getTerrainHeight(p.x, p.z) - w.getTerrainHeight(t.line[i - 1].x, t.line[i - 1].z)) / Math.max(0.1, p.s - t.line[i - 1].s));
      for (let o = -TRACK_CLEAR; o <= TRACK_CLEAR + 1e-6; o += 0.4) {
        // A bridge is as wide as its rails: 3.7 m from the middle.
        const x = p.x + p.tz * o, z = p.z - p.tx * o;
        const bridge = REGIONS.some(r => r.plan?.BRIDGES.some(b => b.kind === 'track' && Math.abs(r.plan.onBridge(b, p.x - r.x, p.z - r.z)[0]) < b.hl + 1.5));
        if (bridge && Math.abs(o) > 3.7) continue;
        if (solid(x, z, 0)) bad.add(`${t.id} at ${p.s.toFixed(0)} m, ${o.toFixed(1)} m off its middle (${x.toFixed(0)}, ${z.toFixed(0)})`);
      }
    }
    check(TRACK_CLEAR >= TRACK_HALF + 1.5 && bad.size === 0, `${TRACKS.length} tracks, ${Math.round(TRACKS.reduce((n, t) => n + t.length, 0))} m: clear for their whole width and 1.5 m either side`, `${bad.size} places on the tracks are blocked: ${[...bad].slice(0, 8).join('; ')}`);
    check(steep < 0.3, `no track is steeper than ${(steep * 100).toFixed(0)} in 100`, `a track rises ${(steep * 100).toFixed(0)} in 100`);
    for (const s of country.gates) s.open = false;
  }

  // Shut, a gate cannot be passed or gone round, by a walker or by the ATV.
  {
    const f = flood(solidsOf(w), spawn, 0.25); const got = new Set(); let wet = 0;
    f.cells((x, z) => { const r = MAP.regionAt(x, z, -14); if (r) got.add(r.id); if (w.getTerrainHeight(x, z) < PLAN.TAR_LEVEL + 0.05) wet++; });
    check(got.size === 0, `with all ${GATES.length} gates shut no region can be walked into`, `shut gates are gone round into ${[...got].join(', ')}`);
    check(wet === 0 && f.edge === 0, 'no ground that can be reached lies in the tar or at the edge of the map', `${wet} reachable cells are in the tar, ${f.edge} on the edge`);
    check(new Set(GATES.map(g => g.region)).size === REGIONS.length, 'every region has a gate');
    w.setGates(Object.fromEntries(REGIONS.map(r => [r.id, { open: false, line: `X: FINISH Y FIRST` }])));
    check(country.aimTargets().length === GATES.length && country.aimTargets().every(t => t.prompt), 'every shut gate says which site to finish first');
    w.setGates(Object.fromEntries(REGIONS.map(r => [r.id, { open: true, line: '' }])));
    const ajar = country.gates.filter(g => g.open && !REGIONS.find(r => r.id === g.gate.region).built);
    check(ajar.length === 0, 'the gate of a region that is not finished never opens', `open onto nothing: ${ajar.map(g => g.gate.id).join(', ')}`);
  }
  // Each pole, down and up, clear of its own gate, measured square to it.
  {
    const bad = [];
    for (const lift of [0, 1]) for (const g of country.gates) {
      g.lift = lift; g.open = Boolean(lift); country.swing(0);
      const root = new THREE.Group(), node = g.node, pole = g.pole, home = [node.parent, pole.parent];
      root.attach(node); root.attach(pole); root.updateMatrixWorld(true);
      for (const [k, h] of pairsOf(findOverlaps(root, { tolerance: 0.06, label: o => o.name, frame: node.matrixWorld.clone().invert() }))) bad.push(`${lift ? 'up' : 'down'}: ${k} by ${h.depth.toFixed(2)} m`);
      home[0].attach(node); home[1].attach(pole);
    }
    check(bad.length === 0, 'every pole hangs clear of its posts, down and up', `poles in their gates: ${[...new Set(bad)].slice(0, 6).join('; ')}`);
  }
  }
  if (does('tracks')) {
    // Down the ramp and there it is: the arrival is the ramp's foot as the ship really lands, and the ATV stands in the middle of that view.
    const X = await import('../../../src/three/ship-exterior.js'), v = w.vehicle, A = MAP.ARRIVAL;
    v.goHome();
    const L = X.solveLanding(w, X.landingPrefsFor(w)), foot = X.localToWorld(L, X.RAMP_FOOT.x, 0, X.RAMP_FOOT.z), out = X.localToWorld(L, X.RAMP_FOOT.x + 1, 0, X.RAMP_FOOT.z), pad = w.data.landmarks.find(l => l.asset === 'landing-pad').pos;
    check(Math.hypot(L.x - pad[0], L.z - pad[2]) < 0.1 && Math.hypot(foot.x - A.pos[0], foot.z - A.pos[2]) < 0.1, 'the ship sets down on the pad with the ATV in its place, its ramp\'s foot where a player arrives', `the ship lands at (${L.x}, ${L.z}), its ramp's foot at (${foot.x.toFixed(1)}, ${foot.z.toFixed(1)}), not ARRIVAL`);
    const off = (from, dx, dz) => { const a = Math.atan2(v.x - from[0], v.z - from[1]) - Math.atan2(dx, dz); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 57.3; };
    const far = Math.hypot(v.x - foot.x, v.z - foot.z), side = Math.max(off([foot.x, foot.z], out.x - foot.x, out.z - foot.z), off([A.pos[0], A.pos[2]], A.lookAt[0] - A.pos[0], A.lookAt[2] - A.pos[2]));
    check(far > 4 && far < 9 && side < 12, `the ATV stands ${far.toFixed(1)} m ahead of a player stepping off the ramp, ${side.toFixed(0)} degrees off the middle of the view`, `the ATV is ${far.toFixed(1)} m from the ramp's foot and ${side.toFixed(0)} degrees off the view`);
    const near = [...X.shipWorldColliders(L), ...w.colliders.filter(c => !v.discs.includes(c))].filter(c => c.radius === undefined ? v.x > c.minX - 1.5 && v.x < c.maxX + 1.5 && v.z > c.minZ - 1.5 && v.z < c.maxZ + 1.5 : Math.hypot(c.x - v.x, c.z - v.z) < c.radius + 1.5);
    check(near.length === 0, 'nothing solid stands within 1.5 m of it', `${near.length} solids crowd the parked ATV`);

    // How it answers, on open ground: the owner found the first one slow to turn and hardly faster than running (2026-12-27).
    const { FpsControls } = await import('../../../src/three/fps-controls.js');
    const walk = new FpsControls(new THREE.PerspectiveCamera(), null), sprint = walk.sprintSpeed * 8 / walk.damping;
    const c = handsOn(THREE, w, () => false), run = n => { for (let i = 0; i < n; i++) v.drive(1 / 60, c); };
    // East along the first straight of the east track.
    const p = TRACKS.find(t => t.id === 'east').line.find(q => q.x > 0), start = () => { Object.assign(v, { x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz), speed: 0, bar: 0, steer: 0, riding: true, shift: null }); c.moveForward = true; c.moveLeft = false; };
    start(); run(60); const after = v.speed;
    check(after > sprint * 1.6, `a second after setting off it does ${after.toFixed(1)} m/s (a sprint on foot is ${sprint.toFixed(1)})`, `a second after setting off it does only ${after.toFixed(1)} m/s; a sprint on foot is ${sprint.toFixed(1)}`);
    check(MAP.RIDE.off >= 1.9 * sprint && MAP.RIDE.track >= 5 * walk.walkSpeed * 8 / walk.damping, `off a track it does ${MAP.RIDE.off} m/s, twice a sprint; on one ${MAP.RIDE.track}, five times a walk`, 'the ATV is not much faster than walking');
    const slow = [];
    for (const v0 of [4, 10, 17, MAP.RIDE.track]) {
      start(); v.speed = v0; c.moveLeft = true; const y0 = v.yaw; run(30); const turned = (v.yaw - y0) * 57.3;
      c.moveLeft = false; run(8); const still = Math.abs(v.bar);
      if (turned < 35 || still > 0.01) slow.push(`at ${v0} m/s half a second of steering turns it ${turned.toFixed(0)} degrees, bars ${still.toFixed(2)} after letting go`);
    }
    check(slow.length === 0, 'half a second of steering turns it 35 degrees or more at any speed, and letting go stops the turn', slow.join('; '));
    c.moveForward = c.moveLeft = false; v.riding = false; v.goHome();
  }
  if (only === 'tracks') { w.dispose(); return; }
  w.setGates(Object.fromEntries(REGIONS.map(r => [r.id, { open: true, line: '' }])));
  country.swing(9);

  if (does('region')) {
    // What stands for a region from far off stands on that region's ground, not on another's.
    const astray = []; for (const s of country.regions.values()) { const b = new THREE.Box3().setFromObject(s.farBody), r = s.region; if (!b.isEmpty() && Math.max(Math.abs(b.min.x - r.x), Math.abs(b.max.x - r.x), Math.abs(b.min.z - r.z), Math.abs(b.max.z - r.z)) > 80) astray.push(r.name); }
    check(astray.length === 0, 'the outline of every region stands on its own ground', `outlines reach out of their region: ${astray.join(', ')}`);
  }
  for (const region of open) {
    const s = country.regions.get(region.id), name = region.name;
    const stations = data.sites.filter(q => q.region === region.id);
    console.log(`\n  ${name}`);
    if (does('region') || does('drive')) {
    // Laid with its parts left apart: what shares space, what is buried, where a body can go.
    for (const _ of country.lay(s, { raw: true })) void _;
    while (!s.grid.ready) await new Promise(r => setTimeout(r, 2));
    w.scene.updateMatrixWorld(true);
    const solid = solidsOf(w);
    if (does('region')) {
    {
      // Each finished thing answers for itself: they are lifted to the top for the measuring, with the swamp's and the tracks' things beside them.
      const root = new THREE.Group(); const home = new Map();
      const nodes = [...s.near.children, ...country.parts].filter(o => o !== s.ground);
      for (const o of nodes) { home.set(o, o.parent); }
      root.updateMatrixWorld(true); for (const o of nodes) root.attach(o);
      const joined = new Set(nodes.filter(o => o.userData.joins).map(o => [o.name, o.userData.joins].sort().join(' <-> ')));
      const pairs = pairsOf(findOverlaps(root, { tolerance: 0.06, turned: true, label: o => o.name || o.type })).filter(([k]) => !joined.has(k));
      check(pairs.length === 0, `no two of its ${nodes.length} things share space`, `things share space:\n${pairs.slice(0, 24).map(([k, h]) => `         ${h.depth.toFixed(2)} m  ${k}  at ${h.at.join(', ')} (${(h.at[0] - region.x).toFixed(1)}, ${(h.at[2] - region.z).toFixed(1)})`).join('\n')}`);
      const sunk = [];
      const box = new THREE.Box3();
      for (const o of nodes) { box.setFromObject(o); const c = box.getCenter(new THREE.Vector3()), g = Math.max(...[[c.x, c.z], [box.min.x, box.min.z], [box.max.x, box.min.z], [box.min.x, box.max.z], [box.max.x, box.max.z], [o.matrixWorld.elements[12], o.matrixWorld.elements[14]]].map(q => w.field.land(...q))); if (box.max.y < g - 0.1) sunk.push(`${o.name} is under the ground`); else if (box.min.y > g + 0.12 && box.min.y > PLAN.TAR_LEVEL + 0.05 && !/pole|bridge|mill|half|-iron-|watch-floor/.test(o.name)) sunk.push(`${o.name} floats ${(box.min.y - g).toFixed(2)} m`); }
      check(sunk.length === 0, 'nothing floats and nothing is buried', sunk.slice(0, 10).join('; '));
      for (const o of nodes) home.get(o).attach(o);
    }
    const foot = flood(solid, spawn, 0.25);
    const missed = stations.filter(q => !foot.has(q.approachPos[0], q.approachPos[2])).map(q => q.id);
    check(stations.length === region.plan.STATIONS.length && missed.length === 0, `all ${stations.length} of its stations are reached on foot from the pad`, `not reached on foot: ${missed.join(', ')}`);
    let wet = 0, first = null; foot.cells((x, z) => { if (w.getTerrainHeight(x, z) < PLAN.TAR_LEVEL + 0.05 || region.plan.wet(x - region.x, z - region.z, 0) && !region.plan.BRIDGES.some(b => { const [a, k] = region.plan.onBridge(b, x - region.x, z - region.z); return Math.abs(a) < b.hl + 0.6 && Math.abs(k) < b.hw + 0.1; })) { wet++; first ||= [x, z]; } });
    check(wet === 0, 'nobody can stand in a stream', `${wet} reachable cells are in the tar, first at ${first}`);
    const wheels = flood(solid, [ATV_PARK.x, ATV_PARK.z - 2.4], 0.85);
    const far = stations.filter(q => !wheels.near(q.approachPos[0], q.approachPos[2], 24)).map(q => q.id);
    check(far.length === 0, 'and by ATV, to within a short walk of each door', `the ATV cannot get near ${far.join(', ')}`);
    {
      const low = SHAPE.lowOverhead(THREE, Object.create(w, { data: { value: { ...w.data, sites: stations } } }), (() => { const out = []; foot.cells((x, z) => { if (Math.hypot(x - region.x, z - region.z) < 74) out.push([x, z]); }); return out.filter((_, i) => i % 5 === 0); })(), { low: 2.0 });
      check(low.length === 0, 'nothing hangs lower than 2 m over ground a player can reach', `${low.length} places lie under something lower than 2 m, first at (${low.slice(0, 6).map(p => p.map(v => (+v).toFixed(1)).join(', ')).join(') (')})`);
    }
    {
      const off = [];
      for (const q of stations) { const way = MAP.wayTo(q.id, spawn); if (!way) { off.push(q.id); continue; } for (let k = 0; k + 1 < way.length; k++) { const [a, b] = [way[k], way[k + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / (n || 1), z = a[1] + (b[1] - a[1]) * i / (n || 1); if (!foot.near(x, z, 0.75)) { off.push(`${q.id} near (${x.toFixed(0)}, ${z.toFixed(0)})`); k = way.length; break; } } } }
      check(off.length === 0, 'the guide\'s way to each runs along the tracks and the paths, over ground that can be walked', `the way leaves the walk: ${off.join('; ')}`);
    }
    {
      const small = [], unlit = [], bare = [], rough = [];
      const bodies = []; s.near.traverse(o => { if (!o.isMesh || o.material.transparent) return; for (let n = o; n && n !== s.near; n = n.parent) if (n.userData.phys === 'ground') return; bodies.push(o); });
      const ray = new THREE.Raycaster(), boxes = country.coverFor(region.id).slice(w.swampCover.length);
      for (const q of stations) {
        const plan = REGION_HOSTS[q.id], [fx, fz] = plan.face, y = w.getTerrainHeight(...plan.centre), a = w.benchAnchor(q.questId);
        const reach = (dx, dy, dz, [px, pz], h) => { ray.far = 40; ray.set(new THREE.Vector3(px, y + h, pz), new THREE.Vector3(dx, dy, dz)); const hit = ray.intersectObjects(bodies, false)[0]; return hit ? hit.distance : 40; };
        const edge = PLAN.hostToWorld(plan, 0, 1.2), side = PLAN.hostToWorld(plan, 3.6, 1.2);
        const across = reach(fz, 0, -fx, edge, 1.4) + reach(-fz, 0, fx, edge, 1.4), deep = reach(-fx, 0, -fz, side, 1.4) + reach(fx, 0, fz, side, 1.4), head = reach(0, 1, 0, edge, 0.2) + 0.2;
        if (across < 11.2 || deep < 9.6 || head < 4.4) small.push(`${q.id}: ${across.toFixed(1)} m across, ${deep.toFixed(1)} m deep, ${head.toFixed(1)} m overhead`);
        if (head > 15) small.push(`${q.id} has no roof`);
        if (s.shop.lamps.filter(l => { const p = l.getWorldPosition(new THREE.Vector3()); return Math.hypot(p.x - a.position[0], p.z - a.position[2]) < 9; }).length < 2) unlit.push(q.id);
        if (!covered(boxes, [q.approachPos[0], y + 1.6, q.approachPos[2]]) || !covered(boxes, [a.position[0], a.topY, a.position[2]])) bare.push(q.id);
        const h = []; for (let i = -4; i <= 4; i += 2) for (let j = -4; j <= 4; j += 2) h.push(w.getTerrainHeight(plan.centre[0] + i, plan.centre[1] + j)); if (Math.max(...h) - Math.min(...h) > 0.06) rough.push(q.id);
      }
      check(small.length === 0, 'every room is at least 11.2 m across, with 4.4 m over the plate and a roof', `rooms:\n         ${small.join('\n         ')}`);
      check(unlit.length === 0 && bare.length === 0 && rough.length === 0, 'every room has two lamps, keeps the sky out and has a level floor', `short of lamps: ${unlit}; not covered: ${bare}; uneven: ${rough}`);
    }

    }
    const wheels = flood(solid, [ATV_PARK.x, ATV_PARK.z - 2.4], 0.85);
    // The ATV is driven there from the pad, by the same code the player drives it with.
    if (does('drive')) {
      const c = handsOn(THREE, w, solid), v = w.vehicle; v.stand(1); v.mount(); w.setBenchDeployed(stations[0].questId, false);
      let under = 0, tilt = 0, fast = 0, jump = 0; const last = new THREE.Vector3().copy(c.camera.position); let seen = 0;
      const nearest = stations.map(q => ({ q, way: MAP.wayTo(q.id, [v.x, v.z]) }));
      const goal = nearest[Math.floor(nearest.length / 2)].way;
      // To the end of the track: the last point of the way that lies on one.
      let lastOn = goal.length - 1; while (lastOn > 0 && !(MAP.trackAt(...goal[lastOn])?.d < 1.5)) lastOn--;
      const run = driveAlong(w, c, goal.slice(0, lastOn + 1), { onFrame(at, h) { const p = h.camera.position; if (p.y < w.getTerrainHeight(p.x, p.z) + 0.3) under++; tilt = Math.max(tilt, Math.abs(at.pitch), Math.abs(at.roll)); fast = Math.max(fast, at.speed); if (seen++ > 30) jump = Math.max(jump, p.distanceTo(last)); last.copy(p); } });
      check(run.ok, `the ATV is driven from the pad to it in ${run.t.toFixed(0)} s`, `the ATV sticks at ${run.at?.map(n => n.toFixed(1))} after ${run.t.toFixed(0)} s`);
      check(under === 0 && tilt < 0.4 && jump < 0.7, `the camera stays over the ground and moves evenly (at most ${jump.toFixed(2)} m a frame), the ATV never tips past ${(tilt * 57.3).toFixed(0)} degrees, top speed ${fast.toFixed(1)} m/s`, `camera under the ground ${under} frames, tilt ${(tilt * 57.3).toFixed(0)} degrees, camera jump ${jump.toFixed(2)} m`);
      check(v.dismount() && !solid(c.basePosition.x, c.basePosition.z, 0.25), 'getting off puts the player on clear ground');
      // From anywhere it can be, it can get out again: run into things at every heading, then back off.
      let stuck = 0, tries = 0; const r = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(77);
      const spots = []; wheels.cells((x, z) => { if (Math.hypot(x - region.x, z - region.z) < 60) spots.push([x, z]); });
      for (let i = 0; i < 260; i++) {
        const [x, z] = spots[Math.floor(r() * spots.length)]; v.x = x; v.z = z; v.yaw = r() * 6.283; v.speed = v.bar = v.steer = 0; v.riding = true; v.shift = null; v.placeDiscs(); if (v.hits(c, v.x, v.z, v.yaw)) continue; tries++;
        c.analogMove.x = r() * 2 - 1; c.analogMove.y = 1; for (let f = 0; f < 150; f++) v.drive(1 / 60, c);
        const from = [v.x, v.z]; let out = 0;
        for (const [gx, gy] of [[0, -1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) { c.analogMove.x = gx; c.analogMove.y = gy; for (let f = 0; f < 80; f++) { v.drive(1 / 60, c); out = Math.max(out, Math.hypot(v.x - from[0], v.z - from[1])); } }
        if (out < 1.2) stuck++;
      }
      check(stuck === 0 && tries > 100, `run into whatever is there ${tries} times, it always gets away again`, `the ATV stayed stuck ${stuck} times of ${tries}`);
      v.riding = false; v.goHome();
      const spot = MAP.parkNear(region.x, region.z, g => country.isOpen(g), 14);
      check(spot && wheels.near(spot.x, spot.z, 1) && Math.hypot(spot.x - region.x, spot.z - region.z) < 45, 'left behind, it is brought to a track in the region');
    }
    country.drop(s);
    }

    // As the game builds it: small steps, and everything freed when it goes.
    if (does('cost')) {
      const world = new World(null), at = world.country, state = at.regions.get(region.id);
      consolidateStatic(world.scene, { keep: ['color'] });
      at.thin(new THREE.Vector3(...data.spawn.pos));
      const cost = () => { let draws = 0, tris = 0; world.scene.traverseVisible(o => { if (!o.isMesh) return; draws++; tris += Math.min(o.geometry.drawRange.count, o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); return { draws, tris: Math.round(tris) }; };
      const swamp = { draws: 0, tris: 0 }, spots = [[data.spawn.pos[0], data.spawn.pos[2]], ...Object.values(PLAN.MOUNDS).map(m => [m.x, m.z]), ...PLAN.YARDS.map(y => [y.x, y.z])];
      for (const [x, z] of spots) { at.thinAt = null; at.thin(new THREE.Vector3(x, 5, z)); const c = cost(); swamp.draws = Math.max(swamp.draws, c.draws); swamp.tris = Math.max(swamp.tris, c.tris); }
      check(swamp.draws <= SWAMP_BUDGET.draws && swamp.tris <= SWAMP_BUDGET.tris, `from the spawn, every mound and every yard the swamp never draws more than ${swamp.draws} things, ${Math.round(swamp.tris / 1000)}k triangles (at most ${SWAMP_BUDGET.draws}, ${SWAMP_BUDGET.tris / 1000}k)`);
      at.thinAt = null; at.thin(new THREE.Vector3(...data.spawn.pos)); const near = !at.worksFar.visible && world.worksDrawn.hulls.every(h => h.visible);
      at.thinAt = null; at.thin(new THREE.Vector3(region.x, 5, region.z)); const gone = at.worksFar.visible && ![...world.worksDrawn.hulls, ...world.worksDrawn.movers.map(m => m.o), ...world.worksDrawn.details.map(q => q.o)].some(h => h.visible);
      check(near && gone, 'the tar works stands whole in the swamp and is one low shape from a region', `the tar works is not swapped for its far shape (whole near: ${near}, gone far: ${gone})`);
      at.thinAt = null; at.thin(new THREE.Vector3(...data.spawn.pos));
      const sizeBefore = world.scene.children.length, anchors = world.benchAnchors.size;
      let best = null, made = [], freed = 0, left = null;
      for (let run = 0; run < 3; run++) {
        const ms = []; const it = at.lay(state); let r; do { const t = performance.now(); r = it.next(); ms.push(performance.now() - t); } while (!r.done);
        best = best ? best.map((v, i) => Math.min(v, ms[i] ?? v)) : ms;
        while (!state.grid.ready) await new Promise(q => setTimeout(q, 2));
        if (run === 2) {
          // All along the tracks inside it, and its middle: the dearest place counts.
          at.settle(region.x, region.z);
          const spots = [[region.x, region.z], ...TRACKS.flatMap(t => t.line.filter((p, i) => i % 8 === 0 && Math.hypot(p.x - region.x, p.z - region.z) < 66).map(p => [p.x, p.z]))];
          left = { draws: 0, tris: 0, spots: spots.length };
          for (const [x, z] of spots) { at.thinAt = null; at.thin(new THREE.Vector3(x, 5, z)); const c = cost(); if (c.draws > left.draws) left.draws = c.draws; if (c.tris > left.tris) { left.tris = c.tris; left.at = [Math.round(x), Math.round(z)]; } }
        }
        made = []; freed = 0; state.near.traverse(o => { if (o.isMesh) { made.push(o.geometry); o.geometry.addEventListener('dispose', () => freed++); } });
        // The middle of one region can be near enough to its neighbour for that to be laid too: it is taken down first, so what is counted is this one's.
        for (const other of at.regions.values()) if (other !== state) at.drop(other);
        const shop = state.shop; at.drop(state); if (shop.disposables.length) made.push(null);
      }
      check(Math.max(...best) <= STEP_MS, `it is laid in ${best.length} steps, the longest ${Math.max(...best).toFixed(1)} ms (at most ${STEP_MS})`, `a step takes ${Math.max(...best).toFixed(1)} ms (step ${best.indexOf(Math.max(...best))} of ${best.length})`);
      check(freed >= new Set(made).size && world.scene.children.length === sizeBefore && world.benchAnchors.size === anchors && !world.siteMarkers.has(stations[0].questId), `dropped, it frees all ${made.length} of its shapes and leaves nothing behind`, `${made.length - freed} shapes kept, ${world.scene.children.length - sizeBefore} things and ${world.benchAnchors.size - anchors} benches left behind`);
      check(left.draws <= BUDGET.draws && left.tris <= BUDGET.tris, `from ${left.spots} places in it the world never draws more than ${left.draws} things, ${Math.round(left.tris / 1000)}k triangles (at most ${BUDGET.draws}, ${BUDGET.tris / 1000}k)`, `from ${left.at} the world draws ${left.tris} triangles, and up to ${left.draws} things (at most ${BUDGET.draws}, ${BUDGET.tris})`);
      world.dispose();
    }
  }
  w.dispose();
}

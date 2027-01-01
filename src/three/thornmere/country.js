/**
 * thornmere/country.js — Everything beyond the swamp, as the world runs it: the tracks and what stands along them, the gates, and the
 * regions, which come and go with the player. What there is and where it stands is `map-plan.js`; this is when it is there.
 *
 * COMING AND GOING. A region is far more than a frame can build. While the player is far it is an outline over a coarse foot of ground.
 * Inside `NEAR` metres of its middle (on a computer `EARLY`) it is built by a generator, `BUDGET` ms a frame, and stands
 * behind its outline until it is whole (`reveal`); where two stand at once the nearer has the lamps and the masks that keep the sun out of rooms (`lightUp`). Beyond `DROP` metres
 * it is taken down and everything it made is freed. Someone set down inside a region (a bench opened from the list) has it built at once
 * (`settle`).
 *
 * WHAT STOPS A BODY out here is asked, not listed: `blocks(x, z, r)` is true over the tar, in a stream, at a shut gate, against anything
 * beside a track, and against what a built region holds. The swamp's own colliders are untouched.
 *
 * FAR THINGS ARE NOT DRAWN, and all of it comes and goes at an edge that moves with the player (`ring.js`). A room of the swamp gives way to its stand-in beyond `FAR_ROOM`, what stands along a track is left out beyond
 * `FAR_PROP`, and a region beyond `FAR_HAZE`. The tar works round the rooms stands whole while the player is anywhere in the swamp, its small
 * parts only near them; from beyond `FAR_SWAMP` it is one low shape (`outlines.js`).
 */

import * as THREE from 'three';
import { mergeStatic, enableAO } from '../materials/pbr-kit.js';
import { buildWalkGrid } from '../walk-grid.js';
import { REGIONS, GATES, TRACK_SOLIDS, REGION_HOSTS, atGate, offGround, groundHeight, landHeight, regionOf } from './map-plan.js';
import { ROOM, TAR_LEVEL } from './site-plan.js';
import { groundSteps, buildGround, finishNow } from './terrain.js';
import { buildTrackside, signMaterial } from './trackside.js';
import { LAMPS_UP } from './atmosphere.js';
import { buildOutline, buildSwampOutlines, buildWorksOutline } from './outlines.js';
import { Shop, drawLots, lotsFrom, mergeSteps } from './region-kit.js';
import { buildChannels } from './regions/channels.js';
import { buildGrove } from './regions/grove.js';
import { buildPools } from './regions/pools.js';
import { buildRings } from './regions/rings.js';
import { buildSnags } from './regions/snags.js';
import { buildMire } from './regions/mire.js';
import { DETAIL_FAR, ENGINE_FAR } from './works/index.js';
import { comesAt, standAt, cutList, standWhole, hasRing, makeDial, turnDial, SHUT, SLACK, LAP } from '../ring.js';

export const NEAR = 140;
/**
 * On a computer it is begun from here: from anywhere in the swamp, nearest first and one at a time, so it has long been ready when the player reaches it.
 * Its shaders alone take several seconds, and an ATV covers the way from `NEAR` in three.
 */
const EARLY = 200;
/**
 * ... and stands in full within this many metres of the player, its outline beyond (ring.js). A region is 74 m from its middle to its edge, so `EARLY` leaves
 * a walk of `EARLY` - 74 - `WHOLE` metres to make it ready in. One that is only finished when they are already nearer catches up: its edge runs out from the
 * player at `CATCH_UP` metres a second.
 */
const WHOLE = 84;
const CATCH_UP = 45;
export const DROP = 215;
/** Milliseconds a frame a region may take while it is being laid. */
const BUDGET = 3.5;
const FAR_PROP = 110, PROP_BAND = 12;
/** A pole over a track, or the vehicle: gone from sight well before that. */
const FAR_SMALL = 80;
const AT = new THREE.Vector3();
/** Where a lamp waits that no region uses: far below the map, each on its own. */
const putAway = i => new THREE.Vector3(i * 40, -900, 0);
const NEAR_CASE = 38, NEAR_LAMP = 38, CASE_BAND = 9;
/** The swamp's ground is drawn in full within this many metres of the player. */
const FAR_SWAMP = 110;
/** Its works stand whole while the player is this near the swamp's middle (m), and are the one low shape from beyond the second: the edge runs out of them between. */
const FAR_WORKS = [98, 122];
/** The longest a finished region waits for its baked light (ms). */
const LIGHT_WAIT = 6000;
/** A room of the swamp, and a whole region in the haze. */
const FAR_ROOM = 76, ROOM_BAND = 9;
const FAR_HAZE = 330;
/** The fortress gate from its middle to its furthest corner, and a step over. */
const GATE_WIDE = 20;
/** Lamps held ready for a region, so the number of lights in the scene never changes. */
const LAMP_SLOTS = 34;

const BUILDERS = { channels: buildChannels, grove: buildGrove, pools: buildPools, rings: buildRings, snags: buildSnags, mire: buildMire };

/** Discs in a grid, so asking about a point looks at the few near it. */
class Discs {
  constructor(cell = 4) { this.cell = cell; this.map = new Map(); }
  key(i, j) { return i * 4096 + j; }
  add(c) {
    const s = this.cell;
    for (let i = Math.floor((c.x - c.radius) / s); i <= Math.floor((c.x + c.radius) / s); i++) for (let j = Math.floor((c.z - c.radius) / s); j <= Math.floor((c.z + c.radius) / s); j++) {
      const k = this.key(i, j); if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(c);
    }
  }
  hit(x, z, r) {
    const s = this.cell;
    for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++) for (let j = Math.floor((z - r) / s); j <= Math.floor((z + r) / s); j++) {
      for (const c of this.map.get(this.key(i, j)) || []) { const dx = x - c.x, dz = z - c.z, m = c.radius + r; if (dx * dx + dz * dz < m * m) return true; }
    }
    return false;
  }
}

export class Country {
  constructor(world) {
    this.world = world;
    this.regions = new Map();
    this.gateState = new Map();
    world.M.sign = signMaterial(o => world.own(o));
    world.cover.apply(world.M.sign);
    const stock = new Shop(world).stock;
    stock.own = (...o) => world.own(...o); stock.lamps = world.lamps;

    this.ground = this.groundMesh(world.own(buildGround('tracks')), 'tracks-ground');
    world.scene.add(this.ground);
    const side = buildTrackside(world.ctx, stock);
    this.parts = side.parts;
    this.chunks = side.chunks;
    for (const c of this.chunks) world.scene.add(c);
    this.gates = side.gates;
    for (const g of this.gates) { mergeStatic(g.arm, { keep: ['color'] }); g.pole.userData.noMerge = true; world.scene.add(g.pole); }

    this.solids = new Discs();
    for (const c of TRACK_SOLIDS) this.solids.add(c);

    // What never changes out there is one group. The outline of a region that is not finished stands until the haze has it.
    this.hazed = [];
    const always = this.always = new THREE.Group();
    always.name = 'far-country'; always.userData.phys = 'ambient'; always.userData.noMerge = true;
    for (const region of REGIONS) {
      // A region's own living trees stand whether it is built or not: they are drawn with all the world's.
      if (region.plan?.standing) world.scene.add(world.forest.stand(region.plan.standing(region.x, region.z), `${region.key}-trees`));
      const ground = this.groundMesh(buildGround(region.key, { step: 4 }), `far-ground-${region.key}`);
      const body = buildOutline(world.ctx, region);
      if (!region.built) {
        always.add(ground);
        mergeStatic(body, { keep: ['color'] });
        body.userData.noMerge = true;
        world.scene.add(body);
        this.hazed.push({ o: body, x: region.x, z: region.z });
        continue;
      }
      const far = new THREE.Group();
      far.name = `far-${region.key}`; far.userData.phys = 'ambient'; far.userData.noMerge = true;
      this.hazed.push({ o: far, x: region.x, z: region.z });
      world.own(ground.geometry);
      mergeStatic(body, { keep: ['color'] });
      far.add(ground, body);
      world.scene.add(far);
      // A region's own trees belong to the forest, which draws near and far ones itself: they stand always.
      if (region.plan.TREES) world.scene.add(world.forest.stand(region.plan.TREES.map(t => ({ ...t, x: region.x + t.u, z: region.z + t.v, y: t.y ?? Math.max(landHeight(region.x + t.u, region.z + t.v), TAR_LEVEL) - 0.7 })), `trees-${region.key}`));
      const dial = makeDial();
      for (const o of [ground, body]) comesAt(o, { side: -1, dial });
      this.regions.set(region.id, { region, far, farGround: ground, farBody: body, dial, box: null, near: null, steps: null, shop: null, grid: null, solids: null, hosts: [], ready: false });
    }
    if (world.vista) for (const o of [...world.vista.children]) if (o.isMesh && !o.userData.noMerge) always.add(o);
    always.userData.noMerge = false;
    mergeStatic(always, { keep: ['color'] });
    always.userData.noMerge = true;
    world.scene.add(always);
    // Each room of the swamp has a stand-in for when it is far off, and the swamp's ground a coarser one for when all of it is.
    this.roomFar = buildSwampOutlines(world.ctx);
    for (const r of this.roomFar) { mergeStatic(r.o, { keep: ['color'] }); r.o.userData.noMerge = true; world.scene.add(r.o); comesAt(r.o, { at: FAR_ROOM, band: ROOM_BAND, side: -1 }); r.o.visible = false; if (r.to) r.o.traverse(m => { if (m.isMesh) cutList(m, FAR_ROOM + ROOM_BAND, r.to); }); }
    this.worksFar = buildWorksOutline(world.ctx);
    world.scene.add(this.worksFar);
    this.swampFar = this.groundMesh(world.own(buildGround('swamp', { step: 3 })), 'far-ground-swamp');
    world.scene.add(this.swampFar);
    this.worksDial = makeDial(1e4);
    comesAt(this.worksFar, { side: -1, dial: this.worksDial }); comesAt(this.swampFar, { at: FAR_SWAMP, side: -1 }); this.worksFar.visible = this.swampFar.visible = false;
    this.blocks = this.blocks.bind(this);
  }

  groundMesh(geo, name) {
    const m = new THREE.Mesh(geo, this.world.groundMaterial);
    m.name = name;
    m.userData.phys = 'ground';
    m.userData.noWeather = true;
    m.receiveShadow = this.world.t4;
    return m;
  }

  /** After the lamp pool is made: the slots a built region's lamps go into. */
  holdLamps(pool) {
    this.pool = pool;
    this.slots = Array.from({ length: LAMP_SLOTS }, (_, i) => pool.add({ color: 0xe8a440, intensity: 1e-4, distance: 1, decay: 1.7, position: putAway(i) }));
  }

  /* ---------------------------------------------------------------- gates */

  /** `state`: site id -> { open, line }: is its region open, and what a shut gate says. */
  setGates(state) {
    for (const g of this.gates) {
      const s = state[g.gate.region] || { open: false, line: '' };
      const region = regionOf(g.gate.region);
      g.open = Boolean(s.open && region.built);
      g.line = s.line;
      if (!this.gatesSet) g.lift = g.open ? 1 : 0;
    }
    this.gatesSet = true;
  }
  isOpen(gate) { return Boolean(this.gates.find(g => g.gate === gate)?.open); }

  /** What the shut gate within 9 m of (x, z) says, or null. */
  shutLine(x, z) { return this.gates.find(g => !g.open && g.line && Math.hypot(g.gate.x - x, g.gate.z - z) < 9)?.line || null; }

  /** What [E] says at a shut gate. */
  aimTargets() {
    return this.gates.filter(g => !g.open && g.line).map(g => g.target || (g.target = {
      kind: 'note', reach: 9, get prompt() { return g.line; }, act: () => {},
      boxes: [{ center: [g.gate.x, g.gate.y + 1.6, g.gate.z], half: [5.4, 1.8, 0.4], rotY: Math.atan2(g.gate.out[0], g.gate.out[1]) }]
    }));
  }

  /* ---------------------------------------------------------------- where a body may not be */

  blocks(x, z, r = 0.25) {
    if (offGround(x, z, r)) return true;
    for (const g of this.gates) if (!g.open && atGate(g.gate, x, z, r)) return true;
    return this.solidAt(x, z, r);
  }
  /** Only what stands up: not the tar, not the edge of the ground. */
  solidAt(x, z, r) {
    if (this.solids.hit(x, z, r)) return true;
    for (const s of this.regions.values()) {
      if (!s.near || Math.abs(x - s.region.x) > 76 || Math.abs(z - s.region.z) > 76) continue;
      if (s.solids?.hit(x, z, r) || s.grid?.blocks(x, z, r)) return true;
    }
    return false;
  }

  /* ---------------------------------------------------------------- regions */

  /** Lay a region, yielding between small pieces of work. `raw`: leave the parts apart, for the checks. */
  *lay(s, { raw = false } = {}) {
    const { region } = s, w = this.world;
    const shop = s.shop = new Shop(w);
    const near = s.near = new THREE.Group();
    near.name = `region-${region.key}`;
    near.position.set(region.x, 0, region.z);
    near.userData.noMerge = true; near.userData.region = region.id;
    near.visible = raw;
    // Its solids are read below, against its own ground. The world's walk map, made whenever the player arrives, leaves it out: with no
    // ground of the region's to go by it would take that ground for a wall.
    near.userData.walkThrough = true;
    w.scene.add(near);
    s.solids = new Discs();
    const geo = shop.own(yield* groundSteps(region.key));
    // The ground's vertices are the world's, so its mesh stands in the scene's own frame.
    s.ground = this.groundMesh(geo, `ground-${region.key}`);
    s.ground.position.set(-region.x, 0, -region.z);
    near.add(s.ground);
    yield;
    const stand = [];
    const steps = BUILDERS[region.key](shop);
    let r;
    while (!(r = steps.next()).done) {
      if (r.value) for (const node of r.value.nodes || [r.value.node]) stand.push({ node, live: r.value.live, host: r.value.host });
      yield;
      // Merge and stand up what is finished, so that nothing waits for the whole.
      while (stand.length) {
        const { node, live, host } = stand.shift();
        if (!raw && !live) {
          if (host) { yield* this.dormant(host); host.bench.group.userData.bench = true; }
          yield* mergeSteps(node, g => shop.own(g), { lots: 'mark' });
        }
        if (host) node.name ||= host.group.name;
        near.add(node);
        yield;
      }
    }
    const made = r.value;
    s.details = [];
    if (!raw) yield* this.gather(near, shop, s.details);
    s.animate = made.animate;
    for (const c of made.solids) s.solids.add({ x: c.x + region.x, z: c.z + region.z, radius: c.radius });
    near.updateMatrixWorld(true);
    yield;
    s.hosts = made.hosts;
    for (const { site, host } of made.hosts) {
      w.siteMarkers.set(site.questId, { site, group: host.group, indicator: host.bench.indicator });
      const at = host.group.getWorldPosition(new THREE.Vector3());
      w.registerBenchAnchor(site, { position: at, rotation: host.group.rotation }, host.bench, host.benchLocal);
      if (w.siteDone?.get(site.questId)) w.setSiteComplete(site.questId, true);
      if (!raw) this.ringBench(site.questId);
    }
    w._aimTargets = null;
    if (!this.lit || this.away(s) < this.away(this.lit)) this.lightUp(s);
    yield;
    near.traverse(o => { if (o.geometry && !o.geometry.attributes.uv1 && o.geometry.attributes.uv && [].concat(o.material).some(m => m?.aoMap)) enableAO(o.geometry); });
    if (raw) this.reveal(s, true);
    s.ready = true;
    if (w.bake) { w.bake.applyTo(near); const shown = near.visible; near.visible = true; w.bake.laid?.(near); near.visible = shown; }
    // Last, what is drawn is read for the walk; until then the listed solids hold.
    const box = { minX: region.x - 74, maxX: region.x + 74, minZ: region.z - 74, maxZ: region.z + 74 };
    // (It lists the bodies as it starts, and takes only what is drawn.)
    const shown = near.visible; near.visible = true; near.userData.walkThrough = false;
    s.grid = buildWalkGrid(near, groundHeight, box, { terrain: s.ground, budgetMs: 3 });
    near.visible = shown; near.userData.walkThrough = true;
    if (!raw) { comesAt(near, { dial: s.dial }); s.box = new THREE.Box3().setFromObject(near).expandByObject(s.far); for (const d of s.details) comesAt(d.o, { at: d.far, band: d.far * 0.22 }); for (const o of near.userData.lotted || []) drawLots(o, AT.set(region.x, 0, region.z), false); near.traverse(o => { if (o.userData.lots) o.visible = true; }); }
    // Its shaders are built, its textures sent and its baked light fetched before any of it is drawn (`reveal` waits), so it never stands half made.
    if (w.warmPart && !raw) {
      s.warming = true;
      const light = Promise.race([w.bake?.fetchPage?.(`thornmere-${region.key}`), new Promise(go => setTimeout(go, LIGHT_WAIT))]);
      Promise.all([w.warmPart(near, Boolean(this.instant), this.away(s) > NEAR), light]).finally(() => { if (s.near === near) s.warming = false; });
    }
  }

  /** The bench's own parts, merged as the swamp's are (`bakeStatics`): the cased instrument apart, because it hides. */
  *dormant({ bench }) {
    if (bench.dormant) { bench.dormant.userData.noMerge = false; mergeStatic(bench.dormant, { keep: ['color'] }); bench.dormant.userData.noMerge = true; }
    yield;
    mergeStatic(bench.group, { keep: ['color'] });
    yield;
  }

  /** The finished things' meshes, brought together by material, near half and far half, so that a region is a few dozen draws. */
  *gather(near, shop, details) {
    near.updateMatrixWorld(true);
    const halves = new Map(), c = new THREE.Vector3(), take = [];
    // Small things that are only worth drawing from close by, one group for each place they stand in (`userData.detail`; `thin` shows them).
    const zones = new Map(), close = [];
    for (const node of near.children) node.traverse(o => { if (o.userData.detail) close.push(o); });
    for (const o of close) {
      const { zone, within } = o.userData.detail;
      if (!zones.has(zone)) { const q = new THREE.Group(); q.name = `things-${zone}`; q.userData.noMerge = true; q.userData.within = within; zones.set(zone, q); near.add(q); q.updateMatrixWorld(true); }
      zones.get(zone).attach(o); delete o.userData.detail;
    }
    for (const q of zones.values()) {
      yield* mergeSteps(q, g => shop.own(g));
      const b = new THREE.Box3().setFromObject(q), m = b.getCenter(new THREE.Vector3());
      details.push({ o: q, x: m.x, z: m.z, far: q.userData.within + Math.max(0, Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2 - 9) });
      yield;
    }
    const walk = (o, phys, live) => {
      const p = phys || o.userData.phys || '';
      if (o.userData.noMerge || o.userData.mover || !o.visible || o.name === 'channels-tar' || o === near.children[0]) return;
      if (o.isMesh && !o.material.transparent && !Array.isArray(o.material) && !o.children.length) take.push([o, p, live]);
      for (const k of o.children) walk(k, p, live || o.userData.bench);
    };
    for (const node of near.children) walk(node, '', false);
    yield;
    for (const [o, phys, live] of take) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      c.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
      // A bench's own parts stay apart from the still scenery: the light bake leaves them live.
      const k = `${c.x > near.position.x - 6 ? 'e' : 'w'}${phys}${live ? '-bench' : ''}`;
      if (!halves.has(k)) { const q = new THREE.Group(); q.name = `half-${k}`; if (phys) q.userData.phys = phys; if (live) q.userData.bench = true; halves.set(k, q); near.add(q); q.updateMatrixWorld(true); }
      halves.get(k).attach(o);
    }
    yield;
    for (const q of halves.values()) yield* mergeSteps(q, g => shop.own(g), { lots: 'gather' });
    near.userData.lotted = [...halves.values()].flatMap(q => q.children.filter(o => o.userData.lots));
  }

  /** The masks that keep the sun out of the rooms: the swamp's, and the nearest built region's. */
  coverFor(regionId) {
    const w = this.world;
    const mine = Object.values(REGION_HOSTS).filter(h => h.region === regionId).map(h => {
      const y = groundHeight(...h.centre), R = ROOM.r;
      return { min: [h.centre[0] - R, y - 0.5, h.centre[1] - R], max: [h.centre[0] + R, y + 6.4, h.centre[1] + R], round: 7.4, skin: regionOf(regionId).plan.ROOF_SKIN || 0 };
    });
    return [...w.swampCover, ...mine];
  }

  /** How far the player is from a region's middle. */
  away(s) { return Math.hypot(this.eyeX - s.region.x, this.eyeZ - s.region.z); }

  /** Give the lamps held ready, and the masks over the rooms, to one built region (or to none). */
  lightUp(s) {
    const w = this.world; this.lit = s;
    (this.slots || []).forEach((l, i) => {
      const mark = s?.shop.lamps[i], q = mark?.userData.lamp;
      if (q) Object.assign(l, { ...q, intensity: q.intensity * LAMPS_UP, color: new THREE.Color(q.color), position: mark.getWorldPosition(new THREE.Vector3()) });
      else { l.intensity = 1e-4; l.distance = 1; l.position.copy(putAway(i)); }
    });
    w.cover.set(s ? this.coverFor(s.region.id) : w.swampCover);
  }

  drop(s) {
    const w = this.world;
    s.steps = null;
    if (!s.near) return;
    if (s.grid) s.grid.cancelled = true;
    w.bake?.dropped?.(s.near);
    for (const { site } of s.hosts) { w.siteMarkers.delete(site.questId); w.benchAnchors.delete(site.questId); }
    w._aimTargets = null;
    if (this.lit === s) this.lightUp(null);
    s.near.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    s.near.removeFromParent();
    s.shop.dispose();
    turnDial(s.dial, SHUT); standWhole(s.farGround); standWhole(s.farBody); if (w.forest) w.forest.stale = true;
    w.cover.set(w.swampCover);
    Object.assign(s, { near: null, shop: null, grid: null, solids: null, hosts: [], animate: null, ground: null, ready: false, warming: false, waiting: null, sent: null, shown: false, box: null });
  }

  /** Build whatever region (x, z) lies in or near, now, to the end. */
  settle(x, z) {
    this.instant = true;
    for (const s of this.regions.values()) {
      if (!s.region.built || s.ready || Math.hypot(x - s.region.x, z - s.region.z) > NEAR) continue;
      if (!s.steps) s.steps = this.lay(s);
      finishNow(s.steps);
      s.steps = null;
    }
    // The player is about to stand here: no taking turns.
    this.eyeX = x; this.eyeZ = z;
    for (const s of this.regions.values()) if (s.ready) this.reveal(s, false);
    const here = [...this.regions.values()].filter(s => s.ready).sort((a, b) => this.away(a) - this.away(b))[0];
    if (here && here !== this.lit) this.lightUp(here);
    this.instant = false;
    // Its baked light is there with it, not faded in after.
    this.lightNow = true;
  }

  /**
   * A finished region and its outline take turns. What is new to the graphics card is drawn once far under the map first, a few meshes a frame, so no
   * one frame has the whole region to take in; then it stands in full round the player (`WHOLE`). `now`: whole at once, for the checks.
   */
  reveal(s, now = false, dt = 0) {
    const { near, dial, box } = s, forest = this.world.forest;
    if (now) { near.visible = s.shown = true; s.farGround.visible = s.farBody.visible = false; if (forest) forest.stale = true; return; }
    if (!(s.ready && (this.instant || s.grid?.ready && !s.warming))) return;
    if (!s.shown) {
      if (!s.waiting) { s.waiting = []; near.traverse(o => { if (o.isMesh && o.visible) s.waiting.push(o); }); s.all = [...s.waiting]; if (!this.instant) { for (const o of s.all) o.visible = false; near.position.y = -900; near.visible = true; } }
      for (const o of s.sent || []) { o.visible = false; o.frustumCulled = true; }
      s.sent = this.instant ? [] : s.waiting.splice(0, 4);
      for (const o of s.sent) { o.visible = true; o.frustumCulled = false; }
      if (s.sent.length) return;
      for (const o of s.all) o.visible = true;
      near.position.y = 0; near.updateMatrixWorld(true);
      s.all = s.waiting = s.sent = null; s.shown = true;
    }
    const x = this.eyeX, z = this.eyeZ, was = near.visible, eye = AT.set(x, 0, z);
    if (this.instant) turnDial(dial, WHOLE);
    else if (dial.at < WHOLE) {
      // It starts where the region does: over the ground between there is nothing to change.
      const gap = Math.hypot(Math.max(box.min.x - x, 0, x - box.max.x), Math.max(box.min.z - z, 0, z - box.max.z));
      turnDial(dial, Math.min(WHOLE, Math.max(dial.at, gap) + CATCH_UP * dt));
    }
    standAt(near, eye); standAt(s.farGround, eye); standAt(s.farBody, eye);
    if (near.visible === was && !this.instant) return;
    // Its shadows are in the sun's near map from the moment it begins to show (bake/runtime.js).
    if (near.visible) this.world.bake?.redraw?.();
    if (forest) forest.stale = true;
  }
  /** Does a region stand whole as far off as `d` metres? What has a reach of its own in it waits for that. */
  wholeTo(s, d) { return s.shown && s.dial.at >= d; }

  ringSwamp() {
    comesAt(this.world.terrainMesh, { at: FAR_SWAMP });
    for (const o of this.world.worksDrawn?.hulls || []) comesAt(o, { dial: this.worksDial });
  }
  /** The swamp and its outline. Its ground has an edge like any other; its works are 270 thousand triangles, so the edge is run out of them on the way to a region. */
  turnSwamp(eye) {
    const w = this.world, hulls = w.worksDrawn?.hulls;
    if (!hasRing(w.terrainMesh)) this.ringSwamp();
    standAt(w.terrainMesh, eye); standAt(this.swampFar, eye);
    if (!hulls) return;
    if (!this.worksBox) { this.worksBox = new THREE.Box3(); for (const o of [this.worksFar, ...hulls]) this.worksBox.expandByObject(o); }
    const b = this.worksBox, gap = Math.hypot(Math.max(b.min.x - eye.x, 0, eye.x - b.max.x), Math.max(b.min.z - eye.z, 0, eye.z - b.max.z)), reach = Math.hypot(Math.max(eye.x - b.min.x, b.max.x - eye.x), Math.max(eye.z - b.min.z, b.max.z - eye.z));
    const d = Math.hypot(eye.x - 2, (eye.z + 16) * (eye.z < -16 ? 1.09 : 1)), k = Math.max(0, Math.min(1, (FAR_WORKS[1] - d) / (FAR_WORKS[1] - FAR_WORKS[0]))), from = gap - SLACK - 1, to = reach + LAP + SLACK + 1;
    turnDial(this.worksDial, from + (to - from) * k);
    standAt(this.worksFar, eye); for (const o of hulls) standAt(o, eye);
  }

  /* ---------------------------------------------------------------- each frame */

  /** The poles, on their way up or down. */
  swing(dt) {
    for (const g of this.gates) {
      const to = g.open ? 1 : 0;
      if (g.lift !== to) g.lift = Math.max(0, Math.min(1, g.lift + Math.sign(to - g.lift) * dt / 2.4));
      const k = g.lift * g.lift * (3 - 2 * g.lift);
      g.arm.rotation.z = -1.32 * k;
    }
  }

  update(dt, eye) {
    this.swing(dt);
    this.eyeX = eye.x; this.eyeZ = eye.z;
    for (const s of this.regions.values()) {
      if (!s.region.built) continue;
      if (s.near) this.reveal(s, false, dt);
      if ((s.near || s.steps) && this.away(s) > DROP) this.drop(s);
      if (s.near?.visible) s.animate?.(dt);
    }
    this.build();
    // The baked light of the region that is nearest, while it stands.
    const lit = [...this.regions.values()].filter(s => s.shown && s.near?.visible).sort((a, b) => this.away(a) - this.away(b))[0];
    if (lit && lit.ready && lit !== this.lit) this.lightUp(lit);
    if (this.world.bake?.page?.(lit ? `thornmere-${lit.region.key}` : null, this.lightNow ? 1e6 : dt) !== false) this.lightNow = false;
    if (this.thinAt) this.turnSwamp(eye);
    this.thin(eye);
  }

  /**
   * Go on with the nearest region that is not finished. A far one waits for its turn: until whatever has been begun is ready, and until the
   * world itself is. (What has been begun must go on meanwhile, or the two would wait for each other.)
   */
  build() {
    const w = this.world, reach = w.t4 && w.whole !== false ? EARLY : NEAR;
    const nearest = list => list.sort((a, b) => this.away(a) - this.away(b))[0], all = [...this.regions.values()];
    const wanted = nearest(all.filter(s => s.region.built && !s.near && !s.steps && this.away(s) < reach));
    const going = nearest(all.filter(s => s.steps)), busy = going || all.some(s => s.warming);
    if (wanted && (!busy || (this.away(wanted) < NEAR && !(going && this.away(going) <= this.away(wanted))))) wanted.steps = this.lay(wanted);
    const next = nearest(all.filter(s => s.steps));
    if (!next) return;
    const end = performance.now() + BUDGET;
    do { if (next.steps.next().done) { next.steps = null; break; } } while (performance.now() < end);
  }

  /** Which of the swamp's things and the tracks' are drawn from here. Asked again every metre (ring.js `SLACK`). */
  thin(eye) {
    // The walk and the crew read the drawn scene once, in slices; nothing is left out until they have.
    const w = this.world;
    if (w.renderer && !(w._bodyGrid?.ready && (!w.crew || w.crew.sim))) return;
    if (this.thinAt && Math.hypot(eye.x - this.thinAt.x, eye.z - this.thinAt.z) < SLACK) return;
    this.thinAt = { x: eye.x, z: eye.z };
    if (!this.props) this.props = this.listProps();
    this.turnSwamp(eye);
    for (const m of w.worksDrawn?.movers || []) this.far(m.o, ENGINE_FAR, 8, eye);
    for (const q of w.worksDrawn?.details || []) this.far(q.o, DETAIL_FAR, 9, eye);
    for (const s of this.regions.values()) if (s.near && s.box) for (const d of s.details || []) standAt(d.o, eye, this.wholeTo(s, d.far * 1.22));
    // (The gate's is cut away at `to`, so once all of it lies beyond that it need not be drawn.)
    for (const r of this.roomFar) standAt(r.o, eye, !r.to || Math.hypot(eye.x - r.x, eye.z - r.z) < r.to + GATE_WIDE);
    for (const h of this.hazed) h.o.visible = Math.hypot(eye.x - h.x, eye.z - h.z) < (h.o.visible ? FAR_HAZE + 6 : FAR_HAZE);
    // A region's small parts, once its walk has been read from the whole of it.
    for (const s of this.regions.values()) if (s.shown) for (const o of s.near.userData.lotted || []) drawLots(o, eye, this.wholeTo(s, lotsFrom(o)));
    for (const p of this.props) this.far(p.o, p.far, p.band, eye);
    // The cased instrument on a bench is a handful of small things indoors; so are the lamp that says a bench is done and the plate number beside it.
    for (const id of w.siteMarkers.keys()) for (const o of this.ringBench(id)) standAt(o, eye);
  }
  /** `o` by its distance. */
  far(o, at, band, eye) { if (!hasRing(o)) comesAt(o, { at, band }); standAt(o, eye); }

  /** What is small on a bench, each with its ring. */
  ringBench(id) {
    const { group, indicator } = this.world.siteMarkers.get(id), dormant = this.world.benchAnchors.get(id)?.dormant;
    const small = group.userData.small ||= [...(dormant?.children || []).map(o => [o, NEAR_CASE]), ...(indicator ? indicator.parent.children.filter(o => o === indicator || (o.isMesh && o.material.transparent)).map(o => [o, NEAR_LAMP]) : [])]
      .map(([o, at]) => comesAt(o, { at, band: CASE_BAND }));
    return small;
  }

  /** What changes by distance, known once the world is built, so that its shaders are ready before it is shown. */
  readyRooms() {
    const w = this.world;
    for (const p of this.listProps()) comesAt(p.o, { at: p.far, band: p.band });
    for (const m of w.worksDrawn?.movers || []) comesAt(m.o, { at: ENGINE_FAR, band: 8 });
    for (const q of w.worksDrawn?.details || []) comesAt(q.o, { at: DETAIL_FAR, band: 9 });
    this.ringSwamp();
    for (const id of w.siteMarkers.keys()) this.ringBench(id);
  }

  listProps() {
    const w = this.world, out = [], c = new THREE.Vector3();
    const keep = new Set([w.terrainMesh, this.ground, w.sky, this.swampFar]);
    w.scene.updateMatrixWorld(true);
    const take = o => {
      if (!o.visible || keep.has(o) || o.isLight || o.userData.phys === 'ambient' || o.userData.region || o.name === 'crew' || o.userData.keepNear || o.userData.works || o.userData.phys === 'works' || o === this.worksFar) return;
      const b = new THREE.Box3().setFromObject(o);
      if (b.isEmpty() || o.name === 'pools') return;
      b.getCenter(c);
      const r = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
      // A room of the swamp, and the gate of the fortress, has a stand-in (`roomFar`) for when it is far off.
      const room = r < 26 ? this.roomFar.find(s => Math.hypot(s.x - c.x, s.z - c.z) < 14) : null;
      const far = room ? FAR_ROOM : r < 8 ? FAR_SMALL : FAR_PROP;
      out.push({ o, far, band: room ? ROOM_BAND : PROP_BAND });
    };
    for (const o of w.scene.children) take(o);
    return out;
  }

  dispose() { for (const s of this.regions.values()) this.drop(s); }
}

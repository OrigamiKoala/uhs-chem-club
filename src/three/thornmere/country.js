/**
 * thornmere/country.js — Everything beyond the swamp, as the world runs it: the tracks and what stands along them, the gates, and the
 * regions, which come and go with the player. What there is and where it stands is `map-plan.js`; this is when it is there.
 *
 * COMING AND GOING. A region is far more than a frame can build. While the player is far it is an outline over a coarse foot of ground.
 * Inside `NEAR` metres of its middle (less than the way to the next region's) it is built by a generator, `BUDGET` ms a frame, each part shown as
 * it is finished; where two stand at once the nearer has the lamps and the masks that keep the sun out of rooms (`lightUp`). Beyond `DROP` metres
 * it is taken down and everything it made is freed. Someone set down inside a region (a bench opened from the list) has it built at once
 * (`settle`).
 *
 * WHAT STOPS A BODY out here is asked, not listed: `blocks(x, z, r)` is true over the tar, in a stream, at a shut gate, against anything
 * beside a track, and against what a built region holds. The swamp's own colliders are untouched.
 *
 * FAR THINGS ARE NOT DRAWN. A room of the swamp is swapped for its stand-in beyond `FAR_ROOM`, what stands along a track is left out beyond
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
import { Shop, drawLots, mergeSteps } from './region-kit.js';
import { buildChannels } from './regions/channels.js';
import { buildGrove } from './regions/grove.js';
import { buildPools } from './regions/pools.js';
import { buildRings } from './regions/rings.js';
import { buildSnags } from './regions/snags.js';
import { buildMire } from './regions/mire.js';
import { DETAIL_FAR, ENGINE_FAR } from './works/index.js';
import { fadeTo, willFade } from '../dissolve.js';

export const NEAR = 140;
/** ... it takes its outline's place from here in: early enough that it has long been built, far enough that the change is a shade in the haze. */
const SHOW = 122;
export const DROP = 205;
/** Milliseconds a frame a region may take while it is being laid. */
const BUDGET = 3.5;
const FAR_PROP = 118;
/** A pole over a track, or the vehicle: gone from sight well before that. */
const FAR_SMALL = 80;
const AT = new THREE.Vector3();
/** Where a lamp waits that no region uses: far below the map, each on its own. */
const putAway = i => new THREE.Vector3(i * 40, -900, 0);
const NEAR_CASE = 34;
const FAR_SWAMP = 122;
/** A room of the swamp, and a whole region in the haze. */
const FAR_ROOM = 80;
const FAR_HAZE = 330;
/** Lamps held ready for a region, so the number of lights in the scene never changes. */
const LAMP_SLOTS = 30;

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
      this.regions.set(region.id, { region, far, farGround: ground, farBody: body, near: null, steps: null, shop: null, grid: null, solids: null, hosts: [], ready: false });
    }
    if (world.vista) for (const o of [...world.vista.children]) if (o.isMesh && !o.userData.noMerge) always.add(o);
    always.userData.noMerge = false;
    mergeStatic(always, { keep: ['color'] });
    always.userData.noMerge = true;
    world.scene.add(always);
    // Each room of the swamp has a stand-in for when it is far off, and the swamp's ground a coarser one for when all of it is.
    this.roomFar = buildSwampOutlines(world.ctx);
    for (const r of this.roomFar) { mergeStatic(r.o, { keep: ['color'] }); r.o.userData.noMerge = true; r.o.visible = false; world.scene.add(willFade(r.o)); }
    this.worksFar = buildWorksOutline(world.ctx);
    this.worksFar.visible = false;
    world.scene.add(this.worksFar);
    this.swampFar = this.groundMesh(world.own(buildGround('swamp', { step: 3 })), 'far-ground-swamp');
    this.swampFar.visible = false;
    world.scene.add(this.swampFar);
    this.swampIsFar = false;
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
    // Its shaders are built and its textures sent before any of it is drawn (`reveal` waits), so it never stands half made.
    if (w.warmPart && !raw) { s.warming = true; w.warmPart(near, Boolean(this.instant)).finally(() => { if (s.near === near) s.warming = false; }); }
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
    s.farGround.visible = s.farBody.visible = true; if (w.forest) w.forest.stale = true;
    w.cover.set(w.swampCover);
    Object.assign(s, { near: null, shop: null, grid: null, solids: null, hosts: [], animate: null, ground: null, ready: false, warming: false, waiting: null, shown: false });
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
  }

  /**
   * A finished region and its outline take turns. What is new to the graphics card comes on a few meshes a frame, behind the outline, and
   * only then does the outline go, so no one frame has the whole region to take in.
   */
  reveal(s, now = false) {
    if (!now && !(s.ready && (this.instant || s.grid?.ready && !s.warming))) return;
    const d = now ? 0 : Math.hypot(this.eyeX - s.region.x, this.eyeZ - s.region.z), show = now || d < (s.near.visible ? SHOW + 6 : SHOW);
    if (show && !s.shown) {
      if (!s.waiting) { s.waiting = []; s.near.traverse(o => { if (o.isMesh && o.visible) s.waiting.push(o); }); for (const o of s.waiting) o.visible = false; s.near.visible = true; }
      for (const o of s.waiting.splice(0, now || this.instant ? Infinity : 4)) o.visible = true;
      if (s.waiting.length) return;
      s.shown = true;
    } else if (show === s.near.visible) return;
    s.near.visible = show;
    if (show && this.instant) this.world.bake?.redraw?.();
    s.farGround.visible = s.farBody.visible = !show; if (this.world.forest) this.world.forest.stale = true;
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
      this.reveal(s);
      const d = Math.hypot(eye.x - s.region.x, eye.z - s.region.z);
      if (!s.near && !s.steps && d < NEAR) s.steps = this.lay(s);
      else if ((s.near || s.steps) && d > DROP) this.drop(s);
      if (s.steps) {
        const end = performance.now() + BUDGET;
        do { if (s.steps.next().done) { s.steps = null; break; } } while (performance.now() < end);
      }
      if (s.near?.visible) s.animate?.(dt);
    }
    // The baked light of the region that is nearest, while it stands.
    const lit = [...this.regions.values()].filter(s => s.near?.visible).sort((a, b) => this.away(a) - this.away(b))[0];
    if (lit && lit.ready && lit !== this.lit) this.lightUp(lit);
    this.world.bake?.page?.(lit ? `thornmere-${lit.region.key}` : null, dt);
    this.thin(eye);
  }

  /** Which of the swamp's things and the tracks' are drawn from here. Asked again every few metres. */
  thin(eye) {
    // The walk and the crew read the drawn scene once, in slices; nothing is left out until they have.
    const w = this.world;
    if (w.renderer && !(w._bodyGrid?.ready && (!w.crew || w.crew.sim))) return;
    if (this.thinAt && Math.hypot(eye.x - this.thinAt.x, eye.z - this.thinAt.z) < 4) return;
    this.thinAt = { x: eye.x, z: eye.z };
    if (!this.props) this.props = this.listProps();
    // The swamp is not as deep to the north as it is wide: from the west gate its nearest yard is as far off as from the others.
    const far = Math.hypot(eye.x - 2, (eye.z + 16) * (eye.z < -16 ? 1.09 : 1)) > (this.swampIsFar ? FAR_SWAMP - 8 : FAR_SWAMP);
    if (far !== this.swampIsFar) { this.swampIsFar = far; this.swampFar.visible = far; w.terrainMesh.visible = !far; }
    const works = w.worksDrawn;
    if (works) {
      this.worksFar.visible = far;
      for (const o of works.hulls) if (o.visible === far) o.visible = !far;
      for (const m of works.movers) { const show = Math.hypot(eye.x - m.x, eye.z - m.z) < ENGINE_FAR + (m.o.visible ? 5 : 0); if (m.o.visible !== show) m.o.visible = show; }
      for (const q of works.details) { const reach = DETAIL_FAR + (q.o.visible ? 5 : 0), show = !far && q.near.some(n => Math.hypot(eye.x - n.x, eye.z - n.z) - n.r < reach); if (q.o.visible !== show) q.o.visible = show; }
    }
    for (const q of this.regions.values()) if (q.near) for (const d of q.details || []) { const show = Math.hypot(eye.x - d.x, eye.z - d.z) < d.far + (d.o.visible ? 4 : 0); if (d.o.visible !== show) d.o.visible = show; }
    for (const r of this.roomFar) { const d = Math.hypot(eye.x - r.x, eye.z - r.z); r.away = d > (r.away ? FAR_ROOM - 5 : FAR_ROOM); fadeTo(r.o, r.away); }
    for (const h of this.hazed) h.o.visible = Math.hypot(eye.x - h.x, eye.z - h.z) < (h.o.visible ? FAR_HAZE + 6 : FAR_HAZE);
    // A region's small parts, once its walk has been read from the whole of it.
    for (const s of this.regions.values()) if (s.grid?.ready) for (const o of s.near.userData.lotted || []) drawLots(o, eye.x, eye.z);
    for (const p of this.props) {
      // A room and its outline take turns (dissolve.js).
      if (p.room) { fadeTo(p.o, !p.room.away); continue; }
      const show = Math.hypot(eye.x - p.x, eye.z - p.z) - p.r < p.far + (p.o.visible ? 6 : 0);
      if (p.o.visible !== show) p.o.visible = show;
    }
    // The cased instrument on a bench is a handful of small things indoors.
    for (const a of w.benchAnchors.values()) if (a.dormant) {
      const show = Math.hypot(eye.x - a.position[0], eye.z - a.position[2]) < NEAR_CASE;
      for (const o of a.dormant.children) if (o.visible !== show) o.visible = show;
    }
    // So are the lamp that says a bench is done and the plate number beside it.
    for (const { group, indicator } of w.siteMarkers.values()) if (indicator) {
      const show = Math.hypot(eye.x - group.getWorldPosition(AT).x, eye.z - AT.z) < NEAR_CASE + 12;
      if (indicator.visible === show) continue;
      for (const o of indicator.parent.children) if (o === indicator || (o.isMesh && o.material.transparent)) o.visible = show;
    }
  }

  /** The rooms that give way to an outline: known once the world is built, so that both looks have their shaders before it is shown. */
  readyRooms() {
    const b = new THREE.Box3(), c = new THREE.Vector3();
    this.world.scene.updateMatrixWorld(true);
    for (const o of this.world.scene.children) {
      if (!o.visible || o.isLight || o.userData.phys === 'ambient' || o.userData.region || b.setFromObject(o).isEmpty()) continue;
      b.getCenter(c);
      if (Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) < 52 && this.roomFar.some(s => Math.hypot(s.x - c.x, s.z - c.z) < 14)) willFade(o);
    }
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
      // The gate of the fortress is a landmark: it goes only when it is a shade in the haze.
      const landmark = Math.hypot(c.x - 44, c.z + 83) < 22 && b.max.y > 9;
      const room = r < 26 ? this.roomFar.find(s => Math.hypot(s.x - c.x, s.z - c.z) < 14) : null;
      out.push({ o, x: c.x, z: c.z, r, room, far: landmark ? 200 : r < 8 && !room ? FAR_SMALL : FAR_PROP });
    };
    for (const o of w.scene.children) take(o);
    return out;
  }

  dispose() { for (const s of this.regions.values()) this.drop(s); }
}

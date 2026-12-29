/**
 * cinderhalo.js — Cinder Halo, Learn world 14 (nuclear chemistry), as a place you walk (T4).
 *
 * A sea of impact craters in black cinder and silver ash, the planet's ring standing across the sky. The Fifth sank their nuclear works in the craters,
 * because a crater's wall is a shield. The walk goes down from one to the next, through cuttings in their rims, and at the bottom of the greatest stands the
 * reactor, the Transmutation Core, split open on a floor its own heat turned to glass, under the half-clad steel arch that was meant to seal it. Each of the
 * six small craters holds a shielded concrete cell at its back, entered by a dog-leg, with a Learn bench built into it.
 *
 * Implements the walkable Learn world contract:
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool,
 *   getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 * WHERE EVERYTHING LIVES
 *   cinderhalo/site-plan.js   the craters, the cuttings, the cells' rooms, the walk's edge, the cover, the way, the height field: pure data
 *   cinderhalo/terrain.js     the ground, its loose stone, the landing pad
 *   cinderhalo/skin.js, wardrobe.js, pictures.js   the photographed surfaces, and which of them everything is made of
 *   cinderhalo/atmosphere.js  the photographed sky and the ring, the sun, the environment, the ash in the air
 *   cinderhalo/build.js       the forge everything is built with
 *   cinderhalo/stations.js    the six cells and their benches
 *   cinderhalo/core.js        the wrecked reactor; arch.js the arch over it, its cranes and shoring
 *   cinderhalo/yards.js       the yard outside each cell; crossings.js the bridges and pipes over the cuttings and round the great crater
 *   cinderhalo/field.js       the landing field; far.js the country nobody walks to
 *   cinderhalo/economy.js     what is drawn from where you stand: squares, near and far copies, lines of sight
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; there is one floor (a cell's roof is a body); ONLY LAMPS ARE LIT (a lamp is a
 * `lampMark` pooled into three real lights); what never moves is baked; no sun or sky comes into a cell (`lib/cover.js`). `docs/plans/cinderhalo-photoreal.md`.
 */

import * as THREE from 'three';
import cinderData from './world-data/cinderhalo.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { platedMetal, buildMaterial, enableAO, texSize, mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import { createChSkyDome, createChLights, followChShadow, createChEnvironment, chSkyUniforms, followCamera, applyChAir, setChGlow, CHSKY, CINDER_SUN } from './cinderhalo/atmosphere.js';
import { makeCinderField, buildGroundGeometry, buildStones, buildPad } from './cinderhalo/terrain.js';
import { cinderhaloMaterials, movingCopy, makeCoats } from './cinderhalo/wardrobe.js';
import { fetchSkins, pieceSize, pieceGeometry } from './cinderhalo/pictures.js';
import { wallColliders, coverBoxes, walkDistance, HOST_PLAN, CELL, PARTS, ARENA, hostToWorld } from './cinderhalo/site-plan.js';
import { WORKS, FOOTINGS } from './cinderhalo/works.js';
import { buildLampPost } from './cinderhalo/field.js';
import { buildCore } from './cinderhalo/core.js';
import { HOST_BUILDERS } from './cinderhalo/stations.js';
import { makeCover } from './lib/cover.js';
import { economise, showSquares, plainSquares } from './cinderhalo/economy.js';
import { kit, isLite } from './lib/lite.js';
import { openMesh } from './lib/open-mesh.js';
import { LevelMirror } from './gpu/mirror.js';
import { yawPoint } from './ember/kit.js';
import { LampPool } from './lamp-pool.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';

export { prepare } from './cinderhalo/pictures.js';

const FILAMENT = 0xe8a440;
const SELF_TURNED = new Set(['lamp-post', 'landing-pad']);
/** How far (m) the player walks before the sun's shadow box follows them. */
const SHADOW_FOLLOW_STEP = 2;

export class CinderHaloWorld {
  /** `drawn`: laid out for drawing, in squares (`cinderhalo/economy.js`), as it is with a renderer; a check may ask for it without one. */
  constructor(renderer = null, { drawn = Boolean(renderer) } = {}) {
    this.renderer = renderer;
    this.drawn = drawn;
    this.scene = new THREE.Scene();
    this.scene.name = 'cinderhalo';
    this.data = cinderData;
    this.colliders = [];
    this.disposables = [];
    this.lamps = [];
    this.siteMarkers = new Map();
    this.benchAnchors = new Map();
    this.siteColliders = [];
    this.landmarkNodes = [];
    this.movers = [];
    this.elapsed = 0;
    this.benchesOpen = 0;
    this.eye = 1;
    this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4');
    // A phone, or a browser without WebGPU, gets the same craters made lighter (`lib/lite.js`).
    this.lite = kit.lite = isLite(renderer);
    this.builtKit = true;

    this.field = makeCinderField();
    this.coverBoxes = coverBoxes();
    // What stands on the glass is seen in it.
    if (this.t4 && renderer && !this.lite) {
      const G = PARTS.G;
      this.mirror = new LevelMirror({ y: G.floor, scale: 0.5, every: 1, least: 0.012, hide: () => [this.terrainMesh, this.scene.getObjectByName('avalon-exterior')].filter(Boolean), within: new THREE.Box3(new THREE.Vector3(G.x - 28, G.floor - 1, G.z - 28), new THREE.Vector3(G.x + 28, G.floor + 0.5, G.z + 28)) });
      this.scene.userData.beforeDraw = (r, camera) => this.drawMirror(r, camera);
    }

    this.initMaterials();
    this.initLighting();
    this.sky = createChSkyDome(900);
    this.scene.add(this.sky);
    this.initTerrain();
    this.initWorks();
    this.initLandmarks();
    this.initHosts();
    this.dressMovers();
    this.initLampPool();
    if (this.drawn) economise(this);
    this.bakeStatics();
    this.buildColliders();
    this.enableAmbientOcclusion();
    this.initCover();
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/cinderhalo.js`).
    this.crew = attachCrew(this, 'cinderhalo');
    this.outdoors = this.scene.children.filter(o => o.userData.mover);
    this.skinsReady = fetchSkins(this.renderer);
    kit.lite = false;
  }

  own(...objs) {
    for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o);
    return objs[0];
  }

  /** What the builders are handed: materials, `own`, the lamp list, the tier, the field. */
  get ctx() {
    return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.field, builtKit: this.builtKit, lite: this.lite, keepParts: this.drawn };
  }

  /** What the story leaves lying about wears this world's coats (`mystery/props.js` `makeKit`). */
  propCoats() {
    const M = this.M, rocks = ['ra', 'rb', 'rc', 'rd'];
    let n = 0;
    return {
      steel: M.steel, darkSteel: M.darkSteel, rust: M.rusted, copper: M.copper, zinc: M.galv, wood: M.timber, canvas: M.canvas, rubber: M.rubber, concrete: M.concrete, rock: M.stone, [`paint:${0xb89a3a}`]: M.paintYellow, [`paint:${0xc9a23a}`]: M.paintYellow,
      boulder: r => { const name = rocks[n++ % rocks.length], [a, b, c] = pieceSize(name), k = r * 2.1 / Math.cbrt(a * b * c); return pieceGeometry(name).translate(0, -b / 2, 0).scale(k, k, k); }
    };
  }

  /** `aoMap` samples the SECOND uv set, which a primitive geometry does not have: reuse the first. */
  enableAmbientOcclusion() {
    const done = new Set();
    this.scene.traverse(o => {
      if (!o.geometry || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (!mats.some(m => m && m.aoMap) || done.has(o.geometry)) return;
      done.add(o.geometry);
      if (!o.geometry.attributes.uv1) enableAO(o.geometry);
    });
  }

  /* ---------------------------------------------------------------- materials */

  initMaterials() {
    const grate = this.own(openMesh(texSize(128), 'bars')), link = this.own(openMesh(texSize(512), 'diamond')); link.repeat.set(2.4, 2.4); link.anisotropy = 8;
    const M = cinderhaloMaterials({ grate, link, mirror: this.mirror || null });
    // The bench's plate keeps the procedural plated steel it has always had: no photograph under a student's work.
    M.benchTop = buildMaterial(platedMetal({ paint: '#7c8c94', metal: '#657680', rust: '#485a64', panels: 3, seed: 109, weather: 0.35, size: texSize(256) }), { repeat: 2, roughness: 1.0 });
    M.benchTop.normalScale.set(1.2, 1.2);
    M.benchTop.aoMapIntensity = 0.85;
    for (const m of Object.values(M)) {
      this.own(m);
      for (const t of m.userData?.surfaceMaps || []) this.own(t);
    }
    this.M = M;
    if (this.drawn) { this.coats = makeCoats(M); for (const m of this.coats.made) this.own(m); }
    this.lanternMat = M.lantern;
  }

  /** What moves wears its skin by its own uvs: one laid from the world would swim over it. */
  dressMovers() {
    const copies = new Map(), keyOf = new Map(Object.entries(this.M).map(([k, m]) => [m, k]));
    this.scene.traverse(o => {
      if (!o.userData.mover) return;
      this.movers.push(...(o.userData.mover.parts || [o.userData.mover]).map(m => ({ update: (t, d) => m.move(o, t, d) })));
      o.traverse(c => {
        if (!c.isMesh || Array.isArray(c.material)) return;
        if (!copies.has(c.material)) copies.set(c.material, this.own(movingCopy(keyOf.get(c.material)) || c.material));
        c.material = copies.get(c.material);
      });
    });
  }

  /* ------------------------------------------------------------ light and sky */

  initLighting() {
    const { key, hemi } = createChLights({ shadows: this.t4 });
    this.keyLight = key;
    this.scene.add(key, key.target, hemi);
    holdShadowUntilAsked(this.scene, key);
    const amb = this.data.ambience;
    this.scene.fog = new THREE.Fog(amb.fogColor, amb.fogNear, amb.fogFar);
    this.scene.background = CHSKY.horizon.clone();
    const env = createChEnvironment(this.renderer);
    if (env) {
      this.envTarget = env;
      this.scene.environment = env.texture;
      this.scene.environmentIntensity = 1.0;
    }
  }

  /** INSIDE IS DARK: the mask takes the sun and the sky out of every cell and vestibule, on a phone too (`lib/cover.js`). */
  initCover() {
    this.cover = makeCover({ sun: CINDER_SUN, boxes: this.coverBoxes });
    setChGlow(this.renderer && !this.lampPool.clustered ? this.coverBoxes.slice(0, 12).map((b, i) => (i === 6 || i === 8 ? { ...b, max: [b.max[0], this.coverBoxes[i === 6 ? 16 : 17].max[1], b.max[2]] } : b)) : null);
    this.dressLate();
  }

  /** The cover and the air on every material, the crew's and a bench's too, which come later. */
  dressLate(root = this.scene) {
    this.cover.applyTo(root);
    root.traverse(o => { if (o.isMesh && o !== this.sky) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m?.isMeshStandardMaterial) applyChAir(m); });
  }

  /* ------------------------------------------------------------ the ground */

  /** The walk's floor under (x, z), or null off it. */
  floorAt(x, z) { const w = walkDistance(x, z); return w.d === 0 ? w.floor : null; }

  getTerrainHeight(x, z) {
    return this.field.height(x, z);
  }

  initTerrain() {
    const geo = this.own(buildGroundGeometry(this.data, FOOTINGS));
    this.terrainMesh = new THREE.Mesh(geo, this.M.ground);
    this.terrainMesh.name = 'cinderhalo-ground';
    this.terrainMesh.frustumCulled = false;
    this.terrainMesh.userData.phys = 'ground';
    this.terrainMesh.userData.noWeather = true;
    this.terrainMesh.receiveShadow = this.t4;
    this.scene.add(this.terrainMesh);
    const keepOff = [[ARENA.dome[0], ARENA.dome[1], 10], ...FOOTINGS, ...this.data.landmarks.filter(l => l.asset === 'lamp-post').map(l => [l.pos[0], l.pos[2], 0.6])];
    for (const p of Object.values(HOST_PLAN)) { const [x0, x1, z0, z1] = [CELL.inner.x0 - 1.4, CELL.inner.x1 + 1.4, CELL.inner.z0 - 1.4, CELL.vest.z1 + 1.4], a = hostToWorld(p, x0, z0), b = hostToWorld(p, x1, z1); keepOff.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]) / 2, Math.abs(a[1] - b[1]) / 2]); }
    this.scene.add(buildStones(this.ctx, pieceSize, keepOff));
  }

  /** Everything that stands outside the cells: each builder returns a node, or some, with their colliders in the world's frame. */
  initWorks() {
    this.workColliders = [];
    this.works = [];
    for (const build of WORKS) {
      const made = build(this);
      for (const node of Array.isArray(made) ? made : [made]) {
        if (!node) continue;
        this.scene.add(node);
        this.works.push(node);
        for (const c of node.userData.colliders || []) this.workColliders.push(c.minX !== undefined ? { ...c } : { x: c.x, z: c.z, radius: c.r });
      }
    }
  }

  initLandmarks() {
    const ctx = this.ctx;
    let posts = 0;
    for (const lm of this.data.landmarks) {
      if (lm.minTier === 'T4' && !tierAtLeast('T4')) continue;
      const y = this.getTerrainHeight(lm.pos[0], lm.pos[2]);
      let node = null;
      if (lm.asset === 'lamp-post') node = buildLampPost(ctx, posts++, lm);
      else if (lm.asset === 'landing-pad') node = buildPad(ctx, this.field);
      else if (lm.asset === 'transmutation-core') node = buildCore(ctx);
      if (!node) continue;
      node.position.set(lm.pos[0], lm.asset === 'landing-pad' ? 0 : y, lm.pos[2]);
      if (!SELF_TURNED.has(lm.asset)) node.rotation.y = lm.rotY || 0;
      node.name = `${lm.asset}@${lm.pos[0]},${lm.pos[2]}`;
      if (lm.asset === 'landing-pad') node.userData.phys = 'ground';
      this.scene.add(node);
      this.landmarkNodes.push({ lm, node });
    }
  }

  siteFacing(site) {
    const ax = (site.approachPos?.[0] ?? site.pos[0]) - site.pos[0];
    const az = (site.approachPos?.[2] ?? site.pos[2]) - site.pos[2];
    return Math.hypot(ax, az) < 0.01 ? 0 : Math.atan2(ax, az);
  }

  initHosts() {
    for (const site of this.data.sites) {
      const build = HOST_BUILDERS[site.id];
      if (!build) continue;
      const host = build(this);
      const g = host.group;
      g.position.set(site.pos[0], this.getTerrainHeight(site.pos[0], site.pos[2]), site.pos[2]);
      g.rotation.y = this.siteFacing(site);
      this.scene.add(g);

      this.siteMarkers.set(site.questId, { site, group: g, inside: host.inside, bench: host.bench.group, indicator: host.bench.indicator });
      this.registerBenchAnchor(site, g, host.bench, host.benchLocal);

      const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
      const at = (lx, lz) => [g.position.x + lx * cos + lz * sin, g.position.z - lx * sin + lz * cos];
      for (const c of host.colliders) {
        if (c.r !== undefined) {
          const [x, z] = at(c.lx, c.lz);
          this.siteColliders.push({ x, z, radius: c.r });
          continue;
        }
        // A cell faces along an axis, so its box colliders stay boxes (a row of discs would leave the corners walkable).
        const pts = [at(c.lx - c.hw, c.lz - c.hd), at(c.lx + c.hw, c.lz + c.hd)];
        this.siteColliders.push({ minX: Math.min(pts[0][0], pts[1][0]), maxX: Math.max(pts[0][0], pts[1][0]), minZ: Math.min(pts[0][1], pts[1][1]), maxZ: Math.max(pts[0][1], pts[1][1]) });
      }
    }
  }

  registerBenchAnchor(site, group, bench, local) {
    const cos = Math.cos(group.rotation.y), sin = Math.sin(group.rotation.y);
    const [lx, ly, lz] = local;
    this.benchAnchors.set(site.questId, {
      siteId: site.id,
      position: [group.position.x + lx * cos + lz * sin, group.position.y + (ly || 0), group.position.z - lx * sin + lz * cos],
      rotationY: group.rotation.y,
      topY: group.position.y + (ly || 0) + bench.topY,
      dormant: bench.dormant,
    });
  }

  setBenchDeployed(questId, deployed) {
    const anchor = this.benchAnchors.get(questId);
    if (anchor?.dormant) anchor.dormant.visible = !deployed;
    if (anchor) {
      if (deployed && !anchor.open) this.benchesOpen++;
      if (!deployed && anchor.open) this.benchesOpen--;
      anchor.open = deployed;
    }
  }

  benchAnchor(questId) {
    return this.benchAnchors.get(questId) || null;
  }

  /**
   * The guide's way to a bench from where the player stands: the plan's route (down each cutting, round each crater's floor in front of
   * its cell, in through the dog-leg), joined at the point of it nearest the player, so the arrow never points through rock or a wall.
   */
  routeTo(siteId, fromPos, toPos = null) {
    const site = this.data.sites.find(s => s.id === siteId);
    const R = site?.route || (siteId === 'arena' ? this.data.arenaRoute : null);
    if (!R) return null;
    const from = Array.isArray(fromPos) ? fromPos : [fromPos.x, fromPos.z];
    let best = { d: Infinity, i: 0, p: R[0] };
    for (let i = 0; i < R.length - 1; i++) {
      const [ax, az] = R[i]; const [bx, bz] = R[i + 1];
      const L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((from[0] - ax) * (bx - ax) + (from[1] - az) * (bz - az)) / L2));
      const p = [ax + (bx - ax) * t, az + (bz - az) * t];
      const d = Math.hypot(from[0] - p[0], from[1] - p[1]);
      if (d < best.d) best = { d, i, p };
    }
    const way = [[from[0], from[1]], best.p, ...R.slice(best.i + 1)];
    if (toPos) way[way.length - 1] = [toPos[0], toPos[toPos.length - 1]];
    return way;
  }

  setSiteComplete(questId, complete) {
    const marker = this.siteMarkers.get(questId);
    if (!marker?.indicator) return;
    marker.indicator.material.emissiveIntensity = complete ? 1.7 : 0;
    marker.indicator.material.color.setHex(complete ? FILAMENT : 0x4a4038);
  }

  /* ------------------------------------------------------------ lamps, bake, walls */

  /** THE LAMPS SHARE THREE LIGHTS: only the lamps round the player need a real light at all (lamp-pool.js). */
  initLampPool() {
    this.lampPool = new LampPool(this.scene, 3, { renderer: this.renderer });
    this.scene.updateMatrixWorld(true);
    for (const mark of this.lamps) this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) });
  }

  /** WHAT NEVER MOVES IS BAKED. The cased instruments and the indicators stay their own meshes. */
  bakeStatics() {
    const bake = (group) => {
      group.traverse(o => { if (o !== group && (o.userData.phys || o.userData.openShell)) o.userData.noMerge = true; });
      mergeStatic(group);
    };
    for (const anchor of this.benchAnchors.values()) {
      const dormant = anchor.dormant;
      if (!dormant) continue;
      dormant.userData.noMerge = false;
      bake(dormant);
      dormant.userData.noMerge = true;
    }
    for (const node of [...this.scene.children]) {
      if (!node.isGroup || node.userData.partBoxes || node.userData.noMerge || node.userData.phys) continue;
      bake(node);
    }
    if (this.drawn) this.staticMerge = consolidateStatic(this.scene);
    const owned = new Set(this.disposables);
    this.scene.traverse(o => {
      const g = o.userData.ownGeometry;
      if (g && !owned.has(g)) { owned.add(g); this.own(g); }
    });
  }

  buildColliders() {
    for (const { lm, node } of this.landmarkNodes) {
      const rot = node.rotation.y;
      for (const c of node.userData.colliders || []) {
        const [dx, dz] = yawPoint(c.x, c.z, rot);
        this.colliders.push({ x: lm.pos[0] + dx, z: lm.pos[2] + dz, radius: c.r });
      }
    }
    for (const c of this.workColliders) this.colliders.push(c);
    for (const c of this.siteColliders) this.colliders.push(c);
    // The crater walls: a chain round every floor and cutting, so nobody climbs out of the walk.
    this.walls = wallColliders();
    for (const c of this.walls) this.colliders.push(c);
  }

  /* ------------------------------------------------------------ frame */

  /** The cell or vestibule (0 to 5) whose cover box (x, z) stands in, or -1; `out` metres of margin. */
  roomAt(x, z, out = 0) {
    for (let i = 0; i < 12; i++) { const b = this.coverBoxes[i]; if (x > b.min[0] - out && x < b.max[0] + out && z > b.min[2] - out && z < b.max[2] + out) return i >> 1; }
    return -1;
  }

  /** THE EYE. A cell is a tenth as bright as the plain, and an eye opens to it: `eye` multiplies the world's exposure (stage.js `draw`). */
  adaptEye(delta, p) {
    const i = this.roomAt(p.x, p.z), inside = i >= 0 && p.y < this.coverBoxes[i * 2].max[1], wide = this.lampPool?.clustered ? 1 : 1.15, deep = Math.min(1, Math.max(0, -walkDistance(p.x, p.z).floor / 12));
    const want = inside ? 2.1 * wide : 1 + 0.16 * deep, jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9;
    (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p);
    this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4)));
  }

  /**
   * WHAT CANNOT BE SEEN IS PUT AWAY. No straight line runs from outside a vestibule to a cell's room, so a room is drawn only for an eye in it or in the ground
   * before its opening.
   */
  showRooms(p) {
    const by = i => [0, 1].some(k => { const b = this.coverBoxes[i * 2 + k]; return p.x > b.min[0] - 18 && p.x < b.max[0] + 18 && p.z > b.min[2] - 18 && p.z < b.max[2] + 18; });
    this.data.sites.forEach((s, i) => { const h = this.siteMarkers.get(s.questId), on = by(i); for (const o of [h?.inside, h?.bench]) if (o && o.visible !== on) o.visible = on; });
  }

  /** The glass is only seen from inside the great crater and its rim. */
  drawMirror(renderer, camera) {
    const G = PARTS.G, p = camera.position; if (Math.hypot(p.x - G.x, p.z - G.z) > 66 || this.shutIn) return;
    const back = plainSquares(this); // it is half the size and rippled: the plain copies are enough
    try { this.mirror.draw(renderer, this.scene, camera); } finally { back(); }
  }

  /** Which copy of each square is drawn; the bake asks for it too. */
  showSquares(p) { showSquares(this, p); }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos);
    this.elapsed += delta;
    chSkyUniforms.uChTime.value = this.elapsed;
    if (cameraPos) {
      followCamera(this.sky, cameraPos);
      const moved = followChShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP);
      paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 });
      this.lampPool?.update(cameraPos);
      this.adaptEye(delta, cameraPos);
      if (this.drawn) { this.showRooms(cameraPos); showSquares(this, cameraPos); }
    }
    // A deployed instrument arrives after the world with materials of its own: the mask and the air go on whatever has come since.
    if ((this._coverTick = ((this._coverTick ?? 0) + 1) % 10) === 0) this.dressLate();
    for (const m of this.movers) m.update(this.elapsed, delta);
    this.lanternMat.emissiveIntensity = 2.6 + Math.sin(this.elapsed * 1.3) * 0.2;
  }

  dispose() {
    this._disposed = true;
    this.crew?.dispose();
    this.crew = null;
    this.envTarget?.dispose();
    this.mirror?.dispose();
    for (const d of this.disposables) {
      try { d.dispose(); } catch (e) { /* already freed */ }
    }
    this.disposables = [];
    this.scene.clear();
    this.siteMarkers.clear();
    this.benchAnchors.clear();
    this.colliders = [];
    this.lamps = [];
    this.movers = [];
  }
}

/**
 * touchstone.js — Touchstone, Learn world 15 (laboratory work), as a place you walk (T4): the old laboratory on the moor.
 *
 * A long stone house of eight laboratories off one glass-roofed hall, in a walled yard. Every guild sends its samples here, because the house belongs to none
 * of them. Each laboratory has two benches under tall windows; each bench is one lab. There is no arena: nobody fights here.
 *
 * Implements the walkable Learn world contract:
 *   scene, data, colliders, terrainMesh, hasFarTerrain, lampPool, getTerrainHeight(x, z), benchAnchor(questId), setBenchDeployed(questId, on),
 *   setSiteComplete(questId, complete), routeTo(siteId, from, to), update(delta, cameraPos), dispose()
 *
 *   touchstone/site-plan.js   the house, the yard, the benches, the cover, the way, the height field: pure data
 *   touchstone/sight.js       which laboratories show from where one stands, by the doors and windows
 *   touchstone/house.js       the shell: walls, windows, roof, hall, the laboratories' linings
 *   touchstone/rooms.js       what stands in the laboratories, and the benches
 *   touchstone/yard.js        the ground, the landing field, the out-buildings, what grows
 *   touchstone/wardrobe.js, pictures.js   the photographed surfaces; atmosphere.js the sky, the sun, the air
 *
 * THE RULES IT KEEPS: nothing occupies the same space as anything else; one floor; only lamps are lit; what never moves is baked; the sun comes indoors only
 * by a window (`lib/cover.js`); a laboratory nobody can see into is put away. Record: `docs/plans/touchstone-photoreal.md`.
 */

import * as THREE from 'three';
import data from './world-data/touchstone.json' with { type: 'json' };
import { tierAtLeast } from './tier.js';
import { enableAO, mergeStatic, consolidateStatic } from './materials/pbr-kit.js';
import { createTsSkyDome, createTsLights, followTsShadow, createTsEnvironment, tsSkyUniforms, tsFogNode, followCamera, TSSKY, TOUCHSTONE_SUN } from './touchstone/atmosphere.js';
import { touchstoneMaterials } from './touchstone/wardrobe.js';
import { fetchSkins } from './touchstone/pictures.js';
import { buildGround, buildYard, buildGrowth } from './touchstone/yard.js';
import { buildHouse } from './touchstone/house.js';
import { buildRoom } from './touchstone/rooms.js';
import { coverBoxes, openings, wallColliders, height, span, HOUSE, INNER, FACE, BACK } from './touchstone/site-plan.js';
import { roomsSeen } from './touchstone/sight.js';
import { labMaterials } from './labware.js';
import { makeCover } from './lib/cover.js';
import { kit, isLite } from './lib/lite.js';
import { LampPool } from './lamp-pool.js';
import { paceShadow, holdShadowUntilAsked } from './shadow-pace.js';
import { attachCrew } from './npc/attach.js';

export { prepare } from './touchstone/pictures.js';

const FILAMENT = 0xe8a440, SHADOW_FOLLOW_STEP = 2;

export class TouchstoneWorld {
  constructor(renderer = null, { drawn = Boolean(renderer) } = {}) {
    this.renderer = renderer; this.drawn = drawn; this.data = data;
    this.scene = new THREE.Scene(); this.scene.name = 'touchstone';
    this.colliders = []; this.disposables = []; this.lamps = []; this.siteMarkers = new Map(); this.benchAnchors = new Map(); this.rooms = [];
    this.elapsed = 0; this.benchesOpen = 0; this.eye = 1; this.hasFarTerrain = true;
    this.t4 = tierAtLeast('T4'); this.lite = kit.lite = isLite(renderer);

    this.M = touchstoneMaterials(); this.lab = labMaterials(); this.own(...Object.values(this.M), ...Object.values(this.lab)); this.lanternMat = this.M.lantern;
    this.initLighting();
    this.sky = createTsSkyDome(900); this.scene.add(this.sky); this.own(this.sky.geometry, this.sky.material);
    this.M.turf.vertexColors = true;
    this.terrainMesh = new THREE.Mesh(buildGround(this.ctx), this.M.turf); Object.assign(this.terrainMesh, { name: 'touchstone-ground', frustumCulled: false, receiveShadow: this.t4 }); Object.assign(this.terrainMesh.userData, { phys: 'ground', noWeather: true }); this.scene.add(this.terrainMesh);
    const yard = buildYard(this); for (const n of [...yard.nodes, ...buildGrowth(this), ...buildHouse(this.ctx)]) this.scene.add(n);
    for (let n = 0; n < HOUSE.rooms * 2; n++) this.addRoom(buildRoom(this, n));
    this.initLampPool(); this.bakeStatics();
    for (const c of [...wallColliders(), ...yard.hits]) this.colliders.push(c);
    this.enableAmbientOcclusion();
    // Where there is a shadow map the walls themselves cut the window's patch of sun, glazing bars and all: the mask's own soft edge is moved out of its way.
    const room = this.t4 ? 0.7 : 0, holes = openings().map(o => ({ ...o, lo: o.lo.map(v => v - room), hi: o.hi.map(v => v + room) }));
    this.cover = makeCover({ sun: TOUCHSTONE_SUN, boxes: coverBoxes(), openings: holes }); this.cover.applyTo(this.scene);
    // The people who work here, walking their rounds (`npc/attach.js`, `src/npc/crews/touchstone.js`).
    this.crew = attachCrew(this, 'touchstone');
    this.skinsReady = fetchSkins(this.renderer);
    kit.lite = false;
  }

  own(...objs) { for (const o of objs) if (o && typeof o.dispose === 'function') this.disposables.push(o); return objs[0]; }
  /** What the builders are handed. One object, since they keep their lamps in it. */
  get ctx() { return this._ctx || (this._ctx = { M: this.M, lab: this.lab, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, lite: this.lite, keepParts: false }); }
  /** What the story leaves lying about wears this world's coats (`mystery/props.js` `makeKit`). */
  propCoats() { const M = this.M; return { steel: M.steel, darkSteel: M.darkSteel, rust: M.darkSteel, copper: M.copper, zinc: M.steel, wood: M.oak, canvas: M.paper, rubber: M.rubber, concrete: M.dressed, rock: M.rock }; }

  enableAmbientOcclusion() { const done = new Set(); this.scene.traverse(o => { if (!o.geometry || !o.material || done.has(o.geometry)) return; if (![].concat(o.material).some(m => m?.aoMap)) return; done.add(o.geometry); if (!o.geometry.attributes.uv1) enableAO(o.geometry); }); }

  initLighting() {
    const { key, hemi } = createTsLights({ shadows: this.t4 }); this.keyLight = key; this.scene.add(key, key.target, hemi); holdShadowUntilAsked(this.scene, key);
    const a = this.data.ambience; this.scene.fog = new THREE.Fog(a.fogColor, a.fogNear, a.fogFar); if (this.renderer) this.scene.fogNode = tsFogNode(this.scene); this.scene.background = TSSKY.horizon.clone();
    const env = createTsEnvironment(this.renderer); if (env) { this.envTarget = env; this.scene.environment = env.texture; this.scene.environmentIntensity = 1; }
  }

  getTerrainHeight(x, z) { return height(x, z); }

  addRoom({ group, benches, colliders }) {
    this.scene.add(group); group.updateMatrixWorld(true); this.rooms.push(group); this.colliders.push(...colliders);
    for (const { id, plan, bench } of benches) {
      const site = this.data.sites.find(s => s.id === id), p = bench.group.getWorldPosition(new THREE.Vector3());
      this.siteMarkers.set(plan.questId, { site, group, bench: bench.group, indicator: bench.indicator });
      this.benchAnchors.set(plan.questId, { siteId: id, position: [p.x, p.y, p.z], rotationY: group.rotation.y, topY: p.y + bench.topY, dormant: bench.dormant });
    }
  }
  setBenchDeployed(questId, deployed) { const a = this.benchAnchors.get(questId); if (!a) return; if (a.dormant) a.dormant.visible = !deployed; if (deployed && !a.open) this.benchesOpen++; if (!deployed && a.open) this.benchesOpen--; a.open = deployed; }
  benchAnchor(questId) { return this.benchAnchors.get(questId) || null; }
  setSiteComplete(questId, complete) { const m = this.siteMarkers.get(questId)?.indicator?.material; if (!m) return; m.emissiveIntensity = complete ? 1.7 : 0; m.color.setHex(complete ? FILAMENT : 0x4a4038); }

  /** The guide's way to a bench from where the player stands, joined at the point of the plan's route nearest them, so the arrow never points through a wall. */
  routeTo(siteId, fromPos, toPos = null) {
    const R = this.data.sites.find(s => s.id === siteId)?.route; if (!R) return null;
    const from = Array.isArray(fromPos) ? fromPos : [fromPos.x, fromPos.z], [fx, fz] = from;
    // In another laboratory: out by its own door first.
    const way = [[fx, fz]], inHouse = fz < 0 && fz > BACK && Math.abs(fx) < FACE;
    if (inHouse && Math.abs(fx) > INNER) { const n = [0, 1, 2, 3].find(k => fz >= span(k)[0] && fz <= span(k)[1]) ?? 0, m = (span(n)[0] + span(n)[1]) / 2, last = R[R.length - 1]; if (Math.sign(last[0]) !== Math.sign(fx) || last[1] < span(n)[0] || last[1] > span(n)[1]) { way.push([Math.sign(fx) * (INNER + 1.2), m], [0, m]); way.push(...R.slice(3)); } else way.push(last); }
    else { let best = { d: Infinity, i: 0, p: R[0] }; for (let i = 0; i < R.length - 1; i++) { const [ax, az] = R[i], [bx, bz] = R[i + 1], L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((fx - ax) * (bx - ax) + (fz - az) * (bz - az)) / L)), p = [ax + (bx - ax) * t, az + (bz - az) * t], d = Math.hypot(fx - p[0], fz - p[1]); if (d < best.d) best = { d, i, p }; } way.push(best.p, ...R.slice(best.i + 1)); }
    if (toPos) way[way.length - 1] = [toPos[0], toPos[toPos.length - 1]];
    return way;
  }

  initLampPool() { this.lampPool = new LampPool(this.scene, this.lite ? 3 : 4, { renderer: this.renderer }); this.scene.updateMatrixWorld(true); for (const mark of this.lamps) this.lampPool.add({ ...mark.userData.lamp, position: mark.getWorldPosition(new THREE.Vector3()) }); }

  bakeStatics() {
    const bake = g => { g.traverse(o => { if (o !== g && o.userData.phys) o.userData.noMerge = true; }); mergeStatic(g); };
    for (const { dormant } of this.benchAnchors.values()) { if (!dormant) continue; dormant.userData.noMerge = false; bake(dormant); dormant.userData.noMerge = true; }
    for (const n of [...this.scene.children]) { if (!n.isGroup || n.userData.partBoxes || n.userData.noMerge || n.userData.phys) continue; bake(n); }
    if (this.drawn) this.staticMerge = consolidateStatic(this.scene);
    const owned = new Set(this.disposables); this.scene.traverse(o => { const g = o.userData.ownGeometry; if (g && !owned.has(g)) { owned.add(g); this.own(g); } });
  }

  /** Which laboratory (0 to 7) holds (x, z), or -1; 8 is the hall. */
  roomAt(x, z) { if (z > -HOUSE.wall || z < BACK || Math.abs(x) > FACE) return -1; if (Math.abs(x) < INNER) return 8; const n = [0, 1, 2, 3].find(k => z >= span(k)[0] - 0.3 && z <= span(k)[1] + 0.3); return n === undefined ? 8 : n * 2 + (x > 0 ? 0 : 1); }

  /** WHAT CANNOT BE SEEN IS PUT AWAY, and only that: a laboratory is drawn when a straight line from the eye gets into it by the doors and windows there are (`touchstone/sight.js`). */
  showRooms(p) {
    if (this._sawFrom && Math.hypot(p.x - this._sawFrom.x, p.z - this._sawFrom.z) < 0.05) return;
    (this._sawFrom = this._sawFrom || new THREE.Vector3()).copy(p); roomsSeen(p.x, p.z, this._seen = this._seen || []);
    this.rooms.forEach((g, i) => { if (g.visible !== this._seen[i]) g.visible = this._seen[i]; });
  }

  /** Where the lamps are counted from: indoors the middle of the room one is in, so its own are lit and not the ones behind its walls. */
  lampsFrom(p) { const at = this.roomAt(p.x, p.z); if (at < 0 || at === 8) return p; const [z0, z1] = span(at >> 1); return (this._lampsAt = this._lampsAt || new THREE.Vector3()).set((at % 2 ? -1 : 1) * (INNER + HOUSE.deep / 2 + 1.4), p.y, (z0 + z1) / 2); }

  /** THE EYE opens indoors: `eye` multiplies the world's exposure (stage.js `draw`). */
  adaptEye(delta, p) { const at = this.roomAt(p.x, p.z), want = at < 0 ? 1 : at === 8 ? 1.3 : 1.65, jump = !this._eyeAt || this._eyeAt.distanceToSquared(p) > 9; (this._eyeAt = this._eyeAt || new THREE.Vector3()).copy(p); this.eye = jump ? want : this.eye + (want - this.eye) * (1 - Math.exp(-delta / (want > this.eye ? 0.9 : 0.4))); }

  update(delta, cameraPos) {
    this.crew?.update(delta, cameraPos); this.elapsed += delta; tsSkyUniforms.uTsTime.value = this.elapsed;
    if (cameraPos) { followCamera(this.sky, cameraPos); const moved = followTsShadow(this.keyLight, cameraPos, SHADOW_FOLLOW_STEP); paceShadow(this.keyLight, moved, { live: this.benchesOpen > 0 && this.benchMoving !== false, every: 30 }); this.lampPool?.update(this.lampsFrom(cameraPos)); this.adaptEye(delta, cameraPos); if (this.drawn) this.showRooms(cameraPos); }
    // A deployed instrument arrives after the world with materials of its own: the mask goes on whatever has come since.
    if ((this._coverTick = ((this._coverTick ?? 0) + 1) % 10) === 0) this.cover.applyTo(this.scene);
  }

  dispose() {
    this._disposed = true; this.crew?.dispose(); this.crew = null; this.envTarget?.dispose();
    for (const d of this.disposables) { try { d.dispose(); } catch (e) { /* already freed */ } }
    this.disposables = []; this.scene.clear(); this.siteMarkers.clear(); this.benchAnchors.clear(); this.colliders = []; this.lamps = []; this.rooms = [];
  }
}

/**
 * kettle/grand/index.js — sets Kettle's great works down: the engine house, the boilers, the chimney, the forge, the works line and its engine, the
 * furnace's top gear and gas plant, the ore bridge and the conveyors, the yards to the west, and what was added inside the building.
 * `docs/plans/kettle-grand-works.md` says what stands where and why.
 *
 * ART ONLY. The walk, the rooms, the benches, the boss's ground, the crew's posts and the ship's berth are where they were. Every piece's colliders
 * are read off its own triangles (`solidsOf`), so what blocks is what is drawn.
 *
 * WHAT IS DRAWN. A work's big parts bake into the world's statics; its thin parts and its rivets are pooled by patch of ground and shown from near.
 */

import * as THREE from 'three';
import { solidsOf, TIER_BAND } from './kit.js';
import { comesAt, standAt } from '../../dissolve.js';
import * as POWER from './power.js';
import * as FRONT from './front.js';
import * as RAIL from './railway.js';
import * as BF from './furnace.js';
import * as ORE from './ore.js';
import * as YARD from './yards.js';
import * as IN from './interior.js';
import * as OPEN from './yard.js';
import { buildWalls } from './walls.js';
import { FAR_WORKS } from './far.js';

/** What the great works are made of besides the world's own materials. `mv…`: what a moving part wears (its picture goes with it). */
export function grandMaterials(w) {
  const M = w.M, skin = (n, o) => w.skinned(n, o), add = {
    mvIron: skin('iron', { color: 0xc8c4be, metalness: 0.5, box: false, mixing: 0, drift: 0.1 }),
    mvSteel: skin('steel', { metalness: 0.4, box: false, mixing: 0, drift: 0.1 }),
    mvRust: skin('rust', { color: 0xc4c0be, metalness: 0.2, box: false, mixing: 0, drift: 0.1 }),
    mvYellow: skin('plate', { color: 0xb0884a, metalness: 0.1, box: false, mixing: 0, drift: 0.1 }),
    mvGreen: skin('plate', { color: 0x4d6152, metalness: 0.15, box: false, mixing: 0, drift: 0.1 }),
    mvBright: new THREE.MeshStandardMaterial({ color: 0x9a9890, roughness: 0.34, metalness: 0.9 }),
    lag: skin('concrete', { color: 0xd9d2c2, drift: 0.3, bump: 0.7 }),
    coal: skin('clinker', { color: 0x54524f, drift: 0.2 }),
    coke: skin('clinker', { color: 0x9a958e, drift: 0.2 }),
    paintGreen: skin('plate', { color: 0x4d6152, metalness: 0.15, drift: 0.25 }),
    paintBlue: skin('plate', { color: 0x54687a, metalness: 0.12, drift: 0.25 }),
    paintCream: skin('plate', { color: 0xd8cdb0, metalness: 0.08, drift: 0.25 }),
    paintBlack: skin('iron', { color: 0x74706c, metalness: 0.4, drift: 0.15 }),
    // Cast metal as it leaves the sand and the brush: the bloom of the skin on it, not a trophy's shine.
    bronze: skin('plate', { color: 0xc49a58, metalness: 0.75, rough: [0.7, 0.05], drift: 0.35 }),
    bellMetal: skin('plate', { color: 0x9a7450, metalness: 0.72, rough: [0.72, 0.05], drift: 0.45 }),
    slate: skin('sheet', { color: 0x7c8088, metalness: 0.05, mixing: 0.4, drift: 0.3 })
  };
  for (const [k, m] of Object.entries(add)) { M[k] = w.own(m); for (const t of m.userData.surfaceMaps || []) w.own(t); }
}

export function buildGrand(w) {
  const works = [], colliders = [], tiers = [], ground = (x, z) => w.getTerrainHeight(x, z), moves = [];
  /** Set a finished work in the world. */
  const put = (g, { solid = true } = {}) => {
    if (solid) colliders.push(...solidsOf(g, ground));
    tiers.push(...g.userData.tiers);
    works.push(g); w.scene.add(g);
    return g;
  };
  /** Set a moving part down. `far`: how far off it is still drawn and still moves (one indoors is behind walls from much nearer). */
  const move = ({ nodes, advance }, far = 130) => { for (const n of nodes) w.scene.add(n); const box = new THREE.Box3(); for (const n of nodes) box.expandByObject(n); moves.push({ nodes, advance, at: box.getCenter(new THREE.Vector3()), r: box.getSize(new THREE.Vector3()).length() / 2, far }); };

  put(POWER.buildBlowingHouse(w)); move(POWER.buildEngineMotion(w), 60);
  put(POWER.buildBoilers(w));
  put(POWER.buildChimneys(w));
  put(POWER.buildBlastMain(w));
  put(FRONT.buildFacade(w)); put(FRONT.buildGate(w)); put(FRONT.buildGatehouse(w)); put(FRONT.buildForge(w)); move(FRONT.buildTup(w), 60); put(FRONT.buildWaterTower(w));
  put(RAIL.buildLine(w)); put(RAIL.buildLoco(w, 10.6)); const H = Math.PI / 2, z = RAIL.LINE.z;
  put(RAIL.hopper(w, 'wagon-ore', 16.9, z, H, 'ore')); put(RAIL.hopper(w, 'wagon-lime', 22.7, z, H, 'lime')); put(RAIL.slagPot(w, 'slag-pot-a', 28.9, z, H)); put(RAIL.slagPot(w, 'slag-pot-b', 35.1, z, H, { tip: 0.0 })); put(RAIL.hopper(w, 'wagon-coke', -10.4, z, H, 'coke'));

  put(BF.buildTop(w)); put(BF.buildGasPlant(w)); put(BF.buildThirdStove(w)); put(BF.buildLift(w)); move(BF.buildCage(w), 90); put(BF.buildSkipBridge(w)); move(BF.buildSkips(w)); put(BF.buildStockhouse(w));
  put(ORE.buildOreBridge(w)); move(ORE.buildGrab(w)); put(ORE.buildConveyors(w)); put(ORE.buildKilns(w));
  put(YARD.buildSlagTrestle(w)); put(YARD.buildGasholder(w)); move(YARD.buildBell(w)); put(YARD.buildThickener(w)); move(YARD.buildRakes(w), 60); put(YARD.buildPigMachine(w)); put(RAIL.hopper(w, 'wagon-pigs', -83.9, YARD.PIG.z, 0, null)); move(YARD.buildMoulds(w));

  put(IN.buildNave(w)); move(IN.buildShaft(w), 40); put(RAIL.hopper(w, 'wagon-in', 2.4, 20.4, 0, 'coke')); put(IN.buildCastHouse(w));
  put(IN.buildStores(w)); put(IN.buildScaleBay(w)); put(IN.buildLobby(w)); put(IN.buildPump(w)); move(IN.buildPumpMotion(w), 40); put(IN.buildChargeBank(w)); move(IN.buildCrusherWheels(w), 40);
  put(IN.buildPickling(w)); move(IN.buildWorkBar(w), 40); put(IN.buildPit(w)); put(IN.buildGenerator(w)); move(IN.buildArmature(w), 40);

  put(OPEN.buildTraction(w)); put(OPEN.buildCastings(w)); put(OPEN.buildOldBoiler(w)); put(OPEN.buildScrapyard(w)); move(OPEN.buildCrane(w)); put(OPEN.buildTubTrain(w)); put(OPEN.buildCoolers(w)); put(OPEN.buildStacks(w));
  put(buildWalls(w));
  for (const build of FAR_WORKS) put(build(w), { solid: false });

  const measure = list => { for (const t of list) { t.group.updateMatrixWorld(true); t.box = new THREE.Box3().setFromObject(t.group); comesAt(t.group, { at: t.far, band: t.far * TIER_BAND }); } return list; };
  let near = tiers, eyes = null;
  const seen = (q, eye) => !eyes || !eye || eyes.high || eyes.sees(q.rooms, q.box);
  return {
    works, colliders, moves,
    get tiers() { return near; },
    /** Where the world is going to be drawn: the thin and the fine of every work, pooled by patch of ground. */
    pool(sight = null) {
      near = measure(poolTiers(w, near, sight));
      if (!sight) return;
      eyes = sight; for (const q of near) q.rooms = q.zone === 'yard' ? null : q.zone.split('+');
      for (const m of moves) { if (Number.isFinite(m.far)) { m.ringed = true; for (const n of m.nodes) comesAt(n, { at: m.r + m.far, band: 10 }); }
        const v = sight.roomAt(m.at.x, m.at.y, m.at.z); m.rooms = v === 'yard' ? null : [v]; m.box = new THREE.Box3().setFromCenterAndSize(m.at, new THREE.Vector3(1, 1, 1).multiplyScalar(m.r * 2)); }
    },
    /** `t`: the world's clock. Far or hidden things keep still: nothing is seen of them. */
    update(t, eye) {
      for (const m of moves) {
        const there = !eye || seen(m, eye);
        let on = there; if (eye && m.ringed) { on = false; for (const n of m.nodes) if (standAt(n, eye, there)) on = true; } else if (m.on !== on) for (const n of m.nodes) n.visible = on;
        m.on = on;
        if (on) m.advance(t);
      }
      if (eye) for (const q of near) { if (q.box) standAt(q.group, eye, seen(q, eye)); }
    }
  };
}

/** What a rivet or a lacing bar is drawn with: at that size old iron, dark steel and black paint are one metal, and one draw. */
const ALIKE = { oldIron: 'darkSteel', paintBlack: 'darkSteel', steel: 'darkSteel' };
/** Meshes of one material, one distance and one patch of `cell` metres go into one. */
function poolTiers(w, tiers, sight, cell = 30) {
  const like = new Map(Object.entries(ALIKE).map(([a, b]) => [w.M[a], w.M[b]]));
  const piles = new Map(), mid = new THREE.Vector3(), out = [];
  for (const { group, far } of tiers) {
    group.updateMatrixWorld(true);
    for (const o of [...group.children]) {
      if (!o.isMesh) continue;
      const g = o.geometry; g.computeBoundingBox(); g.boundingBox.getCenter(mid).applyMatrix4(o.matrixWorld);
      const zone = sight ? sight.zoneOf(o) : 'yard', at = `${far}|${zone}|${Math.floor(mid.x / cell)}|${Math.floor(mid.z / cell)}`, mat = like.get(o.material) || o.material, key = `${mat.uuid}|${o.castShadow ? 1 : 0}`;
      if (!piles.has(at)) piles.set(at, { far, zone, mats: new Map() });
      const { mats } = piles.get(at);
      if (!mats.has(key)) mats.set(key, { o, mat, geos: [] });
      mats.get(key).geos.push(g.applyMatrix4(o.matrixWorld));
    }
    group.parent?.remove(group);
  }
  for (const { far, zone, mats } of piles.values()) {
    const g = new THREE.Group(); g.name = `grand-near-${far}`;
    for (const { o, mat, geos } of mats.values()) {
      const m = new THREE.Mesh(w.own(joinGeometries(geos)), mat);
      m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.userData.noMerge = true;
      g.add(m);
    }
    Object.assign(g.userData, { noMerge: true, baked: true });
    w.scene.add(g); out.push({ group: g, far, zone });
  }
  return out;
}
function joinGeometries(list) {
  let n = 0, k = 0; for (const g of list) { n += g.attributes.position.count; k += g.index.count; }
  const out = new THREE.BufferGeometry(), idx = new Uint32Array(k), size = { position: 3, normal: 3, uv: 2 };
  for (const [name, s] of Object.entries(size)) { const a = new Float32Array(n * s); let at = 0; for (const g of list) { a.set(g.attributes[name].array, at); at += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, s)); }
  let v = 0, i = 0; for (const g of list) { const x = g.index.array; for (let j = 0; j < x.length; j++) idx[i++] = x[j] + v; v += g.attributes.position.count; }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.setAttribute('uv1', out.attributes.uv); out.computeBoundingSphere();
  return out;
}

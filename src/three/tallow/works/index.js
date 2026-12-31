/**
 * works/index.js — sets the big works down on Tallow's pan (`works-plan.js` says where), bakes each into a few meshes, reads what stands in a walker's way off
 * the parts themselves, and turns what turns. `tallow.js` calls `buildWorks(world)` once and `update` every frame.
 */
import * as THREE from 'three';
import { WORKS } from './works-plan.js';
import { settle, solidsOf, poolTiers, TIER_BAND } from './kit.js';
import { buildDome, buildDomeGallery } from './dome.js';
import { buildStacker, buildRidge } from './stacker.js';
import { buildCrystalHouse } from './crystal-house.js';
import { buildTankA, buildTankB, buildSphere } from './tanks.js';
import { buildTrack, buildWagon, buildShunter, buildLoadingBin, buildBinGallery } from './railway.js';
import { buildMainRack, buildLinkRack, buildDryer, buildExchangers, buildDosingHouse } from './process.js';
import { buildHarvester, buildWindrows, buildWindPump, buildSubstation, buildPoleLine, buildFlood } from './field.js';
import { buildLoader, buildFlatbed, buildTanker, buildCrane } from './vehicles.js';
import { buildElevator, buildScaffold, buildSmall } from './yard.js';
import { buildHallDress } from './dress.js';
import { comesAt, standAt } from '../../dissolve.js';
import { HALLS } from '../hall-plan.js';

/** The object in the scene a hall's walls stand in: its site's host. */
const hallGroup = (world, h) => [...world.siteMarkers.values()].find(m => m.site.id === h.site)?.group || world.scene;

export function buildWorks(world) {
  const ctx = world.plantCtx, tiers = [], movers = [], colliders = [], joins = [], ground = (x, z) => world.surfaceHeight(x, z);
  const W = WORKS;
  /** Set one down: `y` over the ground at its middle, or on the lowest ground its rect covers. */
  const put = (rig, [x, z], { turn = 0, y = null, solids = true, name = null, into = null } = {}) => {
    const g = rig.g;
    g.position.set(x, y ?? ground(x, z), z);
    g.rotation.y = turn;
    if (name) g.name = name;
    if (solids) colliders.push(...solidsOf(g, ground));
    // The bake wants the work in its own frame.
    const at = g.position.clone(); g.position.set(0, 0, 0); g.rotation.y = 0;
    settle(rig, tiers);
    g.position.copy(at); g.rotation.y = turn;
    movers.push(...rig.movers);
    world.scene.add(g);
    if (into) joins.push([g, into]);
    return g;
  };
  /** Works that are built into one another (a gallery let into a crown, a train on its rails) stand under one name. */
  const joined = name => { const g = new THREE.Group(); g.name = name; g.userData.partBoxes = []; world.scene.add(g); return g; };
  {
    const into = joined('salt-store');
    const [x, z] = W.dome.pos, dome = buildDome(ctx);
    put(dome, W.dome.pos, { turn: W.dome.turn, into });
    colliders.push({ x: x - 1.2 * Math.cos(W.dome.turn), z: z + 1.2 * Math.sin(W.dome.turn), radius: 9.3 });
    put(buildDomeGallery(ctx, W.gallery.pos[0] - x), W.gallery.pos, { into });
  }
  put(buildStacker(ctx), W.stacker.pos);
  put(buildRidge(ctx), [W.stacker.pos[0], -51.4]);
  put(buildCrystalHouse(ctx), W.crystalHouse.pos);
  put(buildTankA(ctx), W.tankA.pos);
  put(buildTankB(ctx), W.tankB.pos);
  put(buildSphere(ctx), W.sphere.pos);
  {
    const { x, z0, z1 } = W.railway, into = joined('salt-line');
    put(buildTrack(ctx, x, z0, z1, ground), [x, 0], { y: 0, into });
    put(buildLoadingBin(ctx), W.loadingBin.pos, { into });
    put(buildBinGallery(ctx, W.loadingBin.pos[0] - 3.1 - W.binGallery.pos[0], 13.6), W.binGallery.pos, { into });
    // The rake stands where it was left: one wagon under the bin, the rest strung out toward the crossing.
    [-36, -24.6, -13.2, -1.8, 13.4].forEach((z, i) => put(buildWagon(ctx, i, [0.72, 0.66, 0, 0.7, 0.55][i]), [x, z], { into }));
    put(buildShunter(ctx), [x, 24.2], { into });
  }

  const racks = joined('pipe-racks');
  put(buildMainRack(ctx, W.rack.x), [0, W.rack.z], { y: ground(-10, W.rack.z), into: racks });
  W.links.forEach((x, i) => put(buildLinkRack(ctx, 31.2 + W.rack.z - 0.4, i), [x, -31.2], { y: ground(x, -44.6), into: racks }));
  put(buildDryer(ctx), W.dryer.pos);
  put(buildExchangers(ctx), W.exchangers.pos);
  put(buildDosingHouse(ctx), W.chemHouse.pos);
  put(buildHarvester(ctx), W.harvester.pos, { turn: Math.PI });
  put(buildWindrows(ctx, 30, 3), [-82, -18.6], { solids: false });
  W.pumps.forEach(([x, z, h, r, still], i) => put(buildWindPump(ctx, h, r, still, i), [x, z]));
  put(buildSubstation(ctx), W.substation.pos);
  W.poles.forEach((pts, i) => put(buildPoleLine(ctx, pts, ground, i), [0, 0], { y: 0 }));
  W.floods.forEach((p, i) => put(buildFlood(ctx, i), p, { turn: Math.atan2(-p[0], 24 - p[1]) }));

  put(buildLoader(ctx), W.loader.pos, { turn: W.loader.turn });
  put(buildFlatbed(ctx), W.trailer.pos);
  put(buildTanker(ctx), W.tanker.pos, { turn: W.tanker.turn });
  put(buildCrane(ctx, W.crane.slew), W.crane.pos, { turn: W.crane.turn });
  put(buildElevator(ctx), W.elevator.pos);
  put(buildScaffold(ctx, 4, 5), W.scaffold.pos);
  // What hangs on a hall belongs to it: it is bolted through its walls and its roof.
  for (const h of HALLS) put(buildHallDress(ctx, h), [0, 0], { y: 0, into: hallGroup(world, h) });
  W.small.forEach(([kind, x, z, turn], i) => put(buildSmall(ctx, kind, i), [x, z], { turn }));

  /** How far a tier can be seen from is counted from the edge of what is in it. */
  const measure = list => { for (const t of list) { t.group.updateMatrixWorld(true); comesAt(t.group, { at: t.far, band: t.far * TIER_BAND }); } return list; };
  let near = measure(tiers);
  return {
    colliders, movers,
    /** The round things' feet, for the ground's contact shade: [x, z, radius, strength]. */
    contacts: [[...W.dome.pos, 14.3, 0.9], [...W.tankA.pos, 7.8, 0.9], [...W.tankB.pos, 8.9, 0.9]],
    get tiers() { return near; },
    /** Once the props are baked, where the world is going to be drawn: the small parts of every work pooled by patch of ground. */
    pool() { near = measure(poolTiers(near, world.scene, world.own.bind(world))); },
    /** After the world has baked its props: what is built into something else is handed to it, so the two read as one object. */
    join() { for (const [g, into] of joins) into.attach(g); },
    update(delta, eye) {
      for (const m of movers) m.node.rotation[m.axis] += m.rate * delta;
      if (eye) for (const t of near) { standAt(t.group, eye); }
    }
  };
}

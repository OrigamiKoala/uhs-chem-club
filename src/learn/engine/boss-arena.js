/**
 * boss-arena.js — A world's boss at 3D On: the body standing in its own ground, what it does while the table is worked, and the assault that
 * follows every solved phase (`src/learn/fight/`).
 *
 * THE FIGHT HAS TWO HALVES. At the table (`three/arena-table.js`) nothing is timed: the boss waits, a missed trial draws one blow, and the head
 * turns up at it for the beats that matter (`bench-host.js` `requestGaze`). When a phase is solved the player is cut away from the table to the
 * ground in front of the boss and fights it, then comes back to the table for the next phase. The phase was recorded when it was solved: an
 * assault that is lost, skipped or switched off costs nothing. Reduced motion has no assaults, and a camera that never moves by itself.
 */

import * as THREE from 'three';
import { BossHud } from './boss-hud.js';
import { requestGaze, setShakeSource, activeBenchViewer } from './bench-host.js';
import { loadBody, Body3D, orbOf } from '../fight/body3d.js';
import { Motion } from '../fight/motion.js';
import { Arena3D } from '../fight/arena3d.js';
import { Assault } from '../fight/assault.js';
import { assaultsOff } from '../fight/known.js';
import { BODIES } from '../fight/names.js';
import { bossOf } from '../fight/bosses.js';
import { lineOf, LINE } from '../fight/ground.js';
import { Score } from '../fight/score.js';
import { reducedMotion } from '../fight/still.js';
import { warmCompile } from '../../three/gpu/renderer.js';
import { isTouchPrimary } from '../../three/tier.js';

/** The size of a body in the world, and a boss's health over the whole fight. The bodies are listed in `../fight/names.js`. */
export const SCALE = 1.9; const MAX_HP = 1000;

let _activeBossArena = null;
export function getActiveBossArena() { return _activeBossArena; }
export function setActiveBossArena(arena) { _activeBossArena = arena; }

/** Open positions for each boss battle with clear line of sight */
export const BOSS_ARENA_SPOTS = {
  'boss-hopper': {
    worldId: 'unit01',
    playerPos: [0, 1.6, 42.0],
    lookAtPos: [0, 1.6, 30.0],
    bossPos: [0, 0, 30.0],
    species: 'the hopper'
  },
  // On the south yard's west end, the lake and the glacier's snout behind it to the north
  // (`lanternfall/glacier-plan.js` ARENA; `verify:lanternfall` holds the two together).
  'boss-eater': {
    worldId: 'unit02',
    playerPos: [-22, 1.6, 54],
    lookAtPos: [-22, 1.6, 40],
    bossPos: [-22, 2.6, 40],
    species: 'the lantern-eater',
    flies: true
  },
  'boss-warden': {
    worldId: 'unit03',
    playerPos: [0, 1.6, 14.0],
    lookAtPos: [0, 1.6, 2.0],
    bossPos: [0, 0, 2.0],
    species: 'basalt warden'
  },
  'boss-compressor': {
    worldId: 'unit04',
    playerPos: [0, 1.6, 34.0],
    lookAtPos: [0, 1.6, 20.0],
    bossPos: [0, 0, 20.0],
    species: 'the compressor'
  },
  // On the caldera-edge overlook (Level 4, y = 0), with the railed drop, lava lake and cone behind it
  // (`world-data/ember.json` keeps this ground open; `verify:ember` holds the two together).
  'boss-crucible': {
    worldId: 'unit05',
    playerPos: [0, 1.6, -42],
    lookAtPos: [0, 1.6, -58],
    bossPos: [0, 0, -58],
    species: 'the crucible'
  },
  // On the open mole head, with the frozen sea behind it to the north
  // (`mirrowen/harbour-plan.js` ARENA; `verify:mirrowen` holds the two together).
  'boss-undertow': {
    worldId: 'unit06',
    playerPos: [62, 1.6, -70],
    lookAtPos: [62, 1.6, -84],
    bossPos: [62, 0, -84],
    species: 'the undertow'
  },
  // On the cast house floor, inside the works, with the furnace's front behind it (`world-data/kettle.json` keeps this floor open;
  // `verify:kettle` holds the two together).
  'boss-golem': {
    worldId: 'unit07',
    playerPos: [0, 1.6, -40.0],
    lookAtPos: [0, 1.6, -54.0],
    bossPos: [0, 0, -54.0],
    species: 'recipe golem'
  },
  // At the north end of the drying floor, the bottom terrace, the great pan below the parapet to its west
  // (`teeter/terrace-plan.js` ARENA; `verify:teeter` holds the two together).
  'boss-tipper': {
    worldId: 'unit08',
    playerPos: [-55, 1.6, -8],
    lookAtPos: [-55, 1.6, -24],
    bossPos: [-55, 0, -24],
    species: 'the tipper'
  },
  // On the pump stage in the drowned fort's north-east corner, the sump's open water off its north edge (`world-data/verdigris.json`
  // keeps this ground open; `verify:verdigris` holds the two together). 
  'boss-leach': {
    worldId: 'unit09',
    playerPos: [32, 1.6, -34],
    lookAtPos: [32, 1.6, -50],
    bossPos: [32, 0, -50],
    species: 'the leach'
  },
  // On the apron at the barrage's foot, the wall's east face to its west and the tailrace basin to its south (`brinewire/barrage-plan.js`
  // ARENA; `verify:brinewire` holds the two together). 
  'boss-clamp': {
    worldId: 'unit10',
    playerPos: [34, 1.6, -58],
    lookAtPos: [34, 1.6, -74],
    bossPos: [34, 0, -74],
    species: 'the clamp'
  },
  // In the flare yard on the reactor plot, the player's mark by the yard's north fence, the flare stack beyond the boss to its south-east (`quicklight/refinery-plan.js` ARENA;
  // `verify:quicklight` holds the two together).
  'boss-flare': {
    worldId: 'unit11',
    playerPos: [68, 6.6, 56],
    lookAtPos: [68, 6.6, 72],
    bossPos: [68, 5, 72],
    species: 'the flare'
  },
  // In the pothole at the foot of the canyon, its floor level at -15.5 (`lodestone/canyon-plan.js` ARENA; `verify:lodestone`
  // holds the two together). The player's mark is just inside the pothole from the last run.
  'boss-coil': {
    worldId: 'unit12',
    playerPos: [14, 1.6, -53],
    lookAtPos: [14, 1.6, -69],
    bossPos: [14, -15.5, -69],
    species: 'the coil'
  },
  'boss-carapace': {
    worldId: 'unit13',
    playerPos: [44, 1.6, -58],
    lookAtPos: [44, 1.6, -74],
    bossPos: [44, 0, -74],
    species: 'the carapace'
  },
  // On the great crater's floor, level at -15.0, in front of the split dome (`cinderhalo/site-plan.js` ARENA; `verify:cinderhalo`
  // holds the two together). The player's mark is just inside the floor from the last cutting.
  'boss-core': {
    worldId: 'unit14',
    playerPos: [0, 1.6, 4],
    lookAtPos: [0, 1.6, -12],
    bossPos: [0, -15, -12],
    species: 'the core'
  }
};


export class BossArena {
  /** @param {object} stage the game's stage, standing in the world  @param {object} spot an entry of `BOSS_ARENA_SPOTS` */
  constructor(stage, spot) {
    this.stage = stage; this.spot = spot; this.world = stage.activeWorld; this.scene = this.world?.scene || stage.scene; this.camera = stage.camera; this.boss = bossOf(spot.species); this.look = BODIES[spot.species] || BODIES['the hopper'];
    this.reduced = reducedMotion(); this.disposed = false; this.timers = []; this.hp = MAX_HP; this.total = 5; this.phase = -1; this.defeated = false; this.fought = new Set(); this.floors = 0; this.assault = null; this.applied = null; this.idleActT = 9 + Math.random() * 5; this.blow = null; this.score = new Score({});
    const L = lineOf(spot, this.world), g = this.world?.getTerrainHeight?.(spot.bossPos[0], spot.bossPos[2]); this.half = Math.max(LINE.min, L.half); this.origin = new THREE.Vector3(spot.bossPos[0], Number.isFinite(g) ? g : spot.bossPos[1], spot.bossPos[2]); this.dir = new THREE.Vector3(L.dir[0], 0, L.dir[1]);
    // What stands in the scene from the first frame; the body joins it when it has come.
    this.group = new THREE.Group(); this.group.name = 'boss-arena'; this.group.userData.walkThrough = this.group.userData.noMerge = true; this.scene.add(this.group); this.monster = { group: this.group }; this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
    setShakeSource(() => this.tremor()); this.ready = this.build().catch(err => { console.error('The boss could not be built:', err); });

    if (typeof document !== 'undefined') {
      this.vignette = document.createElement('div'); this.vignette.className = 'fps-damage-vignette'; document.body.appendChild(this.vignette);
      // The plate is scenery: if it cannot be drawn the fight still goes on.
      try { this.hud = new BossHud({ name: this.boss.name, maxHp: MAX_HP, total: this.total }); this.hud.setPhase(0, this.total); } catch (e) { console.error('boss plate failed:', e); this.hud = null; }
    }
    let last = performance.now(); const tick = now => { if (this.disposed) return; const dt = Math.min((now - last) / 1000, 0.1); last = now; if (!this.assault) this.frame(dt); this.animId = requestAnimationFrame(tick); }; this.animId = requestAnimationFrame(tick);
    setActiveBossArena(this);
  }

  async build() {
    const [f, em] = await Promise.all([loadBody(this.look.id), loadBody('orb').catch(() => null)]); if (this.disposed) return; const phone = isTouchPrimary();
    this.body = new Body3D(f, { scale: this.spot.scale || SCALE }); this.group.add(this.body.group); const M = this.motion = new Motion({ flies: Boolean(this.look.hovers), dist: LINE.dist, reach: 3.0, calm: this.reduced });
    const orb = this.orb = em ? orbOf(em) : null;
    this.view = new Arena3D({ root: this.group, camera: this.camera, body: this.body, motion: M, boss: this.boss, origin: this.origin, dir: this.dir, dist: LINE.dist, half: this.half, groundAt: (x, z) => this.world?.getTerrainHeight?.(x, z), pool: this.world?.lampPool || null, light: this.look.light ?? 0.8, phone, orb }); this.view.hovers = this.look.hovers || 0; this.view.onStep = () => this.score.play('step', 0.7); this.view.stand(0);
    // Everything a fight can show is built now, so the first blow of the first fight does not wait on a shader.
    const r = this.stage.renderer; if (r?.compileAsync) { this.view.fx.warm(true); this.view.rig.visible = true; this.scene.add(this.view.rig); try { await Promise.all([this.group, this.view.rig].map(o => warmCompile(r, this.scene, this.camera, o, { priority: true }).catch(() => {}))); } finally { this.view.fx.warm(false); this.view.rig.visible = false; this.camera.add(this.view.rig); } } if (this.disposed) return;
    this.motion.setMode('idle'); this.arrive();
  }

  arrive() { if (this.reduced) { this.motion.enter('none'); this.hud?.showIntro(); return; } this.motion.enter(this.look.enter); this.hud?.showIntro(); this.after(1.2, () => this.score.play('roar')); this.after(1.0, () => this.motion.roar(1)); this.gaze(3.3, { inS: 0.2, outS: 0.9 }); }

  /* ------------------------------ clock ------------------------------ */

  after(sec, fn) { this.timers.push({ t: sec, fn }); }
  clock(dt) { for (let i = this.timers.length - 1; i >= 0; i--) { const tm = this.timers[i]; tm.t -= dt; if (tm.t <= 0) { this.timers.splice(i, 1); try { tm.fn(); } catch (e) { console.error('boss arena timer failed:', e); } } } }

  /** A frame at the table: the boss breathes, shifts its weight, watches. */
  frame(dt) {
    this.clock(dt); const v = this.view; if (!v || !this.body) return; v.t += dt; const M = this.motion; this._a.setFromMatrixPosition(this.camera.matrixWorld).sub(this.origin); M.eyeX = Math.max(-3, Math.min(3, this._a.dot(v.right))); M.step(dt); v.stand(dt); for (const e of M.steps) v.footfall(e); v.fx.update(dt); v.trauma = Math.max(0, v.trauma - dt * 1.7); this.fly(dt); this.smoulder(dt);
    this.idleActT -= dt; if (!this.reduced && !this.defeated && this.idleActT < 0) { this.idleActT = 13 + Math.random() * 9; M.roar(0.7); this.score.play('roar', 0.8); v.shake(0.2); }
    // The table's view applies the shake itself while it is leaned in (it rewrites the camera every frame).
    const viewer = activeBenchViewer(), own = Boolean(viewer?.leaning && viewer.world?.arena); if (this.applied) { this.camera.rotation.z -= this.applied.roll; this.camera.position.x -= this.applied.posX; this.camera.position.y -= this.applied.posY; this.applied = null; } if (!own) { const s = this.tremor(); if (s) { this.camera.rotation.z += s.roll; this.camera.position.x += s.posX; this.camera.position.y += s.posY; this.applied = s; } }
  }
  tremor() { const v = this.view; if (!v || this.reduced || this.assault || v.trauma < 0.02) return null; const n = v.trauma ** 2, t = v.t; return { roll: Math.sin(t * 33) * n * 0.03, posX: Math.sin(t * 41 + 1) * n * 0.06, posY: Math.sin(t * 37 + 2) * n * 0.06 }; }
  /** The smoke off its wounds, more with every phase behind it. */
  smoulder(dt) { const worn = this.defeated ? 0.5 : 1 - this.hp / MAX_HP; this.body.u.hurt.value += (Math.min(1, worn) * 0.9 - this.body.u.hurt.value) * Math.min(1, dt * 2); if (worn > 0.05 && Math.random() < dt * 5 * worn) { const p = this.body.at(Math.random() < 0.5 ? 'weak1' : 'weak2', this._b); this.view.fx.puff(p, 1, { r: 0.8, size: 0.7, grow: 1.8, life: 1.8, rise: 1.4, out: 0.3, color: [0.22, 0.20, 0.19], alpha: 0.4 }); if (Math.random() < 0.25) this.view.fx.spray(p, 4, { speed: 3, size: 0.07 }); } }

  /** Turn the leaned-in view up at the boss for `hold` seconds. Reduced motion never moves the camera. */
  gaze(hold, { inS = 0.35, outS = 0.6 } = {}) { if (this.reduced || this.disposed) return; requestGaze({ point: out => { if (!this.body) { out.copy(this.origin); out.y += 2.6; return out; } this.body.group.getWorldPosition(out); out.y += this.body.height * 0.5; return out; }, hold, inS, outS }); }

  /* --------------------------- the fight itself --------------------------- */

  /**
   * A phase of the fight began. Health follows how many phases are behind the player, so resuming at phase 3 finds the boss already hurt. It
   * only ever goes DOWN: walking back to an earlier phase does not heal it.
   */
  setPhase(index, total, rig = null) {
    if (this.disposed || this.defeated) return; const first = this.phase < 0; this.total = total; this.hud?.setPhase(index, total); if (rig) this.hud?.setRig(rig.integrity, rig.max); const expected = Math.round(MAX_HP * (total - index) / total);
    if (first || expected < this.hp) { this.hp = Math.min(this.hp, expected); this.hud?.setHp(this.hp, { snap: first }); } this.phase = Math.max(this.phase, index);
  }

  /** The phase was solved. The boss comes at the player for it, unless this phase was fought already or there are no fights. */
  onCorrect({ index = 0, total = this.total, last = false, clean = false } = {}) {
    if (this.disposed || this.defeated || this.assault) return; const after = last ? 0 : Math.round(MAX_HP * (total - index - 1) / total); this.total = total; const go = this.view && !this.reduced && !assaultsOff() && !this.fought.has(index); this.fought.add(index);
    if (go) { document.body.classList.add('fight-on'); this.motion.hit(0.6); this.motion.roar(0.9); this.score.play('roar'); this.view.shake(0.5); this.after(0.28, () => this.fight({ index, total, last, clean, after })); return; }
    this.volley(after, last);
  }

  fight({ index, total, last, clean, after }) {
    if (this.disposed) return; requestGaze(null); this.motion.setMode('fight');
    try { this.assault = new Assault({ view: this.view, boss: this.boss, index, total, half: this.half, clean, onCollapse: () => this.collapse(), onEnd: r => this.fightOver(r, after, last) }); } catch (err) { console.error('The assault could not start:', err); this.assault = null; document.body.classList.remove('fight-on'); this.volley(after, last); return; }
    this.stage.fight = { update: dt => { this.clock(dt); this.assault?.update(dt); } };
  }
  fightOver(r, after, last) { this.assault = null; this.stage.fight = null; if (this.disposed) return; this.motion.setMode(this.defeated ? 'broken' : 'idle'); if (this.defeated) { this.hp = 0; this.hud?.setHp(0, { snap: true }); return; } if (r.won) { this.hp = after; this.hud?.setHp(after, { snap: true }); if (last) this.collapse(); return; } this.volley(after, last); }

  /** The phase's damage without a fight: one discharge from the rig over the table. */
  volley(after, last) {
    const v = this.view; this.hp = Math.min(this.hp, after); this.hud?.setHp(this.hp); this.hud?.hit(); if (!v) { if (last) { this.defeated = true; this.hud?.defeat(); } return; } this.gaze(last ? 4.8 : 1.6, last ? { outS: 1.0 } : {});
    this.after(this.reduced ? 0 : 0.35, () => { const to = this.body.at('weak1', new THREE.Vector3()), from = this.camera.localToWorld(new THREE.Vector3(0.4, -0.5, -0.8)); v.fx.shot(from, to); v.boom(to, 1.2); this.score.play('burst'); this.motion.hit(1); if (!this.reduced) v.shake(0.3); if (last) this.after(0.3, () => this.collapse()); });
  }

  /** It comes apart. Returns how long that takes. */
  collapse() {
    if (this.defeated) return 4.2; this.defeated = true; this.hud?.defeat(); const v = this.view, B = this.body, M = this.motion; M.setMode('broken'); const n = this.reduced ? 1 : 7;
    for (let i = 0; i < n; i++) this.after(i * 0.19, () => { const p = B.at(i % 2 ? 'weak1' : 'weak2', new THREE.Vector3()); p.x += (Math.random() - 0.5) * B.radius; p.y += (Math.random() - 0.3) * B.height * 0.5; p.z += (Math.random() - 0.5) * B.radius; v.boom(p, 0.7 + Math.random() * 0.7); M.hit(0.6); this.score.play('crack'); if (!this.reduced) v.shake(0.3); });
    this.after(n * 0.19, () => { const p = B.at('weak1', new THREE.Vector3()); v.boom(p, 3.2); v.fx.slam(this._b.copy(B.group.position), 4, { fire: true }); if (!this.reduced) v.shake(1); this.score.play('finisher'); B.pose.burst(1.25); B.lampGain = 0.25; for (const m of B.meshes) m.frustumCulled = false; }); return n * 0.19 + 3.0;
  }

  /** A missed trial: it throws something at the table. `rig` is what the miss costs. */
  onWrong(rig = null) {
    if (this.disposed || this.defeated || this.assault) return; if (!this.view) { this.playerHit(rig); return; } if (this.blow) { this.blow.rig = rig; return; }
    const v = this.view, limb = ['head', 'armL', 'armR'][Math.floor(Math.random() * 3)]; this.motion.strike('bolt', limb, 0.34); this.blow = { rig, t: 0, limb, m: v.fx.thing(this.boss.attacks.flatMap(a => a.beats).find(b => b.kind === 'bolt')?.look || 'slag') }; this.score.play('launch');
  }
  fly(dt) { const b = this.blow; if (!b) return; b.t += dt; const v = this.view, u = (b.t - 0.3) / 0.5; if (!b.m) { this.blow = null; this.playerHit(b.rig); return; } if (u < 0) { this.body.limb(b.limb, b.m.position); b.a = b.m.position.clone(); return; } const to = this._a.setFromMatrixPosition(this.camera.matrixWorld); to.y -= 0.15; b.m.position.lerpVectors(b.a || b.m.position, to, Math.min(1, u) * 0.93); b.m.position.y += Math.sin(Math.min(1, u) * Math.PI) * 0.8; b.m.rotation.x += dt * 9; v.fx.trail(b.m.userData.stuff.trail, b.m.position); if (u >= 1) { v.fx.free(b.m); this.blow = null; this.playerHit(b.rig); } }

  /** The blow reached the player. */
  playerHit(rig) {
    if (this.disposed) return; const heavy = Boolean(rig?.knockedBack); this.score.play('hurt'); const v = this.view; if (v) { if (!this.reduced) v.shake(heavy ? 0.7 : 0.45); v.fx.spray(this.camera.localToWorld(this._b.set(0, -0.1, -1.4)), 16, { speed: 4, size: 0.08 }); }
    if (this.vignette) { this.vignette.classList.toggle('heavy', heavy); this.vignette.classList.add('visible'); this.after(heavy ? 0.9 : 0.4, () => this.vignette?.classList.remove('visible')); }
    if (rig) { this.hud?.setRig(heavy ? 0 : rig.integrity, rig.max, { hit: true }); if (heavy) this.after(1.0, () => this.hud?.setRig(rig.max, rig.max)); }
  }

  dispose() {
    if (this.disposed) return; this.disposed = true; if (_activeBossArena === this) setActiveBossArena(null); requestGaze(null); setShakeSource(null); cancelAnimationFrame(this.animId); this.timers = []; if (this.assault) { this.assault.dispose(); this.assault = null; this.view.restore(); } this.stage.fight = null; document.body.classList.remove('fight-on');
    if (this.applied) { this.camera.rotation.z -= this.applied.roll; this.camera.position.x -= this.applied.posX; this.camera.position.y -= this.applied.posY; } this.view?.dispose(); this.body?.dispose(); this.orb?.dispose(); this.group.removeFromParent(); this.score.dispose(); this.vignette?.remove(); this.hud?.dispose(); this.view = this.body = this.hud = this.vignette = null;
  }
}

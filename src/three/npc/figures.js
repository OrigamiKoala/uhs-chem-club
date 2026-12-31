/**
 * figures.js — the crew's bodies: loading, cloning and animating the Rocketbox models (`src/npc/models.js`).
 *
 * A body file is loaded once and cloned per member (`SkeletonUtils.clone`: each clone gets its own
 * skeleton and shares geometry, materials and textures). Clips are loaded once per skeleton and shared by
 * every body of it. Only ROTATION tracks drive bones (the files carry nothing else, `tools/npc/slim-clips.mjs`),
 * plus the root's position for the walk's bob, so a body keeps its own limb lengths.
 *
 * Handsets load the `.lite.glb` bodies (half the triangles, 512 textures).
 *
 * Materials come in as glTF PBR. Alpha-blended parts (hair cards, lashes, a visor's mesh) are switched to
 * alpha-tested so they sort with the opaque world and cast clean shadows.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { NPC_MODEL_DIR, NPC_STRIDE, npcModel } from '../../npc/models.js';
import { ClipPlayer } from '../../npc/gait.js';
import { unpacked } from '../../shared/packed-file.js';
import { rememberPicture } from '../materials/image-texture.js';

const loader = new GLTFLoader();
const files = new Map();      // url -> Promise<gltf>
let manifest = null;

function load(url) {
  if (!files.has(url)) files.set(url, fetch(url).then(r => (r.ok ? unpacked(r) : Promise.reject(new Error(`${url}: ${r.status}`)))).then(b => loader.parseAsync(b, `${NPC_MODEL_DIR}/`)).then(g => { rememberSkins(g, url); return g; }));
  return files.get(url);
}

/** Where each skin lies in the body's file, so its decoded copy (16 MB of a 2048 picture) is not kept once it is on the graphics card (gpu/shared-textures.js). */
function rememberSkins({ parser }, url) {
  if (typeof ImageBitmap !== 'function' || !parser?.associations) return;
  for (const [t, at] of parser.associations) {
    if (!t.isTexture || !(t.image instanceof ImageBitmap)) continue;
    const def = parser.json.textures?.[at.textures], i = def?.source ?? Object.values(def?.extensions || {}).find(e => e?.source !== undefined)?.source, img = parser.json.images?.[i];
    if (img?.bufferView === undefined) continue;
    rememberPicture(t.image, `crew/${url.split('/').pop()}/${i}`, () => parser.getDependency('bufferView', img.bufferView).then(bytes => new Blob([bytes], { type: img.mimeType })));
  }
}

/** Let go of the bodies fetched so far but those of `keep` (model ids): a world has been taken down. A crew that needs one again fetches it from the browser's own store. */
export function forgetFigures(keep = []) {
  const stays = new Set([...keep].map(id => npcModel(id)?.id));
  for (const url of files.keys()) if (!url.includes('/clips-') && !stays.has(url.split('/').pop().split('.')[0])) files.delete(url);
}

export async function npcManifest() {
  if (!manifest) manifest = fetch(`${NPC_MODEL_DIR}/manifest.json`).then(r => r.json());
  return manifest;
}

function prepareMaterials(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.userData.npcReady) continue;
      m.userData.npcReady = true;
      if (m.transparent || m.alphaTest > 0) {
        m.transparent = false;
        m.alphaTest = 0.5;
        m.depthWrite = true;
        m.side = THREE.DoubleSide;
      }
      m.envMapIntensity = 0.8;
    }
    // A skinned body's bound is its bind pose; give the arms and the stride room.
    if (o.geometry) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (!o.geometry.userData.npcGrown) {
        o.geometry.boundingSphere.radius += 0.6;
        o.geometry.userData.npcGrown = true;
      }
    }
  });
}

/** The clips of one skeleton, by name, with any track that would bind to nothing on `bones` dropped. */
async function clipsFor(skeleton) {
  const gltf = await load(`${NPC_MODEL_DIR}/clips-${skeleton}.glb`);
  return gltf.animations;
}

/**
 * A new body for a crew member. Resolves to `{ root, mixer, play(name, fade), setScale(name, s), tick(dt), has(name), speedOf(name), dispose() }`.
 * `root` is a Group at the feet; turn it about y and place it on the floor.
 */
export async function makeFigure(modelId, { lite = false } = {}) {
  const def = npcModel(modelId);
  if (!def) throw new Error(`unknown crew model ${modelId}`);
  const [body, clips, man] = await Promise.all([
    load(`${NPC_MODEL_DIR}/${def.id}${lite ? '.lite' : ''}.glb`),
    clipsFor(def.skeleton),
    npcManifest()
  ]);
  const model = SkeletonUtils.clone(body.scene);
  prepareMaterials(model);
  const root = new THREE.Group();
  root.name = `npc:${modelId}`;
  root.add(model);

  const names = new Set();
  model.traverse(o => names.add(o.name));
  const byName = new Map();
  for (const c of clips) {
    const tracks = c.tracks.filter(t => names.has(t.name.split('.')[0]));
    byName.set(c.name, new THREE.AnimationClip(c.name, c.duration, tracks));
  }
  const info = man?.clips?.[def.skeleton] || {};

  const mixer = new THREE.AnimationMixer(model);
  const actions = new Map();
  const action = name => {
    if (!actions.has(name)) {
      const clip = byName.get(name);
      if (!clip) return null;
      const a = mixer.clipAction(clip);
      a.setLoop(THREE.LoopRepeat, Infinity);
      actions.set(name, a);
    }
    return actions.get(name);
  };
  const durations = {};
  for (const [name, c] of byName) durations[name] = c.duration;
  // What plays is decided by `gait.js` ClipPlayer; the actions only sample its times and weights.
  const player = new ClipPlayer(durations, NPC_STRIDE[def.skeleton] || {});
  const live = new Set();   // actions playing in the mixer

  return {
    root,
    model,
    mixer,
    /** The ground speed (m/s) a walk clip was captured at, or 0. */
    speedOf: name => info[name]?.speed || 0,
    /** True when this body has clip `name`. */
    has: name => player.has(name),
    get playing() { return player.target; },
    /**
     * Fade to clip `name` over `fade` seconds (`gait.js` ClipPlayer). A clip still fading out carries on from
     * where it is; a standing clip that starts fresh starts at a random point, so two people never move in
     * step; a walk starts with the feet passing (or in step with the walk it replaces). Leaving a walk for a
     * standing clip ignores `fade`: the walk plays on to its next feet-together frame and fades out as it
     * gets there. Returns false when the body has no such clip.
     */
    play: (name, fade = 0.35) => player.play(name, fade),
    /** Playback rate of a visible clip: a walk runs at the speed the body moves. */
    setScale: (name, scale) => player.setScale(name, scale),
    /** Move the clips `dt` seconds on. Call once a frame (or less often far away) instead of mixer.update. */
    tick(dt) {
      for (const name of player.tick(dt)) { action(name)?.stop(); live.delete(name); }
      for (const [name, w] of player.blend.weights) {
        const a = action(name);
        if (!a) continue;
        if (!live.has(name)) { a.reset(); a.setEffectiveTimeScale(0); a.play(); live.add(name); }
        a.enabled = true;
        a.time = player.clips.get(name).time;
        a.setEffectiveWeight(w);
      }
      mixer.update(0);
    },
    action,
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      root.removeFromParent();
    }
  };
}

/** Start fetching what a crew will need, so the bodies arrive soon after the world opens. */
export function preloadCrew(modelIds, { lite = false } = {}) {
  const skeletons = new Set();
  for (const id of modelIds) {
    const def = npcModel(id);
    if (!def) continue;
    skeletons.add(def.skeleton);
    load(`${NPC_MODEL_DIR}/${def.id}${lite ? '.lite' : ''}.glb`).catch(() => {});
  }
  for (const s of skeletons) load(`${NPC_MODEL_DIR}/clips-${s}.glb`).catch(() => {});
  npcManifest().catch(() => {});
}

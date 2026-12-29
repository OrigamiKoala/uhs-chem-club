/**
 * free-scene.js — give back what a scene that is being taken down holds on the graphics card.
 *
 * three frees nothing by itself: a mesh dropped from a scene leaves its buffers, its shaders' bindings, its pictures and its lights' shadow
 * maps where they are. A world owns most of what it made and disposes of it (`dispose`), but not all: benches, crew, the ship's shell, the
 * baked light and the parts merged after it was built. So everything the scene still shows is walked here first, whoever made it.
 *
 * Freeing is safe to overdo: three sends a buffer or a picture again if something still alive draws it. `keep` (scenes and groups that stay)
 * only saves it the trouble.
 */

function gather(root, into) {
  root?.traverse?.(o => {
    if (o.geometry?.dispose) into.add(o.geometry);
    if (o.isInstancedMesh || o.isBatchedMesh || (o.isLight && o.shadow)) into.add(o);
    if (o.skeleton?.dispose) into.add(o.skeleton);
    for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) {
      if (!m || into.has(m)) continue;
      into.add(m);
      for (const k in m) if (m[k]?.isTexture) into.add(m[k]);
    }
  });
  if (root?.environment?.isTexture) into.add(root.environment);
  if (root?.background?.isTexture) into.add(root.background);
  return into;
}

/** Free what `scene` holds and nothing in `keep` does; `last` (the world's own `dispose`) runs in between, once its things have been listed. */
export function freeScene(scene, keep = [], last = null) {
  const stays = new Set(), goes = gather(scene, new Set());
  for (const k of keep) if (k && k !== scene) gather(k, stays);
  const bake = scene.userData.dropBake;
  last?.();
  bake?.();
  for (const x of goes) {
    if (stays.has(x)) continue;
    try { x.dispose?.(); } catch { /* already given back */ }
  }
  scene.onBeforeRender = () => {};
  scene.userData = {};
  scene.clear();
}

/**
 * A world is built of tens of thousands of loose shapes that are then joined, and its list of what to dispose kept every one of them in memory for as
 * long as it stood: more than half of what a refinery held. What is no longer on the scene is held loosely instead: still disposed with the world
 * if anything uses it, and given back at once if nothing does.
 */
export function loosenSpares(world) {
  if (typeof WeakRef !== 'function') return;
  const on = new Set();
  world.scene.traverse(o => { if (o.geometry) on.add(o.geometry); });
  world.disposables = world.disposables.map(o => {
    if (!o?.isBufferGeometry || on.has(o)) return o;
    const ref = new WeakRef(o);
    return { dispose() { ref.deref()?.dispose(); } };
  });
}

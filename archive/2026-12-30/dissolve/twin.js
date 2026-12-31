/* From src/three/gpu/patch.js; needs its `install` and `SLOTS`. */

/**
 * A second material that is always what `source` is, now and later (its pictures, its colour, every patch it has or is given), with `patch` on
 * top. For a look a thing wears only for a moment (`ring.js`), so that what it wears the rest of the time does not carry the cost.
 */
export function twin(source, patch) {
  const t = cloneBare(source), from = install(source), own = new Set(['uuid', 'userData', 'name', 'id', '_listeners', ...SLOTS, ...Object.keys(OWN_HOOKS)]);
  for (const k of Object.keys(source)) {
    if (own.has(k)) continue;
    Object.defineProperty(t, k, { configurable: true, enumerable: true, get: () => source[k], set() {} });
  }
  t.userData = source.userData;
  const st = install(t);
  st.base = from.base;
  Object.defineProperty(st, 'list', { get: () => [...from.list, patch] });
  st.twinOf = source;
  return t;
}
/** Properties `install` puts on a material for itself. */
const OWN_HOOKS = { customProgramCacheKey: 1, setup: 1, setupEnvironment: 1, setupLightingModel: 1 };

/**
 * `material.clone()` without its `userData` (an empty one). three copies that through JSON, and a picture or a node in it writes itself out whole on
 * the way: every picture of a surface packed as a PNG, up to 0.6 s in one frame for a copy that is thrown away.
 */
export function cloneBare(material) {
  const kept = material.userData; material.userData = {};
  try { return material.clone(); } finally { material.userData = kept; }
}

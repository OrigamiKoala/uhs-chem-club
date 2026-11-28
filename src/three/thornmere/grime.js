/**
 * thornmere/grime.js — The tar line (the realism pass). Everything that stands in the lake, and the foot of every mound, is coated
 * where the tar has crept up it and slid back: black and wet-glossy at the lake's level, fading over a hand or two above it, with a
 * ragged upper edge. It is a band on WORLD HEIGHT measured from the one tar level, so it is exact on every shore and every snag
 * without a texture; a material opts in with `tarLine(material)`. Chains any existing patch (cover mask, world variation).
 */

import { TAR_LEVEL } from './site-plan.js';

/**
 * @param {THREE.MeshStandardMaterial} material
 * @param {{ reach?: number, dark?: number, gloss?: number }} opts
 *   reach: how far above the tar the coat runs (m); dark: how much it darkens the albedo (0..1); gloss: the roughness it pulls to
 */
export function tarLine(material, { reach = 0.45, dark = 0.8, gloss = 0.12 } = {}) {
  if (!material || material.userData.tarLine) return material;
  material.userData.tarLine = true;
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey.bind(material) : null;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.uniforms.uTarLevel = { value: TAR_LEVEL };
    shader.uniforms.uTarReach = { value: reach };
    shader.uniforms.uTarDark = { value: dark };
    shader.uniforms.uTarGloss = { value: gloss };
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vTarWorld;\nvoid main() {')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vTarWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `varying vec3 vTarWorld;
uniform float uTarLevel, uTarReach, uTarDark, uTarGloss;
float tarHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float tarNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(tarHash(i), tarHash(i + vec2(1, 0)), u.x), mix(tarHash(i + vec2(0, 1)), tarHash(i + vec2(1, 1)), u.x), u.y);
}
float tarCoat() {
  float edge = uTarReach * (0.65 + 0.7 * tarNoise(vTarWorld.xz * 0.9 + vTarWorld.y * 0.3));
  float above = vTarWorld.y - uTarLevel;
  return 1.0 - smoothstep(edge * 0.55, edge, above);
}
void main() {`)
      .replace('#include <map_fragment>', '#include <map_fragment>\n  float tarK = tarCoat();\n  diffuseColor.rgb *= 1.0 - tarK * uTarDark;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, uTarGloss, tarK);');
  };
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|tarline:${reach}:${dark}:${gloss}`;
  material.needsUpdate = true;
  return material;
}

// Archived 2026-12-11 from src/three/kettle/grime.js: addContact under WebGLRenderer.

export function addContact(material, contact, { strength = 1 } = {}) {
  if (!material || !contact || material.userData.ktContact) return material;
  material.userData.ktContact = true;
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.uniforms.uKtContact = { value: contact.texture };
    shader.uniforms.uKtContactRect = { value: contact.rect };
    shader.uniforms.uKtContactK = { value: strength };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vKtCPos;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vKtCPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uKtContact;
        uniform vec4 uKtContactRect;
        uniform float uKtContactK;
        varying vec3 vKtCPos;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec2 cuv = (vKtCPos.xz - uKtContactRect.xy) * uKtContactRect.zw;
          float occ = texture2D(uKtContact, cuv).r;
          diffuseColor.rgb *= mix(1.0, occ, uKtContactK);
        }`);
  };
  const key = `${prevKey}|ktcontact`;
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
  return material;
}
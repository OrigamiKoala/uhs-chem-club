// Archived 2026-12-11 from src/three/kettle/atmosphere.js (GLSL sky, WebGLRenderer).

export const ktSkyUniforms = {
  uKtTime: { value: 0 },
  uKtSun: { value: KETTLE_SUN },
  uKtZenith: { value: KTSKY.zenith },
  uKtUpper: { value: KTSKY.upper },
  uKtHorizon: { value: KTSKY.horizon },
  uKtHaze: { value: KTSKY.haze },
  uKtGround: { value: KTSKY.ground },
  uKtSunGlow: { value: KTSKY.sunGlow },
  uKtVeilLit: { value: KTSKY.veilLit },
  uKtVeilBody: { value: KTSKY.veilBody }
};

const SKY_GLSL = /* glsl */ `
  uniform float uKtTime;
  uniform vec3 uKtSun, uKtZenith, uKtUpper, uKtHorizon, uKtHaze, uKtGround, uKtSunGlow, uKtVeilLit, uKtVeilBody;
  float ktHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ktNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(ktHash(i), ktHash(i + vec2(1, 0)), u.x), mix(ktHash(i + vec2(0, 1)), ktHash(i + vec2(1, 1)), u.x), u.y);
  }
  float ktFbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * ktNoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; }
    return s;
  }
  vec3 ktAir(vec3 d) {
    float hp = max(d.y, 0.0);
    float mu = max(dot(d, uKtSun), 0.0);
    vec3 col = mix(uKtHorizon, uKtUpper, smoothstep(0.0, 0.36, pow(hp, 0.75)));
    col = mix(col, uKtZenith, smoothstep(0.35, 1.0, hp));
    col = mix(col, uKtHaze, exp(-abs(d.y) * 12.0) * 0.6);
    col += uKtSunGlow * (pow(mu, 4.0) * 0.3 + pow(mu, 22.0) * 0.45 + pow(mu, 140.0) * 0.5);
    return col;
  }
  vec3 ktSky(vec3 d) {
    vec3 col = ktAir(d);
    if (d.y > 0.0) {
      vec2 p = d.xz / (d.y + 0.1) * 1.2 + vec2(uKtTime * 0.008, -uKtTime * 0.003);
      float cover = smoothstep(0.45, 0.8, ktFbm(p) * 0.8 + ktFbm(p * 2.6 + 5.0) * 0.3);
      cover *= smoothstep(0.0, 0.08, d.y) * 0.8;
      vec3 veil = mix(uKtVeilBody, uKtVeilLit, smoothstep(-0.2, 0.9, dot(d, uKtSun)));
      col = mix(col, veil, cover * 0.7);
      col = mix(col, ktAir(d), exp(-d.y * 10.0) * 0.5);
    }
    return mix(col, uKtGround, 1.0 - smoothstep(-0.1, 0.0, d.y));
  }
`;

export function createKtSkyDome(radius = 900) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: ktSkyUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w * 0.999999;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      ${SKY_GLSL}
      void main() {
        gl_FragColor = vec4(ktSky(normalize(vDir)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'kettle-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}


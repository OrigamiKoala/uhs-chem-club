// Archived 2026-12-11 from src/three/erebus/effects.js: shaders under WebGLRenderer.

const STREAM_VERT = /* glsl */ `
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;


const STREAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec2 uWind;
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec3 vW;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
  }
  float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  void main() {
    // Cheapest test first. The sheet is 180 m across and only its middle
    // hundred-odd metres ever show, and a gust covers well under half of that:
    // everything else is discarded before the twelve octaves of noise it
    // used to pay for and then multiply by zero.
    float d = distance(vW, cameraPosition);
    float reach = smoothstep(1.5, 5.0, d) * (1.0 - smoothstep(35.0, 75.0, d));
    if (reach <= 0.0) discard;
    vec2 perp = vec2(-uWind.y, uWind.x);
    vec2 q = vec2(dot(vW.xz, uWind), dot(vW.xz, perp));
    // Gusts: patches a few tens of metres across where the wind is up,
    // running downwind through the ribbons.
    float gust = fb(vec2(q.x * 0.035 - uTime * 0.45, q.y * 0.05 + uTime * 0.03));
    float gate = smoothstep(0.33, 0.6, gust);
    if (gate <= 0.0) discard;
    // Ribbons: long along the wind, thin across it, racing downwind.
    float snake = fb(vec2(q.x * 0.035 - uTime * 0.25, q.y * 0.05)) * 3.0;
    float rib = fb(vec2(q.x * 0.09 - uTime * 2.2, q.y * 0.75 + snake));
    float a = smoothstep(0.47, 0.76, rib) * gate * reach;
    gl_FragColor = vec4(uColor, a * uStrength);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;


  const sMat = new THREE.ShaderMaterial({
    uniforms: streamU, vertexShader: STREAM_VERT, fragmentShader: STREAM_FRAG,
    transparent: true, depthWrite: false, fog: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4
  });

// Archived 2026-12-11 from src/three/ligar/effects.js: the grit-stream and smoke shaders under WebGLRenderer.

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
  uniform vec4 uPit;
  varying vec3 vW;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
  }
  float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  void main() {
    // Cheapest tests first: distance, then the open pit, then one gust fbm.
    float d = distance(vW, cameraPosition);
    float reach = smoothstep(1.5, 5.0, d) * (1.0 - smoothstep(28.0, 65.0, d));
    if (reach <= 0.0) discard;
    if (vW.x > uPit.x && vW.x < uPit.y && vW.z > uPit.z && vW.z < uPit.w) discard;
    vec2 perp = vec2(-uWind.y, uWind.x);
    vec2 q = vec2(dot(vW.xz, uWind), dot(vW.xz, perp));
    float gust = fb(vec2(q.x * 0.03 - uTime * 0.35, q.y * 0.05 + uTime * 0.025));
    float gate = smoothstep(0.4, 0.66, gust);
    if (gate <= 0.0) discard;
    float snake = fb(vec2(q.x * 0.03 - uTime * 0.2, q.y * 0.045)) * 3.0;
    float rib = fb(vec2(q.x * 0.08 - uTime * 1.9, q.y * 0.7 + snake));
    float a = smoothstep(0.5, 0.78, rib) * gate * reach;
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

  const plumeMat = new THREE.ShaderMaterial({
    uniforms: plumeU,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      attribute float aAge;
      attribute float aSize;
      uniform float uViewH;
      varying float vAge;
      varying float vDist;
      void main() {
        vAge = aAge;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_PointSize = aSize * (0.25 + 1.9 * aAge) * projectionMatrix[1][1] * uViewH * 0.5 / max(-mv.z, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPuff;
      uniform vec3 uHaze;
      uniform vec3 uLit;
      uniform vec3 uShade;
      varying float vAge;
      varying float vDist;
      void main() {
        float a = texture2D(uPuff, gl_PointCoord).a;
        // Lit on the sunset side of each puff (screen left-ish, low), grey in its own shade.
        float lit = clamp(0.45 + (0.5 - gl_PointCoord.x) * 0.7 + (gl_PointCoord.y - 0.5) * 0.3, 0.0, 1.0);
        vec3 c = mix(uShade, uLit, lit * (1.0 - vAge * 0.4));
        c = mix(c, uHaze, 1.0 - exp(-vDist / 500.0));
        float alpha = a * smoothstep(0.0, 0.06, vAge) * pow(1.0 - vAge, 1.5) * 0.38;
        gl_FragColor = vec4(c, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

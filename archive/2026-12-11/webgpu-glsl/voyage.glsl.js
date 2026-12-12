// Archived 2026-12-11 from src/three/voyage.js: the GLSL cloud veil, jump tunnel and starfield fade (makeVeil, makeTunnel, fadingStarfield) under WebGLRenderer.


const NOISE = /* glsl */ `
  float vh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(vh(i), vh(i + vec2(1.0, 0.0)), f.x), mix(vh(i + vec2(0.0, 1.0)), vh(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
    return s;
  }
`;

function makeVeil() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffffff) },
      uAlpha: { value: 0 },
      uCloud: { value: 1 },
      uTime: { value: 0 },
      uScroll: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha, uCloud, uTime, uScroll;
      varying vec2 vUv;
      ${NOISE}
      void main() {
        vec2 p = vUv * vec2(3.4, 2.1);
        // Scrolled by the distance flown through it, not time x rate, so a
        // change of rate never jumps the whole deck sideways.
        p.y += uScroll;
        float c = fbm(p + vec2(fbm(p * 0.6 + uTime * 0.05), 0.0) * 0.8);
        // Coverage: at full alpha every pixel is cloud; as it falls the deck
        // breaks into holes rather than fading like a dissolve.
        float t = uAlpha * 1.45 - 0.22;
        float a = smoothstep(1.0 - t - 0.22, 1.0 - t + 0.1, c);
        a = mix(uAlpha, a, uCloud);
        vec3 col = uColor * mix(1.0, 0.8 + 0.34 * c, uCloud);
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  return { scene, mat, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
}

function makeTunnel() {
  const geo = new THREE.CylinderGeometry(160, 160, 14000, 48, 1, true);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uWarp: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vZ;
      void main() { vUv = uv; vZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uWarp;
      varying vec2 vUv; varying float vZ;
      ${NOISE}
      void main() {
        float along = vZ * 0.0011 + uTime * 5.5;
        float lines = pow(vn(vec2(vUv.x * 190.0, along)), 6.0) * 1.6;
        float haze = fbm(vec2(vUv.x * 9.0, along * 0.18));
        vec3 cold = vec3(0.42, 0.5, 0.62), warm = vec3(0.86, 0.6, 0.28);
        vec3 col = mix(cold, warm, smoothstep(0.35, 0.75, haze));
        float fade = smoothstep(-7000.0, -2500.0, vZ) * (1.0 - smoothstep(3000.0, 7000.0, vZ));
        gl_FragColor = vec4(col * (lines + haze * 0.16) * uWarp * fade, 1.0);
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, mat };
}

/** Star streaks around the ship's line of travel, in ship coordinates. */
function makeStreaks(count = 1600) {
  const pos = new Float32Array(count * 6);
  const col = new Float32Array(count * 6);
  const base = new Float32Array(count * 3);
  const xy = new Float32Array(count * 2);
  const z = new Float32Array(count);
  const tints = [[0.68, 0.75, 0.86], [0.87, 0.89, 0.93], [0.95, 0.92, 0.85], [0.93, 0.82, 0.65]];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 14 + Math.pow(Math.random(), 1.7) * 520;
    xy[i * 2] = Math.cos(a) * r;
    xy[i * 2 + 1] = Math.sin(a) * r;
    z[i] = -3000 + Math.random() * 9000;
    const t = tints[(Math.random() * tints.length) | 0];
    const k = 0.45 + Math.random() * 0.55;
    base[i * 3] = t[0] * k; base[i * 3 + 1] = t[1] * k; base[i * 3 + 2] = t[2] * k;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  return {
    lines,
    update(dt, warp) {
      const speed = 60 + Math.pow(warp, 3) * 16000;
      const len = 0.6 + warp * warp * 2400;
      const bright = Math.min(1, 0.25 + warp * 1.6);
      for (let i = 0; i < count; i++) {
        let zi = z[i] - speed * dt;
        if (zi + len < -3000) zi += 9000;
        z[i] = zi;
        const x = xy[i * 2], y = xy[i * 2 + 1];
        const o = i * 6;
        pos[o] = x; pos[o + 1] = y; pos[o + 2] = zi;
        pos[o + 3] = x; pos[o + 4] = y; pos[o + 5] = zi + len;
        const b = bright * (warp > 0.001 ? 1 : 0);
        col[o] = base[i * 3] * b; col[o + 1] = base[i * 3 + 1] * b; col[o + 2] = base[i * 3 + 2] * b;
        col[o + 3] = 0; col[o + 4] = 0; col[o + 5] = 0;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      lines.visible = warp > 0.001;
    }
  };
}

/** A starfield whose brightness can be faded (the stock one is always full). */
function fadingStarfield(count, radius) {
  const group = createStarfield(count, radius);
  const pts = group.children.find(c => c.isPointSprites);
  let uniform = null;
  if (pts && pts.material?.isShaderMaterial) {
    const m = pts.material;
    m.uniforms.uFade = { value: 1 };
    m.fragmentShader = m.fragmentShader
      .replace('varying vec3 vColor;', 'varying vec3 vColor;\n      uniform float uFade;')
      .replace('gl_FragColor = vec4(vColor * a, 1.0);', 'gl_FragColor = vec4(vColor * a * uFade, 1.0);');
    uniform = m.uniforms.uFade;
  }
  // The galactic band carries on regardless; it is a whisper.
  return { group, setFade(v) { if (uniform) uniform.value = v; } };
}

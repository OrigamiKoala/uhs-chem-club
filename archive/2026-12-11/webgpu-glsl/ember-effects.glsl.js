// Archived 2026-12-11 from src/three/ember/effects.js: shaders under WebGLRenderer.

  const pmat = new THREE.ShaderMaterial({
    uniforms: plumeU,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      attribute float aAge;
      attribute float aSize;
      attribute float aTint;
      attribute float aAlpha;
      uniform float uViewH;
      uniform vec3 uSun;
      varying float vAge;
      varying float vDist;
      varying float vTint;
      varying float vAlpha;
      varying vec2 vSunScr;
      void main() {
        vAge = aAge;
        vTint = aTint;
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        vec3 s = (viewMatrix * vec4(uSun, 0.0)).xyz;
        vSunScr = normalize(s.xy + vec2(1e-4));
        gl_PointSize = aSize * (0.3 + 1.8 * aAge) * projectionMatrix[1][1] * uViewH * 0.5 / max(-mv.z, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPuff;
      uniform vec3 uHaze;
      uniform vec3 uLit;
      uniform vec3 uShade;
      uniform vec3 uGlow;
      varying float vAge;
      varying float vDist;
      varying float vTint;
      varying float vAlpha;
      varying vec2 vSunScr;
      void main() {
        float a = texture2D(uPuff, gl_PointCoord).a;
        vec2 off = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y);
        // Lit on the side that faces the sun, grey in its own shade.
        float lit = clamp(0.5 + dot(off, vSunScr) * 1.3, 0.0, 1.0);
        vec3 c = mix(uShade, uLit, lit * (1.0 - vAge * 0.35));
        // Over the melt, the belly of a puff takes its glow.
        c = mix(c, uGlow, vTint * smoothstep(0.15, -0.45, off.y) * (1.0 - vAge * 0.6));
        c = mix(c, uHaze, 1.0 - exp(-vDist / 650.0));
        float alpha = a * smoothstep(0.0, 0.06, vAge) * pow(1.0 - vAge, 1.5) * vAlpha;
        gl_FragColor = vec4(c, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

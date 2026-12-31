/** gl.js — the little of WebGL 2 and 3D arithmetic the landing page needs. Matrices are column-major, y is up. */

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A seeded random source: the page is drawn the same way every time. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const M4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  /** Moved to `p`, turned by yaw (y), then pitch (x), then roll (z), scaled by `s`. */
  trs(p, yaw = 0, pitch = 0, roll = 0, s = 1) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
    return new Float32Array([
      (cy * cz + sy * sx * sz) * s, cx * sz * s, (-sy * cz + cy * sx * sz) * s, 0,
      (-cy * sz + sy * sx * cz) * s, cx * cz * s, (sy * sz + cy * sx * cz) * s, 0,
      sy * cx * s, -sx * s, cy * cx * s, 0, p[0], p[1], p[2], 1]);
  },
  at: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  dir: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
  persp(t, asp, n, f) { return new Float32Array([1 / (t * asp), 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  view(p, x, y, z) { return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, p), -dot(y, p), -dot(z, p), 1]); }
};

/** Smooth curve through keys [[t, ...numbers], ...]: the slope at each key follows its neighbours, and is flat where a value turns back. */
export function track(keys) {
  const n = keys.length, w = keys[0].length - 1;
  const slope = keys.map((k, i) => Array.from({ length: w }, (_, j) => {
    if (i === 0 || i === n - 1) return 0;
    const a = keys[i - 1], b = keys[i + 1], d0 = (k[j + 1] - a[j + 1]) / (k[0] - a[0]), d1 = (b[j + 1] - k[j + 1]) / (b[0] - k[0]);
    if (d0 * d1 <= 0) return 0;
    return Math.sign(d0) * Math.min(Math.abs(d0 + d1) / 2, 3 * Math.min(Math.abs(d0), Math.abs(d1)));
  }));
  return t => {
    let i = 0;
    while (i < n - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u;
    const out = new Array(w);
    for (let j = 0; j < w; j++) out[j] = (2 * u3 - 3 * u2 + 1) * a[j + 1] + (u3 - 2 * u2 + u) * h * slope[i][j] + (3 * u2 - 2 * u3) * b[j + 1] + (u3 - u2) * h * slope[i + 1][j];
    return out;
  };
}

/** Programs are compiled side by side by the driver and only waited for when first asked for (`ready`). `kept`: what it works out for each point and writes to a buffer, if it does. */
export function program(gl, vs, fs, attribs = [], kept = null) {
  const head = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n';
  const p = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, head + src); gl.compileShader(s); gl.attachShader(p, s);
    return s;
  });
  attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
  if (kept) gl.transformFeedbackVaryings(p, [kept], gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(p);
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const self = {
    p, u: null, bad: false,
    ready(wait = false) {
      if (self.u) return true;
      if (self.bad || (!wait && par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR))) return false;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        self.bad = true;
        console.error('landing shader:', shaders.map(s => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(p));
        return false;
      }
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
      self.u = u;
      return true;
    }
  };
  return self;
}

export function target(gl, w, h, filter, internal) {
  const tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h, ok, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } };
}

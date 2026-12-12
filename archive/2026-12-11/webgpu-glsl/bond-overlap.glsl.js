// Archived 2026-12-11 from src/ui/bond-overlap-animator.js: the GLSL raymarch shader (VERT, FRAG) under WebGLRenderer.

const VERT = `
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Bond axis is x; the p orbitals stand along y (up). */
const FRAG = `
precision highp float;
varying vec3 vPos;
uniform vec3 uCam;
uniform vec3 uBox;
uniform float uH;
uniform float uMode;
uniform float uSoft;
const float K = 0.85;
const float S_MIX = 0.35;
const int STEPS = 84;

vec3 AMBER = vec3(0.90, 0.61, 0.14);
vec3 CYAN = vec3(0.10, 0.60, 0.88);
vec3 GREEN = vec3(0.52, 0.76, 0.24);

void main() {
  vec3 rd = normalize(vPos - uCam);
  vec3 inv = 1.0 / rd;
  vec3 t0 = (-uBox - uCam) * inv;
  vec3 t1 = (uBox - uCam) * inv;
  vec3 tmin = min(t0, t1);
  vec3 tmax = max(t0, t1);
  float tn = max(max(tmin.x, tmin.y), max(tmin.z, 0.0));
  float tf = min(min(tmax.x, tmax.y), tmax.z);
  if (tf <= tn) discard;
  float dt = (tf - tn) / float(STEPS);
  vec3 col = vec3(0.0);
  float acc = 0.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = uCam + rd * (tn + (float(i) + 0.5) * dt);
    vec3 a = p - vec3(-uH, 0.0, 0.0);
    vec3 b = p - vec3(uH, 0.0, 0.0);
    float ea = exp(-K * length(a));
    float eb = exp(-K * length(b));
    // sigma: a lobe on each atom pointing at the other (an s-p mix, so a small back lobe of opposite sign)
    float sa = (S_MIX + a.x) * ea;
    float sb = (S_MIX - b.x) * eb;
    // pi: a p orbital on each atom, standing up, in the same phase
    float pa = a.y * ea;
    float pb = b.y * eb;
    float ds = 0.0;
    float dp = 0.0;
    vec3 cs = vec3(0.0);
    vec3 cp = vec3(0.0);
    if (uMode != 1.0) {
      float psi = sa + sb;
      ds = psi * psi;
      float mixed = (sa * sb > 0.0) ? 2.0 * min(abs(sa), abs(sb)) / max(abs(sa) + abs(sb), 1e-4) : 0.0;
      cs = mix(psi > 0.0 ? AMBER : CYAN, GREEN, smoothstep(0.15, 0.9, mixed));
    }
    if (uMode != 0.0) {
      float psi = pa + pb;
      dp = psi * psi;
      float mixed = (pa * pb > 0.0) ? 2.0 * min(abs(pa), abs(pb)) / max(abs(pa) + abs(pb), 1e-4) : 0.0;
      cp = mix(psi > 0.0 ? AMBER : CYAN, GREEN, smoothstep(0.15, 0.9, mixed));
    }
    float d = ds + dp;
    if (d < 1e-4) continue;
    vec3 c = (cs * ds + cp * dp) / d;
    float alpha = 1.0 - exp(-pow(d, uSoft) * 4.2 * dt);
    float lit = 0.75 + 0.5 * smoothstep(0.0, 0.5, d);
    col += (1.0 - acc) * alpha * c * lit;
    acc += (1.0 - acc) * alpha;
    if (acc > 0.97) break;

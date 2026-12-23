/**
 * lanternfall/aurora.js — the aurora, as sheets of glowing air standing at their true height.
 *
 * Electrons come down the Earth's magnetic field lines and stop about 100 km up. Where they come down in a thin, folded sheet the air in that
 * sheet glows from its sharp lower edge (95 to 105 km) upward, and each height has its own colour, because each height has its own gas and its own
 * density: atomic oxygen's green line (557.7 nm) from 100 to 200 km, its red line (630.0 nm) above that, where the air is too thin to knock the
 * atom out of its slow state first, and ionised nitrogen's blue-violet (427.8 nm) along the lower edge where the fastest electrons reach.
 *
 * HOW A PIXEL IS WORKED OUT. The line of sight is followed from 93 km to 290 km in steps. In plan the sheets are the lines where one bent
 * coordinate `v` takes certain values, so a step in which `v` passes one of them has gone through that sheet; how much glow that adds is
 * the length of the line of sight inside the sheet, worked out from how fast `v` was changing. Hence a fold seen edge-on is brighter, as it is.
 * Lengths are in units of 100 km.
 *
 * It is drawn into one square picture of the sky's upper half (equal areas), `AuroraMap`, which the dome reads; the reflections' cube, drawn
 * once, works it out directly.
 */

import * as THREE from 'three';
import { NodeMaterial, QuadMesh } from 'three/webgpu';
import { Fn, Loop, If, vec2, vec3, vec4, float, int, exp, max, min, abs, mix, smoothstep, pow, sqrt, dot, texture, uv, length, sign } from 'three/tsl';
import { weatherNoise } from '../gpu/tsl-lib.js';
import { markPacedTarget } from '../gpu/renderer.js';

/** Each sheet: where it stands (`v`), how bright, how wide its rays are. */
const SHEETS = [[1.05, 1.0], [1.5, 0.8], [2.35, 0.75], [3.6, 0.6], [-0.35, 0.3]];
const STEPS = 44, LOW = 0.93, HIGH = 2.9;
/** The three lines as a camera records them (linear sRGB). */
const GREEN = [0.16, 1.0, 0.33], RED = [1.0, 0.16, 0.36], VIOLET = [0.62, 0.26, 1.0];

/** The aurora's light along `d` (a unit direction) at time `t` seconds. */
export const auroraLight = Fn(([d, t]) => {
  const up = max(d.y, 0.05).toVar();
  const a = d.xz.div(up).toVar();
  const sum = vec3(0).toVar();
  const far = length(a).toVar();
  // Fine detail is let go where a pixel would hold many of it.
  const fine = smoothstep(9.0, 2.5, far).toVar();
  // The smallest folds are narrower than a step where the line of sight runs flat: there they would only ripple with the steps.
  const fold = smoothstep(3.4, 0.9, far).toVar();
  const at = h => {
    const p = a.mul(h);
    const w1 = weatherNoise(p.mul(0.42).add(vec2(t.mul(0.006), 3.7))).sub(0.5);
    const w2 = weatherNoise(vec2(p.x.mul(1.5).add(w1.mul(2.2)).sub(t.mul(0.012)), p.y.mul(0.9).add(11.0))).sub(0.5);
    const w3 = weatherNoise(vec2(p.x.mul(5.2).add(w2.mul(2.6)), p.y.mul(4.0).add(t.mul(0.03)))).sub(0.5);
    return vec2(p.y.negate().add(w1.mul(1.5)).add(w2.mul(0.62)).add(w3.mul(0.12).mul(fold)), p.x.add(w1.mul(0.9)).add(w2.mul(0.35)));
  };
  const r = Math.pow(HIGH / LOW, 1 / STEPS);
  const h0 = float(LOW).toVar();
  const s0 = at(h0).toVar();
  Loop({ start: int(0), end: int(STEPS), type: 'int', condition: '<' }, () => {
    const h1 = h0.mul(r).toVar();
    const s1 = at(h1).toVar();
    const dv = s1.x.sub(s0.x).toVar();
    const slope = max(abs(dv), 0.0001).toVar();
    SHEETS.forEach(([v, bright], i) => {
      const e0 = s0.x.sub(v), e1 = s1.x.sub(v);
      const w = 0.013 + 0.007 * i;
      const g = e => e.div(w).div(sqrt(e.div(w).mul(e.div(w)).add(1.0)));
      const through = abs(g(e1).sub(g(e0)));
      If(min(abs(e0), abs(e1)).lessThan(w * 9).or(e0.mul(e1).lessThan(0.0)), () => {
        // Where in the step its light is centred: the middle of what it passes of the sheet, weighed by how thick the sheet is there.
        const q = e => float(1.0).div(sqrt(e.div(w).mul(e.div(w)).add(1.0)));
        const mid = q(e0).sub(q(e1)).div(max(through, 0.00001)).mul(sign(dv)).mul(w);
        const k = mix(0.5, mid.sub(e0).div(slope.mul(sign(dv)).add(0.0000001)).clamp(0.0, 1.0), smoothstep(0.0002, 0.002, slope));
        const h = mix(h0, h1, k), along = mix(s0.y, s1.y, k).toVar();
        // Where along the sheet the electrons are coming down, and the rays they come down in.
        const on = smoothstep(0.34, 0.74, weatherNoise(vec2(along.mul(0.55).add(i * 7.3).add(t.mul(0.008)), t.mul(0.011).add(i * 3.1)))).toVar();
        const ray = mix(0.32, 1.0, pow(weatherNoise(vec2(along.mul(13.0).add(i * 9.0).add(t.mul(0.05)), t.mul(0.12))), 1.6))
          .mul(mix(1.0, weatherNoise(vec2(along.mul(46.0), t.mul(0.21).add(i * 5.0))).mul(0.9).add(0.45), fine.mul(0.8)));
        const edge = h.add(weatherNoise(vec2(along.mul(3.1), i * 2.0)).mul(0.05)).toVar();
        const tall = weatherNoise(vec2(along.mul(5.0).add(20.0), t.mul(0.05))).mul(0.3).add(0.14);
        const green = smoothstep(0.955, 1.04, edge).mul(exp(max(edge.sub(1.03), 0.0).negate().div(tall)));
        const red = smoothstep(1.2, 1.9, edge).mul(exp(max(edge.sub(1.7), 0.0).negate().div(0.55))).mul(0.13);
        const violet = smoothstep(0.93, 0.975, edge).mul(exp(max(edge.sub(0.97), 0.0).negate().div(0.035))).mul(on.mul(0.55));
        const c = vec3(...GREEN).mul(green).add(vec3(...RED).mul(red)).add(vec3(...VIOLET).mul(violet));
        sum.addAssign(c.mul(through.mul(h1.sub(h0)).div(slope).mul(on.mul(ray).mul(bright * w * 34))));
      });
    });
    h0.assign(h1); s0.assign(s1);
  });
  // The path through a thin layer is longer the lower it is looked at; so is the path through the air below it, which takes light away.
  const seen = min(float(1.0).div(up), 3.6).mul(exp(float(-0.11).div(up)));
  // The diffuse glow the sheets stand in.
  const arc = exp(pow(d.y.sub(0.34).div(0.3), 2.0).negate()).mul(smoothstep(0.5, -0.7, d.z)).mul(weatherNoise(a.mul(0.5).add(t.mul(0.004))).mul(0.8).add(0.4));
  return sum.mul(seen).add(vec3(0.010, 0.040, 0.020).mul(arc)).mul(smoothstep(0.0, 0.10, d.y));
});

/** The upper half of the sky on a square, equal areas: where a direction lies on it, and back. */
const toMap = d => d.xz.div(sqrt(max(d.y, 0.0).add(1.0))).mul(0.5).add(0.5);
const fromMap = p => { const q = p.mul(2.0).sub(1.0), r2 = min(dot(q, q), 1.0); return vec3(q.x.mul(sqrt(r2.oneMinus().add(1.0))), r2.oneMinus(), q.y.mul(sqrt(r2.oneMinus().add(1.0)))); };

/** The aurora drawn into a picture every few frames, for the dome to read. */
export class AuroraMap {
  constructor(time, { size = 1024, every = 3 } = {}) {
    Object.assign(this, { every, frame: 0 });
    this.target = new THREE.RenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.target.texture.name = 'aurora';
    markPacedTarget(this.target);
    const m = new NodeMaterial();
    m.name = 'aurora'; m.toneMapped = false; m.depthTest = m.depthWrite = false; m.fog = false; m.lights = false;
    m.fragmentNode = vec4(auroraLight(fromMap(uv()), time), 1.0);
    this.material = m;
    this.quad = new QuadMesh(m);
    this.map = texture(this.target.texture);
  }

  /** The light from direction `d`. */
  light(d) { return this.map.sample(toMap(d)).rgb; }

  draw(renderer) {
    if (!renderer || this.frame++ % this.every) return;
    const rt = renderer.getRenderTarget(), mrt = renderer.getMRT(), ctx = renderer.contextNode;
    try {
      renderer.setMRT(null);
      if (renderer.userData?.defaultContextNode) renderer.contextNode = renderer.userData.defaultContextNode;
      renderer.setRenderTarget(this.target);
      this.quad.render(renderer);
    } finally {
      renderer.setRenderTarget(rt); renderer.setMRT(mrt); renderer.contextNode = ctx;
    }
  }

  dispose() { this.target.dispose(); this.material.dispose(); }
}

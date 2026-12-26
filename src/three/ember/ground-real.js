/**
 * ember/ground-real.js — the ground of Ember Reach from scans: cinder, fallen rock, the flows' bare faces, salt round the vents.
 *
 * FOUR LAYERS, each a photograph with its own height, laid into one another BY that height: cinder lies in the joints of the rock before it
 * covers it, and a block stands proud of the clinker round it. Which layer lies where is the shape of the ground (its slope), what `land.js`
 * wrote at each vertex, and, beyond the walk, a picture of the weathered country (`land`: tools/scans/prep_ember_land.py).
 * Faces are read along all three axes, so rock on a wall is as sharp as cinder on the flat.
 *
 * WHAT STOPS IT REPEATING. Every layer is read twice, the second time turned and at another size, and mixed by patches; the tone wanders over
 * tens of metres between grey ash and scoria rusted red; the flows' faces are banded, each flow's foot baked red by the one that ran over it.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, texture, attribute, uniform, positionWorld, cameraPosition, cameraViewMatrix, normalize, length, smoothstep, mix, abs, dot, pow,
  clamp, max, min, sin, sqrt, If, dFdx, dFdy
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise, weatherFbm } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { emberAirUniforms } from './air.js';
import { LAKE, LAKE_Y, CONE } from './caldera-plan.js';

const TILE = 4;
const turn = v => vec2(v.x.mul(0.8).add(v.y.mul(0.6)), v.x.mul(-0.6).add(v.y.mul(0.8)));

/** Light from the lava lake on ground at `P` that faces `N`: nothing above the plant terrace's rim sees it. */
export const lakeLight = (P, N) => {
  const c = vec2(LAKE.x, LAKE.z), r = vec2(LAKE.rx, LAKE.rz);
  const q = P.xz.sub(c), k = length(q.div(r)).toVar();
  const out = max(k.sub(0.92), 0.0).mul((LAKE.rx + LAKE.rz) / 2).toVar();
  const near = P.xz.sub(q.mul(min(float(0.8).div(max(k, 1e-3)), 1.0)));
  const to = normalize(vec3(near.x.negate(), P.y.sub(LAKE_Y).negate(), near.y.negate()));
  const seen = smoothstep(-0.25, 0.8, dot(N, to));
  const fall = float(1.0).div(out.div(16.0).add(1.0).pow(1.7));
  const hidden = float(1.0).sub(smoothstep(-6.0, 0.0, P.y).mul(smoothstep(-84.0, -74.0, P.z)));
  return emberAirUniforms.uEmLake.mul(seen.mul(fall).mul(hidden).mul(0.55));
};

export function emberGroundMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  // What the light bake and the 3D Off map take it for.
  mat.userData.skinMean = 0x554d48;
  const T = n => texture(picture(n));
  const Cc = T('cinder_c'), Cn = T('cinder_n'), Tc = T('talus_c'), Tn = T('talus_n'), Rc = T('rock_c'), Rn = T('rock_n'), La = T('land');
  // (Seven pictures, and the light, the haze and the bakes bring the rest: a stage may bind sixteen. `verify:shaders` counts them.)
  const per = uniform(1 / TILE);
  let S = null;
  const at = () => S || (S = (() => {
    const s = {}, P = positionWorld, D = attribute('aLand', 'vec4').toVar('egD'), G = attribute('aLane', 'vec3').toVar('egG');
    const dist = length(P.sub(cameraPosition)).toVar('egDist');
    const nm = weatherFbm(P.xz.mul(0.045).add(11.0)).toVar('egNm'), nf = weatherFbm(P.xz.mul(0.55).add(P.y.mul(0.4)).sub(5.0)).toVar('egNf');

    // The far country's own shape and rubble.
    const far = smoothstep(4.0, 34.0, max(max(abs(P.x).sub(104.0), P.z.sub(98.0)), P.z.negate().sub(84.0))).toVar('egFar');
    const lu = vec2(P.x.add(600.0).div(1200.0), float(1.0).sub(P.z.add(790.0).div(1200.0)));
    const lv = clamp(lu.y, 0.004, 0.996);
    const ln = La.sample(vec2(lu.x, lv.mul(2 / 3).add(1 / 3))).rgb.toVar('egLn'), lm = La.sample(vec2(lu.x, lv.div(3.0))).rgb.toVar('egLm');
    const nl = ln.xy.mul(2.0).sub(1.0);
    const Nf = vec3(nl.x, sqrt(max(float(1.0).sub(dot(nl, nl)), 0.02)), nl.y);
    const N0 = surfaceNormalWorld().toVar('egN0');
    const N = normalize(mix(N0, Nf, far)).toVar('egN');
    const steep = float(1.0).sub(N.y).toVar('egSt');

    // Cinder, read from above.
    const uc = P.xz.mul(per).toVar('egUc'), uc2 = turn(P.xz).mul(per.mul(0.47)).add(vec2(0.37, 0.11)).toVar('egUc2');
    const mA = smoothstep(0.42, 0.60, weatherNoise(P.xz.mul(0.23).add(3.0))).mul(0.8).toVar('egMa');
    const cc = mix(Cc.sample(uc).rgb, Cc.sample(uc2).rgb, mA).toVar('egCc'), cn = mix(Cn.sample(uc).rgb, Cn.sample(uc2).rgb, mA).toVar('egCn');
    // Fallen rock.
    const tc = mix(Tc.sample(uc2.mul(1.31)).rgb, Tc.sample(uc.mul(0.83)).rgb, mA).toVar('egTc'), tn = mix(Tn.sample(uc2.mul(1.31)).rgb, Tn.sample(uc.mul(0.83)).rgb, mA).toVar('egTn');

    // Bare rock on every axis, at two sizes: the joints a hand's length apart, and the slabs and overhangs of the whole face.
    const w0 = pow(abs(N), vec3(5.0)), w = w0.div(dot(w0, vec3(1.0))).toVar('egW');
    // (Read with slopes taken out here: inside a branch a shader may not work them out itself.)
    const Px = dFdx(P).toVar('egPx'), Py = dFdy(P).toVar('egPy');
    const face = (X, k, a) => X.sample(P[a].mul(k)).grad(Px[a].mul(k), Py[a].mul(k)).rgb;
    const tri = (X, k) => face(X, k, 'zy').mul(w.x).add(face(X, k, 'xz').mul(w.y)).add(face(X, k, 'xy').mul(w.z));
    const along = (X, k) => {
      const x = face(X, k, 'zy').toVar(), y = face(X, k, 'xz').toVar(), z = face(X, k, 'xy').toVar();
      const v = vec3(0.0, x.y.sub(0.5), x.x.sub(0.5)).mul(w.x).add(vec3(y.x.sub(0.5), 0.0, y.y.sub(0.5)).mul(w.y)).add(vec3(z.x.sub(0.5), z.y.sub(0.5), 0.0).mul(w.z));
      return vec4(v.mul(2.0), x.z.mul(w.x).add(y.z.mul(w.y)).add(z.z.mul(w.z)));
    };
    const rc = vec3(0.09, 0.076, 0.066).toVar('egRc'), rn = vec4(0.0, 0.0, 0.0, 0.5).toVar('egRn'), rl = vec4(0.0, 0.0, 0.0, 0.5).toVar('egRl');
    // (The cone is loose scoria through and through: it has no bare rock to show.)
    const loose = smoothstep(CONE.radius + 8.0, CONE.radius - 6.0, length(P.xz.sub(vec2(CONE.x, CONE.z)))).toVar('egCo');
    const wants = max(smoothstep(0.10, 0.2, steep), far).mul(float(1.0).sub(loose));
    If(wants.greaterThan(0.001), () => {
      rc.assign(tri(Rc, per)); rn.assign(along(Rn, per)); rl.assign(along(Rn, per.mul(0.17)));
      const big = tri(Rc, per.mul(0.17));
      rc.assign(rc.mul(mix(0.55, 1.5, smoothstep(0.03, 0.13, dot(big, vec3(0.333))))));
    });

    // Banding: each flow's foot is baked red and its top is clinker; far off, bed on bed.
    const yb = P.y.add(nf.sub(0.5).mul(1.3)).add(nm.mul(2.0)).toVar('egYb');
    const flow = yb.div(6.0).fract();
    const baked = smoothstep(0.20, 0.03, flow).add(smoothstep(0.90, 0.985, flow)).mul(float(1.0).sub(far));
    // (Read off noise, not a wave: no two beds are as thick, and each comes and goes along the wall.)
    const bed = weatherNoise(vec2(yb.mul(0.17), P.x.add(P.z.mul(0.7)).mul(0.0045)));
    const red = clamp(baked.mul(0.8).add(far.mul(smoothstep(0.55, 0.9, bed)).mul(0.12)).mul(smoothstep(0.25, 0.6, nm.add(nf.mul(0.3)))), 0.0, 1.0).toVar('egRed');
    rc.assign(rc.mul(mix(vec3(1.0), vec3(1.42, 0.98, 0.79), red)).mul(mix(0.95, 1.5, mix(nf, lm.z, far))));

    // Which lies where, each boundary settled by the heights.
    const lay = (amt, over, under, k) => smoothstep(0.32, 0.68, amt.add(over.sub(under).mul(k).mul(amt.mul(float(1.0).sub(amt)).mul(4.0))));
    const tw = clamp(max(D.x.mul(0.95).add(nf.sub(0.5).mul(0.7)).mul(float(1.0).sub(D.y.mul(0.35))), max(smoothstep(0.09, 0.2, steep).mul(0.75), lm.x.mul(far).mul(smoothstep(0.02, 0.12, steep)))), 0.0, 1.0);
    s.talus = lay(tw.mul(float(1.0).sub(loose.mul(0.92))), tn.z, cn.z, 0.8).toVar('egWt');
    const sw = float(1.0).sub(loose).mul(clamp(smoothstep(0.17, 0.42, steep.add(nf.sub(0.5).mul(0.16))).mul(float(1.0).sub(lm.x.mul(far).mul(0.75).mul(smoothstep(0.55, 0.35, steep)))), 0.0, 1.0));
    s.rock = lay(sw, rn.w, tn.z, 0.7).toVar('egWr');
    const road = clamp(D.y.mul(1.25).sub(nf.mul(0.35)), 0.0, 1.0).mul(float(1.0).sub(s.talus)).toVar('egRoad');

    // Tone: ash grey to rusted scoria, over tens of metres.
    const rust = max(smoothstep(0.50, 0.72, nm).mul(0.8), loose.mul(nm.mul(0.9).add(0.1))).toVar('egRust');
    const dust = vec3(0.118, 0.104, 0.092);
    const cin = cc.mul(mix(vec3(0.86, 0.90, 0.94), vec3(1.36, 0.88, 0.70), rust)).mul(nf.mul(0.5).add(0.76)).toVar('egCin');
    // The road: rolled flat, the fines worked up between the stones, two ruts swept darker and smooth by wheels.
    const lane = abs(abs(G.x.add(nm.sub(0.5).mul(0.9))).sub(0.92));
    const rut = smoothstep(0.34, 0.12, lane.add(nf.sub(0.5).mul(0.16))).mul(G.y).mul(road).toVar('egRut');
    const fines = road.mul(smoothstep(0.62, 0.20, cn.z)).mul(0.62);
    cin.assign(mix(cin, dust.mul(nf.mul(0.5).add(0.75)), fines));
    cin.mulAssign(mix(1.0, 0.70, rut.mul(0.8)));
    const col = mix(cin, tc.mul(mix(vec3(1.0), vec3(1.3, 0.92, 0.78), rust.mul(0.8))), s.talus).toVar('egCol');
    col.assign(mix(col, rc, s.rock));
    // Ash that has settled on whatever faces up.
    col.assign(mix(col, dust.mul(0.95), smoothstep(0.75, 0.96, N.y).mul(smoothstep(0.52, 0.75, nf)).mul(float(1.0).sub(road)).mul(0.42)));

    // Salt round the vents: silica, and where the fume carries it, sulphur, thickest in the hollows and stained with iron at its edge.
    const kc = vec3(0.50, 0.455, 0.385).mul(clamp(dot(tc, vec3(1 / 3)).div(0.108), 0.45, 1.35)).mul(nf.mul(0.4).add(0.8)).toVar('egKc');
    const salt = clamp(D.z.mul(1.25).add(nf.sub(0.5).mul(0.9)).sub(cn.z.mul(0.3)), 0.0, 1.0).toVar('egSalt');
    const edge = smoothstep(0.05, 0.35, salt).mul(smoothstep(0.75, 0.35, salt));
    const yellow = kc.mul(vec3(1.35, 1.12, 0.30));
    const mineral = mix(kc.mul(vec3(0.92, 0.9, 0.86)), yellow, G.z.mul(smoothstep(0.35, 0.8, salt)));
    col.assign(mix(col, col.mul(vec3(1.9, 1.0, 0.55)), edge.mul(0.75)));
    col.assign(mix(col, mineral, smoothstep(0.42, 0.85, salt).mul(0.9)));

    // Sky lost in corners, under faces, and in the far country's gullies.
    s.open = mix(D.w, ln.z.mul(0.85).add(0.15), far).toVar('egOpen');
    s.col = col.mul(mix(0.72, 1.0, s.open));
    const flat = road.mul(0.55).add(rut.mul(0.3));
    const up = v => vec3(v.x, 0.0, v.y);
    const near = float(1.0).div(dist.mul(0.012).add(1.0));
    const nLow = mix(up(cn.xy.mul(2.0).sub(1.0)).mul(1.15).mul(float(1.0).sub(flat)), up(tn.xy.mul(2.0).sub(1.0)).mul(1.25), s.talus);
    const NN = normalize(N.add(mix(nLow, rn.xyz.mul(1.1).add(rl.xyz.mul(1.25)), s.rock).mul(near.mul(0.6).add(0.4)))).toVar('egNN');
    // A mesh far off is coarser than its picture: never let the picture's slope face away from the eye, where a surface mirrors the sky.
    const V = normalize(cameraPosition.sub(P)), nv = dot(NN, V);
    s.N = normalize(NN.add(V.mul(max(float(0.12).sub(nv), 0.0)))).toVar('egNV');
    s.rough = clamp(mix(mix(0.96, 0.90, s.talus), 0.80, s.rock).sub(rut.mul(0.10)).sub(salt.mul(0.12)), 0.3, 1.0);
    s.sun = mix(1.0, lm.y, far).toVar('egSun');
    s.lava = lakeLight(P, s.N).mul(s.col);
    return s;
  })());
  return addPatch(mat, {
    key: 'ember-ground-real',
    setup() { S = null; },
    color: c => vec4(c.rgb.mul(at().col), c.a),
    roughness: () => at().rough,
    emissive: e => e.add(at().lava),
    normal: () => normalize(cameraViewMatrix.mul(vec4(at().N, 0.0)).xyz),
    // The far country lies outside the sun's shadow map: what the caldera's wall keeps from it is in the picture.
    direct: (c, light) => (light?.name === 'ember-sun' ? c.mul(at().sun) : c),
    indirect: () => { const o = at().open; return { diffuse: o, specular: o.mul(0.55) }; }
  });
}


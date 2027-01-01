/**
 * lab/glass.js — Glass and what is in it. Two materials for every vessel, each shaped by what its mesh carries (`userData`), so a new flask compiles nothing.
 *
 * LIQUID is traced: at each point of its surface the ray bends in by Snell's law, runs to the far wall or the floor of the vessel, loses what the solution absorbs on the way, bends out
 * and looks at the room (`room.js`). GLASS is a thin shell: clear face on, dark and mirror-bright toward its edges.
 */
import * as THREE from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import { Fn, vec3, vec4, float, attribute, uniform, positionWorld, cameraPosition, normalWorld, faceDirection, normalize, dot, refract, reflect, length, sqrt, max, min, pow, exp, mix, clamp, select, abs, mx_noise_float } from 'three/tsl';
import { room } from './room.js';

const held = (Type, key) => uniform(new Type()).onObjectUpdate(({ object }) => object.userData[key]);
const fresnel = c => float(0.04).add(pow(float(1).sub(c), 5).mul(0.96));
/** What a surface mirrors: [what it sees, how much of it]. */
const IOR = 1.34;

/** mesh.userData: at (Vector4: the axis x, z, the floor y, the height y nothing of it shows above), tint (Vector4: what 1 cm lets through, and how cloudy 1 cm is), mud (Vector4: the cloud's color). The geometry carries `rad`: the vessel's radius there. */
export function liquidMaterial() {
  const at = held(THREE.Vector4, 'at'); const tint = held(THREE.Vector4, 'tint'); const mud = held(THREE.Vector4, 'mud'); const m = new MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide });
  const P = positionWorld.mul(100); const rad = attribute('rad', 'float');
  m.colorNode = Fn(() => {
    P.y.greaterThan(at.w).discard();
    const V = normalize(positionWorld.sub(cameraPosition)).toVar(); const N = normalize(normalWorld).mul(faceDirection).toVar(); const ndv = clamp(dot(N, V).negate(), 0.001, 1); const In = refract(V, N, float(1 / IOR)).toVar();
    const q = P.xz.sub(at.xy); const a = max(dot(In.xz, In.xz), 1e-5); const b = dot(q, In.xz); const c = dot(q, q).sub(rad.mul(rad)); const tSide = b.negate().add(sqrt(max(b.mul(b).sub(a.mul(c)), 0))).div(a).toVar();
    const tFloor = select(In.y.lessThan(-1e-3), at.z.sub(P.y).div(In.y), float(1e4)); const tTop = select(In.y.greaterThan(1e-3), at.w.add(2).sub(P.y).div(In.y), float(1e4)); const path = max(min(tSide, min(tFloor, tTop)), 0.02).toVar(); const E = P.add(In.mul(path)).toVar();
    const e2 = E.xz.sub(at.xy); const Nout = normalize(vec3(e2.x, 0, e2.y)).negate(); const bent = refract(In, Nout, float(IOR)); const thru = select(dot(bent, bent).lessThan(0.01), reflect(In, Nout), bent);
    const byFloor = tFloor.lessThan(tSide); const out = select(byFloor, normalize(vec3(In.x, max(In.y, -0.3).abs().mul(0.3), In.z)), normalize(thru));
    const seen = room(E, out).toVar(); const kept = vec3(pow(tint.x, path), pow(tint.y, path), pow(tint.z, path)); const body = mix(seen.mul(select(byFloor, float(0.55), float(1))), vec3(0.5, 0.49, 0.46), 0.04).mul(kept);
    const cloud = float(1).sub(exp(path.mul(tint.w).negate())); const lit = mud.rgb.mul(float(0.62).add(N.x.negate().mul(0.25)).add(N.y.mul(0.2)).add(0.1)); const inside = mix(body, lit, cloud);
    const F = fresnel(ndv); return mix(inside, room(P, reflect(V, N)), F);
  })();
  return m;
}

/** mesh.userData.body (Vector4): the glass's own color and how much of what is behind it is hidden: 0 for clear glass, near 1 for a polythene bottle. */
export function glassMaterial(side = THREE.FrontSide) {
  const body = held(THREE.Vector4, 'body'); const m = new MeshBasicNodeMaterial({ transparent: true, side, depthWrite: false }); const back = side === THREE.BackSide; const P = positionWorld.mul(100);
  const both = Fn(() => {
    const V = normalize(positionWorld.sub(cameraPosition)).toVar(); const wave = mx_noise_float(P.mul(0.55)).mul(0.012); const N = normalize(normalWorld.mul(faceDirection).add(vec3(wave, wave.mul(0.6), wave))).toVar(); const ndv = clamp(dot(N, V).negate(), 0.001, 1); const edge = pow(float(1).sub(ndv), 2.5);
    const see = room(P, reflect(V, N)).toVar(); const F = fresnel(ndv).mul(back ? 0.5 : 1); const light = see.mul(F); const dark = edge.mul(back ? 0.45 : 0.86); const ink = vec3(0.07, 0.085, 0.082); const shade = float(0.72).add(N.x.negate().mul(0.32)).add(N.y.mul(0.24)).add(pow(max(N.x.negate(), 0), 2).mul(0.2));
    const own = body.rgb.mul(shade); const hide = body.w; const a = clamp(float(1).sub(float(1).sub(hide).mul(float(1).sub(dark))).add(dot(light, vec3(0.3, 0.45, 0.25)).mul(0.85)).add(0.012), 0, 1).toVar();
    return vec4(own.mul(hide).add(ink.mul(dark).mul(float(1).sub(hide))).add(light).div(max(a, 0.02)), a);
  })();
  m.colorNode = both.rgb; m.opacityNode = both.a; return m;
}
void abs; void length; void vec4;

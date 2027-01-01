/**
 * kits/flame3d.js — a Bunsen flame for the benches: at 3D On one sheet that stands on the burner's mouth and turns to the eye, at 3D Off a painted one.
 *
 * A gas flame with its air hole open is a hollow thing. Unburned gas fills a cone over the mouth; its skin is where the gas meets the air drawn in, a
 * thin, bright blue. Round it stands the mantle, faint and violet-blue, brightest at its edge because there the eye looks along the skin. A salt held in the
 * mantle colors only the gas that has passed it, so the color starts at the wire and is carried up. Added to a lit plate
 * the color would run to white, so the sheet also holds back part of what is behind it, as the dark board behind a flame does; and it gives the
 * same brightness on the glass whatever the room has done to the camera's exposure (a works opens it to twice the yard's).
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { Fn, attribute, varying, uniform, float, vec2, vec3, vec4, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, modelWorldMatrix, normalize, abs, mix, smoothstep, length, max, pow, sin } from 'three/tsl';
import { weatherNoise, weatherFbm } from '../../../three/gpu/tsl-lib.js';

/**
 * A flame `w` wide and `h` tall (in its parent's units), its foot at the origin. `set({ color, plume, seat })`: the color the salt gives (or null), how
 * strongly, and how high up the flame the salt sits (0..1). `tick(dt)` moves it.
 */
export function createFlame(own = m => m, { w = 0.05, h = 0.13, seed = 1 } = {}) {
  const geo = own(new THREE.PlaneGeometry(2 * w, h)); geo.translate(0, h / 2, 0);
  const at = []; for (const [a, b] of [[-1, 1], [1, 1], [-1, 0], [1, 0]]) at.push(a, b); geo.setAttribute('at', new THREE.Float32BufferAttribute(at, 2));
  const mat = own(Object.assign(new NodeMaterial(), { name: 'bunsen-flame', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, lights: false, blending: THREE.NormalBlending }));
  mat.userData.noBake = true;
  const uT = uniform(0), uTint = uniform(new THREE.Color(0x000000)), uPlume = uniform(0), uSeat = uniform(0.42), uGain = uniform(1);
  const p = attribute('position', 'vec3'), q = varying(attribute('at', 'vec2'), 'bfAt');
  const o = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz, size = length(modelWorldMatrix[1].xyz), to = cameraPosition.sub(o);
  const side = normalize(vec3(to.z, 0, to.x.negate()));
  mat.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(o.add(side.mul(p.x.mul(size))).add(vec3(0, 1, 0).mul(p.y.mul(size))), 1));
  mat.fragmentNode = Fn(() => {
    const v = q.y, t = uT.add(seed * 3.7);
    const sway = weatherNoise(vec2(v.mul(1.6).sub(t.mul(2.2)), float(seed))).sub(0.5).mul(v).mul(0.16).add(sin(t.mul(7.3).sub(v.mul(5))).mul(v).mul(0.012));
    const x = abs(q.x.sub(sway)).toVar();
    const fine = weatherFbm(vec2(q.x.mul(2.4).add(seed), v.mul(2.6).sub(t.mul(2.9)))).toVar();
    // The mantle: as wide as the barrel at its foot, a little wider just over it, drawn out to a tip that licks.
    const tip = float(0.94).add(fine.sub(0.5).mul(0.16)), up = v.div(tip).toVar();
    const wide = smoothstep(-0.34, 0.14, v).mul(pow(max(float(1).sub(up), 0), 0.56)).mul(0.44).add(0.0001), r = x.div(wide).toVar();
    const body = smoothstep(1.0, 0.72, r).mul(smoothstep(1.0, 0.9, up)).mul(smoothstep(0.0, 0.03, v)).toVar();
    const skin = body.mul(mix(float(0.34), float(1), smoothstep(0.35, 0.86, r)));
    // The inner cone, with its bright blue skin.
    const cone = v.div(0.33), cw = max(float(1).sub(cone), 0).mul(0.2).add(0.0001), rc = x.div(cw);
    const inner = smoothstep(1.35, 0.7, rc).mul(smoothstep(1.02, 0.8, cone)).mul(smoothstep(0.0, 0.03, v)).mul(mix(float(0.34), float(1), smoothstep(0.1, 0.95, rc)));
    // The salt's color: from the wire up, filling the middle of the mantle and torn a little by the draft.
    const lit = smoothstep(uSeat.sub(0.1), uSeat.add(0.1), v.add(fine.sub(0.5).mul(0.1))).mul(body).mul(uPlume).toVar();
    const glow = lit.mul(mix(float(0.62), float(1.15), fine)).mul(mix(float(1.25), float(0.7), r));
    const blue = vec3(0.16, 0.24, 0.62).mul(skin).mul(0.42).mul(float(1).sub(lit.mul(0.75))).add(vec3(0.13, 0.34, 0.92).mul(inner).mul(0.55));
    const tint = uTint.mul(glow).mul(1.12).add(vec3(1, 1, 1).mul(uTint.r.add(uTint.g).mul(0.5)).mul(pow(glow, 3)).mul(0.05));
    const hold = max(lit.mul(0.9), skin.mul(0.55)).add(inner.mul(0.6)).min(0.94);
    return vec4(blue.add(tint).mul(uGain).div(max(hold, 0.02)), hold);
  })();
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'bunsen-flame'; mesh.frustumCulled = false; mesh.renderOrder = 5;
  mesh.onBeforeRender = renderer => { uGain.value = Math.min(1.2, 1 / Math.max(0.2, renderer.toneMappingExposure || 1)); };
  return {
    mesh,
    set({ color = null, plume = color ? 1 : 0, seat = 0.42 } = {}) { uTint.value.set(color || 0x000000); uPlume.value = color ? plume : 0; uSeat.value = seat; },
    tick(dt, still) { if (!still) uT.value = (uT.value + Math.min(0.05, dt)) % 600; }
  };
}

/** The flat burner and its flame: `x` its middle, `y0` the flame's tip, `y1` the burner's foot. */
export function flatBurner(ctx, F, { x, y0, y1, color = null, clock = 0, wire = true }) {
  const H = y1 - y0, mouth = y0 + H * 0.52, lick = Math.sin(clock * 7) * 0.5;
  const drop = (cx, top, foot, w) => { ctx.beginPath(); ctx.moveTo(F.x(cx), F.y(top)); ctx.bezierCurveTo(F.x(cx + w * 0.4), F.y(top + (foot - top) * 0.35), F.x(cx + w), F.y(foot - (foot - top) * 0.3), F.x(cx + w * 0.42), F.y(foot)); ctx.lineTo(F.x(cx - w * 0.42), F.y(foot)); ctx.bezierCurveTo(F.x(cx - w), F.y(foot - (foot - top) * 0.3), F.x(cx - w * 0.4), F.y(top + (foot - top) * 0.35), F.x(cx), F.y(top)); ctx.fill(); };
  ctx.fillStyle = '#3f5290'; ctx.globalAlpha = 0.5; drop(x, y0 + lick, mouth, 5.6);
  if (color) { ctx.fillStyle = color; ctx.globalAlpha = 0.34; drop(x, y0 + lick, mouth - H * 0.14, 5.2); ctx.globalAlpha = 0.62; drop(x, y0 + 2 + lick, mouth - H * 0.16, 3.9); ctx.globalAlpha = 0.9; drop(x, y0 + 5 + lick, mouth - H * 0.18, 2.3); }
  ctx.globalAlpha = 0.9; ctx.fillStyle = '#5f86d8'; drop(x, mouth - H * 0.16, mouth, 1.9); ctx.globalAlpha = 1;
  ctx.fillStyle = '#8a6c36'; ctx.fillRect(F.x(x - 1.5), F.y(mouth), F.len(3), F.len(y1 - mouth - 2.4)); ctx.fillRect(F.x(x - 2.3), F.y(mouth + H * 0.2), F.len(4.6), F.len(H * 0.1));
  ctx.fillStyle = '#35322c'; ctx.beginPath(); ctx.moveTo(F.x(x - 7.4), F.y(y1)); ctx.lineTo(F.x(x + 7.4), F.y(y1)); ctx.lineTo(F.x(x + 2.4), F.y(y1 - 2.8)); ctx.lineTo(F.x(x - 2.4), F.y(y1 - 2.8)); ctx.fill();
  if (wire) { const wy = mouth - H * 0.2; ctx.strokeStyle = '#b6b9bb'; ctx.lineWidth = Math.max(1, F.len(0.35)); ctx.beginPath(); ctx.moveTo(F.x(x + 1), F.y(wy)); ctx.lineTo(F.x(x + 9), F.y(wy - 1)); ctx.stroke(); ctx.strokeStyle = '#9fb4bd'; ctx.lineWidth = Math.max(2, F.len(0.9)); ctx.beginPath(); ctx.moveTo(F.x(x + 9), F.y(wy - 1)); ctx.lineTo(F.x(x + 15), F.y(wy - 2)); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = color || '#b6b9bb'; ctx.beginPath(); ctx.arc(F.x(x + 0.6), F.y(wy), Math.max(1.4, F.len(0.7)), 0, Math.PI * 2); ctx.fill(); }
}

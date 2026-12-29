/**
 * bond-overlap-animator.js — 3D explainer for how atomic orbitals become a sigma bond and a pi bond.
 *
 * Two carbon atoms start apart, each with its own orbital cloud. As they approach, the two clouds are added together (the
 * linear combination of the two atomic orbitals), so the picture is the sum of what each atom would have alone and the
 * clouds smoothly blur into one:
 *   SIGMA  lobes pointing at each other, overlapping head-on along the line between the nuclei (a thickening between them).
 *   PI     p orbitals standing side by side, overlapping above and below that line (the line itself stays empty).
 * The volume is ray-marched in a fragment shader from the analytic orbitals, so every frame is the true sum for the
 * current distance. Colour is the sign of the wave (amber +, cyan −); the region both atoms contribute to turns green.
 *
 * Mounted by `model-viewer.js` for a reward `model: { type: 'sigma-pi' }`. Labels only, no instructions.
 */

import * as THREE from 'three';
import { createRendererNow } from '../three/gpu/renderer.js';
import { NodeMaterial } from 'three/webgpu';
import {
  Fn, If, Loop, Continue, Break, uniform, varying, float, vec3, vec4, positionLocal, normalize, min, max, abs, exp,
  length, pow, mix, smoothstep, select
} from 'three/tsl';

const BG = '#0d0c0a';
const SEP_FAR = 3.8;
const SEP_BOND = 1.5;
const PM_PER_UNIT = 134 / SEP_BOND;
const BOX = [3.6, 2.7, 2.7];

const MODES = [
  { id: 'sigma', label: 'σ  Head-on', tag: 'σ BOND', tagColor: '#d99423', mode: 0 },
  { id: 'pi', label: 'π  Side by side', tag: 'π BOND', tagColor: '#628786', mode: 1 },
  { id: 'both', label: 'σ + π', tag: 'DOUBLE BOND', tagColor: '#78a142', mode: 2 }
];

const smooth = u => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };

const K = 0.85;
const S_MIX = 0.35;
const STEPS = 84;

/**
 * The density volume: a ray marched through the box from the eye (in the volume's own frame), summing the two
 * orbitals' |psi|^2 front to back. Bond axis is x; the p orbitals stand along y (up). The colour is written
 * straight out (no tone mapping, no sRGB), as the GLSL it replaced did.
 */
export function volumeMaterial(U) {
  const mat = new NodeMaterial();
  Object.assign(mat, { name: 'bond-volume', transparent: true, depthWrite: false, side: THREE.FrontSide, fog: false, lights: false });
  mat.userData.rawOutput = true;
  const AMBER = vec3(0.90, 0.61, 0.14);
  const CYAN = vec3(0.10, 0.60, 0.88);
  const GREEN = vec3(0.52, 0.76, 0.24);
  const vPos = varying(positionLocal, 'vPos');
  // How much of a point's density comes from both atoms at once: 1 where the two lobes are equal and in phase.
  const shared = (x, y) => select(x.mul(y).greaterThan(0.0), min(abs(x), abs(y)).mul(2.0).div(max(abs(x).add(abs(y)), 1e-4)), float(0.0));
  mat.fragmentNode = Fn(() => {
    const rd = normalize(vPos.sub(U.uCam)).toVar();
    const inv = vec3(1.0).div(rd);
    const t0 = U.uBox.negate().sub(U.uCam).mul(inv);
    const t1 = U.uBox.sub(U.uCam).mul(inv);
    const tmin = min(t0, t1).toVar();
    const tmax = max(t0, t1).toVar();
    const tn = max(max(tmin.x, tmin.y), max(tmin.z, 0.0)).toVar();
    const tf = min(min(tmax.x, tmax.y), tmax.z).toVar();
    tf.lessThanEqual(tn).discard();
    const dt = tf.sub(tn).div(float(STEPS)).toVar();
    const col = vec3(0.0).toVar();
    const acc = float(0.0).toVar();
    Loop({ start: 0, end: STEPS, type: 'int' }, ({ i }) => {
      const p = U.uCam.add(rd.mul(tn.add(float(i).add(0.5).mul(dt)))).toVar();
      const a = p.sub(vec3(U.uH.negate(), 0.0, 0.0)).toVar();
      const b = p.sub(vec3(U.uH, 0.0, 0.0)).toVar();
      const ea = exp(length(a).mul(-K)).toVar();
      const eb = exp(length(b).mul(-K)).toVar();
      // sigma: a lobe on each atom pointing at the other (an s-p mix, so a small back lobe of opposite sign)
      const sa = a.x.add(S_MIX).mul(ea).toVar();
      const sb = float(S_MIX).sub(b.x).mul(eb).toVar();
      // pi: a p orbital on each atom, standing up, in the same phase
      const pa = a.y.mul(ea).toVar();
      const pb = b.y.mul(eb).toVar();
      const ds = float(0.0).toVar();
      const dp = float(0.0).toVar();
      const cs = vec3(0.0).toVar();
      const cp = vec3(0.0).toVar();
      If(U.uMode.notEqual(1.0), () => {
        const psi = sa.add(sb).toVar();
        ds.assign(psi.mul(psi));
        cs.assign(mix(select(psi.greaterThan(0.0), AMBER, CYAN), GREEN, smoothstep(0.15, 0.9, shared(sa, sb))));
      });
      If(U.uMode.notEqual(0.0), () => {
        const psi = pa.add(pb).toVar();
        dp.assign(psi.mul(psi));
        cp.assign(mix(select(psi.greaterThan(0.0), AMBER, CYAN), GREEN, smoothstep(0.15, 0.9, shared(pa, pb))));
      });
      const d = ds.add(dp).toVar();
      If(d.lessThan(1e-4), () => { Continue(); });
      const c = cs.mul(ds).add(cp.mul(dp)).div(d);
      const alpha = float(1.0).sub(exp(pow(d, U.uSoft).mul(-4.2).mul(dt))).toVar();
      const lit = smoothstep(0.0, 0.5, d).mul(0.5).add(0.75);
      col.addAssign(float(1.0).sub(acc).mul(alpha).mul(c).mul(lit));
      acc.addAssign(float(1.0).sub(acc).mul(alpha));
      If(acc.greaterThan(0.97), () => { Break(); });
    });
    acc.lessThan(0.01).discard();
    return vec4(col.div(acc), acc.mul(0.92));
  })();
  return mat;
}

function labelSprite(text, color) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.font = '700 px Quantico, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 64, 34);
  const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(0.8, 0.4, 1);
  sp.renderOrder = 5;
  return sp;
}

function button(text, active) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = text;
  const paint = on => {
    btn.style.cssText = `font-family:Quantico,sans-serif;font-size:var(--fs-label);padding:3px 8px;cursor:pointer;border:1px solid ${on ? 'var(--accent-amber)' : 'var(--plate-500)'};background:${on ? 'var(--plate-400)' : 'var(--plate-200)'};color:${on ? 'var(--accent-amber)' : 'var(--text-secondary)'};border-radius:0;`;
  };
  paint(active);
  btn.paint = paint;
  return btn;
}

/**
 * @param {HTMLElement} view host for the 3D canvas
 * @param {HTMLElement} wrap parent that holds the controls
 * @param {{ mode?: 'sigma'|'pi'|'both' }} spec
 * @param {boolean} still reduced motion: show the last frame, flat
 * @returns {Function} teardown
 */
export function mountBondOverlap(view, wrap, spec = {}, still = false) {
  let disposed = false;
  let raf = 0;
  let teardown = () => {};
  let mode = MODES.find(m => m.id === spec.mode) || MODES[0];
  let progress = still ? 1 : 0;
  let hold = 0.5;
  let scrubbing = false;
  let syncScene = () => {};

  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:4px;padding:6px 8px;background:#14120f;border-bottom:1px solid var(--plate-400);flex-wrap:wrap;align-items:center;';
  const modeButtons = MODES.map(m => {
    const b = button(m.label, m.id === mode.id);
    b.addEventListener('click', () => {
      mode = m;
      progress = still ? 1 : 0;
      hold = 0.5;
      scrubbing = false;
      modeButtons.forEach(x => x.b.paint(x.m.id === mode.id));
      syncScene();
      updateStatus();
    });
    bar.appendChild(b);
    return { b, m };
  });
  const replay = button('Replay', false);
  replay.style.marginLeft = 'auto';
  replay.addEventListener('click', () => { progress = 0; hold = 0.5; scrubbing = false; syncScene(); updateStatus(); });
  bar.appendChild(replay);

  const status = document.createElement('div');
  status.style.cssText = 'padding:6px 12px;font-family:Quantico,sans-serif;font-size:var(--fs-label);background:#0d0c0a;border-bottom:1px solid #24201c;display:flex;align-items:center;gap:10px;flex-wrap:wrap;';

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1000';
  slider.value = String(Math.round(progress * 1000));
  slider.setAttribute('aria-label', 'Distance between the nuclei');
  slider.style.cssText = 'flex:1;min-width:120px;accent-color:#d99423;';
  slider.addEventListener('input', () => {
    scrubbing = true;
    progress = Number(slider.value) / 1000;
    syncScene();
    updateStatus();
  });

  const sepOf = () => SEP_FAR + (SEP_BOND - SEP_FAR) * smooth(progress);

  const tagEl = document.createElement('span');
  const distEl = document.createElement('span');
  distEl.style.cssText = 'color:#dcd6cc;font-weight:600;min-width:64px;';
  const legend = document.createElement('span');
  legend.style.cssText = 'margin-left:auto;display:flex;gap:8px;font-size:var(--fs-label);color:var(--text-secondary);';
  legend.innerHTML = '<span style="color:#e59b24">■ + phase</span><span style="color:#628786">■ − phase</span><span style="color:#78a142">■ both atoms</span>';
  status.append(tagEl, distEl, slider, legend);

  function updateStatus() {
    const bonded = progress >= 0.985;
    const tag = bonded ? mode.tag : 'ORBITALS APPROACH';
    const col = bonded ? mode.tagColor : '#8c8376';
    tagEl.textContent = tag;
    tagEl.style.cssText = `display:inline-block;padding:1px 6px;background:${col}22;color:${col};border:1px solid ${col}44;font-size:var(--fs-label);font-weight:700;border-radius:0;`;
    distEl.textContent = `${Math.round(sepOf() * PM_PER_UNIT)} pm`;
    if (!scrubbing || document.activeElement !== slider) slider.value = String(Math.round(progress * 1000));
  }
  updateStatus();

  wrap.insertBefore(status, view);
  wrap.insertBefore(bar, status);

  if (still) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 240;
    canvas.style.cssText = 'width:100%;height:100%;display:block;';
    view.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const lobe = (x, y, ang, len, wid, fill) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.25, -wid, len * 0.85, -wid, len, 0);
      ctx.bezierCurveTo(len * 0.85, wid, len * 0.25, wid, 0, 0);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();
    };
    const draw = () => {
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, 640, 240);
      const cy = 120;
      const xs = [[170, 470], [262, 378]];
      xs.forEach(([ax, bx], k) => {
        const off = k === 0 ? 0 : 0;
        if (mode.mode === 0 || mode.mode === 2) {
          lobe(ax, cy + off, 0, 90, 34, 'rgba(229,155,36,0.5)');
          lobe(bx, cy + off, Math.PI, 90, 34, 'rgba(229,155,36,0.5)');
        }
        if (mode.mode === 1 || mode.mode === 2) {
          for (const x of [ax, bx]) {
            lobe(x, cy, -Math.PI / 2, 80, 28, 'rgba(229,155,36,0.4)');
            lobe(x, cy, Math.PI / 2, 80, 28, 'rgba(26,153,224,0.4)');
          }
        }
        ctx.fillStyle = '#dcd6cc';
        for (const x of [ax, bx]) { ctx.beginPath(); ctx.arc(x, cy, 5, 0, Math.PI * 2); ctx.fill(); }
      });
    };
    draw();
    syncScene = draw;
    return () => { bar.remove(); status.remove(); canvas.remove(); };
  }

  let ay = 0.55;
  let ax = 0.32;
  let drag = null;
  const onDown = e => { drag = { x: e.clientX, y: e.clientY }; try { view.setPointerCapture(e.pointerId); } catch (err) { /* no capture */ } };
  const onMove = e => {
    if (!drag) return;
    ay += (e.clientX - drag.x) * 0.01;
    ax = Math.max(-1.2, Math.min(1.2, ax + (e.clientY - drag.y) * 0.01));
    drag = { x: e.clientX, y: e.clientY };
  };
  const onUp = () => { drag = null; };
  view.addEventListener('pointerdown', onDown);
  view.addEventListener('pointermove', onMove);
  view.addEventListener('pointerup', onUp);
  view.addEventListener('pointercancel', onUp);

  const init3D = () => {
    if (disposed) return;
    const renderer = createRendererNow({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const getW = () => Math.max(240, view.clientWidth || 320);
    const getH = () => Math.max(200, view.clientHeight || 220);
    renderer.setSize(getW(), getH());
    view.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, getW() / getH(), 0.1, 100);
    camera.position.set(0, 0.6, 10.5);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xdcd6cc, 0x161519, 1.0));
    const sun = new THREE.DirectionalLight(0xfff0d4, 1.25);
    sun.position.set(3, 5, 4);
    scene.add(sun);

    const root = new THREE.Group();
    scene.add(root);

    const nucGeo = new THREE.SphereGeometry(0.16, 20, 14);
    const nucMat = new THREE.MeshStandardMaterial({ color: 0x2a2825, roughness: 0.4, metalness: 0.5, emissive: 0x4a463f, emissiveIntensity: 0.35 });
    const nucA = new THREE.Mesh(nucGeo, nucMat);
    const nucB = new THREE.Mesh(nucGeo, nucMat);
    const tagA = labelSprite('C', '#dcd6cc');
    const tagB = labelSprite('C', '#dcd6cc');
    tagA.position.set(0, -0.42, 0);
    tagB.position.set(0, -0.42, 0);
    nucA.add(tagA);
    nucB.add(tagB);
    root.add(nucA, nucB);

    const axisGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0)]);
    const axisMat = new THREE.LineBasicMaterial({ color: 0x6a6358, transparent: true, opacity: 0.55 });
    const axisLine = new THREE.Line(axisGeo, axisMat);
    root.add(axisLine);

    const uniforms = {
      uCam: uniform(new THREE.Vector3()),
      uBox: uniform(new THREE.Vector3(...BOX)),
      uH: uniform(SEP_FAR / 2),
      uMode: uniform(mode.mode),
      uSoft: uniform(1.0)
    };
    const volMat = volumeMaterial(uniforms);
    const volGeo = new THREE.BoxGeometry(BOX[0] * 2, BOX[1] * 2, BOX[2] * 2);
    const volume = new THREE.Mesh(volGeo, volMat);
    volume.renderOrder = 2;
    root.add(volume);

    const local = new THREE.Vector3();
    const apply = () => {
      const sep = sepOf();
      const h = sep / 2;
      uniforms.uH.value = h;
      uniforms.uMode.value = mode.mode;
      // the clouds are crisp while the atoms are apart and soften as they merge
      uniforms.uSoft.value = 1.25 - 0.35 * smooth(progress);
      nucA.position.set(-h, 0, 0);
      nucB.position.set(h, 0, 0);
      axisLine.scale.set(h, 1, 1);
      root.rotation.set(ax, ay, 0);
      root.updateMatrixWorld(true);
      local.copy(camera.position);
      volume.worldToLocal(local);
      uniforms.uCam.value.copy(local);
    };
    syncScene = apply;

    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      renderer.setSize(getW(), getH());
      camera.aspect = getW() / getH();
      camera.updateProjectionMatrix();
    }) : { observe() {}, disconnect() {} };
    ro.observe(view);

    let last = performance.now();
    const frame = now => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!scrubbing && progress < 1) {
        if (hold > 0) hold -= dt;
        else progress = Math.min(1, progress + dt / 5.5);
        updateStatus();
      }
      apply();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    frame(performance.now());

    teardown = () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      view.removeEventListener('pointerdown', onDown);
      view.removeEventListener('pointermove', onMove);
      view.removeEventListener('pointerup', onUp);
      view.removeEventListener('pointercancel', onUp);
      renderer.dispose();
      renderer.domElement.remove();
      nucGeo.dispose();
      nucMat.dispose();
      axisGeo.dispose();
      axisMat.dispose();
      volGeo.dispose();
      volMat.dispose();
      for (const sp of [tagA, tagB]) { sp.material.map.dispose(); sp.material.dispose(); }
    };
  };

  init3D();

  return () => {
    disposed = true;
    try { teardown(); } catch (err) { /* gone */ }
    bar.remove();
    status.remove();
  };
}

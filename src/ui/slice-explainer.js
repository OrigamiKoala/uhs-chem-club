/**
 * slice-explainer.js — Interactive 3D explainer for orbital slicing and nodal planes.
 *
 * Demonstrates why an electron orbital's slice is empty along a nodal plane.
 * Provides free 3D rotation, real-time slice plane toggling, plane selection,
 * and live electron count in the slice.
 */

import { showModal, closeModal } from './modal.js';
import { sampleOrbital } from '../learn/engine/orbitals.js';
import { session } from '../session.js';
import { soundscape } from '../audio/soundscape.js';

const SLICE_HALF = 1.0;
const TOTAL_DOTS = 260;

/**
 * Mount the interactive 3D slice explainer inside an element.
 * @param {HTMLElement} mountEl
 * @returns {{ dispose: Function }}
 */
export function mountSliceExplainer(mountEl) {
  const points = sampleOrbital('2pz', TOTAL_DOTS, 1);

  let sliceOn = true;
  let planeMode = 'nodal'; // 'nodal' (z=0), 'lobes' (x=0), or 'free'
  let yaw = 0;
  let pitch = 0;
  let drag = null;
  let disposed = false;
  let rafId = 0;
  let animProgress = 0;

  const container = document.createElement('div');
  container.className = 'slice-explainer-view';
  container.style.cssText = 'position:relative;width:100%;background:#0d0c0a;border:1px solid var(--plate-400);border-radius:0;overflow:hidden;';

  // 3D Canvas wrapper
  const canvasWrap = document.createElement('div');
  canvasWrap.style.cssText = 'width:100%;height:220px;position:relative;cursor:grab;touch-action:none;';

  container.appendChild(canvasWrap);
  mountEl.appendChild(container);

  const updateStatus = () => {};

  // Drag interaction
  const onDown = e => {
    drag = { x: e.clientX, y: e.clientY };
    canvasWrap.style.cursor = 'grabbing';
    try { canvasWrap.setPointerCapture(e.pointerId); } catch (err) {}
  };
  const onMove = e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    yaw += dx * 0.015;
    pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch + dy * 0.015));
    planeMode = 'free';
    drag = { x: e.clientX, y: e.clientY };
  };
  const onUp = () => {
    drag = null;
    canvasWrap.style.cursor = 'grab';
  };

  canvasWrap.addEventListener('pointerdown', onDown);
  canvasWrap.addEventListener('pointermove', onMove);
  canvasWrap.addEventListener('pointerup', onUp);
  canvasWrap.addEventListener('pointercancel', onUp);

  // Three.js renderer
  let cleanupThree = () => {};
  const init3D = async () => {
    const [THREE, { createRendererNow }] = await Promise.all([import('three'), import('../three/gpu/renderer.js')]);
    if (disposed) return;

    const renderer = createRendererNow({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const w = canvasWrap.clientWidth || 320;
    const h = canvasWrap.clientHeight || 220;
    renderer.setSize(w, h);
    canvasWrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 0, 8.5);

    scene.add(new THREE.HemisphereLight(0xdcd6cc, 0x161519, 1.0));
    const sun = new THREE.DirectionalLight(0xfff0d4, 1.25);
    sun.position.set(5, 6, 8);
    scene.add(sun);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Central Nucleus
    const nucMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xd99423, emissive: 0xd99423, emissiveIntensity: 0.6, roughness: 0.3 })
    );
    rootGroup.add(nucMesh);

    // 2. Dots
    const dotGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const dotMatActive = new THREE.MeshStandardMaterial({ color: 0x78a142, emissive: 0x78a142, emissiveIntensity: 0.5, roughness: 0.4 });
    const dotMatGhost = new THREE.MeshBasicMaterial({ color: 0x48423a, transparent: true, opacity: 0.16 });

    const meshes = points.map(p => {
      // 2pz lobes are along z. Scale to visual units (~2.4 reach)
      const scale = 0.52;
      const x = p.x * scale;
      const y = p.y * scale;
      const z = p.z * scale;
      const m = new THREE.Mesh(dotGeo, dotMatActive);
      m.position.set(x, z, y); // align z up in Three space
      rootGroup.add(m);
      return { mesh: m, orig: { x, y, z } };
    });

    // 3. Slicing Plane visual
    const planeGeo = new THREE.PlaneGeometry(6.4, 6.4);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x78a142,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    const planeBorder = new THREE.LineSegments(
      new THREE.EdgesGeometry(planeGeo),
      new THREE.LineBasicMaterial({ color: 0x78a142, transparent: true, opacity: 0.85, linewidth: 2 })
    );
    planeMesh.add(planeBorder);
    planeMesh.rotation.x = Math.PI / 2; // xy plane (z=0)
    rootGroup.add(planeMesh);

    // 4. Subtle guide grid on slicing plane
    const gridHelper = new THREE.GridHelper(6.4, 12, 0x78a142, 0x332d26);
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.25;
    rootGroup.add(gridHelper);

    const frame = () => {
      if (disposed) return;
      animProgress += 0.02;

      rootGroup.rotation.y = yaw;
      rootGroup.rotation.x = pitch;

      // Slice check: depth along the slicing plane normal
      // When plane is at z=0, depth is z
      let dotsInSlice = 0;
      for (const item of meshes) {
        // Project to view coordinate or plane
        const pz = item.orig.z;
        const inSlice = Math.abs(pz) <= SLICE_HALF * 0.52;
        if (!sliceOn) {
          item.mesh.visible = true;
          item.mesh.material = dotMatActive;
          dotsInSlice++;
        } else if (inSlice) {
          item.mesh.visible = true;
          item.mesh.material = dotMatActive;
          dotsInSlice++;
        } else {
          item.mesh.visible = true;
          item.mesh.material = dotMatGhost;
        }
      }

      const isEmpty = dotsInSlice <= 5;
      const color = isEmpty ? 0x78a142 : 0xe59b24;
      planeMat.color.set(color);
      planeBorder.material.color.set(color);
      gridHelper.visible = sliceOn;
      planeMesh.visible = sliceOn;

      updateStatus(dotsInSlice);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    cleanupThree = () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
      canvasWrap.innerHTML = '';
    };
  };

  init3D().catch(() => {
    // Canvas 2D fallback
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    canvas.style.cssText = 'width:100%;height:100%;';
    canvasWrap.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const render2D = () => {
      if (disposed) return;
      ctx.fillStyle = '#0d0c0a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const k = 32;

      // Draw slice slab
      if (sliceOn) {
        ctx.fillStyle = planeMode === 'nodal' ? 'rgba(74,222,128,0.1)' : 'rgba(229,155,36,0.1)';
        ctx.fillRect(40, cy - SLICE_HALF * k * 0.6, canvas.width - 80, SLICE_HALF * k * 1.2);
        ctx.strokeStyle = planeMode === 'nodal' ? '#78a142' : '#e59b24';
        ctx.strokeRect(40, cy - SLICE_HALF * k * 0.6, canvas.width - 80, SLICE_HALF * k * 1.2);
      }

      let inSliceCount = 0;
      for (const p of points) {
        const inSlice = Math.abs(p.z) <= SLICE_HALF;
        if (!sliceOn || inSlice) {
          ctx.fillStyle = inSlice ? '#78a142' : '#8c8376';
          ctx.fillRect(cx + p.x * k - 2, cy - p.y * k - 2, 4, 4);
          if (inSlice) inSliceCount++;
        }
      }
      updateStatus(inSliceCount);
      rafId = requestAnimationFrame(render2D);
    };
    rafId = requestAnimationFrame(render2D);
    cleanupThree = () => cancelAnimationFrame(rafId);
  });

  return {
    dispose() {
      disposed = true;
      cleanupThree();
      container.remove();
    }
  };
}

/**
 * Open the interactive 3D slice explainer modal.
 */
export function showSliceExplainerModal() {
  let explainer = null;

  const html = `
    <div class="lq-slice-explainer-modal" style="max-width:520px;margin:auto;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;border-bottom:1px solid var(--plate-300);padding-bottom:6px;">
        <div>
          <span class="eyebrow lit" style="color:#e59b24;font-size:var(--fs-label);letter-spacing:1px;font-weight:700;">ORBITAL SLICING</span>
          <h3 style="margin:2px 0 0;font-size:var(--fs-lead);color:#dcd6cc;font-weight:700;">Cross-Sectional Slicing</h3>
        </div>
        <button type="button" class="btn-secondary quest-btn-sm" data-close-modal="true" style="padding:3px 8px;">✕</button>
      </div>

      <div id="slice-explainer-mount" style="margin-bottom:10px;"></div>

      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn-primary" data-close-modal="true">Back to Bench</button>
      </div>
    </div>
  `;

  showModal(html, {
    dismissible: true,
    onClose: () => explainer?.dispose()
  });

  const mountEl = document.getElementById('slice-explainer-mount');
  if (mountEl) {
    explainer = mountSliceExplainer(mountEl);
  }

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(() => explainer?.dispose()));
  });
}

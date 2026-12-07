/**
 * tutorial.js — Stage 0 controls demonstration for The Charge Gardens.
 *
 * Shows a looping animation of the two chamber controls with a large pointer
 * and mouse-button indicator:
 *   1. "Left click and drag to draw an arrow"
 *   2. "Right click and drag to rotate"
 *
 * On T2–T4 this drives the real 3D QuestViewer (`stage1_pair`, live curved
 * arrow drawing, live camera orbit). On T1 it renders a matching 2D SVG scene.
 */

import * as THREE from 'three';

const SOURCE_POS = new THREE.Vector3(-1.4, 0.2, 0.0);
const TARGET_POS = new THREE.Vector3(1.8, 0.0, 0.0);

const PHASE1_TEXT = 'Left click and drag to draw an arrow';
const PHASE2_TEXT = 'Right click and drag to rotate';

const LOOP_SECONDS = 9.0;

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function projectToScreen(vec3, camera, width, height) {
  const v = vec3.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * width,
    y: (-v.y * 0.5 + 0.5) * height
  };
}

/**
 * Mount the Stage 0 controls animation into `host`.
 *
 * @param {HTMLElement} host - Overlay container inside `.quest-hud-overlay`
 * @param {import('./viewer.js').QuestViewer | null} viewer - Live 3D viewer, or null on Tier 1
 * @param {{ onContinue?: () => void }} opts
 * @returns {{ dispose: () => void }}
 */
export function mountStage0Tutorial(host, viewer, { onContinue } = {}) {
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false;

  host.innerHTML = `
    <div class="stage0-overlay" id="stage0-overlay">
      ${!viewer ? `
        <svg class="stage0-fallback-svg" id="stage0-fallback-svg" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <g id="stage0-mol-group">
            <circle cx="255" cy="210" r="56" fill="rgba(210, 72, 72, 0.28)" stroke="rgba(232, 108, 108, 0.7)" stroke-width="2" />
            <circle cx="255" cy="210" r="22" fill="#b45676" />
            <circle cx="215" cy="166" r="14" fill="#d9c6a5" />
            <line x1="255" y1="210" x2="215" y2="166" stroke="#8a96a8" stroke-width="6" stroke-linecap="round" />

            <circle cx="545" cy="210" r="64" fill="rgba(76, 152, 224, 0.28)" stroke="rgba(104, 180, 245, 0.7)" stroke-width="2" />
            <circle cx="545" cy="210" r="22" fill="#3a6b99" />
            <circle cx="545" cy="150" r="13" fill="#c8ddf0" />
            <circle cx="595" cy="238" r="13" fill="#c8ddf0" />
            <circle cx="495" cy="238" r="13" fill="#c8ddf0" />
            <line x1="545" y1="210" x2="545" y2="150" stroke="#8a96a8" stroke-width="5" />
            <line x1="545" y1="210" x2="595" y2="238" stroke="#8a96a8" stroke-width="5" />
            <line x1="545" y1="210" x2="495" y2="238" stroke="#8a96a8" stroke-width="5" />
          </g>
          <path id="stage0-fallback-arrow" d="" fill="none" stroke="#ffd166" stroke-width="6" stroke-linecap="round" opacity="0" />
          <polygon id="stage0-fallback-head" points="0,-9 16,0 0,9" fill="#ffd166" opacity="0" />
        </svg>
      ` : ''}

      <div class="stage0-pointer" id="stage0-pointer" aria-hidden="true">
        <div class="stage0-ripple" id="stage0-ripple"></div>
        <svg class="stage0-cursor-svg" width="56" height="56" viewBox="0 0 56 56" fill="none">
          <path
            d="M10 6L10 44L20 34L27 48L33 45L26 31L40 31L10 6Z"
            fill="#f4f1ea"
            stroke="#0b0d12"
            stroke-width="3.2"
            stroke-linejoin="round"
          />
        </svg>
        <svg class="stage0-mouse-svg" width="38" height="52" viewBox="0 0 38 52" fill="none">
          <rect x="3" y="3" width="32" height="46" rx="15" fill="#181c24" stroke="#d8d2c5" stroke-width="2.4" />
          <path id="stage0-mouse-left" d="M4.2 18C4.2 10.3 10.4 4.2 18 4.2H18.4V22H4.2V18Z" fill="#2a303c" />
          <path id="stage0-mouse-right" d="M19.6 4.2H20C27.6 4.2 33.8 10.3 33.8 18V22H19.6V4.2Z" fill="#2a303c" />
          <line x1="19" y1="4" x2="19" y2="22" stroke="#d8d2c5" stroke-width="2" />
          <line x1="4" y1="22" x2="34" y2="22" stroke="#d8d2c5" stroke-width="2" />
          <rect x="17" y="10" width="4" height="8" rx="2" fill="#d8d2c5" />
        </svg>
      </div>

      <div class="stage0-bar">
        <div class="stage0-caption" id="stage0-caption" aria-live="polite">${PHASE1_TEXT}</div>
        <button type="button" id="stage0-continue-btn" class="btn-primary stage0-start-btn">Start</button>
      </div>
    </div>
  `;

  const overlay = host.querySelector('#stage0-overlay');
  const pointerEl = host.querySelector('#stage0-pointer');
  const rippleEl = host.querySelector('#stage0-ripple');
  const mouseLeft = host.querySelector('#stage0-mouse-left');
  const mouseRight = host.querySelector('#stage0-mouse-right');
  const captionEl = host.querySelector('#stage0-caption');
  const continueBtn = host.querySelector('#stage0-continue-btn');

  // Fallback SVG elements (T1 only)
  const molGroup = host.querySelector('#stage0-mol-group');
  const fallbackArrow = host.querySelector('#stage0-fallback-arrow');
  const fallbackHead = host.querySelector('#stage0-fallback-head');

  continueBtn?.addEventListener('click', () => {
    if (typeof onContinue === 'function') onContinue();
  });

  // Base camera spherical coordinates on 3D viewer
  let baseTheta = 0;
  let basePhi = Math.acos(1.2 / Math.hypot(0, 1.2, 5.5));
  let baseRadius = Math.hypot(0, 1.2, 5.5);

  if (viewer) {
    viewer.setMode('draw');
    viewer.loadStage({
      moleculeId: 'stage1_pair',
      camera: { pos: [0, 1.2, 5.5] }
    }, 'arrow', null);
    viewer.activeInteraction = null;
    if (viewer.controls) {
      viewer.controls.enabled = false;
      baseTheta = 0;
      basePhi = Math.acos(1.2 / baseRadius);
      viewer.controls.theta = baseTheta;
      viewer.controls.targetTheta = baseTheta;
      viewer.controls.phi = basePhi;
      viewer.controls.targetPhi = basePhi;
      viewer.controls.radius = baseRadius;
      viewer.controls.targetRadius = baseRadius;
      viewer.controls.update();
    }
  }

  let rafId = null;
  let disposed = false;
  let startTime = performance.now();
  let arrowStarted = false;
  let arrowFinished = false;
  let lastCaption = PHASE1_TEXT;
  const tmpVec = new THREE.Vector3();

  function setButtonState(which) {
    const ACTIVE = '#f0a830';
    const IDLE = '#2a303c';
    if (mouseLeft) mouseLeft.setAttribute('fill', which === 'left' ? ACTIVE : IDLE);
    if (mouseRight) mouseRight.setAttribute('fill', which === 'right' ? ACTIVE : IDLE);
    if (rippleEl) {
      rippleEl.classList.toggle('pressed', which === 'left' || which === 'right');
      rippleEl.classList.toggle('rotate-mode', which === 'right');
    }
    if (pointerEl) {
      pointerEl.classList.toggle('dragging', which === 'left' || which === 'right');
    }
  }

  function setCaption(text) {
    if (text === lastCaption) return;
    lastCaption = text;
    if (captionEl) captionEl.textContent = text;
  }

  function positionPointer(x, y) {
    if (!pointerEl) return;
    pointerEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }

  function updateFallbackArrow(p) {
    if (!fallbackArrow || !fallbackHead) return;
    if (p <= 0) {
      fallbackArrow.setAttribute('opacity', '0');
      fallbackHead.setAttribute('opacity', '0');
      return;
    }
    const sx = 255, sy = 210;
    const ex = 545, ey = 210;
    const cx = 400, cy = 120;
    // Quadratic Bezier point at t = p
    const inv = 1 - p;
    const px = inv * inv * sx + 2 * inv * p * cx + p * p * ex;
    const py = inv * inv * sy + 2 * inv * p * cy + p * p * ey;
    // Sub-bezier control point for [0..p]
    const subCx = lerp(sx, cx, p);
    const subCy = lerp(sy, cy, p);
    fallbackArrow.setAttribute('d', `M ${sx} ${sy} Q ${subCx.toFixed(1)} ${subCy.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`);
    fallbackArrow.setAttribute('opacity', '1');

    // Tangent angle at t = p
    const tx = 2 * inv * (cx - sx) + 2 * p * (ex - cx);
    const ty = 2 * inv * (cy - sy) + 2 * p * (ey - cy);
    const deg = (Math.atan2(ty, tx) * 180) / Math.PI;
    fallbackHead.setAttribute('transform', `translate(${px.toFixed(1)}, ${py.toFixed(1)}) rotate(${deg.toFixed(1)})`);
    fallbackHead.setAttribute('opacity', '1');
  }

  function tick(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const rect = overlay?.getBoundingClientRect();
    const W = rect?.width || window.innerWidth;
    const H = rect?.height || window.innerHeight;

    const elapsed = (now - startTime) / 1000;
    const t = reducedMotion
      ? (Math.floor(elapsed / 3.5) % 2 === 0 ? 2.8 : 6.6)
      : (elapsed % LOOP_SECONDS);

    // Compute anchor screen positions (from live 3D camera or 2D fallback proportions)
    let srcPt, dstPt;
    if (viewer) {
      viewer.camera.updateMatrixWorld();
      srcPt = projectToScreen(SOURCE_POS, viewer.camera, W, H);
      dstPt = projectToScreen(TARGET_POS, viewer.camera, W, H);
    } else {
      srcPt = { x: W * 0.34, y: H * 0.48 };
      dstPt = { x: W * 0.66, y: H * 0.48 };
    }

    if (t < 4.4) {
      // ---- PHASE 1: Left click and drag to draw an arrow ----
      setCaption(PHASE1_TEXT);

      if (viewer?.controls) {
        viewer.controls.targetTheta = baseTheta;
        viewer.controls.targetPhi = basePhi;
      }
      if (molGroup) {
        molGroup.setAttribute('transform', '');
      }

      if (t < 0.6) {
        // Glide pointer onto the red giver
        if (arrowStarted || arrowFinished) {
          viewer?.arrowController?.clear();
          updateFallbackArrow(0);
          arrowStarted = false;
          arrowFinished = false;
        }
        const p = easeInOutCubic(t / 0.6);
        setButtonState('none');
        positionPointer(lerp(srcPt.x - 90, srcPt.x, p), lerp(srcPt.y + 80, srcPt.y, p));
      } else if (t < 0.9) {
        // Press left mouse button on the red giver
        setButtonState('left');
        positionPointer(srcPt.x, srcPt.y);
        if (!arrowStarted) {
          arrowStarted = true;
          viewer?.arrowController?.startFromPosition(SOURCE_POS);
        }
      } else if (t < 2.7) {
        // Drag smoothly from red giver to blue receiver along a gentle arc
        const p = easeInOutCubic((t - 0.9) / 1.8);
        setButtonState('left');
        if (viewer) {
          tmpVec.lerpVectors(SOURCE_POS, TARGET_POS, p);
          tmpVec.y += Math.sin(p * Math.PI) * 0.45;
          viewer.arrowController.updateDrag(tmpVec);
          const curPt = projectToScreen(tmpVec, viewer.camera, W, H);
          positionPointer(curPt.x, curPt.y);
        } else {
          updateFallbackArrow(p);
          const x = lerp(srcPt.x, dstPt.x, p);
          const y = lerp(srcPt.y, dstPt.y, p) - Math.sin(p * Math.PI) * 48;
          positionPointer(x, y);
        }
      } else if (t < 4.1) {
        // Finish arrow and hold so the completed arrow is clearly visible
        if (!arrowFinished) {
          arrowFinished = true;
          viewer?.arrowController?.finishAtPosition(SOURCE_POS, TARGET_POS);
          updateFallbackArrow(1);
        }
        setButtonState('none');
        const holdP = Math.min(1, (t - 2.7) / 0.4);
        positionPointer(lerp(dstPt.x, dstPt.x + 28, holdP), lerp(dstPt.y, dstPt.y + 24, holdP));
      } else {
        // Clear arrow before Phase 2
        if (arrowStarted || arrowFinished) {
          viewer?.arrowController?.clear();
          updateFallbackArrow(0);
          arrowStarted = false;
          arrowFinished = false;
        }
        setButtonState('none');
        positionPointer(dstPt.x + 28, dstPt.y + 24);
      }
    } else {
      // ---- PHASE 2: Right click and drag to rotate ----
      setCaption(PHASE2_TEXT);
      if (arrowStarted || arrowFinished) {
        viewer?.arrowController?.clear();
        updateFallbackArrow(0);
        arrowStarted = false;
        arrowFinished = false;
      }

      const rotStartX = W * 0.64;
      const rotEndX = W * 0.36;
      const rotStartY = H * 0.50;
      const rotEndY = H * 0.44;

      if (t < 5.0) {
        // Move pointer to starting drag spot
        const p = easeInOutCubic((t - 4.4) / 0.6);
        setButtonState('none');
        positionPointer(lerp(dstPt.x + 28, rotStartX, p), lerp(dstPt.y + 24, rotStartY, p));
      } else if (t < 5.3) {
        // Press right mouse button
        setButtonState('right');
        positionPointer(rotStartX, rotStartY);
      } else if (t < 7.5) {
        // Right-drag across screen while orbiting the 3D scene
        const p = easeInOutCubic((t - 5.3) / 2.2);
        setButtonState('right');
        positionPointer(lerp(rotStartX, rotEndX, p), lerp(rotStartY, rotEndY, p));
        if (viewer?.controls) {
          viewer.controls.targetTheta = baseTheta + p * 1.25;
          viewer.controls.targetPhi = basePhi - Math.sin(p * Math.PI) * 0.22;
        } else if (molGroup) {
          const sx = Math.cos(p * 1.15);
          const dx = 400 * (1 - sx);
          molGroup.setAttribute('transform', `translate(${dx.toFixed(1)}, 0) scale(${sx.toFixed(3)}, 1)`);
        }
      } else if (t < 8.0) {
        // Release right button briefly at rotated view
        setButtonState('none');
        positionPointer(rotEndX, rotEndY);
      } else {
        // Smoothly reset camera back to starting angle for the next loop
        const p = easeInOutCubic((t - 8.0) / 1.0);
        setButtonState('none');
        positionPointer(lerp(rotEndX, srcPt.x - 90, p), lerp(rotEndY, srcPt.y + 80, p));
        if (viewer?.controls) {
          viewer.controls.targetTheta = lerp(baseTheta + 1.25, baseTheta, p);
          viewer.controls.targetPhi = basePhi;
        } else if (molGroup) {
          const sx = lerp(Math.cos(1.15), 1, p);
          const dx = 400 * (1 - sx);
          molGroup.setAttribute('transform', `translate(${dx.toFixed(1)}, 0) scale(${sx.toFixed(3)}, 1)`);
        }
      }
    }
  }

  rafId = requestAnimationFrame(tick);

  return {
    dispose() {
      disposed = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (viewer) {
        viewer.arrowController?.clear();
        if (viewer.controls) {
          viewer.controls.enabled = true;
        }
      }
      host.innerHTML = '';
    }
  };
}

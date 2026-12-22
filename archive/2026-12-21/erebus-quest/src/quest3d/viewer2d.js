/**
 * viewer2d.js — Non-WebGL 2D Canvas Charge Gardens containment chamber.
 *
 * Implements the same public API and grading payload contract as QuestViewer
 * (`viewer.js`) using pure Canvas 2D projection of MOLECULE_DATA, so 3D Off
 * (Tier 1) plays with live molecules, electrostatic charge clouds, curved
 * arrow drawing, orbit rotation, and reaction animations — no dropdowns.
 */

import { MOLECULE_DATA, CPK_COLORS } from './molecule.js';
import { ANCHOR_DEFINITIONS } from './anchors.js';

const PHONE_QUERY = '(max-width: 760px), (pointer: coarse) and (max-height: 500px)';
const OBSTRUCTIONS = '.hud, .quest-hud-top, .stage-prompt-card:not(.hidden), .stage-dock-bar:not(.hidden)';
const REFERENCE_ASPECT = 1.65;
const FOV_DEG = 50;
const FOV_RAD = (FOV_DEG * Math.PI) / 180;
const PARTIAL_OPACITY = 0.4;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t);
}

function vSub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function vAdd(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function vScale(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}

function vDot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function vCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

function vLen(a) {
  return Math.hypot(a[0], a[1], a[2]);
}

function vNorm(a) {
  const l = vLen(a);
  return l > 1e-8 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1];
}

/** Rodrigues' rotation of vector v around unit axis k by angle rad. */
function rotateAroundAxis(v, k, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const kxv = vCross(k, v);
  const kdv = vDot(k, v);
  return [
    v[0] * c + kxv[0] * s + k[0] * kdv * (1 - c),
    v[1] * c + kxv[1] * s + k[1] * kdv * (1 - c),
    v[2] * c + kxv[2] * s + k[2] * kdv * (1 - c)
  ];
}

/** Convert 0xRRGGBB hex integer to [r, g, b] 0..255. */
function hexToRgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function rgbStr(r, g, b, a = 1) {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
}

/**
 * Electrostatic potential colormap matching DensityIsosurface (isosurface.js).
 * t: -1 (least dense / positive / blue) to +1 (most dense / negative / red).
 */
function sampleColormapRgb(t) {
  const u = clamp((t + 1) / 2, 0, 1);
  if (u < 0.25) {
    const k = u / 0.25;
    return [0, lerp(90, 192, k), 255];
  }
  if (u < 0.5) {
    const k = (u - 0.25) / 0.25;
    return [lerp(0, 14, k), lerp(192, 224, k), lerp(255, 122, k)];
  }
  if (u < 0.75) {
    const k = (u - 0.5) / 0.25;
    return [lerp(14, 255, k), lerp(224, 192, k), lerp(122, 14, k)];
  }
  const k = (u - 0.75) / 0.25;
  return [255, lerp(192, 24, k), lerp(14, 62, k)];
}

/** Compute electrostatic potential at a 3D point from the molecule's regions. */
function samplePotential(pos, regions) {
  let potential = 0;
  for (const reg of regions) {
    const dx = pos[0] - reg.pos[0];
    const dy = pos[1] - reg.pos[1];
    const dz = pos[2] - reg.pos[2];
    const distSq = dx * dx + dy * dy + dz * dz;
    const sign = reg.type === 'red' ? 1.0 : -1.0;
    const weight = reg.intensity === 'extreme' ? 1.5 : (reg.intensity === 'moderate' ? 0.85 : 0.5);
    potential += (sign * weight) / (distSq + 0.42);
  }
  return Math.tanh(potential * 1.35);
}

/** Distance from point (px, py) to quadratic Bezier curve (p0, p1, p2). */
function distToQuadBezier(px, py, p0, p1, p2) {
  let minD = Infinity;
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const x = inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x;
    const y = inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y;
    const d = Math.hypot(px - x, py - y);
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Compute quadratic Bezier control point for a curved arrow between two screen points.
 * Arches upward slightly so arrows bow cleanly over the molecules.
 */
function arrowControlPoint(p0, p2) {
  const mx = (p0.x + p2.x) * 0.5;
  const my = (p0.y + p2.y) * 0.5;
  const dx = p2.x - p0.x;
  const dy = p2.y - p0.y;
  const dist = Math.hypot(dx, dy);
  const arch = clamp(dist * 0.28, 22, 110);
  // Perpendicular vector biased upward (-Y in screen space)
  let nx = -dy / (dist || 1);
  let ny = dx / (dist || 1);
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  // Blend perpendicular normal with straight up so near-vertical arrows still arch cleanly
  const bx = nx * 0.55;
  const by = ny * 0.55 - 0.45;
  const bl = Math.hypot(bx, by) || 1;
  return {
    x: mx + (bx / bl) * arch,
    y: my + (by / bl) * arch
  };
}

export class QuestViewer2D {
  constructor(mountParent = document.body) {
    this.mountParent = mountParent || document.body;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'quest-2d-canvas';
    this.canvas.setAttribute('aria-label', 'Molecular containment chamber');
    this.mountParent.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    // Orbit camera state
    this.theta = 0;
    this.phi = Math.acos(1.2 / Math.hypot(0, 1.2, 5.5));
    this.radius = Math.hypot(0, 1.2, 5.5);
    this.targetTheta = this.theta;
    this.targetPhi = this.phi;
    this.targetRadius = this.radius;

    // Viewport framing (accounts for HUD / open card on phones & narrow panes)
    this.viewCenterX = 0;
    this.viewCenterY = 0;
    this.viewFocal = 400;
    this.shudderOffsetX = 0;

    // Stage & molecule state
    this.moleculeKey = null;
    this.atoms = [];
    this.bonds = [];
    this.newBonds = [];
    this.regions = [];
    this.anchors = [];
    this.showDensity = true;

    // Interaction state
    this.isMultiArrow = false;
    this.maxArrows = 1;
    this.onPayloadChange = null;
    this.onLimitReached = null;
    this.completedArrows = []; // { from, to, startWorld, endWorld, order }
    this.draftArrow = null;    // { startWorld, endWorld, startAnchor }
    this.flashErrorUntil = 0;

    // Pointer tracking
    this.activeTouches = new Map();
    this.dragMode = null; // 'arrow' | 'orbit' | null
    this.dragPointerId = null;
    this.dragStartScreen = { x: 0, y: 0 };
    this.lastOrbitPos = { x: 0, y: 0 };
    this.lastPinchDist = null;
    this.hoveredHit = null;

    // Animation loop
    this.disposed = false;
    this.rafId = null;
    this.reactionRafId = null;
    this.shudderTimer = null;
    this.lastFitTime = 0;

    this._bindEvents();
    this._resize();
    this._startLoop();
  }

  _bindEvents() {
    this._onResize = () => this._resize();
    this._onContextMenu = (e) => e.preventDefault();
    this._onPointerDown = (e) => this._handlePointerDown(e);
    this._onPointerMove = (e) => this._handlePointerMove(e);
    this._onPointerUp = (e) => this._handlePointerUp(e);
    this._onPointerCancel = (e) => this._handlePointerCancel(e);
    this._onWheel = (e) => this._handleWheel(e);

    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('contextmenu', this._onContextMenu);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerCancel);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
  }

  _resize() {
    if (this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w !== this.width || h !== this.height || dpr !== this.dpr) {
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this._updateViewportFraming();
  }

  _updateViewportFraming() {
    const W = this.width || window.innerWidth || 800;
    const H = this.height || window.innerHeight || 600;
    const phone = typeof window !== 'undefined' && window.matchMedia?.(PHONE_QUERY)?.matches;

    let l = 0, t = 0, r = W, b = H;
    if (phone && typeof document !== 'undefined') {
      const cRect = this.canvas.getBoundingClientRect();
      for (const el of document.querySelectorAll(OBSTRUCTIONS)) {
        const box = el.getBoundingClientRect();
        if (box.width < 1 || box.height < 1) continue;
        const top = box.top - cRect.top;
        const bottom = box.bottom - cRect.top;
        const left = box.left - cRect.left;
        const right = box.right - cRect.left;
        const midY = (top + bottom) / 2;
        if (box.width > W * 0.6) {
          if (midY < H / 2) t = Math.max(t, bottom);
          else b = Math.min(b, top);
        } else if (left > W * 0.4) {
          r = Math.min(r, left);
        } else if (box.height > H * 0.4) {
          l = Math.max(l, right);
        } else if (midY < H / 2) {
          t = Math.max(t, bottom);
        }
      }
      if (r - l < 80 || b - t < 80) {
        l = 0; t = 0; r = W; b = H;
      }
    }

    const openW = Math.max(80, r - l);
    const openH = Math.max(80, b - t);
    const aspect = openW / openH;
    const zoom = Math.min(1, aspect / REFERENCE_ASPECT);

    this.viewCenterX = l + openW * 0.5;
    this.viewCenterY = t + openH * 0.5;
    this.viewFocal = ((openH * 0.5) / Math.tan(FOV_RAD * 0.5)) * zoom;
  }

  _getCameraBasis() {
    const sinP = Math.sin(this.phi);
    const cosP = Math.cos(this.phi);
    const sinT = Math.sin(this.theta);
    const cosT = Math.cos(this.theta);
    const eye = [
      this.radius * sinP * sinT,
      this.radius * cosP,
      this.radius * sinP * cosT
    ];
    const forward = vNorm([-eye[0], -eye[1], -eye[2]]);
    const right = vNorm(vCross(forward, [0, 1, 0]));
    const up = vCross(right, forward);
    return { eye, forward, right, up };
  }

  project(worldPos, basis = this._getCameraBasis()) {
    const rel = vSub(worldPos, basis.eye);
    const vx = vDot(rel, basis.right);
    const vy = vDot(rel, basis.up);
    const vz = vDot(rel, basis.forward);
    const safeZ = Math.max(0.25, vz);
    const scale = this.viewFocal / safeZ;
    return {
      x: this.viewCenterX + this.shudderOffsetX + vx * scale,
      y: this.viewCenterY - vy * scale,
      z: vz,
      scale
    };
  }

  unprojectToPlane(clientX, clientY, planeOrigin = [0, 0, 0]) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const basis = this._getCameraBasis();
    const depth = Math.max(0.5, vDot(vSub(planeOrigin, basis.eye), basis.forward));
    const vx = ((sx - (this.viewCenterX + this.shudderOffsetX)) / this.viewFocal) * depth;
    const vy = -((sy - this.viewCenterY) / this.viewFocal) * depth;
    return vAdd(
      basis.eye,
      vAdd(vScale(basis.right, vx), vAdd(vScale(basis.up, vy), vScale(basis.forward, depth)))
    );
  }

  _canvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  _pickAnchorAt(sx, sy, excludeId = null) {
    const basis = this._getCameraBasis();
    let best = null;
    let bestScore = Infinity;

    for (const a of this.anchors) {
      if (excludeId && a.id === excludeId) continue;
      const p = this.project(a.position, basis);
      const hitRadius = Math.max(38, 0.85 * p.scale);
      const d = Math.hypot(sx - p.x, sy - p.y);
      if (d <= hitRadius && d < bestScore) {
        bestScore = d;
        best = a;
      }
    }
    return best;
  }

  _pickArrowOrBadge(sx, sy) {
    const basis = this._getCameraBasis();

    // Check badges first in multi-arrow mode
    if (this.isMultiArrow) {
      for (let i = this.completedArrows.length - 1; i >= 0; i--) {
        const arr = this.completedArrows[i];
        const p0 = this.project(arr.startWorld, basis);
        const p2 = this.project(arr.endWorld, basis);
        const ctrl = arrowControlPoint(p0, p2);
        const midX = 0.25 * p0.x + 0.5 * ctrl.x + 0.25 * p2.x;
        const midY = 0.25 * p0.y + 0.5 * ctrl.y + 0.25 * p2.y;
        if (Math.hypot(sx - midX, sy - midY) <= 18) {
          return { type: 'badge', index: i };
        }
      }
    }

    // Check arrow curves
    for (let i = this.completedArrows.length - 1; i >= 0; i--) {
      const arr = this.completedArrows[i];
      const p0 = this.project(arr.startWorld, basis);
      const p2 = this.project(arr.endWorld, basis);
      const ctrl = arrowControlPoint(p0, p2);
      if (distToQuadBezier(sx, sy, p0, ctrl, p2) <= 16) {
        return { type: 'arrow', index: i };
      }
    }
    return null;
  }

  _handlePointerDown(e) {
    if (this.disposed) return;

    if (e.pointerType === 'touch') {
      this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeTouches.size >= 2) {
        // Switch to two-finger orbit / pinch
        this.draftArrow = null;
        this.dragMode = 'orbit';
        this.dragPointerId = null;
        const pts = Array.from(this.activeTouches.values());
        this.lastOrbitPos = {
          x: (pts[0].x + pts[1].x) * 0.5,
          y: (pts[0].y + pts[1].y) * 0.5
        };
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        return;
      }
    }

    // Right-click or Alt+left-click rotates the 3D molecule
    if (e.button === 2 || (e.button === 0 && e.altKey)) {
      this.dragMode = 'orbit';
      this.dragPointerId = e.pointerId;
      this.lastOrbitPos = { x: e.clientX, y: e.clientY };
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    if (e.button !== 0 && e.pointerType !== 'touch') return;

    const pt = this._canvasCoords(e);
    const picked = this._pickAnchorAt(pt.x, pt.y);
    const planeOrigin = picked ? picked.position : [0, 0, 0];
    const startWorld = this.unprojectToPlane(e.clientX, e.clientY, planeOrigin);

    this.dragMode = 'arrow';
    this.dragPointerId = e.pointerId;
    this.dragStartScreen = { x: e.clientX, y: e.clientY };
    this.draftArrow = {
      startWorld,
      endWorld: [...startWorld],
      startAnchor: picked
    };
  }

  _handlePointerMove(e) {
    if (this.disposed) return;

    if (e.pointerType === 'touch' && this.activeTouches.has(e.pointerId)) {
      this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeTouches.size >= 2 && this.dragMode === 'orbit') {
        const pts = Array.from(this.activeTouches.values());
        const cx = (pts[0].x + pts[1].x) * 0.5;
        const cy = (pts[0].y + pts[1].y) * 0.5;
        const dx = cx - this.lastOrbitPos.x;
        const dy = cy - this.lastOrbitPos.y;
        this.targetTheta -= dx * 0.008;
        this.targetPhi = clamp(this.targetPhi - dy * 0.008, 0.2, Math.PI - 0.2);
        this.lastOrbitPos = { x: cx, y: cy };

        const pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this.lastPinchDist && pinchDist > 10) {
          const factor = this.lastPinchDist / pinchDist;
          this.targetRadius = clamp(this.targetRadius * factor, 3.2, 12.0);
        }
        this.lastPinchDist = pinchDist;
        return;
      }
    }

    if (this.dragMode === 'orbit' && e.pointerId === this.dragPointerId) {
      const dx = e.clientX - this.lastOrbitPos.x;
      const dy = e.clientY - this.lastOrbitPos.y;
      this.targetTheta -= dx * 0.0075;
      this.targetPhi = clamp(this.targetPhi - dy * 0.0075, 0.2, Math.PI - 0.2);
      this.lastOrbitPos = { x: e.clientX, y: e.clientY };
      return;
    }

    if (this.dragMode === 'arrow' && e.pointerId === this.dragPointerId && this.draftArrow) {
      this.draftArrow.endWorld = this.unprojectToPlane(e.clientX, e.clientY, this.draftArrow.startWorld);
      return;
    }

    // Idle hover cursor feedback
    if (e.target === this.canvas) {
      const pt = this._canvasCoords(e);
      const hit = this._pickArrowOrBadge(pt.x, pt.y);
      this.hoveredHit = hit;
      this.canvas.style.cursor = hit ? 'pointer' : 'crosshair';
    }
  }

  _handlePointerUp(e) {
    if (this.disposed) return;

    if (e.pointerType === 'touch') {
      this.activeTouches.delete(e.pointerId);
      if (this.activeTouches.size < 2) {
        this.lastPinchDist = null;
        if (this.dragMode === 'orbit' && this.dragPointerId === null) {
          this.dragMode = null;
          return;
        }
      }
    }

    if (this.dragMode === 'orbit' && e.pointerId === this.dragPointerId) {
      this.dragMode = null;
      this.dragPointerId = null;
      this.canvas.style.cursor = 'crosshair';
      return;
    }

    if (this.dragMode !== 'arrow' || e.pointerId !== this.dragPointerId || !this.draftArrow) return;

    const draft = this.draftArrow;
    this.draftArrow = null;
    this.dragMode = null;
    this.dragPointerId = null;

    const dragDist = Math.hypot(
      e.clientX - this.dragStartScreen.x,
      e.clientY - this.dragStartScreen.y
    );

    const pt = this._canvasCoords(e);

    // Short click/tap: interact with badge or delete existing arrow
    if (dragDist < 8) {
      const hit = this._pickArrowOrBadge(pt.x, pt.y);
      if (hit) {
        if (hit.type === 'badge') {
          this._cycleArrowOrder(hit.index);
        } else if (hit.type === 'arrow') {
          this._removeArrow(hit.index);
        }
        this._emitPayload();
      }
      return;
    }

    // Complete arrow drag
    const endAnchor = this._pickAnchorAt(pt.x, pt.y, draft.startAnchor?.id || null);
    let startAnchor = draft.startAnchor;
    if (!startAnchor) {
      const rect = this.canvas.getBoundingClientRect();
      startAnchor = this._pickAnchorAt(
        this.dragStartScreen.x - rect.left,
        this.dragStartScreen.y - rect.top,
        endAnchor?.id || null
      );
    }

    const endPlane = endAnchor ? endAnchor.position : draft.startWorld;
    const endWorld = this.unprojectToPlane(e.clientX, e.clientY, endPlane);

    if (this.isMultiArrow) {
      if (this.completedArrows.length >= this.maxArrows) {
        if (this.onLimitReached) this.onLimitReached(this.maxArrows);
        return;
      }
      this.completedArrows.push({
        from: startAnchor?.id || null,
        to: endAnchor?.id || null,
        startWorld: startAnchor ? [...startAnchor.position] : [...draft.startWorld],
        endWorld: endAnchor ? [...endAnchor.position] : [...endWorld],
        order: this.completedArrows.length + 1
      });
    } else {
      this.completedArrows = [{
        from: startAnchor?.id || null,
        to: endAnchor?.id || null,
        startWorld: startAnchor ? [...startAnchor.position] : [...draft.startWorld],
        endWorld: endAnchor ? [...endAnchor.position] : [...endWorld],
        order: 1
      }];
    }

    this._emitPayload();
  }

  _handlePointerCancel(e) {
    if (e.pointerType === 'touch') {
      this.activeTouches.delete(e.pointerId);
    }
    if (e.pointerId === this.dragPointerId || this.activeTouches.size === 0) {
      this.draftArrow = null;
      this.dragMode = null;
      this.dragPointerId = null;
      this.lastPinchDist = null;
    }
  }

  _handleWheel(e) {
    e.preventDefault();
    this.targetRadius = clamp(this.targetRadius + e.deltaY * 0.004, 3.2, 12.0);
  }

  _cycleArrowOrder(index) {
    if (this.completedArrows.length <= 1) return;
    const count = this.completedArrows.length;
    const currOrder = this.completedArrows[index].order;
    const nextOrder = currOrder >= count ? 1 : currOrder + 1;
    const other = this.completedArrows.find(a => a.order === nextOrder);
    if (other) other.order = currOrder;
    this.completedArrows[index].order = nextOrder;
    this.completedArrows.sort((a, b) => a.order - b.order);
  }

  _removeArrow(index) {
    if (index < 0 || index >= this.completedArrows.length) return;
    this.completedArrows.splice(index, 1);
    this.completedArrows.forEach((a, i) => { a.order = i + 1; });
  }

  _emitPayload() {
    if (!this.onPayloadChange) return;
    if (this.isMultiArrow) {
      const sorted = [...this.completedArrows].sort((a, b) => a.order - b.order);
      this.onPayloadChange({
        arrows: sorted.map(a => ({
          from: a.from,
          to: a.to,
          startPos: [...a.startWorld],
          endPos: [...a.endWorld],
          order: a.order
        }))
      });
    } else {
      const a = this.completedArrows[0];
      if (!a) {
        this.onPayloadChange(null);
      } else {
        this.onPayloadChange({
          from: a.from,
          to: a.to,
          startPos: [...a.startWorld],
          endPos: [...a.endWorld]
        });
      }
    }
  }

  /* ----------------------------------------------------------------------- *
   * Public API (matches QuestViewer)
   * ----------------------------------------------------------------------- */

  setArrowLimitHandler(fn) {
    this.onLimitReached = fn;
  }

  setMode() {
    // Draw is always left-drag; orbit is right-drag / two-finger drag.
  }

  clear() {
    this.completedArrows = [];
    this.draftArrow = null;
    this._emitPayload();
  }

  loadStage(stageConfig = {}, kind = 'arrow', onPayloadChange = null) {
    this._cancelReaction();
    this.onPayloadChange = onPayloadChange;
    this.completedArrows = [];
    this.draftArrow = null;
    this.showDensity = true;

    let molId = stageConfig.moleculeId;
    if (!molId || (molId === 'h2o' && kind === 'arrow')) {
      molId = 'stage1_pair';
    }
    this.moleculeKey = molId;
    const data = MOLECULE_DATA[molId] || MOLECULE_DATA.stage1_pair;

    this.atoms = (data.atoms || []).map(a => ({
      element: a.element,
      pos: [...a.pos],
      startPos: [...a.pos],
      scale: a.scale || 0.45,
      color: CPK_COLORS[a.element] ?? 0x94a3b8
    }));

    this.bonds = (data.bonds || []).map(b => ({
      from: b.from,
      to: b.to,
      order: b.order || 1,
      opacity: 1.0,
      doubleOpen: 0 // 0 = full double, 1 = single
    }));
    this.newBonds = [];

    this.regions = (data.regions || []).map(r => ({
      id: r.id,
      pos: [...r.pos],
      type: r.type,
      intensity: r.intensity || 'extreme',
      scale: r.scale || 0.8,
      hindered: Boolean(r.hindered)
    }));

    const anchorIds = (stageConfig.anchors && stageConfig.anchors.length > 0)
      ? stageConfig.anchors
      : this.regions.map(r => r.id);

    this.anchors = [];
    for (const id of anchorIds) {
      const reg = this.regions.find(r => r.id === id);
      const def = ANCHOR_DEFINITIONS[id];
      if (!reg && !def) continue;
      this.anchors.push({
        id,
        position: [...(reg ? reg.pos : def.pos)],
        type: reg ? reg.type : (def?.type || 'blue'),
        hindered: reg ? Boolean(reg.hindered) : Boolean(def?.hindered)
      });
    }

    this.isMultiArrow = kind === 'multi_arrow' || Boolean(stageConfig.multiArrow);
    this.maxArrows = this.isMultiArrow ? (stageConfig.maxArrows || 3) : 1;

    // Camera framing
    const camPos = stageConfig.camera?.pos || [0, 1.2, 5.5];
    const r = Math.hypot(camPos[0], camPos[1], camPos[2]) || 5.5;
    this.radius = r;
    this.targetRadius = r;
    this.theta = Math.atan2(camPos[0], camPos[2]);
    this.targetTheta = this.theta;
    this.phi = Math.acos(clamp(camPos[1] / r, -1, 1));
    this.targetPhi = this.phi;

    this._resize();
  }

  playReaction(reactionConfig, onComplete) {
    const done = () => { if (onComplete) onComplete(); };
    this.showDensity = false;
    this.completedArrows = [];
    this.draftArrow = null;

    if (!reactionConfig) {
      done();
      return;
    }

    this._cancelReaction();

    try {
      if (Array.isArray(reactionConfig.steps) && reactionConfig.steps.length > 0) {
        let idx = 0;
        const next = () => {
          if (this.disposed) return;
          if (idx >= reactionConfig.steps.length) {
            done();
            return;
          }
          this._animateReactionStep(reactionConfig.steps[idx++], next);
        };
        next();
      } else {
        this._animateReactionStep(reactionConfig, done);
      }
    } catch (err) {
      console.warn('2D reaction animation failed:', err);
      done();
    }
  }

  _cancelReaction() {
    if (this.reactionRafId) {
      cancelAnimationFrame(this.reactionRafId);
      this.reactionRafId = null;
    }
  }

  _animateReactionStep(stepCfg, onComplete) {
    if (!stepCfg || this.disposed) {
      if (onComplete) onComplete();
      return;
    }

    for (const a of this.atoms) {
      a.startPos = [...a.pos];
    }

    const donorIdx = stepCfg.donorAtom;
    const acceptorIdx = stepCfg.acceptorAtom;
    const clusterLeft = stepCfg.clusterLeft || [];
    const clusterRight = stepCfg.clusterRight || [];
    const targetBondLen = stepCfg.targetBondLength || 1.35;

    let leavingCluster = [];
    if (Array.isArray(stepCfg.leavingCluster)) {
      leavingCluster = [...stepCfg.leavingCluster];
    } else if (stepCfg.leavingAtom !== undefined && stepCfg.leavingAtom !== null) {
      leavingCluster = Array.isArray(stepCfg.leavingAtom) ? [...stepCfg.leavingAtom] : [stepCfg.leavingAtom];
    }

    let shiftLeft = [0, 0, 0];
    let shiftRight = [0, 0, 0];
    let departDir = [1, 0, 0];

    if (donorIdx !== undefined && acceptorIdx !== undefined && this.atoms[donorIdx] && this.atoms[acceptorIdx]) {
      const pDonor0 = this.atoms[donorIdx].startPos;
      const pAcceptor0 = this.atoms[acceptorIdx].startPos;
      const dir = vSub(pAcceptor0, pDonor0);
      const initDist = vLen(dir);
      const unitDir = vNorm(dir);
      const distToClose = Math.max(0, initDist - targetBondLen);

      if (stepCfg.approach !== false) {
        const leftRatio = stepCfg.leftRatio !== undefined ? stepCfg.leftRatio : 0.82;
        const rightRatio = stepCfg.rightRatio !== undefined ? stepCfg.rightRatio : 0.18;
        shiftLeft = vScale(unitDir, distToClose * leftRatio);
        shiftRight = vScale(unitDir, -distToClose * rightRatio);
      }

      departDir = stepCfg.departDirection ? vNorm(stepCfg.departDirection) : unitDir;
    } else if (stepCfg.departDirection) {
      departDir = vNorm(stepCfg.departDirection);
    }

    const findBond = (lb) =>
      this.bonds.find(b => (b.from === lb.from && b.to === lb.to) || (b.from === lb.to && b.to === lb.from)) ||
      this.newBonds.find(b => (b.from === lb.from && b.to === lb.to) || (b.from === lb.to && b.to === lb.from));

    const leavingBondObjs = [].concat(stepCfg.leavingBond || []).map(findBond).filter(Boolean);
    for (const lb of leavingBondObjs) lb.fadeFrom = lb.opacity ?? 1.0;

    const weakenObjs = [].concat(stepCfg.weakenBond || []).map(findBond).filter(Boolean);
    const completeObjs = [].concat(stepCfg.completeBond || []).map(findBond).filter(Boolean);

    const departures = [];
    if (leavingCluster.length > 0) {
      departures.push({ atoms: leavingCluster, dir: departDir, dist: stepCfg.departDistance || 3.8 });
    }
    for (const dep of stepCfg.departures || []) {
      departures.push({
        atoms: dep.atoms || [],
        dir: vNorm(dep.direction || [1, 0, 0]),
        dist: dep.distance ?? 1.5
      });
    }

    let openBondObj = null;
    if (stepCfg.openDoubleBond) openBondObj = findBond(stepCfg.openDoubleBond);
    let closeBondObj = null;
    if (stepCfg.closeDoubleBond) closeBondObj = findBond(stepCfg.closeDoubleBond);

    let currentNewBond = null;
    if (donorIdx !== undefined && acceptorIdx !== undefined && stepCfg.formBond !== false && this.atoms[donorIdx] && this.atoms[acceptorIdx]) {
      currentNewBond = {
        from: donorIdx,
        to: acceptorIdx,
        order: 1,
        opacity: 0,
        partial: Boolean(stepCfg.partialBond),
        isNew: true
      };
      this.newBonds.push(currentNewBond);
    }

    // Geometry bends (umbrella flip / pyramidalization / flattening)
    const bends = [];
    for (const bend of stepCfg.bend || []) {
      const c = this.atoms[bend.center];
      const t = this.atoms[bend.toward];
      if (!c || !t) continue;
      const n = vNorm(vSub(t.startPos, c.startPos));
      for (const entry of bend.atoms || []) {
        const idx = typeof entry === 'number' ? entry : entry.atom;
        const carry = typeof entry === 'number' ? [] : (entry.carry || []);
        const a = this.atoms[idx];
        if (!a) continue;
        const off = vSub(a.startPos, c.startPos);
        const len = vLen(off);
        if (len < 1e-6) continue;
        const theta0 = Math.acos(clamp(vDot(off, n) / len, -1, 1));
        let axis = vCross(n, off);
        if (vLen(axis) < 1e-4) axis = vCross([0, 0, 1], n);
        axis = vNorm(axis);
        bends.push({
          center: bend.center,
          idx,
          carry,
          off,
          axis,
          delta: (bend.angle * Math.PI) / 180 - theta0
        });
      }
    }

    const duration = stepCfg.duration || 1600;
    const startTime = performance.now();

    const tick = (now) => {
      if (this.disposed) return;
      const p = clamp((now - startTime) / duration, 0, 1);
      const ease = easeInOutCubic(p);

      // Reset to startPos then apply shifts
      for (const a of this.atoms) {
        a.pos[0] = a.startPos[0];
        a.pos[1] = a.startPos[1];
        a.pos[2] = a.startPos[2];
      }

      for (const idx of clusterLeft) {
        const a = this.atoms[idx];
        if (!a) continue;
        a.pos[0] += shiftLeft[0] * ease;
        a.pos[1] += shiftLeft[1] * ease;
        a.pos[2] += shiftLeft[2] * ease;
      }
      for (const idx of clusterRight) {
        const a = this.atoms[idx];
        if (!a) continue;
        a.pos[0] += shiftRight[0] * ease;
        a.pos[1] += shiftRight[1] * ease;
        a.pos[2] += shiftRight[2] * ease;
      }

      // Apply departures (delayed slightly so bond break leads departure)
      const depP = clamp((p - 0.25) / 0.75, 0, 1);
      const depEase = easeOutQuad(depP);
      for (const dep of departures) {
        for (const idx of dep.atoms) {
          const a = this.atoms[idx];
          if (!a) continue;
          a.pos[0] += dep.dir[0] * dep.dist * depEase;
          a.pos[1] += dep.dir[1] * dep.dist * depEase;
          a.pos[2] += dep.dir[2] * dep.dist * depEase;
        }
      }

      // Apply bends
      for (const b of bends) {
        const centerAtom = this.atoms[b.center];
        const targetAtom = this.atoms[b.idx];
        if (!centerAtom || !targetAtom) continue;
        const rotated = rotateAroundAxis(b.off, b.axis, b.delta * ease);
        const newPos = vAdd(centerAtom.pos, rotated);
        const diff = vSub(newPos, targetAtom.pos);
        targetAtom.pos = newPos;
        for (const cIdx of b.carry) {
          const ca = this.atoms[cIdx];
          if (!ca) continue;
          ca.pos = vAdd(ca.pos, diff);
        }
      }

      // Update bonds
      for (const lb of leavingBondObjs) {
        lb.opacity = Math.max(0, lb.fadeFrom * (1 - clamp(p / 0.55, 0, 1)));
      }
      for (const wb of weakenObjs) {
        wb.opacity = lerp(1.0, PARTIAL_OPACITY, ease);
      }
      for (const cb of completeObjs) {
        cb.opacity = lerp(PARTIAL_OPACITY, 1.0, ease);
      }
      if (openBondObj) {
        openBondObj.doubleOpen = ease;
      }
      if (closeBondObj) {
        closeBondObj.order = 2;
        closeBondObj.doubleOpen = 1 - ease;
      }
      if (currentNewBond) {
        const bondP = clamp((p - 0.35) / 0.55, 0, 1);
        currentNewBond.opacity = bondP * (currentNewBond.partial ? PARTIAL_OPACITY : 1.0);
      }

      if (p < 1) {
        this.reactionRafId = requestAnimationFrame(tick);
      } else {
        this.reactionRafId = null;
        if (onComplete) onComplete();
      }
    };

    this.reactionRafId = requestAnimationFrame(tick);
  }

  triggerFailure() {
    this.triggerShudder();
    this.flashErrorUntil = performance.now() + 450;
  }

  triggerShudder() {
    if (this.shudderTimer) clearInterval(this.shudderTimer);
    let step = 0;
    this.shudderTimer = setInterval(() => {
      step++;
      this.shudderOffsetX = (Math.random() - 0.5) * 18;
      if (step >= 10) {
        clearInterval(this.shudderTimer);
        this.shudderTimer = null;
        this.shudderOffsetX = 0;
      }
    }, 35);
  }

  dispose() {
    this.disposed = true;
    this._cancelReaction();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.shudderTimer) clearInterval(this.shudderTimer);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerCancel);
    this.canvas.removeEventListener('contextmenu', this._onContextMenu);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('wheel', this._onWheel);
    this.canvas.remove();
  }

  /* ----------------------------------------------------------------------- *
   * Render Loop
   * ----------------------------------------------------------------------- */

  attachTo(parent) {
    if (!parent || this.disposed) return;
    this.mountParent = parent;
    if (this.canvas.parentElement !== parent) {
      parent.prepend(this.canvas);
    }
    this._resize();
  }

  _startLoop() {
    const loop = (now) => {
      if (this.disposed) return;
      if (!this.canvas.isConnected) {
        this.dispose();
        return;
      }
      this.rafId = requestAnimationFrame(loop);

      // Periodically refit for phone card open/close transitions
      if (now - this.lastFitTime > 200) {
        this.lastFitTime = now;
        this._updateViewportFraming();
      }

      // Smooth orbit damping
      this.theta += (this.targetTheta - this.theta) * 0.16;
      this.phi += (this.targetPhi - this.phi) * 0.16;
      this.radius += (this.targetRadius - this.radius) * 0.16;

      this._draw(now);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  _draw(now) {
    const ctx = this.ctx;
    if (!ctx) return;
    const W = this.width;
    const H = this.height;
    if (W < 2 || H < 2) return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Chamber backdrop
    const bg = ctx.createRadialGradient(
      this.viewCenterX, this.viewCenterY, 20,
      this.viewCenterX, this.viewCenterY, Math.max(W, H) * 0.72
    );
    bg.addColorStop(0, '#0d1320');
    bg.addColorStop(0.55, '#070a12');
    bg.addColorStop(1, '#03050a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle chamber reticle dots
    ctx.fillStyle = 'rgba(205, 168, 96, 0.09)';
    const step = 48;
    const ox = ((this.viewCenterX % step) + step) % step;
    const oy = ((this.viewCenterY % step) + step) % step;
    for (let x = ox; x < W; x += step) {
      for (let y = oy; y < H; y += step) {
        ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
      }
    }

    const basis = this._getCameraBasis();

    // Project all atoms once
    const projAtoms = this.atoms.map((a, idx) => {
      const p = this.project(a.pos, basis);
      return { atom: a, idx, ...p, r: Math.max(5, a.scale * p.scale) };
    });

    // 2. Back-layer electrostatic density cloud around atoms & regions
    if (this.showDensity && this.regions.length > 0) {
      this._drawDensityClouds(ctx, projAtoms, basis, 'back');
    }

    // 3. Depth-sorted bonds + atoms (painter's algorithm: far -> near)
    const drawList = [];

    for (const b of [...this.bonds, ...this.newBonds]) {
      if ((b.opacity ?? 1) <= 0.02) continue;
      const a1 = projAtoms[b.from];
      const a2 = projAtoms[b.to];
      if (!a1 || !a2) continue;
      drawList.push({
        kind: 'bond',
        z: (a1.z + a2.z) * 0.5 + 0.02,
        a1,
        a2,
        bond: b
      });
    }

    for (const pa of projAtoms) {
      drawList.push({
        kind: 'atom',
        z: pa.z,
        pa
      });
    }

    // Farther z (larger distance from camera) drawn first
    drawList.sort((a, b) => b.z - a.z);

    for (const item of drawList) {
      if (item.kind === 'bond') {
        this._drawBond(ctx, item.a1, item.a2, item.bond);
      } else {
        this._drawAtom(ctx, item.pa);
      }
    }

    // 4. Translucent front-layer electrostatic sheen so charge zones read unmistakably
    if (this.showDensity && this.regions.length > 0) {
      this._drawDensityClouds(ctx, projAtoms, basis, 'front');
    }

    // 5. Drawn curved arrows + active draft arrow
    const isErrorFlash = now < this.flashErrorUntil;
    for (let i = 0; i < this.completedArrows.length; i++) {
      const arr = this.completedArrows[i];
      const p0 = this.project(arr.startWorld, basis);
      const p2 = this.project(arr.endWorld, basis);
      const isHovered = this.hoveredHit?.index === i;
      this._drawCurvedArrow(ctx, p0, p2, {
        order: this.isMultiArrow ? arr.order : null,
        error: isErrorFlash,
        hovered: isHovered
      });
    }

    if (this.draftArrow) {
      const p0 = this.project(this.draftArrow.startWorld, basis);
      const p2 = this.project(this.draftArrow.endWorld, basis);
      if (Math.hypot(p2.x - p0.x, p2.y - p0.y) > 4) {
        this._drawCurvedArrow(ctx, p0, p2, { draft: true });
      }
    }

    ctx.restore();
  }

  _drawDensityClouds(ctx, projAtoms, basis, layer) {
    ctx.save();
    if (layer === 'back') {
      // Soft per-atom electrostatic envelope tinted by local potential
      const sorted = [...projAtoms].sort((a, b) => b.z - a.z);
      for (const pa of sorted) {
        const t = samplePotential(pa.atom.pos, this.regions);
        const [r, g, b] = sampleColormapRgb(t);
        const cloudR = Math.max(pa.r * 2.15, 0.92 * pa.scale);
        const alpha = 0.20 + Math.abs(t) * 0.14;
        const grad = ctx.createRadialGradient(pa.x, pa.y, pa.r * 0.25, pa.x, pa.y, cloudR);
        grad.addColorStop(0, rgbStr(r, g, b, alpha));
        grad.addColorStop(0.6, rgbStr(r, g, b, alpha * 0.45));
        grad.addColorStop(1, rgbStr(r, g, b, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pa.x, pa.y, cloudR, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Front-layer electrostatic hotspots at each region so extreme vs moderate
      // red (negative) and blue (positive) zones are crystal-clear
      const projRegions = this.regions
        .map(reg => ({ reg, ...this.project(reg.pos, basis) }))
        .sort((a, b) => b.z - a.z);

      for (const pr of projRegions) {
        const isRed = pr.reg.type === 'red';
        const isExtreme = pr.reg.intensity === 'extreme';
        const rad = Math.max(24, (pr.reg.scale || 0.8) * pr.scale * (isExtreme ? 1.18 : 0.92));

        const coreRgb = isRed
          ? (isExtreme ? [255, 34, 72] : [214, 76, 118])
          : (isExtreme ? [0, 176, 255] : [44, 138, 212]);

        const peakAlpha = isExtreme ? 0.36 : 0.21;
        const grad = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, rad);
        grad.addColorStop(0, rgbStr(coreRgb[0], coreRgb[1], coreRgb[2], peakAlpha));
        grad.addColorStop(0.55, rgbStr(coreRgb[0], coreRgb[1], coreRgb[2], peakAlpha * 0.48));
        grad.addColorStop(1, rgbStr(coreRgb[0], coreRgb[1], coreRgb[2], 0));

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawBond(ctx, a1, a2, bond) {
    const dx = a2.x - a1.x;
    const dy = a2.y - a1.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;

    const nx = -dy / dist;
    const ny = dx / dist;
    const avgScale = (a1.scale + a2.scale) * 0.5;
    const baseWidth = clamp(0.11 * avgScale, 3, 11);
    const opacity = bond.opacity ?? 1.0;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.lineCap = 'round';

    const drawStick = (ox, oy, width, alphaMult = 1) => {
      ctx.save();
      ctx.globalAlpha = opacity * alphaMult;
      // Dark outer rim for depth clarity
      ctx.strokeStyle = 'rgba(10, 14, 22, 0.85)';
      ctx.lineWidth = width + 2;
      ctx.beginPath();
      ctx.moveTo(a1.x + ox, a1.y + oy);
      ctx.lineTo(a2.x + ox, a2.y + oy);
      ctx.stroke();

      // Metallic bond cylinder
      ctx.strokeStyle = bond.isNew ? '#e8c468' : '#9aa7b8';
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a1.x + ox, a1.y + oy);
      ctx.lineTo(a2.x + ox, a2.y + oy);
      ctx.stroke();

      // Subtle top specular highlight
      ctx.strokeStyle = bond.isNew ? 'rgba(255, 240, 190, 0.55)' : 'rgba(226, 232, 240, 0.4)';
      ctx.lineWidth = Math.max(1.2, width * 0.32);
      ctx.beginPath();
      ctx.moveTo(a1.x + ox - nx * width * 0.15, a1.y + oy - ny * width * 0.15);
      ctx.lineTo(a2.x + ox - nx * width * 0.15, a2.y + oy - ny * width * 0.15);
      ctx.stroke();
      ctx.restore();
    };

    if (bond.order === 2) {
      const sep = baseWidth * 0.72 * (1 - (bond.doubleOpen || 0) * 0.5);
      const secondAlpha = 1 - (bond.doubleOpen || 0);
      drawStick(nx * sep, ny * sep, baseWidth * 0.78, 1);
      if (secondAlpha > 0.04) {
        drawStick(-nx * sep, -ny * sep, baseWidth * 0.78, secondAlpha);
      }
    } else if (bond.order === 3) {
      const sep = baseWidth * 0.95;
      drawStick(0, 0, baseWidth * 0.68, 1);
      drawStick(nx * sep, ny * sep, baseWidth * 0.65, 1);
      drawStick(-nx * sep, -ny * sep, baseWidth * 0.65, 1);
    } else {
      drawStick(0, 0, baseWidth, 1);
    }

    ctx.restore();
  }

  _drawAtom(ctx, pa) {
    const [r, g, b] = hexToRgb(pa.atom.color);
    const rad = pa.r;

    // 3D-shaded sphere radial gradient (key light from upper-left)
    const hx = pa.x - rad * 0.32;
    const hy = pa.y - rad * 0.34;
    const grad = ctx.createRadialGradient(hx, hy, rad * 0.08, pa.x, pa.y, rad);
    grad.addColorStop(0, rgbStr(Math.min(255, r + 95), Math.min(255, g + 95), Math.min(255, b + 95), 1));
    grad.addColorStop(0.45, rgbStr(r, g, b, 1));
    grad.addColorStop(1, rgbStr(r * 0.36, g * 0.36, b * 0.38, 1));

    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pa.x, pa.y, rad, 0, Math.PI * 2);
    ctx.fill();

    // Subtle rim contour so overlapping atoms separate cleanly
    ctx.strokeStyle = 'rgba(6, 10, 18, 0.72)';
    ctx.lineWidth = Math.max(1.2, rad * 0.06);
    ctx.stroke();
    ctx.restore();
  }

  _drawCurvedArrow(ctx, p0, p2, { order = null, draft = false, error = false, hovered = false } = {}) {
    const ctrl = arrowControlPoint(p0, p2);
    const strokeColor = error
      ? '#ff4d4f'
      : (hovered ? '#fff0b3' : (draft ? 'rgba(255, 209, 102, 0.9)' : '#ffd166'));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Dark casing for contrast over bright charge clouds
    ctx.strokeStyle = 'rgba(6, 9, 16, 0.85)';
    ctx.lineWidth = hovered ? 10 : 8.5;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
    ctx.stroke();

    // Main curved shaft
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = hovered ? 5.5 : 4.5;
    if (draft) ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Start anchor dot
    ctx.fillStyle = strokeColor;
    ctx.beginPath();
    ctx.arc(p0.x, p0.y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Arrowhead at p2 aligned with tangent (p2 - ctrl)
    const angle = Math.atan2(p2.y - ctrl.y, p2.x - ctrl.x);
    const headLen = 17;
    const headSpread = 0.44;
    ctx.fillStyle = strokeColor;
    ctx.strokeStyle = 'rgba(6, 9, 16, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(
      p2.x - headLen * Math.cos(angle - headSpread),
      p2.y - headLen * Math.sin(angle - headSpread)
    );
    ctx.lineTo(
      p2.x - headLen * Math.cos(angle + headSpread),
      p2.y - headLen * Math.sin(angle + headSpread)
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Multi-arrow order badge at curve midpoint
    if (order !== null && order !== undefined) {
      const midX = 0.25 * p0.x + 0.5 * ctrl.x + 0.25 * p2.x;
      const midY = 0.25 * p0.y + 0.5 * ctrl.y + 0.25 * p2.y;
      ctx.fillStyle = '#121722';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(midX, midY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(order), midX, midY + 0.5);
    }

    ctx.restore();
  }
}

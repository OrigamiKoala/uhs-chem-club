/**
 * touch-controls.js — Twin virtual sticks and action keys for the T4 walk on a phone.
 *
 * A phone can render the walk; it cannot press W or swing a mouse. This mounts
 * the two things that replace them: a 360-degree move stick in the bottom-left
 * corner and a 360-degree look stick in the bottom-right, plus the two keys a
 * walk needs that a finger otherwise has no way to press — E (use) and X (jump).
 *
 * Move is on the left and look is on the right because that is where every
 * twin-stick control scheme a player has already used puts them; a walk that
 * steers backwards from muscle memory reads as broken input, not as a choice.
 *
 * Both sticks float: the ring jumps to wherever the thumb lands inside its
 * corner zone, because a fixed centre is only reachable if you looked first.
 * Deflection is analogue — a half-pushed move stick walks at half speed, and a
 * move stick pushed to the rim sprints.
 *
 * The sticks feed `FpsControls.analogMove` / `.analogLook`, which the walk
 * consumes per frame exactly as it consumes W/A/S/D and mouse delta, so nothing
 * downstream — collision, terrain, interaction prompts — knows the difference.
 */

const HOME = { x: 81, y: 82 };   // stick home centre, matching .tc-ring in mobile-game.css
const TRAVEL = 46;               // px of knob travel at full deflection
const DEADZONE = 0.14;           // fraction of travel ignored, so a resting thumb is still

const BLOCKING = [
  '.in-world-terminal',
  '.deployed-chamber-overlay',
  '.cinematic-overlay',
  '.screen-container',
  '.m-info',
  '.lq',
  '.quest-hud-overlay',
  '.learn-sites-popup-scrim'
].join(',');

/** The quest frame's own containers, which do not block the walk at a built bench. */
const BENCH_FRAME = '.screen-container, .lq';

/*
 * IS AN OVERLAY UP? ASKED FIVE TIMES A SECOND, ANSWERED FROM THE PAGE ONLY WHEN THE PAGE CHANGED.
 * The full answer (`overlayBlockingNow`) measures elements (`getClientRects`, `getComputedStyle`), which makes the
 * browser restyle and lay out the whole page there and then. While walking, the sticks and the aim prompt are
 * rewritten every frame, so the page was always out of date and each check paid for a full layout: on a phone, a
 * stall several times a second. Now a MutationObserver notes when anything else on the page changes (a class, a
 * style, an element added or taken away), and the full answer is worked out again only then, on a resize, and every
 * OVERLAY_RECHECK_MS in case a transition alone hid something. The sticks' own layer, the prompt and the moving
 * in-world panels (their per-frame transforms) do not count as a change.
 */
const OVERLAY_RECHECK_MS = 2000;
const IGNORED = '.touch-controls, #fps-interact-prompt';
const overlay = { observer: null, dirty: true, last: false, at: -Infinity };

function watchOverlays() {
  if (overlay.observer || typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.body) return;
  overlay.observer = new MutationObserver((records) => {
    if (overlay.dirty) return;
    for (const r of records) {
      const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      if (el?.closest?.(IGNORED)) continue;
      if (r.attributeName === 'style' && el?.closest?.('#world-ui-layer')) continue;
      overlay.dirty = true;
      return;
    }
  });
  overlay.observer.observe(document.body, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden']
  });
  window.addEventListener('resize', () => { overlay.dirty = true; });
}

export class TouchControls {
  constructor(fpsControls) {
    this.fps = fpsControls;
    this.root = null;
    this.visible = false;
    this.zones = {};
    this.pointers = new Map(); // pointerId -> stick name
    this.interactKey = null;
    this.jumpKey = null;
    this.interactArmed = false;

    this.build();

    this._onPointerDown = this.onPointerDown.bind(this);
    this._onPointerMove = this.onPointerMove.bind(this);
    this._onPointerUp = this.onPointerUp.bind(this);

    this.root.addEventListener('pointerdown', this._onPointerDown, { passive: false });
    window.addEventListener('pointermove', this._onPointerMove, { passive: false });
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  build() {
    const root = document.createElement('div');
    root.className = 'touch-controls hidden';
    root.innerHTML = `
      <div class="tc-zone tc-zone-move" data-stick="move">
        <div class="tc-ring">
          <div class="tc-knob"></div>
        </div>
      </div>
      <div class="tc-keys">
        <button type="button" class="tc-key" data-key="interact" aria-label="Use" disabled>E</button>
        <button type="button" class="tc-key" data-key="jump" aria-label="Jump">X</button>
      </div>
      <div class="tc-zone tc-zone-look" data-stick="look">
        <div class="tc-ring">
          <div class="tc-knob"></div>
        </div>
      </div>
    `;
    document.body.appendChild(root);
    this.root = root;

    for (const el of root.querySelectorAll('.tc-zone')) {
      const name = el.getAttribute('data-stick');
      this.zones[name] = {
        el,
        ring: el.querySelector('.tc-ring'),
        knob: el.querySelector('.tc-knob'),
        pointerId: null,
        origin: { x: 0, y: 0 }
      };
      this.homeRing(this.zones[name]);
    }

    this.interactKey = root.querySelector('[data-key="interact"]');
    this.jumpKey = root.querySelector('[data-key="jump"]');

    this.interactKey.addEventListener('click', () => {
      if (this.fps && this.fps.onInteract) this.fps.onInteract();
    });
    this.jumpKey.addEventListener('click', () => {
      if (this.fps) this.fps.requestJump();
    });
  }

  homeRing(z) {
    z.ring.style.left = '';
    z.ring.style.top = '';
    z.knob.style.transform = 'translate(-50%, -50%)';
    z.el.classList.remove('active');
  }

  onPointerDown(e) {
    const zoneEl = e.target.closest ? e.target.closest('.tc-zone') : null;
    if (!zoneEl) return; // a key press, handled by its own click listener
    const name = zoneEl.getAttribute('data-stick');
    const z = this.zones[name];
    if (!z || z.pointerId !== null) return;

    e.preventDefault(); // also suppresses the synthetic mouse events that follow

    const rect = zoneEl.getBoundingClientRect();
    // Capture so the stick keeps the finger even when it slides off the zone,
    // and so a pointerup always arrives rather than a cancel.
    try { zoneEl.setPointerCapture(e.pointerId); } catch (err) {}
    z.pointerId = e.pointerId;
    // Kept for the drag: the zone does not move under the finger, and measuring it on every move (right after the
    // knob was moved) made the browser lay the page out again on each one.
    z.rect = { left: rect.left, top: rect.top };
    z.origin = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    z.ring.style.left = `${z.origin.x}px`;
    z.ring.style.top = `${z.origin.y}px`;
    z.el.classList.add('active');
    this.pointers.set(e.pointerId, name);
    this.applyStick(name, 0, 0);
  }

  onPointerMove(e) {
    const name = this.pointers.get(e.pointerId);
    if (!name) return;
    const z = this.zones[name];
    const rect = z.rect || z.el.getBoundingClientRect();
    let dx = (e.clientX - rect.left) - z.origin.x;
    let dy = (e.clientY - rect.top) - z.origin.y;

    const dist = Math.hypot(dx, dy);
    if (dist > TRAVEL) {
      dx = (dx / dist) * TRAVEL;
      dy = (dy / dist) * TRAVEL;
    }
    z.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    this.applyStick(name, dx / TRAVEL, dy / TRAVEL);
    e.preventDefault();
  }

  onPointerUp(e) {
    const name = this.pointers.get(e.pointerId);
    if (!name) return;
    this.pointers.delete(e.pointerId);
    const z = this.zones[name];
    try { z.el.releasePointerCapture(e.pointerId); } catch (err) {}
    z.pointerId = null;
    z.rect = null;
    this.homeRing(z);
    this.applyStick(name, 0, 0);
  }

  /** x/y are -1..1 deflections; the deadzone is rescaled so the edge stays 1. */
  applyStick(name, x, y) {
    if (!this.fps) return;
    const mag = Math.hypot(x, y);
    let ax = 0;
    let ay = 0;
    if (mag > DEADZONE) {
      const scaled = Math.min(1, (mag - DEADZONE) / (1 - DEADZONE));
      ax = (x / mag) * scaled;
      ay = (y / mag) * scaled;
    }

    if (name === 'move') {
      // Screen up is forward; the walk's forward axis is +y.
      this.fps.analogMove.x = ax;
      this.fps.analogMove.y = -ay;
      this.fps.analogSprint = Math.hypot(ax, ay) > 0.9;
    } else {
      this.fps.analogLook.x = ax;
      this.fps.analogLook.y = ay;
    }
  }

  /** Release every axis — used when the sticks go away mid-push. */
  neutral() {
    for (const name of Object.keys(this.zones)) {
      const z = this.zones[name];
      if (z.pointerId !== null) this.pointers.delete(z.pointerId);
      z.pointerId = null;
      this.homeRing(z);
    }
    if (this.fps) {
      this.fps.analogMove.x = 0;
      this.fps.analogMove.y = 0;
      this.fps.analogLook.x = 0;
      this.fps.analogLook.y = 0;
      this.fps.analogSprint = false;
    }
  }

  /** The E key lights only while the world is offering something to use. */
  setInteractAvailable(available) {
    const on = Boolean(available);
    if (on === this.interactArmed) return;
    this.interactArmed = on;
    this.interactKey.disabled = !on;
    this.interactKey.classList.toggle('armed', on);
  }

  setVisible(visible) {
    const on = Boolean(visible);
    if (on === this.visible) return;
    this.visible = on;
    this.root.classList.toggle('hidden', !on);
    document.body.classList.toggle('touch-walking', on);
    if (!on) this.neutral();
  }

  static isElementVisible(el) {
    if (!el) return false;
    if (el.classList.contains('hidden')) return false;
    if (el.style.display === 'none') return false;
    if (el.hidden) return false;
    // A child's computed display ignores a hidden ancestor, so ask whether it
    // is laid out at all: the sites terminal sits inside a `.hidden` scrim and
    // used to read as an open terminal, taking the sticks off every Learn world.
    if (typeof el.getClientRects === 'function' && el.getClientRects().length === 0) return false;
    if (typeof window !== 'undefined' && window.getComputedStyle) {
      try {
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
      } catch (e) {}
    }
    return true;
  }

  /** True when a full-screen overlay is up and the walk is not the foreground (re-measured only after a change). */
  static overlayBlocking(now = (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
    watchOverlays();
    if (!overlay.observer) return TouchControls.overlayBlockingNow();
    if (!overlay.dirty && now - overlay.at < OVERLAY_RECHECK_MS) return overlay.last;
    overlay.dirty = false;
    overlay.at = now;
    overlay.last = TouchControls.overlayBlockingNow();
    return overlay.last;
  }

  /** The full answer, measured from the page. */
  static overlayBlockingNow() {
    if (typeof document === 'undefined') return false;
    const modal = document.getElementById('modal-container');
    if (modal && !modal.classList.contains('hidden') && modal.childElementCount > 0) return true;

    const mobileSidebar = document.getElementById('mobile-sidebar');
    if (mobileSidebar && mobileSidebar.classList.contains('open')) return true;

    const mobileBackdrop = document.getElementById('mobile-sidebar-backdrop');
    if (mobileBackdrop && mobileBackdrop.classList.contains('open')) return true;

    const userDropdown = document.getElementById('user-dropdown');
    if (userDropdown && !userDropdown.classList.contains('hidden')) return true;

    const siteTour = document.getElementById('site-tour-overlay');
    if (siteTour) return true;

    // At a built bench the quest frame is a card over the live world, not a
    // page that replaces it: the player keeps their feet and the sticks stay up
    // (the card lifts clear of them, see "Mobile stick clearance" in learn.css).
    const atBench = document.body.classList.contains('bench-deployed');
    // Leaned in over a tabletop the glass belongs to the table: a drag in a
    // stick's corner is a piece being moved. The strip's Stand key brings the
    // sticks back.
    if (document.body.classList.contains('bench-leaning')) return true;
    const candidates = document.querySelectorAll(BLOCKING);
    for (const el of candidates) {
      if (atBench && el.matches(BENCH_FRAME)) continue;
      if (el.matches('.lq') && el.querySelector('.lq-body')?.classList.contains('hidden')) {
        continue;
      }
      if (TouchControls.isElementVisible(el)) return true;
    }
    return false;
  }

  dispose() {
    this.neutral();
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    document.body.classList.remove('touch-walking');
    if (this.root && this.root.parentNode) this.root.parentNode.removeChild(this.root);
    this.root = null;
  }
}

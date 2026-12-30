/**
 * fps-controls.js — First-Person WASD + pointer-lock mouse-look controller with sliding physics collision
 * Handles pointer-lock look (with drag-look fallback), smooth kinematic movement,
 * AABB and radial cylinder collision sliding, terrain clamping, and [E] interaction.
 *
 * In walkable 3D worlds (the ship and Learn worlds), pointer lock hides the cursor
 * and mouse movement rotates the view. Pressing Escape releases pointer lock so the
 * cursor reappears; clicking back in the 3D world re-engages pointer lock. On Learn
 * benches (`mouseLookLocked` / `walkKeysAtBench`), touch devices, or while any modal
 * or DOM overlay is open, the pointer is never locked.
 *
 * On a touch device the same rig is driven by the twin sticks in
 * `touch-controls.js` through `analogMove` / `analogLook`. `touchMode` stands
 * the mouse path down entirely, because the synthetic mouse events a browser
 * fires after a tap would otherwise read as a look drag and snap the camera.
 */

import * as THREE from "three";

/**
 * NO SWAY WHILE STANDING. Until 2026-12-16 the eye "breathed" while the player stood: it rose and fell 3.5 mm and
 * pitched 1.6 mrad every 3.7 s. At a laptop's resolution that slid the whole picture up and down about 1.5 px, so
 * every thin edge (wall ribs, trusses, poles, wires) landed on different pixels from frame to frame and the world
 * shimmered at rest. A standing player's view does not move; `verify:still` holds it.
 */

/** Keys that only ever mean "move", so nothing on a panel can want them. */
const WALK_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "KeyR", "KeyF", "PageUp", "PageDown"]);
// Hover limits, metres relative to the standing eye height. Walking, the
// floor is the lowest the head goes: [F] brings a hovering player back down
// to standing and no further. Leaned in at a deployed bench the head may
// still drop below standing to look along a low plate.
const HOVER_MIN = -1.2;
const WALK_HOVER_MIN = 0;
const HOVER_MAX = 14;
const HOVER_SPEED = 2.6;
const SHIP_FLOOR_CLEARANCE = 0.35;
const CEIL_CLEARANCE = 0.25;
const _eulerTemp = new THREE.Euler(0, 0, 0, "YXZ");

export class FpsControls {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement || document.body;
    this.enabled = true;

    // Movement state
    this.pressedKeys = new Set();
    this.moveForward = false;
    this.moveBackward = false;
    this.moveLeft = false;
    this.moveRight = false;
    this.isSprinting = false;
    this.jumpHeld = false;

    // Analogue input from the twin sticks. x is strafe, y is forward for move;
    // for look these are -1..1 rates applied per second, not per event.
    this.analogMove = { x: 0, y: 0 };
    this.analogLook = { x: 0, y: 0 };
    this.analogSprint = false;
    this.lookRate = { yaw: 2.7, pitch: 1.9 }; // radians/second at full deflection
    this.touchMode = false;

    // Speeds & kinematics
    this.walkSpeed = 5.7; // m/s (three quarters of the 7.6 it was until 2026-12-27)
    this.sprintSpeed = 9.45; // m/s (was 12.6)
    this.jumpSpeed = 5.2; // m/s
    this.gravity = 18.0; // m/s^2
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.damping = 10.0;
    this.velocity = new THREE.Vector3();
    this.playerRadius = 0.25;

    // Kinematic immersion & FPS realism
    this.basePosition = new THREE.Vector3();
    this.hasBasePosition = false;
    this.bobPhase = 0;
    this.trauma = 0;
    this.landingCompression = 0;
    this.totalTime = 0;
    this.reducedMotion = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

    // Orientation
    this.euler = new THREE.Euler(0, 0, 0, "YXZ");
    this.isPointerLocked = false;
    this._pointerLockAt = 0;
    this.canPointerLock = null; // Optional predicate set by stage.js
    this.isDragging = false;
    this.previousMousePosition = { x: 0, y: 0 };
    this.syncFromCamera();

    // Drag-look handed to somebody else. A Learn bench deployed on a world the
    // player walked to reads its own pointer drags — it has to, because a press
    // that lands on a crate or a dial is the bench's before it is the view's —
    // and forwards what is left here through `rotate`. Without this the same
    // drag would be counted twice and the camera would turn at double rate.
    this.mouseLookLocked = false;
    // Set while an instrument is deployed on ground the player is standing on:
    // see `onKeyDown`.
    this.walkKeysAtBench = false;
    // Set while a deployed bench is leaned in over its plate: the camera is the
    // bench's pose, far from where the player stands, and that is not a teleport.
    // The walk keeps its own base position and writes the standing view again the
    // moment the lean lets go.
    this.holdBase = false;

    // Height & environment
    this.eyeHeight = 1.6;
    // Hovering at a deployed bench: the head's height above the standing eye
    // height. Taken from the camera whenever it is synced, so a leaned-in view
    // handed to the walk keeps its height instead of dropping to eye level.
    this.hoverOffset = 0;
    this.hoverUp = false;
    this.hoverDown = false;
    this.mode = "world";
    this.terrainHeightFn = null;
    this.ceilingHeightFn = null;
    this.boundaryBounds = null; // { minX, maxX, minZ, maxZ }
    this.boxColliders = []; // [{ minX, maxX, minZ, maxZ }]
    this.radialColliders = []; // [{ x, z, radius }]
    // What the drawn scene puts at body height (`walk-grid.js`): everything solid that nobody listed.
    this.walkGrid = null;
    // A world may answer for itself where a body may not be (`offLimits(x, z, r)`), and may have a vehicle: an object with `riding`,
    // `drive(dt, controls)` and `turnLook(yaw, pitch)`. While it is ridden it has the frame and the look in place of the walk.
    this.offLimits = null;
    this.vehicle = null;
    this.onInteract = null; // Callback for [E] / click on interactive target
    // [X] is owned by stage.js's window-level keydown handler. A second handler
    // here toggled the holograms twice per press — open and shut in one frame,
    // which reads as "X does nothing". Kept as a no-op field so nothing that
    // assigns it throws.

    // UI Prompt element
    this.promptEl = null;
    this.initPromptUI();

    // Event handlers bound to instance
    this._onKeyDown = this.onKeyDown.bind(this);
    this._onKeyUp = this.onKeyUp.bind(this);
    this._onBlur = this.releaseKeys.bind(this);
    this._onMouseMove = this.onMouseMove.bind(this);
    this._onMouseDown = this.onMouseDown.bind(this);
    this._onMouseUp = this.onMouseUp.bind(this);
    this._onPointerlockChange = this.onPointerlockChange.bind(this);

    this.bindEvents();
  }

  initPromptUI() {
    let el = document.getElementById("fps-interact-prompt");
    if (!el) {
      el = document.createElement("div");
      el.id = "fps-interact-prompt";
      el.style.position = "fixed";
      el.style.bottom = "80px";
      el.style.left = "50%";
      el.style.transform = "translateX(-50%)";
      // As wide as its line, up to the screen: without this a long one wraps at half of it.
      el.style.width = "max-content";
      el.style.maxWidth = "min(92vw, 44rem)";
      el.style.boxSizing = "border-box";
      el.style.textAlign = "center";
      el.style.padding = "6px 14px";
      el.style.background = "rgba(18, 20, 24, 0.88)";
      el.style.border = "1px solid #d99423";
      el.style.color = "#d99423";
      el.style.fontFamily = "'Quantico', 'JetBrains Mono', monospace";
      el.style.fontSize = "var(--fs-small)";
      el.style.letterSpacing = "0.1em";
      el.style.pointerEvents = "none";
      el.style.display = "none";
      el.style.zIndex = "1000";
      document.body.appendChild(el);
    }
    this.promptEl = el;
    this.promptText = null;
    this.promptVisible = el.style.display !== "none";
  }

  // Called every frame while walking: the element is written only when what it shows changes (a write, even of the
  // same text, makes the browser restyle the page that frame).
  showPrompt(text) {
    if (this.promptEl) {
      // The stick layer's interact key is engraved E, the same legend the prompt
      // carries, so there is nothing to rewrite on a phone any more.
      if (this.promptText !== text) {
        this.promptEl.textContent = text;
        this.promptText = text;
      }
      if (!this.promptVisible) this.promptEl.style.display = "block";
      this.promptVisible = true;
    }
  }

  hidePrompt() {
    if (this.promptEl) {
      if (this.promptVisible !== false) this.promptEl.style.display = "none";
      this.promptVisible = false;
    }
  }

  bindEvents() {
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
    document.addEventListener("visibilitychange", this._onBlur);
    document.addEventListener("pointerlockchange", this._onPointerlockChange);

    window.addEventListener("mousedown", this._onMouseDown);
    window.addEventListener("mouseup", this._onMouseUp);
    window.addEventListener("mousemove", this._onMouseMove);
  }

  dispose() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    document.removeEventListener("visibilitychange", this._onBlur);
    document.removeEventListener("pointerlockchange", this._onPointerlockChange);

    window.removeEventListener("mousedown", this._onMouseDown);
    window.removeEventListener("mouseup", this._onMouseUp);
    window.removeEventListener("mousemove", this._onMouseMove);
    if (this.promptEl && this.promptEl.parentNode) {
      this.promptEl.parentNode.removeChild(this.promptEl);
    }
  }

  /** True when any modal, DOM screen, cutscene, popup, or dialogue card is covering the 3D view. */
  _hasBlockingOverlay() {
    if (typeof document === "undefined") return false;
    const modal = document.getElementById("modal-container");
    if (modal && !modal.classList.contains("hidden") && modal.childElementCount > 0) return true;

    const mobileSidebar = document.getElementById("mobile-sidebar");
    if (mobileSidebar && mobileSidebar.classList.contains("open")) return true;

    const mobileBackdrop = document.getElementById("mobile-sidebar-backdrop");
    if (mobileBackdrop && mobileBackdrop.classList.contains("open")) return true;

    const userDropdown = document.getElementById("user-dropdown");
    if (userDropdown && !userDropdown.classList.contains("hidden")) return true;

    if (document.getElementById("site-tour-overlay")) return true;

    const npcCard = document.getElementById("npc-card");
    if (npcCard && !npcCard.hidden) return true;

    const blocking = document.querySelectorAll(
      ".screen-container, .lq, .cutscene, .cinematic-overlay, .in-world-terminal, .deployed-chamber-overlay, .quest-hud-overlay, .learn-sites-popup-scrim, .m-info"
    );
    for (const el of blocking) {
      if (el.classList.contains("hidden") || el.hidden || el.style.display === "none") continue;
      if (typeof el.getClientRects === "function" && el.getClientRects().length === 0) continue;
      return true;
    }
    return false;
  }

  /** True when pointer lock may be engaged (walkable 3D world, not on a bench or overlay). */
  canLockPointer() {
    if (!this.enabled || this.touchMode || this.mouseLookLocked || this.walkKeysAtBench) return false;
    if (typeof document === "undefined" || !this.domElement || typeof this.domElement.requestPointerLock !== "function") return false;
    if (document.body && (document.body.classList.contains("bench-deployed") || document.body.classList.contains("bench-leaning"))) return false;
    if (this.canPointerLock && !this.canPointerLock()) return false;
    if (this._hasBlockingOverlay()) return false;
    return true;
  }

  /**
   * Engage pointer lock on the 3D canvas so the cursor vanishes and mouse
   * movement rotates the view. Never engages on Learn benches, touch devices,
   * or while any modal/overlay is open.
   */
  requestPointerLock() {
    if (!this.canLockPointer()) return;
    if (document.pointerLockElement === this.domElement) {
      this.isPointerLocked = true;
      return;
    }
    try {
      const res = this.domElement.requestPointerLock();
      if (res && typeof res.catch === "function") {
        res.catch(() => {});
      }
    } catch (e) {}
  }

  exitPointerLock() {
    if (typeof document !== "undefined" && document.exitPointerLock && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch (e) {}
    }
    this.isPointerLocked = false;
    this.isDragging = false;
  }

  onPointerlockChange() {
    const locked = typeof document !== "undefined" && document.pointerLockElement === this.domElement;
    if (locked && !this.isPointerLocked) {
      this._pointerLockAt = (typeof performance !== "undefined" ? performance.now() : Date.now());
    }
    this.isDragging = false;
    this.isPointerLocked = locked;
    if (locked && !this.canLockPointer()) {
      this.exitPointerLock();
    }
  }

  onMouseDown(e) {
    if (!this.enabled || this.touchMode || this.mouseLookLocked) return;
    const tag = e.target ? e.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select" || tag === "button" || tag === "a") return;
    if (e.target.closest && (
      e.target.closest("button") ||
      e.target.closest("a") ||
      e.target.closest(".app-header") ||
      e.target.closest(".modal-backdrop") ||
      e.target.closest(".modal-container") ||
      e.target.closest(".modal-card") ||
      e.target.closest(".cutscene") ||
      e.target.closest(".cinematic-overlay") ||
      e.target.closest(".in-world-terminal") ||
      e.target.closest(".quest-hud-overlay") ||
      e.target.closest(".deployed-chamber-overlay") ||
      e.target.closest(".stage-prompt-card") ||
      e.target.closest(".stage-card-wrap") ||
      e.target.closest(".erebus-world-hud") ||
      e.target.closest(".learn-walk-hud") ||
      e.target.closest(".learn-sites-popup-scrim") ||
      e.target.closest("#npc-card") ||
      e.target.closest("#world-ui-layer") ||
      e.target.closest("#loading-screen") ||
      e.target.closest("#mobile-sidebar") ||
      e.target.closest("#user-dropdown") ||
      e.target.closest("#site-tour-overlay") ||
      (e.target.closest(".screen-container") && !e.target.closest(".learn-quest-overworld")) ||
      (e.target.closest(".lq") && !e.target.closest(".learn-quest-overworld")) ||
      e.target.closest(".learn-host-bar") ||
      e.target.closest(".lq-rail") ||
      e.target.closest(".lq-body") ||
      e.target.closest(".lq-dock-bar") ||
      e.target.closest(".lq-world-panel")
    )) return;

    if (e.button === 0) { // Left click
      if (this.isPointerLocked) return;
      if (this.canLockPointer()) {
        this.requestPointerLock();
      }
      if (!this.isPointerLocked) {
        this.isDragging = true;
        this.previousMousePosition = { x: e.clientX, y: e.clientY };
      }
    }
  }

  onMouseUp() {
    this.isDragging = false;
  }

  onMouseMove(e) {
    if (!this.enabled || this.touchMode) return;
    if (this.mouseLookLocked && !this.isPointerLocked) return;

    let movementX = 0;
    let movementY = 0;

    if (this.isPointerLocked) {
      if (!this.canLockPointer()) {
        this.exitPointerLock();
        return;
      }
      movementX = e.movementX || 0;
      movementY = e.movementY || 0;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - this._pointerLockAt < 100 && (Math.abs(movementX) > 250 || Math.abs(movementY) > 250)) {
        return;
      }
    } else if (this.isDragging) {
      movementX = e.clientX - this.previousMousePosition.x;
      movementY = e.clientY - this.previousMousePosition.y;
      this.previousMousePosition = { x: e.clientX, y: e.clientY };
    } else {
      return;
    }

    const sensitivity = 0.0024;
    this.rotate(movementX * sensitivity, movementY * sensitivity);
  }

  /** Turn by yaw/pitch in radians, clamped so the horizon never inverts. */
  rotate(yaw, pitch) {
    if (this.vehicle?.riding) { this.vehicle.turnLook(yaw, pitch); return; }
    this.euler.setFromQuaternion(this.camera.quaternion);

    this.euler.y -= yaw;
    this.euler.x -= pitch;

    const maxPitch = (85 * Math.PI) / 180;
    this.euler.x = Math.max(-maxPitch, Math.min(maxPitch, this.euler.x));
    this.euler.z = 0;

    this.camera.quaternion.setFromEuler(this.euler);
  }

  /**
   * Add camera trauma/recoil impulse (0..1) that shakes the view and decays naturally.
   * @param {number} amount
   */
  addTrauma(amount = 0.4) {
    this.trauma = Math.min(1.0, this.trauma + amount);
  }

  /** The lowest the head may go, relative to standing eye height. */
  _minHover() {
    if (!this.walkKeysAtBench) return WALK_HOVER_MIN;
    return this.mode === "ship" ? Math.max(HOVER_MIN, SHIP_FLOOR_CLEARANCE - this.eyeHeight) : HOVER_MIN;
  }

  _canHover() {
    return this.walkKeysAtBench || this.mode === "ship" || this.mode === "world";
  }

  /** Derive movement booleans from the set of currently held key codes. */
  _syncKeyFlags() {
    const keys = this.pressedKeys;
    this.moveForward = keys.has("KeyW") || keys.has("ArrowUp");
    this.moveBackward = keys.has("KeyS") || keys.has("ArrowDown");
    this.moveLeft = keys.has("KeyA") || keys.has("ArrowLeft");
    this.moveRight = keys.has("KeyD") || keys.has("ArrowRight");
    this.isSprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const canHover = this._canHover();
    this.hoverUp = canHover && (keys.has("KeyR") || keys.has("PageUp"));
    this.hoverDown = canHover && (keys.has("KeyF") || keys.has("PageDown"));
    this.jumpHeld = keys.has("Space");
  }

  /** Is a key held that moves the body? Shift alone (sprint) moves nothing. */
  isMoving() {
    return this.moveForward || this.moveBackward || this.moveLeft || this.moveRight ||
      this.hoverUp || this.hoverDown || this.jumpHeld;
  }

  /**
   * Drop every held key and stop dead.
   *
   * A key that was down when the controls were disabled stays latched, so the
   * player who pressed W, opened an instrument and closed it again would find
   * themselves already walking. Callers that stand the walk down call this.
   */
  releaseKeys() {
    this.pressedKeys.clear();
    this._syncKeyFlags();
    this.isDragging = false;
    this.velocity.set(0, 0, 0);
  }

  /** Jump, from the Space key or the touch layer's JUMP key. */
  requestJump() {
    if (!this.enabled || !this.isGrounded || this.vehicle?.riding) return;
    this.verticalVelocity = this.jumpSpeed;
    this.isGrounded = false;
  }

  onKeyDown(e) {
    if (!this.enabled) return;
    // A chord with Cmd, Ctrl or Alt is a shortcut (Cmd+Shift+4 screenshot,
    // Cmd+S, Ctrl+Z), never a step. macOS also sends no keyup for keys pressed
    // while Cmd is down, so a key taken here would stay held: the Shift of a
    // screenshot chord latched as a held walk key and dropped the bench view.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const active = document.activeElement;
    const tag = active ? active.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    // A key aimed at a focused control is not aimed at the ground. Without this
    // an arrow key turning the scope's power dial also walks the player off the
    // bench, and Space on a focused key cap jumps.
    //
    // W/A/S/D and Shift are the exception AT A BENCH THAT STANDS IN THE WORLD,
    // because no key cap, lamp or dial in this product does anything with them
    // and a player working that bench must be able to take a step straight
    // after pressing Commit. Without the exception the walk went dead the
    // moment they touched a control and only came back if they thought to click
    // the ground. It is not on for an overlay that owns the whole glass — a
    // terminal the player is reading is not a place to be walking behind.
    if (document.getElementById("site-tour-overlay")) return;
    if (!(this.walkKeysAtBench && WALK_KEYS.has(e.code)) &&
        active && active !== document.body && active.closest && active.closest(
      ".screen-container, .lq, .lq-world-panel, .modal-container, .in-world-terminal, .site-tour-overlay, [contenteditable]"
    )) return;

    switch (e.code) {
      case "KeyW":
      case "KeyS":
      case "KeyA":
      case "KeyD":
      case "ShiftLeft":
      case "ShiftRight":
        this.pressedKeys.add(e.code);
        this._syncKeyFlags();
        break;
      case "ArrowUp":
      case "ArrowDown":
      case "ArrowLeft":
      case "ArrowRight":
        e.preventDefault?.();
        this.pressedKeys.add(e.code);
        this._syncKeyFlags();
        break;
      case "KeyR":
      case "PageUp":
      case "KeyF":
      case "PageDown":
        if (this._canHover()) {
          if (e.code === "PageUp" || e.code === "PageDown") e.preventDefault?.();
          this.pressedKeys.add(e.code);
          this._syncKeyFlags();
        }
        break;
      case "Space":
        e.preventDefault?.();
        this.pressedKeys.add(e.code);
        this._syncKeyFlags();
        this.requestJump();
        break;
      case "KeyE":
        if (this.onInteract) {
          this.onInteract();
        }
        break;
      // No KeyX case: hologram toggling belongs to stage.js alone. Two handlers
      // on the same key used to cancel each other out.
    }
  }

  onKeyUp(e) {
    // Keyups that happened while Cmd was down never arrive, so letting go of
    // Cmd lets go of everything.
    if (e.key === "Meta") { if (this.pressedKeys.size) this.releaseKeys(); return; }
    if (this.pressedKeys.delete(e.code)) {
      this._syncKeyFlags();
    }
  }

  setColliders(colliders = []) {
    this.boxColliders = [];
    this.radialColliders = [];

    for (const c of colliders) {
      if (c.radius !== undefined) {
        this.radialColliders.push(c);
      } else if (c.minX !== undefined) {
        this.boxColliders.push(c);
      }
    }
  }

  /**
   * The height the feet stand at: the world's walking surface, lifted by any low surface drawn on it
   * (a pad, a grating, a kerb) so the feet stand on that instead of inside it.
   */
  groundAt(x, z) {
    const base = this.terrainHeightFn ? this.terrainHeightFn(x, z) : 0;
    return base + (this.walkGrid ? this.walkGrid.floorAt(x, z) : 0);
  }

  /** The scene's own solids (`walk-grid.js`); null to walk by the listed colliders alone. */
  setWalkGrid(grid) {
    this.walkGrid = grid || null;
  }

  syncFromCamera() {
    if (!this.camera) return;
    this.basePosition.copy(this.camera.position);
    this.hasBasePosition = true;
    this.euler.setFromQuaternion(this.camera.quaternion, "YXZ");
    this.euler.z = 0;
    this.velocity.set(0, 0, 0);
    if (this._canHover()) {
      const ground = this.groundAt(this.basePosition.x, this.basePosition.z);
      this.hoverOffset = Math.max(this._minHover(), Math.min(HOVER_MAX, this.basePosition.y - ground - this.eyeHeight));
    }
  }

  setMode(mode, terrainFn = null, bounds = null, colliders = [], ceilingFn = null) {
    this.mode = mode;
    // The last place's drawn solids are not this one's; the stage hands over the new map after this call.
    this.walkGrid = null;
    this.offLimits = null;
    this.vehicle = null;
    this.terrainHeightFn = terrainFn;
    this.ceilingHeightFn = ceilingFn;
    this.boundaryBounds = bounds;
    this.setColliders(colliders);
    if (!this._canHover()) {
      this.hoverOffset = 0;
    }
    this.syncFromCamera();
  }

  testBoxCollision(x, z) {
    const r = this.playerRadius;
    for (const b of this.boxColliders) {
      if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) {
        return true;
      }
    }
    return Boolean(this.walkGrid?.blocks(x, z, r));
  }

  /** Is (x, z) somewhere a body can stand: clear of every box, disc and drawn solid? */
  testCollision(x, z) {
    if (this.testBoxCollision(x, z)) return true;
    const r = this.playerRadius;
    for (const c of this.radialColliders) {
      const dx = x - c.x, dz = z - c.z, m = c.radius + r;
      if (dx * dx + dz * dz < m * m) return true;
    }
    return Boolean(this.offLimits?.(x, z, r));
  }

  resolveBoxCollisions(pos) {
    const r = this.playerRadius;
    for (const b of this.boxColliders) {
      if (pos.x + r > b.minX && pos.x - r < b.maxX && pos.z + r > b.minZ && pos.z - r < b.maxZ) {
        // Overlap distances to each edge
        const dMinX = Math.abs((pos.x + r) - b.minX);
        const dMaxX = Math.abs(b.maxX - (pos.x - r));
        const dMinZ = Math.abs((pos.z + r) - b.minZ);
        const dMaxZ = Math.abs(b.maxZ - (pos.z - r));

        const minPush = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
        if (minPush === dMinX) {
          pos.x = b.minX - r;
        } else if (minPush === dMaxX) {
          pos.x = b.maxX + r;
        } else if (minPush === dMinZ) {
          pos.z = b.minZ - r;
        } else {
          pos.z = b.maxZ + r;
        }
      }
    }

    // ONE PUSH PER BOX IS NOT ENOUGH, AND THIS IS WHAT MAKES THE PROMISE ABOVE
    // TRUE. Each box is escaped along its own shortest edge, which is right for
    // one box and can be exactly wrong for two: where two colliders overlap the
    // body from opposite sides, the second push undoes the first, so the loop
    // ends with the body still in the solid. Every step out of there is refused
    // (the slide test above asks whether the DESTINATION is clear, and from
    // inside a box nothing is), so the player oscillates between two positions
    // for ever and cannot move — which is what the nav bar's cargo anchor did
    // for as long as it stood in the 0.25 m pinch between the drum racks and
    // the freight. A pinch is a dead end however the body got into it, so if
    // the body is STILL in the solid, it steps out to the nearest clear deck
    // rather than to the nearest edge. Nothing runs here unless the player is
    // genuinely stuck.
    if (this.testCollision(pos.x, pos.z)) {
      const free = this.nearestFreeSpot(pos.x, pos.z);
      if (free) { pos.x = free.x; pos.z = free.z; }
    }
  }

  /**
   * The closest place a body of this size actually fits, searched outward in
   * rings. Null if there is none within `maxRadius`, in which case the caller
   * leaves the position alone — moving somebody somewhere arbitrary is worse
   * than leaving them where they can at least see where they are.
   */
  nearestFreeSpot(x, z, maxRadius = 3.2, step = 0.1) {
    for (let d = step; d <= maxRadius + 1e-9; d += step) {
      const n = Math.max(8, Math.round((2 * Math.PI * d) / step));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const cx = x + Math.cos(a) * d;
        const cz = z + Math.sin(a) * d;
        if (!this.testCollision(cx, cz)) return { x: cx, z: cz };
      }
    }
    return null;
  }

  resolveRadialCollisions(pos) {
    const r = this.playerRadius;
    for (const c of this.radialColliders) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const dist = Math.hypot(dx, dz);
      const minDist = c.radius + r;
      if (dist < minDist && dist > 0.0001) {
        const nx = dx / dist;
        const nz = dz / dist;
        pos.x = c.x + nx * minDist;
        pos.z = c.z + nz * minDist;
      }
    }
  }

  update(delta) {
    if (!this.enabled) return;

    const dt = Math.min(delta, 0.1);
    this.totalTime += dt;

    if (this.vehicle?.riding) {
      this.trauma = Math.max(0, this.trauma - dt * 1.6);
      this.vehicle.drive(dt, this);
      return;
    }

    // Sync basePosition and orientation with camera if teleported or uninitialized
    if (!this.hasBasePosition || (!this.holdBase && this.camera.position.distanceTo(this.basePosition) > 1.2)) {
      this.syncFromCamera();
    }

    // Stick look is a rate, not a delta: a held stick keeps turning.
    if (this.analogLook.x !== 0 || this.analogLook.y !== 0) {
      this.rotate(
        this.analogLook.x * this.lookRate.yaw * dt,
        this.analogLook.y * this.lookRate.pitch * dt
      );
    }

    this.velocity.x -= this.velocity.x * this.damping * dt;
    this.velocity.z -= this.velocity.z * this.damping * dt;

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) forward.normalize();

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    right.y = 0;
    if (right.lengthSq() > 0.0001) right.normalize();

    const moveDir = new THREE.Vector3();
    if (this.moveForward) moveDir.add(forward);
    if (this.moveBackward) moveDir.sub(forward);
    if (this.moveRight) moveDir.add(right);
    if (this.moveLeft) moveDir.sub(right);
    if (this.analogMove.y !== 0) moveDir.addScaledVector(forward, this.analogMove.y);
    if (this.analogMove.x !== 0) moveDir.addScaledVector(right, this.analogMove.x);

    if (moveDir.lengthSq() > 0.0001) {
      // A half-pushed stick walks at half speed; a key is always full throw.
      const throttle = Math.min(1, moveDir.length());
      moveDir.normalize();
      const sprinting = this.isSprinting || this.analogSprint;
      const speed = sprinting ? this.sprintSpeed : this.walkSpeed;
      this.velocity.x += moveDir.x * speed * throttle * 8.0 * dt;
      this.velocity.z += moveDir.z * speed * throttle * 8.0 * dt;
    }

    // Translate with sliding collision, in steps no longer than a wall is thick. One step of a whole
    // frame's travel (a sprint at a slow frame is 0.7 m) could start on one side of a thin wall and
    // end clear on the other, never once testing inside it.
    const b = this.boundaryBounds;
    const r = this.playerRadius;
    const clampX = x => (b ? Math.max(b.minX + r, Math.min(b.maxX - r, x)) : x);
    const clampZ = z => (b ? Math.max(b.minZ + r, Math.min(b.maxZ - r, z)) : z);
    const travel = Math.hypot(this.velocity.x, this.velocity.z) * dt;
    const steps = Math.max(1, Math.ceil(travel / 0.08));
    const sx = (this.velocity.x * dt) / steps;
    const sz = (this.velocity.z * dt) / steps;
    // A body already inside something (a teleport, a crew member stepping into it) is not moved here:
    // the push-outs below put it clear, and only then does it walk.
    for (let i = 0; i < steps; i++) {
      if (sx !== 0) {
        const nx = clampX(this.basePosition.x + sx);
        if (!this.testCollision(nx, this.basePosition.z)) this.basePosition.x = nx;
        else this.velocity.x = 0;
      }
      if (sz !== 0) {
        const nz = clampZ(this.basePosition.z + sz);
        if (!this.testCollision(this.basePosition.x, nz)) this.basePosition.z = nz;
        else this.velocity.z = 0;
      }
    }

    // Penetration push-out fallback so player can never be stuck inside a collider
    this.resolveBoxCollisions(this.basePosition);

    // Resolve radial obstacle collisions (e.g. pylons, rocks, lander) — crew discs move into the player.
    this.resolveRadialCollisions(this.basePosition);

    // Boundary constraints
    this.basePosition.x = clampX(this.basePosition.x);
    this.basePosition.z = clampZ(this.basePosition.z);

    // Vertical kinematics & jump
    const baseGroundY = this.groundAt(this.basePosition.x, this.basePosition.z);
    // Hover keys move the head up and down smoothly when hovering is allowed;
    // otherwise the offset eases back to standing height.
    const canHover = this._canHover();
    let minHover = this._minHover();
    let maxHover = HOVER_MAX;
    const ceilY = this.ceilingHeightFn
      ? this.ceilingHeightFn(this.basePosition.x, this.basePosition.z)
      : Infinity;
    if (Number.isFinite(ceilY)) {
      maxHover = Math.min(maxHover, ceilY - CEIL_CLEARANCE - baseGroundY - this.eyeHeight);
    }
    if (canHover) {
      const dir = (this.hoverUp ? 1 : 0) - (this.hoverDown ? 1 : 0);
      if (dir) {
        const fast = this.isSprinting || this.analogSprint ? 2 : 1;
        this.hoverOffset += dir * HOVER_SPEED * fast * dt;
      }
      this.hoverOffset = Math.max(minHover, Math.min(maxHover, this.hoverOffset));
    } else if (this.hoverOffset !== 0) {
      this.hoverOffset -= this.hoverOffset * Math.min(1, dt * 5);
      if (Math.abs(this.hoverOffset) < 0.002) this.hoverOffset = 0;
    }
    const targetBaseEyeY = baseGroundY + this.eyeHeight + this.hoverOffset;

    if (this.jumpHeld && this.isGrounded) {
      this.requestJump();
    }

    if (!this.isGrounded || this.verticalVelocity !== 0) {
      const prevVv = this.verticalVelocity;
      this.verticalVelocity -= this.gravity * dt;
      this.basePosition.y += this.verticalVelocity * dt;

      if (this.basePosition.y <= targetBaseEyeY) {
        this.basePosition.y = targetBaseEyeY;
        // Realistic landing shock compression proportional to fall velocity
        if (prevVv < -2.0) {
          this.landingCompression = Math.min(0.12, Math.abs(prevVv) * 0.015);
        }
        this.verticalVelocity = 0;
        this.isGrounded = true;
      }
    } else {
      // A step up onto a pad or down off a kerb is taken over a few frames, not in one jolt; the
      // ordinary rise and fall of the ground (a few centimetres a frame) is followed exactly.
      const diff = targetBaseEyeY - this.basePosition.y;
      this.basePosition.y = Math.abs(diff) > 0.06 && Math.abs(diff) < 0.6
        ? this.basePosition.y + diff * Math.min(1, dt * 16)
        : targetBaseEyeY;
    }

    if (Number.isFinite(ceilY)) {
      const maxEyeY = ceilY - CEIL_CLEARANCE;
      if (this.basePosition.y > maxEyeY) {
        this.basePosition.y = maxEyeY;
        if (this.verticalVelocity > 0) this.verticalVelocity = 0;
      }
    }

    // Dynamic recovery of landing compression and trauma decay
    if (this.landingCompression > 0) {
      this.landingCompression = Math.max(0, this.landingCompression - dt * 2.2);
    }
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 1.6);
    }

    // Natural kinematics: head-bob while walking, and recoil/trauma jitter
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const moving = horizSpeed > 0.1 && this.isGrounded;
    const isSprinting = this.isSprinting || this.analogSprint;

    if (moving && !this.reducedMotion) {
      const strideFreq = isSprinting ? 11.2 : 8.0;
      this.bobPhase += dt * strideFreq;
    }

    let bobY = 0;
    let bobX = 0;
    let bobRoll = 0;

    if (moving && !this.reducedMotion) {
      const bobAmpY = isSprinting ? 0.035 : 0.020;
      const bobAmpX = isSprinting ? 0.018 : 0.010;
      const rollAmp = isSprinting ? 0.010 : 0.005;
      bobY = Math.sin(this.bobPhase * 2) * bobAmpY;
      bobX = Math.cos(this.bobPhase) * bobAmpX;
      bobRoll = Math.sin(this.bobPhase) * rollAmp;
    }

    let shakeX = 0;
    let shakeY = 0;
    let shakePitch = 0;
    let shakeYaw = 0;
    let shakeRoll = 0;

    if (this.trauma > 0 && !this.reducedMotion) {
      const intensity = this.trauma * this.trauma;
      const t = this.totalTime;
      shakeYaw = Math.sin(t * 37) * 0.035 * intensity;
      shakePitch = Math.cos(t * 43) * 0.035 * intensity;
      shakeRoll = Math.sin(t * 31) * 0.030 * intensity;
      shakeX = Math.cos(t * 29) * 0.025 * intensity;
      shakeY = Math.sin(t * 33) * 0.025 * intensity;
    }

    // Set composite camera position
    this.camera.position.x = this.basePosition.x;
    this.camera.position.y = this.basePosition.y + bobY - this.landingCompression + shakeY;
    this.camera.position.z = this.basePosition.z;

    if (bobX !== 0 || shakeX !== 0) {
      this.camera.position.x += right.x * (bobX + shakeX);
      this.camera.position.z += right.z * (bobX + shakeX);
    }

    // Set composite camera orientation
    _eulerTemp.set(
      this.euler.x + shakePitch,
      this.euler.y + shakeYaw,
      this.euler.z + bobRoll + shakeRoll,
      "YXZ"
    );
    this.camera.quaternion.setFromEuler(_eulerTemp);
  }
}

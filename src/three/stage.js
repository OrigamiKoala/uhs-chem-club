/**
 * stage.js — The master renderer (WebGPURenderer, WebGL 2 fallback) and animation loop
 * Manages color management, quality tiers, background pausing, scene swapping ('ship' | 'world' | 'quest'),
 * and unconstrained first-person WASD navigation with physics collisions and diegetic interaction.
 */

import * as THREE from "three";
import { noteStageFrame, holdLoading, beginLoading, runWithLoading, isLoading, loadingHeld, afterLoading } from "../ui/loading-screen.js";
import { tierManager, tierAtLeast, isTouchPrimary } from "./tier.js";
import { installBake, setSunNoise } from "./bake/runtime.js";
import { balanceDaylight } from "./daylight.js";
import { ClusteredLighting } from "three/addons/lighting/ClusteredLighting.js";
import { createRenderer, warmCompile, uploadTextures, isWebGPUTier, installSmoothDraws, drawsSettled, buildingShaders } from "./gpu/renderer.js";
import { installSharedTextures } from "./gpu/shared-textures.js";
import { allArrived, expected, holdDecodes, setDecodes, whilePreparing } from "./arrivals.js";
import { freeScene, loosenSpares } from "./free-scene.js";
import { eyeAt } from "./ring.js";
import { forgetFigures } from "./npc/figures.js";
import { CLUSTERED_LIMITS } from "./lamp-pool.js";
import { PostEffects } from "./gpu/post.js";
import { noteHitchCause, hitchFrame } from "./hitch-log.js";
import { newResWindow, paceStep, newDeskPace, computeBaseDpr, crispDpr, targetFrameMs, keptTouchDpr, keepTouchDpr } from "./res-pace.js";
import { CameraRig, SHIP_ANCHORS } from "./camera-rig.js";
import { ShipInterior } from "./ship.js";
import { SHIP_BOUNDS, shipCeilingHeight } from "./ship-rooms.js";
import { createStarfield } from "./materials/starfield.js";
import { buildArenaTable } from "./arena-table.js";
import { FpsControls } from "./fps-controls.js";
import { buildWalkGrid, markStanding } from "./walk-grid.js";
import { pickAimTarget, learnWorldAimTargets } from "./aim-target.js";
import { TouchControls } from "./touch-controls.js";
import { session } from "../session.js";
import { currentWorld, worldProgress, nextQuest } from "../learn/progress.js";
import { stripMath } from "../ui/math-strip.js";
import { soundscape } from "../audio/soundscape.js";
import { gameMode } from "../game-mode.js";
import { worldUI } from "./world-ui.js";
import { markWorldOwn, visitorsMoving } from "./shadow-pace.js";
import { isLineCardOpen, advanceLineCard } from "../ui/npc-card.js";
import { Director } from "./mystery/director.js";
import { Voyage, DESTINATIONS } from "./voyage.js";
import { api } from "../api.js";

/**
 * Tone-mapping exposure per place.
 *
 * The ship is a dark interior lit by filaments; Tallow is a salt pan under flat
 * overcast, which is roughly two stops brighter in the real world. Rendering both
 * at the ship's exposure washes the crust out to white paper.
 */
const SHIP_EXPOSURE = 1.28;
const TALLOW_EXPOSURE = 0.78;   // photographed salt under a photographed sky (2026-12-23): white, with its relief and the cloud still in it
// Ligar is black stone at dusk: almost nothing bounces off it and the sun is on
// the horizon, so it takes MORE exposure than the salt pan rather than less.
const LIGAR_EXPOSURE = 1.26;
// Lanternfall is a night of ice under an aurora: pale surfaces catch what little light
// there is, so it sits a touch above the salt pan's exposure.
const LANTERNFALL_EXPOSURE = 1.12;
// Bellows is a deck above a sea of cloud under a high white sun: the cloud throws back almost
// everything it is given, so it takes LESS exposure than the salt pan, as a bright overcast does.
const BELLOWS_EXPOSURE = 0.86;
// Ember Reach is pale sinter under a sulphur haze in the afternoon: brighter ground than
// Ligar's basalt and a dimmer sky than the salt pan's, so it sits between the two.
const EMBER_EXPOSURE = 1.08;
// Mirrowen is frost shingle and grey-green water under a high white haze: pale ground, a bright sky
// and ice that throws light back, so it takes a little less exposure than Ember Reach.
const MIRROWEN_EXPOSURE = 0.9;
// Kettle is white crust under an amber haze: bright ground, so the exposure sits a little under Ember Reach's.
const KETTLE_EXPOSURE = 1.2;    // photographed brick, cinder and rust under a photographed sky (2026-12-23): dark things, in a low sun
// Teeter is white crust and pale brine under a near-white haze: the brightest ground of the Learn worlds, so it takes the least exposure.
const TEETER_EXPOSURE = 0.88;
// Verdigris is dark green water and olive peat under a low grey-green haze: mid-bright ground, so it sits between Teeter and Mirrowen.
const VERDIGRIS_EXPOSURE = 0.96;
// Brinewire is pale salt flat under a dry straw-coloured haze: bright ground, so it sits near Teeter.
const BRINEWIRE_EXPOSURE = 0.9;
// Quicklight is wet concrete and black rock under a photographed storm (2026-12-26), a low sun through the gap in it.
const QUICKLIGHT_EXPOSURE = 1.0;
const LODESTONE_EXPOSURE = 1.2;
// Thornmere is dark pitch and bark under a bright overcast: full daylight, but the ground gives little of it back, so it takes more exposure.
const THORNMERE_EXPOSURE = 0.72;
// Cinder Halo is black cinder under an ash dusk: dim ground and a low sun, so it sits near Lodestone.
const CINDERHALO_EXPOSURE = 1.12;
// Touchstone is pale stone on a bright morning, and the same sky as Brinewire's.
const TOUCHSTONE_EXPOSURE = 0.82;
// Erebus is a bright desert under a low sun: its sky and sand are lit to real
// daylight levels in erebus/atmosphere.js, so it takes less than the ship.
const EREBUS_EXPOSURE = 0.82;

/** The frame budget every scene here was built to (see `skipRefresh`). */
const FRAME_MS = 1000 / 60;
/** A refresh this close to due is drawn: vsync timestamps jitter. */
const FRAME_SLACK_MS = 2;

/**
 * EACH WORLD'S CODE IS FETCHED WHEN THE PLAYER FIRST GOES THERE, NOT WITH THE PAGE.
 * The fifteen worlds (Erebus and the fourteen Learn worlds, with the bench parts they stand) were a third of the
 * script every visitor downloaded and compiled before the ship appeared, on a first visit to the landing page as much
 * as on a visit to one world. Now a route or a flight to a world waits for `stage.loadWorld(key)` (under the loading
 * plate, or while the briefing is read), and `worldFor` builds it from there.
 */
const WORLD_MODULES = {
  erebus: () => import("./world.js").then(m => m.WorldScene),
  tallow: () => import("./tallow.js").then(m => m.prepare().then(() => m.TallowWorld)),
  ligar: () => import("./ligar.js").then(m => m.prepare().then(() => m.LigarWorld)),
  lanternfall: () => import("./lanternfall.js").then(m => m.prepare().then(() => m.LanternfallWorld)),
  bellows: () => import("./bellows.js").then(m => m.prepare().then(() => m.BellowsWorld)),
  ember: () => import("./ember.js").then(m => m.prepare().then(() => m.EmberReachWorld)),
  mirrowen: () => import("./mirrowen.js").then(m => m.prepare().then(() => m.MirrowenWorld)),
  kettle: () => import("./kettle.js").then(m => m.prepare().then(() => m.KettleWorld)),
  teeter: () => import("./teeter.js").then(m => m.prepare().then(() => m.TeeterWorld)),
  verdigris: () => import("./verdigris.js").then(m => m.prepare().then(() => m.VerdigrisWorld)),
  brinewire: () => import("./brinewire.js").then(m => m.prepare().then(() => m.BrinewireWorld)),
  quicklight: () => import("./quicklight.js").then(m => m.prepare().then(() => m.QuicklightWorld)),
  lodestone: () => import("./lodestone.js").then(m => m.prepare().then(() => m.LodestoneWorld)),
  thornmere: () => import("./thornmere.js").then(m => m.prepare().then(() => m.ThornmereWorld)),
  cinderhalo: () => import("./cinderhalo.js").then(m => m.prepare().then(() => m.CinderHaloWorld)),
  touchstone: () => import("./touchstone.js").then(m => m.prepare().then(() => m.TouchstoneWorld)),
};
/** Behind the loading plate, while shaders are being built: one frame this often (`draw`). */
const HELD_FRAME_MS = 250;
const worldClasses = {};
const worldLoads = {};
/** Whose photographs a world wears besides its own (`verify:residency` reads the worlds' code and holds this list to it): kept while it stands. */
export const BORROWS = {
  lanternfall: ["tallow"], ember: ["tallow"], brinewire: ["bellows", "ember", "tallow", "verdigris"], cinderhalo: ["quicklight"], ligar: ["kettle", "quicklight"],
  lodestone: ["verdigris", "quicklight", "mirrowen"], mirrowen: ["quicklight"], quicklight: ["mirrowen"], teeter: ["cinderhalo"], thornmere: ["lanternfall", "verdigris", "brinewire", "kettle"],
  touchstone: ["brinewire", "mirrowen", "quicklight", "tallow", "teeter", "verdigris"]
};
/** Whether the picture at `url` belongs to, or is lent to, one of the worlds `keys`. */
const wornIn = (keys, url) => keys.some(k => [k, ...(BORROWS[k] || [])].some(f => url.includes(`/${f}/`)));
/** Where the stage keeps each world while it is built. */
const WORLD_PROPS = {
  erebus: "worldScene", tallow: "tallowWorld", ligar: "ligarWorld", lanternfall: "lanternfallWorld",
  bellows: "bellowsWorld", ember: "emberWorld", mirrowen: "mirrowenWorld", kettle: "kettleWorld",
  teeter: "teeterWorld", verdigris: "verdigrisWorld", brinewire: "brinewireWorld", quicklight: "quicklightWorld",
  lodestone: "lodestoneWorld", thornmere: "thornmereWorld", cinderhalo: "cinderhaloWorld", touchstone: "touchstoneWorld"
};

/**
 * The bridge directory board, as `ship.js` builds it: a 1.8 x 1.0125 m plate
 * hung at eye level 1.4 m in front of where a player stands on the bridge.
 * `fitClubHolo` scales it from these so the whole board is inside the glass.
 */
const CLUB_HOLO_W = 1.8;
const CLUB_HOLO_H = 1.0125;
const CLUB_HOLO_VIEW_DIST = 1.4;

class Stage {
  constructor() {
    this.canvas = null;
    this.renderer = null;
    this.camera = null;
    this.cameraRig = null;
    this.fpsControls = null;
    this.touchControls = null;
    this.isTouch = false;
    this.lastTouchSync = 0;

    this.shipScene = null;
    this.shipInterior = null;
    this.worldScene = null;
    this.tallowWorld = null;
    this.ligarWorld = null;
    this.lanternfallWorld = null;
    this.bellowsWorld = null;
    this.emberWorld = null;
    this.mirrowenWorld = null;
    this.kettleWorld = null;
    this.teeterWorld = null;
    this.verdigrisWorld = null;
    this.brinewireWorld = null;
    this.quicklightWorld = null;
    this.lodestoneWorld = null;
    this.thornmereWorld = null;
    this.cinderhaloWorld = null;
    this.touchstoneWorld = null;
    // Whichever world the player is standing on. `mode === "world"` renders this
    // one; there is never more than one live at a time.
    this.activeWorld = null;
    this.activeQuestScene = null;
    this.activeQuestViewer = null;
    this.fight = null; // an assault that has the view (`learn/fight/`)

    /** Worlds taken down since they were last here (`freeWorld`): what they are built from has to be brought back. */
    this._freed = new Set();
    this._newestWorld = null;
    this._decodeHold = null;

    this.starfield = null;
    this.isPaused = false;
    // THREE.Timer (THREE.Clock is deprecated since r18x): stepped once a frame in render(), in seconds.
    this.clock = new THREE.Timer();
    this._drawFrame = 0;
    this._lastActivityAt = typeof performance !== "undefined" ? performance.now() : Date.now();
    this._windowFocused = typeof document !== "undefined" ? document.hasFocus?.() !== false : true;
    this._lastFrameMs = FRAME_MS;
    this._lastCamPos = new THREE.Vector3();
    this._lastCamQuat = new THREE.Quaternion();
    this.mode = "ship"; // 'ship' | 'world' | 'quest'
  }

  init({ defer = false } = {}) {
    this.canvas = document.getElementById("webgl-canvas");
    if (!this.canvas) return;

    if (!this._tierInitDone) {
      this._tierInitDone = true;
      tierManager.init();
      tierManager.subscribe((tier) => this.applyTierSettings(tier));
      // Automated browsers only (tools/perf-load.mjs reads draw and pipeline counts through it).
      if (typeof navigator !== "undefined" && navigator.webdriver) { window.__avalonStage = this; window.__avalonSession = session; }
    }
    if (tierManager.currentTier === "T1" || defer) {
      return; // Skip WebGL initialization on T1 or deferred signed-out landing until needed
    }

    holdLoading(this._setupWebGL());
  }

  /**
   * Build the renderer and the ship. Async because `WebGPURenderer` has to
   * find its device first; resolves when the stage can draw (or has dropped
   * to 3D Off because neither WebGPU nor WebGL 2 would start). `this.ready`
   * is the same promise, for a route that must wait for it.
   */
  _setupWebGL() {
    if (this.renderer) return Promise.resolve();
    if (!this.ready) this.ready = this._buildStage();
    return this.ready;
  }

  async _buildStage() {
    let renderer;
    try {
      renderer = await createRenderer({
        canvas: this.canvas,
        antialias: tierAtLeast("T3"),
        disableMSAAOnWebGPU: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping
      });
    } catch (e) {
      console.error("3D could not start; switching to 3D Off.", e);
      this.ready = null;
      tierManager.setTier("T1");
      return;
    }

    // 1. Perspective Camera
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    this.camera.position.copy(SHIP_ANCHORS.bridge.pos);
    this.camera.lookAt(SHIP_ANCHORS.bridge.target);
    this.camera.updateMatrixWorld(true);

    // 2. The renderer (gpu/renderer.js): ACES and sRGB are applied in each material.
    this.renderer = renderer;
    // Behind the loading plate, shaders are built without waiting for frames nobody sees (gpu/renderer.js hurryNextYield).
    renderer.userData.unseen = loadingHeld;
    // Nothing new on screen stops a frame for its shaders (gpu/renderer.js installSmoothDraws).
    installSmoothDraws(this.renderer);
    // A picture is sent to the graphics card once, however many materials wear it, and its decoded copy is not kept.
    installSharedTextures(this.renderer);
    if (isTouchPrimary()) setDecodes(3);
    this.isWebGPUTier = isWebGPUTier(this.renderer);
    // Clustered Forward+ lighting on desktop WebGPU: every lamp in a world can hold its own real PointLight
    // without recompiling materials when lamps toggle. WebGL 2 and touch devices keep the fixed LampPool.
    if (this.isWebGPUTier) {
      this.renderer.lighting = new ClusteredLighting(
        CLUSTERED_LIMITS.maxLights,
        CLUSTERED_LIMITS.tileSize,
        CLUSTERED_LIMITS.zSlices,
        CLUSTERED_LIMITS.maxLightsPerCluster
      );
    }
    this.renderer.setSize(width, height);
    // TRAA + GTAO (gpu/post.js): WebGPU desktop tier only, at 3D On (applyTierSettings).
    this.post = this.isWebGPUTier ? new PostEffects(this.renderer) : null;
    this.applyTierSettings(tierManager.currentTier);
    this.renderer.toneMappingExposure = SHIP_EXPOSURE;

    // Contact shadows are a T4 enhancement. Every world light already asks for
    // them; without this they were simply never drawn. A phone runs T4 without
    // them: soft shadow maps are the one T4 feature a mobile GPU cannot hold
    // 60fps through, and losing them costs far less than losing the tier.
    if (tierAtLeast("T4") && !isTouchPrimary()) {
      this.renderer.shadowMap.enabled = true;
      // r18x removed PCFSoftShadowMap from WebGPURenderer (it fell back to PCF with a warning); PCF there is
      // already filtered, and each light's shadow.radius softens it.
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
    }

    // 3. Persistent Ship Scene
    // Yield a macrotask so queued pointer events can reach the loading crystal worker between heavy boot steps.
    const yieldInput = () => new Promise(r => setTimeout(r, 0));
    await yieldInput();
    this.shipScene = new THREE.Scene();
    this.shipScene.background = new THREE.Color(0x020203);

    // Its light is baked (ship/light.js): no lamp, sky or environment is in the scene.
    await yieldInput();

    this.shipScene.add(this.camera);

    // Starfield
    const starCount = tierAtLeast("T3") ? 9000 : 4000;
    this.starfield = createStarfield(starCount, 600);
    this.shipScene.add(this.starfield);

    await yieldInput();

    // Ship Interior Model (time-sliced so pointermove stays responsive during boot)
    this.shipInterior = await ShipInterior.createAsync(this.shipScene, yieldInput, this.renderer);

    await yieldInput();

    // Sync in-world 3D displays with session state
    const syncShipDisplays = () => {
      if (!this.shipInterior) return;
      const world = currentWorld();
      const prog = worldProgress(world);
      const next = nextQuest(world);
      const questData = {
        title: world?.world || "Star map",
        cleared: prog.questsComplete,
        total: prog.liveTotal,
        next: next ? `NEXT: ${stripMath(next.title)}` : ""
      };

      const standingsData = {
        teams: [],
        chatter: ''
      };

      const inventoryData = {
        count: Array.isArray(session.inventory) ? session.inventory.length : 0,
        max: 8,
        trinket: session.player?.trinket || 'SPECTROMETER'
      };

      this.shipInterior.updateDisplays(questData, standingsData, inventoryData);
      const isAuthed = Boolean(session.token && session.player);
      this.shipInterior.clubHoloClosed = session.hasFlag("clubHoloClosed");
      this.shipInterior.starmapHoloClosed = session.hasFlag("starmapHoloClosed");
      this.shipInterior.commsHoloClosed = session.hasFlag("commsHoloClosed");
      const showHolo = isAuthed && !this.shipInterior.clubHoloClosed;
      this.shipInterior.setClubHoloVisible(showHolo, true);
      const showStarmapHolo = !this.shipInterior.starmapHoloClosed;
      this.shipInterior.setStarmapHoloVisible(showStarmapHolo, true);
      const showCommsHolo = !this.shipInterior.commsHoloClosed;
      this.shipInterior.setCommsHoloVisible(showCommsHolo, true);
      if (this.fpsControls) {
        this.fpsControls.enabled = isAuthed && tierManager.is3D();
      }
      // Signing in raises the HUD nav, which is 40px taller on a phone. The
      // board has to be re-fitted under it, not just at boot.
      this.fitClubHolo();
    };

    session.subscribe(() => {
      syncShipDisplays();
    });
    syncShipDisplays();

    // Camera Rig
    this.cameraRig = new CameraRig(this.camera);
    this.cameraRig.isLocked = () => Boolean(this.voyage && this.voyage.holdsCamera());

    // 4. First-person WASD controls with collision sliding and interaction
    this.fpsControls = new FpsControls(this.camera, this.canvas);
    this.fpsControls.enabled = Boolean(session.token && session.player) && tierManager.is3D();
    this.fpsControls.canPointerLock = () => {
      if (!tierManager.is3D()) return false;
      if (this.mode === "quest" || this.activeQuestViewer || this.fight) return false;
      if (this._walkSuspended || isLoading()) return false;
      if (this.director?.active) return false;
      if (this.mode === "ship") {
        const canMove = Boolean(session.token && session.player);
        const scripted = Boolean(this.voyage && this.voyage.aboard && this.voyage.holdsCamera());
        if (!canMove || scripted) return false;
      }
      return true;
    };

    // On a phone the mouse path stands down and the twin sticks take over.
    this.isTouch = isTouchPrimary();
    if (this.isTouch) {
      document.body.classList.add("touch-primary");
      this.fpsControls.touchMode = true;
      this.touchControls = new TouchControls(this.fpsControls);
    }

    this.fpsControls.setMode(
      "ship",
      null,
      SHIP_BOUNDS,
      this.shipInterior.getActiveColliders(),
      shipCeilingHeight
    );

    await yieldInput();
    this.fpsControls?.setWalkGrid(this.walkGridFor(this.shipInterior));
    await yieldInput();

    // The Avalon's flights between worlds (T4): turning to the canopy, the
    // jump, the approach, the landing and the walk out through the airlock.
    this.voyage = new Voyage(this);

    // [E] acts on what the player is LOOKING at, the same thing the prompt
    // names — both read `aimedInteraction`, so they cannot disagree.
    this.fpsControls.onInteract = () => {
      if (!tierManager.is3D()) return;
      // A crew member's lines are on screen: [E] reads on, and closes after the last.
      if (isLineCardOpen()) { advanceLineCard(); return; }
      this.aimedInteraction()?.act?.();
    };

    // 5. Bind Events & Lifecycle
    this._onResize = this.onResize.bind(this);
    window.addEventListener("resize", this._onResize);
    // A phone collapsing its address bar fires this and not `resize`.
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", this._onResize);
    }
    window.addEventListener("orientationchange", () => setTimeout(this._onResize, 120));
    document.addEventListener("visibilitychange", this.onVisibilityChange.bind(this));
    const wake = () => { this._lastActivityAt = typeof performance !== "undefined" ? performance.now() : Date.now(); };
    for (const ev of ["keydown", "pointerdown", "wheel", "touchstart"]) {
      window.addEventListener(ev, wake, { passive: true });
    }
    // Moving the pointer over the page's own panels changes nothing in the 3D, so it does not hold the stage at full
    // rate (reading a bench's card with the mouse moving kept every pass running 60 times a second). Over the canvas
    // (hover, aim, a 3D bench's grab cursor) or with a button held (a drag), it does.
    window.addEventListener("pointermove", (e) => { if (e.target === this.canvas || e.buttons || document.pointerLockElement === this.canvas) wake(); }, { passive: true });
    window.addEventListener("focus", () => { this._windowFocused = true; wake(); });
    window.addEventListener("blur", () => { this._windowFocused = false; });
    this.onResize();

    // Global 'X' key handler to close and open any holographic display
    let lastXPress = 0;
    const handleKeyX = () => {
      const now = Date.now();
      if (now - lastXPress < 150) return;
      lastXPress = now;
      this.toggleAnyHolo();
    };

    window.addEventListener("keydown", (e) => {
      if (!tierManager.is3D()) return;
      const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select" || document.activeElement?.isContentEditable) return;
      const modal = document.getElementById("modal-container");
      if (modal && !modal.classList.contains("hidden")) return;

      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "x" || e.key === "X" || e.code === "KeyX") {
        handleKeyX();
      }
    });

    // Pointer click on the Close badge a holo screen draws. A press anywhere
    // else on the screen is not a dismissal: the whole surface used to be one
    // close button, so reading the board — or steadying the view with a click
    // — took it away, and the badge in the corner was decoration.
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const hitCloseBadge = (group) => {
      const hits = raycaster.intersectObjects(group.children, true);
      for (const hit of hits) {
        const rect = hit.object?.material?.map?.userData?.closeRect;
        if (!rect || !hit.uv) continue;
        if (hit.uv.x >= rect.u0 && hit.uv.x <= rect.u1 &&
            hit.uv.y >= rect.v0 && hit.uv.y <= rect.v1) return true;
      }
      return false;
    };
    if (this.canvas) {
      this.canvas.addEventListener("pointerup", (e) => {
        if (!tierManager.is3D() || this.mode !== "ship" || !this.camera) return;
        // Measured off the canvas, not the window: on a phone the drawing
        // buffer tracks the visual viewport, which is shorter than the window
        // while the address bar is up, and window-relative NDC would aim the
        // ray below where the finger actually landed.
        const r = this.canvas.getBoundingClientRect();
        mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
        raycaster.setFromCamera(mouse, this.camera);
        if (this.shipInterior?.isClubHoloVisible() && this.shipInterior.clubHoloGroup) {
          if (hitCloseBadge(this.shipInterior.clubHoloGroup)) {
            this.closeClubHolo();
            return;
          }
        }
        if (this.shipInterior?.isStarmapHoloVisible() && this.shipInterior.starmapHoloGroup) {
          if (hitCloseBadge(this.shipInterior.starmapHoloGroup)) {
            this.closeStarmapHolo();
            return;
          }
        }
        if (this.shipInterior?.isCommsHoloVisible() && this.shipInterior.commsHoloGroup) {
          if (hitCloseBadge(this.shipInterior.commsHoloGroup)) {
            this.closeCommsHolo();
            return;
          }
        }
      });
    }

    // 6. Build the ship's shaders under the loading plate (a slice at a time, gpu/renderer.js warmCompile), then
    // warm the post-effects passes (GTAO + TRAA) before starting the loop so frame 1 never stalls on offscreen pipelines.
    await yieldInput();
    // Unless the page was opened on a world: then the ship is not what the player is waiting to see, and its own come after the world's.
    const bridge = warmCompile(this.renderer, this.shipScene, this.camera, this.shipScene, { background: this.shipLater }).catch(() => {});
    if (!this.shipLater) await bridge;
    await yieldInput();
    this.post?.warm(this.shipLater ? new THREE.Scene() : this.shipScene, this.camera);
    this.renderer.setAnimationLoop(this.render.bind(this));
    // The rooms that are out of sight now, before the player walks to them.
    warmCompile(this.renderer, this.shipScene, this.camera, this.shipScene, { hidden: true, background: true });
  }

  closeClubHolo() {
    let wasVisible = false;
    if (this.shipInterior && this.shipInterior.isClubHoloVisible?.()) {
      this.shipInterior.closeClubHolo();
      wasVisible = true;
    } else if (this.shipInterior) {
      this.shipInterior.closeClubHolo();
    }
    session.setFlag("clubHoloClosed", true);
    window.dispatchEvent(new CustomEvent("club-holo:close"));
    if (wasVisible) {
      soundscape.playNavRelayClick?.();
    }
  }

  openClubHolo() {
    let wasHidden = false;
    if (this.shipInterior && !this.shipInterior.isClubHoloVisible?.()) {
      this.shipInterior.openClubHolo();
      wasHidden = true;
    } else if (this.shipInterior) {
      this.shipInterior.openClubHolo();
    }
    session.setFlag("clubHoloClosed", false);
    window.dispatchEvent(new CustomEvent("club-holo:open"));
    if (wasHidden) {
      soundscape.playNavRelayClick?.();
    }
  }

  toggleClubHolo() {
    if (this.isClubHoloVisible()) {
      this.closeClubHolo();
    } else {
      this.openClubHolo();
    }
    return this.isClubHoloVisible();
  }

  isClubHoloVisible() {
    if (this.shipInterior?.isClubHoloVisible) {
      return this.shipInterior.isClubHoloVisible();
    }
    return !session.hasFlag("clubHoloClosed");
  }

  closeStarmapHolo() {
    let wasVisible = false;
    if (this.shipInterior && this.shipInterior.isStarmapHoloVisible?.()) {
      this.shipInterior.closeStarmapHolo();
      wasVisible = true;
    } else if (this.shipInterior) {
      this.shipInterior.closeStarmapHolo();
    }
    session.setFlag("starmapHoloClosed", true);
    window.dispatchEvent(new CustomEvent("starmap-holo:close"));
    if (wasVisible) {
      soundscape.playNavRelayClick?.();
    }
  }

  openStarmapHolo() {
    let wasHidden = false;
    if (this.shipInterior && !this.shipInterior.isStarmapHoloVisible?.()) {
      this.shipInterior.openStarmapHolo();
      wasHidden = true;
    } else if (this.shipInterior) {
      this.shipInterior.openStarmapHolo();
    }
    session.setFlag("starmapHoloClosed", false);
    window.dispatchEvent(new CustomEvent("starmap-holo:open"));
    if (wasHidden) {
      soundscape.playNavRelayClick?.();
    }
  }

  toggleStarmapHolo() {
    if (this.isStarmapHoloVisible()) {
      this.closeStarmapHolo();
    } else {
      this.openStarmapHolo();
    }
    return this.isStarmapHoloVisible();
  }

  isStarmapHoloVisible() {
    if (this.shipInterior?.isStarmapHoloVisible) {
      return this.shipInterior.isStarmapHoloVisible();
    }
    return !session.hasFlag("starmapHoloClosed");
  }

  closeCommsHolo() {
    session.setFlag("commsHoloClosed", true);
    if (this.shipInterior?.closeCommsHolo) {
      this.shipInterior.closeCommsHolo();
      soundscape.playNavRelayClick?.();
    }
  }

  openCommsHolo() {
    session.setFlag("commsHoloClosed", false);
    if (this.shipInterior?.openCommsHolo) {
      this.shipInterior.openCommsHolo();
      soundscape.playNavRelayClick?.();
    }
  }

  toggleCommsHolo() {
    if (this.isCommsHoloVisible()) {
      this.closeCommsHolo();
    } else {
      this.openCommsHolo();
    }
    return this.isCommsHoloVisible();
  }

  isCommsHoloVisible() {
    if (this.shipInterior?.isCommsHoloVisible) {
      return this.shipInterior.isCommsHoloVisible();
    }
    return !session.hasFlag("commsHoloClosed");
  }

  toggleAnyHolo() {
    if (this.mode === "ship" && this.camera) {
      const px = this.camera.position.x;
      const pz = this.camera.position.z;
      const distBridge = Math.hypot(px - 0, pz - 1.2);
      const distStarmap = Math.hypot(px - 3.2, pz - 1.8);
      const distComms = Math.hypot(px - (-3.35), pz - (-6.1));

      if (window.location.hash.includes("leaderboard") || distComms < 3.0) {
        this.toggleCommsHolo();
        return;
      }
      if (window.location.hash.includes("starmap")) {
        this.toggleStarmapHolo();
        return;
      }
      if (window.location.hash.includes("bridge")) {
        this.toggleClubHolo();
        return;
      }

      if (distComms < distBridge && distComms < distStarmap) {
        this.toggleCommsHolo();
      } else if (distStarmap < distBridge) {
        this.toggleStarmapHolo();
      } else {
        this.toggleClubHolo();
      }
    } else if (window.location.hash.includes("leaderboard")) {
      this.toggleCommsHolo();
    } else if (window.location.hash.includes("starmap")) {
      this.toggleStarmapHolo();
    } else {
      this.toggleClubHolo();
    }
  }

  applyTierSettings(tier) {
    if (tier === "T1") {
      if (this.renderer) {
        this.renderer.setAnimationLoop(null);
      }
      if (this.fpsControls) {
        this.fpsControls.enabled = false;
        this.fpsControls.releaseKeys?.();
        this.fpsControls.hidePrompt();
        this.fpsControls.exitPointerLock();
      }
      this.touchControls?.setVisible(false);
      return;
    }
    if (!this.renderer) {
      // Turning 3D on builds the renderer and the ship: do it under the loading plate.
      runWithLoading(() => this._setupWebGL());
      return;
    }
    this.renderer.setAnimationLoop(this.render.bind(this));
    // A phone's devicePixelRatio is commonly 3; rendering the walk at even 2x
    // there is four times the pixels of 1x for no visible gain on a 6-inch
    // panel, and it is the difference between 60fps and 30. A Retina laptop is
    // held to 1.5 for the same reason: with 4x MSAA on, 2x is 1.8 times the
    // pixels of 1.5 for an edge the eye cannot tell apart at arm's length.
    const dpr = window.devicePixelRatio || 1;
    const maxDpr = computeBaseDpr(dpr, window.innerWidth, window.innerHeight, {
      allowHighDpr: tierAtLeast("T3", tier),
      isWebGPU: Boolean(this.isWebGPUTier)
    });
    this.baseDpr = maxDpr;
    this.worldDpr = maxDpr;
    this.resWindow = null;
    this.renderer.setPixelRatio(maxDpr);
    if (this._sharp) { this._sharp = null; this.sharpen(Boolean(this.activeQuestScene?.userData.crisp)); }
    // TRAA + GTAO are what the WebGPU port is for: on at 3D On on a desktop WebGPU machine (this.post exists only
    // there). A phone's GPU cannot hold 60fps through the extra full-screen passes. Their cost is kept down in
    // gpu/post.js, not by switching them off.
    if (this.post) this.post.enabled = tierAtLeast("T4", tier) && !isTouchPrimary();
  }

  /**
   * RESOLUTION IS THE ONE THING A WORLD MAY GIVE BACK WHEN A MACHINE CANNOT
   * HOLD ITS FRAME RATE. Walking a world is the heaviest thing this app draws,
   * and a frame that misses its vsync is a frame shown twice, which is what
   * makes a walk judder. So on a planet the pixel ratio may step down by a
   * quarter (never below 1 on a high-density screen, 0.8 on a 1x one) when the
   * machine keeps missing frames.
   *
   * ON A DESKTOP NEVER IN SIGHT. The step is noted, and put on behind the loading
   * plate of the next visit to that world (res-pace.js newDeskPace): in the
   * middle of a walk it is the whole picture going soft at once.
   *
   * IT ONLY STEPS DOWN, AND ONLY FOR A STEADY SHORTFALL. Changing the ratio
   * reallocates the canvas and, at 3D On, every post-effect buffer (about
   * 70 MB): that is itself a freeze. It used to judge the mean frame time of
   * 45 frames, so two one-off slow frames (a shader, a texture) tipped it, and
   * it stepped back up after 20 s to see if the machine had recovered. On a
   * laptop that runs hot (a fanless MacBook Air throttles a few minutes in)
   * that was a freeze down, twenty seconds, a freeze up, slow again, a freeze
   * down: the "freezes every so often" while walking. Now a window of 60 frames
   * is slow only when more than a fifth of its frames were late (a frame rate
   * under about 50), which one-off spikes never reach, and a step down stays
   * for the rest of the visit. Back aboard ship it is full resolution again.
   * The first five seconds on a planet are not judged: that is textures
   * uploading, not the machine.
   *
   * ON A PHONE A WORLD'S STEP IS KEPT (res-pace.js keptTouchDpr): the next
   * visit lands at that ratio, so the resize happens as the player arrives
   * rather than a few seconds into the walk, every visit.
   */
  paceResolution(delta, onPlanet) {
    if (!this.renderer || !this.baseDpr) return;
    const base = this.baseDpr;
    if (!this.isTouch) { this.paceUnseen(delta, onPlanet); return; }
    if (!onPlanet) {
      if (this.worldDpr !== base) this.setWorldDpr(base);
      this.resWindow = null;
      return;
    }
    const world = this.activeWorld?.scene?.name || null;
    if (!this.resWindow) {
      this.resWindow = newResWindow();
      const kept = keptTouchDpr(world, base);
      if (kept !== null && kept < this.worldDpr) this.setWorldDpr(kept);
    }
    const next = paceStep(this.resWindow, delta, this.worldDpr, base);
    if (next !== null) {
      this.setWorldDpr(next);
      if (world) keepTouchDpr(world, next);
    }
  }

  /** A bench read for its scales is drawn at the screen's own sharpness (res-pace.js crispDpr): on as it opens, off as it is left, each with the whole picture changing. */
  sharpen(on) {
    if (!this.renderer || !this.post || this.isTouch || on === Boolean(this._sharp)) return;
    if (on) this._sharp = { was: this.worldDpr };
    const to = on ? crispDpr(window.devicePixelRatio, window.innerWidth, window.innerHeight) : this._sharp.was;
    if (!on) { this._sharp = null; this.post.dropCrisp(); }
    this.setWorldDpr(Math.max(1, to));
  }

  /** The desktop's pacing: judged on the walk, changed only behind a loading plate. */
  paceUnseen(delta, onPlanet) {
    if (this._sharp) { this.resWindow = null; return; }
    const v = this.voyage, base = this.baseDpr, desk = this.deskPace || (this.deskPace = newDeskPace());
    const world = this.activeWorld?._worldKey || (v?.aboard ? v.dest?.key || v.parked?.key : null) || null;
    const to = desk.ratio({ hidden: isLoading(), world, cur: this.worldDpr, base });
    if (to !== null) this.setWorldDpr(to);
    if (!onPlanet || isLoading()) { this.resWindow = null; return; }
    const next = paceStep(this.resWindow || (this.resWindow = newResWindow()), delta, this.worldDpr, base);
    if (next !== null) desk.note(world, next);
  }

  setWorldDpr(v) {
    if (v === this.worldDpr) return;
    noteHitchCause(`resolution ${this.worldDpr} -> ${v}`);
    this.worldDpr = v;
    this.renderer.setPixelRatio(v);
  }

  onResize() {
    if (!this.renderer || !this.camera) return;
    // `visualViewport` is what is actually visible once a phone's toolbars are
    // accounted for. Sizing to innerWidth/innerHeight there renders a canvas
    // taller than the window and the horizon sits off the bottom of the glass.
    const vv = window.visualViewport;
    const width = Math.round(vv && this.isTouch ? vv.width : window.innerWidth);
    const height = Math.round(vv && this.isTouch ? vv.height : window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const nextBase = computeBaseDpr(window.devicePixelRatio || 1, width, height, {
      allowHighDpr: tierAtLeast("T3", tierManager.currentTier),
      isWebGPU: Boolean(this.isWebGPUTier)
    });
    if (this._sharp) {
      // The window was resized over a bench: its own ratio again, and the world's for when it is left.
      this._sharp.was = Math.min(this._sharp.was || nextBase, nextBase);
      this.baseDpr = nextBase;
      this.setWorldDpr(crispDpr(window.devicePixelRatio, width, height));
    } else if (nextBase !== this.baseDpr) {
      this.baseDpr = nextBase;
      this.worldDpr = this.worldDpr ? Math.min(this.worldDpr, nextBase) : nextBase;
      this.renderer.setPixelRatio(this.worldDpr);
    }
    this.renderer.setSize(width, height);
    this.fitClubHolo(width, height);
  }

  /**
   * Size the bridge directory board so the whole of it is inside the glass.
   *
   * It is a fixed plate in the room, and a window narrower than the one it was
   * laid out for cropped its left and right edges — you could not read the
   * columns or reach the Close badge. The camera's vertical field is fixed, so
   * how many metres the glass spans at the board's standing distance is a
   * matter of arithmetic; the board is scaled to fit inside that, minus the
   * HUD, which covers the top of the view and is not part of the picture.
   *
   * It never scales above 1: the board is drawn at the size it was designed at
   * whenever there is room for it.
   */
  fitClubHolo(w, h) {
    if (!this.camera || !this.shipInterior?.setClubHoloScale) return;
    const width = w || window.innerWidth;
    const height = h || window.innerHeight;
    if (!width || !height) return;

    // Metres of world, at the board's distance, per pixel of glass.
    const visibleH = 2 * CLUB_HOLO_VIEW_DIST * Math.tan((this.camera.fov * Math.PI) / 360);
    const mPerPx = visibleH / height;

    let hudPx = 0;
    const hudEl = document.getElementById("hud");
    if (hudEl) hudPx = hudEl.getBoundingClientRect().height || 0;

    const margin = Math.max(16, Math.min(width, height) * 0.04);
    // The board is hung at eye level, so it grows equally above and below the
    // centre line: whatever the HUD takes off the top is taken off both halves.
    const halfPx = Math.max(40, height / 2 - hudPx - margin);
    const allowH = 2 * halfPx * mPerPx;
    const allowW = Math.max(0, width - margin * 2) * mPerPx;

    const scale = Math.min(1, allowW / CLUB_HOLO_W, allowH / CLUB_HOLO_H);
    this.shipInterior.setClubHoloScale(Math.max(0.25, scale));
  }

  /**
   * Raise or lower the twin sticks. The walk owns the screen only when it is
   * the foreground: a deployed chamber, an in-world terminal or a cinematic
   * takes the sticks away, and a push held through that transition is released
   * rather than left stuck on.
   *
   * Throttled, because it asks the DOM a question and the answer changes at
   * the speed of navigation, not of frames.
   */
  syncTouchControls(now = (typeof performance !== 'undefined' ? performance.now() : Date.now()), force = false) {
    if (!force && now - this.lastTouchSync < 200) return;
    this.lastTouchSync = now;

    // Driven from here rather than from each entry point so no scene swap can
    // forget it; the class is read by CSS, not per frame.
    if (!this.touchControls) return;

    // A bench DEPLOYED on a world the player walked to leaves them on their
    // feet (see `setQuestScene`), so the sticks stay up there too. A chamber
    // that brings its own room has no ground to walk and still takes them away.
    const onFeet = this.mode !== "quest" || Boolean(this.activeQuestViewer?.inWorld);
    const walking = Boolean(
      this.fpsControls &&
      this.fpsControls.enabled &&
      onFeet &&
      tierAtLeast("T3")
    );
    const show = walking && !TouchControls.overlayBlocking();
    this.touchControls.setVisible(show);
    if (show) {
      const prompt = this.fpsControls.promptEl;
      // The prompt reads `[E]` on every device now — the stick key is engraved
      // with the same legend — so this is the one string to look for.
      const offered = Boolean(
        this.fpsControls.promptVisible &&
        prompt &&
        prompt.textContent.includes("[E]")
      );
      this.touchControls.setInteractAvailable(offered);
    }
  }

  onVisibilityChange() {
    this.isPaused = document.hidden;
    // Coming back to the tab, the time away is not one long frame.
    if (!this.isPaused) this.clock.reset();
  }

  /**
   * Fetch the code of the world for `key`, and what it is built from; resolves when `worldFor(key)` can build it. For a world that was taken
   * down (`freeWorld`), what it is built from is brought back.
   */
  loadWorld(key) {
    if (!key || !WORLD_MODULES[key] || this.worldLoaded(key)) return Promise.resolve();
    if (!worldLoads[key]) {
      const code = worldClasses[key] ? Promise.resolve(worldClasses[key]) : WORLD_MODULES[key]();
      const back = this._freed.has(key) ? this.renderer?.userData.pictures?.recall(url => wornIn([key], url)) : null;
      worldLoads[key] = whilePreparing(Promise.all([code, back])).then(
        ([W]) => { worldClasses[key] = W; this._freed.delete(key); worldLoads[key] = null; },
        e => { worldLoads[key] = null; throw e; }
      );
    }
    return worldLoads[key];
  }

  /** True when `worldFor(key)` can give that world now (it stands, or its code and pictures are here). */
  worldLoaded(key) {
    return !WORLD_MODULES[key] || this.hasWorld(key) || Boolean(worldClasses[key] && !this._freed.has(key));
  }

  /** The class of a Learn world whose code has been fetched, or null (and the fetch is started). */
  worldClass(key) {
    if (this.worldLoaded(key)) return worldClasses[key];
    console.warn(`World "${key}" was asked for before its code was fetched (stage.loadWorld).`);
    this.loadWorld(key).catch(() => {});
    return null;
  }

  /** True once the world for `key` has been built (building one is the slow part of going there). */
  hasWorld(key) {
    return Boolean(WORLD_PROPS[key] && this[WORLD_PROPS[key]]);
  }

  /** The built world for `key`, or null without building it. */
  builtWorld(key) {
    return this.hasWorld(key) ? this[WORLD_PROPS[key]] : null;
  }

  /**
   * The built world a voyage can fly to, by key — built on first use, the
   * same instance the walk uses, so the ground the ship lands on is the
   * ground the player then stands on. `flown`: the voyage is about to show it, and does its own waiting for it (`_readyAll`).
   */
  worldFor(key, { flown = false } = {}) {
    const prop = WORLD_PROPS[key];
    if (!this.renderer || !prop) return null;
    if (!this[prop]) {
      const W = this.worldClass(key);
      if (!W) return null;
      // While another world still stands, this one's pictures wait undecoded: `tidyWorlds` lets them in once that one is gone.
      if (!this._decodeHold && Object.values(WORLD_PROPS).some(p => this[p])) this._decodeHold = holdDecodes();
      this._newestWorld = key;
      const world = new W(this.renderer);
      // The world's air and roof shade go on whatever arrives later before its shader is built (`warmCompileNow`).
      if (world.dressLate) world.scene.userData.dressLate = root => world.dressLate(root);
      this[prop] = this.warmWorld(world, key, flown);
    }
    return this[prop];
  }

  /**
   * ONE WORLD AT A TIME. Every world visited used to be kept, whole: three of them were 2.8 GB of graphics memory and a gigabyte of script
   * memory, and the browser closed the tab. A world is kept while the player is on it, or can see it from the ship, and the last one built is
   * kept in case they turn back; any other is taken down and everything it made is freed. Called every frame; it does nothing until a world
   * has been left. On a flight from one world to another that is when the ship is out of its cloud and in space.
   */
  tidyWorlds() {
    const v = this.voyage;
    const needed = (w, key) => w === this.activeWorld || key === this._newestWorld || w === v?.extWorld || (w === v?.parked?.world && !this.activeWorld) || (v?.state === "flight" && w === v?.dest?.world) ||
      (v?.state === "flight" && w === v?.leaving?.world && v.exterior === "world") || (this.mode === "quest" && this.activeQuestViewer?.inWorld && this.activeQuestScene === w.scene);
    let others = 0;
    for (const [key, prop] of Object.entries(WORLD_PROPS)) {
      const w = this[prop];
      if (!w) continue;
      if (!needed(w, key)) this.freeWorld(key);
      else if (key !== this._newestWorld) others++;
    }
    // Once the player stands on the newest world its pictures are wanted, whatever else is still there.
    if ((!others || (this.activeWorld && this.activeWorld === this.builtWorld(this._newestWorld))) && this._decodeHold) { this._decodeHold(); this._decodeHold = null; }
  }

  /**
   * THE SHIP'S PICTURES ARE NOT KEPT WHILE THE PLAYER IS ON THE GROUND. Its rooms are a sixth of all the graphics memory in use, and from outside
   * only its hull is seen, which wears pictures of its own. They are freed once the player is on foot (`render`), and brought back from the
   * browser's own store behind the plate as they board (`enterShipScene`): nobody sees the ship without them.
   */
  stowShip() {
    const pictures = this.renderer?.userData.pictures;
    if (!pictures || !this.shipScene || this.mode === "ship" || !this.activeWorld || this.voyage?.aboard || isLoading()) return;
    const hull = this.voyage?.exteriorModel?.group || null;
    if (!this._hullWears || this._hullWears.hull !== hull) {
      const worn = new Set();
      hull?.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k]?.isTexture) worn.add(m[k].source); });
      this._hullWears = { hull, worn };
    }
    if (pictures.free(url => url.includes("/ship/"), this._hullWears.worn)) this._shipStowed = true;
  }

  /** The ship's pictures again, behind the loading plate (put up if it is not). */
  unstowShip() {
    if (!this._shipStowed) return;
    this._shipStowed = false;
    const end = beginLoading(), r = this.renderer;
    r.userData.pictures.bringBack(url => url.includes("/ship/")).then(() => uploadTextures(r, this.shipScene)).then(end, end);
  }

  /** Take down the world for `key` and free what it holds. It is built again if the player goes back (`loadWorld`). */
  freeWorld(key) {
    const w = this.builtWorld(key);
    if (!w) return;
    noteHitchCause(`world taken down: ${key}`);
    this[WORLD_PROPS[key]] = null;
    this._freed.add(key);
    if (this._arrivalHold === w) this._arrivalHold = null;
    this.voyage?.forgetWorld(w);
    if (this.camera?.parent === w.scene) w.scene.remove(this.camera);
    if (w._bodyGrid) w._bodyGrid.cancelled = true;
    const pictures = this.renderer?.userData.pictures;
    pictures?.letGo();
    const others = Object.values(WORLD_PROPS).map(p => this[p]?.scene);
    w.scene.userData.takenDown = true; // a warm-up still under way stops at its next slice
    freeScene(w.scene, [this.shipScene, this.voyage?.space?.scene, this.voyage?.exteriorModel?.group, ...others], () => { try { w.dispose?.(); } catch (e) { console.warn(`${key} was not taken down cleanly:`, e?.message || e); } });
    w._disposed = true;
    // The ship's own pictures stay; so do those of every world still standing, and what it borrows.
    const standing = Object.keys(WORLD_PROPS).filter(k => this[WORLD_PROPS[k]]);
    pictures?.free(url => !url.includes("/ship/") && !url.startsWith("crew/") && !wornIn(standing, url));
    forgetFigures(this.builtWorld(this._newestWorld)?.crew?.models);
    this.post?.forget(w.scene);
  }

  /**
   * COMPILE A WORLD'S SHADERS ONCE, WHEN IT IS BUILT, NOT WHEN EACH PIECE OF
   * IT FIRST COMES INTO VIEW. three.js compiles a program on the first frame
   * an object is drawn, and an object behind the player is not drawn, so a
   * world used to compile itself a few materials at a time as the player
   * walked and turned — every one a stall of tens to hundreds of milliseconds
   * on the frame it happened, which is what walking Ligar felt like. Asked
   * for here, the driver compiles them in parallel where it can
   * (KHR_parallel_shader_compile), while the voyage is still in space.
   * A world's light count never changes after it is built (lamp-pool.js), so
   * what is compiled here is what is drawn.
   */
  warmWorld(world, key, flown = false) {
    if (world && key) world._worldKey = key;
    const r = this.renderer;
    if (world?.scene && Array.isArray(world.disposables)) loosenSpares(world);
    // What is in the scene now is the world's; a bench's own bodies come later (shadow-pace.js).
    if (world?.scene) { markWorldOwn(world.scene); markStanding(world.scene); }
    // Light the fixed scenery from its bake before compiling, so the compiled programs are the ones drawn (bake/runtime.js).
    if (world?.scene && key && r) {
      try { installBake(world, r, key); } catch (e) { console.warn(`bake not applied to ${key}; lighting stays live:`, e?.message || e); }
      // The sun and sky set to the world's real balance, measured from its own sky (daylight.js). Lights are
      // uniforms, so nothing built above is built again; hold the loading plate so lighting never pops after landing.
      const balanced = balanceDaylight(world, r, key).then((d) => {
        if (d && this.renderer && this.activeWorld === world) this.renderer.toneMappingExposure = this.exposureFor(key);
      }).catch(() => {});
      holdLoading(balanced);
    }
    if (!world?.scene || !r?.compileAsync) { if (world) world.whole = true; return world; }

    /*
     * TWO WAYS OF DRAWING IT, TWO BUILDS. A world is drawn into the post effects' pass, on foot and from the ship alike (voyage.js `render`), and water
     * shows it in a picture of its own. (The voyage once drew it plainly to the screen, which was a third build: a third of the wait for a first flight.)
     */
    const mirrors = [world.mirror, ...Object.values(world.mirrors || {})].filter(m => m?.warm);
    const build = (root, opts = {}) => warmCompile(r, world.scene, this.camera, root, { hidden: true, ...opts }).catch(() => {});
    // Part of a world built while the player walks it (Thornmere's regions) asks for its shaders and textures here before it is drawn;
    // `arriving` when the player is about to stand in it, and then the loading plate waits for them; `early` when they are far off yet.
    world.warmPart = (root, arriving, early = false) => {
      const done = build(root, { slice: 8, priority: arriving, background: early }).then(() => uploadTextures(r, root)).catch(() => {});
      if (arriving) holdLoading(done);
      return done;
    };

    /*
     * WHOLE BEFORE IT IS SEEN. The loading plate, at launch as on foot, waits for `world.whole`: every shader linked, every
     * picture asked for here (arrivals.js) and on the graphics card. Every object is built, not only what the ship's camera happens to face,
     * and what is hidden now as well (`hidden`): a world hides what stands too far off to matter and what comes in its lighter copy, so on
     * the first step, or as the plate lifted, trees had no trunks until their shader came. A slice at a time (gpu/renderer.js warmCompile).
     * Then once more, for what came in the meantime (a crew body, the undergrowth): what is already built costs next to nothing.
     */
    const all = (opts = {}) => Promise.all([build(world.scene, opts), ...mirrors.map(m => m.warm(r, world.scene, this.camera, opts)), world.warmPictures?.(r, this.camera, opts)]);
    // Compiling leaves textures to be sent to the GPU on the first frame they are drawn, which is the
    // first frame on the ground. A world's own textures go up now, in flight, a few a frame (gpu/renderer.js).
    const sent = () => (r.initTexture && !world._disposed ? uploadTextures(r, world.scene) : null);
    world.picturesWait = Boolean(world.takePictures);
    world.whole = false;
    // Its photographs come while its shaders are built, and go up then too: sent afterwards they were another second and a half of waiting.
    const sentAsTheyCome = () => Promise.resolve(sent()).then(() => allArrived()).then(sent);
    world.madeWhole = Promise.all([all(), sentAsTheyCome()]).then(() => allArrived()).then(() => (world._disposed ? null : Promise.all([all({ fresh: true }), sent()])))
      .then(() => allArrived()).then(() => this.takePictures(world)).then(() => { world.whole = true; });
    // The plate waits for it here on foot, and in voyage.js `_readyAll` before a flight. The trip used to set out first and the jump to last until
    // the world was there: the two shared one machine, so the world took longer and the ship hung in its tunnel, and it looked broken.
    if (!flown) holdLoading(world.madeWhole);
    return world;
  }

  /**
   * What a world photographs of itself once (Thornmere's mirror vault), when everything in it is there and before anyone sees it. A step a
   * frame, inside the frame (`render`), where a build that is still missing is put off rather than waited for.
   */
  takePictures(world) {
    if (!world?.takePictures || world._disposed) return Promise.resolve();
    this._photograph?.done();
    const from = performance.now();
    return new Promise(done => { this._photograph = { world, done: () => { world.photographMs = Math.round(performance.now() - from); done(); } }; });
  }

  baseExposureFor(key) {
    if (key === "tallow") return TALLOW_EXPOSURE;
    if (key === "ligar") return LIGAR_EXPOSURE;
    if (key === "lanternfall") return LANTERNFALL_EXPOSURE;
    if (key === "bellows") return BELLOWS_EXPOSURE;
    if (key === "ember") return EMBER_EXPOSURE;
    if (key === "mirrowen") return MIRROWEN_EXPOSURE;
    if (key === "kettle") return KETTLE_EXPOSURE;
    if (key === "teeter") return TEETER_EXPOSURE;
    if (key === "verdigris") return VERDIGRIS_EXPOSURE;
    if (key === "brinewire") return BRINEWIRE_EXPOSURE;
    if (key === "quicklight") return QUICKLIGHT_EXPOSURE;
    if (key === "lodestone") return LODESTONE_EXPOSURE;
    if (key === "thornmere") return THORNMERE_EXPOSURE;
    if (key === "cinderhalo") return CINDERHALO_EXPOSURE;
    if (key === "touchstone") return TOUCHSTONE_EXPOSURE;
    if (key === "erebus") return EREBUS_EXPOSURE;
    return SHIP_EXPOSURE;
  }

  /** The world's exposure, raised by what its daylight balance took from the shade (daylight.js). */
  exposureFor(key) {
    return this.baseExposureFor(key) * (this.builtWorld(key)?.daylight?.gain ?? 1);
  }

  /**
   * Should travelling to `key` be flown rather than stepped into? Only at T4,
   * only for a signed-in player who is aboard (not already on a planet), and
   * never for a player who has asked the product to keep motion down.
   */
  canVoyage(key) {
    return Boolean(
      this.voyage && this.renderer && DESTINATIONS[key] &&
      tierManager.currentTier === "T4" &&
      this.mode === "ship" &&
      session.token && session.player &&
      !session.reduceMotion
    );
  }

  /** Ask the Avalon to fly to `target` ({ key, hash, waypoint }). */
  requestVoyage(target) {
    if (!this.canVoyage(target?.key)) return null;
    return this.voyage.request(target);
  }

  /**
   * The player has walked down the ramp: from here they are standing on the
   * world in ordinary world mode, at exactly the pose the walk-out ended on.
   * The next `enterWorldScene` / `enterLearnWorld` for this world keeps them
   * there instead of putting them at the spawn — that is what makes it one
   * shot.
   */
  finishDisembark(world, key, pos, quat) {
    this.mode = "world";
    this.activeWorld = world;
    this._arrivalHold = world;
    this.arrivedByVoyage = true;
    if (this.renderer) this.renderer.toneMappingExposure = this.exposureFor(key);
    world.scene.add(this.camera);
    this.camera.position.copy(pos);
    this.camera.quaternion.copy(quat);
    const eyeHeight = this.fpsControls ? this.fpsControls.eyeHeight : 1.6;
    this.camera.position.y = world.getTerrainHeight(pos.x, pos.z) + eyeHeight;
    this.camera.updateMatrixWorld(true);
    if (this.fpsControls) {
      this.fpsControls.enabled = tierManager.is3D();
      this.fpsControls.isGrounded = true;
      this.fpsControls.verticalVelocity = 0;
      this.fpsControls.velocity.set(0, 0, 0);
      this.fpsControls.euler.setFromQuaternion(this.camera.quaternion, "YXZ");
      this.fpsControls.euler.z = 0;
      this.camera.quaternion.setFromEuler(this.fpsControls.euler);
      const learn = this.isLearnWorld(world);
      this.fpsControls.setMode(
        "world",
        (x, z) => world.getTerrainHeight(x, z),
        learn ? this.boundsOf(world) : { minX: -85, maxX: 85, minZ: -85, maxZ: 85 },
        this.worldColliders(world)
      );
      this.takeGround(world);
      this.engageWorldPointerLock();
    }
  }

  /** Engage pointer lock when entering a walkable 3D world (waits for loading plate if active). */
  engageWorldPointerLock() {
    if (!this.fpsControls) return;
    if (isLoading()) {
      afterLoading().then(() => this.fpsControls?.requestPointerLock());
    } else {
      this.fpsControls.requestPointerLock();
    }
  }

  /** How far a Learn world may be walked: 100 m each way, unless the world says otherwise. */
  boundsOf(world) {
    return world?.bounds || { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
  }

  /** What a world adds to the walk after `setMode`: its drawn solids, its own answer to where a body may not be, and its vehicle. */
  takeGround(world) {
    const c = this.fpsControls;
    if (!c) return;
    c.setWalkGrid(this.walkGridFor(world));
    c.offLimits = world?.offLimits || null;
    c.vehicle = world?.vehicle || null;
    if (c.vehicle) c.vehicle.controls = c;
  }

  /**
   * The drawn solids the walk holds the player off (`walk-grid.js`), built once per world or ship in
   * slices over the first frames. Until it is ready the walk goes by the listed colliders alone.
   */
  walkGridFor(place) {
    if (!place?.scene && !place?.group) return null;
    if (!place._bodyGrid) {
      const isShip = place === this.shipInterior;
      const root = isShip ? place.group : place.scene;
      const ground = isShip ? () => 0 : (x, z) => place.getTerrainHeight(x, z);
      const bounds = isShip ? SHIP_BOUNDS : { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
      place._bodyGrid = buildWalkGrid(root, ground, bounds, { budgetMs: 6, terrain: place.terrainMesh });
    }
    return place._bodyGrid;
  }

  /** A world's colliders, plus the ship's where it stands on that world. */
  worldColliders(world) {
    // The crew's discs move with them (updated in place each frame), so the walk holds the player off a person.
    const extra = [...(this.voyage ? this.voyage.parkedColliders(world) : []), ...(world?.crew?.discs || [])];
    return extra.length ? [...world.colliders, ...extra] : world.colliders;
  }

  /** True once, right after the player has walked off the ship onto a world. */
  consumeVoyageArrival() {
    const v = Boolean(this.arrivedByVoyage);
    this.arrivedByVoyage = false;
    return v;
  }

  /** Lead the player across the ground to { x, z, label }, or stop leading. */
  setWorldWaypoint(wp) {
    this.voyage?.setGroundWaypoint(wp);
  }

  enterWorldScene() {
    // Stepping onto a planet on a phone is the moment to take the screen and
    // turn it sideways. The request rides the gesture that navigated here; a
    // refusal costs nothing but the rotate notice.
    if (this.isTouch) gameMode.enterWorld();
    // Not fetched yet (stage.loadWorld): stay where the player is.
    if (!this.worldFor("erebus")) return;
    this.mode = "world";
    this.activeWorld = this.worldScene;
    if (this.renderer) this.renderer.toneMappingExposure = this.exposureFor("erebus");

    if (this.worldScene && this._arrivalHold === this.worldScene) {
      // Walked here down the Avalon's ramp: they are already standing on it.
      this._arrivalHold = null;
      this.worldScene.scene.add(this.camera);
      this.fpsControls?.setMode(
        "world",
        (x, z) => this.worldScene.getTerrainHeight(x, z),
        { minX: -85, maxX: 85, minZ: -85, maxZ: 85 },
        this.worldColliders(this.worldScene)
      );
      this.fpsControls?.setWalkGrid(this.walkGridFor(this.worldScene));
      return;
    }

    if (this.worldScene) {
      this.worldScene.scene.add(this.camera);

      const spawn = this.worldScene.data.spawn;
      const groundY = this.worldScene.getTerrainHeight(spawn.pos[0], spawn.pos[2]);
      const eyeHeight = this.fpsControls ? this.fpsControls.eyeHeight : 1.6;
      const eyeY = groundY + eyeHeight;

      this.camera.position.set(spawn.pos[0], eyeY, spawn.pos[2]);
      this.camera.lookAt(spawn.lookAt[0], eyeY, spawn.lookAt[2]);
      this.camera.updateMatrixWorld(true);

      if (this.fpsControls) {
        this.fpsControls.enabled = tierManager.is3D();
        this.fpsControls.isGrounded = true;
        this.fpsControls.verticalVelocity = 0;
        this.fpsControls.velocity.set(0, 0, 0);
        this.fpsControls.euler.setFromQuaternion(this.camera.quaternion);
        this.fpsControls.euler.z = 0;
        this.fpsControls.setMode(
          "world",
          (x, z) => this.worldScene.getTerrainHeight(x, z),
          { minX: -85, maxX: 85, minZ: -85, maxZ: 85 },
          this.worldColliders(this.worldScene)
        );
        this.fpsControls?.setWalkGrid(this.walkGridFor(this.worldScene));
      }
    }
  }

  /**
   * Walk out onto Tallow, the salt-flat refinery (Learn world 01).
   *
   * `focusSiteId` puts the player at that site's approach mark instead of the
   * shuttle pad, so stepping out of a bench puts them back in front of it rather
   * than at the far end of the yard.
   */
  enterTallowScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    // Asked for FIRST, before the world is built: full screen is granted only
    // inside a live user gesture, and building a world takes long enough for
    // that gesture to lapse.
    if (this.isTouch) gameMode.enterWorld();
    this.worldFor("tallow");
    this.enterLearnWorld(this.tallowWorld, TALLOW_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Ligar, the basalt arch field (Learn world 03). */
  enterLigarScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("ligar");
    this.enterLearnWorld(this.ligarWorld, LIGAR_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Lanternfall, the aurora ice (Learn world 02). */
  enterLanternfallScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("lanternfall");
    this.enterLearnWorld(this.lanternfallWorld, LANTERNFALL_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Bellows, the cloud deck (Learn world 04). */
  enterBellowsScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("bellows");
    this.enterLearnWorld(this.bellowsWorld, BELLOWS_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Ember Reach, the hydrothermal shelf (Learn world 05). */
  enterEmberScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("ember");
    this.enterLearnWorld(this.emberWorld, EMBER_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Mirrowen, the tidal shelf (Learn world 06). */
  enterMirrowenScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("mirrowen");
    this.enterLearnWorld(this.mirrowenWorld, MIRROWEN_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Kettle, the foundry works on the soda flat (Learn world 07). */
  enterKettleScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("kettle");
    this.enterLearnWorld(this.kettleWorld, KETTLE_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Teeter, the salt pans (Learn world 08). */
  enterTeeterScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("teeter");
    this.enterLearnWorld(this.teeterWorld, TEETER_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Verdigris, the acid marsh (Learn world 09). */
  enterVerdigrisScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("verdigris");
    this.enterLearnWorld(this.verdigrisWorld, VERDIGRIS_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Brinewire, the copper marsh (Learn world 10). */
  enterBrinewireScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("brinewire");
    this.enterLearnWorld(this.brinewireWorld, BRINEWIRE_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Quicklight, the storm-belt cracking yard (Learn world 11). */
  enterQuicklightScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("quicklight");
    this.enterLearnWorld(this.quicklightWorld, QUICKLIGHT_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Lodestone, the iron canyon (Learn world 12). */
  enterLodestoneScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("lodestone");
    this.enterLearnWorld(this.lodestoneWorld, LODESTONE_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Thornmere, the tar swamps (Learn world 13). */
  enterThornmereScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("thornmere");
    this.enterLearnWorld(this.thornmereWorld, THORNMERE_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Cinder Halo, the crater sea (Learn world 14). */
  enterCinderHaloScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("cinderhalo");
    this.enterLearnWorld(this.cinderhaloWorld, CINDERHALO_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** Walk out onto Touchstone, the old laboratory (Learn world 15). */
  enterTouchstoneScene(focusSiteId = null, playerPos = null, lookAtPos = null) {
    if (this.isTouch) gameMode.enterWorld();   // before the build, as above
    this.worldFor("touchstone");
    this.enterLearnWorld(this.touchstoneWorld, TOUCHSTONE_EXPOSURE, focusSiteId, playerPos, lookAtPos);
  }

  /** True when `w` is a Learn world built as a place — Tallow, Lanternfall, Ligar, Bellows, Ember Reach, Mirrowen, Kettle, Teeter, Verdigris, Brinewire or Quicklight. */
  isLearnWorld(w) {
    return Boolean(w) && (w === this.tallowWorld || w === this.ligarWorld || w === this.lanternfallWorld ||
      w === this.bellowsWorld || w === this.emberWorld || w === this.mirrowenWorld || w === this.kettleWorld || w === this.teeterWorld || w === this.verdigrisWorld || w === this.brinewireWorld || w === this.quicklightWorld || w === this.lodestoneWorld || w === this.thornmereWorld || w === this.cinderhaloWorld || w === this.touchstoneWorld);
  }

  /**
   * The crew of the world the player is standing on is switched on (it may be talked to, its carry chip
   * shows); any other world's crew is off.
   */
  syncCrew() {
    const here = (this.mode === "world" || (this.mode === "quest" && this.activeQuestViewer?.inWorld)) && this.activeWorld?.crew
      ? this.activeWorld.crew : null;
    if (here === this._activeCrew) return;
    this._activeCrew?.setActive(false);
    here?.setActive(true);
    this._activeCrew = here;
  }

  /** Name what [E] would act on, or clear the prompt when it would act on nothing. */
  syncAimPrompt() {
    const hit = this.aimedInteraction();
    if (hit) this.fpsControls.showPrompt(hit.prompt);
    else this.fpsControls.hidePrompt();
  }

  /**
   * What [E] would act on right now — the thing the view ray reaches first,
   * among what this place offers, within that thing's reach — as
   * `{ prompt, act }`, or null. Being near something is not enough; the
   * player has to be looking at it.
   */
  aimedInteraction() {
    const cam = this.camera;
    cam.updateMatrixWorld();
    const origin = cam.getWorldPosition(this._aimOrigin || (this._aimOrigin = new THREE.Vector3()));
    const dir = cam.getWorldDirection(this._aimDir || (this._aimDir = new THREE.Vector3()));

    // At a bench standing in the world, the bench says what [E] does: lean in
    // over its table, or take a field item (a world's registered field point).
    if (this.mode === "quest" && this.activeQuestViewer?.inWorld) {
      return this.activeQuestViewer.aimedInteraction?.(origin, dir, this._deployedWorld) || null;
    }

    const ride = this.mode === "world" ? this.activeWorld?.vehicle : null;
    if (ride?.riding) return { prompt: ride.prompt, act: () => ride.dismount() };

    const shipTarget = this.mode === "world" ? this.voyage?.parkedAimTarget(this.activeWorld) : null;
    if (shipTarget) {
      const hit = pickAimTarget(origin, dir, [shipTarget]);
      if (hit?.kind === "avalon") {
        return {
          prompt: "[E] BOARD THE AVALON",
          act: () => { window.location.hash = "#/bridge"; }
        };
      }
    }

    if (this.mode === "world" && this.isLearnWorld(this.activeWorld)) {
      const crew = this.activeWorld.crew;
      const own = this.activeWorld.aimTargets?.() || [];
      const targets = [...learnWorldAimTargets(this.activeWorld, origin.y), ...own, ...(crew ? crew.aimTargets(origin) : [])];
      const hit = pickAimTarget(origin, dir, targets);
      if (hit?.kind === "note") return { prompt: hit.prompt, act: hit.act };
      if (crew && (hit?.kind === "npc" || hit?.kind === "npc-lead")) return crew.interaction(hit);
      if (hit?.kind === "site") {
        const site = hit.site;
        return {
          // A site that has no module yet says so rather than pretending to
          // open. The world never invents a quest.
          prompt: site.built === false
            ? `${site.label.toUpperCase()} — SEALED`
            : `[E] WORK AT ${site.label.toUpperCase()}`,
          act: () => window.dispatchEvent(new CustomEvent("learn-site:interact", { detail: site }))
        };
      }
      if (hit?.kind === "pad") {
        return {
          prompt: "[E] BOARD AT THE PAD (RETURN TO SHIP)",
          // The pad is the way off a Learn world, the way the lander is on Erebus.
          act: () => { window.location.hash = "#/bridge"; }
        };
      }
      return null;
    }

    if (this.mode === "world" && this.worldScene) {
      const hit = pickAimTarget(origin, dir, this.worldScene.getAimTargets());
      if (hit?.kind === "pylon") {
        return {
          prompt: `[E] DEPLOY CHAMBER AT ${hit.site.label.toUpperCase()}`,
          act: () => window.dispatchEvent(new CustomEvent("pylon:interact", { detail: hit.site }))
        };
      }
      if (hit?.kind === "lander") {
        return {
          prompt: "[E] BOARD SURVEY LANDER (RETURN TO SHIP)",
          act: () => { window.location.hash = "#/bridge"; }
        };
      }
      return null;
    }

    if (this.mode === "ship" && this.shipInterior) {
      const ship = this.shipInterior;
      const hit = pickAimTarget(origin, dir, ship.getAimTargets(), { blockers: ship.getAimBlockers() });
      if (hit?.kind === "door") {
        const door = hit.door;
        return {
          prompt: door.isOpen ? "[E] CLOSE DOOR" : "[E] OPEN DOOR",
          act: () => {
            ship.toggleDoor(door);
            this.fpsControls.setColliders(ship.getActiveColliders());
            soundscape.playNavRelayClick?.();
          }
        };
      }
      if (hit?.kind === "terminal" && hit.terminal.id === "airlock" && this.voyage?.canDisembark()) {
        const name = DESTINATIONS[this.voyage.parked.key]?.name || "";
        return {
          prompt: `[E] OPEN THE HATCH // DISEMBARK ONTO ${name.toUpperCase()}`,
          act: () => this.voyage.disembark()
        };
      }
      if (hit?.kind === "terminal") {
        const t = hit.terminal;
        return {
          prompt: `[E] ${t.prompt}`,
          act: () => {
            if (window.location.hash === t.route) {
              const term = document.querySelector('.in-world-terminal');
              if (term) {
                term.style.display = '';
                this.syncTouchControls(performance.now(), true);
                return;
              }
            }
            window.location.hash = t.route;
          }
        };
      }
    }
    return null;
  }

  /**
   * Stand the player on a Learn world — at a site's approach mark, or at the
   * world's spawn. One implementation for every walkable Learn world, so Ligar
   * cannot come to differ from Tallow in how a player arrives.
   */
  enterLearnWorld(world, exposure, focusSiteId = null, playerPos = null, lookAtPos = null) {
    // A world whose code has not been fetched yet (stage.loadWorld) is not entered: the player stays where they are.
    if (!world) return;
    this.mode = "world";
    this.activeWorld = world;
    if (this.renderer) this.renderer.toneMappingExposure = exposure * (world.daylight?.gain ?? 1);

    // Keep the Avalon parked on the world's pad even on a direct URL load / page reload.
    if (world.scene?.name) this.voyage?.ensureParkedOnWorld(world.scene.name, world);

    world.scene.add(this.camera);
    // A world built in parts as it is walked has the part a bench stands in ready before the player is stood at it.
    const wanted = focusSiteId ? world.data.sites.find(s => s.id === focusSiteId) : null;
    // `arrival` is where a world would rather have a player who came for no bench than at its data's spawn.
    const start = world.arrival || world.data.spawn;
    const at = { x: playerPos?.[0] ?? wanted?.pos[0] ?? start?.pos?.[0] ?? 0, z: playerPos?.[2] ?? wanted?.pos[2] ?? start?.pos?.[2] ?? 0 };
    world.settle?.(at.x, at.z);
    holdLoading(world.crew?.dressNear?.(at));

    if (this._arrivalHold === world && !focusSiteId && !playerPos) {
      // Walked here down the Avalon's ramp: they are already standing on it.
      this._arrivalHold = null;
      this.fpsControls?.setMode(
        "world",
        (x, z) => world.getTerrainHeight(x, z),
        this.boundsOf(world),
        this.worldColliders(world)
      );
      this.takeGround(world);
      return;
    }
    this._arrivalHold = null;

    const data = world.data;
    const site = focusSiteId ? data.sites.find(s => s.id === focusSiteId) : null;
    const anchor = site ? world.benchAnchor?.(site.questId) : null;

    let px, pz, lookX, lookZ;
    if (playerPos && lookAtPos) {
      px = playerPos[0];
      pz = playerPos[2];
      lookX = lookAtPos[0];
      lookZ = lookAtPos[2];
    } else if (site?.exitPos && site?.exitLookAt) {
      px = site.exitPos[0];
      pz = site.exitPos[2];
      lookX = site.exitLookAt[0];
      lookZ = site.exitLookAt[2];
    } else if (anchor) {
      const rotY = anchor.rotationY || 0;
      px = anchor.position[0] + 1.1 * Math.sin(rotY);
      pz = anchor.position[2] + 1.1 * Math.cos(rotY);
      lookX = anchor.position[0];
      lookZ = anchor.position[2];
    } else if (site) {
      px = site.approachPos[0];
      pz = site.approachPos[2];
      lookX = site.pos[0];
      lookZ = site.pos[2];
    } else {
      px = start.pos[0];
      pz = start.pos[2];
      lookX = start.lookAt[0];
      lookZ = start.lookAt[2];
    }

    const groundY = world.getTerrainHeight(px, pz);
    const eyeHeight = this.fpsControls ? this.fpsControls.eyeHeight : 1.6;
    const eyeY = groundY + eyeHeight;
    const lookGroundY = anchor ? anchor.topY : (world.getTerrainHeight(lookX, lookZ) + eyeHeight);
    const lookY = anchor ? anchor.topY : lookGroundY;

    this.camera.position.set(px, eyeY, pz);
    this.camera.lookAt(lookX, lookY, lookZ);
    this.camera.updateMatrixWorld(true);

    if (this.fpsControls) {
      this.fpsControls.enabled = tierManager.is3D();
      this.fpsControls.isGrounded = true;
      this.fpsControls.verticalVelocity = 0;
      this.fpsControls.velocity.set(0, 0, 0);
      this.fpsControls.euler.setFromQuaternion(this.camera.quaternion);
      this.fpsControls.euler.z = 0;
      this.fpsControls.setMode(
        "world",
        (x, z) => world.getTerrainHeight(x, z),
        this.boundsOf(world),
        this.worldColliders(world)
      );
      this.takeGround(world);
      this.engageWorldPointerLock();
    }
  }

  /** Engage pointer lock when entering a walkable 3D world (waits for loading plate if active). */
  engageWorldPointerLock() {
    if (!this.fpsControls) return;
    if (isLoading()) {
      afterLoading().then(() => this.fpsControls?.requestPointerLock());
    } else {
      this.fpsControls.requestPointerLock();
    }
  }

  /**
   * Play the opening scene for a bench on the world the player is standing on (`mystery/director.js`).
   * Resolves true once the player is back at the bench, or false at once when this bench has no scene here
   * (3D Off, no crew yet, or a question with nothing to see); the caller then opens the bench either way.
   */
  playIntro(site, worldId) {
    const world = this.activeWorld;
    if (this.mode !== "world" || !this.isLearnWorld(world) || !site?.questId) return Promise.resolve(false);
    if (!this.director) this.director = new Director(this);
    if (this.director.active || !this.director.canPlay(world, worldId, site.questId)) return Promise.resolve(false);
    return this.director.play(world, site, worldId, site.questId).then(() => true);
  }

  /** Light a Tallow site's indicator when its quest is finished. */
  setTallowSiteComplete(questId, complete) {
    if (this.tallowWorld) this.tallowWorld.setSiteComplete(questId, complete);
  }

  /** Light a Lanternfall site's indicator when its quest is finished. */
  setLanternfallSiteComplete(questId, complete) {
    if (this.lanternfallWorld) this.lanternfallWorld.setSiteComplete(questId, complete);
  }

  /** Light a Bellows site's indicator when its quest is finished. */
  setBellowsSiteComplete(questId, complete) {
    if (this.bellowsWorld) this.bellowsWorld.setSiteComplete(questId, complete);
  }

  /** Light an Ember Reach site's indicator when its quest is finished. */
  setEmberSiteComplete(questId, complete) {
    if (this.emberWorld) this.emberWorld.setSiteComplete(questId, complete);
  }

  /** Light a Mirrowen site's indicator when its quest is finished. */
  setMirrowenSiteComplete(questId, complete) {
    if (this.mirrowenWorld) this.mirrowenWorld.setSiteComplete(questId, complete);
  }

  /** Light a Kettle site's indicator when its quest is finished. */
  setKettleSiteComplete(questId, complete) {
    if (this.kettleWorld) this.kettleWorld.setSiteComplete(questId, complete);
  }

  /** Light a Teeter site's indicator when its quest is finished. */
  setTeeterSiteComplete(questId, complete) {
    if (this.teeterWorld) this.teeterWorld.setSiteComplete(questId, complete);
  }

  /** Light a Brinewire site's indicator when its quest is finished. */
  setBrinewireSiteComplete(questId, complete) {
    if (this.brinewireWorld) this.brinewireWorld.setSiteComplete(questId, complete);
  }

  /** Light a Quicklight site's indicator when its quest is finished. */
  setQuicklightSiteComplete(questId, complete) {
    if (this.quicklightWorld) this.quicklightWorld.setSiteComplete(questId, complete);
  }

  /** Light a Lodestone site's indicator when its quest is finished. */
  setLodestoneSiteComplete(questId, complete) {
    if (this.lodestoneWorld) this.lodestoneWorld.setSiteComplete(questId, complete);
  }

  /** Light a Thornmere site's indicator when its quest is finished. */
  setThornmereSiteComplete(questId, complete) {
    if (this.thornmereWorld) this.thornmereWorld.setSiteComplete(questId, complete);
  }

  /** Which of Thornmere's gates are up, and what the shut ones say. */
  setThornmereGates(state) {
    if (this.thornmereWorld) this.thornmereWorld.setGates(state);
  }

  /** Light a Cinder Halo site's indicator when its quest is finished. */
  setCinderHaloSiteComplete(questId, complete) {
    if (this.cinderhaloWorld) this.cinderhaloWorld.setSiteComplete(questId, complete);
  }

  /** Light a Touchstone bench's indicator when its lab is finished. */
  setTouchstoneSiteComplete(questId, complete) {
    if (this.touchstoneWorld) this.touchstoneWorld.setSiteComplete(questId, complete);
  }

  /** Light a Verdigris site's indicator when its quest is finished. */
  setVerdigrisSiteComplete(questId, complete) {
    if (this.verdigrisWorld) this.verdigrisWorld.setSiteComplete(questId, complete);
  }

  /** Light a Ligar site's indicator when its quest is finished. */
  setLigarSiteComplete(questId, complete) {
    if (this.ligarWorld) this.ligarWorld.setSiteComplete(questId, complete);
  }

  enterShipScene(locationKey = "bridge") {
    // Leaving a world the Avalon is standing on is going back aboard it: in
    // through the airlock, with the world still outside the glass. Leaving
    // any other way (a world reached without flying) is back to space.
    const boarding = Boolean(this.voyage && this.activeWorld && this.voyage.parked?.world === this.activeWorld);
    const leftWorld = this.activeWorld;
    this.mode = "ship";
    this.activeWorld = null;
    this._arrivalHold = null;
    this.arrivedByVoyage = false;
    this.unstowShip();
    if (this.voyage) {
      if (boarding) {
        this.voyage.board(leftWorld);
        holdLoading(Promise.all([this.voyage.warmDraws(leftWorld), leftWorld.madeWhole]));
      }
      else {
        if (this.voyage.state === "ground") this.voyage.reset();
        this.voyage.setGroundWaypoint(null);
      }
    }
    if (this.renderer) this.renderer.toneMappingExposure = SHIP_EXPOSURE;
    if (this.shipScene) {
      this.shipScene.add(this.camera);
      this.camera.updateMatrixWorld(true);
    }
    if (this.fpsControls) {
      this.fpsControls.setMode(
        "ship",
        null,
        SHIP_BOUNDS,
        this.shipInterior ? this.shipInterior.getActiveColliders() : [],
        shipCeilingHeight
      );
      this.fpsControls?.setWalkGrid(this.walkGridFor(this.shipInterior));
    }
    if (this.cameraRig && !boarding) {
      this.cameraRig.moveTo(locationKey);
    }
    this.fpsControls?.syncFromCamera();
  }

  /**
   * Where a Learn quest's bench physically is, for the instrument that is about
   * to be deployed onto it. Null unless the player is standing on a world that
   * is built as a place and that bench is one of its sites.
   *
   * The world owns the answer — `registerBenchAnchor` recorded it when the bench
   * was built — so moving a bench moves the instrument with it and there is no
   * second copy of the coordinates to fall out of step.
   */
  benchDeployment(questId) {
    const world = this.activeWorld;
    if (!this.isLearnWorld(world)) return null;
    const anchor = world.benchAnchor(questId);
    if (!anchor || !this.camera) return null;
    this._deployedQuestId = questId;
    this._deployedWorld = world;
    world.setBenchDeployed(questId, true);
    return {
      scene: world.scene,
      camera: this.camera,
      position: anchor.position,
      rotationY: anchor.rotationY,
      topY: anchor.topY,
      // The world's materials for this bench, when its host recorded them.
      materials: anchor.dormant?.userData?.benchMats || null,
      dormant: anchor.dormant || null,
      // The world itself, for what it registered at the bench (its field points).
      object: world,
      site: world.data?.sites?.find(s => s.questId === questId) || null,
      // A boss fight's table stands in the boss's arena (`arena-table.js`): the foe is across the ground, not on the plate.
      arena: Boolean(anchor.arena),
      fpsControls: this.fpsControls,
      // THE PLAYER KEEPS THEIR FEET AT A DEPLOYED BENCH, so the walk owns how
      // high off the ground their head is and the instrument must not write it.
      // The bench used to set the whole camera — position and all — several
      // times a second to stay out from under the frame, and with the walk
      // clamping the same camera to the terrain in the same frame the two
      // fought over it: the view juddered and W went nowhere.
      walkOwnsHeight: true
    };
  }

  /**
   * Stand a boss's table in its arena (`three/arena-table.js`) and register it as `questId`'s bench, so the tabletop that
   * is about to be built deploys onto it and the world, with the boss in it, stays behind the glass. Null off a Learn world.
   */
  setArenaBench(questId, spot) {
    this.clearArenaBench();
    const world = this.activeWorld;
    if (!questId || !spot || !this.isLearnWorld(world)) return null;
    this._arenaBench = buildArenaTable(world, { questId, spot });
    this._arenaWorld = world;
    world.crew?.setHidden(true);
    // The walk was handed its colliders when the world was entered: hand it the table too.
    this.fpsControls?.setColliders(this.worldColliders(world));
    return this._arenaBench;
  }

  /** Take the boss's table away (the fight is over, or the player left). */
  clearArenaBench() {
    if (!this._arenaBench) return;
    const world = this._arenaWorld;
    try { this._arenaBench.dispose(); } catch (err) { console.error('Arena table dispose failed:', err); }
    this._arenaBench = null;
    this._arenaWorld = null;
    world?.crew?.setHidden(false);
    if (world && this.activeWorld === world) this.fpsControls?.setColliders(this.worldColliders(world));
  }

  /** Case the worked bench back up once the player steps away from it. */
  releaseBenchDeployment() {
    if (this._deployedQuestId && this._deployedWorld) {
      this._deployedWorld.setBenchDeployed(this._deployedQuestId, false);
    }
    this._deployedQuestId = null;
    this._deployedWorld = null;
  }

  /**
   * Stand the walk down while the player is working an instrument that is NOT
   * a scene of its own.
   *
   * `setQuestScene` covers the built benches and the containment chamber: they
   * bring a viewer, so there is something to hand the renderer. A drawn
   * instrument — the sampler scope — brings a page instead, and without this the
   * player would still be walking Tallow behind it: W would step off the bench,
   * and an arrow key aimed at a dial would also be aimed at the ground.
   *
   * @param {boolean} on
   */
  setWalkSuspended(on) {
    this._walkSuspended = Boolean(on);
    if (!this.fpsControls) return;
    this.fpsControls.hidePrompt();
    if (on) {
      this.fpsControls.releaseKeys?.();
      this.fpsControls.enabled = false;
      this.fpsControls.exitPointerLock();
    } else if (this.mode !== "quest") {
      this.fpsControls.enabled = tierManager.is3D();
    }
  }

  setQuestScene(questViewer) {
    if (this.activeQuestViewer && this.activeQuestViewer !== questViewer) {
      this.forgetQuestPost();
      if (this.activeQuestViewer.scene) this.activeQuestViewer.scene.userData.offMirror = null;
      this.activeQuestViewer.dispose();
    }
    this.activeQuestViewer = questViewer;
    this.sharpen(Boolean(questViewer?.scene?.userData.crisp));
    if (questViewer?.inWorld) questViewer.scene.userData.offMirror = questViewer; // its `table` (gpu/mirror.js)
    // Standalone chambers (Charge Gardens, demo) build their scene before setQuestScene; warm them now under the
    // loading plate. Deployed Learn benches (Table3D) call setQuestScene from their constructor before setState()
    // populates their board/fixtures/pieces, so learn-quest.js calls warmActiveQuest() right after mod.mount().
    const r = this.renderer;
    if (questViewer?.scene && r?.compileAsync && !questViewer.inWorld) {
      const cam = questViewer.camera || this.camera;
      holdLoading(warmCompile(r, questViewer.scene, cam, questViewer.scene, { priority: true }).catch(() => {}));
    }
    if (this.fpsControls) this.fpsControls.holdBase = false;
    this.activeQuestScene = questViewer ? questViewer.scene : null;
    this.mode = questViewer ? "quest" : "world";
    if (this.fpsControls) {
      this.fpsControls.hidePrompt();
      // An instrument DEPLOYED on ground the player walked to leaves them on
      // their feet: the bench stands in the world, and a player who wants a
      // different angle on it should be able to take a step rather than wait
      // for the camera to be adjusted for them. An instrument that brings its
      // own room (the containment chamber) has no ground to walk.
      const deployed = Boolean(questViewer && questViewer.inWorld);
      this.fpsControls.mouseLookLocked = deployed;
      this.fpsControls.walkKeysAtBench = deployed;
      if (questViewer) this.fpsControls.exitPointerLock();
      if (questViewer && !deployed) {
        this.fpsControls.enabled = false;
      } else {
        this.fpsControls.releaseKeys?.();
        this.fpsControls.enabled = tierManager.is3D();
      }
    }
  }

  /**
   * Patch and precompile the active bench (and any extra roots such as a boss) once its geometry and materials
   * have been built, so the first frames on the bench draw whole instead of trickle-compiling under the plate.
   */
  warmActiveQuest(extraRoots = []) {
    const r = this.renderer;
    const v = this.activeQuestViewer;
    if (!r?.compileAsync || !v?.scene) return Promise.resolve();
    const roots = [v.inWorld && v.root ? v.root : v.scene, ...extraRoots].filter(Boolean);
    // What a bench hides now (a reading, a tray's fill, the next part of an instrument) is built as well, and every picture of it is on the card.
    return Promise.all([this.buildFor(v, roots), v.whole]).then(() => allArrived(4000)).then(() => Promise.all(roots.map(root => uploadTextures(r, root))));
  }

  /** The shaders and textures of `roots`, which stand in the viewer `v`'s scene, hidden or not. */
  buildFor(v, roots) {
    const r = this.renderer, cam = v.camera || this.camera, bake = v.inWorld ? this.activeWorld?.bake : null;
    if (bake?.applyTo) for (const root of roots) bake.applyTo(root);
    return Promise.all(roots.flatMap(root => [warmCompile(r, v.scene, cam, root, { priority: true, hidden: true, slice: 48 }), uploadTextures(r, root)].map(p => Promise.resolve(p).catch(() => {}))));
  }

  /** A table made out of sight (learn/engine/table3d.js `showWhole`): resolves when it can be drawn whole, or after three seconds; null with nothing to wait for. */
  warmBench(v, roots) {
    if (!this.renderer?.compileAsync || !v?.scene) return null;
    // The table is still being laid when this is asked: its parts are read once it has been.
    return Promise.race([Promise.resolve().then(() => this.buildFor(v, roots())), new Promise(done => setTimeout(done, 3000))]);
  }

  /** A chamber with its own room drops its post-effect targets with it (a bench in a world shares the world's). */
  forgetQuestPost() {
    const v = this.activeQuestViewer;
    if (v && !v.inWorld && v.scene) this.post?.forget(v.scene);
  }

  exitQuestScene() {
    if (this.activeQuestViewer) {
      this.forgetQuestPost();
      this.activeQuestViewer.dispose();
      this.activeQuestViewer = null;
    }
    this.sharpen(false);
    this.releaseBenchDeployment();
    this.activeQuestScene = null;
    this.mode = "world";
    if (this.fpsControls) {
      this.fpsControls.holdBase = false;
      this.fpsControls.enabled = tierManager.is3D();
      this.fpsControls.mouseLookLocked = false;
      this.fpsControls.walkKeysAtBench = false;
      this.fpsControls.releaseKeys?.();
      this.fpsControls.exitPointerLock();
    }
    // Back to whichever world the instrument was deployed on, not always Erebus.
    if (this.activeWorld) {
      this.activeWorld.scene.add(this.camera);
      this.camera.updateMatrixWorld(true);
    }
  }

  /**
   * HELD TO 60 FRAMES A SECOND, WHATEVER THE GLASS REFRESHES AT. The animation
   * loop fires on every refresh of the display, and a ProMotion or gaming
   * panel refreshes at 120 Hz or more: every world, shadow pace and light pool
   * here was budgeted for 60, and drawing each one twice as often is what
   * heated a laptop without making a walk any steadier. So a refresh that
   * comes before the next sixtieth is skipped outright (nothing is updated,
   * and the clock's delta simply spans the two refreshes). The cadence is
   * kept against a due time rather than the last frame, so a 90 Hz panel
   * still averages 60; a 60 Hz panel never skips; and a machine that cannot
   * reach 60 is never held back further, because a frame later than due is
   * drawn at once and the schedule restarts from it.
   */
  /** Target frame interval for the current activity state (60 fps active, 30 fps reading/still, 15 fps idle/modal). */
  currentFrameMs(now) {
    const modal = typeof document !== "undefined" ? document.getElementById("modal-container") : null;
    const modalOpen = Boolean(modal && !modal.classList.contains("hidden"));
    const idleMs = now > 0 ? Math.max(0, now - this._lastActivityAt) : 0;
    const camMoved = Boolean(
      this.camera &&
      (this.camera.position.distanceToSquared(this._lastCamPos) > 1e-7 ||
       this.camera.quaternion.angleTo(this._lastCamQuat) > 1e-4)
    );
    const active = Boolean(
      camMoved ||
      this.fight ||
      // A bench where something is moving by itself: a tap left open, an instrument showing what it does, a flask on its way back.
      (this.mode === "quest" && this.activeQuestViewer?.lively) ||
      this.voyage?.aboard ||
      this.director?.active ||
      this.cameraRig?.isTransitioning ||
      (this.fpsControls?.keys && Object.values(this.fpsControls.keys).some(Boolean))
    );
    return targetFrameMs({ active, modalOpen, unfocused: !this._windowFocused, idleMs });
  }

  skipRefresh(now, frameMs = FRAME_MS) {
    if (!(now > 0)) return false;
    // Waking back up to a faster cadence (e.g. user moved mouse or pressed a key): draw immediately.
    if (frameMs < this._lastFrameMs) this._frameDue = undefined;
    this._lastFrameMs = frameMs;
    const due = this._frameDue;
    if (due !== undefined && now < due - FRAME_SLACK_MS) return true;
    this._frameDue = due === undefined || now - due > frameMs ? now + frameMs : due + frameMs;
    return false;
  }

  /** Where the player stands, for what changes with distance (ring.js). */
  tellEye(p) { eyeAt.value.set(p.x, p.z); }

  /** One scene to the screen: through the post effects when they are on, else plainly. */
  draw(scene, camera) {
    // Behind the loading plate nobody sees a frame, and one of a world costs as much as several shaders: while shaders are being built there,
    // a few frames a second are drawn and the rest of the time goes to them.
    const now = performance.now();
    if (this.activeWorld) this.shipLater = false;
    if (this.shipLater && loadingHeld()) return;
    if (loadingHeld() && buildingShaders(this.renderer) && now - (this._drawnAt ?? -Infinity) < HELD_FRAME_MS) return;
    this._drawnAt = now;
    // The static sun map near the player is redrawn when they have walked far enough (bake/runtime.js).
    scene.userData.bakeFollow?.(camera);
    // The sun maps' taps turn each frame only when TRAA is there to average them (bake/runtime.js).
    const crisp = Boolean(this.post?.crispFor(scene));
    const post = Boolean(!crisp && this.post?.enabled && !this.post.failed);
    setSunNoise(post, this._drawFrame);
    // What a world draws before the frame itself (Thornmere's mirror); whether TRAA is there to average a moving pattern, and the frame's step.
    this.tellEye(camera.position);
    scene.userData.beforeDraw?.(this.renderer, camera, post ? 1 + this._drawFrame % 32 : 0);
    // An eye that opens under a roof (Tallow's halls): the world's exposure times its own `eye`, for this draw only.
    const exposure = this.renderer.toneMappingExposure;
    const eye = this.activeWorld?.scene === scene ? this.activeWorld.eye ?? 1 : 1;
    this.renderer.toneMappingExposure = exposure * eye;
    if (crisp) this.post.crisp(scene, camera);
    else if (!post || !this.post.render(scene, camera, this._drawFrame)) {
      setSunNoise(false, 0);
      this.renderer.render(scene, camera);
    }
    this.renderer.toneMappingExposure = exposure;
  }

  render(now) {
    if (this.isPaused || !this.renderer) return;
    const frameMs = this.currentFrameMs(now);
    if (this.skipRefresh(now, frameMs)) return;
    hitchFrame(now);
    noteStageFrame(drawsSettled(this.renderer));
    this._drawFrame++;
    this.tidyWorlds();
    const shot = this._photograph;
    if (shot && (shot.world._disposed || shot.world.takePictures(this.renderer, this.camera))) { this._photograph = null; shot.world.picturesWait = false; shot.done(); }
    // Every few seconds, once nothing more is coming: the decoded copies of pictures that are on the graphics card.
    if (this._drawFrame % 120 === 0 && expected() === 0) { this.renderer.userData.pictures?.letGo(); this.stowShip(); }

    tierManager.recordFrame(now);
    this.clock.update(now);
    const delta = Math.min(this.clock.getDelta(), 0.1);
    const time = this.clock.getElapsed();
    this.syncTouchControls(now);
    this.syncCrew();
    // Only judge resolution pacing when running at full 60 fps, never during intentional idle/modal throttling
    // (a delta of 0 is not judged); a phone's kept ratio is still put on as it arrives.
    this.paceResolution(frameMs <= FRAME_MS + 0.5 ? delta : 0, Boolean(
      this.activeWorld && (this.mode === "world" ||
        (this.mode === "quest" && this.activeQuestViewer?.inWorld))
    ));
    if (this.camera) {
      this._lastCamPos.copy(this.camera.position);
      this._lastCamQuat.copy(this.camera.quaternion);
    }

    if (this.mode === "quest" && this.activeQuestViewer) {
      // Walk the player first, then let the instrument see where they ended
      // up. A deployed bench is standing on ground that is still underfoot, so
      // W/A/S/D, the terrain clamp and the colliders all keep working while it
      // is being worked; the bench reads the camera rather than writing it.
      if (this.fpsControls) this.fpsControls.holdBase = false;
      // An assault (`learn/fight/`) has the view and the keys for as long as it lasts; the table waits as it was left.
      const fight = this.fight;
      if (fight) { this.fpsControls?.releaseKeys?.(); this.fpsControls?.hidePrompt(); this.fpsControls?.exitPointerLock(); fight.update(delta, time); }
      else if (this.activeQuestViewer.inWorld && this.fpsControls && this.fpsControls.enabled) {
        this.fpsControls.update(delta);
        if (typeof this.activeQuestViewer.aimedInteraction === "function") this.syncAimPrompt();
      }
      if (!fight) this.activeQuestViewer.update(delta, time);
      // An instrument deployed on a world the player walked to is standing IN
      // that world: its dust still drifts, its lamps still flicker and its sock
      // still turns while the player works. Without this the flat would freeze
      // solid the moment a bench was opened.
      if (this.activeQuestViewer.inWorld && this.activeWorld) {
        // The sun's shadow is re-drawn every frame only while something the
        // bench stands in the world is moving (shadow-pace.js).
        this.activeWorld.benchMoving = visitorsMoving(this.activeWorld.scene, delta);
        this.activeWorld.update(delta, this.camera.position);
        this.activeWorld.mystery?.update(delta);
        this.voyage?.updateGround(time);
      }
      // A chamber that brings its own room (the Charge Gardens) was lit for
      // the ship's exposure, whichever world it was opened on; a bench
      // deployed in a world takes that world's.
      const worldExposure = this.renderer.toneMappingExposure;
      if (!this.activeQuestViewer.inWorld) this.renderer.toneMappingExposure = SHIP_EXPOSURE;
      this.draw(fight?.scene || this.activeQuestScene, fight?.camera || this.activeQuestViewer.camera);
      this.renderer.toneMappingExposure = worldExposure;
      if (!fight) worldUI.render(this.activeQuestScene, this.activeQuestViewer.camera);
      return;
    } else if (this.mode === "world" && this.isLearnWorld(this.activeWorld)) {
      const learnWorld = this.activeWorld;
      // An opening scene (`mystery/director.js`) has the view: the walk is off, as on the voyage.
      if (this.director?.active) {
        if (this.fpsControls) { this.fpsControls.enabled = false; this.fpsControls.hidePrompt(); this.fpsControls.exitPointerLock(); }
        this.director.update(delta);
      } else if (this.fpsControls) {
        this.fpsControls.enabled = true;
        this.fpsControls.update(delta);
        this.syncAimPrompt();
      }
      learnWorld.update(delta, this.camera.position);
      learnWorld.mystery?.update(delta);
      this.voyage?.updateGround(time);
      this.camera.updateMatrixWorld(true);
      this.draw(learnWorld.scene, this.camera);
      worldUI.render(learnWorld.scene, this.camera);
    } else if (this.mode === "world" && this.worldScene) {
      if (this.fpsControls) {
        this.fpsControls.enabled = true;
        this.fpsControls.update(delta);
        this.syncAimPrompt();
      }
      this.worldScene.update(delta, this.camera.position);
      this.voyage?.updateGround(time);
      this.camera.updateMatrixWorld(true);
      this.draw(this.worldScene.scene, this.camera);
      worldUI.render(this.worldScene.scene, this.camera);
    } else {
      // Ship Mode
      const canMove = Boolean(session.token && session.player);
      const voyage = this.voyage && this.voyage.aboard ? this.voyage : null;
      const scripted = Boolean(voyage && voyage.holdsCamera());
      if (this.fpsControls) {
        this.fpsControls.enabled = canMove && !scripted;
        if (!this.fpsControls.enabled && this.fpsControls.isPointerLocked) {
          this.fpsControls.exitPointerLock();
        }
      }
      if (voyage) voyage.update(delta, time);
      // Disembarking finishes inside voyage.update(), switching mode to "world" and restoring the ship's
      // canopy vista (the ringed gas giant) to shipScene. Hand straight off to the world on this frame
      // instead of calling voyage.render() one more time, or the ship and its rings flash over the world.
      if (voyage && !voyage.aboard) {
        const w = this.activeWorld;
        if (w?.scene) {
          w.update?.(delta, this.camera.position);
          this.voyage?.updateGround(time);
          this.camera.updateMatrixWorld(true);
          this.draw(w.scene, this.camera);
          worldUI.render(w.scene, this.camera);
        }
        return;
      }
      // The destination's crew lays its walk grid and sends its bodies to the GPU while the ship flies down,
      // not on the first frames after the ramp.
      if (voyage?.dest?.world?.crew) voyage.dest.world.crew.warm();

      if (scripted) {
        this.fpsControls?.hidePrompt();
      } else if (this.cameraRig && this.cameraRig.isTransitioning) {
        this.cameraRig.update(now);
        this.fpsControls?.syncFromCamera();
      } else if (this.fpsControls && canMove) {
        this.fpsControls.update(delta);
        this.syncAimPrompt();
      } else if (this.fpsControls) {
        this.fpsControls.hidePrompt();
      }

      // The doors answer to where the player is standing; when one opens or
      // shuts, the walk gets the new set of colliders at once.
      if (this.shipInterior && this.shipInterior.update(delta, time, this.camera.position)) {
        this.fpsControls?.setColliders(this.shipInterior.getActiveColliders());
      }
      if (this.starfield) this.starfield.rotation.y += delta * 0.002;
      if (voyage) {
        // The outside of the ship, then the ship: see voyage.js.
        voyage.render(this.renderer);
      } else {
        if (!this.shipScene) return; // The 3D has only just started and the ship is not built yet.
        this.draw(this.shipScene, this.camera);
      }
      worldUI.render(this.shipScene, this.camera);
    }
  }
}

export const stage = new Stage();

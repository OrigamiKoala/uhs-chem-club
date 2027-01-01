/**
 * verify-pacing.mjs — the two pacers that caused freezes and steady load while walking at 3D On.
 *
 * 1. Resolution (src/three/res-pace.js). Each change of pixel ratio reallocates the canvas and the post-effect
 *    buffers, a freeze in itself. It must ignore one-off slow frames, step down only for a steady shortfall, and
 *    never step back up on the same planet (stepping up and down again was the repeating freeze).
 * 2. The live sun shadow (src/three/shadow-pace.js castersMoved). A crew body far outside the shadow map's box must
 *    not force a redraw; one inside it must.
 * 3. Phones (3D On, WebGL 2): a world's resolution step is kept for its next visit; a program first drawn mid-walk is
 *    linked in parallel; hidden objects are built with the world; the overlay check, the sticks, the aim prompt and
 *    the landscape lock do not make the page lay itself out (or call the browser) every frame or finger move.
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import {
  newResWindow, paceStep, newDeskPace, computeBaseDpr, crispDpr, targetFrameMs, keptTouchDpr, keepTouchDpr, paceFloor,
  FRAME_MS_60, FRAME_MS_30, FRAME_MS_15, IDLE_SOFT_MS, IDLE_DEEP_MS
} from '../src/three/res-pace.js';
import { castersMoved } from '../src/three/shadow-pace.js';
const { installPreCompileContext, installSmoothDraws, warmCompile, linksOffFrame, keepLinkingPrograms } = await import('../src/three/gpu/renderer.js');
const { PostEffects, JITTER_SETTLE_FRAMES, STILL_AO_EVERY } = await import('../src/three/gpu/post.js');

let failed = 0;
const check = (ok, msg) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failed++; };
const F = 1 / 60;

/** Run `seconds` of frames from `frame(i)`, returning every ratio the pacer stepped to. */
function run(seconds, frame, base = 1.5) {
  const w = newResWindow();
  let cur = base;
  const steps = [];
  const n = Math.round(seconds / F);
  for (let i = 0; i < n; i++) {
    const next = paceStep(w, frame(i), cur, base);
    if (next !== null) { cur = next; steps.push(next); }
  }
  return steps;
}

console.log('\nresolution');
// 60 fps with a 100 ms spike twice a second (a shader, a texture, a sun map): never a resize. (The old rule, the
// mean of 45 frames, stepped down on this.)
check(run(120, i => (i % 30 === 15 ? 0.1 : F)).length === 0, 'one-off slow frames never change the resolution');
// A steady 45 fps (every third frame shown twice): one step down, then no more while it holds 60 at the new ratio.
{
  let cur = 1.5;
  const w = newResWindow();
  const steps = [];
  for (let i = 0; i < 60 * 120; i++) {
    const d = cur >= 1.5 && i % 3 === 0 ? 2 * F : F;
    const next = paceStep(w, d, cur, 1.5);
    if (next !== null) { cur = next; steps.push(next); }
  }
  check(steps.length === 1 && steps[0] === 1.25, `a steady 45 fps steps down once, to 1.25 (${steps.join(', ') || 'none'})`);
}
// Fast for two minutes after a step down: it must stay down (no step back up, no repeating resize).
{
  const steps = run(10, () => 2 * F).concat(run(120, () => F * 0.9));
  check(steps.every((v, i) => i === 0 || v < steps[i - 1]), 'the resolution never steps back up on the same planet');
}
// Never below the floor, however slow.
check(Math.min(...run(60, () => 0.05)) >= 1, 'it never goes below a ratio of 1 on a high-density screen');

console.log('\nlive sun shadow');
{
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  const cam = sun.shadow.camera;
  Object.assign(cam, { left: -20, right: 20, top: 20, bottom: -20 });
  sun.position.set(0, 50, 0.01);
  sun.target.position.set(0, 0, 0);
  scene.add(sun, sun.target);
  sun.updateMatrixWorld(true);
  sun.target.updateMatrixWorld(true);
  sun.shadow.updateMatrices(sun);
  const body = new THREE.SkinnedMesh(new THREE.BoxGeometry(0.5, 1.8, 0.5), new THREE.MeshStandardMaterial());
  body.castShadow = true;
  body.position.set(120, 0.9, 0);
  scene.add(body);
  scene.updateMatrixWorld(true);
  let redraws = 0;
  for (let i = 0; i < 60; i++) if (castersMoved(sun)) redraws++;
  check(redraws <= 1, `a crew body 120 m away does not redraw the map (${redraws} of 60 frames)`);
  body.position.set(5, 0.9, 0);
  scene.updateMatrixWorld(true);
  redraws = 0;
  for (let i = 0; i < 60; i++) if (castersMoved(sun)) redraws++;
  check(redraws >= 29, `a crew body 5 m away redraws it every other frame (${redraws} of 60 frames)`);
}

console.log('\npre-compile context & smooth draws');
{
  // 1. warmCompile + installPreCompileContext: every item in a multi-item compileAsync slice must see
  //    the post-pass contextNode/MRT/target even after warmCompile's finally leaves the pass on item 0,
  //    and the screen state must be restored between items.
  const defaultCtx = { id: 'default' };
  const passCtx = { id: 'gtao-pass' };
  const passRT = { id: 'pass-rt' };
  const passMRT = { id: 'pass-mrt' };
  let curRT = null, curMRT = null;
  const seenContexts = [];
  const seenBetween = [];
  const fakeRenderer = {
    contextNode: defaultCtx,
    _precompilationState: null,
    _initialized: true,
    userData: {
      defaultContextNode: defaultCtx,
      enterPostPass() {
        const prevRT = curRT, prevMRT = curMRT, prevCtx = fakeRenderer.contextNode;
        curRT = passRT;
        curMRT = passMRT;
        fakeRenderer.contextNode = passCtx;
        return () => { curRT = prevRT; curMRT = prevMRT; fakeRenderer.contextNode = prevCtx; };
      }
    },
    getRenderTarget: () => curRT,
    setRenderTarget: (rt) => { curRT = rt; },
    getMRT: () => curMRT,
    setMRT: (m) => { curMRT = m; },
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    _beginPreCompile(state) {
      curMRT = state.mrt;
      fakeRenderer._precompilationState = state;
    },
    _finishPreCompile() {
      const s = fakeRenderer._precompilationState;
      curMRT = s.outputMRT;
      fakeRenderer._precompilationState = null;
    },
    async compileAsync() {
      const state = {
        useFrameBufferTarget: false,
        renderTarget: curRT,
        outputRenderTarget: curRT,
        activeCubeFace: 0,
        activeMipmapLevel: 0,
        mrt: curMRT,
        outputMRT: curMRT
      };
      fakeRenderer._beginPreCompile(state);
      fakeRenderer._finishPreCompile();
      for (let i = 0; i < 3; i++) {
        fakeRenderer._beginPreCompile(state);
        seenContexts.push({ ctx: fakeRenderer.contextNode, mrt: curMRT, rt: curRT });
        await Promise.resolve();
        fakeRenderer._finishPreCompile();
        seenBetween.push({ ctx: fakeRenderer.contextNode, mrt: curMRT, rt: curRT });
      }
    }
  };
  installPreCompileContext(fakeRenderer);
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
  await warmCompile(fakeRenderer, scene, new THREE.PerspectiveCamera());
  check(
    seenContexts.length === 3 && seenContexts.every(s => s.ctx === passCtx && s.mrt === passMRT && s.rt === passRT),
    'every compileAsync item keeps the post-pass contextNode, MRT and renderTarget'
  );
  check(
    seenBetween.length === 3 && seenBetween.every(s => s.ctx === defaultCtx && s.mrt === null && s.rt === null),
    'screen contextNode, MRT and renderTarget are restored between compileAsync slices'
  );
}
{
  // 2. installSmoothDraws: when st.inFlight is saturated (e.g. live ShadowMap casters on landing),
  //    a new RenderObject whose shader and pipeline are already cached (from warmCompile at another callDepth)
  //    must still draw immediately, while a truly uncompiled pipeline is deferred.
  const nbsCached = { vertexShader: 'vs-warm', fragmentShader: 'fs-warm' };
  const nbsCold = { vertexShader: 'vs-cold', fragmentShader: 'fs-cold' };
  const roWarm = { initialCacheKey: 'k-warm', _nodeBuilderState: null, getNodeBuilderState: () => nbsCached };
  const roCold = { initialCacheKey: 'k-cold', _nodeBuilderState: null, getNodeBuilderState: () => nbsCold };
  const objWarm = { name: 'warm' };
  const objCold = { name: 'cold' };
  let drawn = [];
  const fakeRenderer = {
    userData: {},
    _compilationPromises: null,
    getRenderTarget: () => null,
    _nodes: {
      getForRender: (ro) => ro.getNodeBuilderState(),
      nodeBuilderCache: new Map([['k-warm', nbsCached], ['k-cold', nbsCold]])
    },
    _pipelines: {
      get: () => ({ pipeline: undefined }),
      programs: {
        vertex: new Map([['vs-warm', { id: 1 }]]),
        fragment: new Map([['fs-warm', { id: 2 }]])
      },
      caches: new Map([['1,2,warm-key', { ready: true }]]),
      _getRenderCacheKey: (ro, sv, sf) => `${sv.id},${sf.id},${ro === roWarm ? 'warm-key' : 'cold-key'}`
    },
    _objects: {
      get: (obj) => (obj === objWarm ? roWarm : roCold)
    },
    backend: {
      isWebGPUBackend: false,
      draw: () => {}
    },
    _renderObjectDirect(obj) { drawn.push(obj.name); }
  };
  const st = installSmoothDraws(fakeRenderer);
  st.inFrame = true;
  st.inFlight = 4;
  fakeRenderer._renderObjectDirect(objWarm, null, null, null, null, null, null, null);
  fakeRenderer._renderObjectDirect(objCold, null, null, null, null, null, null, null);
  check(drawn.length === 1 && drawn[0] === 'warm', 'warmed pipeline draws immediately even when inFlight is saturated');
  check(st.deferred === 1, 'uncompiled pipeline is still deferred when inFlight is saturated');
}

console.log('\nthermal & idle pacing');
{
  check(computeBaseDpr(2, 1280, 720, { isWebGPU: true }) === 1.5, '1280x720 WebGPU stays at 1.5 DPR');
  const mbp16 = computeBaseDpr(2, 1728, 1117, { isWebGPU: true });
  check(mbp16 >= 1.0 && mbp16 <= 1.15, `16-inch Retina WebGPU caps DPR to pixel budget (${mbp16})`);
  check(computeBaseDpr(2, 2560, 1440, { isWebGPU: true }) === 1, '5K/Studio Display WebGPU clamps DPR to 1.0');
  check(computeBaseDpr(2, 2560, 1440, { isWebGPU: false }) === 1.5, 'WebGL 2 keeps standard 1.5 DPR cap');

  check(targetFrameMs({ active: true, idleMs: 0 }) === FRAME_MS_60, 'active interaction runs at 60 fps');
  check(targetFrameMs({ active: false, idleMs: IDLE_SOFT_MS + 100 }) === FRAME_MS_30, 'stationary reading paces to 30 fps');
  check(targetFrameMs({ active: false, idleMs: IDLE_DEEP_MS + 100 }) === FRAME_MS_15, 'deep idle paces to 15 fps');
  check(targetFrameMs({ active: true, modalOpen: true }) === FRAME_MS_15, 'open modal paces background stage to 15 fps');
  check(targetFrameMs({ active: false, unfocused: true, idleMs: 500 }) === FRAME_MS_15, 'unfocused window paces to 15 fps');

  // Stationary GTAO pacing: full rate while settling, 1 in STILL_AO_EVERY once settled, immediate resume on motion.
  const fakeR = { info: { frame: 1 }, userData: {}, getDrawingBufferSize(out) { out.set(1280, 720); return out; } };
  const post = new PostEffects(fakeR);
  const c = {
    camera: new THREE.PerspectiveCamera(),
    aoOn: { value: 0 },
    aa: { _historyRenderTarget: { setSize() {} } },
    lastFrame: -10, lastW: 0, lastH: 0, stillFrames: 0, aoTick: 0, skipAo: false,
    lastPos: new THREE.Vector3(), lastQuat: new THREE.Quaternion()
  };
  c.camera.updateMatrixWorld(true);
  let f = 1;
  for (let i = 0; i < JITTER_SETTLE_FRAMES; i++) post.keepHistoryHonest(c, f++);
  let skipped = 0, ran = 0;
  for (let i = 0; i < STILL_AO_EVERY * 3; i++) {
    post.keepHistoryHonest(c, f++);
    if (c.skipAo) skipped++; else ran++;
  }
  check(ran === 3 && skipped === (STILL_AO_EVERY - 1) * 3, `settled GTAO runs 1 in ${STILL_AO_EVERY} frames (ran ${ran}, skipped ${skipped})`);
  c.camera.position.set(0.2, 0, 0);
  c.camera.updateMatrixWorld(true);
  post.keepHistoryHonest(c, f++);
  check(c.skipAo === false, 'moving camera resumes GTAO immediately');
}

console.log('\nphone: nothing stalls the walk');
{
  // 1. A phone's resolution step is kept per world (res-pace.js keptTouchDpr), so the next visit lands at it instead
  //    of resizing the canvas a few seconds into the walk. Planted faults: nothing kept, kept for every world, kept
  //    below the floor or above the base.
  const mem = new Map();
  const store = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  check(keptTouchDpr('kettle', 1.5, store) === null, 'no ratio is kept for a world never visited');
  keepTouchDpr('kettle', 1.25, store);
  check(keptTouchDpr('kettle', 1.5, store) === 1.25, 'a world\'s step down is kept for its next visit');
  check(keptTouchDpr('ligar', 1.5, store) === null, 'one world\'s step is not put on another');
  keepTouchDpr('kettle', 0.5, store);
  check(keptTouchDpr('kettle', 1.5, store) === paceFloor(1.5), 'a kept ratio is never below the pacer\'s floor');
  keepTouchDpr('kettle', 3, store);
  check(keptTouchDpr('kettle', 1.5, store) === 1.5, 'a kept ratio is never above the screen\'s base');
  check(keptTouchDpr(null, 1.5, store) === null, 'nothing is kept without a world');
  const stageSrc = fs.readFileSync(path.join(ROOT, 'src/three/stage.js'), 'utf8');
  // A desktop's picture never goes soft in sight: a step is put on behind a plate only, and never below one pixel to one on a dense screen.
  {
    const desk = newDeskPace(), at = (hidden, cur, world = 'thornmere') => desk.ratio({ hidden, world, cur, base: 1.35 });
    check(paceFloor(1.35) === 1 && paceFloor(1) === 0.8, 'a dense screen is never drawn below one pixel to a CSS pixel');
    check(at(true, 1.35) === null && at(false, 1.35) === null, 'a first visit is at full resolution');
    desk.note('thornmere', 1.1);
    check(at(false, 1.35) === null, 'a desktop\'s resolution never changes in the middle of a walk');
    check(at(true, 1.35) === null, 'nor behind the plate of a bench opened on that walk');
    check(at(true, 1.35, null) === null && at(true, 1.35) === 1.1 && at(true, 1.1) === null, 'the step is put on behind the loading plate of the next visit, once');
    check(at(true, 1.1, 'ligar') === 1.35, 'elsewhere the picture is at its full resolution again');
    const pace = stageSrc.slice(stageSrc.indexOf('  paceUnseen(delta'), stageSrc.indexOf('  setWorldDpr(v)'));
    check(/if \(!this\.isTouch\) \{ this\.paceUnseen\(delta, onPlanet\); return; \}/.test(stageSrc) && /hidden: isLoading\(\)/.test(pace) && (pace.match(/setWorldDpr\(/g) || []).length === 1, 'stage.js changes a desktop\'s resolution only through paceUnseen, behind the plate');
    // A bench drawn sharp has a ratio of its own, put on as it opens and taken off as it is left: nowhere else.
    check(crispDpr(2, 1380, 720) === 2 && crispDpr(1, 1380, 720) === 1 && crispDpr(2, 3000, 1600) < 1.2 && crispDpr(3, 300, 300) === 2, 'a sharp bench is drawn at the screen\'s own ratio, up to 2, within its budget');
    check((stageSrc.match(/this\.sharpen\(/g) || []).length === 3 && /if \(this\._sharp\) \{ this\.resWindow = null; return; \}/.test(pace), 'the sharp ratio is put on and off only as a bench opens, closes or the 3D setting changes');
  }
  check(/if \(!this\.isTouch\) \{ this\.paceUnseen/.test(stageSrc) && /keptTouchDpr\(world, base\)/.test(stageSrc) && /keepTouchDpr\(world, next\)/.test(stageSrc),
    'stage.js paceResolution keeps and re-applies the step on touch devices only');

  // 2. On a phone's WebGL 2 a new program is linked without the main thread waiting for it (renderer.js
  //    linksOffFrame), as on WebGPU. Desktop WebGL 2 is left as three makes it.
  check(linksOffFrame({ isWebGPUBackend: true }, false) === true, 'WebGPU links pipelines off the frame');
  check(linksOffFrame({ isWebGPUBackend: false, parallel: {} }, true) === true, 'a phone\'s WebGL 2 with parallel linking links off the frame');
  check(linksOffFrame({ isWebGPUBackend: false, parallel: null }, true) === false, 'without KHR_parallel_shader_compile three\'s own link is kept');
  check(linksOffFrame({ isWebGPUBackend: false, parallel: {} }, false) === false, 'desktop WebGL 2 is unchanged');
  {
    const made = [];
    const fake = {
      userData: {}, _compilationPromises: null, _currentRenderContext: {},
      getRenderTarget: () => null,
      _nodes: { nodeBuilderCache: new Map(), getForRender: () => ({}) },
      _pipelines: { get: ro => ro.pd },
      _objects: { get: o => o.ro },
      backend: { isWebGPUBackend: false, parallel: {}, draw() {}, createRenderPipeline(ro, promises) { made.push(promises); if (promises) promises.push(Promise.resolve()); } },
      _renderObjectDirect(o) {
        const ro = o.ro;
        if (!ro._nodeBuilderState) ro._nodeBuilderState = this._nodes.getForRender(ro);
        if (ro.pd.pipeline === undefined) { ro.pd.pipeline = {}; this.backend.createRenderPipeline(ro, null); }
        ro.object = o;
        this.backend.draw(ro);
      }
    };
    const st = installSmoothDraws(fake, { touch: true });
    st.inFrame = true;
    fake._renderObjectDirect({ ro: { _nodeBuilderState: null, initialCacheKey: 'p', pd: {} } });
    st.inFrame = false;
    check(made.length === 1 && Array.isArray(made[0]), 'a phone\'s first sight of something new links its program in parallel (no blocking link in the frame)');
  }

  // 2b. A pipeline that fails off the frame is dropped from three's cache and its material built again, three times at most (a wall of
  //     Thornmere was missing for good, 2026-12-22: three itself never tries again).
  {
    const kept = new Map(), data = new Map(), caches = new Map(); let disposed = 0;
    const of = o => { if (!data.has(o)) data.set(o, {}); return data.get(o); };
    const fake = {
      userData: {}, _compilationPromises: null, _currentRenderContext: {}, getRenderTarget: () => null,
      _nodes: { nodeBuilderCache: kept, getForRender: () => ({}) }, _objects: { get: o => o.ro },
      _pipelines: { get: ro => ro.pd, caches, isReady: ro => !of(ro.pipeline).error },
      backend: { isWebGPUBackend: true, get: of, draw() {}, createRenderPipeline(ro, promises) { promises?.push(Promise.resolve().then(() => { of(ro.pipeline).error = ro.bad; })); } },
      _renderObjectDirect() {}
    };
    const st = installSmoothDraws(fake, { touch: false }), say = console.warn; console.warn = () => {};
    const material = { name: 'wall', type: 'm', dispatchEvent: e => { if (e.type === 'dispose') disposed++; } };
    const go = async bad => { const ro = { material, bad, pipeline: { cacheKey: 'k' }, pd: {} }; caches.set('k', ro.pipeline); fake.backend.createRenderPipeline(ro, []); await new Promise(r => setTimeout(r, 0)); const ready = fake._pipelines.isReady(ro); await new Promise(r => setTimeout(r, 0)); return ready; };
    const good = await go(false), clean = disposed === 0 && caches.has('k');
    check(good && clean, 'a pipeline that builds is kept, and its material left alone');
    const ready = await go(true);
    check(!ready && disposed === 1 && !caches.has('k'), 'a pipeline that fails leaves the cache and its material is built again', `ready ${ready}, rebuilt ${disposed}, still cached ${caches.has('k')}`);
    for (let i = 0; i < 6; i++) await go(true);
    check(disposed === 3 && st.remade === 3, 'one that goes on failing is tried three times, not for ever', `tried ${disposed} times`);
    console.warn = say;
  }

  // 2c. A program whose material changes while it is still linking: three's own polling (the real WebGL backend, a GL that answers as a browser
  //     does) must settle, and the program be deleted after it. It polled a deleted program for ever: the plate stayed up (2026-12-26).
  {
    const { default: WebGLBackend } = await import('../node_modules/three/src/renderers/webgl-fallback/WebGLBackend.js');
    const raf = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = f => setTimeout(f, 1);
    const run = async (guard, { drop = true } = {}) => {
      let linked = false, bad = 0, setUp = 0; const dead = new Set(), b = new WebGLBackend();
      b.parallel = { COMPLETION_STATUS_KHR: 1 }; b.state = { useProgram() {} }; b._setupBindings = () => { setUp++; };
      b.gl = { LINK_STATUS: 2, createProgram: () => ({}), attachShader() {}, linkProgram() {}, deleteProgram: p => dead.add(p), getProgramParameter: p => { if (dead.has(p)) { bad++; return null; } return linked; } };
      if (guard) keepLinkingPrograms(b);
      const pipeline = { fragmentProgram: {}, vertexProgram: {} }, list = []; let settled = false, stop = false;
      b.createRenderPipeline({ pipeline, getBindings: () => [] }, list); Promise.all(list).then(() => { settled = true; });
      if (drop) b.destroyPipeline(pipeline);
      linked = true;
      const step = globalThis.requestAnimationFrame; await new Promise(r => setTimeout(r, 25));
      globalThis.requestAnimationFrame = f => { if (!stop) step(f); }; stop = !settled; await new Promise(r => setTimeout(r, 5)); globalThis.requestAnimationFrame = step;
      return { settled, bad, setUp, deleted: dead.size };
    };
    const now = await run(true), plain = await run(true, { drop: false }), before = await run(false);
    check(now.settled && now.bad === 0 && now.setUp === 0 && now.deleted === 1, 'a program dropped while it links is waited for, then deleted, and nothing waits for ever', JSON.stringify(now));
    check(plain.settled && plain.setUp === 1 && plain.deleted === 0, 'a program that is kept is linked and set up as before', JSON.stringify(plain));
    check(!before.settled, 'three still needs this (it settles by itself now: `keepLinkingPrograms` can go)');
    globalThis.requestAnimationFrame = raf;
  }

  // 3. On a phone the world's warm-up builds what is hidden too (a lead's item, a symptom), so it does not build in
  //    the frame it first shows; it is hidden again afterwards. Off a phone hidden things stay unbuilt.
  for (const hidden of [true, false]) {
    const scene = new THREE.Scene();
    const shown = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    const item = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    item.visible = false;
    const group = new THREE.Group();
    group.visible = false;
    const inGroup = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    group.add(inGroup);
    scene.add(shown, item, group);
    const built = new Set();
    const chainShown = o => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
    const fake = {
      _initialized: true, userData: {},
      async compileAsync(sc) { sc.traverse(o => { if (o.isMesh && chainShown(o)) built.add(o); }); }
    };
    await warmCompile(fake, scene, new THREE.PerspectiveCamera(), scene, { hidden });
    if (hidden) {
      check(built.has(item) && built.has(inGroup), 'a phone\'s warm-up builds hidden objects and hidden groups\' children');
      check(!item.visible && !group.visible && shown.visible, 'what was hidden is hidden again after the warm-up');
    } else {
      check(built.has(shown) && !built.has(item) && !built.has(inGroup), 'off a phone hidden objects stay unbuilt, as before');
    }
  }
  check(/const build = \(root, opts = \{\}\) => warmCompile\(r, world\.scene, this\.camera, root, \{ hidden: true, \.\.\.opts \}\)/.test(stageSrc) && /const all = \(opts = \{\}\) => Promise\.all\(\[build\(world\.scene, opts\)/.test(stageSrc),
    'stage.js warmWorld builds hidden objects, on every device');

  // 4. Nothing on the page is laid out again on every frame or every finger move while walking on a phone.
  //    a. The overlay check measures the page only after it changed (or every few seconds), not five times a second.
  {
    let cb = null;
    globalThis.MutationObserver = class { constructor(f) { cb = f; } observe() {} disconnect() {} };
    const { TouchControls } = await import('../src/three/touch-controls.js');
    let measured = 0;
    TouchControls.overlayBlockingNow = () => { measured++; return false; };
    TouchControls.overlayBlocking(0);
    TouchControls.overlayBlocking(200);
    TouchControls.overlayBlocking(400);
    check(measured === 1, `an unchanged page is measured once, not on every check (${measured} of 3)`);
    const el = sel => ({ nodeType: 1, closest: q => (sel && q.includes(sel) ? {} : null) });
    cb([{ target: el('.touch-controls'), attributeName: 'style' }]);
    TouchControls.overlayBlocking(600);
    check(measured === 1, 'the sticks moving does not count as the page changing');
    cb([{ target: el(null), attributeName: 'class' }]);
    TouchControls.overlayBlocking(800);
    check(measured === 2, 'a change anywhere else on the page is measured on the next check');
    TouchControls.overlayBlocking(800 + 2100);
    check(measured === 3, 'the page is measured again after a few seconds even with no change seen');
    delete globalThis.MutationObserver;
  }
  //    b. Source checks for the per-move and per-frame writes and reads.
  const tcSrc = fs.readFileSync(path.join(ROOT, 'src/three/touch-controls.js'), 'utf8');
  const move = tcSrc.slice(tcSrc.indexOf('onPointerMove(e)'), tcSrc.indexOf('onPointerUp(e)'));
  check(/z\.rect \|\| z\.el\.getBoundingClientRect\(\)/.test(move), 'touch-controls.js onPointerMove uses the zone position kept at touch-down (no layout on every move)');
  const fpsSrc = fs.readFileSync(path.join(ROOT, 'src/three/fps-controls.js'), 'utf8');
  check(/if \(this\.promptText !== text\)/.test(fpsSrc), 'fps-controls.js showPrompt writes the prompt only when its text changes');
  check(!/lockLandscape|orientation\.lock/.test(stageSrc), 'stage.js never asks the browser to turn or lock the screen (the game works either way up)');
}

// 14. A shader is written the same way every time, or the browser cannot find the one it compiled on the last visit (gpu/renderer.js).
{
  const { installSteadyUniforms } = await import('../src/three/gpu/renderer.js');
  const { default: Bindings } = await import('../node_modules/three/src/renderers/common/Bindings.js');
  // One shader's shared uniforms in the order its code names them; `first` is how many nodes had been made before, `shuffle` the order they were made in.
  const visit = (first, shuffle) => {
    const b = Object.create(Bindings.prototype), data = new Map(), context = {};
    Object.assign(b, { backend: { renderer: { _currentRenderContext: context } }, _sharedBindGroups: new WeakMap(), has: o => data.has(o), get: o => { if (!data.has(o)) data.set(o, {}); return data.get(o); } });
    installSteadyUniforms({ _bindings: b });
    const names = ['view', 'lamp', 'fog', 'sun'], ids = Object.fromEntries(shuffle.map((n, i) => [n, first + i]));
    const group = order => ({ bindings: [{ isNodeUniformsGroup: true, uniforms: order.map(n => ({ n, nodeUniform: { node: { id: ids[n] } } })) }] });
    const one = b.getSharedBindGroup(group(names)), other = group([...names].reverse()), two = b.getSharedBindGroup(other);
    return { text: one.bindings[0].uniforms.map(u => u.n).join(), later: other.bindings[0].uniforms.map(u => u.n).join(), shared: one === two };
  };
  const a = visit(10, ['view', 'lamp', 'fog', 'sun']), c = visit(5000, ['sun', 'fog', 'view', 'lamp']);
  check(a.text === c.text, `shared uniforms stand in the same order whatever was built before them (${a.text} / ${c.text})`);
  check(a.shared && a.later === a.text && c.shared && c.later === c.text, 'shaders with the same shared uniforms still use one buffer, in one order');
  check(/binding\.uniforms\.sort\( \( a, b \) => a\.nodeUniform\.node\.id - b\.nodeUniform\.node\.id \)/.test(Bindings.prototype.getSharedBindGroup.toString()), 'three still orders them by node number (if not, look at installSteadyUniforms again)');
  const stageSrc = fs.readFileSync(path.join(ROOT, 'src/three/stage.js'), 'utf8');
  check(/const sentAsTheyCome = /.test(stageSrc) && /Promise\.all\(\[all\(\), sentAsTheyCome\(\)\]\)/.test(stageSrc), 'a world\'s pictures are sent to the graphics card while its shaders are built, not after');
}

if (failed) { console.log(`\n${failed} pacing check(s) failed`); process.exit(1); }
console.log('\nall pacing checks passed');

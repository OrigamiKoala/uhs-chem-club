/**
 * verify-pacing.mjs — the two pacers that caused freezes and steady load while walking at 3D On.
 *
 * 1. Resolution (src/three/res-pace.js). Each change of pixel ratio reallocates the canvas and the post-effect
 *    buffers, a freeze in itself. It must ignore one-off slow frames, step down only for a steady shortfall, and
 *    never step back up on the same planet (stepping up and down again was the repeating freeze).
 * 2. The live sun shadow (src/three/shadow-pace.js castersMoved). A crew body far outside the shadow map's box must
 *    not force a redraw; one inside it must.
 */
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
import * as THREE from 'three';
import { newResWindow, paceStep } from '../src/three/res-pace.js';
import { castersMoved } from '../src/three/shadow-pace.js';
const { installPreCompileContext, installSmoothDraws, warmCompile } = await import('../src/three/gpu/renderer.js');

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

if (failed) { console.log(`\n${failed} pacing check(s) failed`); process.exit(1); }
console.log('\nall pacing checks passed');

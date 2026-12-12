/**
 * bellows/atmosphere.js — The sky over Bellows, the cloud sea under it, and the
 * light between them.
 *
 * Bellows is a deck in thin air above a sea of cloud. The sky is deep and dark at
 * the top because there is little air over it to scatter anything, the horizon is
 * a band of pale haze, the sun stands high and white, and below the deck the
 * cloud runs level to the edge of the world, lit from above and blue where it is
 * in its own shadow. It is the one world with no ground: what you stand on is a
 * plate, and what is under the plate is weather.
 *
 * ONE SKY FUNCTION. `bwSky` draws the dome, and the same shader is rendered once
 * into a cube to make the environment the deck's metal reflects. The cloud sea is
 * a plane of its own (`createCloudSea`) that carries its own haze, because it
 * must meet the dome at the horizon in the SAME colour or there is a seam.
 *
 * THE SUN IS NOT A LAMP. It is a bright patch with a halo and no disc, drawn the
 * way Tallow's is: a disc would be the loudest light in the world and would bloom
 * (CLAUDE.md §1, "nothing blooms").
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, cameraPosition, clamp, dot, float, floor, fract, int, length, max, mix, mul, normalize, positionWorld, pow, smoothstep, sub, vec2, vec3, vec4
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';

export const BWSKY = {
  zenith: new THREE.Color('#0b1c52'),
  mid: new THREE.Color('#2e62b0'),
  horizon: new THREE.Color('#c8d6ea'),
  haze: new THREE.Color('#ead9bd'),
  sea: new THREE.Color('#dfe7f3')
};

/** Where the sun stands: 34 degrees up, west-south-west. */
const SUN_EL = THREE.MathUtils.degToRad(34);
const SUN_AZ = THREE.MathUtils.degToRad(250);
export const SUN_DIR = new THREE.Vector3(
  Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), Math.cos(SUN_AZ) * Math.cos(SUN_EL)
).normalize();

/** Shared by the dome, the environment cube and the cloud sea: one clock, one sun. */
export const bwSkyUniforms = uniforms({
  uBwTime: 0,
  uBwZenith: BWSKY.zenith,
  uBwMid: BWSKY.mid,
  uBwHorizon: BWSKY.horizon,
  uBwHaze: BWSKY.haze,
  uBwSea: BWSKY.sea,
  uBwSun: SUN_DIR
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uBwTime, uBwZenith, uBwMid, uBwHorizon, uBwHaze, uBwSea, uBwSun } = bwSkyUniforms;
const bwHash = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	p.assign( fract( p.mul( vec2( 123.34, 456.21 ) ) ) );
	p.addAssign( dot( p, p.add( 45.32 ) ) );

	return fract( p.x.mul( p.y ) );

} ).setLayout( {
	name: 'bwHash',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const bwNoise = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const i = vec2( floor( p ) ).toVar(), f = vec2( fract( p ) ).toVar();
	const u = vec2( f.mul( f ).mul( sub( 3.0, mul( 2.0, f ) ) ) ).toVar();

	return mix( mix( bwHash( i ), bwHash( i.add( vec2( int( 1 ), int( 0 ) ) ) ), u.x ), mix( bwHash( i.add( vec2( int( 0 ), int( 1 ) ) ) ), bwHash( i.add( vec2( int( 1 ), int( 1 ) ) ) ), u.x ), u.y );

} ).setLayout( {
	name: 'bwNoise',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const bwFbm = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const s = float( 0.0 ).toVar(), a = float( 0.5 ).toVar();

	Loop( { start: int( 0 ), end: int( 5 ) }, ( { i } ) => {

		s.addAssign( a.mul( bwNoise( p ) ) );
		p.assign( p.mul( 2.03 ).add( 11.7 ) );
		a.mulAssign( 0.5 );

	} );

	return s;

} ).setLayout( {
	name: 'bwFbm',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );


const bwSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const h = float( d.y ).toVar();
	const col = vec3( mix( uBwHorizon, uBwMid, smoothstep( 0.0, 0.22, h ) ) ).toVar();
	col.assign( mix( col, uBwZenith, smoothstep( 0.18, 0.85, h ) ) );
	const s = float( max( dot( d, normalize( uBwSun ) ), 0.0 ) ).toVar();
	col.addAssign( uBwHaze.mul( pow( s, 6.0 ).mul( 0.38 ).add( pow( s, 48.0 ).mul( 0.55 ) ) ) );
	col.addAssign( vec3( 1.0, 0.97, 0.9 ).mul( pow( s, 700.0 ) ).mul( 2.4 ) );

	If( h.greaterThan( 0.04 ), () => {

		const q = vec2( d.xz.div( h.add( 0.18 ) ) ).toVar();
		const c = float( bwFbm( vec2( q.x.mul( 1.4 ).add( uBwTime.mul( 0.004 ) ), q.y.mul( 9.0 ) ) ) ).toVar();
		col.assign( mix( col, vec3( 0.82, 0.88, 0.97 ), smoothstep( 0.58, 0.86, c ).mul( 0.22 ).mul( smoothstep( 0.04, 0.3, h ) ) ) );

	} );

	const below = float( sub( 1.0, smoothstep( float( - 0.06 ), 0.0, h ) ) ).toVar();

	return mix( col, uBwSea, below );

} );


export function createBwSkyDome(radius = 900) {
  const mat = skyMaterial(d => bwSky(d), { name: 'bellows-sky' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'bellows-sky';
  dome.frustumCulled = false;
  // Drawn after everything that writes depth, so early-z throws away every fragment
  // the deck or the cloud sea has already covered (sky-order.js).
  dome.renderOrder = SKY_RENDER_ORDER;
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/**
 * A dome that follows whatever camera draws it, so the sky never parallaxes.
 * Takes the eye's position (what `update(delta, cameraPos)` is handed by the
 * stage and the voyage), or a camera.
 */
export function followCamera(dome, eye) {
  const pos = eye?.isVector3 ? eye : eye?.position;
  if (pos) dome.position.copy(pos);
}

/**
 * The cloud sea: a level plane of cumulus tops, lit by the sun from the side they
 * face and blue in their own shadow, running to the horizon in the haze's colour.
 * It is one draw call and one noise function; the parallax the eye wants comes
 * from the cloud heads standing out of it (`props.js`).
 */
export function createCloudSea({ radius = 1500, y = -46 } = {}) {
  const { uBwTime, uBwSun, uBwSea } = bwSkyUniforms;
  const mat = new NodeMaterial();
  mat.name = 'bellows-cloud-sea';
  mat.fog = false;
  mat.lights = false;
  mat.fragmentNode = Fn(() => {
    const w = positionWorld;
    const dist = length(w.sub(cameraPosition));
    const p = w.xz.mul(0.011).add(vec2(uBwTime.mul(0.006), uBwTime.mul(0.003))).toVar();
    // Billows: a warped fbm, with a second sample displaced toward the sun for the shading.
    const warp = vec2(bwFbm(p.mul(0.7).add(3.1)), bwFbm(p.mul(0.7).add(8.7))).sub(0.5).toVar();
    const n = bwFbm(p.add(warp.mul(1.6))).toVar();
    const sunStep = normalize(uBwSun.xz.add(1e-4)).mul(0.045);
    const nSun = bwFbm(p.add(warp.mul(1.6)).add(sunStep));
    const body = smoothstep(0.30, 0.74, n).toVar();
    const shade = clamp(n.sub(nSun).mul(7.5).add(0.62), 0.0, 1.0);
    const col = mix(vec3(0.50, 0.60, 0.80), vec3(0.97, 0.97, 0.99), shade).toVar();
    col.assign(mix(vec3(0.24, 0.36, 0.60), col, body));
    // Fine rime on the tops, so a cloud is not a smooth plastic.
    col.addAssign(bwNoise(w.xz.mul(0.18)).sub(0.5).mul(0.04).mul(body));
    // The haze takes the far sea into the sky's own horizon colour.
    col.assign(mix(col, uBwSea, smoothstep(260.0, 1350.0, dist)));
    return vec4(col, 1.0);
  })();
  const geo = new THREE.CircleGeometry(radius, 64);
  geo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(geo, mat);
  sea.name = 'bellows-cloud-sea';
  sea.position.y = y;
  sea.frustumCulled = false;
  sea.userData.phys = 'ground';
  sea.userData.noWeather = true;
  return sea;
}

/**
 * The light on the deck. A white sun high in the west and a hemisphere fill that
 * is the deep sky above and, below, the bright cloud sea throwing the sun back up
 * at the underside of everything.
 */
export function createBwLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#ffefd2'), 2.9);
  key.position.copy(SUN_DIR).multiplyScalar(160);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    const s = 60;
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 420 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  // The sky's fill is a paler, greyer blue than the zenith (it is the whole dome averaged, sun side included), and
  // the bounce off the cloud sea below is white but dimmer than it: at 1.5 with a saturated blue the old fill
  // lit every face alike and blued the whole works. Less fill and more sun lets faces turned from the sun read.
  const hemi = new THREE.HemisphereLight(new THREE.Color('#8ea9d4'), new THREE.Color('#c7ced8'), 1.05);
  return { key, hemi };
}

const _dir = new THREE.Vector3();
const _snap = new THREE.Vector3();

/**
 * The sun's shadow box follows the player in whole texels, so nothing swims, and
 * reports whether it moved (so the shadow is only re-drawn then).
 */
export function followBwShadow(key, focus, step = 0) {
  if (!key.castShadow) return false;
  const cam = key.shadow.camera;
  const texel = (cam.right - cam.left) / key.shadow.mapSize.x;
  const q = Math.max(1, Math.round(step / texel)) * texel;
  _dir.copy(key.position).sub(key.target.position).normalize();
  const right = _snap.set(0, 1, 0).cross(_dir).normalize().clone();
  const up = new THREE.Vector3().copy(_dir).cross(right).normalize();
  const a = Math.round(focus.dot(right) / q) * q;
  const b = Math.round(focus.dot(up) / q) * q;
  const c = Math.round(focus.dot(_dir) / 0.5) * 0.5;
  const target = new THREE.Vector3().copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(_dir, c);
  if (target.equals(key.target.position)) return false;
  key.target.position.copy(target);
  key.position.copy(target).addScaledVector(_dir, 240);
  key.target.updateMatrixWorld();
  return true;
}

/** The sky and a floor of bright cloud rendered into a cube and filtered, for the deck's metal to reflect. */
export function createBwEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createBwSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#dfe7f3').multiplyScalar(0.8) })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  floor.geometry.dispose();
  floor.material.dispose();
  return rt;
}

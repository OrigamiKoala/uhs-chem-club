/**
 * ember/atmosphere.js — The sky over Ember Reach, and the light it throws.
 *
 * A caldera in the afternoon under its own weather. The vents and the lake put
 * up so much steam and fume that the sky is never clear: a sulphur-ochre haze
 * lies on the horizon all round, darkening upward to a smoky umber, and a
 * broken overcast of steam and ash drifts across it from the west. The sun is
 * west-south-west and twenty degrees up, a copper smoulder through the haze
 * with no hard disc. To the north the lava lake under the rim lights the
 * underside of everything that passes over it: the horizon there is orange,
 * and so are the bellies of the clouds.
 *
 * ONE SKY FUNCTION. `erSky` draws the dome, and the same shader is rendered
 * once into a cube to make the environment the water, the cladding and the
 * glass reflect, so the hot spring holds the same sky the player sees.
 *
 * THE FOG IS THE HORIZON'S COLOUR. Aerial perspective is three's own `Fog`, in
 * the colour the dome shows at the horizon, with `near` and `far` read by the
 * voyage when it closes a cloud deck over the world.
 *
 * Aesthetic contract (CLAUDE.md §1): nothing blooms. The glow from the lake is
 * light on haze, broad and dim, and it is a SKY: it lights the ground only by
 * the tint of a weak second key from the north.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, abs, add, atan, cos, dot, exp, float, floor, fract, int, mat2, max, mix, mul, pow, smoothstep, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';

/** Toward the sun: west-south-west, twenty-one degrees up. */
export const EMBER_SUN = new THREE.Vector3(-0.82, 0.39, 0.44).normalize();

/** Toward the lava lake and the cone, measured as atan2(x, z): due north, a little west. */
export const LAKE_AZ = THREE.MathUtils.degToRad(-176);

export const ERSKY = {
  zenith: new THREE.Color('#2e2826'),
  upper: new THREE.Color('#6a5446'),
  horizon: new THREE.Color('#a68b69'),
  haze: new THREE.Color('#b59a72'),
  ground: new THREE.Color('#3b322b'),
  sunGlow: new THREE.Color('#f0a466'),
  sun: new THREE.Color('#ffe0b8'),
  lake: new THREE.Color('#e0662a'),
  cloudLit: new THREE.Color('#e8b78a'),
  cloudBody: new THREE.Color('#5d5049'),
  cloudBelly: new THREE.Color('#c9572a')
};

/** Shared by the dome and the environment cube: one clock for the weather. */
export const erSkyUniforms = uniforms({
  uErTime: 0,
  uErSun: EMBER_SUN,
  uErLakeAz: LAKE_AZ,
  uErZenith: ERSKY.zenith,
  uErUpper: ERSKY.upper,
  uErHorizon: ERSKY.horizon,
  uErHaze: ERSKY.haze,
  uErGround: ERSKY.ground,
  uErSunGlow: ERSKY.sunGlow,
  uErSunCol: ERSKY.sun,
  uErLake: ERSKY.lake,
  uErCloudLit: ERSKY.cloudLit,
  uErCloudBody: ERSKY.cloudBody,
  uErCloudBelly: ERSKY.cloudBelly
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uErTime, uErSun, uErLakeAz, uErZenith, uErUpper, uErHorizon, uErHaze, uErGround, uErSunGlow, uErSunCol, uErLake, uErCloudLit, uErCloudBody, uErCloudBelly } = erSkyUniforms;
const erHash = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	p.assign( fract( p.mul( vec2( 123.34, 456.21 ) ) ) );
	p.addAssign( dot( p, p.add( 45.32 ) ) );

	return fract( p.x.mul( p.y ) );

} ).setLayout( {
	name: 'erHash',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const erNoise = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const i = vec2( floor( p ) ).toVar(), f = vec2( fract( p ) ).toVar();
	const u = vec2( f.mul( f ).mul( sub( 3.0, mul( 2.0, f ) ) ) ).toVar();

	return mix( mix( erHash( i ), erHash( i.add( vec2( int( 1 ), int( 0 ) ) ) ), u.x ), mix( erHash( i.add( vec2( int( 0 ), int( 1 ) ) ) ), erHash( i.add( vec2( int( 1 ), int( 1 ) ) ) ), u.x ), u.y );

} ).setLayout( {
	name: 'erNoise',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const erFbm = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const s = float( 0.0 ).toVar(), a = float( 0.5 ).toVar();

	Loop( { start: int( 0 ), end: int( 5 ) }, ( { i } ) => {

		s.addAssign( a.mul( erNoise( p ) ) );
		p.assign( mat2( 1.6, 1.2, float( - 1.2 ), 1.6 ).mul( p ).add( 7.3 ) );
		a.mulAssign( 0.5 );

	} );

	return s;

} ).setLayout( {
	name: 'erFbm',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const erAir = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const h = float( d.y ).toVar();
	const hp = float( max( h, 0.0 ) ).toVar();
	const az = float( atan( d.x, d.z ) ).toVar();
	const mu = float( max( dot( d, uErSun ), 0.0 ) ).toVar();
	const col = vec3( mix( uErHorizon, uErUpper, smoothstep( 0.0, 0.34, pow( hp, 0.75 ) ) ) ).toVar();
	col.assign( mix( col, uErZenith, smoothstep( 0.3, 0.98, hp ) ) );
	col.assign( mix( col, uErHaze, exp( abs( h ).negate().mul( 14.0 ) ).mul( 0.6 ) ) );
	col.addAssign( uErSunGlow.mul( pow( mu, 4.0 ).mul( 0.42 ).add( pow( mu, 18.0 ).mul( 0.6 ) ).add( pow( mu, 120.0 ).mul( 0.9 ) ) ) );
	col.addAssign( uErSunCol.mul( pow( mu, 900.0 ) ).mul( 0.6 ) );
	const lake = float( pow( max( cos( az.sub( uErLakeAz ) ), 0.0 ), 3.0 ) ).toVar();
	col.addAssign( uErLake.mul( lake ).mul( exp( hp.negate().mul( 9.0 ) ) ).mul( 0.32 ) );

	return col;

} );

const erSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const h = float( d.y ).toVar();
	const col = vec3( erAir( d ) ).toVar();

	If( h.greaterThan( 0.0 ), () => {

		const p = vec2( d.xz.div( h.add( 0.08 ).mul( 1.35 ) ) ).toVar();
		p.addAssign( vec2( uErTime.mul( 0.011 ), uErTime.negate().mul( 0.004 ) ) );
		const base = float( erFbm( p.mul( 0.9 ) ) ).toVar();
		const detail = float( erFbm( p.mul( 2.7 ).add( 13.1 ) ) ).toVar();
		const cover = float( smoothstep( 0.42, 0.78, base.mul( 0.75 ).add( detail.mul( 0.35 ) ) ) ).toVar();
		cover.mulAssign( smoothstep( 0.0, 0.08, h ).mul( add( 0.55, mul( 0.45, smoothstep( 0.9, 0.2, h ) ) ) ) );
		const mu = float( dot( d, uErSun ) ).toVar();
		const az = float( atan( d.x, d.z ) ).toVar();
		const lake = float( pow( max( cos( az.sub( uErLakeAz ) ), 0.0 ), 2.0 ).mul( sub( 1.0, smoothstep( 0.05, 0.55, h ) ) ) ).toVar();
		const cloud = vec3( mix( uErCloudBody, uErCloudLit, smoothstep( float( - 0.2 ), 0.9, mu ).mul( add( 0.4, mul( 0.6, detail ) ) ) ) ).toVar();
		cloud.assign( mix( cloud, uErCloudBelly, lake.mul( sub( 1.0, detail ) ).mul( 0.75 ) ) );
		cloud.addAssign( uErSunGlow.mul( pow( max( mu, 0.0 ), 10.0 ) ).mul( sub( 1.0, cover ) ).mul( 0.5 ) );
		col.assign( mix( col, cloud, cover.mul( 0.85 ) ) );
		col.assign( mix( col, erAir( d ), exp( h.negate().mul( 10.0 ) ).mul( 0.55 ) ) );

	} );

	col.assign( mix( col, uErGround, sub( 1.0, smoothstep( float( - 0.1 ), 0.0, h ) ) ) );

	return col;

} );

export function createErSkyDome(radius = 900) {
  const mat = skyMaterial(d => erSky(d), { name: 'ember-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'ember-sky';
  dome.frustumCulled = false;
  // Drawn last of the opaques, as every world's sky is (sky-order.js).
  dome.renderOrder = SKY_RENDER_ORDER;
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** A dome that follows the eye, so the sky never parallaxes. Takes a position or a camera. */
export function followCamera(dome, eye) {
  const pos = eye?.isVector3 ? eye : eye?.position;
  if (pos) dome.position.copy(pos);
}

/**
 * The light on the shelf. A copper sun from the west-south-west that casts the
 * shadows; a hemisphere fill that is the ochre haze above and the warm bounce
 * off pale sinter below; and a weak orange key from the north, low, with no
 * shadow: the lake's glow on the underside of the world.
 */
export function createErLights({ shadows }) {
  // Realism pass: more of the light comes from the sun and less from an even dome, so faces turned away from it
  // read as shade rather than as the same flat tone (sun 2.15 -> 2.5, hemisphere 1.1 -> 0.82).
  const key = new THREE.DirectionalLight(new THREE.Color('#ffd0a0'), 2.5);
  key.position.copy(EMBER_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    const s = 60;
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  // The bounce is the dark cinder's: warm and weak, well under the sky (it was nearly as bright as the sky).
  const hemi = new THREE.HemisphereLight(new THREE.Color('#cdb08c'), new THREE.Color('#4e3f33'), 0.82);
  const glow = new THREE.DirectionalLight(new THREE.Color('#ff8a4c'), 0.32);
  glow.position.set(-8, 26, -120);
  glow.castShadow = false;
  return { key, hemi, glow };
}

const _dir = new THREE.Vector3();
const _snap = new THREE.Vector3();

/**
 * The sun's shadow box follows the player in whole texels, so nothing swims,
 * and reports whether it moved (so the shadow is only re-drawn then).
 */
export function followErShadow(key, focus, step = 0) {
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

/** The sky rendered into a cube and filtered, for the water, the cladding and the glass to reflect. */
export function createErEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createErSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#7a6452').multiplyScalar(0.5) })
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

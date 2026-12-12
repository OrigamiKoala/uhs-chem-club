/**
 * verdigris/atmosphere.js — The sky over the acid marsh, and the light it throws.
 *
 * A humid, windless afternoon under a low green-grey haze: the horizon is a pale lichen grey, deepening upward to a
 * damp slate, a thick veil of cloud covering most of the sky, and a low sun that is only a brighter patch in the
 * cloud, with no hard disc. The air does not shimmer. Nothing blooms. The same function is the fog colour and the
 * environment map the cladding and the water reflect. The sun's shadow box and the dome that follows the eye are
 * Ember Reach's own (`followErShadow`, `followCamera`): they know nothing about a particular world.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, abs, dot, exp, float, floor, fract, int, mat2, max, mix, mul, pow, smoothstep, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
export { followErShadow as followVdShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: west-south-west, fourteen degrees up. */
export const VERDIGRIS_SUN = new THREE.Vector3(-0.8, 0.3, 0.5).normalize();

export const VDSKY = {
  zenith: new THREE.Color('#5f6f69'),
  upper: new THREE.Color('#7f9087'),
  horizon: new THREE.Color('#a9b4a6'),
  haze: new THREE.Color('#b6beac'),
  ground: new THREE.Color('#7d8a7c'),
  sunGlow: new THREE.Color('#e9e4c4'),
  veilLit: new THREE.Color('#c3cabc'),
  veilBody: new THREE.Color('#78867e')
};

export const vdSkyUniforms = uniforms({
  uVdTime: 0,
  uVdSun: VERDIGRIS_SUN,
  uVdZenith: VDSKY.zenith,
  uVdUpper: VDSKY.upper,
  uVdHorizon: VDSKY.horizon,
  uVdHaze: VDSKY.haze,
  uVdGround: VDSKY.ground,
  uVdSunGlow: VDSKY.sunGlow,
  uVdVeilLit: VDSKY.veilLit,
  uVdVeilBody: VDSKY.veilBody
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uVdTime, uVdSun, uVdZenith, uVdUpper, uVdHorizon, uVdHaze, uVdGround, uVdSunGlow, uVdVeilLit, uVdVeilBody } = vdSkyUniforms;
const vdHash = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	p.assign( fract( p.mul( vec2( 123.34, 456.21 ) ) ) );
	p.addAssign( dot( p, p.add( 45.32 ) ) );

	return fract( p.x.mul( p.y ) );

} ).setLayout( {
	name: 'vdHash',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const vdNoise = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const i = vec2( floor( p ) ).toVar(), f = vec2( fract( p ) ).toVar();
	const u = vec2( f.mul( f ).mul( sub( 3.0, mul( 2.0, f ) ) ) ).toVar();

	return mix( mix( vdHash( i ), vdHash( i.add( vec2( int( 1 ), int( 0 ) ) ) ), u.x ), mix( vdHash( i.add( vec2( int( 0 ), int( 1 ) ) ) ), vdHash( i.add( vec2( int( 1 ), int( 1 ) ) ) ), u.x ), u.y );

} ).setLayout( {
	name: 'vdNoise',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const vdFbm = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const s = float( 0.0 ).toVar(), a = float( 0.5 ).toVar();

	Loop( { start: int( 0 ), end: int( 4 ) }, ( { i } ) => {

		s.addAssign( a.mul( vdNoise( p ) ) );
		p.assign( mat2( 1.6, 1.2, float( - 1.2 ), 1.6 ).mul( p ).add( 7.3 ) );
		a.mulAssign( 0.5 );

	} );

	return s;

} ).setLayout( {
	name: 'vdFbm',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const vdAir = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const hp = float( max( d.y, 0.0 ) ).toVar();
	const mu = float( max( dot( d, uVdSun ), 0.0 ) ).toVar();
	const col = vec3( mix( uVdHorizon, uVdUpper, smoothstep( 0.0, 0.36, pow( hp, 0.75 ) ) ) ).toVar();
	col.assign( mix( col, uVdZenith, smoothstep( 0.35, 1.0, hp ) ) );
	col.assign( mix( col, uVdHaze, exp( abs( d.y ).negate().mul( 12.0 ) ).mul( 0.6 ) ) );
	col.addAssign( uVdSunGlow.mul( pow( mu, 4.0 ).mul( 0.2 ).add( pow( mu, 22.0 ).mul( 0.25 ) ).add( pow( mu, 140.0 ).mul( 0.12 ) ) ) );

	return col;

} );

const vdSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const col = vec3( vdAir( d ) ).toVar();

	If( d.y.greaterThan( 0.0 ), () => {

		const p = vec2( d.xz.div( d.y.add( 0.1 ).mul( 1.2 ) ).add( vec2( uVdTime.mul( 0.008 ), uVdTime.negate().mul( 0.003 ) ) ) ).toVar();
		const cover = float( smoothstep( 0.3, 0.62, vdFbm( p ).mul( 0.8 ).add( vdFbm( p.mul( 2.6 ).add( 5.0 ) ).mul( 0.3 ) ) ) ).toVar();
		cover.mulAssign( smoothstep( 0.0, 0.08, d.y ).mul( 0.8 ) );
		const veil = vec3( mix( uVdVeilBody, uVdVeilLit, smoothstep( float( - 0.2 ), 0.9, dot( d, uVdSun ) ) ) ).toVar();
		col.assign( mix( col, veil, cover.mul( 0.85 ) ) );
		col.assign( mix( col, vdAir( d ), exp( d.y.negate().mul( 10.0 ) ).mul( 0.5 ) ) );

	} );

	return mix( col, uVdGround, sub( 1.0, smoothstep( float( - 0.1 ), 0.0, d.y ) ) );

} );

export function createVdSkyDome(radius = 900) {
  const mat = skyMaterial(d => vdSky(d), { name: 'verdigris-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'verdigris-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/**
 * The sun (the only shadow) and a hemisphere fill: damp sky above, the dark water's olive bounce below. (The realism
 * pass took the fill down from 1.25 and the sun up from 1.9, so faces turned from the sun read darker than faces
 * turned to it, and the bounce from the black water is dim and green, not grey.)
 */
export function createVdLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#f3ead0'), 2.35);
  key.position.copy(VERDIGRIS_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b3c1b7'), new THREE.Color('#545a45'), 0.95);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, for the cladding and the water to reflect. */
export function createVdEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createVdSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#6c7259').multiplyScalar(0.5) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}

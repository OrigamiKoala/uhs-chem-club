/**
 * brinewire/atmosphere.js — The sky over the copper marsh, and the light it throws.
 *
 * A dry, still late afternoon over a salt flat: the horizon is a pale straw-brown where the salt throws the light back,
 * deepening upward through a dusty grey-blue to a slate zenith, thin high streaks of cloud, and a low sun that is a
 * warm patch with no hard disc. The air does not shimmer. Nothing blooms. The same function is the fog colour and the
 * environment map the cladding and the water reflect. The sun's shadow box and the dome that follows the eye are
 * Ember Reach's own (`followErShadow`, `followCamera`): they know nothing about a particular world.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, abs, dot, exp, float, floor, fract, int, mat2, max, mix, mul, pow, smoothstep, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
export { followErShadow as followBwShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: west-south-west, fourteen degrees up. */
export const BRINEWIRE_SUN = new THREE.Vector3(-0.8, 0.3, 0.5).normalize();

export const BWSKY = {
  zenith: new THREE.Color('#566a78'),
  upper: new THREE.Color('#8a9ba3'),
  horizon: new THREE.Color('#c9bb9c'),
  haze: new THREE.Color('#d1c6aa'),
  ground: new THREE.Color('#9b917c'),
  sunGlow: new THREE.Color('#f1d8a4'),
  veilLit: new THREE.Color('#dbd2bd'),
  veilBody: new THREE.Color('#8d98a0')
};

export const bwSkyUniforms = uniforms({
  uBwTime: 0,
  uBwSun: BRINEWIRE_SUN,
  uBwZenith: BWSKY.zenith,
  uBwUpper: BWSKY.upper,
  uBwHorizon: BWSKY.horizon,
  uBwHaze: BWSKY.haze,
  uBwGround: BWSKY.ground,
  uBwSunGlow: BWSKY.sunGlow,
  uBwVeilLit: BWSKY.veilLit,
  uBwVeilBody: BWSKY.veilBody
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uBwTime, uBwSun, uBwZenith, uBwUpper, uBwHorizon, uBwHaze, uBwGround, uBwSunGlow, uBwVeilLit, uBwVeilBody } = bwSkyUniforms;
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

	Loop( { start: int( 0 ), end: int( 4 ) }, ( { i } ) => {

		s.addAssign( a.mul( bwNoise( p ) ) );
		p.assign( mat2( 1.6, 1.2, float( - 1.2 ), 1.6 ).mul( p ).add( 7.3 ) );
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

const bwAir = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const hp = float( max( d.y, 0.0 ) ).toVar();
	const mu = float( max( dot( d, uBwSun ), 0.0 ) ).toVar();
	const col = vec3( mix( uBwHorizon, uBwUpper, smoothstep( 0.0, 0.36, pow( hp, 0.75 ) ) ) ).toVar();
	col.assign( mix( col, uBwZenith, smoothstep( 0.35, 1.0, hp ) ) );
	col.assign( mix( col, uBwHaze, exp( abs( d.y ).negate().mul( 12.0 ) ).mul( 0.6 ) ) );
	col.addAssign( uBwSunGlow.mul( pow( mu, 4.0 ).mul( 0.2 ).add( pow( mu, 22.0 ).mul( 0.25 ) ).add( pow( mu, 140.0 ).mul( 0.12 ) ) ) );

	return col;

} );

const bwSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const col = vec3( bwAir( d ) ).toVar();

	If( d.y.greaterThan( 0.0 ), () => {

		const p = vec2( d.xz.div( d.y.add( 0.1 ).mul( 1.2 ) ).add( vec2( uBwTime.mul( 0.008 ), uBwTime.negate().mul( 0.003 ) ) ) ).toVar();
		const cover = float( smoothstep( 0.3, 0.62, bwFbm( p ).mul( 0.8 ).add( bwFbm( p.mul( 2.6 ).add( 5.0 ) ).mul( 0.3 ) ) ) ).toVar();
		cover.mulAssign( smoothstep( 0.0, 0.08, d.y ).mul( 0.8 ) );
		const veil = vec3( mix( uBwVeilBody, uBwVeilLit, smoothstep( float( - 0.2 ), 0.9, dot( d, uBwSun ) ) ) ).toVar();
		col.assign( mix( col, veil, cover.mul( 0.55 ) ) );
		col.assign( mix( col, bwAir( d ), exp( d.y.negate().mul( 10.0 ) ).mul( 0.5 ) ) );

	} );

	return mix( col, uBwGround, sub( 1.0, smoothstep( float( - 0.1 ), 0.0, d.y ) ) );

} );

export function createBwSkyDome(radius = 900) {
  const mat = skyMaterial(d => bwSky(d), { name: 'brinewire-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'brinewire-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** The sun (the only shadow) and a hemisphere fill: dusty sky above, the dry mud's bounce below. */
export function createBwLights({ shadows }) {
  // Realism pass: more of the light from the sun and less from an even fill, so faces turned from it read as shade.
  const key = new THREE.DirectionalLight(new THREE.Color('#f4e3bd'), 2.25);
  key.position.copy(BRINEWIRE_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  // The sky's fill is cooler and brighter than the bounce off the grey-brown concrete and mud below it, so an underside
  // or a wall's foot is darker than its top (it was one even grey).
  const hemi = new THREE.HemisphereLight(new THREE.Color('#c4cdd1'), new THREE.Color('#6a6150'), 1.0);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, for the cladding and the water to reflect. */
export function createBwEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createBwSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9a9078').multiplyScalar(0.6) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}

/**
 * lodestone/atmosphere.js — Rust-dusk canyon sky and lighting for Lodestone (unit12).
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, abs, dot, exp, float, floor, fract, int, mat2, max, mix, mul, pow, smoothstep, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
export { followErShadow as followLsShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: 11 degrees up in the west-south-west, so it reaches only the top few metres of the canyon's walls. */
export const LODESTONE_SUN = new THREE.Vector3(-0.86, 0.2, -0.46).normalize();

export const LSSKY = {
  zenith: new THREE.Color('#2a1d1a'),
  upper: new THREE.Color('#5a3a2c'),
  horizon: new THREE.Color('#c08158'),
  haze: new THREE.Color('#a06a4a'),
  ground: new THREE.Color('#3a2a24'),
  sunGlow: new THREE.Color('#f2b070'),
  veilLit: new THREE.Color('#c8956e'),
  veilBody: new THREE.Color('#5a3c32')
};

export const lsSkyUniforms = uniforms({
  uLsTime: 0,
  uLsSun: LODESTONE_SUN,
  uLsZenith: LSSKY.zenith,
  uLsUpper: LSSKY.upper,
  uLsHorizon: LSSKY.horizon,
  uLsHaze: LSSKY.haze,
  uLsGround: LSSKY.ground,
  uLsSunGlow: LSSKY.sunGlow,
  uLsVeilLit: LSSKY.veilLit,
  uLsVeilBody: LSSKY.veilBody
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uLsTime, uLsSun, uLsZenith, uLsUpper, uLsHorizon, uLsHaze, uLsGround, uLsSunGlow, uLsVeilLit, uLsVeilBody } = lsSkyUniforms;
const lsHash = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	p.assign( fract( p.mul( vec2( 123.34, 456.21 ) ) ) );
	p.addAssign( dot( p, p.add( 45.32 ) ) );

	return fract( p.x.mul( p.y ) );

} ).setLayout( {
	name: 'lsHash',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const lsNoise = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const i = vec2( floor( p ) ).toVar(), f = vec2( fract( p ) ).toVar();
	const u = vec2( f.mul( f ).mul( sub( 3.0, mul( 2.0, f ) ) ) ).toVar();

	return mix( mix( lsHash( i ), lsHash( i.add( vec2( int( 1 ), int( 0 ) ) ) ), u.x ), mix( lsHash( i.add( vec2( int( 0 ), int( 1 ) ) ) ), lsHash( i.add( vec2( int( 1 ), int( 1 ) ) ) ), u.x ), u.y );

} ).setLayout( {
	name: 'lsNoise',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const lsFbm = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const s = float( 0.0 ).toVar(), a = float( 0.5 ).toVar();

	Loop( { start: int( 0 ), end: int( 4 ) }, ( { i } ) => {

		s.addAssign( a.mul( lsNoise( p ) ) );
		p.assign( mat2( 1.6, 1.2, float( - 1.2 ), 1.6 ).mul( p ).add( 7.3 ) );
		a.mulAssign( 0.5 );

	} );

	return s;

} ).setLayout( {
	name: 'lsFbm',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const lsAir = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const hp = float( max( d.y, 0.0 ) ).toVar();
	const mu = float( max( dot( d, uLsSun ), 0.0 ) ).toVar();
	const col = vec3( mix( uLsHorizon, uLsUpper, smoothstep( 0.0, 0.36, pow( hp, 0.75 ) ) ) ).toVar();
	col.assign( mix( col, uLsZenith, smoothstep( 0.35, 1.0, hp ) ) );
	col.assign( mix( col, uLsHaze, exp( abs( d.y ).negate().mul( 12.0 ) ).mul( 0.55 ) ) );
	col.addAssign( uLsSunGlow.mul( pow( mu, 4.0 ).mul( 0.22 ).add( pow( mu, 22.0 ).mul( 0.25 ) ).add( pow( mu, 140.0 ).mul( 0.14 ) ) ) );

	return col;

} );

const lsSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const col = vec3( lsAir( d ) ).toVar();

	If( d.y.greaterThan( 0.0 ), () => {

		const p = vec2( d.xz.div( d.y.add( 0.1 ).mul( 1.2 ) ).add( vec2( uLsTime.mul( 0.012 ), uLsTime.negate().mul( 0.005 ) ) ) ).toVar();
		const cover = float( smoothstep( 0.28, 0.62, lsFbm( p ).mul( 0.8 ).add( lsFbm( p.mul( 2.6 ).add( 5.0 ) ).mul( 0.3 ) ) ) ).toVar();
		cover.mulAssign( smoothstep( 0.0, 0.08, d.y ).mul( 0.8 ) );
		const veil = vec3( mix( uLsVeilBody, uLsVeilLit, smoothstep( float( - 0.2 ), 0.9, dot( d, uLsSun ) ) ) ).toVar();
		col.assign( mix( col, veil, cover.mul( 0.6 ) ) );
		col.assign( mix( col, lsAir( d ), exp( d.y.negate().mul( 10.0 ) ).mul( 0.45 ) ) );

	} );

	return mix( col, uLsGround, sub( 1.0, smoothstep( float( - 0.1 ), 0.0, d.y ) ) );

} );

export function createLsSkyDome(radius = 900) {
  const mat = skyMaterial(d => lsSky(d), { name: 'lodestone-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'lodestone-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

export function createLsLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#f0c49a'), 1.7);
  key.position.copy(LODESTONE_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  // The fill: the sky above, and below it the light the red rock and grit throw back, which in a slot canyon is most
  // of the light there is (warm, and brighter than the soil's own colour would suggest, off the sunlit upper walls).
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b08a74'), new THREE.Color('#7c4a32'), 1.45);
  return { key, hemi };
}

export function createLsEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createLsSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#7a4632') })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}

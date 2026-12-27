/**
 * cinderhalo/atmosphere.js — Cinder Halo's sky and light (unit14): bright high-ash daylight with a warm sun in the west and the planet's ring, the
 * halo the world is named for, arcing across the sky from north-east to south-west, its shadowed gap clear. The sky shader is Thornmere's
 * (Lodestone's, re-tinted) with the ring added; cells stay dark inside via the cover mask so their own lamps still read warm.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, abs, add, dot, exp, float, floor, fract, int, mat2, max, mix, mul, pow, sin, smoothstep, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
export { followErShadow as followChShadow, followCamera } from '../ember/atmosphere.js';

export const CINDER_SUN = new THREE.Vector3(-0.78, 0.42, 0.22).normalize();
/** The ring's plane, through the planet: its normal. The ring is the band of sky directions nearly square to it. */
export const RING_NORMAL = new THREE.Vector3(0.42, 0.55, -0.72).normalize();

export const CHSKY = {
  zenith: new THREE.Color('#687888'),
  upper: new THREE.Color('#98a6b2'),
  horizon: new THREE.Color('#d8cfc2'),
  haze: new THREE.Color('#cbc1b2'),
  ground: new THREE.Color('#5a524a'),
  sunGlow: new THREE.Color('#fff0d4'),
  veilLit: new THREE.Color('#e6dfd4'),
  veilBody: new THREE.Color('#a6a29c'),
  ring: new THREE.Color('#f2ece1')
};

export const chSkyUniforms = uniforms({
  uChTime: 0,
  uChSun: CINDER_SUN,
  uChZenith: CHSKY.zenith,
  uChUpper: CHSKY.upper,
  uChHorizon: CHSKY.horizon,
  uChHaze: CHSKY.haze,
  uChGround: CHSKY.ground,
  uChSunGlow: CHSKY.sunGlow,
  uChVeilLit: CHSKY.veilLit,
  uChVeilBody: CHSKY.veilBody,
  uChRing: CHSKY.ring,
  uChRingN: RING_NORMAL
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uChTime, uChSun, uChZenith, uChUpper, uChHorizon, uChHaze, uChGround, uChSunGlow, uChVeilLit, uChVeilBody, uChRing, uChRingN } = chSkyUniforms;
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
	const mu = float( max( dot( d, uChSun ), 0.0 ) ).toVar();
	const col = vec3( mix( uChHorizon, uChUpper, smoothstep( 0.0, 0.36, pow( hp, 0.75 ) ) ) ).toVar();
	col.assign( mix( col, uChZenith, smoothstep( 0.35, 1.0, hp ) ) );
	col.assign( mix( col, uChHaze, exp( abs( d.y ).negate().mul( 12.0 ) ).mul( 0.55 ) ) );
	col.addAssign( uChSunGlow.mul( pow( mu, 4.0 ).mul( 0.28 ).add( pow( mu, 22.0 ).mul( 0.32 ) ).add( pow( mu, 140.0 ).mul( 0.22 ) ) ) );

	return col;

} );

const chSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const col = vec3( lsAir( d ) ).toVar();

	If( d.y.greaterThan( 0.0 ), () => {

		const p = vec2( d.xz.div( d.y.add( 0.1 ).mul( 1.2 ) ).add( vec2( uChTime.mul( 0.012 ), uChTime.negate().mul( 0.005 ) ) ) ).toVar();
		const cover = float( smoothstep( 0.28, 0.62, lsFbm( p ).mul( 0.8 ).add( lsFbm( p.mul( 2.6 ).add( 5.0 ) ).mul( 0.3 ) ) ) ).toVar();
		cover.mulAssign( smoothstep( 0.0, 0.08, d.y ).mul( 0.8 ) );
		const veil = vec3( mix( uChVeilBody, uChVeilLit, smoothstep( float( - 0.2 ), 0.9, dot( d, uChSun ) ) ) ).toVar();
		col.assign( mix( col, veil, cover.mul( 0.35 ) ) );
		col.assign( mix( col, lsAir( d ), exp( d.y.negate().mul( 10.0 ) ).mul( 0.45 ) ) );
		const s = float( dot( d, uChRingN ) ).toVar();
		const band = float( smoothstep( 0.075, 0.06, abs( s ) ).mul( smoothstep( 0.004, 0.012, abs( s.sub( 0.018 ) ) ) ) ).toVar();
		const lanes = float( add( 0.55, mul( 0.45, sin( s.mul( 420.0 ) ) ).mul( sin( s.mul( 133.0 ).add( 1.3 ) ) ) ) ).toVar();
		const lit = float( band.mul( lanes ).mul( smoothstep( 0.02, 0.18, d.y ) ).mul( sub( 1.0, cover.mul( 0.6 ) ) ) ).toVar();
		col.assign( mix( col, uChRing, lit.mul( 0.72 ) ) );

	} );

	return mix( col, uChGround, sub( 1.0, smoothstep( float( - 0.1 ), 0.0, d.y ) ) );

} );

export function createChSkyDome(radius = 900) {
  const mat = skyMaterial(d => chSky(d), { name: 'cinderhalo-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'cinderhalo-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

export function createChLights({ shadows }) {
  // Realism pass: more sun and less sky, so a face turned from the sun is darker than one turned to it.
  const key = new THREE.DirectionalLight(new THREE.Color('#f7e6cf'), 2.3);
  key.position.copy(CINDER_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  // The bounce is the black cinder's, weak and a little warm (was #6a6056, nearly as bright as the sky).
  const hemi = new THREE.HemisphereLight(new THREE.Color('#c9d2da'), new THREE.Color('#3e3934'), 1.05);
  return { key, hemi };
}

export function createChEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createChSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#3b3632') })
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

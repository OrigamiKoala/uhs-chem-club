/**
 * thornmere/atmosphere.js — Thornmere's sky and light (unit13): grey daylight under a high overcast, a pale break low in the north, mist on the tar.
 * The sky shader is Lodestone's, re-tinted; the light is flatter and cooler so the rooms' own lamps are the warm thing in the picture.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, abs, dot, exp, float, floor, fract, int, mat2, max, mix, mul, pow, smoothstep, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
export { followErShadow as followTmShadow, followCamera } from '../ember/atmosphere.js';

export const THORNMERE_SUN = new THREE.Vector3(-0.3, 0.62, 0.72).normalize();

export const TMSKY = {
  zenith: new THREE.Color('#4b4f4e'),
  upper: new THREE.Color('#6f736f'),
  horizon: new THREE.Color('#b4b3a6'),
  haze: new THREE.Color('#8f9087'),
  ground: new THREE.Color('#2a2b28'),
  sunGlow: new THREE.Color('#d8d2bc'),
  veilLit: new THREE.Color('#a9a89c'),
  veilBody: new THREE.Color('#55584f')
};

export const tmSkyUniforms = uniforms({
  uTmTime: 0,
  uTmSun: THORNMERE_SUN,
  uTmZenith: TMSKY.zenith,
  uTmUpper: TMSKY.upper,
  uTmHorizon: TMSKY.horizon,
  uTmHaze: TMSKY.haze,
  uTmGround: TMSKY.ground,
  uTmSunGlow: TMSKY.sunGlow,
  uTmVeilLit: TMSKY.veilLit,
  uTmVeilBody: TMSKY.veilBody
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uTmTime, uTmSun, uTmZenith, uTmUpper, uTmHorizon, uTmHaze, uTmGround, uTmSunGlow, uTmVeilLit, uTmVeilBody } = tmSkyUniforms;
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
	const mu = float( max( dot( d, uTmSun ), 0.0 ) ).toVar();
	const col = vec3( mix( uTmHorizon, uTmUpper, smoothstep( 0.0, 0.36, pow( hp, 0.75 ) ) ) ).toVar();
	col.assign( mix( col, uTmZenith, smoothstep( 0.35, 1.0, hp ) ) );
	col.assign( mix( col, uTmHaze, exp( abs( d.y ).negate().mul( 12.0 ) ).mul( 0.55 ) ) );
	col.addAssign( uTmSunGlow.mul( pow( mu, 3.0 ).mul( 0.3 ).add( pow( mu, 22.0 ).mul( 0.25 ) ).add( pow( mu, 140.0 ).mul( 0.14 ) ) ) );

	return col;

} );

const tmSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const col = vec3( lsAir( d ) ).toVar();

	If( d.y.greaterThan( 0.0 ), () => {

		const p = vec2( d.xz.div( d.y.add( 0.1 ).mul( 1.2 ) ).add( vec2( uTmTime.mul( 0.012 ), uTmTime.negate().mul( 0.005 ) ) ) ).toVar();
		const cover = float( smoothstep( 0.28, 0.62, lsFbm( p ).mul( 0.8 ).add( lsFbm( p.mul( 2.6 ).add( 5.0 ) ).mul( 0.3 ) ) ) ).toVar();
		cover.mulAssign( smoothstep( 0.0, 0.08, d.y ).mul( 0.8 ) );
		const veil = vec3( mix( uTmVeilBody, uTmVeilLit, smoothstep( float( - 0.2 ), 0.9, dot( d, uTmSun ) ) ) ).toVar();
		col.assign( mix( col, veil, cover.mul( 0.6 ) ) );
		col.assign( mix( col, lsAir( d ), exp( d.y.negate().mul( 10.0 ) ).mul( 0.45 ) ) );

	} );

	return mix( col, uTmGround, sub( 1.0, smoothstep( float( - 0.1 ), 0.0, d.y ) ) );

} );

export function createTmSkyDome(radius = 900) {
  const mat = skyMaterial(d => tmSky(d), { name: 'thornmere-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'lodestone-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

export function createTmLights({ shadows }) {
  // The realism pass: more of the light comes from the sun's side of the overcast and less from all round, so forms have a lit and
  // a shaded side; the bounce is the dark brown of the pitch it comes off.
  const key = new THREE.DirectionalLight(new THREE.Color('#ddd8c8'), 1.65);
  key.position.copy(THORNMERE_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#959994'), new THREE.Color('#2a2620'), 1.02);
  return { key, hemi };
}

export function createTmEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createTmSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#22201c') })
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

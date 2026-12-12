/**
 * teeter/atmosphere.js — The sky over the salt pans, and the light it throws.
 *
 * A bright afternoon under a pale haze: the horizon is nearly white, paling upward to a washed blue-grey, a thin
 * veil drifting from the west, and a low flat sun with a wide skirt and no hard disc. Just above the horizon the
 * air shimmers, a slow band of evaporation that moves the sky's own colours and nothing else. Nothing blooms.
 * The same function is the fog colour and the environment map the cladding and the brine reflect. The sun's
 * shadow box and the dome that follows the eye are Ember Reach's own (`followErShadow`, `followCamera`): they
 * know nothing about a particular world.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, abs, dot, exp, float, floor, fract, int, mat2, max, mix, mul, pow, sin, smoothstep, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';
export { followErShadow as followTtShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: west-south-west, fourteen degrees up. */
export const TEETER_SUN = new THREE.Vector3(-0.86, 0.25, 0.44).normalize();

export const TTSKY = {
  zenith: new THREE.Color('#7f949f'),
  upper: new THREE.Color('#aebcc0'),
  horizon: new THREE.Color('#dedacb'),
  haze: new THREE.Color('#e8e4d6'),
  ground: new THREE.Color('#c8c3b0'),
  sunGlow: new THREE.Color('#fbe7c0'),
  veilLit: new THREE.Color('#f1ecde'),
  veilBody: new THREE.Color('#a7aeb0')
};

export const ttSkyUniforms = uniforms({
  uTtTime: 0,
  uTtSun: TEETER_SUN,
  uTtZenith: TTSKY.zenith,
  uTtUpper: TTSKY.upper,
  uTtHorizon: TTSKY.horizon,
  uTtHaze: TTSKY.haze,
  uTtGround: TTSKY.ground,
  uTtSunGlow: TTSKY.sunGlow,
  uTtVeilLit: TTSKY.veilLit,
  uTtVeilBody: TTSKY.veilBody
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uTtTime, uTtSun, uTtZenith, uTtUpper, uTtHorizon, uTtHaze, uTtGround, uTtSunGlow, uTtVeilLit, uTtVeilBody } = ttSkyUniforms;
const ttHash = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	p.assign( fract( p.mul( vec2( 123.34, 456.21 ) ) ) );
	p.addAssign( dot( p, p.add( 45.32 ) ) );

	return fract( p.x.mul( p.y ) );

} ).setLayout( {
	name: 'ttHash',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const ttNoise = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const i = vec2( floor( p ) ).toVar(), f = vec2( fract( p ) ).toVar();
	const u = vec2( f.mul( f ).mul( sub( 3.0, mul( 2.0, f ) ) ) ).toVar();

	return mix( mix( ttHash( i ), ttHash( i.add( vec2( int( 1 ), int( 0 ) ) ) ), u.x ), mix( ttHash( i.add( vec2( int( 0 ), int( 1 ) ) ) ), ttHash( i.add( vec2( int( 1 ), int( 1 ) ) ) ), u.x ), u.y );

} ).setLayout( {
	name: 'ttNoise',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const ttFbm = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const s = float( 0.0 ).toVar(), a = float( 0.5 ).toVar();

	Loop( { start: int( 0 ), end: int( 4 ) }, ( { i } ) => {

		s.addAssign( a.mul( ttNoise( p ) ) );
		p.assign( mat2( 1.6, 1.2, float( - 1.2 ), 1.6 ).mul( p ).add( 7.3 ) );
		a.mulAssign( 0.5 );

	} );

	return s;

} ).setLayout( {
	name: 'ttFbm',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const ttAir = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const hp = float( max( d.y, 0.0 ) ).toVar();
	const mu = float( max( dot( d, uTtSun ), 0.0 ) ).toVar();
	const col = vec3( mix( uTtHorizon, uTtUpper, smoothstep( 0.0, 0.36, pow( hp, 0.75 ) ) ) ).toVar();
	col.assign( mix( col, uTtZenith, smoothstep( 0.35, 1.0, hp ) ) );
	col.assign( mix( col, uTtHaze, exp( abs( d.y ).negate().mul( 12.0 ) ).mul( 0.6 ) ) );
	col.addAssign( uTtSunGlow.mul( pow( mu, 4.0 ).mul( 0.3 ).add( pow( mu, 22.0 ).mul( 0.45 ) ).add( pow( mu, 140.0 ).mul( 0.5 ) ) ) );

	return col;

} );

const ttSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const band = float( exp( abs( d.y ).negate().mul( 34.0 ) ) ).toVar();
	d.y.addAssign( band.mul( 0.006 ).mul( sin( d.x.mul( 90.0 ).add( d.z.mul( 70.0 ) ).add( uTtTime.mul( 0.7 ) ) ) ).mul( sin( d.z.mul( 41.0 ).sub( uTtTime.mul( 0.4 ) ) ) ) );
	const col = vec3( ttAir( d ) ).toVar();

	If( d.y.greaterThan( 0.0 ), () => {

		const p = vec2( d.xz.div( d.y.add( 0.1 ).mul( 1.2 ) ).add( vec2( uTtTime.mul( 0.008 ), uTtTime.negate().mul( 0.003 ) ) ) ).toVar();
		const cover = float( smoothstep( 0.45, 0.8, ttFbm( p ).mul( 0.8 ).add( ttFbm( p.mul( 2.6 ).add( 5.0 ) ).mul( 0.3 ) ) ) ).toVar();
		cover.mulAssign( smoothstep( 0.0, 0.08, d.y ).mul( 0.8 ) );
		const veil = vec3( mix( uTtVeilBody, uTtVeilLit, smoothstep( float( - 0.2 ), 0.9, dot( d, uTtSun ) ) ) ).toVar();
		col.assign( mix( col, veil, cover.mul( 0.7 ) ) );
		col.assign( mix( col, ttAir( d ), exp( d.y.negate().mul( 10.0 ) ).mul( 0.5 ) ) );

	} );

	return mix( col, uTtGround, sub( 1.0, smoothstep( float( - 0.1 ), 0.0, d.y ) ) );

} );

export function createTtSkyDome(radius = 900) {
  const mat = skyMaterial(d => ttSky(d), { name: 'teeter-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'teeter-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/**
 * The sun (the only shadow) and a hemisphere fill: pale sky above, the crust's warm bounce below. The realism pass
 * (`docs/plans/realism-teeter.md`) put more of the light in the sun (2.3 -> 2.7) and less in the fill (1.2 -> 0.92),
 * with the bounce darker and warmer than the sky, so a wall in shade reads as shade and the ground's relief shows.
 */
export function createTtLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#fff0d4'), 2.7);
  key.position.copy(TEETER_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#cdd5d7'), new THREE.Color('#a69c86'), 0.92);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, for the cladding and the brine to reflect. */
export function createTtEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createTtSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#d9d6c8').multiplyScalar(0.6) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}

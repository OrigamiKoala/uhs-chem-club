/**
 * mirrowen/atmosphere.js — The sky over Mirrowen, and the light it throws.
 *
 * A tidal shelf in the morning under a high white haze. The horizon is the colour of milk glass,
 * going up to a pale steel blue; a thin broken cirrus lies across it, drifting from the north-west;
 * the sun is east-south-east and about twenty-five degrees up, cold and white, a glare in the haze
 * with no hard disc. Nothing glows: it is the light of a very large, very cold room.
 *
 * ONE SKY FUNCTION. `mwSky` draws the dome, and the same shader is rendered once into a cube to
 * make the environment the water, the cladding and the ice reflect, so the canal holds the same
 * sky the player sees.
 *
 * THE FOG IS THE HORIZON'S COLOUR. Aerial perspective is three's own `Fog`, in the colour the
 * dome shows at the horizon, with `near` and `far` read by the voyage when it closes a cloud deck
 * over the world.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, If, Loop, abs, add, dot, exp, float, floor, fract, int, mat2, max, mix, mul, pow, smoothstep, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';

/** Toward the sun: east-south-east, twenty-five degrees up. */
export const MIRROWEN_SUN = new THREE.Vector3(0.8, 0.46, 0.42).normalize();

export const MWSKY = {
  zenith: new THREE.Color('#7f98ac'),
  upper: new THREE.Color('#a4bac8'),
  horizon: new THREE.Color('#ccd7da'),
  haze: new THREE.Color('#d6dfe1'),
  ground: new THREE.Color('#8b9ca2'),
  sunGlow: new THREE.Color('#eef3f2'),
  sun: new THREE.Color('#ffffff'),
  cloudLit: new THREE.Color('#f1f5f6'),
  cloudBody: new THREE.Color('#aebcc4')
};

/** Shared by the dome and the environment cube: one clock for the weather. */
export const mwSkyUniforms = uniforms({
  uMwTime: 0,
  uMwSun: MIRROWEN_SUN,
  uMwZenith: MWSKY.zenith,
  uMwUpper: MWSKY.upper,
  uMwHorizon: MWSKY.horizon,
  uMwHaze: MWSKY.haze,
  uMwGround: MWSKY.ground,
  uMwSunGlow: MWSKY.sunGlow,
  uMwSunCol: MWSKY.sun,
  uMwCloudLit: MWSKY.cloudLit,
  uMwCloudBody: MWSKY.cloudBody
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uMwTime, uMwSun, uMwZenith, uMwUpper, uMwHorizon, uMwHaze, uMwGround, uMwSunGlow, uMwSunCol, uMwCloudLit, uMwCloudBody } = mwSkyUniforms;
const mwHash = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	p.assign( fract( p.mul( vec2( 123.34, 456.21 ) ) ) );
	p.addAssign( dot( p, p.add( 45.32 ) ) );

	return fract( p.x.mul( p.y ) );

} ).setLayout( {
	name: 'mwHash',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const mwNoise = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const i = vec2( floor( p ) ).toVar(), f = vec2( fract( p ) ).toVar();
	const u = vec2( f.mul( f ).mul( sub( 3.0, mul( 2.0, f ) ) ) ).toVar();

	return mix( mix( mwHash( i ), mwHash( i.add( vec2( int( 1 ), int( 0 ) ) ) ), u.x ), mix( mwHash( i.add( vec2( int( 0 ), int( 1 ) ) ) ), mwHash( i.add( vec2( int( 1 ), int( 1 ) ) ) ), u.x ), u.y );

} ).setLayout( {
	name: 'mwNoise',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const mwFbm = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const s = float( 0.0 ).toVar(), a = float( 0.5 ).toVar();

	Loop( { start: int( 0 ), end: int( 5 ) }, ( { i } ) => {

		s.addAssign( a.mul( mwNoise( p ) ) );
		p.assign( mat2( 1.6, 1.2, float( - 1.2 ), 1.6 ).mul( p ).add( 7.3 ) );
		a.mulAssign( 0.5 );

	} );

	return s;

} ).setLayout( {
	name: 'mwFbm',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const mwAir = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const h = float( d.y ).toVar();
	const hp = float( max( h, 0.0 ) ).toVar();
	const mu = float( max( dot( d, uMwSun ), 0.0 ) ).toVar();
	const col = vec3( mix( uMwHorizon, uMwUpper, smoothstep( 0.0, 0.38, pow( hp, 0.7 ) ) ) ).toVar();
	col.assign( mix( col, uMwZenith, smoothstep( 0.32, 0.98, hp ) ) );
	col.assign( mix( col, uMwHaze, exp( abs( h ).negate().mul( 12.0 ) ).mul( 0.55 ) ) );
	col.addAssign( uMwSunGlow.mul( pow( mu, 3.0 ).mul( 0.26 ).add( pow( mu, 16.0 ).mul( 0.4 ) ).add( pow( mu, 110.0 ).mul( 0.7 ) ) ) );
	col.addAssign( uMwSunCol.mul( pow( mu, 800.0 ) ).mul( 0.5 ) );

	return col;

} );

const mwSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const h = float( d.y ).toVar();
	const col = vec3( mwAir( d ) ).toVar();

	If( h.greaterThan( 0.0 ), () => {

		const p = vec2( d.xz.div( h.add( 0.1 ).mul( 1.2 ) ) ).toVar();
		p.addAssign( vec2( uMwTime.mul( 0.007 ), uMwTime.mul( 0.0035 ) ) );
		const base = float( mwFbm( vec2( p.x.mul( 0.6 ), p.y.mul( 1.5 ) ) ) ).toVar();
		const detail = float( mwFbm( vec2( p.x.mul( 1.8 ), p.y.mul( 4.2 ) ).add( 9.1 ) ) ).toVar();
		const cover = float( smoothstep( 0.46, 0.8, base.mul( 0.8 ).add( detail.mul( 0.3 ) ) ) ).toVar();
		cover.mulAssign( smoothstep( 0.0, 0.07, h ).mul( add( 0.5, mul( 0.5, smoothstep( 0.95, 0.25, h ) ) ) ) );
		const mu = float( dot( d, uMwSun ) ).toVar();
		const cloud = vec3( mix( uMwCloudBody, uMwCloudLit, smoothstep( float( - 0.3 ), 0.9, mu ).mul( add( 0.5, mul( 0.5, detail ) ) ) ) ).toVar();
		cloud.addAssign( uMwSunGlow.mul( pow( max( mu, 0.0 ), 8.0 ) ).mul( sub( 1.0, cover ) ).mul( 0.3 ) );
		col.assign( mix( col, cloud, cover.mul( 0.6 ) ) );
		col.assign( mix( col, mwAir( d ), exp( h.negate().mul( 9.0 ) ).mul( 0.55 ) ) );

	} );

	col.assign( mix( col, uMwGround, sub( 1.0, smoothstep( float( - 0.1 ), 0.0, h ) ) ) );

	return col;

} );

export function createMwSkyDome(radius = 900) {
  const mat = skyMaterial(d => mwSky(d), { name: 'mirrowen-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'mirrowen-sky';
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
 * The light on the shelf. A low, faintly warm sun from the east-south-east that casts the shadows, and
 * a hemisphere fill that is the pale haze above and the darker bounce off stone and snow below. There is no
 * second key: the shelf has no light of its own but its lamps.
 */
export function createMwLights({ shadows }) {
  // A low morning sun is a little warmer than the sky it shines through, and it is the strongest light here.
  const key = new THREE.DirectionalLight(new THREE.Color('#f6efe3'), 2.8);
  key.position.copy(MIRROWEN_SUN).multiplyScalar(240);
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
  // The bounce off grey stone and trodden snow is darker than the sky above it, so undersides read as undersides.
  const hemi = new THREE.HemisphereLight(new THREE.Color('#bccfdc'), new THREE.Color('#5e676a'), 0.92);
  return { key, hemi };
}

const _dir = new THREE.Vector3();
const _snap = new THREE.Vector3();

/**
 * The sun's shadow box follows the player in whole texels, so nothing swims,
 * and reports whether it moved (so the shadow is only re-drawn then).
 */
export function followMwShadow(key, focus, step = 0) {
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

/** The sky rendered into a cube and filtered, for the water, the cladding and the ice to reflect. */
export function createMwEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createMwSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#aab8bd').multiplyScalar(0.55) })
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

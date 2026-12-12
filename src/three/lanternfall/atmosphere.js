/**
 * lanternfall/atmosphere.js — The sky over Lanternfall, and the light it throws.
 *
 * Lanternfall is an ice field under a permanent aurora. The sun is below the
 * horizon and stays there: what lights the ice is a deep blue polar dusk, a
 * band of teal at the edge of the world and, over the top of it, curtains of
 * green and violet light that move all the time. The aurora is the first
 * emission spectrum the player ever sees, so it is drawn as one: a few exact
 * colours, not a smear.
 *
 * ONE SKY FUNCTION. `lfSky` draws the dome, and the same shader is rendered
 * once into a cube to make the environment the ice and the metal reflect, so
 * the aurora is in the frozen lake and in every glossy plate in the world.
 *
 * THE FOG IS THE HORIZON'S COLOUR. Aerial perspective is three's own `Fog`, in
 * the colour the dome shows at the horizon, with `near` and `far` read by the
 * voyage when it closes a cloud deck over the world.
 *
 * Aesthetic contract (CLAUDE.md §1): nothing blooms. The aurora is dim and
 * layered, and it is a SKY: it is never a lamp, and it lights the ground only
 * by the faint tint the directional and hemisphere lights carry.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import {
  Fn, Loop, add, asin, atan, clamp, cos, dot, exp, float, floor, fract, int, length, max, mix, mul, pow, sin, smoothstep, step, sub, vec2, vec3
} from 'three/tsl';
import { SKY_RENDER_ORDER } from '../sky-order.js';

export const LFSKY = {
  zenith: new THREE.Color('#040716'),
  mid: new THREE.Color('#0b1b3b'),
  horizon: new THREE.Color('#1c4a5e'),
  glow: new THREE.Color('#2f7f86'),
  ground: new THREE.Color('#1c2b3d')
};

/** Where the aurora's brightest curtain stands, measured from due south round to the west. */
export const AURORA_AZ = THREE.MathUtils.degToRad(190);

/** Shared by the dome and the environment cube: one clock for the aurora. */
export const lfSkyUniforms = uniforms({
  uLfTime: 0,
  uLfZenith: LFSKY.zenith,
  uLfMid: LFSKY.mid,
  uLfHorizon: LFSKY.horizon,
  uLfGlow: LFSKY.glow,
  uLfGround: LFSKY.ground,
  uLfAuroraAz: AURORA_AZ
});

// The sky as TSL (transpiled from the GLSL it replaces, archived 2026-12-11; layouts kept only on pure functions).
const { uLfTime, uLfZenith, uLfMid, uLfHorizon, uLfGlow, uLfGround, uLfAuroraAz } = lfSkyUniforms;
const lfHash = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	p.assign( fract( p.mul( vec2( 123.34, 456.21 ) ) ) );
	p.addAssign( dot( p, p.add( 45.32 ) ) );

	return fract( p.x.mul( p.y ) );

} ).setLayout( {
	name: 'lfHash',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const lfNoise = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const i = vec2( floor( p ) ).toVar(), f = vec2( fract( p ) ).toVar();
	const u = vec2( f.mul( f ).mul( sub( 3.0, mul( 2.0, f ) ) ) ).toVar();

	return mix( mix( lfHash( i ), lfHash( i.add( vec2( int( 1 ), int( 0 ) ) ) ), u.x ), mix( lfHash( i.add( vec2( int( 0 ), int( 1 ) ) ) ), lfHash( i.add( vec2( int( 1 ), int( 1 ) ) ) ), u.x ), u.y );

} ).setLayout( {
	name: 'lfNoise',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const lfFbm = Fn( ( [ p_immutable ] ) => {

	const p = vec2( p_immutable ).toVar();
	const s = float( 0.0 ).toVar(), a = float( 0.5 ).toVar();

	Loop( { start: int( 0 ), end: int( 4 ) }, ( { i } ) => {

		s.addAssign( a.mul( lfNoise( p ) ) );
		p.assign( p.mul( 2.03 ).add( 11.7 ) );
		a.mulAssign( 0.5 );

	} );

	return s;

} ).setLayout( {
	name: 'lfFbm',
	type: 'float',
	inputs: [
		{ name: 'p', type: 'vec2' }
	]
} );

const lfCurtain = Fn( ( [ az_immutable, el_immutable, seed_immutable, baseEl_immutable, height_immutable, speed_immutable ] ) => {

	const speed = float( speed_immutable ).toVar();
	const height = float( height_immutable ).toVar();
	const baseEl = float( baseEl_immutable ).toVar();
	const seed = float( seed_immutable ).toVar();
	const el = float( el_immutable ).toVar();
	const az = float( az_immutable ).toVar();
	const ripple = float( lfFbm( vec2( az.mul( 2.6 ).add( seed.mul( 7.0 ) ).add( uLfTime.mul( speed ) ), seed.mul( 3.1 ) ) ) ).toVar();
	const fold = float( lfFbm( vec2( az.mul( 6.0 ).sub( uLfTime.mul( speed ).mul( 1.7 ) ), seed.add( 9.0 ) ) ) ).toVar();
	const lower = float( baseEl.add( ripple.sub( 0.5 ).mul( 0.18 ) ) ).toVar();
	const t = float( el.sub( lower ).div( height ) ).toVar();
	const body = float( smoothstep( 0.0, 0.07, t ).mul( sub( 1.0, smoothstep( 0.35, 1.0, t ) ) ) ).toVar();
	const ray = float( add( 0.55, mul( 0.45, lfNoise( vec2( az.mul( 38.0 ).add( seed.mul( 20.0 ) ), uLfTime.mul( 0.4 ) ) ) ) ) ).toVar();
	const vis = float( smoothstep( 0.25, 0.8, fold.add( ripple.sub( 0.5 ).mul( 0.6 ) ) ) ).toVar();
	const low = vec3( 0.12, 1.0, 0.52 ).toVar();
	const high = vec3( 0.55, 0.22, 0.95 ).toVar();
	const c = vec3( mix( low, high, smoothstep( 0.1, 0.95, t ) ) ).toVar();

	return c.mul( body ).mul( ray ).mul( vis );

} );

const lfSky = Fn( ( [ d_immutable ] ) => {

	const d = vec3( d_immutable ).toVar();
	const h = float( d.y ).toVar();
	const az = float( atan( d.x, d.z ) ).toVar();
	const el = float( asin( clamp( h, float( - 1.0 ), 1.0 ) ) ).toVar();
	const col = vec3( mix( uLfHorizon, uLfMid, smoothstep( 0.0, 0.32, h ) ) ).toVar();
	col.assign( mix( col, uLfZenith, smoothstep( 0.28, 0.92, h ) ) );
	const side = float( add( 0.5, mul( 0.5, cos( az.sub( uLfAuroraAz ) ) ) ) ).toVar();
	col.addAssign( uLfGlow.mul( exp( pow( max( h, 0.0 ).mul( 5.5 ), 1.2 ).negate() ) ).mul( add( 0.35, mul( 0.65, side ) ) ) );
	const sp = vec2( az.mul( 62.0 ), el.mul( 62.0 ) ).toVar();
	const s = float( lfHash( floor( sp ) ) ).toVar();
	const star = float( step( 0.9965, s ).mul( smoothstep( 0.1, 0.5, h ) ) ).toVar();
	star.mulAssign( add( 0.55, mul( 0.45, sin( uLfTime.mul( add( 1.0, s.mul( 3.0 ) ) ).add( s.mul( 40.0 ) ) ) ) ) );
	col.addAssign( vec3( 0.75, 0.85, 1.0 ).mul( star ).mul( sub( 1.0, smoothstep( 0.0, 0.9, length( fract( sp ).sub( 0.5 ) ).mul( 2.0 ) ) ) ) );
	const aur = float( smoothstep( float( - 0.2 ), 0.9, cos( az.sub( uLfAuroraAz ) ) ).mul( 0.8 ).add( 0.2 ) ).toVar();
	const a = vec3( lfCurtain( az, el, 1.0, 0.30, 0.55, 0.05 ).add( lfCurtain( az.add( 1.7 ), el, 2.0, 0.40, 0.50, 0.04 ).mul( 0.7 ) ).add( lfCurtain( az.sub( 2.3 ), el, 3.0, 0.22, 0.60, 0.06 ).mul( 0.5 ) ) ).toVar();
	col.addAssign( a.mul( aur ).mul( 0.62 ).mul( smoothstep( 0.02, 0.2, el ) ) );
	col.assign( mix( col, uLfGround, sub( 1.0, smoothstep( float( - 0.12 ), 0.0, h ) ) ) );

	return col;

} );

export function createLfSkyDome(radius = 900) {
  const mat = skyMaterial(d => lfSky(d), { name: 'lanternfall-sky' });  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'lanternfall-sky';
  dome.frustumCulled = false;
  // DRAWN LAST OF THE OPAQUES, NOT FIRST. The dome sits at the far plane and
  // depth-tests, so drawn after the ground it is shaded only on the pixels
  // nothing else covered; drawn first (it was -10) its whole shader ran under
  // every pixel of terrain that then painted over it. Every opaque body in the
  // world writes depth, so the picture is unchanged. The bodies in the sky are
  // opaque and draw before it, which rejects it on their pixels the same way.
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
 * The light on the ice. A cool directional light from high in the aurora's part
 * of the sky, tinted green by it, and a hemisphere fill that is the polar dusk
 * above and a pale blue bounce off the ice below. Nothing here is a sun.
 */
export function createLfLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#8fe8c0'), 1.35);
  key.position.set(-40, 120, -90);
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
  // The bounce is the snow giving back the sky, so it is never brighter than the sky (it was, which lit every face
  // from below as much as from above and flattened them): a dim grey-blue under a brighter dusk overhead.
  const hemi = new THREE.HemisphereLight(new THREE.Color('#5d7fbf'), new THREE.Color('#5f7684'), 1.4);
  return { key, hemi };
}

const _dir = new THREE.Vector3();
const _snap = new THREE.Vector3();

/**
 * The key light's shadow box follows the player in whole texels, so nothing
 * swims, and reports whether it moved (so the shadow is only re-drawn then).
 */
export function followLfShadow(key, focus, step = 0) {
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

/** The sky rendered into a cube and filtered, for the ice and the metal to reflect. */
export function createLfEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createLfSkyDome(100);
  envScene.add(dome);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(95, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#7fa6bb').multiplyScalar(0.55) })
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

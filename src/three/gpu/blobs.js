/**
 * gpu/blobs.js — three's MarchingCubes, for the WebGPU renderer.
 *
 * MarchingCubes counts the corners of its surface in `count`. The WebGPU renderer takes `count` on any mesh for the number of copies to draw, so
 * a surface of 13,000 corners was drawn 13,000 times over (97 million triangles, and the graphics card gave up). Here `count` is a tally only
 * while the surface is being made. Every blob in the game is one of these (`verify:shaders`).
 */
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';

export class Blobs extends MarchingCubes {
  constructor(...args) {
    super(...args);
    const make = this.update;
    this.update = () => { this.count = 0; make.call(this); this.count = undefined; };
  }
}

// Scratch for the WebGPU port: GLSL on stdin -> TSL on stdout, with three's own transpiler. Deleted after the port.
import fs from 'node:fs';
const { default: Transpiler } = await import('three/examples/jsm/transpiler/Transpiler.js');
const { default: GLSLDecoder } = await import('three/examples/jsm/transpiler/GLSLDecoder.js');
const { default: TSLEncoder } = await import('three/examples/jsm/transpiler/TSLEncoder.js');
const glsl = fs.readFileSync(0, 'utf8');
process.stdout.write(new Transpiler(new GLSLDecoder(), new TSLEncoder()).parse(glsl));

/**
 * packed-file.js — reads the shape files (`.bin`, `.glb`) whether they come as they are or packed.
 *
 * In `public/` they are plain numbers, which is how the tools write and check them. The build (`build/slim.mjs`) packs each one, without losing a
 * bit, because a server sends a `.bin` uncompressed: packed, they are under half the size. A packed file says so in its first four bytes, so the
 * dev server's plain ones pass straight through.
 *
 * A PACKED FILE: "AVP1", the plain length (uint32, little-endian), one byte for each 64 KB block naming how the block was laid out (`LAYOUTS`),
 * then all blocks as one deflate stream. Vertex data hardly compresses as it lies, x beside y beside z. Laid out by column (every first byte of a
 * vertex, then every second one), each as its difference from the one before, it does.
 */

export const MAGIC = 0x31505641;   // "AVP1", little-endian
export const BLOCK = 65536;
/** [bytes in a row, whether each is kept as its difference from the row above]. Only ever add to the end: packed files hold the index. */
export const LAYOUTS = [[1, false], [2, true], [4, false], [4, true], [6, true], [8, true], [12, true], [16, true], [24, true]];

/** Milliseconds of unpacking before the page gets a turn. */
const SPELL = 3;
const breath = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise(done => setTimeout(done)));

/** Put a block's bytes back in rows. */
function restore(from, to, at, length, [row, difference]) {
  const rows = Math.floor(length / row);
  if (row === 1 && !difference) { to.set(from.subarray(at, at + length), at); return; }
  for (let c = 0, i = at; c < row; c++) {
    let was = 0;
    for (let r = 0, o = at + c; r < rows; r++, o += row, i++) to[o] = was = difference ? (was + from[i]) & 255 : from[i];
  }
  for (let i = at + rows * row; i < at + length; i++) to[i] = from[i];
}

/** The plain bytes of `buffer`, an ArrayBuffer that may or may not be packed. */
export async function unpack(buffer) {
  if (buffer.byteLength < 8) return buffer;
  const head = new DataView(buffer);
  if (head.getUint32(0, true) !== MAGIC) return buffer;
  const length = head.getUint32(4, true), blocks = Math.ceil(length / BLOCK);
  const layouts = new Uint8Array(buffer, 8, blocks);
  const stream = new Blob([new Uint8Array(buffer, 8 + blocks)]).stream().pipeThrough(new DecompressionStream('deflate'));
  const laid = new Uint8Array(await new Response(stream).arrayBuffer());
  if (laid.length !== length) throw new Error(`packed file: ${laid.length} bytes came out, ${length} went in`);
  const out = new Uint8Array(length);
  let since = performance.now();
  for (let b = 0; b < blocks; b++) {
    restore(laid, out, b * BLOCK, Math.min(BLOCK, length - b * BLOCK), LAYOUTS[layouts[b]]);
    // Bodies and shapes come while the ship is in flight: leave the frames their time.
    if (performance.now() - since > SPELL) { await breath(); since = performance.now(); }
  }
  return out.buffer;
}

/** The plain bytes of a fetched file: use it wherever a `.bin` or `.glb` from `public/` is read, in place of `response.arrayBuffer()`. */
export const unpacked = async response => unpack(await response.arrayBuffer());

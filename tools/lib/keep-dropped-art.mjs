/**
 * keep-dropped-art.mjs — a build empties `dist/`. Any file put in `dist/art/` by hand (one that is not the game's own, from `public/art/`)
 * is moved to `assets-src/art/` first, so reference art dropped there cannot be lost.
 */
import fs from 'node:fs';
import path from 'node:path';

/** Move what is only in `from` to `to`, never over a file already there. Returns the new paths. */
export function rescue(from, own, to) {
  if (!fs.existsSync(from)) return [];
  const moved = [];
  for (const name of fs.readdirSync(from)) {
    if (name === '.DS_Store' || fs.existsSync(path.join(own, name))) continue;
    const { name: stem, ext } = path.parse(name);
    let dest = path.join(to, name);
    for (let n = 2; fs.existsSync(dest); n++) dest = path.join(to, `${stem}-${n}${ext}`);
    fs.mkdirSync(to, { recursive: true });
    fs.renameSync(path.join(from, name), dest);
    moved.push(dest);
  }
  return moved;
}

export function keepDroppedArt() {
  let root, out;
  return {
    name: 'keep-dropped-art',
    apply: 'build',
    configResolved(c) { root = c.root; out = path.resolve(c.root, c.build.outDir); },
    buildStart() {
      for (const f of rescue(path.join(out, 'art'), path.join(root, 'public/art'), path.join(root, 'assets-src/art'))) console.log(`moved to ${path.relative(root, f)}: it was only in dist/art`);
    }
  };
}

/**
 * landing-inline.mjs — writes the landing page into index.html: its styles and letters, the code of its picture (as text, which boot.js
 * starts in a worker) and boot.js itself. So the first response holds the whole page, and nothing else has to arrive before it moves.
 * `verify:landing` holds its size.
 */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const bundle = async (root, entry, o = {}) => {
  const r = await build({ entryPoints: [path.join(root, entry)], bundle: true, write: false, minify: true, format: 'iife', target: 'es2022', legalComments: 'none', ...o });
  return r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
};

export async function landingParts(root) {
  const css = ['src/landing/caps.css', 'src/landing/landing.css'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '');
  const [picture, boot] = await Promise.all([bundle(root, 'src/landing/worker.js', { globalName: 'JOURNEY' }), bundle(root, 'src/landing/boot.js')]);
  return { css, picture, boot };
}

export function landingInline(root) {
  return {
    name: 'landing-inline',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        if (ctx?.filename && !ctx.filename.endsWith('index.html')) return html;
        const { css, picture, boot } = await landingParts(root);
        return html
          .replace('<!--LANDING_HEAD-->', () => `<style>${css}</style><script id="journey-src" type="text/plain">${picture}</script>`)
          .replace('<!--LANDING_BOOT-->', () => `<script>${boot}</script>`);
      }
    }
  };
}

// Bundles a facade.ts (this worktree's, or an older copy beside the same imports) for the running page: it takes three.js
// from the page, so its material can be put on the built town (tools/houses/shots.cjs SWAP, TIME).
//   node tools/houses/swap.cjs <src/render/fabric/facade.ts or a copy in that folder> <out.js>
const path = require('path');
const { buildSync, build } = require('esbuild');
void buildSync;
const [src, out] = process.argv.slice(2);
build({
  stdin: { contents: `import { facadeMaterial } from ${JSON.stringify(path.resolve(src))}; window.__facade = facadeMaterial;`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, format: 'iife', outfile: out, logLevel: 'error',
  plugins: [{ name: 'page-three', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'page' }));
    b.onLoad({ filter: /.*/, namespace: 'page' }, () => ({ contents: 'module.exports = window.__gull.THREE;', loader: 'js' }));
  } }],
}).catch(() => process.exit(1));

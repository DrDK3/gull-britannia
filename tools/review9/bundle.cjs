// Bundles the tests' literal stranger (tests/gull/stranger.ts) and the two second-sitting pilots (tests/gull/m1second.ts,
// m3second.ts) for the browser: node tools/review9/bundle.cjs <out.js>. In the page they play the built game's own
// mission through the game's own step: tools/review9/drive.js is the glue. The held
// controls go in as key events to the window; one-press verbs go in as key presses; the view is turned with Gull.look
// at the stranger's own rate, as a mouse turns it. Nothing is placed. What the tests read from disk (the town) is
// stubbed out: the page has the real one.
const path = require('path');
const esbuild = require('esbuild');
const root = path.join(__dirname, '..', '..');
const out = process.argv[2] || path.join(__dirname, 'hand.js');
const stub = {
  name: 'no-disk',
  setup(b) {
    b.onResolve({ filter: /(realtown|m1world|moverPlans)$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
    // The pilots of the second sittings lay a mission of their own: here they are given the page's.
    b.onLoad({ filter: /m[13]second\.ts$/ }, (a) => ({ loader: 'ts', contents: require('fs').readFileSync(a.path, 'utf8').replace(/new Mission[13]\([^;]*\)\.init\(\)/, 'globalThis.__pageMission').replace('  m.start();\n', '') }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      contents: 'const no=()=>{throw new Error("stub")};export const realTown=no,m1World=no,addRoadTraffic=no,addTankPatrol=no,addTownsfolk=no;export const WATER=0;',
    }));
  },
};
esbuild
  .build({
    stdin: { contents: "export { Stranger } from './tests/gull/stranger'; import * as one from './tests/gull/m1second'; import * as three from './tests/gull/m3second'; import { CovePilot } from './tests/gull/m1pilot'; import { FloatPilot } from './tests/gull/m3pilot'; import { Pilot } from './tests/gull/pilot'; export { one, three, CovePilot, FloatPilot, Pilot };", resolveDir: root, loader: 'ts' },
    bundle: true,
    format: 'iife',
    globalName: 'HANDS',
    platform: 'browser',
    outfile: out,
    external: ['node:*', 'fs', 'path', 'vitest'],
    plugins: [stub],
    logLevel: 'warning',
  })
  .then(() => console.log('wrote', out, require('fs').statSync(out).size));

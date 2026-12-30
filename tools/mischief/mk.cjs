// Writes the step files for the pictures of trouble (O-129): node tools/mischief/mk.cjs <outdir>, then
// GFX=balanced W=960 H=540 node tools/shoot.cjs <url> <pictures> <outdir>/<flight>.json, one flight a run (more in one
// page crashed it on a software renderer). The page plays the tests' own pilots (flights.ts) through key events, the
// view turned by Gull.look: a flight is recorded once, then flown again from the same start and stopped at each
// picture, seen by the player's own camera with the HUD as it is. Nothing is placed.
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const root = path.join(__dirname, '..', '..');
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const stub = {
  name: 'no-disk',
  setup(b) {
    // The town is the page's: what the tests read from disk is not wanted here.
    b.onResolve({ filter: /(realtown|m1world|moverPlans)$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'const no=()=>{throw new Error("stub")};export const realTown=no,m1World=no,addRoadTraffic=no,addTankPatrol=no,addTownsfolk=no;export const WATER=0;' }));
  },
};
const SHOTS = {
  pasty: ['1a-pasty-taken', '1b-pasty-statement', '1c-pasty-table-alone'],
  kerb: ['3a-kerb-spoilt', '3b-kerb-water', '3c-kerb-carried', '3d-kerb-board'],
  mob: ['5a-mob-bait-and-call', '5b-mob-cook'],
  bold: ['6a-bold-notice', '6b-bold-chair', '6c-bold-round-the-table', '6d-bold-mug'],
  permits: ['8a-permits-again', '8b-permits-lunch'],
  count: ['9a-count-the-crust', '9b-count-she-counts', '9c-count-they-number-off', '9d-count-not-you'],
};
esbuild
  .build({
    stdin: { contents: "export * from './tools/mischief/flights'; export { Pilot } from './tests/gull/pilot';", resolveDir: root, loader: 'ts' },
    bundle: true, write: false, format: 'iife', globalName: 'HANDS', platform: 'browser', external: ['node:*', 'fs', 'path', 'vitest'], plugins: [stub], logLevel: 'warning',
  })
  .then((r) => {
    const helper = fs.readFileSync(path.join(root, 'tools/review8/helper.js'), 'utf8');
    const hands = r.outputFiles[0].text + '\n;globalThis.HANDS = HANDS;' + fs.readFileSync(path.join(root, 'tools/review9/drive.js'), 'utf8') + fs.readFileSync(path.join(__dirname, 'drive.js'), 'utf8');
    for (const [k, shots] of Object.entries(SHOTS)) {
      const steps = [
        { eval: helper, wait: 3000 },
        { eval: hands },
        { eval: `S.instrument(); S.fly('${k}')` },
        ...shots.map((s) => ({ eval: `S.to('${s}')`, wait: +(process.env.WAIT_MS || 12000), shot: s })),
      ];
      fs.writeFileSync(path.join(out, `${k}.json`), JSON.stringify(steps));
    }
  });

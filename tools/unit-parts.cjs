// Deals the unit test files (tests/**/*.test.ts, as vite.config.ts includes them) into parts of about equal work,
// for CI (.github/workflows/ci.yml). Vitest's own --shard deals by a hash of each file's name, and on 16 December 2026
// that put the heaviest files together: two of three parts took 18 and 19 minutes against a 20-minute limit while the
// third took five, and a publish was cancelled by the limit.
//
//   node tools/unit-parts.cjs <part> <parts>   the part's files, on one line (for `npx vitest run $(...)`)
//   node tools/unit-parts.cjs --plan <parts>   every part's weight and its heaviest files
//
// A new test file needs no change here: it is dealt at LIGHT. A file that grows past a minute should be added to HEAVY
// (seconds on a CI machine with its part's other files running beside it; the figures are from the unit jobs of
// 16 December). The heaviest file bounds its part, so a file over ten minutes wants splitting, not a new part.
const fs = require('fs');
const path = require('path');

const HEAVY = {
  // (ninth) Estimated from local runs, not yet CI figures.
  'tests/gull/tails.test.ts': 240,
  'tests/gull/runon6.test.ts': 180,
  'tests/gull/crossing5.test.ts': 90,
  'tests/gull/optional.test.ts': 60,
  'tests/gull/surveyPark.test.ts': 60,
  'tests/gull/tankPatrol.test.ts': 944,
  // (the lead) Two whole rounds; estimated from tankPatrol's five, not yet a CI figure.
  'tests/gull/tankStarts.test.ts': 380,
  'tests/gull/wayout4.test.ts': 716,
  'tests/gull/firststarts2.test.ts': 475,
  'tests/gull/firststarts1.test.ts': 358,
  'tests/gull/wayhome3.test.ts': 354,
  'tests/gull/strangerFinishes7b.test.ts': 265,
  'tests/gull/strangerFinishes7a.test.ts': 209,
  'tests/gull/unseen1.test.ts': 172,
  'tests/gull/carsAndPeople.test.ts': 162,
  'tests/gull/strangerFinishes8.test.ts': 296, // (sitting2) 25 December
  'tests/gull/strangerFinds8.test.ts': 300, // (finder) estimated: five ten-minute flights at about a minute each here
  'tests/gull/strangerFinishes34.test.ts': 159,
  'tests/gull/keptcolour.test.ts': 157,
  'tests/gull/openings.test.ts': 231, // (sitting2) 25 December
  'tests/gull/touch.test.ts': 108, // (sitting2) 25 December
  'tests/gull/strangerFinishes1.test.ts': 149,
  'tests/gull/strangerFinishes5.test.ts': 142,
  'tests/gull/tankGun.test.ts': 134,
  'tests/gull/strangerFinishes6.test.ts': 112,
  'tests/gull/landhold.test.ts': 98,
  'tests/gull/m8pilot.test.ts': 90, // estimated from a local run, not yet a CI figure
  'tests/fabric/wayAudit.test.ts': 90,
  'tests/fabric/sunken.test.ts': 90,
  'tests/gull/peopleTown.test.ts': 79,
  'tests/gull/trains.test.ts': 68,
  'tests/gull/strangerFinishes2.test.ts': 63,
  'tests/gull/secondStarts1.test.ts': 240, // (sitting) from the unit job of 23 December
  'tests/gull/secondStarts2.test.ts': 465, // (sitting2) from the unit job of 25 December, as are those marked so
  'tests/gull/secondStarts3.test.ts': 110, // (sitting) the same
  'tests/gull/secondStarts5.test.ts': 300, // (sitting5) estimated from a local run
  'tests/gull/second.test.ts': 212, // (sitting2) 25 December, with File 2's sitting in it
  'tests/gull/standeasy.test.ts': 130, // (beats) estimated from a local run of 84 s
  'tests/gull/monuments.test.ts': 50,
  'tests/gull/ranging1.test.ts': 120, // (pushback) 109 s here on a busy machine
  'tests/gull/hails.test.ts': 90, // (pushback) 80 s here on a busy machine
  'tests/gull/tankEntrance.test.ts': 50,
  'tests/gull/lastwords.test.ts': 45,
  'tests/gull/narrator.test.ts': 44,
  'tests/gull/patrols.test.ts': 38,
  'tests/gull/m2strike.test.ts': 36,
  'tests/gull/solids.test.ts': 34,
};
const LIGHT = 5;

const root = path.join(__dirname, '..');
function walk(dir, out) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.test.ts')) out.push(p);
  }
  return out;
}

function deal(parts) {
  const files = walk('tests', []).sort();
  const weight = (f) => HEAVY[f] ?? LIGHT;
  // Heaviest first, each to the lightest part so far: the same deal on every machine.
  const order = [...files].sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : 1));
  const bins = Array.from({ length: parts }, () => ({ files: [], weight: 0 }));
  for (const f of order) {
    let k = 0;
    for (let i = 1; i < parts; i++) if (bins[i].weight < bins[k].weight) k = i;
    bins[k].files.push(f);
    bins[k].weight += weight(f);
  }
  for (const f of Object.keys(HEAVY)) if (!files.includes(f)) console.error(`unit-parts: ${f} is in HEAVY and is not a test file`);
  return bins;
}

const [a, b] = process.argv.slice(2);
const parts = Number(b);
if (!Number.isInteger(parts) || parts < 1) {
  console.error('usage: node tools/unit-parts.cjs <part> <parts> | --plan <parts>');
  process.exit(2);
}
const bins = deal(parts);
if (a === '--plan') {
  bins.forEach((x, i) => console.log(`part ${i + 1}: ${x.files.length} files, weight ${x.weight} s; ${x.files.slice(0, 4).map((f) => path.basename(f, '.test.ts')).join(', ')}`));
} else {
  const part = Number(a);
  if (!Number.isInteger(part) || part < 1 || part > parts) {
    console.error(`unit-parts: part ${a} of ${parts}?`);
    process.exit(2);
  }
  console.log(bins[part - 1].files.join(' '));
}

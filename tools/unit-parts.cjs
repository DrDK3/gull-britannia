// Deals the unit test files (tests/**/*.test.ts, as vite.config.ts includes them) into parts of about equal work,
// for CI (.github/workflows/ci.yml). Vitest's own --shard deals by a hash of each file's name, and on 16 December 2026
// that put the heaviest files together: two of three parts took 18 and 19 minutes against a 20-minute limit while the
// third took five, and a publish was cancelled by the limit.
//
//   node tools/unit-parts.cjs <part> <parts>   the part's files, on one line (for `npx vitest run $(...)`)
//   node tools/unit-parts.cjs --plan <parts>   every part's weight and its heaviest files
//
// A new test file needs no change here: it is dealt at LIGHT. A file that grows past a minute should be added to HEAVY.
// The heaviest file bounds its part, so a file over ten minutes wants splitting, not a new part (wayhome3 is at twelve).
// On 26 December 2026 five parts took 11 to 19 minutes, two of them within ten seconds of the job's 20-minute limit
// (one was cancelled by it): the table was a mix of figures of 16 to 25 December and guesses, and the tests had grown
// to 12,000 s of work. It is now that day's measured figures, and there were six parts; eight since 27 December,
// when a day's new tests (dealt at LIGHT until they are measured) had two parts at 22 minutes. To measure again: fetch each
// unit job's log (`gh api repos/<owner>/<repo>/actions/jobs/<id>/logs`) and read the reporter's line for each file.
const fs = require('fs');
const path = require('path');

const HEAVY = {
  // Seconds of each file's own tests on a CI machine with its part's other files beside it: the unit jobs of
  // 26 December 2026 (every file of 20 s and more). An estimate is marked so.
  'tests/gull/wayhome3.test.ts': 714,
  'tests/gull/wayout4.test.ts': 632,
  'tests/gull/firststarts2.test.ts': 620,
  'tests/gull/tankPatrol.test.ts': 570,
  'tests/gull/secondStarts2.test.ts': 548,
  'tests/gull/secondStarts5.test.ts': 373,
  'tests/gull/strangerFinds8.test.ts': 347,
  'tests/gull/strangerFinishes7b.test.ts': 343,
  'tests/gull/strangerFinishes7a.test.ts': 326,
  'tests/gull/quietHome.test.ts': 160, // an estimate, from 245 s here for nine starts
  'tests/gull/secondlook.test.ts': 110, // an estimate
  'tests/gull/firstlanding.test.ts': 250, // an estimate, from 257 s here
  'tests/gull/seaplanes.test.ts': 240, // an estimate, from 157 s here
  'tests/gull/ordersPilot.test.ts': 540, // from CI's 725 for thirteen flights, with three of them gone
  'tests/gull/openings.test.ts': 320, // (File 9) with an eighth file's opening: estimated
  'tests/gull/strangerFinishes9.test.ts': 420, // estimated
  'tests/gull/m9pilot.test.ts': 150, // estimated
  'tests/gull/m9.test.ts': 170, // 150 here alone (firstweek)
  'tests/gull/m9shot.test.ts': 165, // measured here alone (encore)
  'tests/gull/firststarts1.test.ts': 266,
  'tests/gull/trouble1.test.ts': 95, // measured here alone (mischief)
  'tests/gull/shakedown.test.ts': 200, // measured here alone (shakedown)
  'tests/gull/trouble4.test.ts': 87, // measured here alone (mischief)
  'tests/gull/boldness.test.ts': 105, // measured here alone (mischief)
  'tests/gull/trouble2.test.ts': 25, // measured here alone (mischief)
  'tests/gull/tankStarts.test.ts': 244,
  'tests/gull/strangerFinishes8.test.ts': 233,
  'tests/gull/tails.test.ts': 224,
  'tests/gull/secondStarts1.test.ts': 217,
  'tests/gull/second.test.ts': 200,
  'tests/gull/strangerFinishes34.test.ts': 187,
  'tests/gull/exerciseStranger.test.ts': 130, // estimated (agent qualify: measured here at 125)
  'tests/gull/strangerFinishes1.test.ts': 184,
  'tests/gull/landhold.test.ts': 179,
  'tests/gull/m6.test.ts': 164,
  'tests/gull/tankGun.test.ts': 163,
  'tests/gull/nearlens3.test.ts': 150, // (nearlens) this and the next two: estimated, from 110, 142 and 49 s here
  'tests/gull/nearlens2.test.ts': 170,
  'tests/gull/nearlens1.test.ts': 65,
  'tests/gull/wildlifeCalls.test.ts': 77,
  'tests/gull/runon6.test.ts': 161,
  'tests/gull/carsAndPeople.test.ts': 159,
  'tests/gull/keptcolour.test.ts': 158,
  'tests/gull/strangerFinishes6.test.ts': 148,
  'tests/gull/escort6.test.ts': 212, // estimated (latefiles)
  'tests/gull/secondStarts3.test.ts': 136,
  'tests/gull/unseen1.test.ts': 130,
  'tests/gull/hails.test.ts': 116,
  'tests/gull/standeasy.test.ts': 115,
  'tests/gull/m3pilot.test.ts': 114,
  'tests/gull/m5pilot.test.ts': 110,
  'tests/gull/ranging1.test.ts': 108,
  'tests/gull/m4pilot.test.ts': 102,
  'tests/gull/farewell.test.ts': 101,
  'tests/gull/surveyPark.test.ts': 91,
  'tests/gull/strangerFinishes5.test.ts': 89,
  'tests/gull/peopleTown.test.ts': 87,
  'tests/gull/m5.test.ts': 82,
  'tests/gull/touch.test.ts': 82,
  'tests/gull/touchFiles234.test.ts': 297, // (glass) this and the next four: from a CI run, scaled as touch.test.ts is
  'tests/gull/touchFiles578.test.ts': 190,
  'tests/gull/touchFiles6.test.ts': 100,
  'tests/gull/touchFiles9.test.ts': 154,
  'tests/gull/touchAgain.test.ts': 375,
  'tests/gull/gale6.test.ts': 80,
  'tests/gull/jets.test.ts': 71,
  'tests/gull/stray1.test.ts': 70,
  'tests/gull/m6pilot.test.ts': 69,
  'tests/gull/middle3.test.ts': 65,
  'tests/gull/patrols.test.ts': 63,
  'tests/gull/roofs12.test.ts': 61,
  'tests/gull/lastwords.test.ts': 60,
  'tests/gull/m2real.test.ts': 60,
  'tests/gull/passages.test.ts': 59,
  'tests/gull/steamer.test.ts': 59,
  'tests/gull/awards.test.ts': 54,
  'tests/gull/strangerFinishes2.test.ts': 52,
  'tests/gull/jetSound.test.ts': 50,
  'tests/gull/moorings.test.ts': 50,
  'tests/gull/archiveFind.test.ts': 49,
  'tests/gull/jetsFiles.test.ts': 46,
  'tests/gull/tankEntrance.test.ts': 46,
  'tests/gull/trains.test.ts': 46,
  'tests/gull/narrator.test.ts': 44,
  'tests/gull/samWake.test.ts': 42,
  'tests/gull/crossing5.test.ts': 41,
  'tests/gull/monuments.test.ts': 40,
  'tests/gull/smoothTurns.test.ts': 38,
  'tests/gull/m4.test.ts': 37,
  'tests/gull/solids.test.ts': 36,
  'tests/gull/m6end.test.ts': 35,
  'tests/gull/additionsStreet.test.ts': 34,
  'tests/gull/m2strike.test.ts': 32,
  'tests/gull/moversPilot.test.ts': 32,
  'tests/gull/additionThings.test.ts': 31,
  'tests/gull/m3.test.ts': 31,
  'tests/gull/signsFit.test.ts': 31,
  'tests/gull/tableView.test.ts': 30,
  'tests/gull/m3putback.test.ts': 29,
  'tests/gull/samPractice.test.ts': 29,
  'tests/gull/wildlife.test.ts': 29,
  'tests/gull/coachJets.test.ts': 28,
  'tests/gull/looseCraft.test.ts': 28,
  'tests/gull/rdycShore.test.ts': 28,
  'tests/gull/battery.test.ts': 26,
  'tests/gull/permits.test.ts': 26,
  'tests/gull/roadTraffic.test.ts': 26,
  'tests/gull/trainsPilot.test.ts': 25,
  'tests/gull/carriage.test.ts': 24,
  'tests/gull/foley.test.ts': 24,
  'tests/gull/planprompt34.test.ts': 24,
  'tests/gull/m2pilot.test.ts': 23,
  'tests/gull/m7pilot.test.ts': 23,
  'tests/gull/filesFeet.test.ts': 22,
  'tests/gull/landlesson.test.ts': 22,
  'tests/gull/m8pilot.test.ts': 21,
  'tests/gull/night6.test.ts': 21,
  'tests/gull/lookouts.test.ts': 20,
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

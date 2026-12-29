// Writes tools/farwood/eyes.json: the woods from where a player sees them (agent farwood), for tools/cinema/frames.cjs and
// tools/proof/times.cjs. The review's frames and the canopy's eyes that the brief names, and eyes of my own: a gull over the
// river at each valley side, the castle's turf up its wood, Kingswear's station at evening, a wood's edge just past the
// near leaves, each at the hours that matter.
const fs = require('fs');
const path = require('path');
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const cin = read('cinema/frames.json');
const can = read('canopy/eyes.json');
const pick = (l, ...names) => names.map((n) => l.find((s) => s.name.startsWith(n)));
const EVE = { sun: [8, 300], evening: 1 };
const c2 = can.find((s) => s.name.startsWith('c2'));
// The same wood's edge as c2's, from further back and higher: its trees are 70 to 150 m off.
const edge = (back, up, side = 0) => c2.js.replace(/const \[e,n\]=b,E=.*$/, `const [e,n]=b,E=e-s*${back}+c*${side},N=n-c*${back}-s*${side},X=e+s*20,Y=n+c*20;window.CAM=[[E,N,G(E,N)+${up}],[X,Y,G(X,Y)+7]];return JSON.stringify([E,N]);`);
const west = { file: 'free', cam: [[400, -400, 32], [330, -800, 48]], fov: 50 };
const east = { file: 'free', cam: [[-110, 930, 32], [330, 1120, 45]], fov: 50 };
const out = [
  cin[0],
  ...pick(cin, '08', '09', '15', '18').map((s) => ({ ...s, ...(s.chase ? {} : { fov: 70 }) })),
  ...pick(can, 'c1', 'c2', 'c6', 'c9'),
  { name: 'f1_west_noon', ...west },
  { name: 'f1_west_evening', ...west, ...EVE },
  { name: 'f1_west_cloud', ...west, weather: 'gale' },
  { name: 'f2_east_noon', ...east },
  { name: 'f2_east_evening', ...east, ...EVE },
  { name: 'f3_castle_wood', file: 'free', camG: [536, -668, 1.7, 430, -775, 12], fov: 60 },
  { name: 'f4_station_evening', file: 'free', cam: [[-20, 200, 8], [-500, 1150, 45]], fov: 40, ...EVE },
  { name: 'f5_edge_80', file: 'free', sun: [34, 95], js: edge(75, 9), fov: 50 },
  { name: 'f5_edge_into_sun', file: 'free', sun: [14, 220], js: edge(75, 9), fov: 50 },
  { name: 'f6_mist', file: 'm5', cam: [[400, -400, 32], [330, -800, 48]], fov: 50 },
  { name: 'f7_night', file: 'm6', cam: [[-110, 930, 32], [330, 1120, 45]], sun: [-9, 325], dark: 0.9, fov: 50 },
];
fs.writeFileSync(path.join(__dirname, 'eyes.json'), JSON.stringify(out, null, 1) + '\n');
// A gull's flight at 12 m/s at that wood's edge, over it and down the other side: a frame every half second (fly.json).
const fly = [];
for (let i = 0; i < 26; i++) fly.push({ name: `fly_${String(i).padStart(2, '0')}`, file: 'free', sun: [34, 95], js: edge(130 - i * 6, 16), fov: 60 });
fs.writeFileSync(path.join(__dirname, 'fly.json'), JSON.stringify(fly, null, 1) + '\n');
// What a frame costs: the review's twenty and three eyes close under trees (times.json, for tools/proof/times.cjs).
fs.writeFileSync(path.join(__dirname, 'times.json'), JSON.stringify([...cin.filter((s) => /^\d\d_/.test(s.name)), ...pick(can, 'c2', 'c9', 'c10')], null, 1) + '\n');

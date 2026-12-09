// Writes the steps files for agent figures2's pictures (S-5 people, S-11 S-197, Oberst): node tools/figures2/mk.cjs
// Then: tools/figures2/run.sh <url> <outdir> <piece>…  (pieces: sub dog people; add QUERY='?quality=high' for balanced).
// The helper is the second review's (tools/review2/d.json), with the HUD hidden and the game held still for each shot.
const fs = require('fs');
const path = require('path');

const review = JSON.parse(fs.readFileSync(path.join(__dirname, '../review2/d.json'), 'utf8'));
const helper = review[0].eval;
const hide = `(() => { const s = document.createElement('style'); s.textContent = '.gb-hudroot{visibility:hidden !important}'; document.head.appendChild(s); return 'hud hidden'; })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const gateOf = (id) => `(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation(${JSON.stringify(id)}); return 1; })()`;
// Hold still after posing: the pictures before and after are of the same moment.
const hold = (src) => `(() => { const r = ${src}; S.g.frozen = true; return r; })()`;
const W = 7000;
// S-197's frame (src/gull/game/m4boat.ts FRAME: amidships at (-222, 1169.5), bow south): a along to the bow, c to starboard (west).
const at = (a, c) => [-222 - c, 1169.5 - a];
const P = (a, c) => at(a, c).join(', ');

const pieces = {};
pieces.sub = [
  { eval: helper },
  { eval: hide },
  { eval: gateOf('m4') },
  { eval: ready, wait: 9000, shot: 'sub01_ready_m4' },
  { eval: `S.open('m4'); S.run(120); ${hold(`S.air(${P(0, -60)}, 20, ${P(-2, 0)})`)}`, wait: W, shot: 'sub02_air60' },
  { eval: hold(`S.air(${P(22, -18)}, 9, ${P(-4, 0)})`), wait: W, shot: 'sub03_air20' },
  { eval: hold(`S.air(${P(40, 6)}, 6, ${P(0, 0)})`), wait: W, shot: 'sub04_bow_quarter' },
  { eval: hold(`S.stand(${P(-3, 8.5)}, ${P(-9, 0)})`), wait: W, shot: 'sub05_jetty' },
  { eval: hold(`S.stand(${P(-22, 0)}, ${P(-8, 0)})`), wait: W, shot: 'sub06_casing_aft' },
  { eval: hold(`S.stand(${P(26, 0)}, ${P(-8, 0)})`), wait: W, shot: 'sub07_casing_bow' },
  { eval: `S.open('m6'); S.run(600); ${hold('S.near(S.g.mission.boatProp.pos, 40, 14, 14)')}`, wait: W, shot: 'sub08_night_m6' },
  { eval: hold('S.near(S.g.mission.boatProp.pos, 18, 6, 6)'), wait: W, shot: 'sub09_night_m6_close' },
];
// The casing: the gull a metre over it (S.stand finds the river, not the boat: her deck is not in the baked grid).
pieces.subdeck = [
  { eval: helper },
  { eval: hide },
  { eval: `S.open('m4'); S.run(120); ${hold(`S.air(${P(-28, -0.6)}, 3.4, ${P(-17, 0.4)})`)}`, wait: W, shot: 'sub06_casing_aft' },
  { eval: hold(`S.air(${P(27, 0.2)}, 3.4, ${P(12, 0)})`), wait: W, shot: 'sub07_casing_bow' },
  { eval: hold(`S.air(${P(-17, 6)}, 4.5, ${P(-22, 0)})`), wait: W, shot: 'sub10_deckhands' },
  { eval: hold(`S.air(${P(-9, 0)}, 5.0, ${P(18, 0)})`), wait: W, shot: 'sub11_bridge' },
];
pieces.dog = [
  { eval: helper },
  { eval: hide },
  { eval: `S.open('m5'); S.run(300); ${hold('S.near(S.g.mission.watch.dog.pos, 20, 5, 6)')}`, wait: W, shot: 'dog01_road_20m' },
  { eval: hold('S.near(S.g.mission.watch.dog.pos, 10, 3, 3)'), wait: W, shot: 'dog02_road_10m' },
  { eval: `(() => { const d = S.g.mission.watch.dog.pos; const y = S.g.mission.watch.dog.yaw; return ${hold('S.stand(d.e + Math.sin(y + 1.2) * 2.6, d.n + Math.cos(y + 1.2) * 2.6, d.e, d.n)')}; })()`, wait: W, shot: 'dog03_road_3m' },
  { eval: 'S.g.mission.watch.dog.doing + " " + JSON.stringify(S.g.mission.watch.dog.pos)' },
  { eval: 'S.until("Math.abs(m.watch.dog.pos.e + 222) < 60 && m.watch.dog.pos.e > -262", 400)' },
  { eval: hold('S.near(S.g.mission.watch.dog.pos, 20, 5, 6)'), wait: W, shot: 'dog04_ferry_20m' },
  { eval: hold('S.near(S.g.mission.watch.dog.pos, 10, 3, 3)'), wait: W, shot: 'dog05_ferry_10m' },
  { eval: 'S.g.mission.watch.dog.doing + " " + JSON.stringify(S.g.mission.watch.dog.pos)' },
];
pieces.people = [
  { eval: helper },
  { eval: hide },
  { eval: `S.open('m2'); ${hold('S.stand(-291.2, 284.5, -295.5, 290)')}`, wait: W, shot: 'ppl01_m2_crowd_3m' },
  { eval: hold('S.stand(-290.8, 330, -295, 326)'), wait: W, shot: 'ppl02_m2_crowd_north' },
  { eval: `S.open('free', 'breeze'); ${hold('S.stand(-352, 392, -300, 394)')}`, wait: W, shot: 'ppl03_eye_quay' },
  { eval: hold('S.stand(-392, 409, -402, 413)'), wait: W, shot: 'ppl04_eye_duke' },
  { eval: hold('S.stand(-288, 300, -282, 270)'), wait: W, shot: 'ppl05_eye_south_embankment' },
  { eval: hold('S.air(-250, 330, 10, -290, 300)'), wait: W, shot: 'ppl06_air_embankment' },
];
for (const [k, v] of Object.entries(pieces)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1) + '\n');
console.log('wrote', Object.keys(pieces).join(' '));

// Shot lists for agent water2 (the water close to: a swimming gull's eye, contact at hulls, walls and the gull).
//
//   node tools/water2/mk.cjs            writes tools/water2/{swim,float,moor,evening,air}.json
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:4211/ docs/screenshots/water2/before/perf tools/water2/swim.json
//   QUERY="?quality=high" ... for Balanced.
//
// Each list starts the page's helpers (S.*), poses with the game frozen and stepped, and hides the HUD.
const fs = require('fs');
const path = require('path');

const helpers = `const g = window.__gull.game; g.dynRes && (g.dynRes.frame = () => undefined); window.S = { g,
 run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
 hide() { if (!document.getElementById('w2-hud')) { const s = document.createElement('style'); s.id = 'w2-hud'; s.textContent = 'body *{visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(s); } return 1; },
 free(w) { g.frozen = false; g.toTitle && g.toTitle(); g.startOperation('free', w || 'breeze'); g.begin('keys'); g.frozen = true; S.run(60); return 'free'; },
 go(id) { g.frozen = false; g.toTitle && g.toTitle(); g.startOperation(id); g.begin('keys'); g.mission.skipTutorial && g.mission.skipTutorial(); g.frozen = true; S.run(120); return id; },
 wet(e, n, de, dn, extra) { const w = g.mission.world; let k = 0; while (k < 300 && !w.isWater(e + de * k, n + dn * k)) k++; k += extra || 0; return [+(e + de * k).toFixed(1), +(n + dn * k).toFixed(1)]; },
 swim(e, n, te, tn, cam) { g.frozen = true; const m = g.mission; const w = m.world; const yaw = Math.atan2(te - e, tn - n); m.gull.spawn({ e, n, h: w.waterLevel + 0.05 }, yaw, 0); m.gull.setMode(2); m.gull.vel = { e: 0, n: 0, h: 0 }; S.run(40); g.setCamera(cam || 'chase'); S.run(90); const v = g.view; v.blend = { p: v.camera.position.clone(), q: v.camera.quaternion.clone(), t: 99 }; return { at: [e, n], water: w.isWater(e, n), mode: m.gull.mode, h: +m.gull.pos.h.toFixed(2), wl: +w.waterLevel.toFixed(2) }; },
 swimOff(e, n, de, dn, extra, te, tn, cam) { const [a, b] = S.wet(e, n, de, dn, extra); return S.swim(a, b, te, tn, cam); },
 cam(e, n, h, te, tn, th) { g.frozen = true; g.view.viewModel.visible = false; const wl = g.mission.world.waterLevel; g.view.freeCamera([e, n, wl + h], [te, tn, wl + th]); g.view.water.resetField(); return [e, n, h].join(); },
 moor(e, n) { const spots = g.view.dart.mooringSpots; let b = null, bd = 1e9; for (const s of spots) { const d = Math.hypot(s.e - e, s.n - n); if (d < bd) { bd = d; b = s; } } return b && { e: +b.e.toFixed(1), n: +b.n.toFixed(1), l: b.l }; },
 info(name) { const i = g.view.renderer.info.render; const u = g.view.water.material.uniforms; return { name, calls: i.calls, tris: i.triangles, preset: g.view.graphics.preset, cam: g.view.camera.position.toArray().map(x => +x.toFixed(2)), night: +u.uNight.value.toFixed(2), wind: +u.uWindSpeed.value.toFixed(1) }; }
}; const p = new URLSearchParams(location.search).get('preset'); if (p) g.setGraphicsPreset(p); 'ok ' + g.view.graphics.preset`;

const WAIT = 9000;
const shot = (ev, name) => [{ eval: ev, wait: WAIT, shot: name }, { eval: `S.info('${name}')` }];
const lists = {
  // The four swimming spots, chase camera and first person (free flight, breeze).
  swim: [
    { eval: helpers }, { eval: "S.free('breeze'); S.hide()" },
    // Off the Royal Dart Hotel: from the review's spot (20, 52), west to the water and 6 m out, looking up the river.
    ...shot("S.swimOff(20, 52, -1, 0, 6, -250, 600, 'chase')", 's01_kingswear_chase'),
    ...shot("S.swimOff(20, 52, -1, 0, 6, -250, 600, 'first')", 's02_kingswear_first'),
    ...shot("S.swim(-330, 372, -322, 420, 'chase')", 's03_float_chase'),
    ...shot("S.swim(-330, 372, -322, 420, 'first')", 's04_float_first'),
    ...shot("S.swim(-200, 880, -120, 1040, 'chase')", 's05_higherferry_chase'),
    ...shot("S.swim(-200, 880, -120, 1040, 'first')", 's06_higherferry_first'),
  ],
  // File 1: by the Dorothy May; the Boat Float from its steps at gull height and from 25 m up.
  float: [
    { eval: helpers }, { eval: "S.go('m1'); S.hide()" },
    ...shot("S.swim(-326, 380, -318, 392, 'chase')", 'f01_dorothy_chase'),
    ...shot("S.swim(-326, 380, -318, 392, 'first')", 'f02_dorothy_first'),
    ...shot('S.cam(-342, 360, 0.6, -310, 410, 0.5)', 'f03_float_steps'),
    ...shot('S.cam(-300, 345, 25, -330, 395, 0)', 'f04_float_25m'),
  ],
  // A moored yacht and a pontoon from 6 m and 40 m; the Embankment wall's foot.
  moor: [
    { eval: helpers }, { eval: "S.free('breeze'); S.hide(); S.moor(-175, 560)" },
    ...shot('(() => { const b = S.moor(-175, 560); return S.cam(b.e + 12, b.n - 10, 6, b.e, b.n, 0); })()', 'm01_yacht_6m'),
    ...shot('(() => { const b = S.moor(-175, 560); return S.cam(b.e + 45, b.n - 40, 40, b.e, b.n, 0); })()', 'm02_yacht_40m'),
    ...shot('S.cam(-222, 318, 6, -232, 345, 0)', 'm03_pontoon_6m'),
    ...shot('S.cam(-180, 300, 40, -232, 345, 0)', 'm04_pontoon_40m'),
    ...shot('(() => { const [a, b] = S.wet(-290, 300, 1, 0, 9); return S.cam(a, b, 1.2, a - 8, b + 30, 1.2); })()', 'm05_embankment_foot'),
  ],
  // File 4's dusk and File 6's night from the water.
  evening: [
    { eval: helpers },
    { eval: "S.go('m4'); S.hide()" },
    ...shot("S.swim(-230, 420, -320, 440, 'chase')", 'e01_m4_dusk_swim'),
    { eval: "S.go('m6'); S.hide()" },
    ...shot("S.swim(-215, 300, -320, 330, 'chase')", 'e02_m6_night_swim'),
  ],
  // Quick looks while working (640×360): the game runs, so rings spread.
  iter: [
    { eval: helpers }, { eval: "S.free('breeze'); S.hide()" },
    ...shot("(() => { const r = S.swim(-200, 880, -120, 1040, 'first'); S.g.frozen = false; return r; })()", 'i01_higherferry_first'),
    ...shot("(() => { const r = S.swim(-330, 372, -322, 420, 'chase'); S.g.frozen = false; return r; })()", 'i02_float_chase'),
    ...shot('S.cam(-300, 345, 25, -330, 395, 0)', 'i03_float_25m'),
    ...shot('(() => { const b = S.moor(-175, 560); return S.cam(b.e + 45, b.n - 40, 40, b.e, b.n, 0); })()', 'i04_yacht_40m'),
  ],
  // Three of the first round's air views: nothing far off should change.
  air: [
    { eval: helpers }, { eval: "S.free('breeze'); S.hide()" },
    ...shot('S.cam(-170, 600, 35, -120, 100, 0)', 'a01_mid_upsun'),
    ...shot('S.cam(-250, 500, 60, -100, 200, 0)', 'a02_high60'),
    ...shot('S.cam(-250, 250, 60, -450, 380, 5)', 'a03_town_float'),
  ],
};
for (const [k, v] of Object.entries(lists)) fs.writeFileSync(path.join(__dirname, `${k}.json`), JSON.stringify(v, null, 1) + '\n');
console.log(Object.keys(lists).join(' '));

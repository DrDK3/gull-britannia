// Builds the survey's steps file: node tools/survey/mk.cjs  (writes tools/survey/shots.json)
//
// The survey's views (reports/agents/survey.md), at 960×540:
//   W=960 H=540 node tools/shoot.cjs http://127.0.0.1:4215/ docs/screenshots/survey tools/survey/shots.json
// Free flight with the plate and the pin, a station being fixed, the logbook empty, part filled and complete, a
// memorandum, the closing card and the title's line. The saved survey is set from the page (game.publish), never
// from the browser's storage, so the shots do not depend on what was flown before.
const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, '..', 'critic', 'helper.js'), 'utf8');
const T = (s) => JSON.stringify(s);
const press = (text) => `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${T(text)}) && !x.disabled); b.click(); return b.textContent.slice(0, 40); })()`;
const ready = 'new Promise(r=>{const i=setInterval(()=>{if(S.g.state.gate==="ready"){clearInterval(i);r(1)}},100)})';
const survey = (fixed, memo) => `(() => { S.g.publish({ survey: { fixed: ${T(fixed)}, memos: [] }${memo ? `, surveyMemo: ${T(memo)}` : ''} }); return S.g.state.survey.fixed.length; })()`;
const PART = ['pontoon', 'station', 'lower-ferry', 'custom-house', 'boat-float', 'royal-castle', 'butterwalk', 'bandstand', 'kingswear-station'];
const ALL = ['pontoon', 'station', 'lower-ferry', 'custom-house', 'bayards-fort', 'boat-float', 'royal-castle', 'butterwalk', 'st-saviours', 'market', 'guildhall', 'bandstand', 'newcomen', 'north-embankment', 'higher-ferry', 'sandquay', 'college', 'kingswear-station', 'royal-dart', 'goods-yard', 'duke', 'dartmouth-castle'];

const steps = [
  { eval: h },
  { eval: survey([]), wait: 2500, shot: 's01_title' },
  { eval: press('Form 27G'), wait: 2500, shot: 's02_logbook_empty' },
  { eval: press('Close the logbook'), wait: 1500 },
  // Free flight, at its start: the plate, the pin on the nearest station, Mother's standing order.
  { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('free', 'breeze'); return 1; })()" },
  { eval: ready, wait: 6000 },
  { eval: "(() => { S.g.begin('keys'); return 1; })()", wait: 2000 },
  {
    eval: "(() => { const g = S.g; g.frozen = true; g.setCamera('chase'); const m = g.mission; S.face(); m.gull.flyDir = { e: Math.sin(m.gull.yaw), n: Math.cos(m.gull.yaw), h: 0 }; g.messages.hold = false; S.run(260); g.messages.hold = true; return JSON.stringify(g.state.hud.survey); })()",
    wait: 4000,
    shot: 's03_hud_plate_pin',
  },
  // On Dartmouth Station's roof, looking west over the Boat Float: stood a moment, fixed (a fresh start, so that the
  // radio is free for Mother's line on the station).
  { eval: "(() => { S.g.messages.hold = false; S.g.frozen = false; S.g.startOperation('free', 'breeze'); return 1; })()" },
  { eval: ready, wait: 6000 },
  { eval: "(() => { S.g.begin('keys'); return 1; })()", wait: 2000 },
  {
    // Stepped while frozen, then let go: the gull stands on the roof and the frame clock shows the stamp and the radio.
    eval: "(() => { const g = S.g; g.frozen = true; const m = g.mission; const s = m.survey.stations.find((x) => x.id === 'station'); const at = m.survey.at(s); m.gull.spawn({ e: at.e, n: at.n, h: at.h + 0.31 }, -1.7, -0.25); g.setCamera('chase'); g.messages.hold = false; S.run(100); g.frozen = false; return JSON.stringify({ fixed: m.survey.count, hud: S.hud() }); })()",
    wait: 5000,
    shot: 's04_station_fixed',
  },
  // The pause sheet opens on the survey: part filled.
  { eval: survey(PART) },
  { eval: "S.g.messages.hold = false; S.g.frozen = false; S.g.pause(); 1", wait: 3000, shot: 's05_pause_logbook_part' },
  // A memorandum at a third.
  { eval: survey(PART, 'third'), wait: 2500, shot: 's06_memo_third' },
  // The closing card.
  { eval: survey(ALL, 'complete'), wait: 2500, shot: 's07_closing_card' },
  { eval: press('Open the logbook'), wait: 2500, shot: 's08_pause_logbook_complete' },
  { eval: '(() => { S.g.toTitle(); return 1; })()', wait: 3000, shot: 's09_title_complete' },
  { eval: press('Form 27G'), wait: 2500, shot: 's10_logbook_complete' },
  { eval: "(() => { document.querySelector('.gb-sheet-body').scrollTop = 99999; return 1; })()", wait: 1500, shot: 's11_logbook_memoranda' },
];

fs.writeFileSync(path.join(__dirname, 'shots.json'), JSON.stringify(steps, null, 1) + '\n');
console.log('wrote tools/survey/shots.json');

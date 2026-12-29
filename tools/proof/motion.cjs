// Writes the steps of the proof's two flights for tools/shoot.cjs (agent proof): File 1's first minute as a stranger plays
// it, and half a minute along the Embankment, a picture every half second, by the player's inputs.
//   node tools/proof/motion.cjs <steps.json> <m1|embankment> [seconds]
//   QUERY=?play GFX=balanced W=640 H=360 tools/cinema/quiet.sh node tools/shoot.cjs <url> <outdir> <steps.json>
// Between two pictures the camera is moved at 12 frames a second with nothing drawn, so it follows as it does in play.
const fs = require('fs');
const path = require('path');
const [out, what = 'm1', secs = what === 'm1' ? 60 : 30] = process.argv.slice(2);
if (!out) throw new Error('usage: motion.cjs <steps.json> <m1|embankment> [seconds]');
const helper = fs.readFileSync(path.join(__dirname, '../review4/helper.js'), 'utf8');
const setup = `${helper}
(async () => {
  const g = window.g = window.__gull.game;
  g.flushBuilds?.();
  await g.groundsCame;
  g.afterDraw = () => undefined;
  g.view.setDynamicScale(1);
  const draw = g.renderFrame.bind(g);
  g.renderFrame = () => undefined;
  const r = g.view.renderer;
  window.HALF = (play) => {
    for (let i = 0; i < 6; i++) {
      if (play && g.state.gate === 'flying') for (let k = 0; k < 5; k++) { window.S.brain(); window.S.run(1); }
      else window.S.run(5);
      const own = Object.hasOwn(r, 'render') ? r.render : undefined;
      if (i < 5) r.render = () => undefined;
      draw(1 / 12);
      if (own) r.render = own; else delete r.render;
    }
    const p = g.mission.gull.pos;
    return [p.e, p.n, p.h].map((x) => +x.toFixed(1)).join();
  };
  ${what === 'm1' ? "g.messages.hold = false; g.startOperation('m1'); g.begin('keys'); g.frozen = true;" : "window.S.open('free', 'breeze'); window.S.at(-290, 215, 13, -255, 590, 0);"}
  window.HALF(false);
  return 'open';
})()`;
const steps = [{ eval: setup }];
for (let i = 0; i < secs * 2; i++) steps.push({ eval: `window.HALF(${what === 'm1'})`, shot: `${what}_${String(i).padStart(3, '0')}` });
fs.writeFileSync(out, JSON.stringify(steps));

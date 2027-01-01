/* global g */
// The other gulls set about the player's (agent flock), run in the page by see.cjs after page.js: real ones, the flock's own mesh posed by the
// game's own code, in places of ours. A bird: { at: [ahead, right, up] of the lens (m, level), or `of`: 'gull' of the player's, yaw (from the
// lens's way, clockwise, rad), does: 'fly' | 'glide' | 'brake' | 'stand' | 'float', species, age, phase (of its beat), bank, pitch }.
// 'stand' puts its feet on what is drawn under it, 'float' on the water. Measured together, or one alone (`L.only`).
(() => {
  const L = window.L;
  const V = g.view.camera.position.constructor;
  const pos = new V();
  const SIZE = { 'herring-gull': 1, 'great-black-backed-gull': 1.18, 'lesser-black-backed-gull': 0.94, 'black-headed-gull': 0.66 };
  let birds, t = 0;
  L.pages = () => g.missionView.flock;
  /** The working tree's own flock (look.ts), or the page's. */
  L.flockNow = undefined;
  const lay = (dt) => {
    const mine = L.pages();
    const F = L.flockNow ?? mine;
    for (let i = 0; i < mine.capacity; i++) mine.hide(i);
    mine.commit();
    if (L.flockNow) L.flockNow.mesh.visible = true;
    for (let i = birds.length; i < F.capacity; i++) F.hide(i);
    for (const [i, b] of birds.entries()) {
      const air = b.does === 'fly' || b.does === 'glide' || b.does === 'brake';
      const a = { time: t, airborne: air, flapPhase: (b.phase ?? i * 0.17) + t * 3, flapping: b.does === 'fly', braking: b.does === 'brake', diving: false, tumbling: false, walk: 0, walkPhase: 0, floating: b.does === 'float', yawRate: 0, speed: air ? 11 : 0, roll: air ? (b.bank ?? 0) : undefined };
      const size = SIZE[b.species ?? 'herring-gull'];
      F.wear(i, { species: b.species ?? 'herring-gull', age: b.age ?? 'adult' });
      F.hide(i);
      if (L.only !== undefined && L.only !== i) continue;
      g.view.toScene(b.e, b.n, b.h + (air ? 0 : (b.does === 'float' ? 0.06 : 0.17) * size), pos);
      F.place(i, pos, b.y, b.pitch ?? 0, a, dt, size);
    }
    F.commit();
  };
  L.flock = (list) => {
    const eye = window.CAM ? [...window.CAM[0]] : undefined;
    const cam = g.view.camera;
    const u = g.mission.gull;
    // The lens's place and way in the game's metres: named, or the chase camera's.
    const o = g.view.toScene(0, 0, 0, new V());
    const E = eye ?? [cam.position.x - o.x, -(cam.position.z - o.z), cam.position.y - o.y];
    const way = window.CAM ? Math.atan2(window.CAM[1][0] - E[0], window.CAM[1][1] - E[1]) : u.yaw;
    const W = g.mission.world;
    birds = list.map((b) => {
      const from = b.of === 'gull' ? [u.pos.e, u.pos.n, u.pos.h] : E;
      const [f, r, up] = b.at;
      const e = from[0] + Math.sin(way) * f + Math.cos(way) * r, n = from[1] + Math.cos(way) * f - Math.sin(way) * r;
      return { ...b, e, n, y: way + (b.yaw ?? 0), h: b.does === 'stand' ? Math.max(W.footAt(e, n), W.waterLevel) : b.does === 'float' ? W.waterLevel : from[2] + up };
    });
    g.missionView.syncFlock = (dt) => lay(Math.min(dt, 0.1));
    window.N.of = () => (L.flockNow ?? L.pages()).mesh;
    L.settle();
    return birds.map((b) => b.h.toFixed(1)).join(' ');
  };
  /** Each bird eased into what it does. */
  L.settle = () => { for (let i = 0; i < 40; i++) lay(0.1); };
  /** The flock back in the game's hands. */
  L.flockEnd = () => {
    birds = undefined;
    window.N.of = undefined;
    if (g.missionView) delete g.missionView.syncFlock;
    if (L.flockNow) L.flockNow.mesh.visible = false;
  };
  L.flockRun = (dt) => { t += dt; };
})();

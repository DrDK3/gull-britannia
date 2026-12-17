// The film's hands in the page: `S`, given to every shot (tools/promo/shots/). It poses and flies the real game through
// the hooks a player's inputs go through; it draws nothing of its own.
(() => {
  const g = window.__gull.game;
  const S = (window.S = { g });
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  S.clamp = clamp;
  /** 0 to 1 eased at both ends. */
  S.ease = (x) => {
    const u = clamp(x, 0, 1);
    return u * u * (3 - 2 * u);
  };
  S.lerp = (a, b, u) => a + (b - a) * u;
  S.mix = (p, q, u) => p.map((x, i) => x + (q[i] - x) * u);
  /** A smooth curve through points (Catmull-Rom), u from 0 to 1 over the whole of it. */
  S.path = (pts, u) => {
    const n = pts.length - 1;
    const x = clamp(u, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(x));
    const f = x - i;
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n, i + 2)];
    return p1.map((_, k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * f * f * f));
  };

  // ------------------------------------------------------------------ the game, held and let go
  S.run = (n) => {
    for (let i = 0; i < n; i++) g.step(1 / 60);
  };
  /** Step the game on by hand until f(game, mission) is true, or `maxS` seconds have gone. */
  S.until = (f, maxS) => {
    let n = 0;
    while (n < maxS * 60 && !f(g, g.mission)) {
      g.step(1 / 60);
      n++;
    }
    return { ok: !!f(g, g.mission), t: +(n / 60).toFixed(2) };
  };
  /** No HUD, and none of the game's aids in the picture (the drop's ring, the perches' rings, the guards' cones). */
  S.hide = () => {
    if (!document.getElementById('film-hide')) {
      const s = document.createElement('style');
      s.id = 'film-hide';
      s.textContent = '.gb-hudroot{opacity:0 !important}';
      document.head.appendChild(s);
    }
    const off = (o) => o.traverse((x) => {
      for (const m of [].concat(x.material || [])) m.visible = false;
    });
    off(g.dropRing);
    for (const o of g.missionView?.printHidden() ?? []) off(o);
    return 1;
  };
  /** The HUD back (a shot that shows the game as it is played). */
  S.show = () => {
    document.getElementById('film-hide')?.remove();
    return 1;
  };
  /** Open a file (or free flight in a weather) past its Ready slip, held still, at full resolution. */
  S.open = (id, wx) => {
    S.auto = S.ctl = undefined;
    S.drop = false;
    g.startOperation(id, wx);
    g.begin('keys');
    g.frozen = true;
    g.dynRes.enabled = false;
    g.view.setDynamicScale(1);
    if (g.mission) g.mission.lessonsSkipped = true;
    S.run(30);
    S.n = 0;
    S.hide();
    S.followReset?.();
    return id;
  };
  /** Seconds of the game stepped since the file was opened (S.open), whoever stepped it. */
  S.now = () => S.n / 60;
  /** Step the game on to `t` seconds after the file was opened. */
  S.to = (t) => {
    while (S.n < Math.round(t * 60)) g.step(1 / 60);
    return S.now();
  };
  /** A driver of the things that move ('garrison', 'trains', 'jets', 'helicopters', 'sam', 'steamer', 'river'). */
  S.driver = (name) => g.mission.world.movers.driver(name);
  /** No aircraft and no practice firing but what the shot asks for. */
  S.quiet = () => {
    for (const n of ['jets', 'helicopters', 'sam']) {
      const d = S.driver(n);
      if (d) d.nextAt = Infinity;
    }
  };
  /** A point `f` metres ahead of a pose ({e, n, h, heading or yaw}), `r` to its right, `u` above it. */
  S.rel = (p, f, r, u) => {
    const a = p.heading ?? p.yaw ?? 0;
    return [p.e + Math.sin(a) * f + Math.cos(a) * r, p.n + Math.cos(a) * f - Math.sin(a) * r, p.h + (u || 0)];
  };
  /** Called by the capture when the shot is set up: the game runs on the film's clock from here. */
  S.roll = () => {
    g.frozen = false;
  };

  // ------------------------------------------------------------------ the camera and the light
  /** The camera at p looking at `at` (both [e, n, h], heights above datum), with a field of view in degrees. */
  S.cam = (p, at, fov) => {
    const v = g.view;
    v.freeCamera(p, at);
    if (fov && Math.abs(v.camera.fov - fov) > 1e-3) {
      v.camera.fov = fov;
      v.camera.updateProjectionMatrix();
    }
  };
  S.foot = (e, n) => g.dart.drawnFootAt(e, n);
  /** The sun where the film wants it (degrees up, degrees true), and the evening's warmth (0 to 1); undefined gives the file's own back. */
  const weather0 = g.sceneWeather.bind(g);
  S.light = undefined;
  g.sceneWeather = () => {
    const w = weather0();
    const L = S.light;
    if (!L) return w;
    return { ...w, sunElevationDeg: L.up ?? w.sunElevationDeg, sunAzimuthDeg: L.az ?? w.sunAzimuthDeg, evening: L.evening ?? w.evening, sky: L.sky ? { ...w.sky, ...L.sky } : w.sky };
  };
  S.sun = (up, az, evening, sky) => {
    S.light = { up, az, evening, sky };
    g.view.setWeather(g.sceneWeather());
    return g.sceneWeather();
  };

  // ------------------------------------------------------------------ the gull, flown by the player's own inputs
  S.gull = () => g.mission.gull;
  S.ctl = undefined; // the controls held (GullControls), when the film flies her
  S.drop = false; // a press of the drop, for one step
  S.auto = undefined; // called before every step of the game: (mission, dt) => void
  const NONE = { forward: false, back: false, left: false, right: false, flap: false, dive: false, land: false, scout: false };
  const controls0 = g.controls.bind(g);
  g.controls = () => (S.ctl ? { ...NONE, ...S.ctl } : controls0());
  const held0 = g.input.isHeld.bind(g.input);
  g.input.isHeld = (id) => {
    if (id === 'poop' && S.drop) {
      S.drop = false;
      return true;
    }
    return held0(id);
  };
  const step0 = g.step.bind(g);
  S.n = 0;
  g.step = (dt) => {
    if (S.auto) S.auto(g.mission, dt);
    step0(dt);
    S.n++;
  };
  const LOOK = 2.2; // rad/s: an unhurried hand
  /** Turn the view towards a heading and pitch, for one step, as a hand on a mouse does. */
  S.look = (yaw, pitch, dt, rate) => {
    const gl = S.gull();
    const r = (rate || LOOK) * dt;
    gl.look(clamp(wrap(yaw - gl.yaw), -r, r), clamp(pitch - gl.pitch, -r, r));
  };
  /**
   * A pilot along a route of [e, n, h] points: view on the next point, forward for speed, a beat to climb. Set as
   * S.auto; `S.leg` is the point being flown to, and it stays on the last one.
   */
  S.route = (pts, opt) => {
    const o = { radius: 14, speed: 13, rate: LOOK, ...(opt || {}) };
    S.leg = 0;
    S.auto = (m, dt) => {
      const gl = m.gull;
      let to = pts[S.leg];
      let de = to[0] - gl.pos.e;
      let dn = to[1] - gl.pos.n;
      if (Math.hypot(de, dn) < o.radius && S.leg < pts.length - 1) {
        S.leg++;
        to = pts[S.leg];
        de = to[0] - gl.pos.e;
        dn = to[1] - gl.pos.n;
      }
      const flat = Math.hypot(de, dn) || 1;
      const dh = to[2] - gl.pos.h;
      const air = gl.isAirborne();
      const path = clamp(Math.atan2(dh, Math.max(flat, 14)), -0.5, 0.45);
      // In steady flight a view near level holds the height: look a little further to climb or come down.
      const view = path === 0 ? 0 : Math.sign(path) * (Math.abs(path) * 0.87 + 0.17);
      S.look(Math.atan2(de, dn), view, dt, o.rate);
      S.ctl = air ? { forward: gl.airSpeed < o.speed, flap: dh > 1.5 && gl.airSpeed < o.speed + 2 } : { flap: true };
    };
  };
  /** Where the gull is, with a little of where she is going: for a camera that keeps her in frame. */
  S.at = () => {
    const gl = S.gull();
    return { e: gl.pos.e, n: gl.pos.n, h: gl.pos.h, yaw: gl.yaw, fe: gl.flyDir?.e ?? Math.sin(gl.yaw), fn: gl.flyDir?.n ?? Math.cos(gl.yaw), speed: gl.airSpeed, mode: gl.mode };
  };
  /** A camera that keeps its place by the gull, smoothed: `back` metres behind her heading, `side` to her right, `up` above; looking `lead` metres ahead of her. */
  const follow = { p: undefined, at: undefined, n: undefined };
  S.follow = (back, side, up, lead, fov, k) => {
    const a = S.at();
    const fl = Math.hypot(a.fe, a.fn) || 1;
    const fe = a.fe / fl;
    const fn = a.fn / fl;
    const want = [a.e - fe * back + fn * side, a.n - fn * back - fe * side, a.h + up];
    const look = [a.e + fe * lead, a.n + fn * lead, a.h + 0.2];
    // `k` is the share of the way made up in a film frame (two steps of the game), however often this is called: a
    // trial that takes every second frame sees the camera the film will.
    const steps = follow.n === undefined ? 2 : Math.max(1, S.n - follow.n);
    follow.n = S.n;
    const u = 1 - Math.pow(1 - (k === undefined ? 0.12 : k), steps / 2);
    follow.p = follow.p ? S.mix(follow.p, want, u) : want;
    follow.at = follow.at ? S.mix(follow.at, look, Math.min(1, u * 2.5)) : look;
    S.cam(follow.p, follow.at, fov);
    return follow.p.map((x) => +x.toFixed(1));
  };
  S.followReset = () => {
    follow.p = follow.at = follow.n = undefined;
  };
  /** The movers of a kind (or whose id matches), with their poses: to find the tank, a train, the steamer. */
  S.movers = (re) =>
    g.mission.world.movers.all
      .filter((m) => m.active !== false && (re.test(m.kind || '') || re.test(m.id || '')))
      .map((m) => ({ id: m.id, kind: m.kind, e: +m.pose.e.toFixed(1), n: +m.pose.n.toFixed(1), h: +m.pose.h.toFixed(1), heading: +(m.pose.heading ?? 0).toFixed(2) }));
  return 'ok';
})();

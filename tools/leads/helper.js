// The leads' helper, run in the page (SWAP=tools/leads/helper.js tools/cinema/frames.cjs … tools/leads/frames.json):
// a file's opening at its Ready gate, its first second, and a landing as the player sees it, with the camera moved at
// 30 frames a second between pictures (nothing drawn), so that its eases are where play has them.
(() => {
  const g = window.__gull.game;
  const S = window.S;
  // Its own drawing, past tools/budget/probe.js, which holds the frame's clock still.
  const frame = (dt) => Object.getPrototypeOf(g).renderFrame.call(g, dt);
  const quiet = (dt) => {
    const r = g.view.renderer;
    const own = Object.hasOwn(r, 'render') ? r.render : undefined;
    r.render = () => undefined;
    g.takeDue = () => undefined; // a file's print taken with nothing drawn is a blank one: it waits for a frame that is drawn
    try { frame(dt); } finally { delete g.takeDue; if (own) r.render = own; else delete r.render; }
  };
  window.L = {
    /** n steps of play, by the stranger's own inputs if `brain`; the camera follows. */
    play(n, brain) {
      for (let i = 0; i < n; i += 2) {
        for (let k = 0; k < 2; k++) { if (brain) S.brain(); S.run(1); }
        quiet(1 / 30);
      }
      const p = g.mission.gull.pos;
      return `${p.e.toFixed(1)}, ${p.n.toFixed(1)}, ${p.h.toFixed(1)} yaw ${((g.mission.gull.yaw * 180) / Math.PI).toFixed(0)} pitch ${((g.mission.gull.pitch * 180) / Math.PI).toFixed(0)}`;
    },
    /** The file at its Ready gate. */
    gate(id) {
      g.frozen = false;
      if (g.mission) g.toTitle();
      g.messages.hold = false;
      g.startOperation(id);
      g.frozen = true;
      g.setCamera('chase');
      quiet(0.1);
      return g.state.gate;
    },
    /** Ready said: `s` seconds of play, untouched. */
    begin(s = 1) {
      g.begin('keys');
      g.frozen = true;
      return this.play(Math.round(s * 60));
    },
    /** File 1 from its nest by the stranger's inputs until the feet are down on the station, then `s` more. */
    first(s) {
      const gu = g.mission.gull;
      let n = 0;
      while (gu.perch?.id !== 'station' && n++ < 2400) this.play(2, true);
      S.release();
      return `${(n / 30).toFixed(1)} s: ` + this.play(Math.max(2, Math.round(s * 60)));
    },
    /** In to a perch from `from` (e, n off it; 7 m up), looking at it as a landing is made; `s` seconds after the feet are down. */
    land(id, s, from) {
      const m = g.mission;
      const gu = m.gull;
      const p = m.perches.find((x) => x.id === id);
      if (!p) return 'no perch ' + id;
      const [de, dn] = from || [0, -11];
      const at = { e: p.pos.e + de, n: p.pos.n + dn, h: p.pos.h + 7 };
      S.at(at.e, at.n, at.h, p.pos.e, p.pos.n, -Math.atan2(7, Math.hypot(de, dn)));
      this.play(4);
      gu.startSnap(p, m.world);
      let n = 0;
      while (gu.mode !== 0 && n++ < 200) this.play(2);
      return this.play(Math.max(2, Math.round(s * 60)));
    },
  };
})();

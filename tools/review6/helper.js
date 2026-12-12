// The fourth fresh-eyes review's helper (agent critic4), unchanged since; copied for the sixth review (agent critic6).
// It plays as a stranger would, through the player's own input path only: keys are sent as keyboard events to the
// window (the game's own listeners take them), the view is turned through Gull.look at a mouse's rate (as
// tests/gull/pilot.ts does). The game is held still (`frozen`) and stepped at 60 Hz from here, with the messages
// stepped beside it, so a three-minute file takes minutes, not hours, on a software renderer. It never places the
// gull except where a step says so in its own name (S.at, S.stand: pictures of things, never the first-minutes runs).
(() => {
  const g = window.__gull.game;
  const LOOK_RATE = 3.2;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const S = {
    g,
    log: [],
    held: new Set(),
    key(code, down) {
      if (down === this.held.has(code)) return;
      if (down) this.held.add(code);
      else this.held.delete(code);
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
    },
    release() {
      for (const c of [...this.held]) this.key(c, false);
    },
    instrument() {
      if (g.__r4) return 'already';
      g.__r4 = true;
      const orig = g.onMissionEvent.bind(g);
      g.onMissionEvent = (e, urgent) => {
        const m = g.mission;
        if (e.type === 'radio' || e.type === 'toast' || e.type === 'banner' || e.type === 'sfx' || e.type === 'print') S.log.push([+(m?.elapsed ?? 0).toFixed(1), e.type, e.speaker || e.tone || e.name || '', String(e.text || (e.print && e.print.id) || '').slice(0, 140)]);
        return orig(e, urgent);
      };
      return 'ok';
    },
    run(n) {
      for (let i = 0; i < n; i++) {
        g.step(1 / 60);
        // The prompt is the coach's choice, set by the frame's HUD pass in play; set here too, so it is not stale.
        if (g.state.gate === 'flying') g.messages.setPrompt(g.coach?.prompt());
        g.showMessages(1 / 60);
      }
    },
    // ---- reading the screen
    q(sel) {
      return [...document.querySelectorAll(sel)].map((e) => e.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' | ');
    },
    hud() {
      const m = g.mission;
      const v = g.messages.view;
      const st = g.state;
      const cur = m?.objectives?.find((o) => o.state === 'active' && !o.optional);
      const people = m?.people?.stats;
      const tank = m?.world?.movers?.driver?.('garrison')?.stats;
      return {
        t: m ? +m.elapsed.toFixed(1) : null,
        gate: st.gate,
        screen: st.screen,
        lesson: g.coach?.lessonId?.(),
        prompt: v.prompt?.text,
        radio: v.radio ? v.radio.speaker + ': ' + v.radio.text : undefined,
        feed: v.feed.map((f) => f.text + (f.count > 1 ? ' x' + f.count : '')),
        stamp: v.stamp?.text,
        order: v.order ? v.order.change + ': ' + v.order.text : undefined,
        objective: cur?.text,
        alert: m?.alert?.name,
        place: st.hud?.place?.name,
        gull: m ? [Math.round(m.gull.pos.e), Math.round(m.gull.pos.n), +m.gull.pos.h.toFixed(1), m.gull.mode, +m.gull.airSpeed.toFixed(1)] : null,
        people: people ? Object.entries(people).filter(([, n]) => n).map(([k, n]) => k + ':' + n).join(' ') : undefined,
        jets: m?.jets?.stats ? Object.entries(m.jets.stats).filter(([, n]) => n).map(([k, n]) => k + ':' + n).join(' ') : undefined,
        tank: tank ? JSON.stringify(tank) : undefined,
        dom: { prompt: S.q('[data-hud="prompt"]'), radio: S.q('[data-hud="radio"]'), orders: S.q('[data-hud="orders"]'), toast: S.q('.gb-toast') },
      };
    },
    // ---- the stranger
    lookYaw(yaw, pitch) {
      const gu = g.mission.gull;
      gu.look(clamp(wrap(yaw - gu.yaw), -LOOK_RATE / 60, LOOK_RATE / 60), clamp(pitch - gu.pitch, -LOOK_RATE / 60, LOOK_RATE / 60));
    },
    lookAt(p) {
      const gu = g.mission.gull;
      const eye = gu.eye ? gu.eye() : gu.pos;
      this.lookYaw(Math.atan2(p.e - eye.e, p.n - eye.n), Math.atan2(p.h - eye.h, Math.max(Math.hypot(p.e - eye.e, p.n - eye.n), 0.1)));
    },
    clearance(de, dn, reach) {
      const m = g.mission;
      let top = -Infinity;
      for (let s = 2; s <= reach; s += 1.5) top = Math.max(top, m.world.cellTop(m.gull.pos.e + de * s, m.gull.pos.n + dn * s));
      return top;
    },
    nearestGuard() {
      const m = g.mission;
      const p = m.gull.pos;
      let best;
      let d = 1e9;
      for (const x of m.guards || []) {
        if (x.civilian) continue;
        const k = Math.hypot(x.pos.e - p.e, x.pos.n - p.n);
        if (k < d) {
          d = k;
          best = x;
        }
      }
      return best && d < 140 ? { e: best.pos.e, n: best.pos.n, h: best.pos.h + 1.5 } : undefined;
    },
    st: null,
    brain() {
      const m = g.mission;
      const gu = m.gull;
      const st = (this.st ||= { ground: 0, scout: 0, scoutAt: null, scouted: false, pressed: 0, landing: 0 });
      const pr = g.coach?.prompt()?.text || '';
      const want = new Set();
      const T = m.currentTarget ? m.currentTarget() : undefined;
      const air = gu.mode === 1;
      if (st.scout > 0) {
        st.scout -= 1 / 60;
        want.add('KeyT');
        if (st.scoutAt) this.lookAt(st.scoutAt);
      } else if (!air) {
        st.landing = 0;
        if (/\{scout\}/.test(pr) && !st.scouted) {
          st.scout = 5;
          st.scouted = true;
          st.scoutAt = this.nearestGuard() || T;
        } else if (/\{(interact|eat|signal)\}/.test(pr) && st.pressed <= 0) {
          const code = { interact: 'KeyE', eat: 'KeyF', signal: 'KeyG' }[pr.match(/\{(interact|eat|signal)\}/)[1]];
          this.key(code, true);
          this.key(code, false);
          st.pressed = 2.5;
        } else {
          st.ground += 1 / 60;
          // Looks round for the marker first, then takes off towards it.
          if (T) this.lookYaw(Math.atan2(T.e - gu.pos.e, T.n - gu.pos.n), 0.1);
          if (st.ground > 2.5) want.add('Space');
        }
        st.pressed -= 1 / 60;
      } else {
        st.ground = 0;
        st.scouted = false;
        st.pressed -= 1 / 60;
        if (/\{interact\}/.test(pr) && st.pressed <= 0) {
          this.key('KeyE', true);
          this.key('KeyE', false);
          st.pressed = 2.5;
        }
        if (T) {
          const de = T.e - gu.pos.e;
          const dn = T.n - gu.pos.n;
          const flat = Math.hypot(de, dn);
          if (flat < 20 || st.landing > 0) {
            // Close: the prompt's verb if it names one, else land by the marker (as the lessons taught).
            if (/\{scout\}/.test(pr)) {
              want.add('KeyT');
              this.lookAt(T);
            } else {
              st.landing += 1 / 60;
              want.add('KeyR');
              this.lookAt(T);
              if (st.landing > 12) st.landing = 0;
            }
          } else {
            const dh = Math.max(T.h + 4, this.clearance(de / flat, dn / flat, Math.min(flat, 30)) + 2.5) - gu.pos.h;
            const path = clamp(Math.atan2(dh, Math.max(flat, 12)), -0.5, 0.45);
            const view = gu.flight === 'steady' && path !== 0 ? Math.sign(path) * (Math.abs(path) * 0.75 + 0.08) : path;
            this.lookYaw(Math.atan2(de, dn), view);
            if (gu.airSpeed < 12.5) want.add('KeyW');
            if (dh > 1.5 && gu.airSpeed < 15) want.add('Space');
          }
        } else {
          this.lookYaw(Math.atan2(gu.flyDir.e, gu.flyDir.n) + 0.6, 0);
        }
      }
      for (const c of ['Space', 'KeyW', 'KeyR', 'KeyT']) this.key(c, want.has(c));
    },
    // Play as a stranger for `secs` of the game, a reading every `every` s. Returns the readings and what was said.
    play(secs, every) {
      g.frozen = true;
      const out = [];
      const from = this.log.length;
      const n = Math.round(secs * 60);
      for (let i = 1; i <= n; i++) {
        if (g.state.screen !== 'playing') break;
        if (g.state.gate === 'flying') this.brain();
        this.run(1);
        if (every && i % Math.round(every * 60) === 0) out.push(this.hud());
      }
      this.release();
      this.run(1);
      return { readings: out, said: this.log.slice(from) };
    },
    // ---- posing, for pictures of things (never in the first-minutes runs)
    open(id, wind) {
      g.messages.hold = false;
      g.startOperation(id, wind);
      g.begin('keys');
      g.frozen = true;
      if (g.mission.skipTutorial) g.mission.skipTutorial();
      this.st = null;
      this.run(30);
      g.setCamera('chase');
      return id;
    },
    at(e, n, h, te, tn, pitch) {
      g.frozen = true;
      const m = g.mission;
      const yaw = Math.atan2(te - e, tn - n);
      m.gull.spawn({ e, n, h }, yaw, pitch ?? -0.12);
      m.gull.setMode(1);
      m.gull.launched = true;
      m.gull.airSpeed = 11.5;
      m.gull.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 };
      g.setCamera('chase');
      this.run(2);
      m.gull.pos.e = e;
      m.gull.pos.n = n;
      m.gull.pos.h = h;
      this.run(1);
      return { e, n, h };
    },
    stand(e, n, te, tn) {
      g.frozen = true;
      const m = g.mission;
      const yaw = Math.atan2(te - e, tn - n);
      const h = Math.max(m.world.footAt(e, n), m.world.waterLevel);
      m.gull.spawn({ e, n, h: h + 0.05 }, yaw, 0.05);
      m.gull.setMode(0);
      this.run(30);
      g.setCamera('chase');
      this.run(30);
      return { gull: [+m.gull.pos.e.toFixed(1), +m.gull.pos.n.toFixed(1), +m.gull.pos.h.toFixed(2), m.gull.mode] };
    },
    cam(eye, look) {
      g.frozen = true;
      g.view.freeCamera(eye, look);
      return 1;
    },
    until(fn, maxS) {
      g.frozen = true;
      let n = 0;
      while (n < maxS * 60 && !fn(g.mission)) {
        this.run(1);
        n++;
      }
      return { ok: !!fn(g.mission), t: +(n / 60).toFixed(1) };
    },
    drv(name) {
      return g.mission.world.movers.driver(name);
    },
    // Behind a moving thing, `back` m along its heading, `up` m above it, looking at it.
    behind(p, back, up, side) {
      const fe = Math.sin(p.heading);
      const fn = Math.cos(p.heading);
      const e = p.e - fe * back + fn * (side || 0);
      const n = p.n - fn * back - fe * (side || 0);
      return this.at(e, n, p.h + up, p.e, p.n, -Math.atan2(up, back) * 0.6);
    },
    // ---- the street's people: feet against the ground under them
    feet() {
      const m = g.mission;
      const w = m.world;
      const out = { n: 0, offGround: 0, offFoot: 0, worst: [] };
      for (const mv of w.movers.all) {
        if (mv.kind !== 'person') continue;
        out.n++;
        const p = mv.pose;
        const gr = w.groundAt(p.e, p.n);
        const ft = w.footAt(p.e, p.n);
        const wl = w.waterLevel;
        const dG = p.h - gr;
        const dF = p.h - ft;
        const onWater = Math.abs(p.h - wl) < 0.6 && gr < wl;
        const off = Math.min(Math.abs(dG), Math.abs(dF));
        if (Math.abs(dG) > 0.15) out.offGround++;
        if (Math.abs(dF) > 0.15) out.offFoot++;
        if (off > 0.15) out.worst.push([mv.id, +p.e.toFixed(1), +p.n.toFixed(1), +p.h.toFixed(2), +dG.toFixed(2), +dF.toFixed(2), onWater ? 'pontoon?' : '']);
      }
      out.worst.sort((a, b) => Math.min(Math.abs(b[4]), Math.abs(b[5])) - Math.min(Math.abs(a[4]), Math.abs(a[5])));
      out.bad = out.worst.length;
      out.worst = out.worst.slice(0, 40);
      return out;
    },
    // Compact: the people more than `lim` m above (sign 1) or below (sign -1) what is drawn under their feet, by the
    // grid's cell there (0.5 m fine, 2 m coarse), with the worst 18 as [e, n, off, cell, walker?].
    feet3(sign, lim) {
      const m = g.mission;
      const w = m.world;
      const folk = w.movers.driver('people')?.folk || [];
      const byId = new Map(folk.map((f) => [f.mover, f]));
      const out = { sign, lim, count: 0, fine: 0, coarse: 0, walkers: 0, list: [] };
      for (const mv of w.movers.all) {
        if (mv.kind !== 'person' || !mv.active) continue;
        const f = byId.get(mv);
        if (f?.away || f?.home?.floating) continue;
        const p = mv.pose;
        const d = (p.h - w.footAt(p.e, p.n)) * sign;
        if (d <= lim) continue;
        out.count++;
        const cell = w.cellSizeAt(p.e, p.n);
        if (cell <= 0.5) out.fine++;
        else out.coarse++;
        if (f?.walk) out.walkers++;
        out.list.push([Math.round(p.e), Math.round(p.n), +(d * sign).toFixed(2), cell, f?.walk ? 'w' : 's']);
      }
      out.list.sort((a, b) => Math.abs(b[2]) - Math.abs(a[2]));
      out.list = out.list.slice(0, 18);
      return out;
    },
    // The same, sorted out: who floats on purpose (a pontoon's people), walkers and standers, how far off, and where
    // (20 m squares). The reference is footAt (what is drawn under the feet); groundAt is given beside it.
    feet2() {
      const m = g.mission;
      const w = m.world;
      const folk = w.movers.driver('people')?.folk || [];
      const byId = new Map(folk.map((f) => [f.mover, f]));
      const res = { t: +m.elapsed.toFixed(0), n: 0, floating: 0, away: 0, up: { walk: 0, stand: 0 }, down: { walk: 0, stand: 0 }, upG: 0, downG: 0, bins: {}, squares: {}, examples: [] };
      for (const mv of w.movers.all) {
        if (mv.kind !== 'person' || !mv.active) continue;
        const f = byId.get(mv);
        if (f?.away) {
          res.away++;
          continue;
        }
        res.n++;
        if (f?.home?.floating) {
          res.floating++;
          continue;
        }
        const p = mv.pose;
        const dF = p.h - w.footAt(p.e, p.n);
        const dG = p.h - w.groundAt(p.e, p.n);
        if (dG > 0.15) res.upG++;
        if (dG < -0.15) res.downG++;
        const kind = f?.walk ? 'walk' : 'stand';
        if (Math.abs(dF) <= 0.15) continue;
        (dF > 0 ? res.up : res.down)[kind]++;
        const bin = dF > 0 ? (dF < 0.5 ? 'up<0.5' : dF < 1.5 ? 'up<1.5' : 'up>=1.5') : dF > -0.5 ? 'down<0.5' : dF > -1.5 ? 'down<1.5' : 'down>=1.5';
        res.bins[bin] = (res.bins[bin] || 0) + 1;
        const sq = `${Math.floor(p.e / 20) * 20},${Math.floor(p.n / 20) * 20}`;
        res.squares[sq] = (res.squares[sq] || 0) + 1;
        if (res.examples.length < 400) res.examples.push([mv.id, +p.e.toFixed(1), +p.n.toFixed(1), +p.h.toFixed(2), +dF.toFixed(2), +dG.toFixed(2), f?.pose, f?.act]);
      }
      res.examples.sort((a, b) => Math.abs(b[4]) - Math.abs(a[4]));
      res.examples = res.examples.slice(0, 60);
      res.squares = Object.entries(res.squares).sort((a, b) => b[1] - a[1]).slice(0, 25);
      return res;
    },
  };
  window.S = S;
  S.instrument();
  return 'S ready';
})();

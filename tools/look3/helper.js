// Agent look3's additions to the fourth review's helper (tools/review4/helper.js, loaded first as `S`).
// S.sky(): push the sky to the scene now (the frame loop does it once a second in play, but not while a script holds
// the game frozen, which is why the review's File 6 pictures all had the opening's sky).
// S.drawn(e, n, h): the height of what is drawn under (e, n), by a ray down through the scene from h + 1.2 (m ODN), with
// the name of what it met; people, the gull, water, sky and anything moving are left out, and a level of detail is
// read at its finest level (what is drawn when the gull is near), whichever level the camera shows now.
// S.feetDrawn(k): the street's people against the drawn ground: every one more than 0.15 m above or 0.1 m below
// footAt, the worst k of them (and the ten worst inside the fine grids) measured against the drawn ground too.
(() => {
  const S = window.S;
  const g = S.g;
  const T = window.__gull.THREE;
  const SKIP = /^(people|townspeople.*|crowd.*|player-gull.*|jets|water.*|clouds|rain|trains|traffic|cars|parked-cars|lying-1967|moorings|fleet|berthed-boats|boatfloat-boats|mission|props|m4-props|splats|worn-splats|wake|.*flag.*|.*label)$/;
  S.sky = () => {
    g.view.setWeather(g.sceneWeather());
    return g.sceneWeather().sunElevationDeg;
  };
  const ray = new T.Raycaster();
  const skipped = (o) => {
    if (!o.isMesh) return true;
    for (let x = o; x; x = x.parent) if (x.name && SKIP.test(x.name)) return true;
    return false;
  };
  S.drawn = (e, n, h) => {
    const v = g.view;
    const top = v.toScene(e, n, h + 1.2, new T.Vector3());
    const off = h + 1.2 - top.y;
    ray.set(top, new T.Vector3(0, -1, 0));
    ray.far = 40;
    ray.camera = v.camera;
    const hits = [];
    // A level of detail is read at its finest (what is drawn when the gull is near), whichever level shows now.
    const walk = (o, lod) => {
      if ((!o.visible && !lod) || (o.name && SKIP.test(o.name))) return;
      if (o.isLOD && o.levels.length) return walk(o.levels[0].object, true);
      if (o.isMesh) o.raycast(ray, hits);
      for (const c of o.children) walk(c, false);
    };
    walk(v.scene);
    hits.sort((a, b) => a.distance - b.distance);
    for (const x of hits) {
      if (skipped(x.object)) continue;
      return { h: +(x.point.y + off).toFixed(2), what: x.object.name || x.object.parent?.name || '?' };
    }
    return { h: null, what: 'nothing' };
  };
  S.feetDrawn = (k) => {
    const m = g.mission;
    const w = m.world;
    const folk = w.movers.driver('people')?.folk || [];
    const byId = new Map(folk.map((f) => [f.mover, f]));
    const all = [];
    for (const mv of w.movers.all) {
      if (mv.kind !== 'person' || !mv.active) continue;
      const f = byId.get(mv);
      if (f?.away || f?.home?.floating) continue;
      const p = mv.pose;
      const r = S.drawn(p.e, p.n, p.h);
      all.push({ p, foot: p.h - w.footAt(p.e, p.n), drawn: r.h === null ? null : p.h - r.h, what: r.what, cell: w.cellSizeAt(p.e, p.n), walk: !!f?.walk });
    }
    const row = (x) => [Math.round(x.p.e), Math.round(x.p.n), +x.p.h.toFixed(2), +x.foot.toFixed(2), x.drawn === null ? null : +x.drawn.toFixed(2), x.what, x.cell, x.walk ? 'w' : 's'];
    const up = all.filter((x) => x.drawn !== null && x.drawn > 0.15).sort((a, b) => b.drawn - a.drawn);
    const down = all.filter((x) => x.drawn !== null && x.drawn < -0.1).sort((a, b) => a.drawn - b.drawn);
    return {
      t: +m.elapsed.toFixed(0), people: all.length,
      footAt: { above: all.filter((x) => x.foot > 0.15).length, below: all.filter((x) => x.foot < -0.1).length },
      drawn: { above: up.length, below: down.length, none: all.filter((x) => x.drawn === null).length },
      cols: 'e n h vsFoot vsDrawn drawnBy cell walk',
      above: up.slice(0, k).map(row), below: down.slice(0, 6).map(row),
      footAbove: all.filter((x) => x.foot > 0.15).sort((a, b) => b.foot - a.foot).slice(0, 8).map(row),
    };
  };
  return 'look3 ready';
})();

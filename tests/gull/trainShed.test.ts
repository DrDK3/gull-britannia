/**
 * Kingswear's train shed and platform canopy have air under them (the owner, 14 December 2026: "Part of the platform
 * at the station is blocked off - the gull should be able to fly under the canopy and walk or fly across the
 * platform").
 *
 * A height grid holds one height a cell, so a roof baked into it is a block down to the ground: the shed was one, and
 * the data's own flat "roof" outline over the canopy's platform was built by the town's builder as a slab 2.5 m over
 * the paving. Both are out of the grids now. What is solid of the shed and the canopy is a plan (trainShedSolids,
 * src/render/railway.ts), listed by the bake as the scenery's 'station' solids with their undersides, and the platform
 * under them is the grid's own.
 *
 * Held here: the plan leaves a gull's room over the platform and a train's over the platform road; the real town's
 * grid is the platform from the buffers to the canopy's end; the roof is there, seen from below as its underside; and
 * a gull flies in under the north gable, lands, walks across, cannot get up through the roof by flapping or by the
 * landing assist, flies the length of the canopy under it, and comes down on the roof's survey station.
 */
import { describe, expect, it } from 'vitest';
import { CANOPY, CANOPY_FORM, SHED, SHED_FORM, platformLevel, shedFrame, shedSide, trainShedSolids, type ShedBox } from '../../src/render/railway';
import { kingswearPlatform } from '../../src/render/landmarks67/kingswear';
import { footbridgePlan } from '../../src/render/landmarks67/kingswearYard';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { insideSolid2d, v3 } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';
import { Pilot } from './pilot';

const t = realTownData();
const kp = kingswearPlatform(t.features.railway!, t.groundAt)!;
const top = platformLevel(kp.main, kp.prof, kp.platform);
const rail = (s: number) => kp.prof.at(s);
/** A point `s` m along the platform road from the buffers and `w` m across towards the platform. */
const at = (s: number, w: number, h = 0) => {
  const q = shedFrame(kp.main, kp.platform, s);
  return v3(q.p.e + q.re * w, q.p.n + q.rn * w, h);
};
/** Where a point is in the station's frame: metres along and across. */
const local = (p: { e: number; n: number }) => {
  let best = { s: 0, w: 0, d: Infinity };
  for (let s = -10; s <= 130; s += 0.5) {
    const q = shedFrame(kp.main, kp.platform, s);
    const d = Math.hypot(p.e - q.p.e, p.n - q.p.n);
    if (d < best.d) best = { s, d, w: (p.e - q.p.e) * q.re + (p.n - q.p.n) * q.rn };
  }
  return best;
};
/**
 * The free platform at `s`: from the coping to short of the far side. Under the shed that side is the booking office,
 * whose wall stands askew of the platform road (5 m from it at the buffers, 6 m at the shed's north end); under the
 * canopy it is the platform's own edge and the valance over it.
 */
const across = (s: number): number[] => {
  const far = s <= SHED.to ? Math.min(SHED_FREE_W, shedSide(kp.main, kp.platform, s).far) : shedFrame(kp.main, kp.platform, s).far - 0.6;
  const out: number[] = [];
  for (let w = 1.8; w <= far; w += 0.4) out.push(w);
  return out;
};
const SHED_FREE_W = 4.4;
const holds = (b: ShedBox, e: number, n: number) => {
  const de = e - b.e;
  const dn = n - b.n;
  return Math.abs(de * Math.cos(b.heading) - dn * Math.sin(b.heading)) <= b.hx && Math.abs(de * Math.sin(b.heading) + dn * Math.cos(b.heading)) <= b.hz;
};

describe('the train shed and the canopy: the plan', () => {
  const plan = trainShedSolids(kp.main, kp.prof, kp.platform, top);
  const lowestOver = (e: number, n: number) => plan.boxes.filter((b) => holds(b, e, n)).reduce((m, b) => Math.min(m, b.h0), Infinity);

  it('is the shed of about 100 ft and the canopy beyond it, on the platform as surveyed', () => {
    expect(SHED.to - SHED.from).toBeGreaterThan(28);
    expect(SHED.to - SHED.from).toBeLessThan(33);
    expect(CANOPY.from).toBe(SHED.to);
    expect(top).toBeGreaterThan(rail(10) + 0.5);
    expect(top).toBeLessThan(rail(60) + 1.4);
    expect(plan.boxes.length).toBeGreaterThan(300);
    expect(plan.posts.length).toBeGreaterThan(12);
    for (const b of plan.boxes) expect(b.h1).toBeGreaterThan(b.h0);
  });

  it('leaves 3 m of air over the platform from the buffers to the canopy’s end', () => {
    let covered = 0;
    let least = Infinity;
    for (let s = 1; s <= CANOPY.to - 1; s += 1) {
      for (const w of across(s)) {
        const p = at(s, w);
        const low = lowestOver(p.e, p.n);
        if (!Number.isFinite(low)) continue;
        covered++;
        least = Math.min(least, low - top);
      }
    }
    // Nearly all of it is under a roof, and none of that roof is within a standing man’s reach.
    expect(covered).toBeGreaterThan(900);
    expect(least).toBeGreaterThanOrEqual(SHED_FORM.screenFrom - 0.01);
    expect(CANOPY_FORM.nearUp - CANOPY_FORM.valance).toBeGreaterThan(3.2);
  });

  it('leaves the trains their room: nothing within 2.4 m of the platform road’s centre line under 4.2 m over the rail', () => {
    let least = Infinity;
    for (let s = 0.5; s <= CANOPY.to; s += 0.5) {
      for (let w = -2.4; w <= 2.4; w += 0.3) {
        const p = at(s, w);
        const low = lowestOver(p.e, p.n);
        if (Number.isFinite(low)) least = Math.min(least, low - rail(s));
      }
    }
    expect(least).toBeGreaterThanOrEqual(4.19);
  });

  it('has a roof a gull can walk up: each step across it under 0.25 m above the last', () => {
    const p0 = at(11, 0);
    const steps = plan.boxes
      .filter((b) => Math.abs(b.h1 - b.h0 - 0.3) < 1e-6 && Math.abs(local(b).s - 11) < 0.6)
      .map((b) => ({ w: (b.e - p0.e) * shedFrame(kp.main, kp.platform, 11).re + (b.n - p0.n) * shedFrame(kp.main, kp.platform, 11).rn, h: b.h1 }))
      .sort((a, b) => a.w - b.w);
    expect(steps.length).toBeGreaterThan(20);
    for (let i = 1; i < steps.length; i++) expect(Math.abs(steps[i]!.h - steps[i - 1]!.h)).toBeLessThan(0.25);
    // The ridge is over the middle and stands well over the eaves.
    const ridge = steps.reduce((m, x) => (x.h > m.h ? x : m));
    expect(ridge.h - (rail(11) + SHED_FORM.eaves)).toBeGreaterThan(1.8);
  });
});

describe('the train shed and the canopy on the real town', () => {
  const w = realTown();

  it('is in the bake’s lists as the station’s roof: run bake:collision if not', () => {
    const list = realScenery().find((l) => l.kind === 'station');
    expect(list, 'collision.json has a station list').toBeDefined();
    expect(list!.tag).toBe('roof');
    expect(list!.sight).toBe(true);
    // handoff: (station67) and the footbridge's deck, girders, landing and stair (tests/gull/station67.test.ts).
    expect(list!.things.length).toBe(trainShedSolids(kp.main, kp.prof, kp.platform, top).boxes.length + footbridgePlan(t.groundAt).boxes.length);
  });

  it('has the platform in its grids under both: the paving from the buffers to the canopy’s end, but for a kiosk and a poster column', () => {
    let cells = 0;
    let stood = 0;
    let tallest = 0;
    for (let s = 1; s <= CANOPY.to - 1; s += 0.5) {
      let free = 0;
      for (const x of across(s)) {
        const p = at(s, x);
        const up = w.cellTop(p.e, p.n) - top;
        cells++;
        expect(up, `s ${s}, w ${x.toFixed(1)}: nothing is cut into the platform`).toBeGreaterThan(-0.3);
        if (up < 0.3) free++;
        else {
          stood++;
          tallest = Math.max(tallest, up);
          // Furniture stands under the canopy only: under the shed the platform is bare.
          expect(s, `s ${s}, w ${x.toFixed(1)}: ${up.toFixed(2)} m`).toBeGreaterThan(SHED.to);
        }
      }
      // Four fifths and more of every line across is paving: the slab that was baked here covered all of it.
      expect(free / across(s).length, `s ${s}`).toBeGreaterThanOrEqual(0.8);
    }
    expect(cells).toBeGreaterThan(1800);
    // The garrison's news kiosk and its poster column (src/render/dressing/plan.ts), each about a metre square and
    // 2.4 m high, and nothing else.
    expect(stood).toBeLessThan(24);
    expect(tallest).toBeLessThan(2.7);
  });

  it('has the platform road open under the shed: the grid holds the track, not a roof', () => {
    for (let s = 2; s <= SHED.to - 1; s += 1) {
      const p = at(s, 0);
      expect(w.cellTop(p.e, p.n), `s ${s}`).toBeLessThan(rail(s) + 0.6);
    }
  });

  it('has the roof over them: solid, with its underside 3 m and more over the paving, and it hides what is under it', () => {
    for (const [s, x] of [[6, 3.5], [15, 2.5], [26, 4.5], [40, 4], [70, 4], [95, 4]] as const) {
      const p = at(s, x);
      const over = w.sceneryNear(p.e, p.n, 0).filter((q) => q.tag === 'roof' && insideSolid2d(q, p.e, p.n));
      expect(over.length, `s ${s}`).toBeGreaterThan(0);
      for (const q of over) expect(q.h0 - top, `s ${s}`).toBeGreaterThanOrEqual(3);
      const roof = Math.max(...over.map((q) => q.h1));
      expect(w.lineOfSight(v3(p.e, p.n, roof + 6), v3(p.e, p.n, top + 0.4)), `s ${s}`).toBe(false);
    }
  });

  it('is seen from underneath as its underside, and from above as its top', () => {
    const p = at(15, 3.5);
    const up = w.raycast(v3(p.e, p.n, top + 1), v3(p.e, p.n, top + 20));
    expect(up).toBeDefined();
    expect(up!.normal.h).toBeLessThan(-0.9);
    expect(up!.point.h - top).toBeGreaterThan(3);
    const down = w.raycast(v3(p.e, p.n, top + 20), v3(p.e, p.n, top + 1));
    expect(down).toBeDefined();
    expect(down!.normal.h).toBeGreaterThan(0.9);
    expect(down!.point.h).toBeGreaterThan(up!.point.h + 0.2);
  });

  it('carries the survey’s station on the shed’s roof, not under it', () => {
    const m = new FreeFlight(realTown()).init();
    const perch = m.perches.find((x) => x.id === 'survey:kingswear-station');
    expect(perch).toBeDefined();
    const over = m.world.sceneryNear(perch!.pos.e, perch!.pos.n, 0).filter((q) => q.tag === 'roof' && insideSolid2d(q, perch!.pos.e, perch!.pos.n));
    expect(over.length).toBeGreaterThan(0);
    expect(perch!.pos.h).toBeCloseTo(Math.max(...over.map((q) => q.h1)), 2);
    expect(perch!.pos.h - top).toBeGreaterThan(5);
  });

  it('is flown and walked: in under the north gable, down, across the platform, never up through the roof, the length of the canopy, and onto the roof', () => {
    const m = new FreeFlight(realTown()).init();
    m.start();
    const g = m.gull;
    const p = new Pilot(m);
    let tumbles = 0;
    let was = g.mode;
    const each = () => {
      if (g.mode === Mode.Tumble && was !== Mode.Tumble) tumbles++;
      was = g.mode;
    };
    const here = () => {
      const l = local(g.pos);
      return `s ${l.s}, w ${l.w.toFixed(1)}, ${(g.pos.h - top).toFixed(2)} m over the platform, mode ${g.mode}`;
    };
    const roofOver = () =>
      m.world
        .sceneryNear(g.pos.e, g.pos.n, 0)
        .filter((q) => q.tag === 'roof' && insideSolid2d(q, g.pos.e, g.pos.n) && q.h1 > g.pos.h)
        .reduce((lo, q) => Math.min(lo, q.h0), Infinity);

    // From the nest to the line, down to a train's height over the rails, and in along the platform road.
    expect(p.flyTo(at(125, 0, rail(120) + 8), 6, 90, each), here()).toBe(true);
    expect(p.flyTo(at(100, 0, rail(100) + 2.6), 3, 30, each), here()).toBe(true);
    expect(p.flyTo(at(60, 0, rail(60) + 2.6), 3, 30, each), here()).toBe(true);
    expect(p.flyTo(at(27, 0, rail(27) + 2.6), 3, 30, each), here()).toBe(true);
    expect(Number.isFinite(roofOver()), `under the shed's roof: ${here()}`).toBe(true);
    expect(tumbles).toBe(0);

    // Onto the platform under the shed, and down.
    expect(p.flyTo(at(15, 3.6, top + 1.3), 1.6, 20, each), here()).toBe(true);
    for (let i = 0; i < 12 * 60 && g.mode === Mode.Air; i++) {
      p.look(g.yaw, 0, false);
      p.step({ land: true, back: true });
      each();
    }
    expect(g.mode, here()).toBe(Mode.Ground);
    expect(g.pos.h - 0.3 - top, here()).toBeLessThan(0.1);
    expect(g.pos.h - 0.3 - top, here()).toBeGreaterThan(-0.1);
    expect(Number.isFinite(roofOver()), here()).toBe(true);

    // Across the platform and back on its feet: the paving all the way.
    let worst = 0;
    const walk = (to: { e: number; n: number }, seconds: number) => {
      for (let i = 0; i < seconds * 60 && Math.hypot(to.e - g.pos.e, to.n - g.pos.n) > 0.5; i++) {
        p.lookAt({ e: to.e, n: to.n, h: g.pos.h }, false);
        p.step({ forward: true });
        each();
        if (g.mode === Mode.Ground) worst = Math.max(worst, Math.abs(g.pos.h - 0.3 - top));
      }
      return Math.hypot(to.e - g.pos.e, to.n - g.pos.n) <= 0.5;
    };
    expect(walk(at(15, 5.4), 10), here()).toBe(true);
    expect(walk(at(15, 2.0), 10), here()).toBe(true);
    expect(walk(at(8, 3.2), 14), here()).toBe(true);
    expect(g.mode, here()).toBe(Mode.Ground);
    expect(worst).toBeLessThan(0.1);

    // Up at the roof. A herring gull does not rise like a lift, and the shed is 31 m long, so the climb is begun for
    // it: under the north end, 3.6 m over the paving, bound for the buffers. From there the flight is the player's
    // again: the view on the roof and every wingbeat. The underside stops the gull; and with the landing held and the
    // view still on the roof, the assist finds no place to stand on its top (seen from underneath it is an underside).
    const back = shedFrame(kp.main, kp.platform, 20).h + Math.PI;
    const from = at(27, 3.4, top + 3.6);
    g.spawn(from, back, 0.3);
    g.setMode(Mode.Air);
    g.launched = true;
    g.flyDir = g.lookDir();
    g.airSpeed = 6;
    was = g.mode;
    let highest = -Infinity;
    let room = Infinity;
    const underRoof = () => {
      each();
      highest = Math.max(highest, g.pos.h);
      room = Math.min(room, roofOver() - (g.pos.h + 0.3));
    };
    for (let i = 0; i < 90; i++) {
      p.look(back, 1.2, false);
      p.step({ flap: true });
      underRoof();
    }
    expect(room, `it gets up against the roof: ${here()}`).toBeLessThan(0.15);
    for (let i = 0; i < 30; i++) {
      p.look(back, 1.2, false);
      p.step({ land: true });
      underRoof();
      expect(g.mode, `no glide up through the roof: ${here()}`).not.toBe(Mode.Snap);
    }
    // And down, the view on the paving ahead.
    for (let i = 0; i < 12 * 60 && g.mode !== Mode.Ground; i++) {
      p.look(back, -1.1, false);
      p.step({ land: true, back: true });
      underRoof();
    }
    expect(room, 'the head keeps under the roof’s underside').toBeGreaterThan(-0.05);
    expect(Number.isFinite(room)).toBe(true);
    expect(g.mode, here()).toBe(Mode.Ground);
    expect(Math.abs(g.pos.h - 0.3 - top), here()).toBeLessThan(0.1);
    expect(Number.isFinite(roofOver()), `still under the shed: ${here()}`).toBe(true);
    expect(tumbles).toBe(0);
    // The perch on the roof, from right under it: no glide to it through the roof.
    {
      const perch = m.perches.find((x) => x.id === 'survey:kingswear-station')!;
      const kept = { pos: { ...g.pos }, mode: g.mode };
      g.pos = v3(perch.pos.e, perch.pos.n, perch.pos.h - 1.5);
      expect(g.startSnap(perch, m.world)).toBe(false);
      g.pos = v3(perch.pos.e, perch.pos.n, perch.pos.h + 3);
      expect(g.startSnap(perch, m.world)).toBe(true);
      g.pos = kept.pos;
      g.setMode(kept.mode);
    }
    expect(walk(at(9, 3.2), 20), here()).toBe(true);

    // Out along the platform under the canopy at a man's head height, its length. (The pilot's own flyTo keeps 2.5 m
    // over whatever is in the grid ahead, which under a canopy 3.3 m up is no room at all: this is flown by the view
    // alone, as a player flies low.)
    const low = (to: { e: number; n: number; h: number }, radius: number, seconds: number, every: () => void) => {
      for (let i = 0; i < seconds * 60; i++) {
        const de = to.e - g.pos.e;
        const dn = to.n - g.pos.n;
        const flat = Math.hypot(de, dn);
        if (flat < radius) return true;
        p.fly(Math.atan2(de, dn), Math.max(-0.4, Math.min(0.3, Math.atan2(to.h - g.pos.h, Math.max(flat, 8)))));
        p.step(g.mode === Mode.Air ? {} : { flap: true });
        every();
      }
      return false;
    };
    expect(low(at(20, 3.2, top + 1.4), 2, 20, each), here()).toBe(true);
    expect(low(at(29, 3.2, top + 1.4), 1.5, 20, each), here()).toBe(true);
    let lowest = Infinity;
    let head = -Infinity;
    let covered = 0;
    let open = 0;
    const underCanopy = () => {
      each();
      const l = local(g.pos);
      if (l.s < 34 || l.s > 96) return;
      lowest = Math.min(lowest, g.pos.h - 0.3 - top);
      head = Math.max(head, g.pos.h + 0.3 - top);
      if (Number.isFinite(roofOver())) covered++;
      else open++;
    };
    for (const s of [40, 50, 60, 70, 80, 90, 99]) expect(low(at(s, 3.2, top + 1.4), 2, 20, underCanopy), here()).toBe(true);
    expect(covered, 'frames flown under the canopy').toBeGreaterThan(120);
    expect(open, 'frames from s 34 to 96 with no roof over the gull').toBe(0);
    expect(head, 'the head stays a foot and more under the valance').toBeLessThan(CANOPY_FORM.nearUp - CANOPY_FORM.valance - 0.3);
    expect(lowest).toBeGreaterThan(0.2);
    expect(tumbles).toBe(0);

    // Up and round, and down on the roof at the survey's station.
    expect(p.flyTo(at(125, 0, top + 10), 5, 30, each), here()).toBe(true);
    const perch = m.perches.find((x) => x.id === 'survey:kingswear-station')!;
    expect(p.landOn(perch, 60), here()).toBe(true);
    expect(g.pos.h - top, here()).toBeGreaterThan(5);
    expect(tumbles).toBe(0);
  }, 240_000);
});

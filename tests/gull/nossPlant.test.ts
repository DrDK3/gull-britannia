/**
 * The yard's plant at Noss (the owner, 15 December 2026: "Please make Noss historically accurate and improve graphic
 * fidelity of cranes etc."; docs/1967/noss.md). Each machine is a plan (src/gull/game/plant.ts) from which both its
 * solids and its drawing (src/render/plant/) are made, so that what is drawn is what the gull meets.
 *
 * Held here: the figures (each machine's height, the derrick's mast and boom, the sheerlegs' head over the water); the
 * solids follow the drawn members from foot to head, with air under a jib; the bake's list is the plan's; nothing of it
 * stands in a shed, on the berth's hull or on a kept building; and a gull flies to a jib's head and to a cab's roof and
 * stands on each.
 */
import { describe, expect, it } from 'vitest';
import { derrickFrame, jibCraneFrame, machineSolids, machineTop, plantList, sheerlegsFrame, type JibCraneSpec, type Machine } from '../../src/gull/game/plant';
import { listSolids } from '../../src/gull/game/scenery';
import { NOSS_BERTH, NOSS_HULL, NOSS_PLANT, NOSS_SHEDS, berthAt, berthTop, nossShedAt } from '../../src/render/sandquay67/plan';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { v3, type World } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';
import { Pilot } from './pilot';

const byId = (id: string): Machine => NOSS_PLANT.find((m) => m.id === id)!;
const inside = (r: readonly (readonly [number, number])[], e: number, n: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ei, ni] = r[i]!;
    const [ej, nj] = r[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) c = !c;
  }
  return c;
};
/** Is the baked list this plan's? (Between a change to the plan and the lead's bake it is the plan before.) */
const baked = () => realScenery().find((l) => l.kind === 'plant');
const isBaked = () => JSON.stringify(baked()?.things) === JSON.stringify(JSON.parse(JSON.stringify(plantList(NOSS_PLANT).things)));
/** The real town with the plant's solids in it (the bake lists them; before a bake, from the plan). */
function withPlant(w: World): World {
  if (!isBaked()) w.addScenery(listSolids(plantList(NOSS_PLANT)));
  return w;
}

describe('the yard’s plant at Noss', () => {
  it('has the machines of the record: a derrick on the point, a portal crane, a steam crane on the siding, the sheerlegs', () => {
    expect(NOSS_PLANT.map((m) => m.kind).sort()).toEqual(['derrick', 'jib-crane', 'jib-crane', 'sheerlegs']);
    const tops = Object.fromEntries(NOSS_PLANT.map((m) => [m.id, +machineTop(m).toFixed(1)]));
    // Each under the jets' 10 m (they pass 200 m west at 80 m) and the helicopters' 84 m; the derrick some three times
    // the sheds' eaves, as in the photograph of 1928.
    for (const [id, top] of Object.entries(tops)) expect(top, id).toBeLessThan(40);
    expect(tops['noss-derrick']!).toBeGreaterThan(3 * (9 - 4.7) + 4.7);
    expect(tops['noss-sheerlegs']!).toBeGreaterThan(28);
    // The sheerlegs' head leans out over the river's edge, its feet on the quay.
    const s = sheerlegsFrame(byId('noss-sheerlegs') as never);
    expect(s.head.e).toBeLessThan(Math.min(...s.feet.map((f) => f.e)) - 8);
  });

  it('makes a jib a chain of boxes from its foot pins to its head, with air under it', () => {
    const m = byId('noss-portal-crane') as JibCraneSpec;
    const f = jibCraneFrame(m);
    const { boxes } = machineSolids(m);
    for (let t = 0.05; t <= 1; t += 0.05) {
      const e = f.footPin.e + (f.head.e - f.footPin.e) * t;
      const n = f.footPin.n + (f.head.n - f.footPin.n) * t;
      const h = f.footPin.h + (f.head.h - f.footPin.h) * t;
      const held = boxes.some((b) => {
        const de = e - b.e;
        const dn = n - b.n;
        const a = de * Math.sin(b.heading) + dn * Math.cos(b.heading);
        const c = de * Math.cos(b.heading) - dn * Math.sin(b.heading);
        return Math.abs(a) <= b.hz + 0.01 && Math.abs(c) <= b.hx + 0.01 && h >= b.h0 - 0.01 && h <= b.h1 + 0.01;
      });
      expect(held, `${t.toFixed(2)} along the jib`).toBe(true);
    }
    // The jib's middle is high over the ground, and nothing of the crane is under it there.
    const mid = { e: (f.footPin.e + f.head.e) / 2, n: (f.footPin.n + f.head.n) / 2 };
    const under = boxes.filter((b) => Math.hypot(b.e - mid.e, b.n - mid.n) < 1.2).map((b) => b.h0);
    expect(Math.min(...under)).toBeGreaterThan(m.base + 15);
  });

  it('lists every box and post of every machine for the bake, each by its machine', () => {
    const l = plantList(NOSS_PLANT);
    expect(l.kind).toBe('plant');
    expect(l.tag).toBe('roof');
    let parts = 0;
    for (const m of NOSS_PLANT) {
      const { boxes, posts } = machineSolids(m);
      parts += boxes.length + posts.length;
      expect(l.things.filter((t) => t.group === m.id).length, m.id).toBe(boxes.length + posts.length);
    }
    expect(listSolids(l).length).toBe(parts);
  });

  it('stands every machine on open ground, clear of the sheds, the hull and every kept building', () => {
    const kept = realTownData().features.buildings;
    const t = realTownData();
    const H = NOSS_HULL;
    for (const m of NOSS_PLANT) {
      const { boxes, posts } = machineSolids(m);
      const feet = [...boxes.filter((b) => b.h0 < m.base + 1.5), ...posts.filter((p) => p.h0 < m.base + 1.5)];
      for (const p of feet) {
        expect(nossShedAt(p.e, p.n, 1), `${m.id} (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`).toBe(false);
        for (const b of kept) expect(inside(b.r, p.e, p.n), `${m.id} in a kept building`).toBe(false);
        expect(Math.abs(t.noss.drawnAt(p.e, p.n)! - m.base), `${m.id} on its ground`).toBeLessThan(0.7);
      }
      // Nothing of it inside the hull's box on the berth.
      for (const b of boxes) {
        const t2 = (NOSS_BERTH.bearing * Math.PI) / 180;
        const de = b.e - NOSS_BERTH.head[0];
        const dn = b.n - NOSS_BERTH.head[1];
        const s = de * Math.sin(t2) + dn * Math.cos(t2);
        const c = de * Math.cos(t2) - dn * Math.sin(t2);
        const inHull = s > H.from && s < H.from + H.length && Math.abs(c) < H.beam / 2 + 0.5 && b.h0 < berthTop(s) + H.blocks + H.depth + 1.5;
        expect(inHull, `${m.id} in the hull at (${b.e.toFixed(1)}, ${b.n.toFixed(1)})`).toBe(false);
      }
    }
    // The derrick's boom reaches over the hull, the portal crane's jib over the quay's edge and the river.
    const d = derrickFrame(byId('noss-derrick') as never);
    const mid = berthAt(H.from + H.length / 2, 0);
    expect(Math.hypot(d.head.e - mid[0], d.head.n - mid[1])).toBeLessThan(10);
    const c = jibCraneFrame(byId('noss-portal-crane') as JibCraneSpec);
    expect(t.groundAt(c.head.e, c.head.n), 'the portal crane\'s head').toBeLessThan(0);
    expect(NOSS_SHEDS.filter((s) => s.id.startsWith('works-bay') || s.id === 'works-big-shed').every((s) => s.bearing === 49.8)).toBe(true);
  });

  it('keeps the berth’s ways on the ground to the quay, and on into the river', () => {
    const t = realTownData();
    for (let s = 0; s <= NOSS_BERTH.dry; s += 5) expect(berthTop(s) - t.groundAt(...berthAt(s, 0)), `s ${s}`).toBeGreaterThan(-0.25);
    expect(berthTop(NOSS_BERTH.toe)).toBeLessThan(0);
  });

  /** Fly the gull from `from` to over a spot, then down on it with the landing held, looking at it. */
  function landOn(m: FreeFlight, from: [number, number, number], spot: { e: number; n: number; h: number }): void {
    const g = m.gull;
    g.spawn(v3(from[0], from[1], from[2]), Math.atan2(spot.e - from[0], spot.n - from[1]), -0.05);
    g.setMode(Mode.Air);
    g.launched = true;
    g.flight = 'steady';
    g.flyDir = g.lookDir();
    g.airSpeed = 12;
    const p = new Pilot(m);
    expect(p.flyTo({ e: spot.e, n: spot.n, h: spot.h + 8 }, 14, 60), `at ${g.pos.e.toFixed(0)}, ${g.pos.n.toFixed(0)}, ${g.pos.h.toFixed(0)}`).toBe(true);
    for (let i = 0; i < 20 * 60 && g.mode !== Mode.Ground; i++) {
      p.lookAt({ e: spot.e, n: spot.n, h: spot.h }, false);
      p.step(g.mode === Mode.Air ? { land: true } : {});
    }
  }

  it('is flown to: a gull stands on the portal crane’s jib head and on the steam crane’s cab roof', () => {
    const crane = byId('noss-portal-crane') as JibCraneSpec;
    const f = jibCraneFrame(crane);
    const headTop = Math.max(...machineSolids(crane).boxes.filter((b) => Math.hypot(b.e - f.head.e, b.n - f.head.n) < 0.8).map((b) => b.h1));
    const m = new FreeFlight(withPlant(realTown())).init();
    m.start();
    landOn(m, [-300, 2000, 40], { e: f.head.e, n: f.head.n, h: headTop });
    const g = m.gull;
    expect(g.mode, `at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}`).toBe(Mode.Ground);
    expect(Math.hypot(g.pos.e - f.head.e, g.pos.n - f.head.n)).toBeLessThan(2.5);
    expect(g.pos.h).toBeGreaterThan(headTop - 1);

    const steam = byId('noss-steam-crane') as JibCraneSpec;
    const s = jibCraneFrame(steam);
    const roof = s.floor + s.hh;
    const m2 = new FreeFlight(withPlant(realTown())).init();
    m2.start();
    landOn(m2, [-240, 1960, 30], { e: s.houseMid.e, n: s.houseMid.n, h: roof });
    const g2 = m2.gull;
    expect(g2.mode, `at ${g2.pos.e.toFixed(1)}, ${g2.pos.n.toFixed(1)}, ${g2.pos.h.toFixed(1)}`).toBe(Mode.Ground);
    expect(Math.hypot(g2.pos.e - s.houseMid.e, g2.pos.n - s.houseMid.n)).toBeLessThan(3);
    expect(g2.pos.h).toBeGreaterThan(roof - 0.5);
  }, 180_000);
});

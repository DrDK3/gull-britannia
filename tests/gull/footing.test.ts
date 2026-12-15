/**
 * Footing (agent footing, 2026-12): the gull's feet on what is drawn, posts that are solid and thin, and a walk on the
 * ground that an ordinary player can start from the steady wing. Every flight here is flown with the player's inputs
 * only (the view, held as a hand on a mouse or a trackpad holds it, and the keys); a gull is put in the air at the
 * start, never moved after.
 */
import { describe, expect, it } from 'vitest';
import { AmbientFlock } from '../../src/gull/game/ambient';
import { FreeFlight } from '../../src/gull/game/free';
import { Gull, Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import { World, v3, type Grid, type Post, type V3 } from '../../src/gull/game/world';
import { Pilot } from './pilot';
import { realTown } from './realtown';
import { TestHost } from './helpers';

const DT = 1 / 60;
/** How fast a hand turns the view (rad/s), as the pilot does. */
const LOOK_RATE = 3.2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Move the view towards a heading and pitch for one step, at a hand's pace. */
function look(g: Gull, yaw: number, pitch: number): void {
  g.look(clamp(wrap(yaw - g.yaw), -LOOK_RATE * DT, LOOK_RATE * DT), clamp(pitch - g.pitch, -LOOK_RATE * DT, LOOK_RATE * DT));
}

/**
 * A street: flat ground at 2 m ODN, 0.5 m cells, from e −60 to 60 and n −60 to 120, with whatever `shape` raises
 * (a kerb, a step, a ledge), and posts.
 */
function street(shape: (e: number, n: number) => number = () => 2, posts: Post[] = []): World {
  const cell = 0.5;
  const e0 = -60;
  const n0 = -60;
  const nx = 240;
  const ny = 360;
  const h = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = shape(e0 + (i + 0.5) * cell, n0 + (j + 0.5) * cell);
  const grid: Grid = { e0, n0, cell, nx, ny, h };
  return new World({ grids: [grid], waterLevel: -5, bounds: { eMin: -55, eMax: 55, nMin: -55, nMax: 115 }, posts });
}

/** A gull on the wing at cruise, heading `yaw`, in the given style of flight (out of its launch). */
function onTheWing(at: V3, yaw: number, flight: 'steady' | 'natural' = 'steady'): Gull {
  const g = new Gull();
  g.flight = flight;
  g.spawn(at, yaw, 0);
  g.setMode(Mode.Air);
  g.flyDir = g.lookDir();
  g.airSpeed = 11.5;
  g.launched = true;
  return g;
}

function step(g: Gull, w: World, host: TestHost, c: Partial<GullControls> = {}): void {
  g.step(DT, { ...NO_CONTROLS, ...c }, w, host);
}

describe('posts: solid and thin', () => {
  // A lamp column: 0.12 m thick to 6 m, on the street.
  const POST: Post = { e: 0, n: 30, h0: 2, h1: 8, r: 0.12 };

  it('stops a gull flying straight at it: a glancing knock, a feather and a sound, not a dead stop', () => {
    for (const flight of ['steady', 'natural'] as const) {
      const w = street(undefined, [POST]);
      const host = new TestHost();
      const g = onTheWing(v3(0.05, 0, 5), 0, flight);
      let knocked = false;
      let closest = Infinity;
      let speedAfter = 0;
      for (let i = 0; i < 6 * 60 && g.pos.n < 45; i++) {
        look(g, 0, 0);
        step(g, w, host, { flap: flight === 'natural' && g.pos.h < 5 });
        closest = Math.min(closest, Math.hypot(g.pos.e - POST.e, g.pos.n - POST.n));
        if (g.events.bonk && !knocked) {
          knocked = true;
          speedAfter = g.speed();
        }
      }
      // It never went through: its body stayed outside the post's.
      expect(closest, flight).toBeGreaterThan(POST.r + RADIUS - 0.02);
      expect(knocked, flight).toBe(true);
      // A glancing knock: it keeps most of its way, and has not tumbled.
      expect(speedAfter, flight).toBeGreaterThan(6);
      expect(host.tumbles, flight).toBe(0);
    }
  });

  it('lets a gull pass 0.3 m to its side untouched', () => {
    for (const flight of ['steady', 'natural'] as const) {
      const w = street(undefined, [POST]);
      const host = new TestHost();
      const side = POST.r + RADIUS + 0.3;
      const g = onTheWing(v3(side, 0, 5), 0, flight);
      let knocked = false;
      for (let i = 0; i < 6 * 60 && g.pos.n < 45; i++) {
        look(g, 0, 0);
        step(g, w, host, { flap: flight === 'natural' && g.pos.h < 5 });
        knocked ||= g.events.bonk;
      }
      expect(knocked, flight).toBe(false);
      expect(g.pos.n, flight).toBeGreaterThan(40);
      expect(Math.abs(g.pos.e - side), flight).toBeLessThan(0.1);
    }
  });

  it('a street lined with lamps can be flown down the middle, at lamp height, without a knock', () => {
    const posts: Post[] = [];
    for (let n = 10; n <= 100; n += 12) for (const e of [-3.5, 3.5]) posts.push({ e, n, h0: 2, h1: 7, r: 0.11 }, { e: e * 0.86, n, h0: 6.6, h1: 7.2, r: 0.3 });
    const w = street(undefined, posts);
    const host = new TestHost();
    const g = onTheWing(v3(0, 0, 6.5), 0);
    let knocked = false;
    for (let i = 0; i < 10 * 60 && g.pos.n < 105; i++) {
      look(g, 0, 0);
      step(g, w, host);
      knocked ||= g.events.bonk;
    }
    expect(knocked).toBe(false);
    expect(g.pos.n).toBeGreaterThan(100);
    expect(g.mode).toBe(Mode.Air);
  });

  it('holds a gull on its top, and hides a guard only when thicker than a head', () => {
    const thin: Post = { e: -10, n: 30, h0: 2, h1: 4.5, r: 0.05 };
    const thick: Post = { e: 10, n: 30, h0: 2, h1: 4, r: 0.4 };
    const w = street(undefined, [POST, thin, thick]);
    expect(w.surfaceAt(POST.e, POST.n).h).toBeCloseTo(POST.h1, 5);
    // A sign's post does not hide a man behind it; a pillar box's width does.
    expect(w.lineOfSight(v3(-10, 20, 3.5), v3(-10, 40, 3.5))).toBe(true);
    expect(w.lineOfSight(v3(10, 20, 3), v3(10, 40, 3))).toBe(false);
  });
});

describe('feet on the roof as drawn (the real town)', () => {
  /** In from 22 m out, 5 m up, with the view on the spot and the landing key held from 16 m. */
  function landOn(target: V3, outYaw: number, flight: 'steady' | 'natural' = 'steady') {
    const w = realTown();
    const m = new FreeFlight(w);
    m.gull.flight = flight;
    const p = new Pilot(m);
    const g = m.gull;
    g.spawn(v3(target.e + Math.sin(outYaw) * 22, target.n + Math.cos(outYaw) * 22, target.h + 5), outYaw + Math.PI, -0.2);
    g.setMode(Mode.Air);
    g.flyDir = g.lookDir();
    g.airSpeed = 10;
    g.launched = true;
    for (let i = 0; i < 60 * 12 && g.mode !== Mode.Ground; i++) {
      p.lookAt(target);
      const d = Math.hypot(target.e - g.pos.e, target.n - g.pos.n);
      p.step(g.mode === Mode.Air && d < 16 ? { land: true } : {});
    }
    p.hold(1);
    return { w, m, p, g };
  }

  // The Old Custom House at Bayard's Cove: its eave over the cove (east), and its ridge.
  const EAVE = { e: -319.55, n: 59, h: 11.38 };
  const OUT = Math.PI / 2;

  it('lands on an eave with the feet on the slates (under 0.08 m of daylight), and walks off it into the air', () => {
    for (const flight of ['steady', 'natural'] as const) {
      const { w, p, g } = landOn(EAVE, OUT, flight);
      expect(g.mode, flight).toBe(Mode.Ground);
      const gap = g.pos.h - RADIUS - w.footAt(g.pos.e, g.pos.n);
      expect(Math.abs(gap), `${flight}: feet ${gap.toFixed(3)} m above the slates at ${g.pos.e.toFixed(2)} ${g.pos.n.toFixed(2)} ${g.pos.h.toFixed(2)} top ${w.cellTop(g.pos.e, g.pos.n).toFixed(2)} perch ${g.perch?.id}`).toBeLessThan(0.08);
      // Out over the edge, slowly, on tiptoe: every step on what is drawn, then a fall.
      let fell = false;
      for (let i = 0; i < 60 * 6 && !fell; i++) {
        p.look(OUT, 0);
        p.step({ forward: true, land: true });
        if (g.mode !== Mode.Ground) fell = true;
        // (Standing, that is: not in the moment it has stepped off and is already dropping.)
        else if (g.vel.h > -0.05) expect(Math.abs(g.pos.h - RADIUS - w.footAt(g.pos.e, g.pos.n)), flight).toBeLessThan(0.08);
      }
      expect(fell, flight).toBe(true);
    }
  });

  it('lands on a ridge with the feet on it', () => {
    const top = realTown().highestNear(-320.6, 59, 2.5);
    const { w, g } = landOn(top, OUT);
    expect(g.mode).toBe(Mode.Ground);
    const gap = g.pos.h - RADIUS - w.footAt(g.pos.e, g.pos.n);
    expect(Math.abs(gap), `feet ${gap.toFixed(3)} m above the ridge`).toBeLessThan(0.08);
  });
});

describe('on foot: down from the steady wing, along the street, up a kerb and away', () => {
  // The street at 2 m; from n 15 a pavement 0.15 m up (a kerb), and from n 22 a step of 0.18 m more.
  const shape = (_e: number, n: number) => (n >= 22 ? 2.33 : n >= 15 ? 2.15 : 2);

  for (const flight of ['steady', 'natural'] as const) {
    it(`${flight}: the view eased down (a mouse or a trackpad) brings it to the ground without a tumble; it walks 20 m, up the kerb and the step, and flies off`, () => {
      const w = street(shape);
      const host = new TestHost();
      const g = onTheWing(v3(0, -40, 9), 0, flight);
      // Look down to come down, and a little less so near the street (just below level: level holds the height in
      // steady flight): the gull comes in on its feet and runs out the rest.
      for (let i = 0; i < 12 * 60 && g.mode !== Mode.Ground && g.mode !== Mode.Tumble; i++) {
        const above = g.pos.h - RADIUS - w.footAt(g.pos.e, g.pos.n);
        look(g, 0, above > 1.5 ? -0.35 : -0.2);
        step(g, w, host);
      }
      expect(g.mode).toBe(Mode.Ground);
      expect(host.tumbles).toBe(0);
      for (let i = 0; i < 60; i++) step(g, w, host);
      const from = { ...g.pos };
      // Walk on, up the kerb and the step, with the forward key.
      let walked = 0;
      let prev = { ...g.pos };
      for (let i = 0; i < 30 * 60 && (walked < 20 || g.pos.n < 24); i++) {
        look(g, 0, 0);
        step(g, w, host, { forward: true });
        expect(g.mode).toBe(Mode.Ground);
        walked += Math.hypot(g.pos.e - prev.e, g.pos.n - prev.n);
        prev = { ...g.pos };
      }
      expect(walked).toBeGreaterThanOrEqual(20);
      expect(from.n).toBeLessThan(15);
      // Up the kerb and the step, feet on the step.
      expect(g.pos.n).toBeGreaterThan(24);
      expect(Math.abs(g.pos.h - RADIUS - 2.33)).toBeLessThan(0.05);
      // And off again with the flap key.
      let up = false;
      for (let i = 0; i < 3 * 60 && !up; i++) {
        step(g, w, host, { flap: true });
        up = g.mode === Mode.Air;
      }
      expect(up).toBe(true);
    });
  }

  it('the keyboard alone: the landing key brings it down onto the street, and the forward key walks it 20 m', () => {
    const w = street(shape);
    const host = new TestHost();
    const g = onTheWing(v3(0, -40, 7), 0);
    // The arrow keys tip the view down; the landing key, held, slows the gull and lets it down where it looks.
    for (let i = 0; i < 12 * 60 && g.mode !== Mode.Ground && g.mode !== Mode.Tumble; i++) {
      look(g, 0, -0.3);
      step(g, w, host, { land: true });
    }
    expect(g.mode).toBe(Mode.Ground);
    expect(host.tumbles).toBe(0);
    const from = { ...g.pos };
    for (let i = 0; i < 20 * 60 && Math.hypot(g.pos.e - from.e, g.pos.n - from.n) < 20; i++) step(g, w, host, { forward: true });
    expect(Math.hypot(g.pos.e - from.e, g.pos.n - from.n)).toBeGreaterThanOrEqual(20);
    expect(g.mode).toBe(Mode.Ground);
  });

  it('walks off a ledge and falls, rather than standing out in the air beyond it', () => {
    // A wall top 3 m up for n < 10; the street beyond it.
    const w = street((_e, n) => (n < 10 ? 5 : 2));
    const host = new TestHost();
    const g = new Gull();
    g.spawn(v3(0, 5, 5 + RADIUS), 0);
    for (let i = 0; i < 30; i++) step(g, w, host);
    expect(g.mode).toBe(Mode.Ground);
    let left = false;
    let furthest = 0;
    for (let i = 0; i < 10 * 60 && !left; i++) {
      step(g, w, host, { forward: true });
      // Standing on the wall's top (not already dropping off it).
      if (g.mode === Mode.Ground && g.pos.h - RADIUS > 4.999) furthest = Math.max(furthest, g.pos.n);
      left = g.pos.h < 4.5;
    }
    expect(left).toBe(true);
    // Its centre never went past the edge while it stood on the wall.
    expect(furthest).toBeLessThanOrEqual(10.001);
  });
});

describe('on foot against a wall that lies askew of the map', () => {
  // The owner's parked cars (O-51): a gull walking aslant into the stern of a car parked at 64 degrees crept to port
  // while walking to starboard, because the walk's velocity was eased east and north apart.
  it('slides along the wall the way it walks, at the pace of the walk along it, whatever the wall’s bearing', () => {
    for (const yaw of [0, 0.45, 1.12, 2.0, 2.7, -0.8]) {
      for (const side of [-1, 1]) {
        const w = street();
        // A wall 16 m long, 2 m through and 1.5 m high; its long face is 3 m before the gull.
        w.addScenery([{ kind: 'box', e: 0, n: 30, yaw, hx: 8, hy: 1, h0: 2, h1: 3.5, group: 'wall', tag: 'stand-in' }]);
        const along = (q: V3) => q.e * Math.cos(yaw) + (q.n - 30) * Math.sin(yaw);
        const into = (q: V3) => -q.e * Math.sin(yaw) + (q.n - 30) * Math.cos(yaw);
        const host = new TestHost();
        const g = new Gull();
        // Square on to the face is the compass heading -yaw; the walk is 0.35 rad to one side of it.
        const heading = -yaw + side * 0.35;
        g.spawn(v3(4 * Math.sin(yaw), 30 - 4 * Math.cos(yaw), 2 + RADIUS), heading, 0);
        for (let i = 0; i < 30; i++) step(g, w, host);
        expect(g.mode, `yaw ${yaw} side ${side}`).toBe(Mode.Ground);
        let deepest = -Infinity;
        let at2 = 0;
        for (let i = 0; i < 4 * 60; i++) {
          look(g, heading, 0);
          step(g, w, host, { forward: true });
          deepest = Math.max(deepest, into(g.pos));
          if (i === 2 * 60) at2 = along(g.pos);
        }
        // Never into the wall, still at its face, and over the last two seconds it went along the face the way it
        // walked at the walk's own pace along it (2.4 m/s by the sine of 0.35: 0.82 m/s).
        expect(deepest, `yaw ${yaw} side ${side}`).toBeLessThan(-1 - RADIUS + 0.02);
        expect(into(g.pos), `yaw ${yaw} side ${side}`).toBeGreaterThan(-1 - RADIUS - 0.02);
        const pace = (side * (along(g.pos) - at2)) / 2;
        expect(pace, `yaw ${yaw} side ${side}`).toBeGreaterThan(0.7);
        expect(pace, `yaw ${yaw} side ${side}`).toBeLessThan(0.95);
      }
    }
  });
});

describe('the ambient gulls keep out of the buildings', () => {
  it('a gull circling where a house stands lifts over its roof', () => {
    const flock = new AmbientFlock(3);
    // A house 14 m high across part of the circle.
    const house = (e: number, n: number) => (e > 10 && e < 30 && n > -10 && n < 10 ? 14 : 2);
    flock.clearance = house;
    flock.addCircler(v3(0, 0, 8), 20);
    let worst = Infinity;
    for (let i = 0; i < 40 * 60; i++) {
      flock.update(DT);
      for (const b of flock.gulls) worst = Math.min(worst, b.pos.h - house(b.pos.e, b.pos.n));
    }
    expect(worst).toBeGreaterThan(0.3);
  });
});

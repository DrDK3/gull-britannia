/**
 * The camera (src/gull/view/chaseCam.ts, Mission.gateView, Perch.look), on the real town, without a renderer:
 * - each file's Ready gate shows the gull and what the file is about, from a place clear of the scenery;
 * - each perch's look point is in sight of the perch, and a gull that settles there turns to it, once;
 * - the chase camera keeps the gull in sight past chimneys, roofs and the mission's solids, and keeps up in a climb.
 */
import { describe, expect, it } from 'vitest';
import { FACE_PITCH, Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';
import { M7_WATER, type Mission7 } from '../../src/gull/game/m7';
import { createMission } from '../../src/gull/game/operations';
import { dirOf, insideSolid2d, v3, type V3, type World } from '../../src/gull/game/world';
import { ChaseRig, clearFraction, gateCamera, type CamProbe, type P3 } from '../../src/gull/view/chaseCam';
import { buried, inFrame, onScreen, seen, underSlip } from './cameraFrame';
import { realTown } from './realtown';
import { STATION_DECK_OVER_WATER, STATION_PIER } from '../../src/gull/game/stationPier';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER, m7: M7_WATER };
const files = new Map<string, Mission>();
function file(id: string): Mission {
  let m = files.get(id);
  if (!m) {
    const wl = WATER[id];
    m = createMission(id, wl !== undefined ? realTown(wl) : realTown(), 1);
    files.set(id, m);
  }
  return m;
}

/** The camera's probe as the game builds it (game.ts): the grid's tops and every solid. */
const probeOf = (w: World): CamProbe => ({ top: (e, n) => w.drawnTop(e, n), solid: (e, n, h) => w.solids.some((s) => h >= s.h0 && h <= s.h1 && insideSolid2d(s, e, n)) });

/** Nothing between a and b that hides what is behind it (lineOfSight's rule), past the first metre and the last half. */
function inSight(w: World, a: V3, b: V3, own?: V3): boolean {
  // The perch's own solid (a wheelhouse's roof, a canopy) is under the gull, not in the way.
  const solids = w.solids.filter((s) => s.sight !== false && !(own && own.h - 0.1 >= s.h0 && own.h - 0.1 <= s.h1 + 0.05 && insideSolid2d(s, own.e, own.n)));
  const d = Math.hypot(b.e - a.e, b.n - a.n, b.h - a.h);
  for (let i = 1; i < d / 0.2; i++) {
    const t = (i * 0.2) / d;
    if (t * d < 1 || (1 - t) * d < 0.5) continue;
    const q = v3(a.e + (b.e - a.e) * t, a.n + (b.n - a.n) * t, a.h + (b.h - a.h) * t);
    if (w.drawnTop(q.e, q.n) > q.h + 0.05) return false;
    if (solids.some((s) => q.h >= s.h0 && q.h <= s.h1 && insideSolid2d(s, q.e, q.n))) return false;
  }
  return true;
}

/** What each file's first sight is for: a point that must be in the picture and in plain view. */
const SUBJECTS: Record<string, [string, (m: Mission) => V3]> = {
  // The station roof (the first order) beyond the edge of the nest's roof (review 3, T-1).
  m1: ['the station roof', (m) => v3(-277, 372, m.world.cellTop(-277, 372) + 0.5)],
  // handoff: (parade2) File 2 starts on the station roof now, the parade in view: the stand, where the Marshal's men are.
  m2: ['the reviewing stand on the Embankment', (m) => v3(-280.3, 306, (m as Mission & { deckTop: number }).deckTop + 1.6)],
  // The near mud now (review 1210, S-8), not the far half.
  m3: ['the Boat Float’s mud at low water', (m) => v3(-315, 410, m.world.cellTop(-315, 410) + 0.1)],
  m4: ['S-197 alongside at Sandquay', (m) => v3(-222, 1165, m.world.waterLevel + 2.2)],
  m5: ['the floating bridge at her berth', (m) => {
    const f = m.props.find((p) => p.id === 'ferry')!.pos;
    return v3(f.e, f.n, f.h + 1.4);
  }],
  // (landmarks4, D85) The pontoon's roof: the queue is on the station's jetty now, and from the nest the station's
  // own roof stands between.
  m6: ['the ferry pontoon', (m) => v3(STATION_PIER.pontoon.centre[0], STATION_PIER.pontoon.centre[1], m.world.waterLevel + STATION_DECK_OVER_WATER + STATION_PIER.pontoon.roof + 0.4)],
  // Her foremast, over her bridge: the cruiser in the Range, to seaward of the Dorothy May.
  m7: ['the cruiser in the Range', (m) => (m as Mission7).at(0, -28, 34)],
};

describe('the first sight of every file (Mission.gateView)', () => {
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']) {
    it(`${id}: the gull in front, ${SUBJECTS[id]![0]} beyond it, from a place clear of the scenery`, () => {
      const m = file(id);
      const v = m.gateView;
      expect(v, `${id} has a gateView`).toBeDefined();
      const w = m.world;
      const cam = gateCamera(m.gull.pos, v!);
      const fov = v!.fov ?? 70;
      // Clear of the roofs and the solids, with half a metre to spare.
      expect(buried(w, cam.eye, 0.5)).toBe(false);
      // The gull: in the picture and in plain view.
      const gull = v3(m.gull.pos.e, m.gull.pos.n, m.gull.pos.h + 0.1);
      expect(inFrame(onScreen(cam.eye, cam.dir, gull, fov), 0.15)).toBe(true);
      expect(seen(w, cam.eye, gull, 0.3)).toBe(true);
      // What the file is about: in the picture, ahead, and nothing in the way.
      const s = SUBJECTS[id]![1](m);
      const at = onScreen(cam.eye, cam.dir, s, fov);
      expect(inFrame(at, 0.05), JSON.stringify(at)).toBe(true);
      // Neither is under the Ready slip, which covers the middle of the top of the screen (cameraFrame.ts SLIP; it was
      // the upper half before review 1210 made the slip short).
      const g = onScreen(cam.eye, cam.dir, gull, fov);
      expect(underSlip(at), `${id} subject ${JSON.stringify(at)}`).toBe(false);
      expect(underSlip(g)).toBe(false);
      // A gate held into the first second (GateView.hold) keeps the gull clear of the plates at the foot: above the
      // radio (its top at y −0.7 at 960×540, measured) and beside the prompt (|x| < 0.28) or above it (−0.52).
      if (v!.hold) expect(g.y > -0.62 && (Math.abs(g.x) > 0.3 || g.y > -0.45), `${id} gull ${JSON.stringify(g)}`).toBe(true);
      expect(at.ahead).toBeGreaterThan(10);
      expect(seen(w, cam.eye, s)).toBe(true);
    });
  }
});

describe('perches that look at their subject (Perch.look)', () => {
  // The perches the review named, and the like: each must have a look point.
  const MUST: Record<string, string[]> = {
    m1: ['gutter', 'chimney', 'lamp', 'station', 'dorothy:wheelhouse'],
    m2: ['station', 'pile', 'canopy'],
    m3: ['wall', 'steps', 'pontoon', 'roost'],
    m4: ['lamp', 'crates', 'bow', 'roof'],
    m5: ['steamer:box'],
    m6: ['window', 'voronova', 'pavilion:roof', 'pontoon', 'castle', 'petrox'],
    m7: ['dorothy:wheelhouse', 'lighter'],
  };
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']) {
    it(`${id}: every look point is in sight of its perch`, () => {
      const m = file(id);
      for (const pid of MUST[id]!) expect(m.perches.find((p) => p.id === pid)?.look, `${id} ${pid}`).toBeDefined();
      for (const p of m.perches) {
        if (!p.look) continue;
        // From a metre over the perch (the gull's head and the chase camera behind it), past the perch's own edge.
        const eye = v3(p.pos.e, p.pos.n, p.pos.h + 1);
        const d = Math.hypot(p.look.e - eye.e, p.look.n - eye.n, p.look.h - eye.h);
        expect(d, `${id} ${p.id}`).toBeLessThan(400);
        expect(Math.hypot(p.look.e - eye.e, p.look.n - eye.n), `${id} ${p.id} is not straight below`).toBeGreaterThan(0.5);
        expect(inSight(m.world, eye, p.look, p.pos), `${id} ${p.id} sees its subject`).toBe(true);
      }
    });
  }

  it('a gull that glides in turns to the subject once; the player’s look is its own after that', () => {
    const m = createMission('m1', realTown(), 1);
    m.start();
    const g = m.gull;
    const gutter = m.perches.find((p) => p.id === 'gutter')!;
    // Coming in from the north, looking south along the roofs.
    g.spawn(v3(gutter.pos.e, gutter.pos.n + 6, gutter.pos.h + 2), Math.PI, -0.3);
    g.setMode(Mode.Air);
    g.startSnap(gutter);
    const before = g.faced;
    let steps = 0;
    while (g.mode !== Mode.Ground && steps++ < 300) m.step(1 / 60, NO_CONTROLS);
    expect(g.isPerched()).toBe(true);
    expect(g.faced).toBe(before + 1);
    const look = gutter.look!;
    const eye = g.eye();
    const want = Math.atan2(look.e - eye.e, look.n - eye.n);
    expect(Math.abs(Math.atan2(Math.sin(g.yaw - want), Math.cos(g.yaw - want)))).toBeLessThan(0.02);
    expect(g.pitch).toBeGreaterThanOrEqual(FACE_PITCH.down - 1e-9);
    expect(g.pitch).toBeLessThan(0);
    // The player looks away: it stays where the player put it.
    g.look(1.2, 0.3);
    const yaw = g.yaw;
    for (let i = 0; i < 120; i++) m.step(1 / 60, NO_CONTROLS);
    expect(g.yaw).toBeCloseTo(yaw, 6);
    expect(g.faced).toBe(before + 1);
  });

  it('a perch with no subject leaves the view as it was', () => {
    const m = createMission('m1', realTown(), 1);
    m.start();
    const g = m.gull;
    const nest = m.perches.find((p) => p.id === 'nest')!;
    expect(nest.look).toBeUndefined();
    g.spawn(v3(nest.pos.e + 5, nest.pos.n, nest.pos.h + 2), -Math.PI / 2, -0.2);
    g.setMode(Mode.Air);
    g.startSnap(nest);
    for (let i = 0; i < 300 && g.mode !== Mode.Ground; i++) m.step(1 / 60, NO_CONTROLS);
    expect(g.isPerched()).toBe(true);
    expect(g.faced).toBe(0);
    expect(g.yaw).toBeCloseTo(-Math.PI / 2, 6);
  });
});

/** The chase camera's boom with nothing in the way: behind along the look, and up. */
const naive = (target: P3, look: P3, dist = 4.2): P3 => ({ e: target.e - look.e * dist, n: target.n - look.n * dist, h: target.h - look.h * dist + 0.45 + dist * 0.1 });
const lookOf = (yaw: number, pitch: number): P3 => dirOf(yaw, pitch);
/** Settle the rig on a still gull (a few frames, as the screen would draw them). */
function settle(rig: ChaseRig, target: P3, look: P3, probe?: CamProbe, frames = 90): { eye: P3; aimAhead: number } {
  let r = rig.update({ target, look, dist: 4.2, up: 0.87, dt: 1 / 60, snap: true, probe });
  for (let i = 0; i < frames; i++) r = rig.update({ target, look, dist: 4.2, up: 0.87, dt: 1 / 60, probe });
  return r;
}
/** Room for the camera: nothing of the grid within 0.4 m across. */
const roomy = (w: World, p: P3) => [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([de, dn]) => w.cellTop(p.e + de!, p.n + dn!) < p.h);

describe('the chase camera keeps the gull (chaseCam.ts)', () => {
  it('keeps up in a sharp climb and a dive: the gull holds its place in the frame', () => {
    const rig = new ChaseRig();
    const flat: CamProbe = { top: () => -100 };
    const look = lookOf(0, 0.35);
    let t = { e: 0, n: 0, h: 20 };
    rig.update({ target: t, look, dist: 4.2, up: 0.87, dt: 1 / 60, snap: true, probe: flat });
    const steady = naive(t, look);
    const offset0 = { e: steady.e - t.e, n: steady.n - t.n, h: steady.h - t.h };
    // Climbing at 8 m/s and 11 m/s forward, then diving at 12 m/s down: the camera rides with the gull.
    for (const vh of [8, -12]) {
      for (let i = 0; i < 90; i++) {
        t = { e: t.e, n: t.n + 11 / 60, h: t.h + vh / 60 };
        const r = rig.update({ target: t, look, dist: 4.2, up: 0.87, dt: 1 / 60, probe: flat });
        const off = { e: r.eye.e - t.e, n: r.eye.n - t.n, h: r.eye.h - t.h };
        expect(Math.hypot(off.e - offset0.e, off.n - offset0.n, off.h - offset0.h)).toBeLessThan(0.01);
      }
    }
    // (Before, the camera chased the gull's position at a rate of 14 a second: 8 m/s up left it 0.6 m low.)
  });

  it('still trails a turn of the view a little, as before', () => {
    const rig = new ChaseRig();
    const t = { e: 0, n: 0, h: 20 };
    const flat: CamProbe = { top: () => -100 };
    rig.update({ target: t, look: lookOf(0, 0), dist: 4.2, up: 0.87, dt: 1 / 60, snap: true, probe: flat });
    const r = rig.update({ target: t, look: lookOf(Math.PI / 2, 0), dist: 4.2, up: 0.87, dt: 1 / 60, probe: flat });
    const want = naive(t, lookOf(Math.PI / 2, 0));
    // A frame after a quarter turn it is on its way, not there.
    expect(Math.hypot(r.eye.e - want.e, r.eye.n - want.n)).toBeGreaterThan(1);
  });

  // A pole half a metre square, two metres behind a gull that looks north from (0, 0, 20): across the camera's line.
  const open: CamProbe = { top: () => -100 };
  const pole: CamProbe = { top: (e, n) => (Math.abs(e) <= 0.25 && n <= -1.75 && n >= -2.25 ? 100 : -100) };
  const moved = (a: P3, b: P3) => Math.hypot(a.e - b.e, a.n - b.n, a.h - b.h);

  it('does not flinch: something thin that crosses the line for a moment does not move the camera', () => {
    const rig = new ChaseRig();
    const target = { e: 0, n: 0, h: 20 };
    const look = lookOf(0, 0);
    const rest = settle(rig, target, look, open, 30).eye;
    // A tenth of a second behind a pole (a lamp post passed in a weave): the gull is hidden, the camera stays.
    for (let i = 0; i < 6; i++) expect(moved(rig.update({ target, look, dist: 4.2, up: 0.87, dt: 1 / 60, probe: pole }).eye, rest)).toBeLessThan(0.02);
    for (let i = 0; i < 6; i++) expect(moved(rig.update({ target, look, dist: 4.2, up: 0.87, dt: 1 / 60, probe: open }).eye, rest)).toBeLessThan(0.02);
    // (Before, it came in at once to 0.4 m from the gull, 3.9 m in a frame, and took a second to go out again.)
  });

  it('something thin that stays is cleared within a second, and never by a jump', () => {
    const rig = new ChaseRig();
    const target = { e: 0, n: 0, h: 20 };
    const look = lookOf(0, 0);
    let was = settle(rig, target, look, open, 30).eye;
    let most = 0;
    for (let i = 0; i < 60; i++) {
      const eye = rig.update({ target, look, dist: 4.2, up: 0.87, dt: 1 / 60, probe: pole }).eye;
      most = Math.max(most, moved(eye, was));
      was = eye;
    }
    expect(most).toBeLessThan(0.6);
    // The gull is in sight again, and the camera is not against the pole.
    expect(clearFraction(target, { e: was.e - target.e, n: was.n - target.n, h: was.h - target.h }, pole)).toBeGreaterThan(0.97);
    expect(moved(was, target)).toBeGreaterThan(1.5);
  });

  it('a wall is still cleared at once: the camera is never inside one', () => {
    const rig = new ChaseRig();
    const target = { e: 0, n: 0, h: 20 };
    const look = lookOf(0, 0);
    // Everything more than two metres behind the gull is a building.
    const wall: CamProbe = { top: (_e, n) => (n <= -2 ? 100 : -100) };
    settle(rig, target, look, open, 30);
    const eye = rig.update({ target, look, dist: 4.2, up: 0.87, dt: 1 / 60, probe: wall }).eye;
    expect(eye.n).toBeGreaterThan(-2);
  });

  it('weaving up the Embankment road at 4 m, past its poles and kiosks, the camera does not jump', () => {
    const w = realTown();
    const probe = probeOf(w);
    const rig = new ChaseRig();
    let was: P3 | undefined;
    let most = 0;
    for (let t = 0; t < 25; t += 1 / 60) {
      const s = (t * 11.5) / 290;
      const e = -285 - 5 * s;
      const n = 150 + 290 * s;
      const target = { e, n, h: Math.max(w.groundAt(e, n), w.waterLevel) + 4.3 };
      // The gull itself past something solid (the path is a straight line, not a flight): not the camera's affair.
      if ([[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].some(([de, dn]) => target.h < w.cellTop(e + de!, n + dn!) + 0.7)) {
        was = undefined;
        rig.update({ target, look: lookOf(0, -0.12), dist: 4.2, up: 0.87, dt: 1 / 60, snap: true });
        continue;
      }
      const r = rig.update({ target, look: lookOf(-0.017 + 0.5 * Math.sin(t * 1.6), -0.12), dist: 4.2, up: 0.87, dt: 1 / 60, snap: !was, probe });
      const off = { e: r.eye.e - e, n: r.eye.n - n, h: r.eye.h - target.h };
      if (was) most = Math.max(most, moved(off, was));
      was = off;
    }
    // (3.9 m in a frame before, behind a banner's pole at (−285, 225); a kiosk's wall still brings it in 1.5 m at once.)
    expect(most).toBeLessThan(2);
  });

  it('r1_07: low past the Custom House chimney, the chimney is not between the camera and the gull, nor against the lens', () => {
    const w = realTown();
    const probe = probeOf(w);
    const target = { e: -325, n: 62.5, h: 15.6 };
    const look = lookOf(0, -0.1);
    // As it was: the boom runs into the chimney.
    expect(clearFraction(target, { e: naive(target, look).e - target.e, n: naive(target, look).n - target.n, h: naive(target, look).h - target.h }, probe)).toBeLessThan(0.8);
    const { eye } = settle(new ChaseRig(), target, look, probe);
    expect(buried(w, eye, 0.1)).toBe(false);
    expect(seen(w, eye, target, 0.3)).toBe(true);
    expect(roomy(w, eye)).toBe(true);
    expect(Math.hypot(eye.e - target.e, eye.n - target.n, eye.h - target.h)).toBeGreaterThan(1);
  });

  it('r4_06: over the Higher Ferry slip at 18 m, the gull is in sight', () => {
    const w = realTown();
    const probe = probeOf(w);
    const e = -300;
    const n = 930;
    const yaw = Math.atan2(-180 - e, 1020 - n);
    const target = { e, n, h: Math.max(w.groundAt(e, n), w.waterLevel) + 18.3 };
    const { eye } = settle(new ChaseRig(), target, lookOf(yaw, -0.25), probe);
    expect(buried(w, eye, 0.1)).toBe(false);
    expect(seen(w, eye, target, 0.3)).toBe(true);
  });

  it('File 2, under the stand’s canopy by the lectern: the camera does not go up over the canopy, and sees the gull', () => {
    const m = createMission('m2', realTown(), 1) as Mission & { deckTop: number };
    const w = m.world;
    const probe = probeOf(w);
    // Hovering over the deck east of the lectern, under the canopy, looking west over it to the parade.
    const target = { e: -281.75 + 0.8, n: 306, h: m.deckTop + 2.3 };
    const look = lookOf(-Math.PI / 2, -0.2);
    // As it was: the camera stood over the canopy, and the canopy's roof hid the gull.
    expect(seen(w, naive(target, look), target, 0.3)).toBe(false);
    const { eye } = settle(new ChaseRig(), target, look, probe);
    expect(buried(w, eye, 0.05)).toBe(false);
    expect(seen(w, eye, target, 0.3)).toBe(true);
  });

  it('over the whole old town, at roof height and in every direction, it never loses the gull', () => {
    const w = realTown();
    const probe = probeOf(w);
    let tried = 0;
    const lost: string[] = [];
    for (let e = -420; e <= -240; e += 15) {
      for (let n = 20; n <= 460; n += 20) {
        const h = Math.max(w.cellTop(e, n), w.waterLevel) + 1.2;
        for (let k = 0; k < 4; k++) {
          const yaw = (k * Math.PI) / 2 + 0.3;
          const target = { e, n, h };
          const { eye } = settle(new ChaseRig(), target, lookOf(yaw, -0.15), probe, 30);
          tried++;
          if (buried(w, eye, 0.05) || !seen(w, eye, target, 0.3)) lost.push(`${e},${n} yaw ${yaw.toFixed(1)}`);
        }
      }
    }
    expect(tried).toBeGreaterThan(1000);
    expect(lost, lost.slice(0, 10).join('; ')).toEqual([]);
  });

  it('low in the old streets (Lower Street, Higher Street, Foss Street, Duke Street), it stands back from the gull', () => {
    // Review 3, T-4 found the camera 0.57 m behind the gull, its wing across half the picture: the gull had been put
    // inside the grid's buildings (tools/frontdoor2/column.ts). Wherever a gull can fly there, 0.5 m clear of the
    // scenery, the boom keeps three metres or more (tools/frontdoor2/streets.ts: nearest 3.1 m of 968 poses).
    const w = realTown();
    const probe = probeOf(w);
    const near: string[] = [];
    let tried = 0;
    for (const [e0, n0, h] of [[-346, 300, 6], [-371, 324, 7], [-383, 262, 8], [-450, 455, 8], [-392, 409, 8]] as const) {
      for (let de = -6; de <= 6; de += 3) {
        for (let dn = -6; dn <= 6; dn += 3) {
          const target = { e: e0 + de, n: n0 + dn, h: h + 0.3 };
          if (target.h < w.cellTop(target.e, target.n) + 0.5) continue;
          for (let k = 0; k < 4; k++) {
            const yaw = (k * Math.PI) / 2 + 0.4;
            const { eye } = settle(new ChaseRig(), target, lookOf(yaw, -0.12), probe, 60);
            tried++;
            if (moved(eye, target) < 3) near.push(`${target.e},${target.n} yaw ${yaw.toFixed(1)}: ${moved(eye, target).toFixed(2)} m`);
          }
        }
      }
    }
    expect(tried).toBeGreaterThan(150);
    expect(near, near.slice(0, 10).join('; ')).toEqual([]);
  });
});

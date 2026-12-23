/**
 * File 8's view at the archivist's table (review 8, Y-4; Mission.closeView, TABLE_VIEW in src/gull/game/m8.ts). The
 * gull stands at the file's spot with a wall behind her tail, and the chase camera had no room: it stood at the
 * table's edge and showed neither her nor the file. Held here, on the real town and without a renderer: the view comes
 * on where the prompt offers the file and nowhere else, stands in clear air inside the casemate, has the gull and the
 * file both well inside the picture with nothing of the room between the lens and either, and goes when the file is
 * taken or she walks away.
 */
import { describe, expect, it } from 'vitest';
import { ItemState } from '../../src/gull/game/items';
import { M8, M8_WATER, Mission8, TABLE_VIEW, m8Place } from '../../src/gull/game/m8';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';
import { ARCHIVE_PILE, PASSAGES, PASSAGE_ROOMS, passageAt, passageBoxes, passageUI } from '../../src/gull/game/passages';
import { ArchivePilot } from './m8pilot';
import { DT } from './pilot';
import { realTown } from './realtown';

const IN1 = [2.4, 4.1] as const;
const OUT1 = [2.4, 7.35] as const;
const IN2 = [5.6, 4.1] as const;
const OUT2 = [5.6, 7.35] as const;

function fresh(): { m: Mission8; p: ArchivePilot } {
  const m = new Mission8(realTown(M8_WATER), 1967).init();
  m.start();
  return { m, p: new ArchivePilot(m) };
}

type P3 = { e: number; n: number; h: number };

/** A point in the battery's own frame: along the face, inland, and height over datum. */
function ui(p: P3): { u: number; i: number; h: number } {
  const [u, i] = passageUI(p.e, p.n);
  return { u, i, h: p.h };
}

/** The angle off the camera's axis at which a point is seen, across and up (deg), for a camera at eye looking at `at`. */
function seenAt(eye: P3, at: P3, p: P3): { across: number; up: number } {
  const f = { e: at.e - eye.e, n: at.n - eye.n, h: at.h - eye.h };
  const fl = Math.hypot(f.e, f.n, f.h);
  f.e /= fl;
  f.n /= fl;
  f.h /= fl;
  // Right is level; up completes the frame.
  const rl = Math.hypot(f.e, f.n);
  const r = { e: f.n / rl, n: -f.e / rl, h: 0 };
  const up = { e: r.n * f.h - r.h * f.n, n: r.h * f.e - r.e * f.h, h: r.e * f.n - r.n * f.e };
  const d = { e: p.e - eye.e, n: p.n - eye.n, h: p.h - eye.h };
  const z = d.e * f.e + d.n * f.n + d.h * f.h;
  const x = d.e * r.e + d.n * r.n;
  const y = d.e * up.e + d.n * up.n + d.h * up.h;
  return { across: (Math.atan2(x, z) * 180) / Math.PI, up: (Math.atan2(y, z) * 180) / Math.PI };
}

describe('File 8: the view at his table (Y-4)', () => {
  it('is not held at the start, in the gun’s casemate or in the passage', () => {
    const { m, p } = fresh();
    expect(m.closeView()).toBeUndefined();
    expect(p.walkWay([IN1, OUT1, OUT2])).toBe(true);
    expect(m.closeView()).toBeUndefined();
  });

  it('comes on where the prompt offers the file, shows the gull and the file, and goes when she walks off or takes it', () => {
    const { m, p } = fresh();
    expect(p.walkWay([IN1, OUT1, OUT2, IN2])).toBe(true);
    // In at his doorway: the chase still.
    expect(m.closeView()).toBeUndefined();
    expect(p.walk(M8.fileSpot)).toBe(true);
    p.step();
    expect(m.findGrabbable()).toBe(m.dossier);
    const v = m.closeView();
    expect(v).toBeDefined();
    const eye = ui(v!.eye);
    const at = ui(v!.at);

    // The lens is in the middle casemate's own air: inside its walls by 0.3 m, under its vault, and in no piece of
    // its furniture, with 0.3 m to spare.
    const room = PASSAGE_ROOMS.find((r) => r.id === 'casemate-2')!;
    expect(m8Place(v!.eye.e, v!.eye.n, v!.eye.h)).toBe('casemate-2');
    expect(eye.u).toBeGreaterThan(room.u0 + 0.3);
    expect(eye.u).toBeLessThan(room.u1 - 0.3);
    expect(eye.i).toBeGreaterThan(room.i0 + 0.3);
    expect(eye.i).toBeLessThan(room.i1 - 0.3);
    expect(eye.h).toBeGreaterThan(PASSAGES.floor + 1);
    expect(eye.h).toBeLessThan(room.ceiling - 0.3);
    const { baked, plan } = passageBoxes();
    const boxes = [...baked, ...plan];
    const inBox = (q: { u: number; i: number; h: number }, pad: number, skip: (what: string) => boolean = () => false) =>
      boxes.find((b) => !skip(b.what) && q.u > b.u0 - pad && q.u < b.u1 + pad && q.i > b.i0 - pad && q.i < b.i1 + pad && q.h > b.h0 - pad && q.h < b.h1 + pad);
    expect(inBox(eye, 0.3)?.what).toBeUndefined();

    // The gull and the file's pile are both in the picture, well inside a 16:9 frame at the narrowest lens the game
    // uses on foot (50 degrees up and down), the gull lower and the file higher.
    const gull = { e: m.gull.pos.e, n: m.gull.pos.n, h: m.gull.pos.h + 0.15 };
    const file = { e: m.dossier.pos.e, n: m.dossier.pos.n, h: m.dossier.pos.h };
    const sg = seenAt(v!.eye, v!.at, gull);
    const sf = seenAt(v!.eye, v!.at, file);
    for (const s of [sg, sf]) {
      expect(Math.abs(s.up)).toBeLessThan(18);
      expect(Math.abs(s.across)).toBeLessThan(28);
    }
    expect(sf.up).toBeGreaterThan(sg.up);
    // And they are apart in it: she does not stand over the file.
    expect(Math.hypot(sf.across - sg.across, sf.up - sg.up)).toBeGreaterThan(12);

    // Nothing of the room is between the lens and either: every 5 cm of both lines is in clear air (the table under
    // the pile aside, for the file's line, in its last 0.3 m).
    for (const [to, name] of [
      [gull, 'the gull'],
      [file, 'the file'],
    ] as const) {
      const L = Math.hypot(to.e - v!.eye.e, to.n - v!.eye.n, to.h - v!.eye.h);
      for (let s = 0; s < L - 0.3; s += 0.05) {
        const k = s / L;
        const q = ui({ e: v!.eye.e + (to.e - v!.eye.e) * k, n: v!.eye.n + (to.n - v!.eye.n) * k, h: v!.eye.h + (to.h - v!.eye.h) * k });
        expect(inBox(q, 0)?.what, `${name}, ${s.toFixed(2)} m from the lens`).toBeUndefined();
      }
    }
    // The pile is where the view looks for it.
    expect(Math.hypot(at.u - ARCHIVE_PILE.u, at.i - ARCHIVE_PILE.i)).toBeLessThan(0.5);

    // It is the same view every step while she stands there (a held camera does not wander).
    for (let k = 0; k < 1 / DT; k++) p.step();
    expect(m.closeView()).toEqual(v);

    // Walked back to the doorway, it goes; and it is not held from the passage.
    expect(p.walkWay([IN2, OUT2])).toBe(true);
    expect(m.closeView()).toBeUndefined();

    // Back at the table, it is held again; with the file out of her reach on the floor of the room, it is not.
    expect(p.walkWay([IN2, M8.fileSpot])).toBe(true);
    p.step();
    expect(m.closeView()).toBeDefined();
    m.dossier.drop();
    p.step();
    expect(m.dossier.state).not.toBe(ItemState.Placed);
    expect(m.closeView()).toBeUndefined();
  });

  it('keeps off while she is in the air over the table, and its off distance is beyond the reach that turns it on', () => {
    const { m, p } = fresh();
    expect(p.walkWay([IN1, OUT1, OUT2, IN2, M8.fileSpot])).toBe(true);
    p.step();
    expect(m.closeView()).toBeDefined();
    const reach = Math.hypot(m.gull.pos.e - m.dossier.pos.e, m.gull.pos.n - m.dossier.pos.n);
    expect(TABLE_VIEW.off).toBeGreaterThan(reach + 0.5);
    // A hop: off while she is up, on again when she is down beside the file.
    for (let k = 0; k < 0.4 / DT; k++) p.step({ flap: true });
    if (m.gull.isAirborne()) expect(m.closeView()).toBeUndefined();
    for (let k = 0; k < 4 / DT && m.gull.isAirborne(); k++) p.step();
  });
});

describe('File 8: the view beside the gun while she waits (ninth, Z-7)', () => {
  it('is held while the screen says to wait, with the gull, the doorway and the man in it, and goes at "Go"', () => {
    const { m, p } = fresh();
    expect(m.closeView()).toBeUndefined();
    // Past the scout, back beside the gun, and the gun put out of true.
    expect(p.walkWay([IN1, OUT1, M8.scoutSpot])).toBe(true);
    p.wait(20, () => m.objectiveState('scout') === 'done' || m.atDesk());
    expect(p.walkWay([OUT1, IN1, [3.75, 3.95], M8.gunSpot])).toBe(true);
    p.wait(90, () => m.atDesk());
    expect(m.atGunSpot()).toBe(true);
    expect(m.closeView(), 'not before the gun is out').toBeUndefined();
    m.interact();
    p.step();
    expect(m.prompt()).toMatch(/^Wait\./);
    const v = m.closeView()!;
    expect(v).toBeDefined();

    // The lens: in the clear air of the gunport, nothing within 0.3 m of it, and 2 m clear before it.
    const eye = ui(v.eye);
    const { baked, plan } = passageBoxes();
    const boxes = [...baked, ...plan];
    const inBox = (q: { u: number; i: number; h: number }, pad: number) => boxes.find((b) => q.u > b.u0 - pad && q.u < b.u1 + pad && q.i > b.i0 - pad && q.i < b.i1 + pad && q.h > b.h0 - pad && q.h < b.h1 + pad);
    expect(inBox(eye, 0.3)?.what).toBeUndefined();
    const clear = (to: P3, upTo: number) => {
      const L = Math.hypot(to.e - v.eye.e, to.n - v.eye.n, to.h - v.eye.h);
      for (let s = 0; s < upTo; s += 0.05) {
        const k = s / L;
        const b = inBox(ui({ e: v.eye.e + (to.e - v.eye.e) * k, n: v.eye.n + (to.n - v.eye.n) * k, h: v.eye.h + (to.h - v.eye.h) * k }), 0);
        if (b) return `${b.what} at ${s.toFixed(2)} m`;
      }
      return 'clear';
    };
    expect(clear(v.at, 2)).toBe('clear');

    // The gull, the doorway and a man's head and chest in it are inside a 16:9 frame at 50 degrees, with a margin.
    const [de, dn] = passageAt(2.4, 4.4);
    const gull = { e: m.gull.pos.e, n: m.gull.pos.n, h: m.gull.pos.h + 0.15 };
    const door = (h: number) => ({ e: de, n: dn, h: PASSAGES.floor + h });
    for (const [q, name] of [
      [gull, 'the gull'],
      [door(1.1), 'a man’s chest in the doorway'],
      [door(1.65), 'his head'],
    ] as const) {
      const s = seenAt(v.eye, v.at, q);
      expect(Math.abs(s.up), name).toBeLessThan(21);
      expect(Math.abs(s.across), name).toBeLessThan(34);
      expect(clear(q, Math.hypot(q.e - v.eye.e, q.n - v.eye.n, q.h - v.eye.h) - 0.3), name).toBe('clear');
    }

    // Held through every "Wait", the pen's trip too, and given back at "Go": no wait is spent on the back of the gun.
    let held = 0;
    let waits = 0;
    let man = 0;
    for (let k = 0; k < 60 / DT && !/^Go/.test(m.prompt()); k++) {
      p.step();
      if (!/^Wait/.test(m.prompt())) continue;
      waits++;
      if (!m.closeView()) continue;
      held++;
      const a = m.archivist.pos;
      const s = seenAt(v.eye, v.at, { e: a.e, n: a.n, h: a.h + 1.4 });
      if (m8Place(a.e, a.n, a.h + 0.5) === 'casemate-1' && Math.abs(s.across) < 40 && Math.abs(s.up) < 25) man++;
    }
    expect(waits * DT).toBeGreaterThan(8);
    expect(held).toBe(waits);
    expect(man * DT, 'the man himself is on the screen as he comes in').toBeGreaterThan(1);
    expect(m.prompt()).toMatch(/^Go/);
    expect(m.closeView()).toBeUndefined();
  }, 120_000);

  it('the literal stranger, who shoves the gun from the doorway, has the view through every wait, and is in it', () => {
    const { m } = layFile('m8', { seed: REVIEW_SEEDS[0]! });
    const s = new Stranger(m);
    let waits = 0;
    let held = 0;
    let out = 0;
    s.each = () => {
      if (!/^Wait/.test(s.coach.prompt()?.text ?? '')) return;
      waits++;
      const v = m.closeView();
      if (!v) return;
      held++;
      const q = seenAt(v.eye, v.at, { e: m.gull.pos.e, n: m.gull.pos.n, h: m.gull.pos.h + 0.15 });
      if (Math.abs(q.across) > 34 || Math.abs(q.up) > 21) out++;
    };
    s.play(60);
    expect(waits / 60).toBeGreaterThan(20);
    expect(held / waits).toBeGreaterThan(0.98);
    expect(out).toBe(0);
  }, 300_000);
});

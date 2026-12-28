import * as THREE from 'three';
import { shaderArms } from '../../src/render/answers';
import { describe, expect, it } from 'vitest';
import { G, GAIT_FLOATS, LEG } from '../../src/render/gait';
import { carryInto, doingAt, handOf, IDLE, IDLE_FLOATS, idleExtra, idleInto, idlePose, packTurns, reachTo, SWAY, type IdleKind, type IdleWho } from '../../src/render/idle';
import { setFlagMotionReduced } from '../../src/render/flagMotion';
import { ACT as ACTS } from '../../src/render/people';
import { street } from './moverPlans';

/**
 * Agent standing (owner, December 2026: "I need people to be moving - at the moment they are like statues"): what
 * people do where they stand and sit (src/render/idle.ts).
 */
const KINDS: IdleKind[] = ['stand', 'queue', 'chat', 'hold', 'fish', 'lean', 'sit', 'lounge', 'chess', 'guard', 'watch'];
const ACT: Record<IdleKind, number> = { stand: 0, queue: 0, chat: 2, hold: 7, fish: 6, lean: 3, sit: 4, lounge: 5, chess: 4, guard: 0, watch: 18 };
const SEATED = new Set<IdleKind>(['sit', 'lounge', 'chess']);
const DT = 1 / 60;

function person(kind: IdleKind, i: number): IdleWho {
  const w: IdleWho = { key: (i * 2654435761 + 977) >>> 0, kind, act: ACT[kind], look: [0, 1, 2, 4][i % 4]!, child: i % 7 === 3 };
  if (kind === 'hold') w.prop = ['cup', 'cone', 'clipboard', 'permit', 'basket'][i % 5]!;
  if (kind === 'fish') w.prop = 'rod';
  if (kind === 'chat') Object.assign(w, { group: 4000 + Math.floor(i / 3), place: i % 3, toward: [0, 1, 2].map((j) => (j === i % 3 ? 0 : 0.5 * (j - (i % 3)))) });
  return w;
}
const crowd = KINDS.flatMap((k) => Array.from({ length: 12 }, (_, i) => person(k, i)));
const pose = () => new Float32Array(IDLE_FLOATS);

/** Where a standing pose has a foot's toe and ankle: ahead of where the figure stands, and up. (To the side a sole stays: the shader leans the legs from it.) */
function foot(p: Float32Array, hip: number): { toe: [number, number]; ankle: [number, number] } {
  const a = p[hip]!;
  const k = a + p[hip + 1]!;
  const f = k + p[hip + 2]!;
  // A positive turn swings a hanging limb forward.
  const [kx, ky] = [LEG.link * Math.sin(a), LEG.hip + p[G.rise]! - LEG.link * Math.cos(a)];
  const [ax, ay] = [kx + LEG.link * Math.sin(k), ky - LEG.link * Math.cos(k)];
  // The toe: ahead of the ankle by its length and down by the ankle's height, turned by the foot.
  return { ankle: [ax, ay], toe: [ax + LEG.toe * Math.cos(f) + LEG.ankle * Math.sin(f), ay + LEG.toe * Math.sin(f) - LEG.ankle * Math.cos(f)] };
}

describe('people where they stand', () => {
  it('are at the same thing at the same moment, whoever asks and in whatever order', () => {
    const a = pose();
    const b = pose();
    for (const w of crowd) {
      idlePose(w, 512.34, false, a);
      idlePose(crowd[5]!, 3, false, b);
      idlePose({ ...w }, 512.34, false, b);
      expect(b).toEqual(a);
      for (const x of a) expect(Number.isFinite(x)).toBe(true);
    }
  });

  it('do not move their feet: each toe stays where the plan put it, on the ground, and no knee bends backwards', () => {
    const p = pose();
    for (const w of crowd) {
      if (SEATED.has(w.kind)) continue;
      for (let t = 0; t < 120; t += 0.13) {
        idlePose(w, t, false, p);
        for (const hip of [G.hipR, G.hipL]) {
          const f = foot(p, hip);
          expect(Math.abs(f.toe[0] - LEG.toe), `${w.kind} toe ahead at ${t}`).toBeLessThan(0.02);
          expect(Math.abs(f.toe[1]), `${w.kind} toe up at ${t}`).toBeLessThan(0.02);
          expect(p[hip + 1]!).toBeLessThanOrEqual(0);
          expect(p[hip + 1]!).toBeGreaterThan(-1.3);
        }
      }
    }
  });

  it('never jump: every joint goes from frame to frame at a pace a body has', () => {
    const a = pose();
    const b = pose();
    // The most of any of them in one frame (rad, m), by which figure it is.
    let worst = 0;
    for (const w of crowd) {
      idlePose(w, 0, false, a);
      for (let i = 1; i < 60 * 90; i++) {
        idlePose(w, i * DT, false, b);
        for (let k = 0; k < IDLE_FLOATS; k++) {
          const d = Math.abs(b[k]! - a[k]!);
          // The forearms are turned while they hang straight, where a turn is only the sleeve's.
          const most = k === SWAY || k === G.rise ? 0.012 : k === IDLE.inR || k === IDLE.inL ? 0.4 : k < G.rise || (k > G.rise && k < G.amount) ? 0.2 : 0.17;
          if (d > most) throw new Error(`${w.kind} (${w.prop ?? ''}, look ${w.look}, child ${w.child}) figure ${k} goes ${d.toFixed(3)} in a frame at ${(i * DT).toFixed(2)} s, doing ${doingAt(w, i * DT).doing}`);
          if (k !== IDLE.inR && k !== IDLE.inL) worst = Math.max(worst, d);
        }
        a.set(b);
      }
    }
    expect(worst).toBeGreaterThan(0.01);
  });

  it('can be seen to move: a head goes 40 degrees each way, the weight goes over 9 cm and more, a hand half a metre', () => {
    const p = pose();
    const hand = [0, 0, 0];
    for (const kind of ['stand', 'queue', 'chat', 'guard'] as IdleKind[]) {
      const seen = { yaw: 0, sway: 0, hand: 0 };
      const all = crowd.filter((w) => w.kind === kind);
      for (const w of all) {
        const [lo, hi, at] = [[9, 9, 9], [-9, -9, -9], [0, 0, 0]];
        for (let t = 0; t < 90; t += 0.1) {
          idlePose(w, t, false, p);
          handOf(p[G.armR]!, p[G.elbR]!, p[IDLE.inR]!, hand);
          at[0] = p[IDLE.yaw]!;
          at[1] = p[SWAY]!;
          at[2] = hand[1]!;
          for (let k = 0; k < 3; k++) {
            lo[k] = Math.min(lo[k]!, at[k]!);
            hi[k] = Math.max(hi[k]!, at[k]!);
          }
        }
        seen.yaw += (hi[0]! - lo[0]!) / all.length;
        seen.sway += (hi[1]! - lo[1]!) / all.length;
        seen.hand += (hi[2]! - lo[2]!) / all.length;
      }
      expect(seen.yaw, kind).toBeGreaterThan(kind === 'chat' ? 0.7 : 1.4);
      expect(seen.sway, kind).toBeGreaterThan(0.09);
      expect(seen.hand, kind).toBeGreaterThan(0.3);
    }
  });

  it('are not in step: fifty of them begin what they do no more often together than by chance', () => {
    for (const kind of ['stand', 'queue', 'sit'] as IdleKind[]) {
      const fifty = Array.from({ length: 50 }, (_, i) => ({ ...person(kind, i * 5 + 1), child: false }));
      const half = 1200; // ten minutes, in half seconds
      const starts = new Float64Array(half);
      let n = 0;
      for (const w of fifty) {
        const seen = new Set<number>();
        for (let t = 0.25; t < half / 2; t += 0.5) {
          const s = doingAt(w, t);
          const at = Math.round(s.at * 1000);
          if (s.at < 0 || seen.has(at)) continue;
          seen.add(at);
          if (s.at < half / 2) {
            starts[Math.floor(s.at * 2)]!++;
            n++;
          }
        }
      }
      // By chance the count in a half second has a variance equal to its mean (Poisson); in step it is far over it.
      const mean = n / half;
      let v = 0;
      for (const c of starts) v += (c - mean) ** 2 / half;
      expect(mean).toBeGreaterThan(2);
      expect(v / mean, kind).toBeLessThan(1.3);
      expect(Math.max(...starts), kind).toBeLessThan(mean + 6 * Math.sqrt(mean));
    }
  });

  it('hold still under reduced motion, each as they naturally would and not all alike', () => {
    const a = pose();
    const b = pose();
    const kinds = new Set<string>();
    for (const w of crowd) {
      idlePose(w, 1, true, a);
      for (const t of [2.5, 77, 1234.5]) {
        idlePose(w, t, true, b);
        expect(b).toEqual(a);
      }
      if (w.kind === 'stand') kinds.add([...a].map((x) => x.toFixed(1)).join());
    }
    expect(kinds.size).toBeGreaterThan(9);
  });

  it('are left alone when they walk or answer the gull: with no weight nothing of the walk is changed', () => {
    const p = pose();
    idlePose(crowd[3]!, 41, false, p);
    const gait = Float32Array.from({ length: GAIT_FLOATS }, (_, i) => (i + 1) * 0.05);
    const was = gait.slice();
    idleInto(p, 0, 0, 1, gait, 0);
    expect(gait).toEqual(was);
    expect(idleExtra).toEqual({ yaw: 0, nod: 0, turns: 0, inL: 0, inR: 0 });
  });

  it('take turns in a talk: one at a time talks with a hand, the others look at them, and it goes round', () => {
    const three = [0, 1, 2].map((i) => ({ ...person('chat', i), look: 0, child: false }));
    const p = pose();
    const talked = new Set<number>();
    let one = 0;
    let n = 0;
    for (let t = 0; t < 300; t += 0.5) {
      const busy = three.filter((w) => {
        // Someone talking has the trunk to it (0.05 rad); a laugh has it back.
        idlePose(w, t, false, p);
        const talks = p[G.elbR]! > 0.85 && Math.abs(p[G.lean]! - 0.05) < 0.02;
        if (talks) talked.add(w.place!);
        return talks;
      });
      n++;
      if (busy.length === 1) one++;
    }
    expect(talked.size).toBe(3);
    expect(one / n).toBeGreaterThan(0.45);
  });
});

describe('a hand and what is in it', () => {
  it('comes to where it is put, and is found there', () => {
    const h = [0, 0, 0];
    for (const [x, y, z] of [[0.12, 1.6, -0.12], [0.2, 1.12, -0.25], [0, 1.0, -0.4], [0.03, 0.89, -0.05]] as const) {
      handOf(...reachTo(x, y, z), h);
      expect(Math.hypot(h[0]! - x, h[1]! - y, h[2]! - z)).toBeLessThan(0.005);
    }
    handOf(...reachTo(0.15, 0.92, 0.17, true), h);
    expect(h[2]).toBeGreaterThan(0.15);
  });

  it('packs both forearms’ turns in one number as the shader unpacks them', () => {
    for (const [l, r] of [[0.4, 1.2], [-1.1, 2.6], [2.5, -0.3], [0, 0.5]] as const) {
      const w = Math.fround(packTurns(l, r));
      expect(Math.floor(w) / 256 - 4).toBeCloseTo(l, 1);
      expect((w - Math.floor(w)) * 8.001 - 4).toBeCloseTo(r, 1);
    }
    expect(packTurns(0, 0)).toBe(0);
  });

  it('the cup goes to the mouth with the hand, tipped to the drinker, and is where the plan has it at no weight', () => {
    const w: IdleWho = { key: 5, kind: 'hold', act: 7, look: 4, child: false, prop: 'cup' };
    const p = pose();
    const c = new Float64Array(12);
    // A cup's middle and its brim's far edge in its holder's frame (src/render/period/crowdProps.ts).
    const go = (x: number, y: number, z: number) => [c[0]! * x + c[1]! * y + c[2]! * z + c[9]!, c[3]! * x + c[4]! * y + c[5]! * z + c[10]!, c[6]! * x + c[7]! * y + c[8]! * z + c[11]!];
    let high = 0;
    let away = 9;
    for (let t = 0; t < 120; t += 0.05) {
      idlePose(w, t, false, p);
      carryInto(p, 0, 1, 7, c);
      const at = go(0.19, 0.985, -0.46);
      if (at[1]! > high) {
        high = at[1]!;
        away = Math.hypot(at[0]!, at[2]! + 0.16);
        // Tipped towards the mouth: the top nearer the drinker (+z) than the foot.
        if (high > 1.4) expect(go(0.19, 1.035, -0.46)[2]! - at[2]!).toBeGreaterThan(0.01);
      }
    }
    expect(high).toBeGreaterThan(1.42);
    expect(high).toBeLessThan(1.62);
    expect(away).toBeLessThan(0.16);
    carryInto(p, 0, 0, 7, c);
    const at = go(0.19, 0.985, -0.46);
    for (const [k, v] of [0.19, 0.985, -0.46].entries()) expect(at[k]).toBeCloseTo(v, 6);
  });
});

describe('the street with it', () => {
  // The real town's street, everyone where the plan stands them, the camera over Royal Avenue Gardens.
  const stage = (detail: 'high' | 'low') => {
    const life = street(detail);
    const plan = life.peoplePlan();
    const nw = plan.walkers.length;
    const does = new Map<number, { act?: number; e?: number; phase?: number }>();
    life.peopleFrom((k) => {
      const d = does.get(k);
      if (k < nw) return d ? { e: d.e!, n: 455, h: 3, facing: 0, act: d.act, phase: 0 } : undefined;
      const x = plan.standing[k - nw]!;
      return x.occasion ? undefined : { e: x.e, n: x.n, h: x.h, facing: x.facing, act: d?.act, phase: d?.phase };
    });
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(-290, 9, -430);
    cam.lookAt(-300, 3, -465);
    cam.updateMatrixWorld();
    const gait = (k: number) => (life as unknown as { gaitBuf: Float32Array }).gaitBuf.subarray(k * GAIT_FLOATS, (k + 1) * GAIT_FLOATS);
    // Those near and before the camera, who are not the band.
    const near = plan.standing.flatMap((x, i) => (!x.occasion && x.h < 4 && x.n > 445 && x.n < 470 && Math.abs(x.e + 298) < 14 ? [nw + i] : []));
    return { life, plan, nw, does, cam, gait, near };
  };

  it('has everybody near the camera in a pose, on both presets, the same person at the same thing', () => {
    const [a, b] = [stage('high'), stage('low')];
    expect(a.near.length).toBeGreaterThan(15);
    for (const s of [a, b]) for (let i = 0; i < 20; i++) s.life.update(200 + i * DT, s.cam);
    let alike = 0;
    for (const k of a.near) {
      expect(a.gait(k)[G.amount], `person ${k}`).toBeGreaterThan(0.5);
      if (a.gait(k)[G.amount] === 1 && b.gait(k)[G.amount] === 1) {
        // (within the reach of both forms: the same to the few frames' age of a far one's)
        for (let j = 0; j < GAIT_FLOATS; j++) expect(b.gait(k)[j]!).toBeCloseTo(a.gait(k)[j]!, 5);
        alike++;
      }
    }
    expect(alike).toBeGreaterThan(5);
  });

  it('leaves somebody answering the gull as they were: gone in a quarter of a second, back without a jump', () => {
    const s = stage('high');
    const k = s.near.find((i) => s.plan.standing[i - s.nw]!.act === ACTS.idle || s.plan.standing[i - s.nw]!.act === ACTS.chat)!;
    let t = 300;
    const was = new Float32Array(GAIT_FLOATS);
    const step = (n: number, limit: number) => {
      for (let i = 0; i < n; i++) {
        t += DT;
        s.life.update(t, s.cam);
        const now = Float32Array.from(s.gait(k));
        // (manner) The arms as drawn: the shader adds an answer's to these.
        const act = s.does.get(k);
        if (act?.act === ACTS.point) now[G.armR]! += shaderArms(ACTS.point, act.phase ?? 0, t, 0)[0]!;
        for (let j = 0; j < GAIT_FLOATS; j++) expect(Math.abs(now[j]! - was[j]!), `figure ${j} at ${(t - 300).toFixed(2)} s`).toBeLessThan(limit);
        was.set(now);
      }
    };
    step(1, 9);
    step(60, 0.25);
    expect(was[G.amount]).toBe(1);
    s.does.set(k, { act: ACTS.point, phase: 0.5 });
    step(20, 0.35);
    // (manner) What is left is their own way of pointing (src/render/answers.ts), over the shader's.
    for (const j of [G.hipR, G.kneeR, G.hipL, G.kneeL, G.rise, G.roll]) expect(Math.abs(was[j]!)).toBeLessThan(1e-6);
    expect(was[G.armR]!).toBeGreaterThan(1.6);
    s.does.delete(k);
    step(60, 0.25);
    expect(was[G.amount]).toBe(1);
  });

  it('leaves a walker to the walk, and gives them something to do when they stop', () => {
    const s = stage('high');
    const life = s.life as unknown as { idleShown: number; idleW: Float32Array };
    const d = { act: ACTS.walk as number, e: -305 };
    s.does.set(0, d);
    let t = 400;
    for (let i = 0; i < 120; i++) {
      d.e += 1.3 * DT;
      s.life.update((t += DT), s.cam);
      expect(life.idleW[0]).toBe(0);
      // (manner) What is there is the walk's own: the pelvis over each foot in turn.
      expect(Math.abs(s.gait(0)[SWAY]!)).toBeLessThan(0.037);
    }
    d.act = ACTS.idle;
    for (let i = 0; i < 180; i++) s.life.update((t += DT), s.cam);
    expect(life.idleW[0]).toBe(1);
    expect(s.gait(0)[SWAY]).not.toBe(0);
    s.does.delete(0);
  });

  it('is still, all of it, under reduced motion', () => {
    const s = stage('high');
    setFlagMotionReduced(true);
    try {
      // (somebody further off is worked every fourth frame: four frames after the setting everyone has settled)
      for (let i = 0; i < 4; i++) s.life.update(500, s.cam);
      const was = s.near.map((k) => [...s.gait(k)].map((x) => x + 0));
      for (const t of [500.5, 503, 540]) {
        s.life.update(t, s.cam);
        s.near.forEach((k, i) => expect([...s.gait(k)].map((x) => x + 0)).toEqual(was[i]));
      }
      expect(new Set(was.map((x) => x.map((v) => v.toFixed(2)).join())).size).toBeGreaterThan(was.length * 0.9);
    } finally {
      setFlagMotionReduced(false);
    }
  });
});

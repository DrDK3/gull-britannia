/**
 * (the lead, O-82; owner, 22 Dec 2026: "Jet noise needs to be louder. The music from the bandstand is not loud enough
 * when you are next to it. Also, the band needs to be animated.") The band is seen to play: each of the five has his
 * hands on his instrument through the whole performance and moves by the tune's own beat
 * (src/render/period/bandPlay.ts), the instruments go with the hands (bandProps.ts), the feet stay on the floor, and
 * nobody moves under reduced motion or in the breath after the last chord. The band beside the bandstand is as loud
 * as a band (src/gull/app/sound/music/player.ts: FOLK_DB, FOLK_KNEE), and the jets come out as loud as they are asked
 * to be (src/gull/app/sound/fx/defs/machines.ts: `forward`).
 */
import { describe, expect, it } from 'vitest';
import { bakeAll } from '../../src/gull/app/sound/fx/bake';
import { FX } from '../../src/gull/app/sound/fx/index';
import { BAND_DUCK_DB, bandDuck } from '../../src/gull/app/sound/fx/mix';
import { bandShare, integrated, momentaryMax, samplePeak, truePeak } from '../../src/gull/app/sound/fx/loudness';
import { CUES } from '../../src/gull/app/sound/music/cues';
import { NoteCache, renderCue } from '../../src/gull/app/sound/music/mix';
import { FOLK_DB, FOLK_KNEE, kneeCurve } from '../../src/gull/app/sound/music/player';
import { FOLK, TRACKS, folkMoment, folkPlace } from '../../src/gull/app/sound/score';
import { G, GAIT_FLOATS, LEG } from '../../src/render/gait';
import { BANDSTAND } from '../../src/render/landmarks67/bandstand';
import { BAND, BANDSMEN, CONTRABASS, bandsmanAt, type Bandsman } from '../../src/render/period/band';
import { ACT_ARMS, BAND_STILL, FAN, bandGait, bandPose, handAt, reach, withBody, type BandMoment } from '../../src/render/period/bandPlay';
import { BandProps, instrumentAt } from '../../src/render/period/bandProps';
import { PERSON } from '../../src/render/people';

const man = (id: Bandsman['id']) => BANDSMEN.find((x) => x.id === id)!;
const SECONDS = TRACKS.folk!.seconds;
/** The whole performance, sixty times a second. */
const moments = (step = 1 / 60): { t: number; m: BandMoment }[] => {
  const out: { t: number; m: BandMoment }[] = [];
  for (let t = 0; t < SECONDS; t += step) out.push({ t, m: folkMoment(t) });
  return out;
};
const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
type V3 = [number, number, number];

describe('the tune’s clock, for those who are seen to play it', () => {
  const c = CUES.folk!;
  const all = c.bars * c.beatsPerBar;

  it('counts the beats of the performance from the clock the tune is played on', () => {
    // Where the player starts a bar (folkPlace), the band is on that bar's first beat.
    for (const t of [0.3, 7.7, 21.4, 40.2, 55.9, 70.1, 123.4, 1000.5]) {
      const p = folkPlace(t);
      const b = folkMoment(t + p.wait + 1e-6).beat;
      expect(((b - p.bar * c.beatsPerBar + all / 2) % all) - all / 2, `at ${t}`).toBeCloseTo(0, 3);
    }
    let last = -1;
    for (const { m } of moments(0.05)) {
      expect(m.beat).toBeGreaterThanOrEqual(last);
      expect(m.beat).toBeLessThan(all);
      last = m.beat;
    }
  });

  it('goes round four times, faster each time, plays to the last chord and rests', () => {
    const rate = (t: number) => (folkMoment(t + 0.5).beat - folkMoment(t).beat) / 0.5;
    const starts: number[] = [];
    let seen = -1;
    for (const { t, m } of moments(0.01)) {
      if (Math.floor(m.round) > seen && m.beat < FOLK.rounds.length * FOLK.tune * c.beatsPerBar) {
        starts.push(t);
        seen = Math.floor(m.round);
      }
    }
    expect(starts).toHaveLength(FOLK.rounds.length);
    FOLK.rounds.forEach((bpm, k) => expect(rate(starts[k]! + 1) * 60, `round ${k}`).toBeCloseTo(bpm, 0));
    const tune = FOLK.rounds.length * FOLK.tune * c.beatsPerBar;
    for (const { m } of moments(0.02)) {
      if (m.beat <= tune + 1) expect(m.playing, `beat ${m.beat}`).toBe(1);
      // The breath: nobody plays through the middle of it.
      if (m.beat > tune + 3.2 && m.beat < all - 1) expect(m.playing, `beat ${m.beat}`).toBe(0);
    }
    // They come to their instruments in the last beat, so the first note is not played from a standstill.
    expect(folkMoment(SECONDS - 0.02).playing).toBeGreaterThan(0.9);
  });
});

describe('the band is seen to play', () => {
  const all = moments();

  it('puts a hand where it is asked, and bends an elbow only forward', () => {
    for (const [up, ahead] of [[1.12, 0.27], [1.0, 0.34], [1.18, 0.29], [0.9, 0.1], [1.3, 0.3], [0.86, 0.1]] as const) {
      const r = reach(up, ahead);
      const h = handAt(1, r.arm, r.elbow);
      expect(h[0]).toBeCloseTo(PERSON.shoulderX, 6);
      expect(h[1], `${up}, ${ahead}`).toBeCloseTo(up, 4);
      expect(-h[2], `${up}, ${ahead}`).toBeCloseTo(ahead, 4);
      expect(r.elbow).toBeGreaterThanOrEqual(0);
    }
    // Out of reach: the arm at its full length towards the place.
    const far = reach(0.8, 0.9);
    const h = handAt(-1, far.arm, far.elbow);
    expect(Math.hypot(PERSON.shoulderY - h[1], h[2])).toBeGreaterThan(0.56);
    expect(Math.atan2(-h[2], PERSON.shoulderY - h[1])).toBeCloseTo(Math.atan2(0.9, PERSON.shoulderY - 0.8), 1);
  });

  it('keeps every hand on its instrument through the whole performance', () => {
    let bellows = 0;
    let plucked = Infinity;
    for (const { m } of all) {
      // The bayan: the right hand on its right end, the left hand with the left end as the bellows fan out.
      const by = bandPose('bayan', m);
      expect(dist(handAt(1, by.armR, by.elbR), [PERSON.shoulderX, 1.12, -0.27])).toBeLessThan(0.03);
      const end = instrumentAt(man('bayan'), by, [-0.2, 1.12, -0.25]);
      const left = withBody(handAt(-1, by.armL, by.elbL), by);
      bellows = Math.max(bellows, dist(end, left));
      // The balalaikas: the left hand on the neck, the right over the strings.
      for (const id of ['balalaika-1', 'balalaika-2'] as const) {
        const p = bandPose(id, m);
        const r = handAt(1, p.armR, p.elbR);
        const l = handAt(-1, p.armL, p.elbL);
        expect(Math.abs(r[1] - 1.0), id).toBeLessThan(0.06);
        expect(r[2], id).toBeCloseTo(-0.34, 3);
        expect(dist(l, [-PERSON.shoulderX, 1.18, -0.29]), id).toBeLessThan(0.02);
      }
      // The tambourine goes with the hand that holds it: its middle is always the same way off from the hand.
      const tb = bandPose('tambourine', m);
      const mid = instrumentAt(man('tambourine'), tb, [0.19, 1.13, -0.47]);
      const hand = withBody(handAt(1, tb.armR, tb.elbR), tb);
      expect(dist(mid, hand)).toBeCloseTo(dist([0.19, 1.13, -0.47], handAt(1, ACT_ARMS[man('tambourine').act]!.r, 0)), 2);
      // The contrabass stands on its spike: nothing of it moves.
      const cb = bandPose('contrabass', m);
      expect(instrumentAt(man('contrabass'), cb, [0.3, 0.2, -0.5])).toEqual([0.3, 0.2, -0.5]);
      // His hands are at it. The right comes down on the body's upper edge (the side between the neck's corner
      // and the corner to his right), inside the body's depth, and goes no lower than the edge; the left is on
      // the neck, above the body, at the neck's own depth.
      const C = CONTRABASS;
      const side = C.lean + Math.PI / 2 - Math.PI / 3;
      const edgeY = (x: number) => C.at[1] + (C.r / 2 - Math.cos(side) * (x - C.at[0])) / Math.sin(side);
      const r = withBody(handAt(1, cb.armR, cb.elbR), cb);
      const overEdge = r[1] - edgeY(r[0]);
      expect(overEdge).toBeGreaterThan(-0.05);
      expect(overEdge).toBeLessThan(0.1);
      expect(r[2]).toBeLessThan(C.at[2] + C.deep / 2);
      expect(r[2]).toBeGreaterThan(C.at[2] - C.deep / 2);
      const l = withBody(handAt(-1, cb.armL, cb.elbL), cb);
      const up = C.lean + Math.PI / 2;
      const along = (l[0] - C.at[0]) * Math.cos(up) + (l[1] - C.at[1]) * Math.sin(up);
      const off = Math.abs(-(l[0] - C.at[0]) * Math.sin(up) + (l[1] - C.at[1]) * Math.cos(up));
      expect(along).toBeGreaterThan(C.r * 0.88);
      expect(along).toBeLessThan(C.r * 0.88 + C.neck);
      expect(off).toBeLessThan(0.04);
      expect(Math.abs(l[2] - (C.at[2] - C.deep * 0.2))).toBeLessThan(0.05);
      plucked = Math.min(plucked, overEdge);
    }
    console.log(`the bayan's left end and the left hand: ${bellows.toFixed(3)} m apart at most`);
    // Off the beat the contrabass's right hand is down on the edge itself.
    console.log(`the contrabass's right hand over the body's edge: ${plucked.toFixed(3)} m at its lowest`);
    expect(Math.abs(plucked)).toBeLessThan(0.04);
    expect(bellows).toBeLessThan(0.07);
  });

  it('plays on the beat: the strokes, the pluck, the bellows and the tambourine', () => {
    const at = (beat: number, round = 1): BandMoment => ({ beat, round, playing: 1 });
    const handY = (id: Bandsman['id'], m: BandMoment) => {
      const p = bandPose(id, m);
      return handAt(1, p.armR, p.elbR)[1];
    };
    for (const k of [0, 1, 5, 17]) {
      // The first balalaika has the tune, in quavers: down on the beat and on the half beat, up between.
      expect(handY('balalaika-1', at(k))).toBeLessThan(handY('balalaika-1', at(k + 0.25)) - 0.08);
      expect(handY('balalaika-1', at(k + 0.5))).toBeLessThan(handY('balalaika-1', at(k + 0.25)) - 0.08);
      // The second has the chords: down on the beat, up on the half beat.
      expect(handY('balalaika-2', at(k))).toBeLessThan(handY('balalaika-2', at(k + 0.5)) - 0.08);
      // The tambourine comes down on the beat; the contrabass's hand is snatched back from the strings on it.
      expect(handY('tambourine', at(k))).toBeLessThan(handY('tambourine', at(k + 0.5)) - 0.12);
      expect(handY('contrabass', at(k))).toBeGreaterThan(handY('contrabass', at(k + 0.5)) + 0.03);
      // Everyone gives at the knees on the beat.
      for (const x of BANDSMEN) if (x.id !== 'contrabass') expect(bandPose(x.id, at(k)).dip, x.id).toBeGreaterThan(bandPose(x.id, at(k + 0.5)).dip + 0.008);
    }
    // The bellows: shut at the bar line, wide in the middle of the bar.
    expect(bandPose('bayan', at(4)).fan).toBeCloseTo(FAN.closed, 6);
    expect(bandPose('bayan', at(6)).fan).toBeCloseTo(FAN.open, 6);
    // The second balalaika only marks time the first time round.
    const swing = (round: number) => handY('balalaika-2', at(0.5, round)) - handY('balalaika-2', at(0, round));
    expect(swing(0.5)).toBeLessThan(swing(1) * 0.5);
    expect(swing(2.3)).toBeCloseTo(swing(1), 9);
    expect(swing(0)).toBeGreaterThan(0.02);
  });

  it('moves smoothly: no joint jumps from one frame to the next, through the stops and starts too', () => {
    let worst = 0;
    for (const x of BANDSMEN) {
      let was = bandPose(x.id, all[all.length - 1]!.m);
      for (const { m } of all) {
        const p = bandPose(x.id, m);
        for (const k of ['armR', 'armL', 'elbR', 'elbL', 'roll', 'lean', 'toe', 'fan', 'tip'] as const) worst = Math.max(worst, Math.abs(p[k] - was[k]));
        expect(Math.abs(p.dip - was.dip), x.id).toBeLessThan(0.01);
        was = p;
      }
    }
    console.log(`the largest turn of any joint in a sixtieth of a second: ${worst.toFixed(3)} rad`);
    expect(worst).toBeLessThan(0.25);
  });

  it('keeps every foot on the floor, and the players standing as they were set', () => {
    const out = new Float32Array(GAIT_FLOATS * 2);
    for (const x of BANDSMEN) {
      for (const { m } of all.filter((_, i) => i % 7 === 0)) {
        const p = bandPose(x.id, m);
        bandGait(p, x.act, out, GAIT_FLOATS);
        // Nothing written outside its own sixteen.
        expect(Array.from(out.subarray(0, GAIT_FLOATS)).every((v) => v === 0)).toBe(true);
        const g = (k: number) => out[GAIT_FLOATS + k]!;
        for (const [hip, knee, foot] of [[G.hipR, G.kneeR, G.footR], [G.hipL, G.kneeL, G.footL]] as const) {
          // The ankle where it stands: under the hip, at its own height (people.ts turns the thigh, then the shin).
          const y = LEG.hip + g(G.rise) - LEG.link * Math.cos(g(hip)) - LEG.link * Math.cos(g(hip) + g(knee));
          const z = -LEG.link * Math.sin(g(hip)) - LEG.link * Math.sin(g(hip) + g(knee));
          expect(y, x.id).toBeCloseTo(LEG.ankle, 5);
          expect(z, x.id).toBeCloseTo(0, 5);
          // The sole flat, but for a tapping toe, which only ever lifts (the heel is the pivot's other end).
          const sole = g(hip) + g(knee) + g(foot);
          expect(sole, x.id).toBeGreaterThanOrEqual(-1e-6);
          expect(LEG.heel * Math.sin(sole), x.id).toBeLessThan(0.025);
        }
        // Standing, not walking: what they do with their arms is theirs (people.ts adds the act's own).
        expect(g(G.amount)).toBe(0);
        expect(g(G.armR) + ACT_ARMS[x.act]!.r).toBeCloseTo(p.armR, 6);
        expect(g(G.armL) + ACT_ARMS[x.act]!.l).toBeCloseTo(p.armL, 6);
        expect(g(G.rise)).toBeLessThanOrEqual(0);
        expect(g(G.rise)).toBeGreaterThan(-0.05);
      }
    }
  });

  it('holds still in the breath after the last chord, and under reduced motion', () => {
    for (const x of BANDSMEN) {
      const still = bandPose(x.id, BAND_STILL);
      const rest = bandPose(x.id, { beat: 0.9, round: 0, playing: 0 });
      for (const beat of [0, 0.3, 1.5, 77.2]) {
        const p = bandPose(x.id, { beat, round: 2, playing: 0 });
        for (const k of Object.keys(rest) as (keyof typeof rest)[]) expect(p[k], `${x.id} ${k}`).toBeCloseTo(rest[k], 9);
      }
      expect(still.dip).toBe(0);
      expect(still.toe).toBe(0);
      expect(still.tip).toBeCloseTo(0, 9);
    }
    expect(bandPose('bayan', BAND_STILL).fan).toBeCloseTo(FAN.closed, 9);
  });
});

describe('the band’s instruments', () => {
  const seats = BANDSMEN.map((x) => ({ man: x, ...bandsmanAt(x), y: BAND.floor, scale: x.scale }));

  it('are one mesh that moves with the players, inside the rail and under the roof at every moment', () => {
    const rail = (BANDSTAND.radius - 0.25) * Math.cos(Math.PI / 8);
    for (const low of [false, true]) {
      const props = new BandProps(seats, undefined as never, low);
      expect(props.mesh.name).toBe('crowd-things');
      expect(props.vertices).toBeGreaterThan(500);
      expect(props.vertices).toBeLessThan(6000);
      const pos = props.mesh.geometry.getAttribute('position');
      const nor = props.mesh.geometry.getAttribute('normal');
      const sphere = props.mesh.geometry.boundingSphere!;
      const first = Float32Array.from(pos.array as Float32Array);
      let moved = 0;
      for (const beat of [0, 0.25, 0.5, 2, 2.5, 6.1, 33.3]) {
        props.pose({ beat, round: 2, playing: 1 });
        for (let i = 0; i < pos.count; i++) {
          const e = pos.getX(i);
          const y = pos.getY(i) - BAND.floor;
          const n = -pos.getZ(i);
          expect(Number.isFinite(e + y + n)).toBe(true);
          expect(Math.hypot(e - BAND.at[0], n - BAND.at[1])).toBeLessThan(rail - 0.1);
          expect(y).toBeGreaterThan(-0.02);
          expect(y).toBeLessThan(1.95);
          // Inside the sphere it is culled by, which is worked once.
          expect(Math.hypot(e - sphere.center.x, pos.getY(i) - sphere.center.y, pos.getZ(i) - sphere.center.z)).toBeLessThan(sphere.radius);
          expect(Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i))).toBeCloseTo(1, 2);
          moved = Math.max(moved, Math.hypot(e - first[i * 3]!, pos.getY(i) - first[i * 3 + 1]!, pos.getZ(i) - first[i * 3 + 2]!));
        }
      }
      if (!low) console.log(`${props.vertices} vertices worked a frame; the farthest any moves from where it was built: ${moved.toFixed(2)} m`);
      expect(moved).toBeGreaterThan(0.12);
      expect(moved).toBeLessThan(0.5);
    }
  });

  it('opens the bayan’s bellows at its left end and leaves its right end in the hand', () => {
    const shut = bandPose('bayan', { beat: 0, round: 1, playing: 1 });
    const open = bandPose('bayan', { beat: 2, round: 1, playing: 1 });
    const right = (p: typeof shut) => instrumentAt(man('bayan'), p, [0.2, 1.12, -0.25] as V3);
    const left = (p: typeof shut) => instrumentAt(man('bayan'), p, [-0.2, 1.12, -0.25] as V3);
    expect(dist(right(shut), right(open))).toBeLessThan(0.03);
    // The left end goes forward (towards -z), by about the fan's reach.
    expect(left(shut)[2] - left(open)[2]).toBeGreaterThan(0.14);
    // The straps' tops stay on the shoulders.
    const strap = (p: typeof shut) => instrumentAt(man('bayan'), p, [-0.14, 1.46, -0.02] as V3);
    expect(dist(strap(shut), strap(open))).toBeLessThan(0.03);
  });
});

describe('the band beside the bandstand is as loud as a band', () => {
  it('has a knee that leaves quiet samples alone and folds the peaks in', () => {
    const c = kneeCurve(FOLK_KNEE);
    const n = c.length;
    expect(n % 2).toBe(1);
    for (let i = 0; i < n; i++) {
      const x = (2 * i) / (n - 1) - 1;
      if (Math.abs(x) <= FOLK_KNEE) expect(c[i]!).toBeCloseTo(x, 6);
      expect(Math.abs(c[i]!)).toBeLessThan(2 * FOLK_KNEE);
      expect(c[n - 1 - i]!).toBeCloseTo(-c[i]!, 6);
      if (i) expect(c[i]!).toBeGreaterThanOrEqual(c[i - 1]!);
    }
  });

  it('has the world and the people step back behind it, by how present it is and no further', () => {
    expect(bandDuck(0)).toBe(1);
    expect(20 * Math.log10(bandDuck(1))).toBeCloseTo(BAND_DUCK_DB, 6);
    // Never more than asked, never a gain; less present, less stepped back.
    expect(bandDuck(7)).toBeCloseTo(bandDuck(1), 9);
    expect(bandDuck(-1)).toBe(1);
    for (let k = 1; k <= 20; k++) expect(bandDuck(k / 20)).toBeLessThan(bandDuck((k - 1) / 20));
    // A gentle step: the harbour is behind the band, not gone.
    expect(BAND_DUCK_DB).toBeLessThanOrEqual(-3);
    expect(BAND_DUCK_DB).toBeGreaterThanOrEqual(-6);
  });

  it('is 20 dB and more over what it was, over the park and under the limiter at the default volumes', () => {
    const SR = 48000;
    // Its third time round, as the game mixes it, through the knee.
    const st = renderCue(CUES.folk!, new NoteCache(SR, 64 << 20), { from: 16, count: 8 });
    const dry = [st.left, st.right];
    const knee = (x: number) => {
      const a = Math.abs(x);
      return a <= FOLK_KNEE ? x : Math.sign(x) * (FOLK_KNEE + FOLK_KNEE * Math.tanh((a - FOLK_KNEE) / FOLK_KNEE));
    };
    const kneed = dry.map((ch) => Float32Array.from(ch, knee));
    const own = integrated(dry, SR);
    const after = integrated(kneed, SR);
    // The default volumes (settings.ts): the music 0.6, the master 0.8; the chain's headroom and trim (synth.ts).
    const defaults = 20 * Math.log10(0.6 * 0.8) - 5 - 2.5;
    const heard = after + FOLK_DB + defaults;
    const was = own - 7 + 20 * Math.log10(0.75) + defaults;
    console.log(`the band's third time round: ${own.toFixed(1)} LUFS of its own, ${after.toFixed(1)} through the knee; true peak ${truePeak(dry).toFixed(1)} dBTP, ${truePeak(kneed).toFixed(1)} through it`);
    console.log(`beside the bandstand at the default volumes: ${heard.toFixed(1)} LUFS (it was ${was.toFixed(1)}); loudest 400 ms ${(momentaryMax(kneed, SR) + FOLK_DB + defaults).toFixed(1)}`);
    // The knee costs the loudness next to nothing and takes the peaks down.
    expect(own - after).toBeLessThan(1);
    expect(truePeak(dry) - truePeak(kneed)).toBeGreaterThan(3);
    expect(heard - was).toBeGreaterThan(20);
    // Over the park's ambience (about -25 to -35 LUFS) and under a jet's pass.
    expect(heard).toBeGreaterThan(-26);
    expect(heard).toBeLessThan(-19);
    // At the default volumes its peaks stay under the master limiter's threshold (-6 dBFS after 5 dB of headroom).
    expect(samplePeak(kneed) + FOLK_DB + 20 * Math.log10(0.6 * 0.8) - 5).toBeLessThan(-6);
  });
});

describe('the jets are as loud as they are asked to be', () => {
  it('reaches its level in every take, with the pass well over a helicopter’s wash', () => {
    const level = (name: string) => bakeAll(name, FX[name]!).map((t) => momentaryMax(t.chans, t.sr));
    for (const name of ['jet_approach', 'jet_pass', 'jet_away']) {
      const got = level(name);
      console.log(`${name}: asked ${FX[name]!.loud} LUFS, takes ${got.map((x) => x.toFixed(1)).join(', ')}`);
      for (const x of got) expect(x, name).toBeGreaterThan(FX[name]!.loud! - 3);
    }
    // The pass was at -24 (a few dozen samples of crackle set its peak, and a rumble nobody hears its level).
    expect(Math.min(...level('jet_pass'))).toBeGreaterThan(-12.5);
    expect(Math.min(...level('jet_pass'))).toBeGreaterThan(Math.max(...level('heli_wash')) + 2.5);
    expect(Math.min(...level('jet_pass'))).toBeGreaterThan(Math.max(...level('jet_approach')) + 2);
  });

  it('carries its level where a small speaker plays it, not under 100 Hz', () => {
    for (const name of ['jet_approach', 'jet_pass', 'jet_away']) {
      for (const t of bakeAll(name, FX[name]!)) expect(bandShare(t.chans[0]!, t.sr, 0, 100), name).toBeLessThan(0.12);
    }
  });
});

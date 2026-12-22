/**
 * The birds of a Devon June, each a model of its own call: where its pitch goes, what is in it besides the pitch, its
 * rhythm, and how one phrase differs from the next (docs/sound/effects.md says what each is after). The figures are
 * from memory of the birds and of their sonograms, not read off recordings. A take is a phrase, and takes differ in
 * what is sung, not only in pitch. All are heard from tens to hundreds of metres (the beds' `far`): the air's dulling
 * is the engine's, so a take keeps its top.
 */
import type { FxDef } from '../bake';
import { buf, filter, mixInto, soften, white, type Buf } from '../dsp';
import { between, near, pick, type Rng } from '../rng';
import { note } from '../song';
import { arc, ease, voice, type Formant } from '../voice';

type Pts = readonly (readonly [number, number])[];
const bent = (pts: Pts, k: number): Pts => pts.map(([x, f]) => [x, f * k] as const);

// ------------------------------------------------------------------ gardens and streets

/**
 * House sparrows in a gutter: "chirrup", "cheep", "chissick", each a tenth of a second or so, sliding up and down
 * between 2.5 and 6 kHz with a rough second harmonic. Two or three birds, no beat that lasts.
 */
function sparrow(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.8);
  const birds = 1 + Math.floor(r() * 3);
  for (let b = 0; b < birds; b++) {
    const p = between(r, 0.88, 1.12);
    const lvl = b ? between(r, 0.3, 0.7) : 1;
    const mine = Math.floor(r() * 4);
    let t = between(r, 0, 0.25) + b * between(r, 0.1, 0.6);
    const calls = 2 + Math.floor(r() * 4);
    for (let i = 0; i < calls && t < 2.5; i++) {
      const kind = r() < 0.65 ? mine : Math.floor(r() * 4);
      const j = p * between(r, 0.96, 1.04);
      if (kind === 0) {
        // "chirrup": two humps with a rattle between.
        note(out, sr, r, t, lvl, { dur: between(r, 0.06, 0.08), f: bent([[0, 3100], [0.45, 4900], [1, 3300]], j), h2: 0.25, breath: 0.12, a: 0.15 });
        note(out, sr, r, t + 0.075, lvl * 0.9, { dur: between(r, 0.07, 0.1), f: bent([[0, 2900], [0.35, 4200], [1, 2600]], j), h2: 0.3, breath: 0.12, trill: { hz: 60, depth: 0.05, am: 0.5 } });
      } else if (kind === 1) note(out, sr, r, t, lvl, { dur: between(r, 0.09, 0.14), f: bent([[0, 2700], [0.25, 4600], [0.7, 4100], [1, 2900]], j), h2: 0.3, breath: 0.1 });
      else if (kind === 2) {
        // "chissick": a sharp tick and a falling note.
        note(out, sr, r, t, lvl * 0.8, { dur: 0.03, f: bent([[0, 6200], [1, 4300]], j), h2: 0.1, breath: 0.4 });
        note(out, sr, r, t + 0.05, lvl, { dur: between(r, 0.08, 0.11), f: bent([[0, 5200], [1, 3000]], j), h2: 0.25, breath: 0.1 });
      } else note(out, sr, r, t, lvl, { dur: between(r, 0.05, 0.07), f: bent([[0, 5000], [0.5, 3400], [1, 4400]], j), h2: 0.2, breath: 0.2 });
      t += between(r, 0.24, 0.62);
    }
  }
  return out;
}

/**
 * A blackbird's phrase: four to seven slow fluted notes between 1.5 and 2.9 kHz, sliding into one another, and then,
 * thrown away, a high squeaky twitter. No two phrases alike, which is how it differs from a thrush.
 */
function blackbird(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.4);
  const scale = [1560, 1720, 1880, 2080, 2280, 2520, 2820].map((f) => f * near(r, 1, 0.03));
  let t = 0;
  let deg = 1 + Math.floor(r() * 4);
  const n = 3 + Math.floor(r() * 5);
  for (let i = 0; i < n && t < 2.3; i++) {
    const from = scale[deg]!;
    deg = Math.max(0, Math.min(6, deg + pick(r, [-3, -2, -1, 1, 2, 3])));
    const to = scale[deg]!;
    const dur = pick(r, [between(r, 0.09, 0.14), between(r, 0.16, 0.26), between(r, 0.26, 0.42)]);
    const shapeOf = r();
    const f: Pts = shapeOf < 0.4 ? [[0, from], [0.35, from * 1.01], [0.7, to], [1, to * 0.99]] : shapeOf < 0.7 ? [[0, to * 0.93], [0.25, to], [0.8, to], [1, to * 0.9]] : [[0, from], [0.5, (from + to) * 0.54], [1, to]];
    note(out, sr, r, t, between(r, 0.75, 1), { dur, f, h2: 0.035, h3: 0.015, breath: 0.03, a: 0.18, d: 0.3, trill: r() < 0.25 ? { hz: between(r, 18, 28), depth: 0.035 } : undefined });
    t += dur + (r() < 0.6 ? between(r, 0.01, 0.04) : between(r, 0.08, 0.16));
  }
  // The flourish: a squeaky scribble at the end of most.
  if (r() < 0.8) {
    t += 0.03;
    const m = 3 + Math.floor(r() * 6);
    for (let i = 0; i < m && t < 3.2; i++) {
      const c = between(r, 4200, 7200);
      const dur = between(r, 0.03, 0.09);
      note(out, sr, r, t, between(r, 0.12, 0.3), { dur, f: [[0, c], [0.5, c * between(r, 0.75, 1.25)], [1, c * between(r, 0.7, 1.1)]], h2: 0.05, breath: 0.12, trill: r() < 0.4 ? { hz: between(r, 50, 90), depth: 0.08, am: 0.5 } : undefined });
      t += dur + between(r, 0.005, 0.03);
    }
  }
  return out;
}

/**
 * A wood pigeon: "take TWO cows, Taffy": five hollow notes, the second and third long, the last two short, about
 * 500 Hz with the breath of a bottle blown across, in the same rhythm every time (a bout is three to five of them).
 */
function woodPigeon(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.6);
  const f0 = between(r, 455, 530);
  const slow = between(r, 0.94, 1.08);
  let t = 0;
  for (const [dur, gap, p, g] of [[0.2, 0.1, 0.96, 0.6], [0.5, 0.08, 1.04, 1], [0.44, 0.14, 1, 0.9], [0.18, 0.09, 1.02, 0.7], [0.3, 0, 0.95, 0.65]] as const) {
    const d = dur * slow * between(r, 0.95, 1.05);
    note(out, sr, r, t, g, { dur: d, f: bent([[0, 0.93], [0.3, 1.02], [0.7, 1], [1, 0.94]], f0 * p), h2: 0.12, h3: 0.05, breath: 0.12, a: 0.3, d: 0.4, trill: { hz: between(r, 22, 27), depth: 0.004, am: 0.18 } });
    t += d + gap * slow;
  }
  return out;
}

/** Swifts in a party over the roofs: each a thin tearing scream at 4 to 7 kHz, trilled a hundred and more to the second, all falling as they go by from one side to the other. */
function swifts(sr: number, r: Rng): [Buf, Buf] {
  const len = 3.2;
  const L = buf(sr, len);
  const R = buf(sr, len);
  const way = r() < 0.5 ? 1 : -1;
  const birds = 2 + Math.floor(r() * 5);
  for (let b = 0; b < birds; b++) {
    const one = buf(sr, len);
    const f = between(r, 4700, 6000);
    let t = between(r, 0, 0.7);
    const calls = 1 + Math.floor(r() * 3);
    for (let c = 0; c < calls && t < 2.4; c++) {
      const dur = between(r, 0.35, 0.95);
      // Doppler: at 20 m/s and more past the listener the pitch drops by a tenth as they pass.
      const at = (x: number) => 1.05 - 0.1 * ease(t + x * dur, 0.8, 2.2);
      note(one, sr, r, t, between(r, 0.5, 1), { dur, f: [[0, f * 0.88 * at(0)], [0.15, f * 1.06 * at(0.15)], [0.7, f * at(0.7)], [1, f * 0.84 * at(1)]], h2: 0.16, breath: 0.22, trill: { hz: between(r, 105, 150), depth: 0.05, am: 0.65 }, a: 0.2, d: 0.35 });
      t += dur + between(r, 0.1, 0.5);
    }
    const off = between(r, -0.25, 0.25);
    const near2 = between(r, 0.35, 1);
    for (let i = 0; i < one.length; i++) {
      const s = i / sr;
      const x = Math.max(-0.95, Math.min(0.95, way * (s - 1.5 + off * 2) * 0.7));
      const g = near2 / (1 + 0.9 * x * x * 2);
      L[i] = L[i]! + one[i]! * g * Math.sqrt(0.5 * (1 - x));
      R[i] = R[i]! + one[i]! * g * Math.sqrt(0.5 * (1 + x));
    }
  }
  return [L, R];
}

// ------------------------------------------------------------------ towers

/** A crow's kind of call: a harsh voice through a wide throat. */
function caw(sr: number, r: Rng, dur: number, f: (k: number) => number, formants: Formant[], rough: number, breath: number): Buf {
  return voice(sr, { dur, f0: f, amp: arc(0.1, 0.5), tilt: () => 5, formants: () => formants, breath: () => breath, jitter: 0.02, shimmer: 0.12, sub: () => rough }, r);
}

/** Jackdaws about a tower: "tchack", short, hard and high for a crow, falling from about 1,100 to 700 Hz; now and then a "kyaar". */
function jackdaw(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.9);
  let t = 0;
  let p = between(r, 0.88, 1.12);
  const n = 1 + Math.floor(r() * 4);
  for (let i = 0; i < n && t < 1.6; i++) {
    // A second bird answers.
    if (i && r() < 0.45) p = between(r, 0.86, 1.14);
    const long = r() < 0.15;
    const dur = long ? between(r, 0.24, 0.34) : between(r, 0.085, 0.13);
    const hi = between(r, 1020, 1180) * p;
    mixInto(out, caw(sr, r, dur, (k) => hi * (1 - (long ? 0.3 : 0.38) * k), [[1500 * p, 600, 1], [2700 * p, 800, 0.8], [4300, 1100, 0.35]], 0.15, 0.2), t * sr, between(r, 0.65, 1));
    // The hard edge at the front of it.
    note(out, sr, r, t, 0.05, { dur: 0.012, f: [[0, 5200], [1, 2600]], breath: 1.5 });
    t += dur + between(r, 0.12, 0.42);
  }
  return out;
}

/** Rooks over their trees: "kaah", low, flat and rough, a third of a second, singly or in twos and threes. */
function rook(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.2);
  const p = between(r, 0.88, 1.12);
  const n = 1 + Math.floor(r() * 3);
  let t = 0;
  for (let i = 0; i < n && t < 1.8; i++) {
    const dur = between(r, 0.28, 0.42);
    const f = between(r, 440, 540) * p;
    mixInto(out, caw(sr, r, dur, (k) => f * (1 + 0.06 * Math.sin(Math.PI * k) - 0.1 * k), [[1150 * p, 450, 1], [1900 * p, 600, 0.7], [3200, 900, 0.25]], 0.6, 0.35), t * sr, between(r, 0.7, 1));
    t += dur + between(r, 0.18, 0.4);
  }
  return out;
}

// ------------------------------------------------------------------ the wood

/** A chiffchaff saying its name: two notes, "chiff" and "chaff", three to the second, in no order, each a steep fall. */
function chiffchaff(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.4);
  const hi = between(r, 5000, 5500);
  const lo = between(r, 3950, 4400);
  const step = between(r, 0.33, 0.38);
  const n = 6 + Math.floor(r() * 4);
  let up = r() < 0.6;
  for (let i = 0; i < n; i++) {
    const f = up ? hi : lo;
    note(out, sr, r, i * step * between(r, 0.985, 1.015), between(r, 0.8, 1), { dur: between(r, 0.085, 0.11), f: [[0, f * 1.4], [0.35, f * 1.04], [1, f * 0.8]], h2: 0.05, breath: 0.06, a: 0.1, d: 0.5 });
    up = r() < 0.72 ? !up : up;
  }
  return out;
}

/** A great tit: "teacher, teacher", a high thin note and a lower full one, four to eight times over, like a small pump. Each bird has its own pair. */
function greatTit(sr: number, r: Rng): Buf {
  const out = buf(sr, 3.0);
  const lo = between(r, 3300, 3900);
  const hi = lo * between(r, 1.2, 1.5);
  const three = r() < 0.25;
  const a = between(r, 0.09, 0.13);
  const b = between(r, 0.14, 0.2);
  const n = 4 + Math.floor(r() * 5);
  let t = 0;
  for (let i = 0; i < n && t < 2.7; i++) {
    note(out, sr, r, t, 0.75, { dur: a, f: [[0, hi * 1.04], [1, hi * 0.97]], h2: 0.04, breath: 0.05 });
    t += a + 0.025;
    if (three) {
      note(out, sr, r, t, 0.6, { dur: a * 0.7, f: hi * 0.93, h2: 0.04, breath: 0.05 });
      t += a * 0.7 + 0.02;
    }
    note(out, sr, r, t, 1, { dur: b, f: [[0, lo * 1.03], [0.5, lo], [1, lo * 0.96]], h2: 0.06, breath: 0.05 });
    t += b + between(r, 0.035, 0.05);
  }
  return out;
}

/** A wren: far too much song for the bird: a run of quick high notes, a hard trill, another run and another trill, in four seconds. */
function wren(sr: number, r: Rng): Buf {
  const out = buf(sr, 4.6);
  let t = 0;
  const run = (n: number) => {
    let f = between(r, 4000, 6200);
    for (let i = 0; i < n; i++) {
      const dur = between(r, 0.035, 0.075);
      const to = Math.max(3400, Math.min(7600, f * between(r, 0.72, 1.35)));
      note(out, sr, r, t, between(r, 0.6, 1), { dur, f: [[0, f], [1, to]], h2: 0.05, breath: 0.06 });
      t += dur + between(r, 0.02, 0.05);
      f = to;
    }
  };
  const trill = (n: number) => {
    const f = between(r, 4300, 5600);
    const step = 1 / between(r, 17, 24);
    for (let i = 0; i < n; i++) {
      note(out, sr, r, t, 0.75 + 0.25 * (i / n), { dur: step * 0.7, f: [[0, f * 1.18], [1, f * 0.86]], h2: 0.08, breath: 0.08 });
      t += step;
    }
  };
  run(5 + Math.floor(r() * 5));
  trill(12 + Math.floor(r() * 9));
  run(4 + Math.floor(r() * 5));
  if (r() < 0.75) trill(8 + Math.floor(r() * 10));
  run(1 + Math.floor(r() * 3));
  return out;
}

/** A buzzard high up: one thin mewing "pee-yaah", up quickly and then falling for a second, a little torn at the edge. */
function buzzard(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.6);
  const p = between(r, 0.9, 1.1);
  const dur = between(r, 0.85, 1.3);
  const v = voice(
    sr,
    {
      dur,
      f0: (k) => p * (1750 + 1000 * ease(k, 0, 0.13) - 1050 * ease(k, 0.17, 1)),
      amp: (k) => ease(k, 0, 0.1) * (1 - ease(k, 0.35, 1) * 0.75) * (1 - ease(k, 0.9, 1)),
      tilt: () => 9,
      formants: () => [[2400 * p, 900, 1], [4700 * p, 1300, 0.5]],
      breath: () => 0.14,
      jitter: 0.012,
      shimmer: 0.1,
    },
    r,
  );
  return mixInto(out, v, 0, 1);
}

/**
 * A tawny owl: the cock's hoot, one long note, a wait, a short one swallowed and then the long shaken one; some takes
 * are the hen's sharp "kewick" instead.
 */
function owl(sr: number, r: Rng, take: number): Buf {
  const out = buf(sr, 5.6);
  if (take % 3 === 2) {
    const n = 1 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const f = between(r, 1000, 1200);
      const v = voice(sr, { dur: between(r, 0.28, 0.36), f0: (k) => f * (0.85 + 0.35 * ease(k, 0, 0.35) + 0.75 * ease(k, 0.45, 0.7) - 0.3 * ease(k, 0.75, 1)), amp: arc(0.15, 0.3), tilt: () => 8, formants: () => [[1600, 700, 1], [3000, 900, 0.5]], breath: () => 0.12, jitter: 0.01 }, r);
      mixInto(out, v, i * between(r, 0.7, 1.1) * sr, 1);
    }
    return out;
  }
  const f = between(r, 760, 860);
  const hoot = (at: number, dur: number, g: number, shake: number, pts: Pts) => note(out, sr, r, at, g, { dur, f: bent(pts, f), h2: 0.05, h3: 0.03, breath: 0.09, a: 0.2, d: 0.35, trill: shake ? { hz: between(r, 13, 16), depth: 0.012, am: shake } : undefined });
  hoot(0, between(r, 0.65, 0.85), 0.9, 0, [[0, 0.95], [0.2, 1.04], [1, 0.93]]);
  const t = between(r, 2.3, 3.1);
  hoot(t, 0.1, 0.35, 0, [[0, 0.93], [1, 0.95]]);
  hoot(t + between(r, 0.4, 0.6), between(r, 1.2, 1.5), 1, 0.7, [[0, 0.96], [0.15, 1.03], [0.6, 1.04], [1, 0.9]]);
  return out;
}

// ------------------------------------------------------------------ the fields

/**
 * A skylark: song without a stop, from up in the sun: short figures of two to nine quick notes, each repeated and
 * left for another, eight to fourteen notes a second between 2 and 6.5 kHz. A take is six seconds that begins and
 * ends in the middle, so that one follows another while the bird is up.
 */
function skylark(sr: number, r: Rng): Buf {
  const len = 6.2;
  const out = buf(sr, len);
  let t = 0;
  const rate = between(r, 0.92, 1.08);
  while (t < len - 0.25) {
    const reps = 2 + Math.floor(r() * 7);
    const parts = 1 + Math.floor(r() * 2);
    const cell = Array.from({ length: parts }, () => {
      const c = 2300 * Math.pow(2.6, r());
      const bend = pick(r, [0.72, 0.85, 1, 1.18, 1.38]);
      return { dur: between(r, 0.035, 0.1) * rate, a: c, m: c * between(r, 0.88, 1.18), b: c * bend, gap: between(r, 0.008, 0.03), g: between(r, 0.5, 1), buzz: r() < 0.25 };
    });
    for (let i = 0; i < reps && t < len - 0.15; i++) {
      for (const c of cell) {
        note(out, sr, r, t, c.g * (0.85 + 0.15 * r()), { dur: c.dur, f: [[0, c.a], [0.5, c.m], [1, c.b]], h2: 0.05, breath: 0.05, trill: c.buzz ? { hz: between(r, 70, 100), depth: 0.05, am: 0.5 } : undefined, a: 0.2, d: 0.3 });
        t += c.dur + c.gap;
      }
    }
    t += between(r, 0, 0.05);
  }
  // The bird turns and climbs: its level wanders, and the ends give way to the next take.
  const w = between(r, 0.25, 0.5);
  const w0 = r() * 6;
  for (let i = 0; i < out.length; i++) {
    const s = i / sr;
    out[i] = out[i]! * (0.72 + 0.28 * Math.sin(w0 + 2 * Math.PI * w * s)) * ease(s, 0, 0.25) * (1 - ease(s, len - 0.4, len));
  }
  return out;
}

// ------------------------------------------------------------------ the mud and the shore

/** A curlew: "cour-lee", a slurred whistle rising from 1.1 to 2.3 kHz, two or three times; or the bubbling song, slow whistles quickening into a rising trill. */
function curlew(sr: number, r: Rng, take: number): Buf {
  const out = buf(sr, 3.4);
  const p = between(r, 0.93, 1.07);
  if (take % 2 === 0) {
    let t = 0;
    const n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      t = note(out, sr, r, t, 0.7, { dur: between(r, 0.2, 0.28), f: bent([[0, 1150], [0.3, 1300], [1, 1330]], p), h2: 0.12, h3: 0.04, breath: 0.05 }) - 0.01;
      t = note(out, sr, r, t, 1, { dur: between(r, 0.3, 0.42), f: bent([[0, 1330], [0.45, 2150], [0.75, 2350], [1, 2050]], p), h2: 0.1, h3: 0.03, breath: 0.05, a: 0.1, d: 0.4 });
      t += between(r, 0.25, 0.5);
    }
    return out;
  }
  let t = 0;
  let step = between(r, 0.34, 0.42);
  let k = 0;
  while (t < 2.9) {
    const u = Math.min(1, t / 2.0);
    const f = (1050 + 850 * u - 250 * ease(t, 2.3, 2.9)) * p;
    note(out, sr, r, t, 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t / 2.9)), { dur: step * 0.85, f: [[0, f * 0.86], [0.55, f * 1.16], [1, f * 0.95]], h2: 0.14, h3: 0.04, breath: 0.05 });
    t += step;
    step = Math.max(0.085, step * 0.84);
    k++;
    if (k > 40) break;
  }
  return out;
}

/** Oystercatchers piping: "kleep", sharp and loud at 2.8 kHz; a party's piping runs together, faster and faster, and slackens. */
function oystercatcher(sr: number, r: Rng, take: number): Buf {
  const out = buf(sr, 3.2);
  const kleep = (t: number, g: number, p: number, dur: number) => note(out, sr, r, t, g, { dur, f: bent([[0, 2150], [0.25, 2950], [0.7, 2850], [1, 2300]], p), h2: 0.22, h3: 0.1, breath: 0.06, a: 0.15, d: 0.3 });
  if (take % 3 !== 0) {
    // One or two in flight.
    const n = 2 + Math.floor(r() * 5);
    const p = between(r, 0.93, 1.07);
    let t = 0;
    for (let i = 0; i < n && t < 2.9; i++) {
      kleep(t, between(r, 0.7, 1), p * between(r, 0.98, 1.02), between(r, 0.09, 0.15));
      t += r() < 0.3 ? between(r, 0.45, 0.7) : between(r, 0.2, 0.32);
    }
    return out;
  }
  const birds = 2 + Math.floor(r() * 3);
  for (let b = 0; b < birds; b++) {
    const p = between(r, 0.92, 1.08);
    let t = b * between(r, 0.08, 0.3);
    while (t < 2.9) {
      const u = Math.sin(Math.PI * Math.min(1, t / 2.9));
      const step = 0.26 - 0.17 * u;
      kleep(t, (0.35 + 0.65 * u) * (b ? 0.6 : 1), p * (0.97 + 0.06 * u), Math.min(0.12, step * 0.75));
      t += step * between(r, 0.92, 1.08);
    }
  }
  return out;
}

/** A redshank put up off the mud: "teu-hu-hu", three clear notes falling, the first the longest; sometimes a run of them. */
function redshank(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.8);
  const p = between(r, 0.94, 1.06);
  let t = 0;
  const sets = r() < 0.4 ? 2 : 1;
  for (let s = 0; s < sets; s++) {
    note(out, sr, r, t, 1, { dur: between(r, 0.16, 0.22), f: bent([[0, 2650], [0.2, 3250], [1, 2700]], p), h2: 0.08, breath: 0.05 });
    t += 0.24;
    const n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      note(out, sr, r, t, 0.75 - 0.1 * i, { dur: between(r, 0.07, 0.1), f: bent([[0, 2750], [0.3, 2850], [1, 2350]], p), h2: 0.08, breath: 0.05 });
      t += between(r, 0.12, 0.15);
    }
    t += between(r, 0.15, 0.3);
  }
  return out;
}

/** A heron getting up: "fraaank", a great harsh bark, all throat. */
function heron(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.4);
  const n = r() < 0.7 ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const f = between(r, 330, 420);
    mixInto(out, caw(sr, r, between(r, 0.32, 0.45), (k) => f * (1.1 - 0.2 * k), [[1000, 380, 1], [1800, 500, 0.8], [3000, 900, 0.35]], 0.8, 0.5), i * between(r, 0.6, 0.8) * sr, i ? 0.7 : 1);
  }
  return out;
}

/** Kittiwakes at a cliff: "kitti-wa-aake", two quick notes and a long nasal one that rises and falls; others under it. */
function kittiwake(sr: number, r: Rng): Buf {
  const out = buf(sr, 2.4);
  const birds = 1 + Math.floor(r() * 3);
  for (let b = 0; b < birds; b++) {
    const p = between(r, 0.92, 1.1);
    const g = b ? between(r, 0.3, 0.6) : 1;
    let t = b * between(r, 0.2, 0.6);
    const calls = 1 + Math.floor(r() * 2);
    for (let c = 0; c < calls && t < 1.6; c++) {
      const say = (dur: number, f: (k: number) => number, lvl: number) => {
        mixInto(out, voice(sr, { dur, f0: (k) => f(k) * p, amp: arc(0.12, 0.4), tilt: () => 6, formants: () => [[1700, 420, 1], [3100, 600, 0.7], [4800, 900, 0.25]], breath: () => 0.08, jitter: 0.008, shimmer: 0.06 }, r), t * sr, lvl * g);
        t += dur + 0.012;
      };
      say(0.07, (k) => 980 + 260 * k, 0.6);
      say(0.08, (k) => 1200 - 200 * k, 0.6);
      say(between(r, 0.36, 0.5), (k) => 900 + 420 * Math.sin(Math.PI * Math.min(1, k * 1.15)), 1);
      t += between(r, 0.1, 0.35);
    }
  }
  return out;
}

/** A common tern over the river: "kee-yaarr", harsh and dragged down; or a quick "kik-kik-kik". */
function tern(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.3);
  const p = between(r, 0.93, 1.07);
  if (r() < 0.65) {
    const d = between(r, 0.38, 0.55);
    mixInto(out, voice(sr, { dur: d, f0: (k) => p * (1900 + 500 * ease(k, 0, 0.18) - 800 * ease(k, 0.2, 1)), amp: arc(0.1, 0.4), tilt: () => 6, formants: () => [[3300, 1200, 1], [5600, 1500, 0.6]], breath: () => 0.2, jitter: 0.02, shimmer: 0.15, sub: (k) => 0.5 * ease(k, 0.2, 0.4) }, r), 0, 1);
  } else {
    const n = 2 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) note(out, sr, r, i * between(r, 0.14, 0.18), between(r, 0.6, 1), { dur: 0.06, f: bent([[0, 3300], [0.3, 4500], [1, 3300]], p), h2: 0.2, breath: 0.2 });
  }
  return out;
}

// ------------------------------------------------------------------ beasts

/** A sheep across a field: a voiced buzz through a throat, shaken seven or eight times a second. A ewe is low; June's lamb is high and short. */
function sheep(sr: number, r: Rng): Buf {
  const lamb = r() < 0.4;
  const out = buf(sr, 1.5);
  const f = lamb ? between(r, 330, 430) : between(r, 170, 230);
  const dur = lamb ? between(r, 0.45, 0.7) : between(r, 0.75, 1.25);
  const shake = between(r, 6.5, 9);
  const k0 = lamb ? 1.35 : 1;
  const v = voice(
    sr,
    {
      dur,
      f0: (k) => f * (1 + 0.1 * ease(k, 0, 0.15) - 0.18 * ease(k, 0.4, 1)) * (1 + 0.03 * Math.sin(2 * Math.PI * shake * k * dur)),
      amp: (k) => ease(k, 0, 0.12) * (1 - ease(k, 0.65, 1)) * (0.62 + 0.38 * Math.sin(2 * Math.PI * shake * k * dur)),
      tilt: () => 6,
      formants: (k) => [[(430 + 330 * ease(k, 0, 0.18)) * k0, 130, 1], [1650 * k0, 220, 0.6], [2700 * k0, 300, 0.4]],
      breath: () => 0.12,
      jitter: 0.02,
      shimmer: 0.1,
    },
    r,
  );
  return mixInto(out, v, 0, 1);
}

/** A cow, farther: two seconds, the mouth shut and then opening on a rising note that breaks and falls. */
function cow(sr: number, r: Rng): Buf {
  const dur = between(r, 1.5, 2.3);
  const f = between(r, 92, 125);
  const top = between(r, 1.35, 1.8);
  const v = voice(
    sr,
    {
      dur,
      f0: (k) => f * (1 + (top - 1) * ease(k, 0.15, 0.55) - (top - 0.9) * ease(k, 0.72, 1)),
      amp: (k) => ease(k, 0, 0.2) * (0.5 + 0.5 * ease(k, 0.2, 0.5)) * (1 - ease(k, 0.75, 1)),
      tilt: (k) => 11 - 3 * ease(k, 0.2, 0.5),
      formants: (k): Formant[] => {
        const o = ease(k, 0.2, 0.5) * (1 - 0.5 * ease(k, 0.8, 1));
        return [[250 + 350 * o, 90, 1], [750 + 350 * o, 140, 0.25 + 0.4 * o], [2300, 300, 0.12 * o]];
      },
      breath: () => 0.06,
      jitter: 0.012,
      shimmer: 0.06,
      sub: (k) => 0.25 * ease(k, 0.5, 0.6) * (1 - ease(k, 0.75, 0.85)),
    },
    r,
  );
  return mixInto(buf(sr, 2.4), v, 0, 1);
}

/** Pigeons going up out of a tree: the clatter of wings, quickly away. */
function clatter(sr: number, r: Rng): Buf {
  const out = buf(sr, 1.5);
  let t = 0;
  const n = 6 + Math.floor(r() * 6);
  for (let i = 0; i < n; i++) {
    const c = white(Math.ceil(0.035 * sr), r);
    filter(c, sr, 'bp', between(r, 1100, 2100), 1.1);
    for (let j = 0; j < c.length; j++) c[j] = c[j]! * Math.exp(-j / (0.008 * sr)) * Math.min(1, j / (0.001 * sr));
    mixInto(out, c, t * sr, (1 - 0.75 * (i / n)) * between(r, 0.7, 1));
    t += between(r, 0.085, 0.115);
  }
  return soften(out, sr, 7000);
}

const song = (len: number, takes: number, loud: number, make: FxDef['make'], sr = 32000, rate = 0.03): FxDef => ({ sr, len, takes, loud, spread: { rate, gain: 2.5 }, make });

export const BIRD_FX: Record<string, FxDef> = {
  sparrow: song(2.8, 10, -26, sparrow),
  blackbird: song(3.4, 12, -26, blackbird),
  wood_pigeon: song(2.6, 8, -27, woodPigeon, 16000, 0.02),
  swifts: { sr: 32000, len: 3.2, takes: 6, stereo: true, loud: -27, spread: { rate: 0.04, gain: 2.5 }, make: swifts },
  jackdaw: song(1.9, 10, -25, jackdaw, 24000, 0.04),
  rook: song(2.2, 8, -26, rook, 24000, 0.05),
  chiffchaff: song(3.4, 8, -28, chiffchaff),
  great_tit: song(3.0, 8, -27, greatTit),
  wren: song(4.6, 8, -27, wren),
  buzzard: song(1.6, 6, -28, buzzard, 24000, 0.05),
  owl: song(5.6, 6, -27, owl, 16000, 0.03),
  skylark: song(6.2, 8, -29, skylark, 24000, 0.02),
  curlew: song(3.4, 8, -26, curlew, 16000, 0.03),
  oystercatcher: song(3.2, 9, -26, oystercatcher, 24000, 0.03),
  redshank: song(1.8, 8, -26, redshank, 24000, 0.03),
  heron: song(1.4, 4, -26, heron, 24000, 0.05),
  kittiwake: song(2.4, 8, -26, kittiwake, 24000, 0.04),
  tern: song(1.3, 8, -26, tern, 32000, 0.04),
  sheep: song(1.5, 10, -27, sheep, 16000, 0.05),
  cow: song(2.4, 5, -28, cow, 11025, 0.05),
  clatter: song(1.5, 5, -28, clatter, 24000, 0.05),
};

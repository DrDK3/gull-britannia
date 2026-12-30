/**
 * (earshot) The places' own sounds (src/gull/game/tellers.ts) over the beds of the places they are in, worked out on
 * the tests' real town: each at half its reach from where a gull comes at it, and St Saviour's clock over the roofs.
 * Or a walk written out for the sound board to render with the game's own engine (stage/bench.ts placeWalk).
 *
 *   node tools/foley/vrun.mjs tools/foley/places.ts levels
 *   node tools/foley/vrun.mjs tools/foley/places.ts half <out.json>
 *   node tools/foley/vrun.mjs tools/foley/places.ts walk <out.json>
 *
 * (lead, B-37) Through `vrun.mjs`, not `npx tsx`: the tests' real town reads `import.meta.env`, which only Vite gives.
 */
import { writeFileSync } from 'node:fs';
import { FX } from '../../src/gull/app/sound/fx/index';
import { fallOff } from '../../src/gull/app/sound/fx/mix';
import { reckonBed } from '../../src/gull/app/sound/fx/reckon';
import { LOOPS, RECIPES } from '../../src/gull/app/sound/recipes';
import { detour, lossOf } from '../../src/gull/app/sound/stage/between';
import { COVE } from '../../src/gull/game/cove';
import { roomOf } from '../../src/gull/app/sound/stage/place';
import type { PlaceWalk } from '../../src/gull/app/sound/stage/walk';
import { airCutoff, bedsFor, SoundWatch, type SceneState } from '../../src/gull/game/soundscape';
import { BUGLE, BUGLE_DB, CLICK_DB, RAMP_DB, CASTLE_FLAG, CLICK_REACH, CLOCK, HILL, SLIP, TELLERS } from '../../src/gull/game/tellers';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { listenAt } from '../../tests/gull/soundPlaces';
import { woodsLand } from '../../tests/gull/woodsCover';

const db = (x: number) => 20 * Math.log10(x);
const top = (w: { drawnTop(e: number, n: number): number }) => (e: number, n: number) => w.drawnTop(e, n);

function settled(p: V3, level = 2, windKn = 9): { scene: SceneState; bed: number } {
  const m = listenAt(level, 'free', windKn);
  const world = m.world as World;
  m.gull.pos = p;
  m.gull.mode = 1;
  const w = new SoundWatch();
  const behind = (from: V3, ear: V3) => lossOf(detour(top(world), ear, from)).db;
  let scene = w.step(m, 0.1, woodsLand, behind).scene;
  for (let i = 0; i < 40; i++) scene = w.step(m, 0.25, woodsLand, behind).scene;
  let power = 0;
  for (const b of bedsFor(scene)) {
    const d = b.at ? Math.hypot(b.at.e - p.e, b.at.n - p.n, b.at.h - p.h) : 0;
    power += 10 ** ((reckonBed(b.name, b.tone ?? 0) + db(b.gain * (b.at ? fallOff(d, LOOPS[b.name]!.ref ?? 20) : 1))) / 10);
  }
  // Both ears' power, as a loudness meter adds them.
  return { scene, bed: 10 * Math.log10(power) + 3 };
}

/** A sound's level at an ear (dB), and what stands between. */
function at(name: string, from: V3, ear: V3, gain: number, level = 2): { db: number; loss: number } {
  const d = Math.hypot(from.e - ear.e, from.n - ear.n, from.h - ear.h);
  const loss = lossOf(detour(top(listenAt(level).world as World), ear, from)).db;
  return { db: FX[name]!.loud + gain + db(fallOff(d, RECIPES[name]!.ref!)) + loss, loss };
}

interface Row {
  id: string;
  sound: string;
  at: V3;
  reach: number;
  db: number;
}
function all(): Row[] {
  const w = listenAt(2).world as World;
  const rows: Row[] = TELLERS.filter((x) => !/^port-[1-4]/.test(x.id)).map((x) => {
    const p = typeof x.at === 'function' ? (x.id === 'ticket' ? v3(-296, 44, 3) : x.id === 'crease' ? v3(COVE.yard[0], COVE.yard[1], 4.6) : v3(...CASTLE_FLAG)) : v3(x.at[0], x.at[1], Math.max(2, w.groundAt(x.at[0], x.at[1])) + x.at[2]);
    return { id: x.id, sound: x.sound, at: p, reach: x.reach, db: x.db };
  });
  const cove = v3(COVE.board[0], COVE.board[1], 4.3);
  const slip = v3(SLIP.at[0], SLIP.at[1], 2.8);
  rows.push({ id: 'click', sound: 'draughtsman', at: cove, reach: CLICK_REACH, db: CLICK_DB }, { id: 'ramp', sound: 'ramp', at: slip, reach: SLIP.ramp, db: RAMP_DB }, { id: 'lip', sound: 'ferry_lip', at: slip, reach: SLIP.lip, db: 0 });
  rows.push({ id: 'hill', sound: 'change_down', at: v3(HILL.at[0], HILL.at[1], w.groundAt(HILL.at[0], HILL.at[1]) + 0.8), reach: HILL.reach, db: 0 });
  rows.push({ id: 'bugle', sound: 'bugle_far', at: v3(BUGLE.at[0], BUGLE.at[1], w.groundAt(BUGLE.at[0], BUGLE.at[1]) + BUGLE.at[2]), reach: BUGLE.reach, db: BUGLE_DB });
  return rows;
}

function levels(): void {
  const w = listenAt(2).world as World;
  const rows = all();
  console.log('id            sound              reach   open  [least..most] dB over the bed at half its reach (open: no wall between; n of 12 bearings)');
  for (const r of rows) {
    const got: { over: number; loss: number }[] = [];
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      const [e, n] = [r.at.e + (r.reach / 2) * Math.sin(a), r.at.n + (r.reach / 2) * Math.cos(a)];
      const ear = v3(e, n, Math.max(2, w.drawnTop(e, n)) + 3);
      if (ear.h > r.at.h + 0.5 * r.reach) continue;
      const s = at(r.sound, r.at, ear, r.db);
      got.push({ over: s.db - settled(ear).bed, loss: s.loss });
    }
    const open = got.filter((g) => g.loss > -3).map((g) => g.over);
    const all = got.map((g) => g.over);
    const mean = (l: number[]) => (l.length ? (l.reduce((x, y) => x + y, 0) / l.length).toFixed(1) : '-');
    console.log(`${r.id.padEnd(13)} ${r.sound.padEnd(18)} ${String(r.reach).padStart(4)}  ${mean(open).padStart(6)}  [${Math.min(...all).toFixed(1)}..${Math.max(...all).toFixed(1)}]  ${open.length} of ${all.length}`);
  }
  for (const name of ['clock_quarter', 'clock_hour']) for (const d of [50, 150, 250, 380]) {
    const over: number[] = [];
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      const [e, n] = [CLOCK.at[0] + d * Math.sin(a), CLOCK.at[1] + d * Math.cos(a)];
      const ear = v3(e, n, Math.max(2, w.drawnTop(e, n)) + 6);
      if (ear.h > 60) continue;
      const k2 = Math.max(0, Math.min(1, (d / CLOCK.reach - 0.6) / 0.4));
      over.push(at(name, v3(CLOCK.at[0], CLOCK.at[1], CLOCK.h), ear, db(1 - k2 * k2 * (3 - 2 * k2))).db - settled(ear).bed);
    }
    console.log(`${name} at ${d} m: ${(over.reduce((x, y) => x + y, 0) / over.length).toFixed(1)} dB over the bed [${Math.min(...over).toFixed(1)}..${Math.max(...over).toFixed(1)}], 6 m over the roofs, ${over.length} bearings`);
  }
}

/** Each at half its reach where the least stands between, and the clock at 50, 150 and 250 m: written out as a walk of one frame a place, for the engine's own measure (bench.ts placeTable). */
function half(): PlaceWalk {
  const w = listenAt(2).world as World;
  const top3 = { e0: -900, n0: -1150, w: 700, h: 760, cell: 3, v: [] as number[] };
  for (let j = 0; j < top3.h; j++) for (let i = 0; i < top3.w; i++) top3.v.push(Math.round(10 * w.drawnTop(top3.e0 + 3 * i + 1.5, top3.n0 + 3 * j + 1.5)) / 10);
  const out: PlaceWalk = { secs: 0, from: 0, top: top3, frames: [], shots: [], places: [], log: [] };
  const bell = v3(CLOCK.at[0], CLOCK.at[1], CLOCK.h);
  const spots = all().map((r) => ({ ...r, d: r.reach / 2, up: 3 }));
  for (const d of [50, 150, 250]) for (const sound of ['clock_quarter', 'clock_hour']) spots.push({ id: `${sound} at ${d} m`, sound, at: bell, reach: CLOCK.reach, db: d > 240 ? -0.02 : 0, d, up: 6 });
  for (const r of spots) {
    let best: { ear: V3; loss: number } | undefined;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      const [e, n] = [r.at.e + r.d * Math.sin(a), r.at.n + r.d * Math.cos(a)];
      const ear = v3(e, n, Math.max(2, w.drawnTop(e, n)) + r.up);
      const s = at(r.sound, r.at, ear, r.db);
      if (ear.h < r.at.h + Math.max(14, 0.5 * r.d) && (!best || s.loss > best.loss + 0.5)) best = { ear, loss: s.loss };
    }
    const { scene } = settled(best!.ear);
    const t = out.frames.length * 0.1;
    out.frames.push({ t, me: best!.ear, yaw: 0, room: roomOf(scene), air: airCutoff(scene), beds: bedsFor(scene) });
    out.places.push({ t, name: `${r.id}, ${r.d.toFixed(0)} m, wall ${best!.loss.toFixed(0)}` });
    out.shots.push({ t, id: 'place', name: r.sound, at: r.at, gain: r.db, rate: 1, teller: true });
  }
  out.secs = out.frames.length * 0.1;
  return out;
}

const [what = 'levels', out = ''] = process.argv.slice(2);
if (what === 'levels') levels();
else if (what === 'half') writeFileSync(out, JSON.stringify(half()));
else {
  const w = (await import('./placesWalk')).walkOut();
  writeFileSync(out, JSON.stringify(w));
  console.log(w.shots.map((s) => `${s.t.toFixed(1)} ${s.name} ${s.gain.toFixed(0)}`).join('\n'));
  console.log('callers', w.log.map((l) => `${l.t.toFixed(1)} ${l.id} ${l.d.toFixed(0)} m`).join('; '));
}

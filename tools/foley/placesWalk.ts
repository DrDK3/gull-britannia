/**
 * (earshot) "The line through it" (docs/design/sound-geography.md) as a gull hears it: from File 1's nest by the cabin's
 * wireless and the ferry's slip into Bayard's Cove and the fort, over the tests' real town with the river's and the
 * road's own movers and the cove's own people, everything read by the game's SoundWatch. Written out as frames for the
 * sound board, which renders them with the game's engine (stage/bench.ts placeWalk, placeTable).
 * (lead, B-37) It is run by `places.ts walk`, through `node tools/foley/vrun.mjs` (the real town wants Vite's transform).
 */
import { airCutoff, bedsFor, SoundWatch, type Behind, type SoundSubject } from '../../src/gull/game/soundscape';
import type { Spoke } from '../../src/gull/game/tellers';
import { detour, lossOf } from '../../src/gull/app/sound/stage/between';
import { roomOf } from '../../src/gull/app/sound/stage/place';
import type { Room } from '../../src/gull/app/sound/fx/hall';
import { createMission } from '../../src/gull/game/operations';
import type { FreeFlight } from '../../src/gull/game/free';
import type { PlaceWalk } from '../../src/gull/app/sound/stage/walk';
import { addRiverTraffic, addRoadTraffic, addTownsfolk } from '../../tests/gull/moverPlans';
import { realTown } from '../../tests/gull/realtown';
import { listenAt } from '../../tests/gull/soundPlaces';
import type { RiverMovers } from '../../src/gull/game/riverTraffic';
import type { World } from '../../src/gull/game/world';
import { woodsLand } from '../../tests/gull/woodsCover';

/** Where the gull is when (s), over what is under it (m); two alike hold it there. */
const WAY: readonly { t: number; e: number; n: number; up: number; place?: string }[] = [
  { t: 0, e: -297, n: 303, up: 0.3, place: 'File 1’s nest' },
  { t: 4, e: -297, n: 303, up: 0.3 },
  { t: 9, e: -273, n: 258, up: 4, place: 'over the cabin, off the Embankment' },
  { t: 11, e: -273, n: 254, up: 4 },
  { t: 22, e: -291, n: 118, up: 3, place: 'the Lower Ferry’s slip' },
  { t: 33, e: -291, n: 116, up: 0.2 },
  { t: 39, e: -299, n: 64, up: 3, place: 'the end of the cove’s quay' },
  { t: 44, e: -300.5, n: 31, up: 0.2, place: 'beside the board' },
  { t: 126, e: -300.5, n: 31, up: 0.2 },
  { t: 133, e: -294, n: 2, up: 2, place: 'the fort’s doorway' },
  { t: 137, e: -290, n: -13, up: 0.2, place: 'the fort’s yard' },
  { t: 174, e: -290, n: -13, up: 0.2 },
];
const EPOCH = Date.parse('1967-06-03T12:20:00Z');
const DT = 0.1;

interface Rig {
  m: SoundSubject;
  step(dt: number): void;
}
function town(folk = true): Rig {
  const w = realTown();
  w.solids.splice(0, w.solids.length);
  const river = addRiverTraffic(w, EPOCH);
  addRoadTraffic(w);
  if (folk) addTownsfolk(w);
  const m = listenAt(w.waterLevel, 'free', 9);
  const about = m.world.movers!.all.filter((x) => x.kind !== 'person');
  const base = Object.create(m.world) as World;
  (m as unknown as { world: World }).world = base;
  Object.defineProperty(base, 'movers', { value: { get all() {
    return [...w.movers.all, ...about];
  }, driver: (n: string) => (n === 'river' ? river : undefined), near: () => undefined } });
  m.cove = (createMission('free', realTown(), 1) as FreeFlight).cove;
  m.elapsed = 0;
  m.missionSeed = 1;
  return {
    m,
    step(dt) {
      w.movers.step(dt, { waterLevel: w.waterLevel } as never);
      m.cove!.step(dt);
      m.elapsed = m.elapsed! + dt;
    },
  };
}
function put(m: SoundSubject, t: number): void {
  let i = 0;
  while (i < WAY.length - 2 && t >= WAY[i + 1]!.t) i++;
  const [a, b] = [WAY[i]!, WAY[i + 1]!];
  const k = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  const [e, n] = [a.e + (b.e - a.e) * k, a.n + (b.n - a.n) * k];
  const up = a.up + (b.up - a.up) * k + 5 * Math.sin(Math.PI * k) * +(Math.hypot(b.e - a.e, b.n - a.n) > 30);
  const v = Math.hypot(b.e - a.e, b.n - a.n) / (b.t - a.t);
  if (v > 0.5) m.gull.yaw = Math.atan2(b.e - a.e, b.n - a.n);
  m.gull.vel = { e: (b.e - a.e) / (b.t - a.t), n: (b.n - a.n) / (b.t - a.t), h: 0 };
  m.gull.pos = { e, n, h: Math.max(m.world.waterLevel, (m.world as World).footAt(e, n)) + up };
  m.gull.mode = up > 0.5 ? 1 : 0;
  m.gull.airSpeed = up > 0.5 ? 9 : 0;
}

/** When she lands and when the lieutenant goes back, so that the walk can be begun where both are met on the way. */
function starts(): number[] {
  const { m, step } = town(false);
  put(m, 0);
  const ramps: number[] = [];
  const backs: number[] = [];
  let was = false;
  let back = false;
  const river = m.world.movers!.driver<RiverMovers>('river')!;
  for (let t = 0; t < 3000; t += DT) {
    step(DT);
    const down = river.drawnStates(1).some((s) => s.id.startsWith('Dartmouth Lower Ferry') && s.phase === 'berthed' && Math.hypot(s.e + 287, s.n - 104) < 45 && (s.deck?.since ?? 0) >= 8);
    if (down && !was) ramps.push(t);
    was = down;
    if (m.cove!.goingBack && !back) backs.push(t);
    back = m.cove!.goingBack;
  }
  const out: number[] = [];
  for (const r of ramps) for (const b of backs) {
    const lag = b - r;
    // She lands 2 to 6 s after the gull has come to the slip; there are men set down before the red cloth goes up, and he goes back while it is still beside the board.
    for (let s = r - 27; s <= r - 23.5; s += 1) if (s > 10 && lag + (r - s) > 106 && lag + (r - s) < 122) out.push(s);
  }
  return out;
}

export function walkOut(): PlaceWalk {
  const at = starts();
  console.log(`beginnings where both are met: ${at.map((x) => x.toFixed(0)).join(', ')}`);
  let best: PlaceWalk | undefined;
  for (const s of at.slice(0, 6)) {
    const w = one(s);
    const ids = new Set(w.shots.map((x) => x.id)).size;
    if (!best || ids > new Set(best.shots.map((x) => x.id)).size) best = w;
  }
  if (!best) throw new Error('no beginning suits');
  return best;
}

function one(from: number): PlaceWalk {
  const { m, step } = town();
  put(m, 0);
  const watch = new SoundWatch();
  watch.begin(1, EPOCH);
  const behind: Behind = (src, ear) => lossOf(detour((e, n) => (m.world as World).drawnTop(e, n), ear, src)).db;
  while (m.elapsed! < from - 8) step(DT);
  while (m.elapsed! < from) {
    step(DT);
    watch.step(m, DT, woodsLand, behind);
  }
  const log0 = watch.tellers!.log.length;
  const secs = WAY[WAY.length - 1]!.t;
  const out: PlaceWalk = { secs, from, top: { e0: -480, n0: -60, w: 260, h: 400, v: [] }, frames: [], shots: [], places: WAY.filter((x) => x.place).map((x) => ({ t: x.t, name: x.place! })), log: [] };
  for (let j = 0; j < out.top.h; j++) for (let i = 0; i < out.top.w; i++) out.top.v.push(Math.round(10 * (m.world as World).drawnTop(out.top.e0 + i + 0.5, out.top.n0 + j + 0.5)) / 10);
  let room: Room | undefined;
  for (let k = 0; k * DT < secs; k++) {
    const t = k * DT;
    put(m, t);
    step(DT);
    put(m, t);
    const { scene, cues } = watch.step(m, DT, woodsLand, behind);
    room = roomOf(scene, {}, room);
    out.frames.push({ t, me: { ...m.gull.pos }, yaw: m.gull.yaw ?? 0, room, air: airCutoff(scene), beds: bedsFor(scene) });
    for (const c of cues) if (c.at) out.shots.push({ t, id: c.teller ? 'place' : 'game', name: c.name, at: c.at, gain: c.gain ?? 0, rate: c.rate ?? 1, teller: !!c.teller });
  }
  out.log = watch.tellers!.log.slice(log0).map((x: Spoke) => ({ ...x, t: x.t - from }));
  return out;
}

/**
 * Feeds the soundscape from the game: about ten times a second it watches the mission (soundscape.ts SoundWatch),
 * sets the beds and the air, plays the cues it finds, and tells the music which file it is in and how tense things
 * are. The controller calls `step` once a frame; with no mission (the title, the review) the beds fall away.
 *
 * (jets5) The aircraft of a low pass are the exception: they go 110 m in a second, so they are heard every frame, from
 * the game's own poses (fx/jets.ts).
 */
import type { Jets } from '../../game/jets';
import { Mode } from '../../game/gull';
import type { Mission } from '../../game/mission';
import { conditionsFor } from '../../game/operations';
import { SoundWatch, airCutoff, bedsFor, outsideOf, type Behind, type LandSense } from '../../game/soundscape';
import type { V3 } from '../../game/world';
import type { GameAudio } from '../audio';
import type { Room } from './fx/hall';
import { detour, lossOf } from './stage/between';
import { ANSWERS, facesAbout, roomOf } from './stage/place';
import { SEEN_S, stateOf, type MixState } from './stage/states';
import { PassCaptions, type AirborneJet } from './fx/jets';

const EVERY = 0.1;
/** (soundstage) A sound that begins within this of something going faster than this is that thing's (m, m/s). */
const WITH_M = 6;
const GOES_MS = 2;
/** (soundstage) A pass is on while an aircraft is within this on the plan (m), and for so long after a gun or a missile (s). */
const PASS_M = 500;
const LOUD_S = 1.5;
/** (soundstage) What a carriage's windows let in and what a roof with open ends keeps out (the world's low-pass, Hz), and how far up a roof is looked for (m). */
const WINDOWS_HZ = 6500;
const ROOF_HZ = 7000;
const ROOF_M = 14;

/** (soundstage) A roof with air under it (Kingswear's train shed, the canopy) over a place. */
export function underRoof(w: Pick<Mission['world'], 'raycast'>, p: V3): boolean {
  const hit = w.raycast({ e: p.e, n: p.n, h: p.h + 0.3 }, { e: p.e, n: p.n, h: p.h + ROOF_M });
  return hit?.solid?.tag === 'roof';
}

/** The crowns within this of a place are looked at (m, a square's half side). */
const WOOD_M = 45;
/** (habitat) The crowns' area as a share of the ground's: gardens and hedges are under the first, a wood is whole at the second. */
const WOOD_COVER: readonly [number, number] = [0.6, 1.5];

/** How much of a wood a place is (0 to 1), by the share of its ground that crowns cover. */
export function woodedness(cover: number): number {
  const k = Math.max(0, Math.min(1, (cover - WOOD_COVER[0]) / (WOOD_COVER[1] - WOOD_COVER[0])));
  return k * k * (3 - 2 * k);
}

/**
 * (the lead, O-80) How wooded a place is, from the woods' own plan (`Woodland.treesIn`): asked again only when the
 * gull has moved fifteen metres, since the plan is asked a box at a time. (habitat) By how much of the ground the
 * crowns cover, not by how many trees there are: a street of gardens has as many as a wood of oaks, and a quarter of
 * their spread, and it sounded of leaves.
 */
export function landFromTrees(treesIn: (e0: number, n0: number, e1: number, n1: number) => readonly { crown: number }[]): LandSense {
  let at: { e: number; n: number; trees: number; cover: number } | undefined;
  return (e, n) => {
    if (!at || Math.hypot(e - at.e, n - at.n) > 15) {
      const cover = treesIn(e - WOOD_M, n - WOOD_M, e + WOOD_M, n + WOOD_M).reduce((s, t) => s + Math.PI * t.crown * t.crown, 0) / (4 * WOOD_M * WOOD_M);
      at = { e, n, cover, trees: woodedness(cover) };
    }
    return at;
  };
}

export class SoundDriver {
  private readonly watch = new SoundWatch();
  private acc = 0;
  private mission?: Mission;
  private behind?: Behind;
  private soon = 1;
  private readonly passes = new PassCaptions();
  /** How much of the world outside is heard where the gull is (soundscape.ts outsideOf), as last looked at. */
  private outside = 1;
  /** What the ground about a place is (the controller sets it once the town is loaded). */
  land?: LandSense;

  constructor(private readonly audio: GameAudio) {
    audio.movingAt = (at) => this.movingAt(at);
    audio.roomed = (at) => this.roomed(at);
  }

  private place?: Room;
  private rung = 0;
  private seenFor = 0;
  /** An aircraft is going over: within PASS_M on the plan. */
  private passing = false;
  private facesAt?: { e: number; n: number; h: number; t: number };
  private clock = 0;

  /** (soundstage) What a call would come back from here: looked for again once the gull has gone thirty metres, and not twice in a second. */
  private faces(m: Mission): void {
    this.clock += EVERY;
    if (this.place === undefined || !ANSWERS.has(this.place)) return;
    const p = m.gull.pos;
    const was = this.facesAt;
    if (was && (this.clock - was.t < 1 || Math.hypot(p.e - was.e, p.n - was.n, 2 * (p.h - was.h)) < 30)) return;
    this.facesAt = { e: p.e, n: p.n, h: p.h, t: this.clock };
    this.audio.setFaces(facesAbout((e, n) => m.world.drawnTop(e, n), p));
  }

  /** (soundstage) Whether a place is in the room the ear is in, in another, or neither is in any. The ear is the gull's: the camera may be the other side of a bulkhead. */
  private roomed(at: V3): 'same' | 'other' | undefined {
    const m = this.mission;
    if (!m?.world.rooms.length) return undefined;
    const g = m.gull.pos;
    const mine = m.world.roomAt(g.e, g.n, g.h, 1);
    const its = m.world.roomAt(at.e, at.n, at.h, 1);
    return its && its === mine ? 'same' : its ? 'other' : undefined;
  }

  /** (soundstage) What goes along at a place (a horn's car, a whistle's engine): its sound goes with it. */
  private movingAt(at: V3): { vel: V3 } | undefined {
    let best: { vel: V3 } | undefined;
    let near = WITH_M;
    for (const x of this.mission?.world.movers.all ?? []) {
      if (!x.active || Math.hypot(x.vel.e, x.vel.n) < GOES_MS) continue;
      const d = Math.hypot(x.pose.e - at.e, x.pose.n - at.n) + Math.max(0, Math.abs(x.pose.h - at.h) - 4);
      if (d < near) {
        near = d;
        best = x;
      }
    }
    return best;
  }

  /** (soundstage) What the mix follows (stage/states.ts), from what is already known here. */
  private state(m: Mission, s: { indoors: string; airborne: boolean; built?: number; clear?: number; height: number; waterNear: number }, dt: number): MixState {
    const rung = m.alert.level;
    if (rung > this.rung && rung >= 2) this.seenFor = SEEN_S;
    else this.seenFor = Math.max(0, this.seenFor - dt);
    this.rung = rung;
    const cue = m.jets.cue() ?? m.helis.cue() ?? m.sam.cue() ?? m.floats.cue() ?? m.garrison.cue();
    return stateOf({
      screen: 'playing',
      paused: false,
      alert: rung,
      seen: this.seenFor > 0,
      warned: !!cue,
      pass: this.passing || this.audio.sinceLoud < LOUD_S,
      inside: s.indoors !== 'no',
      afloat: m.gull.mode === Mode.Water,
      street: (s.built ?? 0) > 0.3 && (s.clear ?? s.height) < 14 && s.waterNear < 0.35,
      carrying: !!m.beak?.isMission,
    });
  }

  /** `front`: what the controller shows when no file is in play. */
  step(m: Mission | undefined, dt: number, front: 'title' | 'briefing' | 'results' = 'title'): void {
    if (!m && !this.audio.inPause) this.audio.setMix(front === 'results' ? 'end' : front);
    if (m !== this.mission) {
      this.mission = m;
      this.watch.reset();
      // (earshot) The town's clock goes by the file's own day, and its callers by the file's seed.
      if (m) this.watch.begin(m.missionSeed, Date.parse(conditionsFor(m.id).startTime));
      this.behind = m && ((from, ear) => lossOf(detour((e, n) => m.world.drawnTop(e, n), ear, from)).db);
      this.audio.callers.creatures = m?.wildlife.creatures ?? [];
      this.acc = EVERY;
      this.place = undefined;
      this.facesAt = undefined;
      this.audio.setWorld(m ? (e, n) => m.world.drawnTop(e, n) : undefined);
      if (!m) {
        this.audio.setScene([]);
        this.audio.setAircraft([], 0, 0);
      }
    }
    if (!m || !this.audio.running) return;
    this.aircraft(m);
    this.acc += dt;
    if (this.acc < EVERY) return;
    const { scene, cues } = this.watch.step(m, this.acc, this.land, this.behind);
    this.acc = 0;
    this.outside = outsideOf(scene);
    this.audio.callers.creatures = m.wildlife.creatures; // (fauna2) the beds' calls come from whoever is there to give them
    this.audio.setFile(m.id);
    this.audio.setMix(this.state(m, scene, EVERY));
    this.audio.setTension(scene.alert);
    // (soundstage) The place's answer, and what stands over the gull's head: in a carriage the windows let the world in.
    const g = m.gull.pos;
    const room = m.world.rooms.length ? m.world.roomAt(g.e, g.n, g.h) : undefined;
    const roof = !room && underRoof(m.world, g);
    this.place = roomOf(scene, { roof, open: room?.open }, this.place);
    let air = airCutoff(scene);
    if (room?.open) air = Math.max(air, WINDOWS_HZ);
    if (roof) air = Math.min(air, ROOF_HZ);
    this.audio.setScene(bedsFor(scene), air, this.place);
    this.faces(m);
    // (earshot) What the places about may say next is made ready, once a second.
    if ((this.soon += EVERY) >= 1) {
      this.soon = 0;
      this.audio.prepare(this.watch.tellers?.soon(m) ?? []);
    }
    for (const c of cues) this.audio.play(c.name, c.at, c.gain ?? 0, c.rate ?? 1, c.teller);
  }
  /** The Air Regiment's aircraft, each from where the game has it now. */
  private aircraft(m: Mission): void {
    const d = m.world.movers.driver<Jets>('jets');
    const f = d?.flight;
    const list: AirborneJet[] = [];
    for (const a of d?.aircraft ?? []) {
      if (a.gone || !a.mover.active) continue;
      const p = a.mover.pose;
      list.push({ key: `${f!.n}:${a.mover.id}`, at: { e: p.e, n: p.n, h: p.h }, vel: a.mover.vel, type: a.type.id });
    }
    const ear = this.audio.ear.at;
    this.passing = list.some((a) => Math.hypot(a.at.e - ear.e, a.at.n - ear.n) < PASS_M);
    this.audio.setAircraft(list, this.outside, m.world.waterLevel, this.passes.step(f?.n, f?.from ?? 'river', list, this.audio.ear.at));
  }
}

/**
 * Feeds the soundscape from the game: about ten times a second it watches the mission (soundscape.ts SoundWatch),
 * sets the beds and the air, plays the cues it finds, and tells the music which file it is in and how tense things
 * are. The controller calls `step` once a frame; with no mission (the title, the review) the beds fall away.
 *
 * (jets5) The aircraft of a low pass are the exception: they go 110 m in a second, so they are heard every frame, from
 * the game's own poses (fx/jets.ts).
 */
import type { Jets } from '../../game/jets';
import type { Mission } from '../../game/mission';
import { SoundWatch, airCutoff, bedsFor, outsideOf, placeOf, type LandSense } from '../../game/soundscape';
import type { V3 } from '../../game/world';
import type { GameAudio } from '../audio';
import { PassCaptions, type AirborneJet } from './fx/jets';

const EVERY = 0.1;
/** (soundstage) A sound that begins within this of something going faster than this is that thing's (m, m/s). */
const WITH_M = 6;
const GOES_MS = 2;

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
  private readonly passes = new PassCaptions();
  /** How much of the world outside is heard where the gull is (soundscape.ts outsideOf), as last looked at. */
  private outside = 1;
  /** What the ground about a place is (the controller sets it once the town is loaded). */
  land?: LandSense;

  constructor(private readonly audio: GameAudio) {
    audio.movingAt = (at) => this.movingAt(at);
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

  step(m: Mission | undefined, dt: number): void {
    if (m !== this.mission) {
      this.mission = m;
      this.watch.reset();
      this.audio.callers.creatures = m?.wildlife.creatures ?? [];
      this.acc = EVERY;
      if (!m) {
        this.audio.setScene([]);
        this.audio.setAircraft([], 0, 0);
      }
    }
    if (!m || !this.audio.running) return;
    this.aircraft(m);
    this.acc += dt;
    if (this.acc < EVERY) return;
    const { scene, cues } = this.watch.step(m, this.acc, this.land);
    this.acc = 0;
    this.outside = outsideOf(scene);
    this.audio.callers.creatures = m.wildlife.creatures; // (fauna2) the beds' calls come from whoever is there to give them
    this.audio.setFile(m.id);
    this.audio.setTension(scene.alert);
    this.audio.setScene(bedsFor(scene), airCutoff(scene), placeOf(scene));
    for (const c of cues) this.audio.play(c.name, c.at, c.gain ?? 0, c.rate ?? 1);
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
    this.audio.setAircraft(list, this.outside, m.world.waterLevel, this.passes.step(f?.n, f?.from ?? 'river', list, this.audio.ear.at));
  }
}

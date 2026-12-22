/**
 * Feeds the soundscape from the game: about ten times a second it watches the mission (soundscape.ts SoundWatch),
 * sets the beds and the air, plays the cues it finds, and tells the music which file it is in and how tense things
 * are. The controller calls `step` once a frame; with no mission (the title, the review) the beds fall away.
 */
import type { Mission } from '../../game/mission';
import { SoundWatch, airCutoff, bedsFor, placeOf, type LandSense } from '../../game/soundscape';
import type { GameAudio } from '../audio';

const EVERY = 0.1;

/** A wood's crowns within this of a place (m, a square's half side), and how many of them make a wood. */
const WOOD_M = 45;
const WOOD_FULL = 110;

/**
 * (the lead, O-80) How wooded a place is, from the woods' own plan (`Woodland.treesIn`): asked again only when the
 * gull has moved fifteen metres, since the plan is asked a box at a time.
 */
export function landFromTrees(treesIn: (e0: number, n0: number, e1: number, n1: number) => readonly unknown[]): LandSense {
  let at: { e: number; n: number; trees: number } | undefined;
  return (e, n) => {
    if (!at || Math.hypot(e - at.e, n - at.n) > 15) at = { e, n, trees: Math.min(1, treesIn(e - WOOD_M, n - WOOD_M, e + WOOD_M, n + WOOD_M).length / WOOD_FULL) };
    return { trees: at.trees };
  };
}

export class SoundDriver {
  private readonly watch = new SoundWatch();
  private acc = 0;
  private mission?: Mission;
  /** What the ground about a place is (the controller sets it once the town is loaded). */
  land?: LandSense;

  constructor(private readonly audio: GameAudio) {}

  step(m: Mission | undefined, dt: number): void {
    if (m !== this.mission) {
      this.mission = m;
      this.watch.reset();
      this.acc = EVERY;
      if (!m) this.audio.setScene([]);
    }
    if (!m || !this.audio.running) return;
    this.acc += dt;
    if (this.acc < EVERY) return;
    const { scene, cues } = this.watch.step(m, this.acc, this.land);
    this.acc = 0;
    this.audio.setFile(m.id);
    this.audio.setTension(scene.alert);
    this.audio.setScene(bedsFor(scene), airCutoff(scene), placeOf(scene));
    for (const c of cues) this.audio.play(c.name, c.at, c.gain ?? 0, c.rate ?? 1);
  }
}

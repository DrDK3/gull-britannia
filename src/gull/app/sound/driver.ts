/**
 * Feeds the soundscape from the game: about ten times a second it watches the mission (soundscape.ts SoundWatch),
 * sets the beds and the air, plays the cues it finds, and tells the music which file it is in and how tense things
 * are. The controller calls `step` once a frame; with no mission (the title, the review) the beds fall away.
 */
import type { Mission } from '../../game/mission';
import { SoundWatch, airCutoff, bedsFor, placeOf } from '../../game/soundscape';
import type { GameAudio } from '../audio';

const EVERY = 0.1;

export class SoundDriver {
  private readonly watch = new SoundWatch();
  private acc = 0;
  private mission?: Mission;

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
    const { scene, cues } = this.watch.step(m, this.acc);
    this.acc = 0;
    this.audio.setFile(m.id);
    this.audio.setTension(scene.alert);
    this.audio.setScene(bedsFor(scene), airCutoff(scene), placeOf(scene));
    for (const c of cues) this.audio.play(c.name, c.at, c.gain ?? 0, c.rate ?? 1);
  }
}

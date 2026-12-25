/**
 * The plate that offers a machine a picture it can draw (review 11, C-4): "Running badly? Smooth picture". Smooth was
 * two screens away in Settings, under a name nobody would look for, and the weakest machine had the heaviest picture and
 * no advice. Pure: the controller gives it each frame's length and what else is on the screen, and shows what it says.
 *
 * The rule. A second is slow when fewer than SLOW_FPS frames were drawn in it, and the plate comes after SLOW_S slow
 * seconds in a row. Twenty, because above it the river still moves and a turn still reads as a turn, while under it the
 * view goes round in steps of several degrees and landing on a roof is luck; and under ten the game's own clock falls
 * behind (a step is never longer than a tenth of a second). Ten in a row, because the first seconds of a file, a new part
 * of the town and the drawing resolution finding its level (render/dynamicResolution.ts, which has had two tries by
 * then) are all slow for a moment on a good machine. One good second starts the count again.
 *
 * Once a visit, on Balanced and Ultra only (Smooth has nothing under it, and a player who has set the options by hand
 * knows where they are), never on a software renderer, never while a script steps the game, and never over a lesson, a
 * warning or the moment that matters: it waits, and if one comes while it is up it stands aside and comes back.
 */
export const SLOW_FPS = 20;
export const SLOW_S = 10;
/** How long the plate stays, in all (s). */
export const OFFER_S = 14;

export interface PictureNow {
  /** The gull is being flown (not paused, not at the gate). */
  flying: boolean;
  /** The graphics preset in use ('performance' is Smooth). */
  preset: string;
  /** Drawn without a graphics card. */
  software: boolean;
  /** A script holds the game and steps it (tests, pictures). */
  scripted: boolean;
  /** A lesson, a warning or a climax has the floor. */
  busy: boolean;
}

export class SlowPicture {
  /** The plate is on show now. */
  showing = false;
  private frames = 0;
  private t = 0;
  private slow = 0;
  private left = OFFER_S;
  private due = false;

  /** `spent`: it has been offered already this visit. */
  constructor(public spent = false) {}

  /** One frame of `dt` seconds. Returns whether the plate is on show. */
  frame(dt: number, now: PictureNow): boolean {
    const able = !this.spent && now.flying && !now.software && !now.scripted && (now.preset === 'balanced' || now.preset === 'ultra');
    if (!able) {
      this.frames = this.t = this.slow = 0;
      return (this.showing = false);
    }
    if (!this.due) {
      this.frames++;
      this.t += dt;
      if (this.t >= 1) {
        this.slow = this.frames / this.t < SLOW_FPS ? this.slow + this.t : 0;
        this.frames = this.t = 0;
      }
      this.due = this.slow >= SLOW_S;
    }
    this.showing = this.due && !now.busy;
    if (this.showing && (this.left -= dt) <= 0) this.done();
    return this.showing;
  }

  /** Taken, or let go by: not offered again this visit. */
  done(): void {
    this.spent = true;
    this.showing = false;
  }
}

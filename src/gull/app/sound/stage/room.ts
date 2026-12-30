/**
 * (mixdown, O-127) The music makes room. Where something that tells the player anything sounds, the score steps back at
 * once and comes back in its own time, and further back in the band where cues live (a shallow dip about 1.4 kHz and
 * 2.8 kHz) than as a whole: the tune goes on, and the cue is over it without being made louder. audio.ts and the bench
 * (stage/bench.ts) both use it. How far the music stands back in each of the mix's states is MIX's music column.
 */

export interface StepBack {
  /** The whole of the music, and the cues' band besides (dB, under nought); and for how long (s). */
  all: number;
  band: number;
  s: number;
}

const CUE: StepBack = { all: -5, band: -5, s: 0.7 };
const CALL: StepBack = { all: -6, band: -6, s: 1.1 };
const ALARM: StepBack = { all: -8, band: -6, s: 1.6 };
const WARNING: StepBack = { all: -8, band: -6, s: 6 };

/** What the music steps back for, and how far. Anything else on the mission's bus is a cue. */
export const STEPS_BACK: Readonly<Record<string, StepBack>> = {
  alert: ALARM,
  spotted: ALARM,
  rung_up_1: CUE,
  rung_up_2: { ...CUE, s: 1 },
  rung_up_3: ALARM,
  rung_top: { ...ALARM, s: 2 },
  oi: CALL,
  huh: { ...CUE, s: 0.6 },
  shoo: CUE,
  // handoff: (earshot) A man about to turn must be heard (scenes.ts MUST_HEAR), so the score makes room for it too: the least of them all, since he turns at every post.
  tell: { all: -4, band: -5, s: 0.6 },
  whistle: CALL,
  sam_siren: WARNING,
  sam_klaxon: { ...WARNING, s: 3 },
};
export const backFor = (name: string, cue: boolean): StepBack | undefined => STEPS_BACK[name] ?? (cue ? CUE : undefined);

const BANDS = [1400, 2800];
const BACK_S = 0.025;
const AGAIN_S = 0.35;

/** The nodes: feed `input`, take `out`. */
export class RoomForCues {
  readonly input: GainNode;
  readonly out: AudioNode;
  private readonly dips: BiquadFilterNode[];
  private until = 0;
  private all = 0;
  private band = 0;

  constructor(ctx: BaseAudioContext) {
    this.input = ctx.createGain();
    this.dips = BANDS.map((f) => {
      const b = ctx.createBiquadFilter();
      b.type = 'peaking';
      b.frequency.value = f;
      b.Q.value = 0.9;
      b.gain.value = 0;
      return b;
    });
    this.input.connect(this.dips[0]!).connect(this.dips[1]!);
    this.out = this.dips[1]!;
  }

  /** Step back from `t` (s, on the context's clock). While one cue lasts another never lets the music up. */
  back(b: StepBack, t: number): void {
    const on = t < this.until;
    this.all = on ? Math.min(this.all, b.all) : b.all;
    this.band = on ? Math.min(this.band, b.band) : b.band;
    this.until = Math.max(this.until, t + b.s);
    const move = (p: AudioParam, to: number, rest: number) => {
      p.cancelScheduledValues(t);
      p.setTargetAtTime(to, t, BACK_S);
      p.setTargetAtTime(rest, this.until, AGAIN_S);
    };
    move(this.input.gain, Math.pow(10, this.all / 20), 1);
    for (const d of this.dips) move(d.gain, this.band / 2, 0);
  }
}

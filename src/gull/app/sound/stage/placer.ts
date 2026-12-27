/**
 * (soundstage) A sound put in its place about the head: a gain (what stands before it, what is behind the head), a
 * shelf (speakers only: ear.ts says why), and a panner. `PannerNode` with the head-related way on headphones and equal
 * power on speakers; where a browser has no such node, or one that cannot be moved, the old stereo pan, and where it
 * has not even that, nothing is lost but the side.
 */
import { CUE_HZ, type Listening, type Placed } from './ear';

const dB = (x: number) => Math.pow(10, x / 20);

type Way = 'panner' | 'set' | 'stereo' | 'none';

/** What this browser can do, found once a context. */
const ways = new WeakMap<BaseAudioContext, Way>();
export function wayOf(ctx: BaseAudioContext): Way {
  let w = ways.get(ctx);
  if (!w) {
    w = 'none';
    if (typeof ctx.createStereoPanner === 'function') w = 'stereo';
    if (typeof ctx.createPanner === 'function') w = ctx.createPanner().positionX ? 'panner' : 'set';
    ways.set(ctx, w);
  }
  return w;
}

/** Whether the head-related way is there: the browser took the word. */
export function hasHrtf(ctx: BaseAudioContext): boolean {
  const w = wayOf(ctx);
  if (w !== 'panner' && w !== 'set') return false;
  try {
    const p = ctx.createPanner();
    p.panningModel = 'HRTF';
    return p.panningModel === 'HRTF';
  } catch {
    return false;
  }
}

export class Placer {
  readonly input: GainNode;
  readonly out: AudioNode;
  readonly nodes: AudioNode[];
  private readonly shelf?: BiquadFilterNode;
  private readonly pan?: PannerNode;
  private readonly side?: StereoPannerNode;
  private last?: { p: Placed; db: number };

  constructor(
    ctx: BaseAudioContext,
    readonly how: Listening,
  ) {
    const way = wayOf(ctx);
    this.input = ctx.createGain();
    if (how === 'headphones') {
      // One point in space: a stereo take's two sides would each go to one ear and be nowhere.
      this.input.channelCount = 1;
      this.input.channelCountMode = 'explicit';
    }
    this.nodes = [this.input];
    let head: AudioNode = this.input;
    if (how === 'speakers') {
      this.shelf = ctx.createBiquadFilter();
      this.shelf.type = 'highshelf';
      this.shelf.frequency.value = CUE_HZ;
      this.shelf.gain.value = 0;
      head.connect(this.shelf);
      head = this.shelf;
      this.nodes.push(head);
    }
    if (how !== 'one' && way !== 'none') {
      if (way === 'stereo') head.connect((this.side = ctx.createStereoPanner()));
      else {
        const p = (this.pan = ctx.createPanner());
        p.panningModel = how === 'headphones' ? 'HRTF' : 'equalpower';
        // The falling away is the game's own law (mix.ts fallOff): the panner has none.
        p.distanceModel = 'linear';
        p.rolloffFactor = 0;
        if (way === 'panner') for (const q of [p.positionX, p.positionY, p.positionZ]) if ('automationRate' in q) q.automationRate = 'k-rate';
        head.connect(p);
      }
      head = (this.pan ?? this.side)!;
      this.nodes.push(head);
    }
    this.out = head;
  }

  /** Move it there (over a time constant of `tc` s; 0, at once), with `db` more of its own. */
  set(p: Placed, db: number, t: number, tc: number): void {
    const was = this.last;
    if (was && tc > 0 && Math.abs(p.x - was.p.x) + Math.abs(p.y - was.p.y) + Math.abs(p.z - was.p.z) < 0.012 && Math.abs(p.db + db - was.p.db - was.db) < 0.15 && Math.abs(p.shelf - was.p.shelf) < 0.25) return;
    this.last = { p, db };
    this.lay(p, db, t, tc, false);
  }

  /** The same with nothing left out, for a path laid ahead on the clock; `afresh` takes back what was laid from `t` on. */
  lay(p: Placed, db: number, t: number, tc: number, afresh: boolean): void {
    const to = (q: AudioParam, v: number) => {
      if (afresh) q.cancelScheduledValues(t);
      if (tc > 0) q.setTargetAtTime(v, t, tc);
      else q.setValueAtTime(v, t);
    };
    to(this.input.gain, dB(p.db + db));
    if (this.shelf) to(this.shelf.gain, p.shelf);
    if (this.side) to(this.side.pan, (Math.atan2(p.x, -p.z) * 2) / Math.PI);
    else if (this.pan) {
      if (this.pan.positionX) {
        to(this.pan.positionX, p.x);
        to(this.pan.positionY, p.y);
        to(this.pan.positionZ, p.z);
      } else this.pan.setPosition(p.x, p.y, p.z);
    }
  }
}

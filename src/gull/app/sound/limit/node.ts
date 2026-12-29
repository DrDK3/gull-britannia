/**
 * (mixdown, O-127) The limiter (limiter.ts) as a node at the end of the mix. Until its script has come, and where a
 * browser has no worklets, a curve stands in for it: straight up to −3 dBFS and bent under the ceiling above, so that
 * nothing clips there either.
 */
import url from './worklet?worker&url';
import { CEILING_DB } from './limiter';

const ready = new WeakMap<BaseAudioContext, Promise<boolean>>();

/** Fetch the script into a context; false where there are no worklets. */
export function bringLimiter(ctx: BaseAudioContext): Promise<boolean> {
  let p = ready.get(ctx);
  if (!p) ready.set(ctx, (p = ctx.audioWorklet ? ctx.audioWorklet.addModule(url).then(() => true, () => false) : Promise.resolve(false)));
  return p;
}

/** Straight to 0.7, then bent to the ceiling at 1 and never over it. */
export function standInCurve(n = 4097): Float32Array<ArrayBuffer> {
  const top = Math.pow(10, (CEILING_DB - 0.3) / 20);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (2 * i) / (n - 1) - 1;
    const a = Math.abs(x);
    out[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + (top - 0.7) * Math.tanh((a - 0.7) / (top - 0.7)));
  }
  return out;
}

function standIn(ctx: BaseAudioContext): WaveShaperNode {
  const w = ctx.createWaveShaper();
  w.curve = standInCurve();
  w.oversample = '4x';
  return w;
}

/** Put the limiter between `from` and `out`: at once where the script is there already (bench.ts brings it first). */
export function limit(ctx: BaseAudioContext, from: AudioNode, out: AudioNode): Promise<boolean> {
  const real = (): boolean => {
    try {
      const node = new AudioWorkletNode(ctx, 'gull-limiter', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
      from.connect(node).connect(out);
      return true;
    } catch {
      return false;
    }
  };
  if (brought.has(ctx) && real()) return Promise.resolve(true);
  const w = standIn(ctx);
  from.connect(w).connect(out);
  return bringLimiter(ctx).then((ok) => {
    if (!ok || !real()) return false;
    from.disconnect(w);
    w.disconnect();
    return true;
  });
}

/** Contexts whose script has come. */
const brought = new WeakSet<BaseAudioContext>();
/** Bring it and remember: for an offline context, whose graph is made in one go. */
export async function beforehand(ctx: BaseAudioContext): Promise<void> {
  if (await bringLimiter(ctx)) brought.add(ctx);
}

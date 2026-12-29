/** (mixdown, O-127) The limiter on the audio thread (limiter.ts); node.ts loads it. */
import { Limiter } from './limiter';

declare const sampleRate: number;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(name: string, of: unknown): void;

registerProcessor(
  'gull-limiter',
  class extends AudioWorkletProcessor {
    private readonly lim = new Limiter(sampleRate);

    process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
      this.lim.process(inputs[0] ?? [], outputs[0]!);
      return true;
    }
  },
);

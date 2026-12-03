/// <reference lib="webworker" />
import { groundMaskFromData, type GroundData } from './source';

/** Gull Britannia: builds the ground's mask (./source.ts) off the main thread and hands back its bytes. */
self.onmessage = (ev: MessageEvent<GroundData>) => {
  const bytes = groundMaskFromData(ev.data);
  (self as unknown as Worker).postMessage(bytes, [bytes.buffer]);
};

/// <reference lib="webworker" />
import { buildDetail } from './detail';
import { courseFieldFromData, groundMaskFromData, type GroundData } from './source';

/** Gull Britannia: builds the ground's mask and the courses' field (./source.ts) off the main thread and hands back their bytes. */
self.onmessage = (ev: MessageEvent<GroundData>) => {
  const bytes = groundMaskFromData(ev.data);
  // Gull Britannia (streets): and the courses' direction field, after it.
  const course = courseFieldFromData(ev.data);
  (self as unknown as Worker).postMessage({ bytes, course }, [bytes.buffer, course.buffer]);
  // Gull Britannia (paving): then the grounds' detail, which nothing waits for.
  const detail = buildDetail();
  (self as unknown as Worker).postMessage({ detail }, [detail.buffer]);
};

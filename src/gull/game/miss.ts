/**
 * (landfall, O-128 1b) The beak, and an honest answer: what a press of {interact} says when it takes nothing, which
 * thing is marked in the scene, and when a press is a second thought and when it is a second tap. DOM-free.
 */
import type { Item } from './items';
import { theName, type Mission } from './mission';
import { dist, type V3 } from './world';

/** A press just after the snatch does not set the thing down: the tail of the same press, or of a run of them. */
export const SET_DOWN_AFTER_S = 0.8;
/** Nor does a press this soon after the last one: somebody hammering the button means "take it", not "drop it". */
export const SET_DOWN_GAP_S = 0.4;
/** A miss is answered once in this long, and told in words once in this long. */
export const MISS_GAP_S = 1;
export const MISS_WORDS_S = 3;
/** How near the nearest thing must be (m) for a miss to say where it is. */
export const MISS_NEAR_M = 12;
/** The thing itself is marked inside this (m): where the objective's own marker goes out (game.ts MARKER_NEAR). */
export const MARK_NEAR_M = 6;

/** Which way a thing lies from a gull facing `yaw`: "ahead", "to your left", "behind you"; or over or under it. */
export function wayTo(from: V3, yaw: number, to: V3): string {
  const de = to.e - from.e;
  const dn = to.n - from.n;
  const dh = to.h - from.h;
  const flat = Math.hypot(de, dn);
  if (Math.abs(dh) > 1 && Math.abs(dh) > flat) return dh > 0 ? 'above you' : 'below you';
  const a = Math.atan2(de, dn) - yaw;
  const rel = Math.atan2(Math.sin(a), Math.cos(a));
  if (Math.abs(rel) < Math.PI / 4) return 'ahead';
  if (Math.abs(rel) > (3 * Math.PI) / 4) return 'behind you';
  return rel < 0 ? 'to your left' : 'to your right';
}

/** What a miss says: how far the nearest thing is and which way, if there is one (Mission.nearestItem: never what a file hides). */
export function missWords(m: Mission): string {
  const note = m.missNote();
  if (note) return note;
  const it = m.nearestItem(MISS_NEAR_M);
  if (!it || !inSameRoom(m, it.pos)) return 'Nothing in reach.';
  const d = dist(it.pos, m.gull.pos);
  const the = theName(it.name);
  return `Out of reach: ${the}, ${Math.max(1, Math.round(d))} m ${wayTo(m.gull.pos, m.gull.yaw, it.pos)}.`;
}

/** Whether a press now, with something in the beak, may set it down. `held` and `last`: seconds since the snatch and since the press before. */
export function meansSetDown(held: number, last: number): boolean {
  return held >= SET_DOWN_AFTER_S && last >= SET_DOWN_GAP_S;
}

/** Under one roof with the gull, or both out of doors: a mark or a word never points through a wall. */
function inSameRoom(m: Mission, p: V3): boolean {
  const g = m.gull.pos;
  return m.world.roomAt(g.e, g.n, g.h) === m.world.roomAt(p.e, p.n, p.h);
}

/**
 * The thing to mark in the scene: what a press would take now, else the order's own thing, else the nearest, inside
 * MARK_NEAR_M and under the same roof. Nothing with the beak full. In danger (danger.ts) only what is in reach or the
 * file's own: nobody is shown lunch with a sentry coming.
 */
export function itemToMark(m: Mission): { item: Item; reach: boolean } | undefined {
  if (!m.running || m.beak || m.eating) return undefined;
  const grab = m.findGrabbable();
  if (grab) return { item: grab, reach: true };
  const near = m.nearestItem(MARK_NEAR_M);
  if (!near || !inSameRoom(m, near.pos)) return undefined;
  if (m.danger.on && !near.isMission) return undefined;
  return { item: near, reach: false };
}

/**
 * Gull Britannia (churches): the thin uprights on the churches (pinnacles' spirelets, crocketed finials, weathervanes,
 * a flagstaff), which are drawn in the `landmark-fine` mesh that the bake leaves out. Filled as the churches are drawn
 * (src/render/landmarks67/churches.ts), which is before any bake; read by the collision's plan of posts
 * (src/gull/view/heightCapture.ts gatherPosts) and by tests. No imports, so that anything may read it first.
 */
export interface ChurchPost {
  what: string;
  e: number;
  n: number;
  /** The post's foot (m ODN). */
  ground: number;
  /** From the foot up (m). */
  height: number;
  radius: number;
}

const posts = new Map<string, ChurchPost>();

/** Record a post (the same place twice is one post: the town may be drawn more than once). */
export function addChurchPost(p: ChurchPost): void {
  const r = (v: number) => Math.round(v * 100) / 100;
  const q = { what: p.what, e: r(p.e), n: r(p.n), ground: r(p.ground), height: r(p.height), radius: r(p.radius) };
  posts.set(`${q.e},${q.n},${q.ground}`, q);
}

/** Every church post drawn so far. */
export function churchPosts(): ChurchPost[] {
  return [...posts.values()];
}

/**
 * A flag flown from a tower's staff (the owner, 14 December 2026: "Please ensure all flags and ensigns are consistent
 * and change direction with the wind"). The staff is drawn and is a post where it stands; its cloth is flown by the
 * dressing's flags (src/render/dressing/build.ts Flags), in the true wind there, in the one design every flag has.
 */
export interface TowerCloth {
  what: string;
  e: number;
  n: number;
  /** The top of the hoist (m ODN). */
  top: number;
  /** The fly and the hoist (m). */
  w: number;
  h: number;
}

const cloths = new Map<string, TowerCloth>();

/** Record a tower's flag (the same staff twice is one flag: the town may be drawn more than once). */
export function addTowerCloth(c: TowerCloth): void {
  const r = (v: number) => Math.round(v * 100) / 100;
  const q = { what: c.what, e: r(c.e), n: r(c.n), top: r(c.top), w: c.w, h: c.h };
  cloths.set(`${q.e},${q.n},${q.top}`, q);
}

/** Every tower's flag recorded so far. */
export function towerCloths(): TowerCloth[] {
  return [...cloths.values()];
}

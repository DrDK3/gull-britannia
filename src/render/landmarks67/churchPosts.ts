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

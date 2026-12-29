/**
 * Which kind of tree stands at a planted spot, from what the woodland's plan already holds (place, crown, height,
 * conifer or not) and how wooded the satellite picture is there. Pure and deterministic: the same tree is the same
 * kind every time, and nothing here moves a tree or changes its size (the gull's collision grids are baked from
 * the plan, src/gull/view/heightCapture.ts). The mix of kinds is illustrative (E), after docs/1967/green.md:
 *
 *  - hanging oak woods on the valley sides, with ash and sycamore where the canopy breaks;
 *  - English elm as the hedgerow tree of the fields (June 1967: Dutch elm disease had not yet reached Devon's
 *    hedges in force);
 *  - small garden trees and shrubs in the towns, with a dark yew or cypress here and there;
 *  - pines on the headlands and in the woods' edges.
 */

export const enum TreeKind {
  Oak = 0,
  Elm = 1,
  Sycamore = 2,
  Garden = 3,
  Shrub = 4,
  Pine = 5,
  Yew = 6,
}

export const TREE_KINDS = 7;

export interface PlannedTree {
  e: number;
  n: number;
  crown: number;
  h: number;
  conifer: boolean;
}

/** A hash of a place, 0…1 (integer arithmetic, so it agrees everywhere). */
export function placeHash(e: number, n: number, k: number): number {
  let x = (Math.round(e * 4) | 0) * 374761393 + (Math.round(n * 4) | 0) * 668265263 + k * 2147483647;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * Agent green3: a place's hash, well mixed (murmur's finaliser over both coordinates): placeHash gives near neighbours
 * on the planting grid nearly the same values, which is no matter for a kind but made two crowns side by side alike.
 */
export function mixedHash(e: number, n: number, k: number): number {
  let x = Math.imul(Math.round(e * 4) | 0, 0x9e3779b1) ^ Math.imul((Math.round(n * 4) | 0) + 0x632be5ab, 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35);
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * Of the trees the woods' plan calls conifers (10 m and over), the share drawn as pines. Agent green3, review items U-13
 * and T-5: Aerofilms' pictures of Kingswear and the harbour mouth from the air (September 1928, Britain from Above
 * EPW024180, EPW024189, EPW024212, EPW024214) show the hillside above Kingswear and the castle's side as gardens and
 * closed broadleaf woods of round crowns, with a dark pine or cypress here and there, not a stand of pines. The plan's
 * places and sizes stay (they are solid); only what is drawn there changes: the rest are drawn-up sycamores and ash in
 * a wood, and tall, narrow elms in the hedges, as their plan's narrow crowns suit.
 */
export const PINE_SHARE = 0.3;

/**
 * The kind of a planned tree. `wood` is the woodland density of the picture at the spot (0 open field … 1
 * closed wood: Woodland.density).
 *
 * Garden trees are told from the plan by height: the woodland plants garden trees under 10 m and shrubs under
 * 3.5 m, woods and hedgerow trees 10 m and over (src/render/trees.ts).
 */
export function treeKind(t: PlannedTree, wood: number): TreeKind {
  const r = placeHash(t.e, t.n, 11);
  const garden = t.h < 10;
  if (t.conifer) {
    // A garden's conifer is the dark column of yew or cypress; the odd one a small garden tree (agent green3: a garden
    // pine of 5 to 10 m was the parasol on a pole that every view across the river showed).
    if (garden) return r < 0.8 ? TreeKind.Yew : TreeKind.Garden;
    if (placeHash(t.e, t.n, 12) < PINE_SHARE) return TreeKind.Pine;
    return wood < 0.3 ? TreeKind.Elm : TreeKind.Sycamore;
  }
  if (garden) {
    if (t.h < 3.6) return TreeKind.Shrub;
    return r < 0.6 ? TreeKind.Garden : r < 0.85 ? TreeKind.Sycamore : TreeKind.Shrub;
  }
  // A tree standing on its own in the fields (the picture is not woodland there): a hedgerow tree.
  if (wood < 0.3) return r < 0.68 ? TreeKind.Elm : r < 0.9 ? TreeKind.Oak : TreeKind.Sycamore;
  return r < 0.72 ? TreeKind.Oak : r < 0.94 ? TreeKind.Sycamore : TreeKind.Elm;
}

/**
 * Kinds drawn with the conifer shape (the rest with the broadleaf). Agent green3: the pine only; the yew and cypress
 * column is the broadleaf's clumps squeezed (it needs no limbs or tiers), so the pines' tiered shape costs only where
 * there are pines.
 */
export const isConiferKind = (k: TreeKind): boolean => k === TreeKind.Pine;

/**
 * A tree's own crown (agent green3), from its place: four numbers handed to the shader per tree (`aShape`), so that no
 * two neighbours are alike. For a pine: [the height of the first live limb as a share of the tree (0.53 to 0.65: the
 * crown the top 35 to 47 per cent), its lean (0 to 0.06 of its height at the top, along the tree's own x), how heavy
 * one side of the crown is (0.1 to 0.4, towards its own z), which tier of limbs is missing (0 none, 1 to 3; the
 * tiers above close down)]. A broadleaf reads the same numbers as the shape of its head: how low the crown comes, a
 * lean, a heavy side and a lumpier or smoother top.
 */
export function crownShape(e: number, n: number): [number, number, number, number] {
  const a = mixedHash(e, n, 21);
  const b = mixedHash(e, n, 22);
  const c = mixedHash(e, n, 23);
  const d = mixedHash(e, n, 24);
  return [0.53 + 0.12 * a, 0.06 * b * b, 0.1 + 0.3 * c, d < 0.35 ? 0 : 1 + Math.floor((d - 0.35) / 0.217)];
}

/** Each kind's leaf colour (sRGB hex), before the per-tree variation: olive oak, dark elm, lighter ash. */
export const KIND_LEAF: readonly number[] = [
  0x46562a, // oak (agent green3: the yellower olive of oak in June)
  0x34492a, // elm
  0x3b5531, // sycamore, ash (agent green3: cooler and bluer than the oaks)
  0x53692c, // garden tree (apple, cherry, lime)
  0x364b29, // shrub (laurel, escallonia, hawthorn)
  0x2a4433, // pine (Scots and Monterey: dark blue-green)
  0x20331c, // yew, cypress
];

/**
 * The per-tree tint (linear multipliers on the kind's colour) from the plan's variation value `t` (0…1): most
 * trees within a sixth of their kind's colour, the odd broadleaf a little yellower (a copper beech or a
 * yellowing sycamore would be too much for June).
 */
export function kindTint(kind: TreeKind, t: number): [number, number, number] {
  const v = 0.8 + 0.3 * t;
  if (kind <= TreeKind.Garden && t > 0.95) return [v * 1.18, v * 1.08, v * 0.7];
  // Shrubs vary more: dark laurel to grey-green escallonia.
  if (kind === TreeKind.Shrub) return [v * (0.9 + 0.2 * t), v, v * (1.05 - 0.2 * t)];
  return [v, v * (0.98 + 0.04 * t), v];
}

/**
 * Agent green3: a wood in June is several greens. The tint of a stand (multipliers on the leaf colour, about 0.86 to
 * 1.14), smooth over some 60 m, so that a hillside of trees reads in patches of lighter and darker, yellower and bluer
 * canopy (a stand of younger oak, a darker hollow of ash and holly), not one green.
 */
export function standTint(e: number, n: number): [number, number, number] {
  const S = 62;
  const noise = (k: number) => {
    const x = e / S + (k === 31 ? 0.37 : 0);
    const y = n / S + (k === 31 ? 0.71 : 0);
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const h = (a: number, b: number) => mixedHash(a * 0.25, b * 0.25, k);
    const top = h(i, j) + (h(i + 1, j) - h(i, j)) * sx;
    const bottom = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * sx;
    return top + (bottom - top) * sy;
  };
  const light = 0.88 + 0.24 * noise(30);
  const warm = noise(31) - 0.5;
  return [light * (1 + 0.14 * warm), light, light * (1 - 0.2 * warm)];
}

/**
 * Gull Britannia (farwood): the leaf of a wood's sycamores by the 40 m of wood they stand in, as the close form's sprigs
 * have it (GROW, ./treeShapes.ts): sycamore, ash or beech. (x, z) is the scene's. The stand's green over the kind's, so that
 * from across the river the stands are the greens their leaves are: ash pale and a little grey, beech fresh and yellow.
 */
export type Stand = 'sycamore' | 'ash' | 'beech';
export function standOf(x: number, z: number): Stand {
  const d = Math.floor(x / 40) * 0.3719 + Math.floor(z / 40) * 0.7243;
  const s = d - Math.floor(d);
  return s < 0.4 ? 'sycamore' : s < 0.72 ? 'ash' : 'beech';
}
export const STAND_LEAF: Record<Stand, readonly [number, number, number]> = {
  sycamore: [0.88, 0.92, 0.86],
  ash: [1.2, 1.16, 1.12],
  beech: [1.26, 1.14, 0.78],
};

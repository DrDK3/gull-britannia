/**
 * Gull Britannia: (market; owner, 15 Dec 2026, O-66) the George & Dragon in Mayor's Avenue (docs/1967/market.md §7).
 *
 * The inn traded under this name in 1967 (V: the Dartmouth History Research Group's list of the town's inns, read in
 * research_notes/); which outline of the data it is, is estimated (E: the only building on the north side of Mayor's
 * Avenue at its east end, where the 25-inch sheet of 1904 marks a public house). The house itself is the town builder's
 * (no roof, eaves or wall is changed here, so no bake for its shape); its name board is one line of `INN_BOARDS`
 * (./oldtownPlan.ts); here are its hanging sign and the garrison's notice beside the door, both drawing only.
 *
 * The sign is the game's own: St George on a white horse with the red cross on his shield, the dragon green with red
 * wings, on a field of sky blue in a gilt frame, in flat colours like a painted board. No brewery, no mark: the inn's
 * name is on the wall board alone.
 */
import { baysFor } from '../fabric/bays';
import { pubFront } from './innFronts';
import * as THREE from 'three';
import { insideRing, type Kit } from '../landmarks';
import { Front, ccw } from './front';
import type { Placed } from './signs';

/** The inn: a point inside its outline, the bearing its front faces (Mayor's Avenue), its name. */
export const GEORGE = { at: [-393.5, 536.8] as [number, number], face: 145, text: 'GEORGE & DRAGON' } as const;

/** The garrison's notice beside the door (the Russian line never smaller than the English). */
export const GEORGE_NOTICE = {
  lines: [
    { text: 'КОМЕНДАТУРА', size: 1.0, font: 'sans' as const, bold: true },
    { text: 'THE KOMMANDATURA DOES NOT', size: 0.62, font: 'sans' as const, bold: false },
    { text: 'RECOGNISE DRAGONS.', size: 0.62, font: 'sans' as const, bold: false },
    { text: 'SAINTS TO REGISTER AT ROOM 4.', size: 0.62, font: 'sans' as const, bold: false },
  ],
  fg: '#1b1b1b',
  bg: '#f1eee4',
  edge: true,
  w: 0.62,
  h: 0.46,
};

/** The front the name board is on: the longest wall within 60° of the face's bearing (as ./kingswearYard.ts innBoard). */
function innFront(ring: readonly (readonly [number, number])[], faceDeg: number): Front | undefined {
  let best: Front | undefined;
  for (let i = 0; i < ring.length; i++) {
    const F = new Front(ring[i]!, ring[(i + 1) % ring.length]!);
    if (F.length < 3) continue;
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    if (Math.abs(((az - faceDeg + 540) % 360) - 180) >= 60 || (best && F.length <= best.length)) continue;
    best = F;
  }
  return best;
}

/**
 * The hanging sign and the notice, on the front the name board is on. `boardY` is the name board's foot (from
 * buildInnBoards); the sign's bracket comes out of the wall 1.2 m from the front's west end, its board's foot 0.2 m
 * under the name board's (at the first floor), and the notice is at eye height 1.6 m from the east end.
 */
export function buildGeorge(kit: Kit, buildings: readonly { r: readonly (readonly [number, number])[]; b: number }[], signs: Placed[], ground: (e: number, n: number) => number, boardY?: number, linesOf?: (b: { r: readonly (readonly [number, number])[]; b: number }) => { datum: number; storey: number } | undefined): boolean {
  const site = buildings.find((b) => insideRing(b.r, GEORGE.at[0], GEORGE.at[1]));
  if (!site) return false;
  const F = innFront(ccw(site.r), GEORGE.face);
  if (!F) return false;
  const t = kit.thin;
  const L = F.length;
  const u = 1.2;
  const gFoot = ground(...F.en(u, 0.8));
  const y = Math.max(gFoot + 2.8, (boardY ?? site.b + 2.95) - 0.2);
  const iron = 0x1c1c1c;
  // The bracket: an arm out of the wall, a stay under it, the hooks.
  F.box(t, u, y + 1.35, 0.55, 0.06, 0.06, 1.1, iron);
  F.box(t, u, y + 0.75, 0.05, 0.08, 0.7, 0.1, iron);
  F.box(t, u, y + 1.02, 0.32, 0.04, 0.04, 0.75, iron, new THREE.Euler(0.62, 0, 0));
  F.box(t, u, y + 1.12, 0.62, 0.05, 0.25, 0.04, iron);
  // The board in its gilt frame; the picture is on both faces (each piece is thicker than the board).
  F.box(t, u, y + 0.12, 0.62, 0.075, 1.01, 0.92, 0xb08c3e);
  F.box(t, u, y + 0.15, 0.62, 0.08, 0.95, 0.86, 0x9fc3d9);
  const cy = y + 0.625;
  const cv = 0.62;
  /** A piece of the picture: centre (x along the board, y up), size, colour, turn (rad), layer. */
  const P = (x: number, py: number, w: number, h: number, hex: number, r = 0, layer = 0) =>
    t.add(new THREE.BoxGeometry(0.09 + layer * 0.012, h, w), F.m(u, cy + py, cv + x, r ? new THREE.Euler(r, 0, 0) : undefined), hex);
  const GREEN = 0x2f6b2f;
  const RED = 0xb02a26;
  const WHITE = 0xf2efe6;
  // The ground.
  P(0, -0.37, 0.8, 0.14, 0x3f7a3a);
  // The dragon, on the left: body, neck, head, wing.
  P(-0.2, -0.22, 0.3, 0.12, GREEN, 0, 1);
  P(-0.06, -0.12, 0.07, 0.18, GREEN, -0.5, 1);
  P(0.0, -0.03, 0.12, 0.06, GREEN, 0.2, 1);
  P(-0.24, -0.09, 0.2, 0.09, RED, 0.6, 2);
  // The horse: body, legs, neck and head, leaning at the dragon.
  P(0.19, -0.03, 0.3, 0.13, WHITE, 0, 1);
  for (const lx of [0.1, 0.28]) P(lx, -0.17, 0.05, 0.15, WHITE, 0, 1);
  P(0.05, 0.07, 0.07, 0.16, WHITE, 0.5, 1);
  P(0.0, 0.13, 0.12, 0.06, WHITE, 0.3, 1);
  // St George: body, helm, shield (white, the red cross), and his lance into the dragon's neck.
  P(0.21, 0.11, 0.08, 0.16, 0xc9ccd0, 0, 2);
  P(0.21, 0.23, 0.07, 0.07, 0xc9ccd0, 0, 2);
  P(0.25, 0.07, 0.11, 0.13, WHITE, 0, 3);
  P(0.25, 0.07, 0.025, 0.11, RED, 0, 4);
  P(0.25, 0.08, 0.09, 0.025, RED, 0, 4);
  P(0.08, 0.04, 0.46, 0.02, 0x6b4a2a, -0.42, 3);
  // Gull Britannia: (walls12, H-10) its front: the wide door, the light over it and the two broad windows (./innFronts.ts).
  pubFront(kit, F, { paint: 0x2e2018, bay: Math.max(0, baysFor(L).n - 3), lines: linesOf?.(site), board: boardY ?? site.b + 2.95, ground });
  // The garrison's notice beside the door, at eye height.
  const un = Math.max(1.0, L - 1.6);
  const gN = ground(...F.en(un, 0.5));
  F.box(t, un, gN + 1.33, 0.01, GEORGE_NOTICE.w + 0.04, GEORGE_NOTICE.h + 0.04, 0.02, 0x3a3a34);
  signs.push({ spec: { ...GEORGE_NOTICE }, m: F.m(un, gN + 1.35 + GEORGE_NOTICE.h / 2, 0.025) });
  return true;
}

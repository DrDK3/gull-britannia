/**
 * The garrison's patrol vessels and the town's crabbers lying alongside them (the owner, 15 December 2026: "Please
 * have fishing boats moored alongside historically accurate Soviet patrol vessels in Kingswear and Dartmouth"; backlog
 * O-57; docs/1967/patrol.md).
 *
 * Two types of 1967 that differ plainly in outline (docs/1967/patrol.md says why these two):
 * - a large submarine chaser of Project 122bis (the Kronshtadt class: 227 built 1945 to 1955, many still in service
 *   in 1967): 52.24 m, 6.55 m in the beam, 2.2 m draught; a raised forecastle with the 85 mm gun in its shield, the
 *   bridge, a pole mast with its radar, one funnel, the 37 mm guns aft and the depth-charge rails at the stern;
 * - a torpedo boat of Project 183 (the P 6 class: about 421 built 1949 to 1960, of wood): 25.5 m, 6.18 m, 1.24 m; a
 *   low flush deck, twin 25 mm mounts fore and aft, the small bridge and its radar mast, the two 533 mm tubes on her
 *   side decks, no funnel.
 * Their names and numbers are invented, in the manner of S-197 and the cruiser's 412: nobody's.
 *
 * Each lies off a quay wall with the town's crabbers between her and the wall, because the water at the wall's foot
 * is too shallow for her at low water and is not for a crabber, which takes the mud there as crabbers did (upright
 * against her neighbour; `bed`, the waterline at which she takes it). So the garrison's sailors cross two crab boats
 * to go ashore, and the paperwork is on the board at her gangway.
 *
 * This file is the plan: the figures (tested against the record), where each lies, and the lines the game says. The
 * drawing is src/render/afloat/patrol1967.ts; the solid shapes are measured from it (src/gull/view/heightCapture.ts),
 * so a change to either is a bake of the scenery's `vessels` list.
 * Frame: metres east (e) and north (n) of the Royal Dart Yacht Club; heading: the bow's compass bearing (radians).
 */

const deg = (d: number) => (d * Math.PI) / 180;

/** A type's figures (m): the published ones (docs/1967/patrol.md, E) and how long the model is drawn. */
export interface PatrolType {
  /** The project and its name in the West. */
  project: string;
  western: string;
  length: number;
  beam: number;
  draught: number;
  /** Built (years). */
  built: readonly [number, number];
  /** Her mast's top over her waterline (m): drawn, and kept under the jets' ceiling. */
  mastTop: number;
}

export const P122: PatrolType = { project: '122bis', western: 'Kronshtadt', length: 52.24, beam: 6.55, draught: 2.2, built: [1945, 1955], mastTop: 16.5 };
export const P183: PatrolType = { project: '183', western: 'P 6', length: 25.5, beam: 6.18, draught: 1.24, built: [1949, 1960], mastTop: 8.6 };

/** The crabbers, as the moored fleet draws them (src/render/afloat/fleet1967.ts: 10 m long, 3.4 m in the beam, 1.3 m draught). */
export const CRABBER = { ref: 10, beam: 3.4, draught: 1.3 } as const;

export type FlotillaKind = 'patrol-122' | 'patrol-183' | 'crabber';

/** One vessel of a group: where she lies and what she is. */
export interface FlotillaVessel {
  id: string;
  /** As the scenery's lists and a file's `hiddenVessels` know her. */
  name: string;
  kind: FlotillaKind;
  group: 'dartmouth' | 'kingswear';
  e: number;
  n: number;
  heading: number;
  length: number;
  beam: number;
  draught: number;
  /** A crabber that takes the mud: the waterline (m ODN) at which she sits on it. */
  bed?: number;
  /** A crabber's paint (0 blue, 1 red, 2 green: the fleet's three) and what is on her deck. */
  paint?: number;
  deck?: 'pots' | 'nets' | 'clear';
  /** The side (+1 starboard, −1 port) the wall is on: a patrol vessel's crabbers lie on it, her gangway goes to it. */
  land: number;
  /** A patrol vessel's number on her bows (invented; the small craft of the type carried numbers, not names). */
  pennant?: string;
}

/** A straight piece of quay wall: its face from a to b (land on the left going along it). */
export interface WallPiece {
  a: readonly [number, number];
  b: readonly [number, number];
}

/** The point `t` m along a wall from a, `off` m out into the water, and the wall's own bearing (radians). */
export function offWall(w: WallPiece, t: number, off: number): { e: number; n: number; bearing: number } {
  const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  const ue = (w.b[0] - w.a[0]) / L;
  const un = (w.b[1] - w.a[1]) / L;
  // The water is on the right going along: (un, −ue).
  return { e: w.a[0] + ue * t + un * off, n: w.a[1] + un * t - ue * off, bearing: Math.atan2(ue, un) };
}

/**
 * The Embankment's wall north of the Boat Float's bridge, as the data has it (src/app/geoLoader.ts townQuays: the piece
 * at bearing 6° from (-265.0, 417.0) to the bend at (-261.5, 449.8)), beside the garrison's post at Dartmouth station.
 * The deepest water along the Embankment's wall for her (docs/1967/patrol.md): 15 m north of the bridge, 65 m north of
 * the station pontoon and its jetty, 100 m from the helicopters' station off the Embankment.
 */
export const EMBANKMENT_WALL: WallPiece = { a: [-265.0, 417.0], b: [-261.5, 449.8] };

/** How far out from the wall each lies (m, to her middle line): two crabbers abreast, then the patrol vessel. */
export const DARTMOUTH_OFF = { inner: 2.4, outer: 6.6, patrol: 12.4 } as const;
/** Along the wall (m from its a) where the patrol vessel's middle lies. */
export const DARTMOUTH_AT = 23;

/** The lowest water any file plays at (m ODN, about a spring tide's low water at Dartmouth: the cruiser's test's). */
export const LOW_WATER_ODN = -2.4;

function dartmouth(): FlotillaVessel[] {
  const W = EMBANKMENT_WALL;
  const p = offWall(W, DARTMOUTH_AT, DARTMOUTH_OFF.patrol);
  const up = p.bearing;
  const down = p.bearing + Math.PI;
  const cr = (t: number, off: number, l: number) => ({ ...offWall(W, DARTMOUTH_AT + t, off), length: l, beam: (CRABBER.beam * l) / CRABBER.ref, draught: (CRABBER.draught * l) / CRABBER.ref });
  const a = cr(-3, DARTMOUTH_OFF.inner, 11);
  const b = cr(1.5, DARTMOUTH_OFF.outer, 11.5);
  return [
    { id: 'patrol-dartmouth', name: 'the garrison’s torpedo boat 41', kind: 'patrol-183', group: 'dartmouth', e: p.e, n: p.n, heading: down, land: 1, length: P183.length, beam: P183.beam, draught: P183.draught, pennant: '41' },
    { id: 'crabber-dartmouth-in', name: 'the crabber at the Embankment’s wall', kind: 'crabber', group: 'dartmouth', e: a.e, n: a.n, heading: up, land: -1, length: a.length, beam: a.beam, draught: a.draught, paint: 0, deck: 'pots' },
    { id: 'crabber-dartmouth-out', name: 'the crabber inside the torpedo boat', kind: 'crabber', group: 'dartmouth', e: b.e, n: b.n, heading: up, land: -1, length: b.length, beam: b.beam, draught: b.draught, paint: 1, deck: 'nets' },
  ];
}

/**
 * Kingswear: the railway's timber jetty (src/render/layout67/plan.ts WHARF_JETTY; its T-head, 32 m along a bearing of
 * 48°, faces the river to 318°), where coasters came alongside: deep water at the head (the bake: −8 m ODN at its face).
 * The submarine chaser lies to the head's outer face, her bow to 228°, and the crabbers lie outside her. Copied here as
 * figures (the game may not import the drawing's plan); tests/gull/flotilla.test.ts holds them to jettyParts().
 */
export const JETTY_HEAD = { e: 30.584, n: 170.895, along: 48, out: 318, halfWidth: 3.5, halfLength: 16 } as const;
/** From the head's outer face to each one's middle line (m): the submarine chaser, then two crabbers. */
export const KINGSWEAR_OFF = { patrol: 3.8, inner: 9.5, outer: 13.75 } as const;

function kingswear(): FlotillaVessel[] {
  const J = JETTY_HEAD;
  const ae = Math.sin(deg(J.along));
  const an = Math.cos(deg(J.along));
  const oe = Math.sin(deg(J.out));
  const on = Math.cos(deg(J.out));
  const pt = (t: number, off: number) => ({ e: J.e + oe * (J.halfWidth + off) + ae * t, n: J.n + on * (J.halfWidth + off) + an * t });
  const bow = deg(J.along + 180);
  const p = pt(-1, KINGSWEAR_OFF.patrol);
  const cr = (t: number, off: number, l: number) => ({ ...pt(t, off), length: l, beam: (CRABBER.beam * l) / CRABBER.ref, draught: (CRABBER.draught * l) / CRABBER.ref });
  const a = cr(-4, KINGSWEAR_OFF.inner, 11);
  const b = cr(1, KINGSWEAR_OFF.outer, 11.5);
  return [
    // Her bow to 228°: the jetty is on her port side.
    { id: 'patrol-kingswear', name: 'the garrison’s submarine chaser 138', kind: 'patrol-122', group: 'kingswear', e: p.e, n: p.n, heading: bow, land: -1, length: P122.length, beam: P122.beam, draught: P122.draught, pennant: '138' },
    { id: 'crabber-kingswear-in', name: 'the crabber outside the submarine chaser', kind: 'crabber', group: 'kingswear', e: a.e, n: a.n, heading: bow, land: -1, length: a.length, beam: a.beam, draught: a.draught, paint: 2, deck: 'pots' },
    { id: 'crabber-kingswear-out', name: 'the crabber outside the crabber', kind: 'crabber', group: 'kingswear', e: b.e, n: b.n, heading: bow, land: -1, length: b.length, beam: b.beam, draught: b.draught, paint: 0, deck: 'nets' },
  ];
}

/**
 * Where a crabber takes the mud (m ODN: her waterline then), from the baked ground under her keel and her draught
 * (tests/gull/flotilla.test.ts holds each to the bake within 0.15 m).
 */
export const FLOTILLA_BEDS: Readonly<Record<string, number>> = { 'crabber-dartmouth-in': -1.0, 'crabber-dartmouth-out': -1.65 };

/** Every vessel of the two groups. */
export const FLOTILLA: readonly FlotillaVessel[] = [...dartmouth(), ...kingswear()].map((v) => (FLOTILLA_BEDS[v.id] !== undefined ? { ...v, bed: FLOTILLA_BEDS[v.id] } : v));

/** Mother, the first time a gull comes within FLOTILLA_SAID_M of a group in free flight. */
export const FLOTILLA_SAID_M = 70;
export const FLOTILLA_LINE = 'The garrison’s navy, moored to the crab boats. Their sailors need a form to cross them. The crabs need none.';

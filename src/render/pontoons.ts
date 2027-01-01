import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './rdyc'; // Gull Britannia (agent landmarks2): the roofs' corrugated iron

/**
 * Piers, jetties and pontoons drawn in detail (they were plain boxes). A floating pontoon: black floats with
 * about 0.25 m of freeboard, a planked deck on top, fender strips along both sides, cleats every 4 m, held by
 * steel guide piles on alternate sides with a hoop that rides up and down them, and a gangway from its shore end
 * up to the bank that steepens as the tide falls. A fixed jetty: a planked deck at quay level on timber piles
 * driven into the bed, with cross beams and a rail. Sizes and spacings are typical of small-craft marinas, not
 * surveyed (E). The solid outline the boats meet is in src/sim/race/piers.ts.
 */

export interface PontoonPier {
  name: string | null;
  floating: boolean;
  line?: [number, number][];
  width?: number;
  poly?: [number, number][];
  /**
   * A named gangway: from the shore (e, n) to the pontoon (e, n); optionally its shore end's height (m ODN, else
   * the ground's), its width, and its style (side rails, or a white lattice truss as at Kingswear).
   */
  gangway?: { shore: [number, number]; pontoon: [number, number]; shoreY?: number; width?: number; style?: GangwayStyle };
  /** Gull Britannia: a roof over the deck (the railway's station pontoons of 1967), its eaves this high (m). */
  roof?: { height: number };
}

/**
 * Gull Britannia: a pitched roof over a floating pontoon's line (posts at the corners and every 4 m down both sides,
 * a valance under the eaves, two roof planes meeting at a ridge 1.2 m above the eaves), at the deck's level `deck`.
 */
function roofOver(line: [number, number][], half: number, deck: number, height: number, roofs: THREE.BufferGeometry[], posts: THREE.BufferGeometry[]): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 2) continue;
    const ue = (b[0] - a[0]) / L;
    const un = (b[1] - a[1]) / L;
    const eaves = deck + height;
    const ridge = eaves + 1.2;
    const over = 0.5;
    const w = half + over;
    // Roof planes: a quad each side, from the eaves to the ridge, a little past each end.
    const pos: number[] = [];
    const P = (along: number, across: number, y: number) => {
      const e = a[0] + ue * along + un * across;
      const n = a[1] + un * along - ue * across;
      return [e, y, -n];
    };
    // Gull Britannia (agent landmarks2): uv in metres along the line (u) and down the slope (v), for the corrugated
    // iron's texture (2 m a tile); the gables take the paint's plain tone at the texture's edge.
    const uv: number[] = [];
    for (const s of [-1, 1]) {
      const q0 = P(-0.4, s * w, eaves - 0.1);
      const q1 = P(L + 0.4, s * w, eaves - 0.1);
      const q2 = P(L + 0.4, 0, ridge);
      const q3 = P(-0.4, 0, ridge);
      pos.push(...q0, ...q1, ...q2, ...q0, ...q2, ...q3);
      const u0 = -0.2;
      const u1 = (L + 0.4) / 2;
      const v1 = Math.hypot(w, 1.3) / 2;
      uv.push(u0, v1, u1, v1, u1, 0, u0, v1, u1, 0, u0, 0);
    }
    // Gable ends, under the ridge.
    for (const at of [-0.4, L + 0.4]) {
      pos.push(...P(at, -w, eaves - 0.1), ...P(at, w, eaves - 0.1), ...P(at, 0, ridge));
      uv.push(0.02, 0.5, 0.02, 0.5, 0.02, 0.5);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    roofs.push(g);
    // Posts and the valance (white): a board along each side under the eaves.
    const yaw = -Math.atan2(ue, un);
    for (const s of [-1, 1]) {
      for (let d = 0.3; d <= L - 0.3 + 1e-6; d += Math.max(2, (L - 0.6) / Math.max(1, Math.round((L - 0.6) / 4)))) {
        const [x, , z] = P(d, s * (half - 0.25), 0);
        posts.push(new THREE.BoxGeometry(0.16, height, 0.16).translate(x!, deck + height / 2, z!));
      }
      const [x0, , z0] = P(L / 2, s * (half - 0.2), 0);
      posts.push(new THREE.BoxGeometry(0.06, 0.35, L + 0.6).rotateY(yaw).translate(x0!, eaves - 0.25, z0!));
    }
  }
}

/**
 * Gull Britannia (agent landmarks2): corrugated iron, 2 m by 2 m a tile: 26 corrugations (76 mm pitch) across u, sheets
 * lapped every 1.8 m down v, rust bleeding from the laps and the nail lines.
 */
function corrugatedTex(): THREE.Texture | undefined {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return canvasTex('pontoon-corrugated', 208, 128, (g) => {
    for (let x = 0; x < 208; x++) {
      const c = 0.5 + 0.5 * Math.cos((x / 8) * Math.PI * 2);
      // Gull Britannia: (oddments, item 13) iron that was galvanised once and has gone dull, no two sheets alike (0.6 m each);
      // at 44 to 74 of 255 it was the blackest thing in File 1's first frame.
      const sheet = [0, 9, -7, 4, 12, -3, 6][Math.floor(x / 64) % 7]! + (x % 64 < 2 ? -26 : 0);
      const v = Math.round(92 + 34 * c + sheet);
      g.fillStyle = `rgb(${v + 2}, ${v + 2}, ${v - 1})`;
      g.fillRect(x, 0, 1, 128);
    }
    // Rust: streaks down from the sheets' top edges and the odd sheet worse than its neighbours.
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(rnd() * 26) * 8 + 2;
      const y = Math.floor(rnd() * 2) * 64;
      const len = 10 + rnd() * 40;
      g.fillStyle = `rgba(${120 + Math.round(rnd() * 30)}, 70, 40, ${0.25 + rnd() * 0.3})`;
      g.fillRect(x, y, 3 + rnd() * 4, len);
    }
    g.fillStyle = 'rgba(30, 28, 26, 0.55)';
    g.fillRect(0, 0, 208, 2);
    g.fillRect(0, 64, 208, 2);
  });
}

/** Heights (m): floating pontoon deck top above the water, fixed jetty deck top (ODN), pile tops (ODN). */
export const PONTOON = {
  floatDeck: 0.42,
  floatBottom: -0.2,
  fixedDeck: 3.0,
  pileTop: 4.6,
  pileFoot: -8,
  cleatEvery: 4,
  guidePileEvery: 18,
  jettyPileEvery: 4,
};

let plankTex: THREE.Texture | undefined;
/** Deck planks across the deck, 0.15 m boards with gaps (a weathered timber or composite grey-brown). */
function plankTexture(): THREE.Texture | undefined {
  if (plankTex || typeof document === 'undefined') return plankTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 32;
  const g = c.getContext('2d')!;
  // 8 boards across 256 px: one texture repeat is 8 boards = 1.2 m along the deck.
  for (let i = 0; i < 8; i++) {
    const shade = 120 + ((i * 37) % 23);
    g.fillStyle = `rgb(${shade + 18}, ${shade + 8}, ${shade - 6})`;
    g.fillRect(i * 32, 0, 32, 32);
    g.fillStyle = 'rgba(40, 32, 24, 0.55)';
    g.fillRect(i * 32 + 30, 0, 2, 32);
    // Grain.
    g.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let k = 0; k < 4; k++) g.fillRect(i * 32 + 3 + k * 7, 0, 1, 32);
  }
  plankTex = new THREE.CanvasTexture(c);
  plankTex.colorSpace = THREE.SRGBColorSpace;
  plankTex.wrapS = plankTex.wrapT = THREE.RepeatWrapping;
  plankTex.anisotropy = 4;
  return plankTex;
}

/** A box along a segment: from a to b (e, n), `half` m either side, between heights y0 and y1; u runs along it in metres. */
function segmentBox(a: [number, number], b: [number, number], half: number, y0: number, y1: number, uScale = 1): THREE.BufferGeometry {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const g = new THREE.BoxGeometry(2 * half, y1 - y0, L);
  // Top face UVs: u along the length (in board repeats), v across.
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, ((pos.getZ(i) + L / 2) / 1.2) * uScale, (pos.getX(i) + half) / (2 * half));
  }
  g.rotateY(-Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI);
  g.translate((a[0] + b[0]) / 2, (y0 + y1) / 2, -(a[1] + b[1]) / 2);
  return g;
}

function cleatGeometry(): THREE.BufferGeometry {
  const base = new THREE.BoxGeometry(0.06, 0.05, 0.12);
  base.translate(0, 0.025, 0);
  const horn = new THREE.BoxGeometry(0.04, 0.035, 0.28);
  horn.translate(0, 0.07, 0);
  return mergeGeometries([base, horn])!;
}

/** How a gangway is drawn: side rails (the marinas'), or a white lattice truss (Kingswear's passenger pier). */
export type GangwayStyle = 'rails' | 'truss' | 'girder';

/**
 * Gull Britannia: the railway's steel pontoon bridge of 1928 (John Lysaght & Co.; Wikipedia, Dartmouth railway
 * station): wide enough for a vehicle, a plate girder each side, painted (dark green, E), a timber deck between, a
 * low handrail on each girder. Built along +z, 1 m long, as `makeGangway` does.
 */
function girderGangway(width: number): THREE.Group {
  const mesh = new THREE.Group();
  mesh.name = 'gangway';
  const paint = new THREE.MeshStandardMaterial({ color: 0x34433a, roughness: 0.7 });
  const tread = new THREE.MeshStandardMaterial({ color: 0x6b5a44, roughness: 0.92 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, 1).translate(0, 0, 0.5), tread);
  deck.name = 'gangway-deck';
  mesh.add(deck);
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    // The web of the girder, its top and bottom flanges, and a handrail on stanchions above it.
    parts.push(new THREE.BoxGeometry(0.12, 1.0, 1).translate((s * width) / 2, 0.3, 0.5));
    parts.push(new THREE.BoxGeometry(0.32, 0.06, 1).translate((s * width) / 2, 0.82, 0.5));
    parts.push(new THREE.BoxGeometry(0.32, 0.06, 1).translate((s * width) / 2, -0.2, 0.5));
    parts.push(new THREE.BoxGeometry(0.05, 0.05, 1).translate((s * width) / 2, 1.3, 0.5));
  }
  const girders = new THREE.Mesh(mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!, paint);
  girders.name = 'gangway-girder';
  girders.castShadow = true;
  mesh.add(girders);
  return mesh;
}

export interface Gangway {
  mesh: THREE.Group;
  /** Pontoon end (e, n) and shore end (e, n, y ODN). */
  from: { e: number; n: number };
  to: { e: number; n: number; y: number };
}

export interface Pontoons {
  /** Moves with the water (decks, floats, fenders, cleats, pile hoops). */
  floating: THREE.Group;
  /** Fixed to the land (piles, jetty decks, gangways). */
  fixed: THREE.Group;
  gangways: Gangway[];
  /** Tilt the gangways for the water level (m ODN). */
  update(waterLevelOdn: number): void;
}

/** Build every pier's detail. `groundAt(e, n)` is the ground (m ODN) as the picture draws it. */
export function buildPontoons(piers: readonly PontoonPier[], groundAt: (e: number, n: number) => number): Pontoons {
  const floating = new THREE.Group();
  floating.name = 'pontoons';
  const fixed = new THREE.Group();
  fixed.name = 'pontoons-fixed';
  const tex = plankTexture();
  const deckMat = new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : 0x8a7f70, map: tex ?? null, roughness: 0.92 });
  // Gull Britannia: as in 1967 (docs/1967/afloat.md): tarred timber sides, a timber rubbing strake, black iron
  // cleats and rings, timber piles and rails; no steel railings, no plastic floats.
  const floatMat = new THREE.MeshStandardMaterial({ color: 0x1f1d1a, roughness: 0.85 });
  const fenderMat = new THREE.MeshStandardMaterial({ color: 0x5a4a35, roughness: 0.9 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x26272a, roughness: 0.6, metalness: 0.3 });
  const pileMat = new THREE.MeshStandardMaterial({ color: 0x3e352b, roughness: 0.95 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x5b4a38, roughness: 0.9 });
  // Gull Britannia (agent landmarks2): corrugated iron, painted a dark grey long ago and streaked with rust, not a
  // pale even slab (the survey of December 2026: from the Embankment it read as a sheet of card). Colours E.
  const roofMat = new THREE.MeshStandardMaterial({ map: corrugatedTex() ?? null, color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
  const paintMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d0, roughness: 0.75 });
  const roofs: THREE.BufferGeometry[] = [];
  const posts: THREE.BufferGeometry[] = [];
  const decks: THREE.BufferGeometry[] = [];
  const floats: THREE.BufferGeometry[] = [];
  const fenders: THREE.BufferGeometry[] = [];
  const jettyDecks: THREE.BufferGeometry[] = [];
  const beams: THREE.BufferGeometry[] = [];
  const cleats: THREE.Matrix4[] = [];
  const guidePiles: THREE.Matrix4[] = [];
  const hoops: THREE.Matrix4[] = [];
  const jettyPiles: THREE.Matrix4[] = [];
  const rails: THREE.BufferGeometry[] = [];
  const gangways: Gangway[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  const along = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  for (const p of piers) {
    if (p.line && p.line.length >= 2) {
      const half = Math.max(0.6, (p.width ?? 2.4) / 2);
      let run = 0;
      for (let i = 0; i < p.line.length - 1; i++) {
        const a = p.line[i]!;
        const b = p.line[i + 1]!;
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.5) continue;
        const ue = (b[0] - a[0]) / L;
        const un = (b[1] - a[1]) / L;
        // Grow each segment by half the width at its ends so the joints are covered.
        const a2: [number, number] = [a[0] - ue * half * (i === 0 ? 0 : 1), a[1] - un * half * (i === 0 ? 0 : 1)];
        const b2: [number, number] = [b[0] + ue * half * (i === p.line.length - 2 ? 0 : 1), b[1] + un * half * (i === p.line.length - 2 ? 0 : 1)];
        const yaw = -Math.atan2(ue, un);
        const q = new THREE.Quaternion().setFromAxisAngle(up, yaw);
        if (p.floating) {
          floats.push(segmentBox(a2, b2, half - 0.05, PONTOON.floatBottom, PONTOON.floatDeck - 0.06));
          decks.push(segmentBox(a2, b2, half, PONTOON.floatDeck - 0.06, PONTOON.floatDeck));
          for (const s of [-1, 1]) {
            const off: [number, number] = [un * s * (half + 0.04), -ue * s * (half + 0.04)];
            fenders.push(segmentBox([a2[0] + off[0], a2[1] + off[1]], [b2[0] + off[0], b2[1] + off[1]], 0.05, PONTOON.floatDeck - 0.22, PONTOON.floatDeck - 0.04));
            for (let d = 1; d < L; d += PONTOON.cleatEvery) {
              const [ce, cn] = along(a, b, d / L);
              cleats.push(new THREE.Matrix4().compose(new THREE.Vector3(ce + un * s * (half - 0.15), PONTOON.floatDeck, -(cn - ue * s * (half - 0.15))), q, new THREE.Vector3(1, 1, 1)));
            }
          }
          // Guide piles on alternate sides, just outside the deck: fixed to the bed; a hoop rides on each.
          for (let d = (run % PONTOON.guidePileEvery) === 0 ? 2 : PONTOON.guidePileEvery - (run % PONTOON.guidePileEvery); d < L; d += PONTOON.guidePileEvery) {
            const k = Math.round((run + d) / PONTOON.guidePileEvery);
            const s = k % 2 === 0 ? 1 : -1;
            const [pe, pn] = along(a, b, d / L);
            const x = pe + un * s * (half + 0.3);
            const z = -(pn - ue * s * (half + 0.3));
            guidePiles.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (PONTOON.pileTop + PONTOON.pileFoot) / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, PONTOON.pileTop - PONTOON.pileFoot, 1)));
            hoops.push(new THREE.Matrix4().compose(new THREE.Vector3(x, PONTOON.floatDeck - 0.1, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
          }
        } else {
          jettyDecks.push(segmentBox(a2, b2, half, PONTOON.fixedDeck - 0.12, PONTOON.fixedDeck));
          beams.push(segmentBox(a2, b2, half - 0.1, PONTOON.fixedDeck - 0.42, PONTOON.fixedDeck - 0.12, 0));
          for (let d = 0; d <= L + 1e-6; d += PONTOON.jettyPileEvery) {
            const [pe, pn] = along(a, b, Math.min(1, d / L));
            for (const s of [-1, 1]) {
              const x = pe + un * s * (half - 0.15);
              const z = -(pn - ue * s * (half - 0.15));
              const foot = Math.min(PONTOON.fixedDeck - 0.5, groundAt(x, -z));
              jettyPiles.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (PONTOON.fixedDeck - 0.12 + foot - 0.5) / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, PONTOON.fixedDeck - 0.12 - foot + 0.5, 1)));
            }
          }
          // A rail along each side: posts every 2 m and a top rail (E).
          for (const s of [-1, 1]) {
            const off: [number, number] = [un * s * (half - 0.05), -ue * s * (half - 0.05)];
            rails.push(segmentBox([a2[0] + off[0], a2[1] + off[1]], [b2[0] + off[0], b2[1] + off[1]], 0.03, PONTOON.fixedDeck + 0.95, PONTOON.fixedDeck + 1.02, 0));
            for (let d = 0; d <= L; d += 2) {
              const [pe, pn] = along(a, b, d / L);
              const post = new THREE.BoxGeometry(0.06, 1.0, 0.06);
              post.translate(pe + off[0], PONTOON.fixedDeck + 0.5, -(pn + off[1]));
              rails.push(post);
            }
          }
        }
        run += L;
      }
      if (p.floating) {
        const g = p.gangway ? namedGangway(p.gangway, groundAt) : gangwayFor(p.line, half, groundAt);
        if (g) gangways.push(g);
        // Gull Britannia: a roof over the railway's station pontoons (1967): timber posts painted white, a white
        // valance, a pitched roof of corrugated iron (docs/1967/afloat.md; colours E).
        if (p.roof) roofOver(p.line, half, PONTOON.floatDeck, p.roof.height, roofs, posts);
      }
    } else if (p.poly && p.poly.length >= 3) {
      const shape = new THREE.Shape(p.poly.map(([e, n]) => new THREE.Vector2(e, n)));
      const top = p.floating ? PONTOON.floatDeck : PONTOON.fixedDeck;
      const depth = p.floating ? PONTOON.floatDeck - PONTOON.floatBottom : 0.8;
      // The top face's UVs are the shape's (e, n) in metres: planks of the deck texture, world-aligned.
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.2, uv.getY(i) / 1.2);
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, top - depth, 0);
      (p.floating ? decks : jettyDecks).push(geo);
      if (p.floating) {
        const g = p.gangway ? namedGangway(p.gangway, groundAt) : gangwayFromCorner(p.poly, groundAt);
        if (g) gangways.push(g);
      }
      if (!p.floating) {
        // Piles round the edge every 5 m.
        for (let i = 0; i < p.poly.length; i++) {
          const a = p.poly[i]!;
          const b = p.poly[(i + 1) % p.poly.length]!;
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          for (let d = 0; d < L; d += 5) {
            const [x, n] = along(a, b, d / L);
            const foot = Math.min(top - 1, groundAt(x, n));
            jettyPiles.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (top - depth + foot - 0.5) / 2, -n), new THREE.Quaternion(), new THREE.Vector3(1, top - depth - foot + 0.5, 1)));
          }
        }
      }
    }
  }

  const add = (group: THREE.Group, geos: THREE.BufferGeometry[], mat: THREE.Material, name: string) => {
    if (!geos.length) return;
    const g = mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x)).map((x) => { for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; }));
    if (!g) return;
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.receiveShadow = true;
    m.castShadow = true;
    group.add(m);
  };
  add(floating, decks, deckMat, 'pontoon-decks');
  add(floating, floats, floatMat, 'pontoon-floats');
  add(floating, fenders, fenderMat, 'pontoon-fenders');
  add(fixed, jettyDecks, deckMat, 'jetty-decks');
  add(fixed, beams, pileMat, 'jetty-beams');
  add(fixed, rails, railMat, 'jetty-rails');
  add(floating, roofs, roofMat, 'pontoon-roofs');
  add(floating, posts, paintMat, 'pontoon-roof-posts');
  const inst = (group: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[], name: string) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.name = name;
    im.castShadow = true;
    im.receiveShadow = true;
    group.add(im);
  };
  inst(floating, cleatGeometry(), steelMat, cleats, 'pontoon-cleats');
  inst(fixed, new THREE.CylinderGeometry(0.2, 0.22, 1, 8), pileMat, guidePiles, 'pontoon-piles');
  inst(floating, new THREE.TorusGeometry(0.26, 0.04, 6, 14).rotateX(Math.PI / 2), steelMat, hoops, 'pontoon-hoops');
  inst(fixed, new THREE.CylinderGeometry(0.15, 0.17, 1, 8), pileMat, jettyPiles, 'jetty-piles');
  // Gull Britannia: weed on the piles, green-brown from their feet up to about half-tide-and-a-bit (1 m ODN; E).
  const WEED_TOP = 1.0;
  const weed: THREE.Matrix4[] = [];
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const Qn = new THREE.Quaternion();
  for (const [list, r] of [[guidePiles, 0.235], [jettyPiles, 0.185]] as const) {
    for (const m of list) {
      m.decompose(P, Qn, S);
      const foot = P.y - S.y / 2;
      const top = Math.min(WEED_TOP, P.y + S.y / 2);
      if (top - foot < 0.2) continue;
      weed.push(new THREE.Matrix4().compose(new THREE.Vector3(P.x, (foot + top) / 2, P.z), Qn, new THREE.Vector3(r, top - foot, r)));
    }
  }
  inst(fixed, new THREE.CylinderGeometry(1, 1.05, 1, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0x4a5a3a, roughness: 1 }), weed, 'pile-weed');
  for (const g of gangways) fixed.add(g.mesh);

  let lastLevel = NaN;
  return {
    floating,
    fixed,
    gangways,
    update(level: number) {
      if (Math.abs(level - lastLevel) < 0.02) return;
      lastLevel = level;
      for (const g of gangways) placeGangway(g, level);
    },
  };
}

/**
 * The gangway of a floating pontoon: from whichever end of its line has the bank nearest beyond it (ground above
 * +1 m ODN within 30 m along the line), up to that bank. None if neither end has a bank close by.
 */
function gangwayFor(line: [number, number][], half: number, groundAt: (e: number, n: number) => number): Gangway | undefined {
  let best: Gangway | undefined;
  let bestD = Infinity;
  for (const [end, prev] of [[line[0]!, line[1]!], [line[line.length - 1]!, line[line.length - 2]!]] as const) {
    const L = Math.hypot(end[0] - prev[0], end[1] - prev[1]) || 1;
    const ue = (end[0] - prev[0]) / L;
    const un = (end[1] - prev[1]) / L;
    for (let d = 3; d <= 30; d += 1) {
      const e = end[0] + ue * d;
      const n = end[1] + un * d;
      const gnd = groundAt(e, n);
      if (gnd > 1.0) {
        if (d < bestD) {
          bestD = d;
          best = makeGangway({ e: end[0] - ue * 1.5, n: end[1] - un * 1.5 }, { e, n, y: gnd + 0.1 }, Math.min(1.1, 2 * half - 0.2));
        }
        break;
      }
    }
  }
  return best;
}

/** A pier's named gangway (PontoonPier.gangway). */
function namedGangway(g: NonNullable<PontoonPier['gangway']>, groundAt: (e: number, n: number) => number): Gangway {
  const y = g.shoreY ?? groundAt(g.shore[0], g.shore[1]) + 0.05;
  return makeGangway({ e: g.pontoon[0], n: g.pontoon[1] }, { e: g.shore[0], n: g.shore[1], y }, g.width ?? 1.2, g.style);
}

/**
 * A white lattice-truss gangway (Kingswear's passenger pier, from the owner's photographs; E: its depth, panel
 * length and members): a deck between two trusses of chords, posts and crossed diagonals in panels of about
 * 1.4 m. Built along +z, 1 m long, as `makeGangway` does: every member is drawn from its corners, so stretching
 * it to the span keeps the members' depth and the panels in proportion.
 */
function trussGangway(span: number, width: number): THREE.Group {
  const mesh = new THREE.Group();
  mesh.name = 'gangway';
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.55, side: THREE.DoubleSide });
  const tread = new THREE.MeshStandardMaterial({ color: 0x6d6a64, roughness: 0.9 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, 1).translate(0, 0, 0.5), tread);
  deck.name = 'gangway-deck';
  mesh.add(deck);
  const H = 1.45;
  const panels = Math.max(2, Math.round(span / 1.4));
  const pos: number[] = [];
  // A flat member in the plane x = cx (both faces drawn), from (y0, z0) to (y1, z1), `t` deep across the span.
  const member = (cx: number, y0: number, z0: number, y1: number, z1: number, t: number) => {
    const dy = y1 - y0;
    const dz = (z1 - z0) * span;
    const L = Math.hypot(dy, dz) || 1;
    // Half the depth, at right angles to the member (in metres, then back into the 1 m long frame).
    const ny = (dz / L) * (t / 2);
    const nz = (-dy / L) * (t / 2) / span;
    const a = [cx, y0 - ny, z0 - nz];
    const b = [cx, y1 - ny, z1 - nz];
    const c = [cx, y1 + ny, z1 + nz];
    const d = [cx, y0 + ny, z0 + nz];
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  for (const s of [-1, 1]) {
    const cx = (s * width) / 2;
    member(cx, H, 0, H, 1, 0.14);
    member(cx, 0.1, 0, 0.1, 1, 0.16);
    member(cx, 0.75, 0, 0.75, 1, 0.05);
    for (let k = 0; k <= panels; k++) member(cx, 0.1, k / panels, H, k / panels, 0.07);
    for (let k = 0; k < panels; k++) {
      member(cx, 0.12, k / panels, H - 0.02, (k + 1) / panels, 0.05);
      member(cx, H - 0.02, k / panels, 0.12, (k + 1) / panels, 0.05);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const truss = new THREE.Mesh(geo, white);
  truss.name = 'gangway-truss';
  truss.castShadow = true;
  mesh.add(truss);
  return mesh;
}

/** A gangway (1.1 m wide or less, with side rails; or a white truss) from a pontoon end to a point on the bank. */
function makeGangway(from: { e: number; n: number }, to: { e: number; n: number; y: number }, width = 1.1, style: GangwayStyle = 'rails'): Gangway {
  if (style === 'truss') return { mesh: trussGangway(Math.max(2, Math.hypot(to.e - from.e, to.n - from.n)), width), from, to };
  if (style === 'girder') return { mesh: girderGangway(width), from, to };
  const mesh = new THREE.Group();
  mesh.name = 'gangway';
  const steel = new THREE.MeshStandardMaterial({ color: 0x9ea4aa, roughness: 0.5, metalness: 0.6 });
  const tread = new THREE.MeshStandardMaterial({ color: 0x6d6a64, roughness: 0.9 });
  // Built along +z from the origin, 1 m long (scaled to the span): a treaded deck, and on each side a handrail,
  // a knee rail and posts about every 1.2 m (their thickness set for the span, which changes little with the tide).
  const span = Math.max(2, Math.hypot(to.e - from.e, to.n - from.n));
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 1).translate(0, 0, 0.5), tread);
  deck.name = 'gangway-deck';
  mesh.add(deck);
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    parts.push(new THREE.BoxGeometry(0.05, 0.05, 1).translate((s * width) / 2, 1.0, 0.5));
    parts.push(new THREE.BoxGeometry(0.04, 0.04, 1).translate((s * width) / 2, 0.5, 0.5));
    parts.push(new THREE.BoxGeometry(0.06, 0.18, 1).translate((s * width) / 2, 0.05, 0.5));
    const posts = Math.max(2, Math.round(span / 1.2) + 1);
    for (let k = 0; k < posts; k++) parts.push(new THREE.BoxGeometry(0.05, 1.0, 0.05 / span).translate((s * width) / 2, 0.5, k / (posts - 1)));
  }
  const rails = new THREE.Mesh(mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!, steel);
  rails.name = 'gangway-rail';
  mesh.add(rails);
  return { mesh, from, to };
}

/** The gangway of a floating pontoon drawn as an outline: from the corner nearest the bank (within 25 m), straight to it. */
function gangwayFromCorner(poly: [number, number][], groundAt: (e: number, n: number) => number): Gangway | undefined {
  let best: Gangway | undefined;
  let bestD = Infinity;
  const ce = poly.reduce((a, q) => a + q[0], 0) / poly.length;
  const cn = poly.reduce((a, q) => a + q[1], 0) / poly.length;
  for (const [e0, n0] of poly) {
    // Look outward from the pontoon (away from its centre) and to either side of that.
    const out = Math.atan2(e0 - ce, n0 - cn);
    for (const da of [0, -0.6, 0.6, -1.2, 1.2]) {
      const ue = Math.sin(out + da);
      const un = Math.cos(out + da);
      for (let d = 2; d <= Math.min(25, bestD - 1); d += 1) {
        const gnd = groundAt(e0 + ue * d, n0 + un * d);
        if (gnd > 1.0) {
          bestD = d;
          best = makeGangway({ e: e0, n: n0 }, { e: e0 + ue * d, n: n0 + un * d, y: gnd + 0.1 });
          break;
        }
      }
    }
  }
  return best;
}

/** Point a gangway from its pontoon end (the deck, at this water level) up to the bank. */
export function placeGangway(g: Gangway, waterLevelOdn: number): void {
  const a = new THREE.Vector3(g.from.e, waterLevelOdn + PONTOON.floatDeck, -g.from.n);
  const b = new THREE.Vector3(g.to.e, Math.max(g.to.y, waterLevelOdn + PONTOON.floatDeck), -g.to.n);
  const d = b.clone().sub(a);
  g.mesh.position.copy(a);
  g.mesh.scale.set(1, 1, d.length());
  // +z (the span) along a→b; up stays as near vertical as it can.
  g.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), d.clone().negate(), new THREE.Vector3(0, 1, 0)));
}

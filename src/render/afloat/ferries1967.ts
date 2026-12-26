import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { VesselKind, VesselState } from '../../sim/env/traffic';
import type { DeckLayout } from '../deckLoad';
import type { Hull } from '../vessels';
import { lettering, type VesselModels } from '../traffic';
import { buildM5Prop } from '../../gull/view/m5props';
import { FREEBOARD, HALF_LEN, RAMP_END, RAMP_HALF } from '../../gull/game/m5ferry';
import { gateOpen } from '../../gull/game/crew';
import { flagMotionReduced } from '../flagMotion';
import { setGate } from './floatingBridge1967';
import { float1967, syncFloat, tug1967 } from './lowerFerry1967';
import { gilbert1967 } from './gilbert1967';
import { blunt, bowWave } from './bowWave';
import { rds1967 } from './riverboats1967'; // Gull Britannia: (ships2) the Steamboat Company's boats have their own file

/**
 * The river's ferries and passenger boats as they were in June 1967 (docs/1967/afloat.md), drawn in place of
 * today's by the same traffic (src/render/traffic.ts, through `VesselModels`):
 * - the Higher Ferry is floating bridge No. 7, the one model File 5 draws (src/gull/view/m5props.ts);
 * - the Lower Ferry is a tug of the Hauley IV or V type and a numbered float of about six cars, white posts and
 *   rails, a timber deck, no chevrons, no boards, no radar;
 * - the passenger ferry is one of British Railways' two Gilberts: a long, low, black wooden launch with a saloon,
 *   a small wheelhouse and a buff funnel with a black top;
 * - the Steamboat Company's boats are white, with an open deck, a varnished wheelhouse, no funnel, and the
 *   company's R·D·S pennant.
 * Model frame as traffic.ts: x starboard, y up (0 the waterline), bow towards -z. Colours from the reference;
 * those it marks as assumptions stay assumptions.
 */

export { float1967, gilbert1967, tug1967 };

export const K67 = {
  black: 0x1c1d1f,
  bootRed: 0x7a2a20,
  antifouling: 0x6b1d1d,
  buff: 0xc9a96e,
  buffHouse: 0xd8b56a,
  white: 0xeeece4,
  hullWhite: 0xf2f1ec,
  varnish: 0x8a5a32,
  timberDeck: 0x7a6a52,
  scrubbed: 0xb59d78,
  awning: 0xefeee8,
  red: 0xc8102e,
  tarred: 0x26241f,
};

/** The point of the shell at station t (0 bow … 1 stern) that stands `y` high, on one side: found by halving. */
function shellAt(h: Pick<Hull, 'along'>, t: number, y: number, side: number): THREE.Vector3 {
  let lo = 0;
  let hi = 1;
  let p = h.along(1, side, 0, t, t, 1)[0]!;
  for (let k = 0; k < 14; k++) {
    const u = (lo + hi) / 2;
    p = h.along(u, side, 0, t, t, 1)[0]!;
    if (p.y < y) lo = u;
    else hi = u;
  }
  return p;
}

/** How far a name stands off the planking it is painted on (m): enough not to flicker, too little to see. */
const NAME_OFF = 0.012;

/**
 * A vessel's name in letters on both sides of her hull at z (her bow, as is usual), `drop` below the sheer there:
 * a strip that lies on the shell, following the bow's curve and the topsides' flare, reading towards the bow on
 * starboard and aft on port as a name does seen from either side. (Until December 2026 it was a flat board set at
 * the sheer's breadth amidships of the name: at the bow, where the hull narrows and flares, its forward end stood off
 * the planking. The owner: "Some boat names don't bond to the hull; they seem to float.") With no canvas (tests)
 * nothing is drawn.
 */
export function nameOnHull(g: THREE.Group, h: Pick<Hull, 'sheer' | 'along' | 'length'>, name: string, z: number, opts: { width: number; height?: number; drop?: number; colour?: string; font?: string }): void {
  const height = opts.height ?? 0.4;
  // (ships) The letters fit the strip: the canvas is 1,024 wide and as tall as the strip is in proportion, and letters of 150
  // on one 80 tall lost their heads and feet.
  const px = Math.min(150, Math.round((1.15 * 1024 * height) / opts.width));
  const m = lettering(name, opts.width, height, opts.colour ?? '#eeece4', opts.font ?? `700 ${px}px Georgia, serif`);
  if (!m) return;
  m.geometry.dispose();
  // Gull Britannia: (ships) both sides in one mesh: one draw a name, not two.
  m.geometry = mergeGeometries([-1, 1].map((s) => nameStrip(h, z, opts.width, height, opts.drop ?? 0.4, s)));
  g.add(m);
}

/** The strip a name is painted on: `width` along the hull about z, `height` tall, its middle `drop` below the sheer. */
export function nameStrip(h: Pick<Hull, 'sheer' | 'along' | 'length'>, z: number, width: number, height: number, drop: number, side: number, segs = 14): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const zz = z - width / 2 + width * f;
    const t = Math.min(0.995, Math.max(0.005, (zz + h.length / 2) / h.length));
    const mid = h.sheer(zz) - drop;
    for (const v of [0, 1]) {
      const p = shellAt(h, t, mid + (v - 0.5) * height, side);
      pos.push(p.x + side * NAME_OFF, p.y, p.z);
      // Left to right as read: towards the bow (-z) on starboard, aft on port.
      uv.push(side > 0 ? 1 - f : f, v);
    }
    if (i < segs) {
      const a = i * 2;
      // Facing outboard.
      if (side > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ------------------------------------------------------------------ the Higher Ferry

/** No. 7's model is File 5's, with y = 0 her deck: here lifted so that y = 0 is her waterline. */
export function bridge1967(): THREE.Group {
  const g = new THREE.Group();
  const no7 = buildM5Prop({ kind: 'floating_bridge', data: { crewed: true } } as unknown as Parameters<typeof buildM5Prop>[0]);
  no7.name = 'no7';
  no7.position.y = FREEBOARD;
  // Names the traffic view would read as its own ramps and lights: kept apart (the sync below moves them).
  no7.traverse((o) => {
    if (o.name === 'ramp-k' || o.name === 'ramp-d' || o.name === 'ramp-body' || o.name === 'lights') o.name = `no7:${o.name}`;
    // The chalk circle is File 5's alone.
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.RingGeometry) o.visible = false;
  });
  g.add(no7);
  g.add(bowWave(blunt(6, HALF_LEN - 0.95), 7, { double: true, heap: 2 }));
  // Cars in three lanes between the paddle boxes and the tower (her deck is clear of both there), passengers by
  // the kerbs: 18 cars when full, as she carried (Simplon).
  const deckL = 2 * HALF_LEN - 1;
  const slots = [-17.5, -12.5, -7.5, 7.5, 12.5, 17.5];
  const layout: DeckLayout = {
    deckY: FREEBOARD + 0.02,
    deckL,
    lanes: [-2.0, 0.4, 2.8].map((x) => ({ x, z: slots })),
    walks: [{ x: 4.3, y: 0 }, { x: -3.5, y: 0 }],
  };
  g.userData.deckLayout = layout;
  g.userData.no7 = true;
  return g;
}

const UPV = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3();
const B2 = new THREE.Vector3();
const Q = new THREE.Quaternion();

/** No. 7 under way and at her slips: paddles turning with her way, the prow towards the slip lowered on its chains. */
function syncBridge(body: THREE.Object3D, s: VesselState, slipAhead: boolean, dt: number): void {
  const no7 = body.getObjectByName('no7');
  if (!no7) return;
  const ud = no7.userData as { turn?: number };
  // Her paddles turn with her way through the water (wheel radius 1.7 m), forwards or astern.
  ud.turn = (ud.turn ?? 0) + (slipAhead ? 1 : -1) * (s.sog * dt) / 1.7;
  for (const c of no7.children) if (c.name === 'wheel') c.rotation.x = -ud.turn;
  const down = (s.ramp ?? 1) < 0.5;
  for (const [n, end] of [
    ['no7:ramp-k', 1],
    ['no7:ramp-d', -1],
  ] as const) {
    // (edge) Her gate there: when it runs is the game's (src/gull/game/crew.ts gateOpen), with the hand who has it.
    const gate = no7.getObjectByName(end > 0 ? 'gate-k' : 'gate-d');
    if (gate) setGate(gate, s.phase === 'berthed' && (end > 0) === slipAhead ? gateOpen({ berthed: true, since: s.deck?.since ?? Infinity, left: s.deck?.left ?? Infinity, calm: flagMotionReduced() }) : 0);
    const r = no7.getObjectByName(n);
    if (!r) continue;
    // ramp-k is at her model's bow (-z): lowered when the slip is ahead; ramp-d when it is astern.
    const lower = down && (end > 0) === slipAhead;
    const target = (lower ? -0.22 : 0.18) * end;
    r.rotation.x = dt > 0 ? r.rotation.x + (target - r.rotation.x) * Math.min(1, dt * 1.5) : target;
    const id = n.slice(4);
    const len = RAMP_END - HALF_LEN;
    for (const sd of [-1, 1]) {
      const ch = no7.getObjectByName(`chain:${id}:${sd}`);
      if (!ch) continue;
      B2.set(sd * (RAMP_HALF - 0.2), 0.15, -end * (len - 0.3)).applyEuler(r.rotation).add(r.position);
      A.set(sd * (RAMP_HALF - 0.2), 5.95, -end * (HALF_LEN - 0.6));
      ch.position.copy(B2);
      const dist = A.distanceTo(B2);
      Q.setFromUnitVectors(UPV, A.sub(B2).normalize());
      ch.quaternion.copy(Q);
      ch.scale.set(1, dist, 1);
    }
  }
}

// ------------------------------------------------------------------ the set

/** The river's boats of June 1967 for TrafficView.models. */
export const FERRIES_1967: VesselModels = {
  key: '1967',
  model(kind: VesselKind, length: number, beam: number, seed: number) {
    switch (kind) {
      case 'tug-float':
        return float1967(length, beam);
      case 'floating-bridge':
        return bridge1967();
      case 'passenger-ferry':
        return gilbert1967(length, beam, seed);
      case 'river-cruiser':
        return rds1967(length, beam, seed);
      default:
        return undefined;
    }
  },
  tug: (seed?: number) => tug1967(seed),
  sync(body, s, slipAhead, dt) {
    if (s.kind === 'floating-bridge') syncBridge(body, s, slipAhead, dt);
    else if (s.kind === 'tug-float') syncFloat(body, s);
  },
  ownCables: ['floating-bridge'],
};

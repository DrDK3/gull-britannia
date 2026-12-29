/**
 * The file's photographs. Section G keeps a file on every operation, and a file has photographs: a still of a person or
 * a place, black and white, with a typed caption under it. This is when a print is due, of whom or what, from where,
 * and what its caption says. Taking it (one small frame of the scene) and showing it are the view's and the
 * interface's business (gullScene.ts takePrint, ui/Print.tsx).
 *
 * - **The cast.** Each file has two or three people (or a gull, or a dog) the writing makes the player want to meet.
 *   Their shots are planned once, where they stand at the Ready gate (`Photographer.cast`), so the controller can take
 *   them while the Ready slip is up and nothing is running. The first time each one matters in play (the gull comes
 *   within SIGHTED_M with a clear line to them), the watcher queues a `print` event, as a mission queues a radio line.
 *   Never in File 1's lessons, at most one every GAP_S seconds, and never two of the same subject.
 * - **The end.** Each file's end sheet carries one print of how it ended (`endPrints`), from a spot chosen for that
 *   file, with a caption for each ending; and where the debrief reveals something that can be photographed, a second
 *   print of that ('reveal').
 *
 * - **The moment.** A file may keep one photograph of something that happens at its hour, wherever the gull is then
 *   (`Mission.moment`: File 6's last ferry, with Mother at the stern). It is a posed picture: the print says who
 *   stands where in it (`Staged`), the view puts them there for that one frame, and nothing in play is touched. So it
 *   can be taken at the Ready gate, an evening before it happens, and be on the screen on the minute on any machine.
 *   It is the debrief's print ('reveal') as well.
 *
 * Everything here is deterministic and DOM-free: the shots are found by a fixed search on the height grid and the
 * world's sight lines, from the mission's state. Nothing a player must know is only in a print: the caption is the
 * print's text alternative, and each line is said elsewhere too.
 */
import { LIGHTER9, type Mission9 } from './m9';
import { MARKET_PLAN, marketAt } from './market';
import { PASSAGES_YAW, passageAt } from './passages';
import type { Mission } from './mission';
import { tagOf, type CastId } from './story';
import { insideSolid2d, segmentHitsSolid, v3, type V3, type World } from './world';

export type PrintKind = 'cast' | 'end' | 'reveal';

/** Where the camera stands for a print, where it looks, and its lens (vertical field of view, degrees). */
export interface PrintShot {
  eye: V3;
  at: V3;
  fov: number;
  /** Leave the operative in the picture (a place, where she may be standing in it); a person's portrait hides her. */
  gull: boolean;
}

export interface Print {
  /** Unique within a run: `m1:borovsky`, `m1:end`, `m1:reveal`. */
  id: string;
  file: string;
  kind: PrintKind;
  /** The typed strip under the print. Also its text alternative. */
  caption: string;
  /** One line of the subject's own, in play: who says it (their radio label) and what. */
  line?: { speaker: string; text: string };
  shot: PrintShot;
  /** Who and what is stood where for this frame only (a file's moment). */
  stage?: readonly Staged[];
}

/** One of the mission's people (a guard or one of its other people, by id) or props, put somewhere for a photograph. */
export interface Staged {
  who: { person: string } | { prop: string };
  /** Feet, or the prop's own origin (h in metres above datum). */
  pos: V3;
  /** Compass heading (rad). */
  yaw: number;
  /** How a person stands (`Npc.anim`); 'idle' if not given. */
  anim?: string;
  /** Where the head is turned, right of the heading (rad). */
  headYaw?: number;
  /** (encore) A mug in the hand. */
  mug?: boolean;
  /** (encore) What a prop's own drawing reads (`Prop.data`), as it is to be for this frame: File 9's burst, a second old. */
  data?: Readonly<Record<string, unknown>>;
}

/** What a file says of its moment (`Mission.moment`): the picture. Its words are `MOMENT_PRINTS`. */
export interface Moment {
  /** What the print is of, as staged. */
  at: V3;
  /** The bearing from it to the camera to try first (compass, rad), and the framing, as a `Place` has them. */
  from: number;
  frame: number;
  dist: number;
  up: number;
  stage: readonly Staged[];
}

/** Whom or what a print is of. */
type Who = { guard: string } | { npc: string } | { ally: string } | { prop: string; up?: number } | { at: (m: Mission) => V3 };

interface Sitter {
  key: string;
  who: Who;
  caption: string;
  line?: [CastId, string];
  /** The height to fill (m) where the sitter is smaller than a person (a gull, a dog): the camera comes closer. */
  frame?: number;
  /**
   * handoff: (File 9) Stand them in their place for the print: at the Ready gate somebody a mile off is not drawn (the
   * people are drawn near the camera only), and Private Kulik's was of his deck.
   */
  stand?: boolean;
}

interface Place {
  who: Who;
  /** Caption for a complete run, and for a compromised one (the same if not given). */
  caption: string;
  lost?: string;
  /** (encore) And for one lost after the deed was done, when what the place shows has changed. */
  lostLate?: { when: (m: Mission) => boolean; caption: string };
  /** How much of the scene the print takes in at the subject (m, top to bottom). */
  frame: number;
  /** How far off the camera stands (m) and how far above the subject. */
  dist: number;
  up: number;
  /** The side to take it from (compass, degrees from the subject): else the operative's side, or the river's. */
  from?: number;
}

/** Within this of a subject (m), with a clear line, the subject has been seen. */
export const SIGHTED_M = 40;
/** At most one print in play this often (s of operation time). */
export const GAP_S = 15;
/** How often the watcher looks (s). */
const LOOK_S = 0.25;

/** One of the mission's other people as they stand now, for the one frame of a print. */
function standing(m: Mission, who: Who): Staged[] | undefined {
  const n = 'npc' in who ? m.npcs.find((x) => x.id === who.npc) : undefined;
  return n && [{ who: { person: n.id }, pos: { ...n.pos }, yaw: n.yaw, anim: n.anim }];
}

/** A portrait: the subject's height in the print (m, top to bottom), and the photographer's distance (m). */
const PORTRAIT = { frame: 4.2, dist: 13, up: 3.5 };

/** Each file's cast, in the order they are likely to matter. */
export const CAST_PRINTS: Record<string, Sitter[]> = {
  m1: [
    { key: 'borovsky', who: { guard: 'borovsky' }, caption: 'Subject: BOROVSKY, Pte. Sentry. With tea.', line: ['borovsky', 'Beautiful. Like Odessa, but wetter.'] },
    { key: 'clerk', who: { npc: 'clerk' }, caption: 'Subject: WIDGER, Mr. Finance Section. Lunch in progress.', line: ['clerk', 'I shall minute this.'] },
    { key: 'courier', who: { npc: 'courier' }, caption: 'Subject: UTKIN, Lance-Corporal. Courier. Less lunch.', line: ['utkin', 'Good day, madam. I should like one pasty, if you please.'] },
  ],
  m2: [
    { key: 'voronova', who: { guard: 'voronova' }, caption: 'Subject: VORONOVA, Lt. Adjutant. Good at her job.', line: ['voronova', 'That one has been on the same chimney for nine minutes. Gulls do not have nine minutes.'] },
    { key: 'marshal', who: { npc: 'general' }, caption: 'Subject: the MARSHAL. Greatcoat. June.' },
    { key: 'grushkov', who: { npc: 'grushkov' }, caption: 'Subject: GRUSHKOV, Col. Commandant. Six rows of ribbons.', line: ['grushkov', 'Wind. It was wind. Write that down.'] },
  ],
  m3: [
    { key: 'skipper', who: { npc: 'skipper' }, caption: 'Subject: TOZER, master of the Dorothy May. Not leaving her.', line: ['skipper', 'Tide was wrong for parades. Could have told them.'] },
    { key: 'sorokin', who: { guard: 'sorokin' }, caption: 'Subject: SOROKIN, Sgt. Binoculars.', line: ['sorokin', 'Yellow leg. Yellow leg. Pink leg. That is a different sort.'] },
    { key: 'photographer', who: { guard: 'photographer' }, caption: 'Subject: Kommandatura photographer. Also on duty.' },
  ],
  m4: [
    { key: 'wimbush', who: { ally: 'Mrs Wimbush' }, caption: 'Subject: Mrs WIMBUSH (herring gull). Heavy lifter.', line: ['wimbush', 'I’ve been saving this since Tuesday, dear.'], frame: 1.8 },
    { key: 'borovsky', who: { guard: 'borovsky' }, caption: 'Subject: BOROVSKY, Pte. Anti-Gull Section (strength: one).', line: ['borovsky', 'I have a net. I have never been so unhappy.'] },
    { key: 'marshal', who: { npc: 'general' }, caption: 'Subject: the MARSHAL, inspecting.', line: ['marshal', 'I was a private once. I also blamed birds.'] },
  ],
  m5: [
    { key: 'wimbush', who: { ally: 'Mrs Wimbush' }, caption: 'Subject: Mrs WIMBUSH, with the wheel.', line: ['wimbush', 'Walk it, dear. Nobody flies a tin.'], frame: 1.8 },
    { key: 'oberst', who: { prop: 'oberst', up: 0.25 }, caption: 'Subject: COMRADE COCO (dachshund). Permit holder. Carries the post.', line: ['krull', 'Coco. Sitz. …The travel permit is in her name. She does not sit for an escort.'], frame: 1.6 },
    { key: 'skipper', who: { npc: 'skipper' }, caption: 'Subject: TOZER, fisherman. Held for exchange.' },
  ],
  m6: [
    { key: 'mother', who: { npc: 'mother' }, caption: 'Subject: YEO, Third Officer, WRNS (retd). Known as Mother.', line: ['mother', 'The Committee has no preference, provided the result is the same. Neither, this evening, have I.'] },
    { key: 'pinhay', who: { npc: 'pinhay' }, caption: 'Subject: PINHAY, Mr. Keeper of the boom.', line: ['pinhay', 'Greased every Friday since 1940. Nobody asked. Nobody said stop.'] },
    { key: 'chaikin', who: { npc: 'chaikin' }, caption: 'Subject: CHAIKIN, Capt. Commanding S-197. Not amused.', line: ['chaikin', 'There is no bird. There cannot be a bird. We are a submarine.'] },
  ],
  m7: [
    { key: 'sinitsyn', who: { npc: 'sinitsyn' }, caption: 'Subject: SINITSYN, Snr Lt. Gunnery officer. Six years.', line: ['sinitsyn', 'Practice at eleven hundred. All guns. I have waited six years.'] },
    { key: 'drozdov', who: { npc: 'drozdov' }, caption: 'Subject: DROZDOV, Michman. Boatswain. The paint is his.', line: ['drozdov', 'Grey, Seaman. The same grey. There is only one grey.'] },
    { key: 'gristle', who: { ally: 'Gristle' }, caption: 'Subject: GRISTLE. Not asked.', line: ['gristle', 'Nobody asked. I’m on the tub anyway. Say nothing.'], frame: 1.8 },
  ],
  m9: [
    { key: 'kulik', who: { npc: 'kulik' }, caption: 'Subject: KULIK, Pte. Watchman, records lighter. With tea.', line: ['kulik', 'Fourteen thousand fines and one mug. I guard the mug.'], stand: true },
    { key: 'scope', who: { prop: 'scope', up: 1.2 }, caption: 'Subject: a post. Not on the chart.', frame: 2.6 },
    { key: 'skipper', who: { npc: 'skipper' }, caption: 'Subject: TOZER, fisherman. Forty pots down.' },
  ],
  // (archive) The archivist is under a vault, where no camera has room: his file has the men waiting for the van.
  m8: [
    { key: 'kulik', who: { npc: 'kulik' }, caption: 'Subject: KULIK, Pte. Waiting for the van.', line: ['kulik', 'Twenty-eight minutes past. Or eighteen. Twenty-eight.'] },
    { key: 'osipov', who: { npc: 'osipov' }, caption: 'Subject: OSIPOV, Pte. Thirty-six days.', line: ['osipov', 'Plymouth. Everything goes to Plymouth and nothing comes back.'] },
    { key: 'skipper', who: { npc: 'skipper' }, caption: 'Subject: TOZER, fisherman. After bass.' },
  ],
};

/** Each file's end sheet: one place, as the file left it. */
export const END_PRINTS: Record<string, Place> = {
  m1: { who: { prop: 'table', up: 0.8 }, caption: 'The table, Bayard’s Cove. 13.30 hrs. One dispatch short.', lost: 'The table, Bayard’s Cove. 13.30 hrs. Nothing missing.', frame: 7, dist: 15, up: 6 },
  m2: { who: { prop: 'stand', up: 2 }, caption: 'The reviewing stand. Parade dismissed, in part.', lost: 'The reviewing stand. Parade concluded as ordered.', frame: 16, dist: 30, up: 9 },
  m3: { who: { prop: 'dorothy:pot', up: 1 }, caption: 'The Dorothy May, low water. Tin recovered.', lost: 'The Dorothy May, low water. Tin removed.', frame: 12, dist: 24, up: 8 },
  // (look4) A metre higher: 2 m over her middle was inside her own casing, every line to it crossed another of her
  // hull's solids, and the print fell back to looking straight down from 45 m up (photographs.test looksAtSomething).
  m4: { who: { prop: 's197', up: 3 }, caption: 'S-197 alongside, Sandquay. One wheel short.', lost: 'S-197 alongside, Sandquay. Complete.', frame: 22, dist: 45, up: 10 },
  m5: { who: { prop: 'ferry', up: 1.5 }, caption: 'The Floating Bridge. One fisherman returned.', lost: 'The Floating Bridge. One fisherman returned, regardless.', frame: 20, dist: 40, up: 10 },
  m6: { who: { prop: 's197', up: 2 }, caption: 'The harbour mouth. S-197 at the boom.', lost: 'The harbour mouth. S-197 outward bound.', frame: 30, dist: 60, up: 14 },
  m7: { who: { prop: 'steam', up: 3 }, caption: 'Cruiser Protokol, the Range. 10.58 hrs. Tea: nil.', lost: 'Cruiser Protokol, the Range. 11.00 hrs. Practice as ordered.', frame: 30, dist: 62, up: 16 },
  m9: { who: { at: (m) => v3(LIGHTER9.e, LIGHTER9.n, m.world.waterLevel + LIGHTER9.stack + 1) }, caption: 'Off Warfleet, 21.45 hrs. Paper.', lost: 'Off Warfleet, 21.45 hrs. One lighter, fines, intact.', lostLate: { when: (m) => (m as Mission9).stage === 'after', caption: 'Off Warfleet, 21.45 hrs. Paper. One stick, still about.' }, frame: 26, dist: 55, up: 13 },
  // (archive) The Old Battery's seaward face, its three embrasures, from the water off it.
  m8: { who: { at: () => v3(...passageAt(6.4, 0), 17.6) }, caption: 'The Old Battery, 15.28 hrs. Out-tray: nil.', lost: 'The Old Battery, 15.28 hrs. One file to Plymouth.', frame: 14, dist: 32, up: 4, from: Math.round(((PASSAGES_YAW + Math.PI / 2) * 180) / Math.PI) },
};

/** The middle of the Pannier Market's Court House (e, n). */
const COURT_ROOM = marketAt((MARKET_PLAN.court.u0 + MARKET_PLAN.court.u1) / 2, (MARKET_PLAN.court.v0 + MARKET_PLAN.court.v1) / 2);

/** What a file's debrief reveals that can be photographed, beside the debrief. */
export const REVEAL_PRINTS: Record<string, Place> = {
  m1: { who: { at: (m) => v3(-282, 1150, m.world.cellTop(-282, 1150) + 2) }, caption: 'Sandquay. Berth reserved: S-197.', frame: 30, dist: 70, up: 12, from: 75 },
  m2: { who: { at: (m) => v3(-317, 400, m.world.waterLevel + 1) }, caption: 'The Boat Float. Every boat on the list.', frame: 30, dist: 55, up: 18 },
  // (look4, review 5 V-17) The College's river front, from the slope below it (141°, the way the front faces): the
  // point was in a courtyard behind it, with no clear line from anywhere, and the print fell back to looking straight
  // down on the courtyard's paving from 140 m: a grey blur. Now a point before the central block at half its height.
  m3: { who: { at: () => v3(-631.2, 992.0, 63) }, caption: 'The College. Mr Tozer within, with flask.', frame: 45, dist: 130, up: 10, from: 152 },
  // handoff: (market) the room above the market is the Court House's upper storey, in the yard's middle (its walls are
  // the market's scenery list, not the grids): the subject is at its windows, 1.2 m under the eaves
  // (or on the grid's top, where a bake before the market's has the Court House a block).
  m5: { who: { at: (m) => v3(...COURT_ROOM, Math.max(MARKET_PLAN.court.eaves - 1.2, m.world.cellTop(...COURT_ROOM) + 0.5)) }, caption: 'The Pannier Market. The room above it. Tuesdays.', frame: 22, dist: 45, up: 14 },
};

/**
 * The words of a file's moment: the caption in play, and on the end sheet for a complete run (`kept`) and for one lost
 * otherwise (`lost`); a line under it in play, unless the radio says it that same second (File 6's skipper does).
 */
export const MOMENT_PRINTS: Record<string, { caption: string; kept: string; lost: string; line?: [CastId, string] }> = {
  m6: {
    caption: 'The last ferry, 22.45. Mrs Yeo aboard. One suitcase.',
    kept: 'The last ferry, 22.45. Mrs Yeo aboard. Single ticket.',
    lost: 'The last ferry, 22.45. Mrs Yeo aboard. That part went to plan.',
  },
  // (encore, F-14) In play only for one who had her back to it (`Mission9.momentDue`); on the sheet for all who sank it.
  m9: {
    caption: 'Off Warfleet, 21.36. One lighter. Pte Kulik clear, with tea.',
    kept: 'Off Warfleet, 21.36. One lighter. Pte Kulik clear, with tea.',
    lost: 'Off Warfleet, 21.36. One lighter. The rest was entered as weather.',
    line: ['merriman', 'The pilot was looking the other way. One has enclosed a photograph.'],
  },
  // (latefiles) In play five seconds after the hit, on the way home from it; on the sheet for whoever hit it.
  m7: {
    caption: 'The galley ventilator, Protokol. One. Forty litres.',
    kept: 'The galley ventilator, Protokol. One. Forty litres.',
    lost: 'The galley ventilator, Protokol. One, late.',
  },
};

/** Which way `who` faces (compass, rad), where that is known: a portrait is taken from the front. */
export function facingOf(m: Mission, who: Who): number | undefined {
  if ('guard' in who) return m.guards.find((x) => x.id === who.guard)?.facingYaw();
  if ('npc' in who) return m.npcs.find((x) => x.id === who.npc)?.yaw;
  if ('ally' in who) return m.allies.find((x) => x.callsign === who.ally)?.yaw;
  return undefined;
}

/** Where `who` is now (its chest, or the prop's middle), or undefined if the file has no such thing. */
export function whereIs(m: Mission, who: Who): V3 | undefined {
  if ('at' in who) return who.at(m);
  if ('guard' in who) {
    const g = m.guards.find((x) => x.id === who.guard);
    return g ? v3(g.pos.e, g.pos.n, g.pos.h + 1.4) : undefined;
  }
  if ('npc' in who) {
    const p = m.npcs.find((x) => x.id === who.npc);
    return p ? v3(p.pos.e, p.pos.n, p.pos.h + (p.anim === 'sit' ? 1.0 : 1.4)) : undefined;
  }
  if ('ally' in who) {
    const a = m.allies.find((x) => x.callsign === who.ally);
    return a ? v3(a.pos.e, a.pos.n, a.pos.h + 0.15) : undefined;
  }
  const p = m.props.find((x) => x.id === who.prop);
  return p ? v3(p.pos.e, p.pos.n, p.pos.h + (who.up ?? 0)) : undefined;
}

/** Is a point where a camera cannot stand (in the scenery or a solid, or with no room beside it)? */
function buried(w: World, p: V3, room: number): boolean {
  for (const [de, dn] of [
    [0, 0],
    [room, 0],
    [-room, 0],
    [0, room],
    [0, -room],
  ] as const) {
    const top = w.cellTop(p.e + de, p.n + dn);
    if (!Number.isFinite(top) || p.h < top + room) return true;
  }
  return w.solids.some((s) => p.h >= s.h0 - room && p.h <= s.h1 + room && Math.hypot(s.e - p.e, s.n - p.n) < (s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hy)) + room);
}

/**
 * Find where to stand to photograph `at`: about `dist` off and `up` above it, on the first bearing (from `from`, turning
 * by 20° either way, then nearer and further) with a clear line to the subject and to a point a little below it, and
 * room for the camera. The lens is set so that `frame` metres at the subject fill the print top to bottom. Falls back
 * to straight overhead, which always has a line in the open.
 */
export function findShot(w: World, at: V3, from: number, frame: number, dist: number, up: number, gull: boolean): PrintShot {
  const below = v3(at.e, at.n, at.h - Math.min(1, frame * 0.15));
  for (const k of [1, 0.7, 1.35, 0.5]) {
    const d = dist * k;
    for (let i = 0; i < 18; i++) {
      const b = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((20 * Math.PI) / 180);
      const e = at.e + Math.sin(b) * d;
      const n = at.n + Math.cos(b) * d;
      const eye = v3(e, n, Math.max(at.h + up * k, w.cellTop(e, n) + 1.6));
      if (buried(w, eye, 0.5)) continue;
      if (!clearLine(w, eye, at) || !clearLine(w, eye, below)) continue;
      return { eye, at, fov: lens(frame, Math.hypot(eye.e - at.e, eye.n - at.n, eye.h - at.h)), gull };
    }
  }
  const eye = v3(at.e + 0.5, at.n - 2, Math.max(at.h + dist, w.cellTop(at.e, at.n) + dist));
  return { eye, at, fov: lens(frame, dist), gull };
}

/**
 * Nothing of the town between a camera and its subject (World.lineOfSight's rule), except the subject's own solid: a
 * table, a stand or a submarine is aimed at from outside, and the line to its middle ends inside it.
 */
export function clearLine(w: World, a: V3, b: V3): boolean {
  const d = Math.hypot(b.e - a.e, b.n - a.n, b.h - a.h);
  const steps = Math.max(2, Math.ceil(d / 0.4));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (t * d < 0.5 || (1 - t) * d < 0.5) continue;
    const h = a.h + (b.h - a.h) * t;
    if (w.cellTop(a.e + (b.e - a.e) * t, a.n + (b.n - a.n) * t) > h + 0.05) return false;
  }
  for (const s of w.solids) {
    if (s.sight === false) continue;
    const own = b.h >= s.h0 - 0.3 && b.h <= s.h1 + 0.3 && insideSolid2d(s, b.e, b.n);
    if (!own && segmentHitsSolid(s, a, b)) return false;
  }
  return true;
}

/** The vertical field of view (deg) that takes in `frame` metres at `d` metres, within what a lens can do. */
function lens(frame: number, d: number): number {
  return Math.min(60, Math.max(8, (2 * Math.atan(frame / 2 / Math.max(d, 1)) * 180) / Math.PI));
}

/** The bearing (rad, compass) from `a` to `b`. */
const bearing = (a: { e: number; n: number }, b: { e: number; n: number }) => Math.atan2(b.e - a.e, b.n - a.n);

/**
 * The file's photographer: plans the cast's prints at the Ready gate and, put in `mission.watchers`, queues each one as
 * a `print` event the first time its subject matters. DOM-free and deterministic; it draws on no generator.
 */
export class Photographer {
  /** The cast's prints, planned where everyone stands at the gate. */
  readonly cast: Print[];
  /** The file's moment, planned at the gate too, if it has one. */
  readonly moment: Print | undefined;
  /** The cast's prints already queued, by id. */
  readonly shown = new Set<string>();
  private readonly sitters: Sitter[];
  private nextLook = 0;
  private lastShown = -1e9;

  constructor(readonly m: Mission) {
    this.sitters = (CAST_PRINTS[m.id] ?? []).filter((s) => whereIs(m, s.who));
    // From the operative's side of them: the camera stands between the gull's start and the subject, where it can.
    const start = m.gull.pos;
    this.cast = this.sitters.map((s) => {
      const at = whereIs(m, s.who)!;
      // From in front of them where they face a way; else from the operative's side.
      const front = facingOf(m, s.who);
      return {
        id: `${m.id}:${s.key}`,
        file: m.id,
        kind: 'cast' as const,
        caption: s.caption,
        line: s.line ? { speaker: tagOf(s.line[0]), text: s.line[1] } : undefined,
        shot: this.portrait(s, at, front ?? bearing(at, start)),
        stage: s.stand ? standing(m, s.who) : undefined,
      };
    });
    const mo = m.moment();
    const words = MOMENT_PRINTS[m.id];
    this.moment = mo && words ? { id: `${m.id}:reveal`, file: m.id, kind: 'reveal', caption: words.caption, line: words.line && { speaker: tagOf(words.line[0]), text: words.line[1] }, shot: findShot(m.world, mo.at, mo.from, mo.frame, mo.dist, mo.up, false), stage: mo.stage } : undefined;
  }

  private portrait(s: Sitter, at: V3, from: number): PrintShot {
    const frame = s.frame ?? PORTRAIT.frame;
    const k = frame / PORTRAIT.frame;
    return findShot(this.m.world, at, from, frame, PORTRAIT.dist * k, PORTRAIT.up * k, false);
  }

  /**
   * (ninth, Z-19) A print the Ready gate had no time for is taken in play, and its shot was still the gate's: Captain
   * Chaikin's was of the berth his boat had left ten minutes before, grey water. This is the print with the camera set
   * for where its subject is now (the cast's; a moment is posed, and an end print is planned at the end).
   */
  asNow(p: Print): Print {
    const i = this.cast.findIndex((c) => c.id === p.id);
    const s = this.sitters[i];
    const at = s && whereIs(this.m, s.who);
    if (!s || !at) return p;
    return { ...p, shot: this.portrait(s, at, facingOf(this.m, s.who) ?? bearing(at, this.m.gull.pos)), stage: s.stand ? standing(this.m, s.who) : p.stage };
  }

  attach(): this {
    this.m.watchers.push(this);
    return this;
  }

  /** The cast print whose subject is due now, if any (one at a time, never in the lessons). */
  step(_dt: number): void {
    const m = this.m;
    if (!m.running || m.elapsed < this.nextLook) return;
    this.nextLook = m.elapsed + LOOK_S;
    // The file's moment, at its hour: whoever else was photographed just now, but never beside a turn of the story that
    // the player is reading or is down to read (D172): the turn first, then the print.
    const mo = this.moment;
    if (mo && !this.shown.has(mo.id) && m.momentDue()) {
      if (m.turnReading()) return;
      this.shown.add(mo.id);
      this.lastShown = m.elapsed;
      m.events.push({ type: 'print', print: mo });
      return;
    }
    if (m.inLessons() || m.elapsed - this.lastShown < GAP_S) return;
    const g = m.gull.pos;
    const eye = v3(g.e, g.n, g.h + 0.2);
    for (let i = 0; i < this.sitters.length; i++) {
      const p = this.cast[i]!;
      if (this.shown.has(p.id)) continue;
      const at = whereIs(m, this.sitters[i]!.who);
      if (!at || Math.hypot(at.e - eye.e, at.n - eye.n, at.h - eye.h) > SIGHTED_M || !m.lineOfSight(eye, at)) continue;
      this.shown.add(p.id);
      this.lastShown = m.elapsed;
      m.events.push({ type: 'print', print: p });
      return;
    }
  }

  /** The end sheet's print and the debrief's, as the file stands now, for the way it ended. */
  endPrints(outcome: 'complete' | 'compromised'): Print[] {
    const m = this.m;
    const out: Print[] = [];
    const g = m.gull.pos;
    for (const [kind, table] of [
      ['end', END_PRINTS],
      ['reveal', REVEAL_PRINTS],
    ] as const) {
      const pl = table[m.id];
      const at = pl && whereIs(m, pl.who);
      if (!pl || !at) continue;
      // From the side the operative is on, if she is near: else from the south-east, the river's side of the town.
      const from = pl.from !== undefined ? (pl.from * Math.PI) / 180 : Math.hypot(g.e - at.e, g.n - at.n) > 3 && Math.hypot(g.e - at.e, g.n - at.n) < 200 ? bearing(at, g) : (135 * Math.PI) / 180;
      out.push({ id: `${m.id}:${kind}`, file: m.id, kind, caption: outcome !== 'compromised' ? pl.caption : pl.lostLate?.when(m) ? pl.lostLate.caption : (pl.lost ?? pl.caption), shot: findShot(m.world, at, from, pl.frame, pl.dist, pl.up, kind === 'end') });
    }
    const words = MOMENT_PRINTS[m.id];
    if (this.moment && words && m.momentKept()) out.push({ ...this.moment, caption: outcome === 'compromised' ? words.lost : words.kept, line: undefined });
    return out;
  }
}

/**
 * When a file turns, and which place of free flight the gull is in, for the music (agent score67; agent overture). Pure:
 * it is told what stands (which orders are done, where the gull is, whether the moment is quiet) and tells the player,
 * which does what the plan has (score.ts): after a turn the music rests, and a place asks for its own section of the
 * suite next, the late one after dark. Nothing of the game's reads it.
 *
 * - A file's turn (`TURNS`): the one order after which the file is a different file. Once; asked for while it is
 *   news (`TURN_NEWS_S`), in the first quiet moment, and otherwise let go.
 * - The hour (free flight only): day or night, when it changes ('hour', 'hour:late').
 * - A place (`PLACES_WITH_MUSIC`, free flight only): when the gull has been in it `SETTLE_S`; the first time, and then
 *   not again for `PLACE_AGAIN_S`; and no two places' wishes within `PLACES_APART_S`.
 */
/** The order at which each file turns. File 2 has none: its band is on the lawn, and is the music. */
export const TURNS: Readonly<Record<string, readonly string[]>> = {
  m1: ['lunch', 'dispatch'],
  m3: ['boat', 'tin'],
  m4: ['wheel'],
  m5: ['film', 'circle'],
  m6: ['warrant', 'given'],
  m7: ['vent', 'code'],
  m8: ['file'],
  m9: ['board', 'in'],
};
export const TURN_NEWS_S = 40;
export const SETTLE_S = 4;
export const PLACE_AGAIN_S = 600;
export const PLACES_APART_S = 150;

/** Which of the gazetteer's places (src/gull/game/places.ts) are in which wish's country (score.ts PLACE_WISH). */
export const PLACES_WITH_MUSIC: Readonly<Record<string, readonly string[]>> = {
  place_town: ['bayards-fort', 'bayards-cove', 'lower-ferry-dartmouth', 'st-saviours', 'butterwalk', 'market', 'foss-street', 'higher-street', 'seven-stars', 'cherub', 'newcomen-road', 'above-town'],
  place_kingswear: ['rdyc', 'lower-ferry-kingswear', 'royal-dart', 'ferry-pontoon', 'kingswear-station', 'goods-yard', 'railway-wharf'],
  place_college: ['college'],
  place_castle: ['old-battery', 'dartmouth-castle', 'kingswear-castle', 'gallants-bower', 'warfleet'],
  place_creek: ['old-mill-creek', 'townstal', 'waterhead', 'hoodown', 'country'],
  place_range: ['mill-bay', 'daymark', 'mew-stone', 'sea'],
  place_yard: ['sandquay', 'noss', 'higher-ferry-dartmouth', 'higher-ferry-kingswear'],
};
const COUNTRY = new Map(Object.entries(PLACES_WITH_MUSIC).flatMap(([cue, ids]) => ids.map((id) => [id, cue] as const)));

export interface ScoreFacts {
  /** The operation. */
  file: string;
  /** Whether an order of the file is done. */
  done: (objective: string) => boolean;
  /** Where the gull is (places.ts Whereabouts id: a place, or the shore's). */
  place?: string;
  dark: boolean;
  /** Nothing on that music would go over: no lesson or its prompt, no warning, no turn waiting to be said, no alarm. */
  quiet: boolean;
}

export class ScoreWatch {
  private t = 0;
  private turned = false;
  private turnAt?: number;
  private was?: string;
  private since = 0;
  private placed = -1e9;
  /** Which hour's suite the player was last told of: the day's until it is told. */
  private late = false;
  private readonly heard = new Map<string, number>();

  /** A step of play. `ask` plays an entry and says whether it could; `giveWay` tells the player to give way. */
  step(dt: number, f: ScoreFacts, ask: (cue: string) => boolean, giveWay: () => void): void {
    this.t += dt;
    if (!f.quiet) giveWay();
    const marks = TURNS[f.file];
    if (marks && !this.turned) {
      if (this.turnAt === undefined && marks.some((o) => f.done(o))) this.turnAt = this.t;
      if (this.turnAt !== undefined) {
        if (this.t - this.turnAt > TURN_NEWS_S) this.turned = true;
        // Not on the sting's heels: that is the same second, and has a tune.
        else if (f.quiet && this.t - this.turnAt > 3 && ask(`turn_${f.file}`)) this.turned = true;
      }
    }
    if (f.file !== 'free') return;
    if (f.dark !== this.late && ask(f.dark ? 'hour:late' : 'hour')) this.late = f.dark;
    const cue = f.place ? COUNTRY.get(f.place) : undefined;
    if (cue !== this.was) {
      this.was = cue;
      this.since = this.t;
    }
    if (!cue || !f.quiet || this.t - this.since < SETTLE_S || this.t - this.placed < PLACES_APART_S || this.t - (this.heard.get(cue) ?? -1e9) < PLACE_AGAIN_S) return;
    if (ask(f.dark ? `${cue}:late` : cue)) {
      this.heard.set(cue, this.t);
      this.placed = this.t;
    }
  }
}

/**
 * The wirelesses about the harbour: where, and in which files (the bandstand's band and the wireless on the grass by it
 * are not heard together). Heard, not drawn: each is indoors, under an awning or among somebody's things.
 * Each is heard from its place by the stage's rules (audio.ts setWireless, placeMusic).
 */
export interface Wireless {
  id: string;
  e: number;
  n: number;
  h: number;
  /** (soundstage) Where it is heard from, if not from the set itself: a room's window on the street. How near it is goes by the set. */
  from?: { e: number; n: number; h: number };
  /** Not where the garrison's band is playing. */
  notWithBand?: boolean;
}
export const WIRELESSES: readonly Wireless[] = [
  // Among the deckchairs in Royal Avenue Gardens.
  { id: 'gardens', e: -312, n: 466, h: 4.6, notWithBand: true },
  // The back room of the Dolphin.
  { id: 'dolphin', e: -473, n: 444, h: 6, from: { e: -480.2, n: 441.5, h: 4 } },
  // The guarded post behind the Steam Packet at Kingswear.
  { id: 'post', e: 46.6, n: 57.3, h: 8, from: { e: 46.6, n: 57.3, h: 9.4 } },
  // A cabin with its hatch open, off the South Embankment.
  { id: 'cabin', e: -268, n: 250, h: 3 },
];
/** Whole within this (m), and gone at this. */
export const WIRELESS_NEAR = 3;
export const WIRELESS_EARSHOT = 34;

/** The nearest set to an ear: how near (0 to 1), which side of where it looks (-1 left to 1 right), and where it is. */
export function wirelessAt(ear: { e: number; n: number; h: number }, yaw: number, withBand: boolean): { near: number; pan: number; id?: string; at?: { e: number; n: number; h: number } } {
  let best: { near: number; pan: number; id?: string; at?: { e: number; n: number; h: number } } = { near: 0, pan: 0 };
  for (const w of WIRELESSES) {
    if (w.notWithBand && withBand) continue;
    const de = w.e - ear.e;
    const dn = w.n - ear.n;
    const d = Math.hypot(de, dn, w.h - ear.h);
    const near = 1 - Math.min(1, Math.max(0, (d - WIRELESS_NEAR) / (WIRELESS_EARSHOT - WIRELESS_NEAR)));
    if (near <= best.near) continue;
    const flat = Math.hypot(de, dn);
    best = { near, id: w.id, at: w.from ?? w, pan: flat < 0.5 ? 0 : Math.sin(Math.atan2(de, dn) - yaw) * Math.min(1, flat / 6) };
  }
  return best;
}

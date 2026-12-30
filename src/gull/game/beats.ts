/**
 * A file's own beats that the mission does not play itself: the Wing seen on the hotel roof before they are needed,
 * the whitewash for a Marshal, the courier's name; in File 2 the Wing's chatter around Mother's lines, the Marshal in
 * view, Borovsky with his mop and Mr Widger where his bench was. Each needs only a trigger on state the mission already
 * has, so it lives here, beside the narrator, and not in the mission: it reads the run (chronicle.ts) and says lines
 * from the story by id (story/m1.ts, m2.ts). Each beat plays once a run.
 *
 * The Wing are gulls: their lines are subtitles on the radio slot under their own names (Mother hears squawking).
 * Lines written `aloud` are said by the person in the scene, as a speech bubble. A line said aloud by 'garrison' is
 * the chorus: every soldier in the column or the stores chain who has no name of his own says it.
 *
 * No. 4 Section, the garrison's awkward squad (docs/story/bible.md), has a moment in every file here: the Starshina
 * and Private Lapin in the lane, and Gristle's verdicts on the new boy (1); the marching song and the re-form (2); the
 * Starshina right about the mud, and Lapin's speech (3); the clipboard and verse forty-one (4); the staff car (5); the
 * Starshina's salute and Gristle's amended report (6).
 *
 * DOM-free; it changes nothing that is played (the narrator test runs the pilots with it and without).
 */
import type { Chronicle, Happening } from './chronicle';
import { GuardState } from './guard';
import { ItemState } from './items';
import type { Mission } from './mission';
import { AllyState, MarchState } from './parade';
import { castFor, line, sittingBeat, type FileId } from './story';
import { v3 } from './world';

/**
 * Lines said after one of the mission's own, by the mission's beat id: which lines of which beat to say, all at once
 * or `gap` seconds apart. Heard as the mission's radio line (its `after`th, the first if not given) in Files 1 and 2;
 * from File 3 on, as the mission's own record that it played the beat (`hasPlayed`).
 */
const AFTER: Record<string, { beat: string; lines: number[]; after?: number; gap?: number }> = {
  'm1.complete': { beat: 'm1.gristle_passed', lines: [0] },
  'm2.miss': { beat: 'm2.miss', lines: [1] },
  'm2.held': { beat: 'm2.held', lines: [1] },
  'm2.broken': { beat: 'm2.broken', lines: [1, 2] },
  'm2.delivered': { beat: 'm2.delivered', lines: [1] },
  'm2.signalled': { beat: 'm2.signalled_noise', lines: [0] },
  'm3.boat_seven': { beat: 'm3.knee', lines: [0, 1], gap: 2.2 },
  'm4.crates_low': { beat: 'm4.verse', lines: [0, 1], gap: 2.4 },
  'm6.given': { beat: 'm6.salute', lines: [0, 1], gap: 3 },
};

/** The marching song (m2.song): verses of two lines, call and answer; then the Starshina and Lapin. */
const VERSES = 6;
/** Seconds between a call and its answer, between verses, and from Mother's word on the column to the first verse. */
const ANSWER = 2.4;
const VERSE_GAP = 20;
const SONG_DELAY = 10;
/** How near the column the gull must be to hear it (m). */
const SONG_RANGE = 60;
/** A soldier of the stores chain (File 4). */
const CHAIN = /^chain[0-9]$/;

/** The beats in Files 1 and 2 that nothing plays yet, and why (the report lists them). */
export const BEATS_NOT_YET: Record<string, string> = {
  'm2.tagged_grushkov': 'The Commandant is not a guard and cannot be tagged.',
  'm2.compromised': 'Needs a lockdown at the top of File 2’s alert ladder.',
};

/** (shakedown) On the station's roof, or just off it (m). */
const ROOF_TALK_M = 25;

/** The Royal Castle Hotel's roof, where the Wing roost (Files 1 and 2). */
const HOTEL = { e: -375, n: 390 };

export class FileBeats {
  /** Beat ids played this run, in order. */
  readonly played: string[] = [];
  private readonly later: { t: number; beat: string; lines?: number[] }[] = [];
  /** Single lines of a beat waiting their turn (a sequence). */
  private readonly queue: { t: number; id: string; n: number }[] = [];
  /** Poses held for a while by people this file put in the scene (the Starshina's salute), and what they go back to. */
  private readonly poses: { who: { anim: string }; until: number; then: string }[] = [];
  private shoutAt = -1e9;
  private shouts = 0;
  private sightCheck = 0;
  private verse = 0;
  private verseAt = Infinity;
  private readonly seen = new Set<string>();

  constructor(
    readonly m: Mission,
    readonly chronicle: Chronicle,
    readonly file: FileId | undefined,
  ) {}

  /** Play a beat (all its lines, or those listed) once a run. */
  play(id: string, lines?: number[]): void {
    if (this.played.includes(id)) return;
    this.played.push(id);
    // (sitting5) As `sequence`: a second sitting has its own lines for it, which may be fewer, or none. Reading the
    // first's here stopped the game at File 5's staff car (the mission has no line 1 for it there).
    for (const n of lines ?? (sittingBeat(id, this.m.sitting)?.lines ?? []).map((_, i) => i)) this.sayOne(id, n);
  }

  /** A beat's lines one at a time, `gap` seconds apart (all of them, or those listed), `delay` from now, once a run. */
  sequence(id: string, gap: number, lines?: number[], delay = 0): void {
    if (this.played.includes(id)) return;
    this.played.push(id);
    const t = this.m.elapsed + delay;
    // (sitting) In a second sitting its own lines for it, or none.
    (lines ?? (sittingBeat(id, this.m.sitting)?.lines ?? []).map((_, i) => i)).forEach((n, k) => this.queue.push({ t: t + k * gap, id, n }));
  }

  /** One line of a beat: on the radio, or over the speaker's head. */
  private sayOne(id: string, n: number): void {
    const l = sittingBeat(id, this.m.sitting)?.lines[n];
    if (!l) return;
    if (l.aloud) this.aloud(l.speaker, l.text);
    else this.m.sayLine(id, n);
  }

  /** A line said by someone in the scene: over their head. The garrison's chorus is said by every nameless soldier. */
  aloud(speaker: string, text: string): void {
    const m = this.m;
    const dur = Math.max(3.5, 2 + text.length / 18);
    if (speaker === 'garrison') {
      for (const mm of m.marchers) if (!castFor(mm.id)) mm.say(text, dur);
      for (const gd of m.guards) if (CHAIN.test(gd.id) && !castFor(gd.id)) gd.say(text, dur);
      return;
    }
    const gd = m.guards.find((x) => castFor(x.id) === speaker);
    if (gd) gd.say(text, dur);
    const n = m.npcs.find((x) => castFor(x.id) === speaker);
    if (n) n.speech = { text, t: dur };
    const mm = m.marchers.find((x) => castFor(x.id) === speaker);
    if (mm) mm.say(text, dur);
  }

  /** Whether the mission has played one of its own beats (Files 3 to 6 keep a record). */
  private missionPlayed(id: string): boolean {
    return (this.m as unknown as { hasPlayed?: (id: string) => boolean }).hasPlayed?.(id) ?? false;
  }

  /** The first time something holds: true once a run. */
  private first(key: string, cond: boolean): boolean {
    if (!cond || this.seen.has(key)) return false;
    this.seen.add(key);
    return true;
  }

  step(h: Happening[]): void {
    const t = this.m.elapsed;
    for (let i = this.later.length - 1; i >= 0; i--) {
      const l = this.later[i]!;
      if (t >= l.t) {
        this.later.splice(i, 1);
        // (shakedown) His word on the landing is for a gull still up there: it was said at the chips, half a minute late.
        if (l.beat === 'm1.gristle_down' && !this.m.perches.some((p) => p.id === 'station' && this.dist({ e: p.pos.e, n: p.pos.n }) < ROOF_TALK_M)) continue;
        this.play(l.beat, l.lines);
      }
    }
    for (let i = 0; i < this.queue.length; ) {
      const q = this.queue[i]!;
      if (t >= q.t) {
        this.queue.splice(i, 1);
        this.sayOne(q.id, q.n);
      } else i++;
    }
    for (let i = this.poses.length - 1; i >= 0; i--) {
      const p = this.poses[i]!;
      if (t >= p.until) {
        p.who.anim = p.then;
        this.poses.splice(i, 1);
      }
    }
    // After one of the mission's own lines, the rest of its beat (or another beat).
    const after = (a: { beat: string; lines: number[]; gap?: number }) => (a.gap ? this.sequence(a.beat, a.gap, a.lines) : this.play(a.beat, a.lines));
    const mine = Object.entries(AFTER).filter(([id]) => id.startsWith(this.file ?? '-'));
    for (const e of h) {
      if (e.kind !== 'radio' || e.mine) continue;
      for (const [id, a] of mine) if (e.text === line(id, a.after ?? 0)) after(a);
    }
    for (const [id, a] of mine) if (!this.played.includes(a.beat) && this.missionPlayed(id)) after(a);
    if (this.file === 'm1') this.fileOne(h, t);
    else if (this.file === 'm2') this.fileTwo(h, t);
    else if (this.file === 'm3') this.fileThree(t);
    else if (this.file === 'm4') this.fileFour();
    else if (this.file === 'm5') this.fileFive(t);
    else if (this.file === 'm6') this.fileSix(h, t);
  }

  private dist(p: { e: number; n: number; h?: number }): number {
    const g = this.m.gull.pos;
    return p.h === undefined ? Math.hypot(p.e - g.e, p.n - g.n) : Math.hypot(p.e - g.e, p.n - g.n, p.h - g.h);
  }

  private fileOne(h: Happening[], t: number): void {
    const m = this.m;
    const g = m.gull;
    // (sitting) All of this is the first Saturday's: who is who, and a new boy graded from a chimney.
    if (m.sitting === 2) return;
    if (g.isAirborne() && this.dist(HOTEL) < 40) this.play('m1.wing_watch');
    const sentry = m.guards.find((x) => x.id === 'borovsky');
    const paper = m.items.find((x) => x.kind === 'dispatch');
    if (paper && this.dist(paper.home.pos) < 120) this.play('m1.courier');
    const cook = m.npcs.find((x) => x.id === 'cook');
    if (cook && this.dist(cook.pos) < 25) this.play('m1.whitewash');
    // The baker's shout brings the sentry: everybody has gone to help.
    if (m.stats.shouts > this.shouts) this.shoutAt = t;
    this.shouts = m.stats.shouts;
    // No. 4 Section in the lane: the Starshina and Private Lapin, met close to, or pointed out after the tag.
    const starshina = m.npcs.find((x) => x.id === 'filin');
    if (starshina && this.dist(starshina.pos) < 30) this.play('m1.section');
    for (const e of h) {
      if (e.kind === 'objective' && e.id === 'scout' && e.state === 'done' && !this.played.includes('m1.whitewash')) this.later.push({ t: t + 20, beat: 'm1.whitewash' });
      if (e.kind === 'objective' && e.id === 'scout' && e.state === 'done') this.later.push({ t: t + 45, beat: 'm1.section' });
      // Gristle's verdicts on the new boy: basic training, graded from a chimney.
      if (e.kind === 'objective' && e.id === 'takeoff' && e.state === 'done') this.later.push({ t: t + 6, beat: 'm1.gristle_up' });
      if (e.kind === 'objective' && e.id === 'perch' && e.state === 'done') this.later.push({ t: t + 18, beat: 'm1.gristle_down' });
      if (this.first('fed', e.kind === 'food' && e.food.how === 'eaten')) this.later.push({ t: t + 8, beat: 'm1.gristle_fed' }, { t: t + 26, beat: 'm1.gristle_call' });
      if (this.first('hit', e.kind === 'hit' && (e.key === 'borovsky' || e.key === 'tea:borovsky'))) this.later.push({ t: t + 5, beat: 'm1.gristle_hit' });
      if (e.kind === 'food' && e.food.how === 'eaten') this.play('m1.food_is_ammunition');
      if (e.kind === 'guardState' && e.guard === sentry && t - this.shoutAt < 3 && (e.now === GuardState.Suspicious || e.now === GuardState.Investigate) && paper?.state === ItemState.Placed) this.play('m1.baker');
    }
  }

  private fileTwo(h: Happening[], t: number): void {
    const m = this.m;
    const g = m.gull;
    // (U-3) The Wing's welcome waits for the first strike: the first hit of the run, the leader's or the Wing's. At the
    // roost it came among the orders, nine lines in the first ten seconds.
    if (h.some((e) => e.kind === 'hit')) this.play('m2.wing_intro');
    for (const [id, beatId] of [
      ['borovsky', 'm2.borovsky'],
      ['clerk', 'm2.clerk'],
    ] as const) {
      const n = m.npcs.find((x) => x.id === id);
      if (n && this.dist(n.pos) < 30) this.play(beatId);
    }
    // (O-129) What the Adjutant is like, before the player could have a use for it (m2count.ts).
    if (h.some((e) => e.kind === 'objective' && e.id === 'scout' && e.state === 'done')) this.later.push({ t: t + 14, beat: 'm2.counts' });
    // The Marshal in view: a clear line to him within 150 m (looked for twice a second).
    const gen = m.npcs.find((x) => x.id === 'general');
    if (gen && !this.played.includes('m2.marshal_seen') && t >= this.sightCheck) {
      this.sightCheck = t + 0.5;
      const head = v3(gen.pos.e, gen.pos.n, gen.pos.h + 1.6);
      if (this.dist(head) < 150 && m.lineOfSight(g.eye(), head)) this.play('m2.marshal_seen');
    }
    // The Wing closed up behind the leader.
    const up = m.allies.filter((a) => a.state === AllyState.Follow);
    if (up.length && up.length === m.allies.length && up.every((a) => Math.hypot(a.pos.e - a.slotPosition(g).e, a.pos.n - a.slotPosition(g).n, a.pos.h - a.slotPosition(g).h) < 1.5)) this.play('m2.formed');
    for (const e of h) if (e.kind === 'grab' && e.item.kind === 'bun') this.play('m2.bun');
    this.song(t);
    // The re-form after a break: No. 4 Section, in its own time and its own style (parade.ts draws the style).
    if (m.marchers.some((x) => x.state === MarchState.Reform)) this.sequence('m2.re_formed', 1.5);
  }

  /** How near the gull the nearest man of the column is (m). */
  private nearColumn(): number {
    let d = Infinity;
    for (const mm of this.m.marchers) d = Math.min(d, this.dist(mm.pos));
    return d;
  }

  /** The marching song, as seven and a half hours have left it: a verse every so often while the column marches. */
  private song(t: number): void {
    const ms = this.m.marchers;
    const marching = ms.length > 0 && ms.every((x) => x.state === MarchState.March || x.state === MarchState.Halt);
    const near = marching && this.nearColumn() < SONG_RANGE;
    if (near && !this.played.includes('m2.section')) {
      this.play('m2.section');
      this.verseAt = t + SONG_DELAY;
    }
    if (!near || t < this.verseAt || this.verse > VERSES) return;
    const v = this.verse++;
    this.verseAt = t + VERSE_GAP;
    if (!this.played.includes('m2.song')) this.played.push('m2.song');
    // Six verses, call and answer; then the Starshina, and Lapin.
    const lines = [2 * v, 2 * v + 1];
    lines.forEach((n, k) => this.queue.push({ t: t + k * ANSWER, id: 'm2.song', n }));
  }

  private fileThree(t: number): void {
    const m = this.m;
    const colonel = m.npcs.find((x) => x.id === 'grushkov');
    if ((colonel && this.dist(colonel.pos) < 40) || t >= 150) this.sequence('m3.boots', 2.6);
    const party = m.guards.find((x) => x.id === 'corporal');
    if (party && this.dist(party.pos) < 45) this.sequence('m3.pep_talk', 2.2);
  }

  private fileFour(): void {
    if (this.played.includes('m4.section')) return;
    if (this.m.guards.some((x) => CHAIN.test(x.id) && this.dist(x.pos) < 30)) {
      this.play('m4.section');
      this.sequence('m4.clipboard', 2.2, undefined, 3);
    }
  }

  private fileFive(t: number): void {
    // (sitting5) With no lessons to hold it back, the car would be mentioned before Mother has said good morning.
    if (this.m.sitting === 2 && t < 25) return;
    const marshal = this.m.npcs.find((x) => x.id === 'general');
    if ((marshal && this.dist(marshal.pos) < 50) || t >= 90) this.play('m5.staff_car');
  }

  private fileSix(h: Happening[], t: number): void {
    const m = this.m;
    const starshina = m.npcs.find((x) => x.id === 'filin');
    if (starshina && this.dist(starshina.pos) < 35) this.play('m6.filin');
    // He salutes the gull as Borovsky reads his warrant (the line is m6.salute, after the mission's m6.given).
    if (starshina && this.first('salute', this.played.includes('m6.salute'))) {
      starshina.anim = 'salute';
      this.poses.push({ who: starshina, until: t + 5, then: 'attention' });
    }
    for (const e of h) {
      // Verse forty-one at the gate, a line at a time, twenty seconds after; Gristle's amended report after the chain.
      if (e.kind === 'objective' && e.id === 'given' && e.state === 'done') this.sequence('m6.verse', 2.4, undefined, 20);
      if (e.kind === 'objective' && e.id === 'chain' && e.state === 'done') this.later.push({ t: t + 8, beat: 'm6.passed' });
    }
  }
}

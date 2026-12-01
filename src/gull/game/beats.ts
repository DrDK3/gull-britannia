/**
 * A file's own beats that the mission does not play itself: the Wing seen on the hotel roof before they are needed,
 * the whitewash for a Marshal, the courier's name; in File 2 the Wing's chatter around Mother's lines, the Marshal in
 * view, Borovsky with his mop and Mr Widger where his bench was. Each needs only a trigger on state the mission already
 * has, so it lives here, beside the narrator, and not in the mission: it reads the run (chronicle.ts) and says lines
 * from the story by id (story/m1.ts, m2.ts). Each beat plays once a run.
 *
 * The Wing are gulls: their lines are subtitles on the radio slot under their own names (Mother hears squawking).
 * Lines written `aloud` are said by the person in the scene, as a speech bubble.
 *
 * DOM-free; it changes nothing that is played (the narrator test runs the pilots with it and without).
 */
import type { Chronicle, Happening } from './chronicle';
import { GuardState } from './guard';
import { ItemState } from './items';
import type { Mission } from './mission';
import { AllyState } from './parade';
import { beat, castFor, line, type FileId } from './story';
import { v3 } from './world';

/** Lines said after one of the mission's own, by the mission's beat id: which further lines of that beat to say. */
const AFTER: Record<string, { beat: string; lines: number[] }> = {
  'm2.miss': { beat: 'm2.miss', lines: [1] },
  'm2.held': { beat: 'm2.held', lines: [1] },
  'm2.broken': { beat: 'm2.broken', lines: [1, 2] },
  'm2.delivered': { beat: 'm2.delivered', lines: [1] },
  'm2.signalled': { beat: 'm2.signalled_noise', lines: [0] },
};

/** The beats in Files 1 and 2 that nothing plays yet, and why (the report lists them). */
export const BEATS_NOT_YET: Record<string, string> = {
  'm1.mackerel': 'Needs a hand from the wheelhouse, a mackerel item and a delayed finish.',
  'm1.sugar': 'Needs the sugar opportunity at the field kitchen (Design C1.3).',
  'm2.tagged_grushkov': 'The Commandant is not a guard and cannot be tagged.',
  'm2.banner_seen': 'Needs the banner and its guy-rope (Design C2.3).',
  'm2.banner_down': 'Needs the banner and its guy-rope (Design C2.3).',
  'm2.samovar': 'Needs the samovar errand (Design C2.2).',
  'm2.compromised': 'Needs a lockdown at the top of File 2’s alert ladder.',
};

/** The Royal Castle Hotel's roof, where the Wing roost (Files 1 and 2). */
const HOTEL = { e: -375, n: 390 };

export class FileBeats {
  /** Beat ids played this run, in order. */
  readonly played: string[] = [];
  private readonly later: { t: number; beat: string; lines?: number[] }[] = [];
  private shoutAt = -1e9;
  private shouts = 0;
  private sightCheck = 0;

  constructor(
    readonly m: Mission,
    readonly chronicle: Chronicle,
    readonly file: FileId | undefined,
  ) {}

  /** Play a beat (all its lines, or those listed) once a run. */
  play(id: string, lines?: number[]): void {
    if (this.played.includes(id)) return;
    this.played.push(id);
    const b = beat(id);
    for (const n of lines ?? b.lines.map((_, i) => i)) {
      const l = b.lines[n]!;
      if (l.aloud) this.aloud(l.speaker, l.text);
      else this.m.sayLine(id, n);
    }
  }

  /** A line said by someone in the scene: over their head. */
  aloud(speaker: string, text: string): void {
    const m = this.m;
    const gd = m.guards.find((x) => castFor(x.id) === speaker);
    if (gd) gd.say(text, 3.5);
    const n = m.npcs.find((x) => castFor(x.id) === speaker);
    if (n) n.speech = { text, t: 3.5 };
  }

  step(h: Happening[]): void {
    const t = this.m.elapsed;
    for (let i = this.later.length - 1; i >= 0; i--) {
      const l = this.later[i]!;
      if (t >= l.t) {
        this.later.splice(i, 1);
        this.play(l.beat, l.lines);
      }
    }
    // After one of the mission's own lines, the rest of its beat.
    for (const e of h) {
      if (e.kind !== 'radio' || e.mine) continue;
      for (const [id, a] of Object.entries(AFTER)) if (id.startsWith(this.file ?? '-') && e.text === line(id)) this.play(a.beat, a.lines);
    }
    if (this.file === 'm1') this.fileOne(h, t);
    else if (this.file === 'm2') this.fileTwo(h, t);
  }

  private dist(p: { e: number; n: number; h?: number }): number {
    const g = this.m.gull.pos;
    return p.h === undefined ? Math.hypot(p.e - g.e, p.n - g.n) : Math.hypot(p.e - g.e, p.n - g.n, p.h - g.h);
  }

  private fileOne(h: Happening[], t: number): void {
    const m = this.m;
    const g = m.gull;
    if (g.isAirborne() && this.dist(HOTEL) < 40) this.play('m1.wing_watch');
    const sentry = m.guards.find((x) => x.id === 'borovsky');
    const paper = m.items.find((x) => x.kind === 'dispatch');
    if (paper && this.dist(paper.home.pos) < 120) this.play('m1.courier');
    const cook = m.npcs.find((x) => x.id === 'cook');
    if (cook && this.dist(cook.pos) < 25) this.play('m1.whitewash');
    // The baker's shout brings the sentry: everybody has gone to help.
    if (m.stats.shouts > this.shouts) this.shoutAt = t;
    this.shouts = m.stats.shouts;
    for (const e of h) {
      if (e.kind === 'objective' && e.id === 'scout' && e.state === 'done' && !this.played.includes('m1.whitewash')) this.later.push({ t: t + 20, beat: 'm1.whitewash' });
      if (e.kind === 'food' && e.food.how === 'eaten') this.play('m1.food_is_ammunition');
      if (e.kind === 'guardState' && e.guard === sentry && t - this.shoutAt < 3 && (e.now === GuardState.Suspicious || e.now === GuardState.Investigate) && paper?.state === ItemState.Placed) this.play('m1.baker');
    }
  }

  private fileTwo(h: Happening[], t: number): void {
    const m = this.m;
    const g = m.gull;
    const roost = m.perches.find((p) => p.id === 'roost');
    if (roost && this.dist(roost.pos) < 40) this.play('m2.wing_intro');
    for (const [id, beatId] of [
      ['borovsky', 'm2.borovsky'],
      ['clerk', 'm2.clerk'],
    ] as const) {
      const n = m.npcs.find((x) => x.id === id);
      if (n && this.dist(n.pos) < 30) this.play(beatId);
    }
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
  }
}

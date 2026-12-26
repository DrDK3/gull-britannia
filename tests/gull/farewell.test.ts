/**
 * (farewell, W-4) At 22.45 the player sees Mother go, wherever the gull is, and the end sheet keeps it: File 6's posed
 * print (photographs.ts `Moment`, m6.ts `moment`). It is due on the minute on every seed with the warrant delivered and
 * on none without; it waits for a turn of the story that the player is reading and pushes none out; it is shown, by the
 * screen's own rule, or kept for the sheet; and its camera has a clear eye.
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { M6_WATER, Mission6 } from '../../src/gull/game/m6';
import { FERRY, FERRY_TRACK, M6, T_BROADCAST, T_FERRY } from '../../src/gull/game/m6route';
import { MOMENT_PRINTS, Photographer, clearLine, type Print } from '../../src/gull/game/photographs';
import { v3 } from '../../src/gull/game/world';
import { fresh, intoHisHand, review, theDoze, theMoonSide, theRing } from './m6pilot';
import { realTown } from './realtown';

const DT = 1 / 60;
const ID = 'm6:reveal';
interface Heard {
  t: number;
  print?: string;
  text?: string;
}

function file(seed: number): { m: Mission6; ph: Photographer; heard: Heard[]; to: (t: number, each?: () => void) => void } {
  const m = new Mission6(realTown(M6_WATER), seed).init();
  const ph = new Photographer(m).attach();
  const heard: Heard[] = [];
  m.start();
  const to = (t: number, each?: () => void) => {
    while (m.elapsed < t && !m.finished) {
      each?.();
      m.step(DT, NO_CONTROLS);
      for (const e of m.takeEvents()) {
        if (e.type === 'print') heard.push({ t: m.elapsed, print: e.print.id });
        else if (e.type === 'radio') heard.push({ t: m.elapsed, text: e.text });
      }
    }
  };
  return { m, ph, heard, to };
}
const deliver = (m: Mission6) => (m as unknown as { give(): void }).give();
/** Held in the air over the harbour, so that no turn is said to it. */
const flying = (m: Mission6) => () => {
  m.gull.spawn(v3(-150, 200, 60), 0, 0);
  m.gull.setMode(Mode.Air);
  m.gull.launched = true;
};
const printAt = (h: Heard[]) => h.filter((x) => x.print === ID).map((x) => x.t);

describe('Mother is seen to go', () => {
  it('the print is due at 22.45 on every seed with the warrant delivered, and the sheet keeps it', () => {
    for (const seed of [7, 1000, 8919, 16838, 24757, 32676]) {
      const { m, ph, heard, to } = file(seed);
      expect(ph.moment?.id).toBe(ID);
      to(T_FERRY - 60);
      deliver(m);
      to(T_FERRY - 0.5);
      expect(printAt(heard), `seed ${seed}: not before`).toEqual([]);
      expect(ph.endPrints('complete').map((p) => p.kind)).toEqual(['end']);
      to(T_FERRY + 25);
      const got = printAt(heard);
      expect(got, `seed ${seed}`).toHaveLength(1);
      expect(got[0]! - T_FERRY).toBeLessThan(0.5);
      const kept = ph.endPrints('complete').find((p) => p.kind === 'reveal')!;
      expect(kept.caption).toBe(MOMENT_PRINTS.m6!.kept);
      expect(kept.shot).toEqual(ph.moment!.shot);
      expect(ph.endPrints('compromised').find((p) => p.kind === 'reveal')!.caption).toBe(MOMENT_PRINTS.m6!.lost);
    }
    // Six seeds of File 6 to the ferry: 64 s on a CI machine with its part's other files beside it (26 December 2026),
    // against the 60 s every test has by default. The limit is for the machine, not for the game.
  }, 180_000);

  it('without the warrant the file is lost at the ferry: no print, in play or on the sheet', () => {
    for (const seed of [7, 1000, 8919]) {
      const { m, ph, heard, to } = file(seed);
      to(T_FERRY + 60);
      expect(m.lostTo).toBe('ferry');
      expect(printAt(heard)).toEqual([]);
      expect(ph.endPrints('compromised').map((p) => p.kind)).toEqual(['end']);
    }
  });

  it('(D172) the broadcast and the print due together: the broadcast is read first, whole, and then the print', () => {
    const { m, heard, to } = file(7);
    to(T_BROADCAST - 5);
    deliver(m);
    to(T_FERRY - 1, flying(m));
    expect(m.turnWaiting()).toBe(true);
    // Down on the nest's roof a second before the ferry goes.
    m.gull.spawn(v3(M6.hotel.e, M6.hotel.n, m.world.footAt(M6.hotel.e, M6.hotel.n) + 0.35), 0, 0);
    to(T_FERRY + 60);
    const said = (part: string) => heard.find((x) => x.text?.includes(part))?.t ?? Infinity;
    const [at] = printAt(heard);
    expect(said('raise it. Signed')).toBeLessThan(T_FERRY + 10);
    expect(said('They will.')).toBeLessThan(at!);
    expect(at! - T_FERRY).toBeLessThan(40);
  });

  it('(D172) a gull that never comes down sees the print on the minute, and still has the broadcast when it lands', () => {
    const { m, heard, to } = file(7);
    to(T_BROADCAST - 5);
    deliver(m);
    to(T_FERRY + 5, flying(m));
    expect(printAt(heard)[0]! - T_FERRY).toBeLessThan(0.5);
    expect(m.turnWaiting()).toBe(true);
    m.gull.spawn(v3(M6.hotel.e, M6.hotel.n, m.world.footAt(M6.hotel.e, M6.hotel.n) + 0.35), 0, 0);
    to(T_FERRY + 40);
    expect(heard.some((x) => x.text?.includes('raise it. Signed'))).toBe(true);
  });

  it('is of her: at the stern, clear of the pontoon and of the ferry as she lies, with a clear eye that is not looking down', () => {
    const { m, ph } = file(7);
    const p: Print = ph.moment!;
    const her = p.stage!.find((s) => 'person' in s.who && s.who.person === 'mother')!;
    const boat = p.stage!.find((s) => 'prop' in s.who)!;
    expect(clearLine(m.world, p.shot.eye, p.shot.at)).toBe(true);
    const flat = Math.hypot(p.shot.eye.e - p.shot.at.e, p.shot.eye.n - p.shot.at.n);
    expect(flat / Math.hypot(flat, p.shot.eye.h - p.shot.at.h)).toBeGreaterThan(0.8);
    expect(flat).toBeLessThan(20);
    // Out of doors: aft of the saloon, on the deck, inside her counter.
    const aft = Math.hypot(her.pos.e - boat.pos.e, her.pos.n - boat.pos.n);
    expect(aft).toBeGreaterThan(-FERRY.saloon.x0 + 0.3);
    expect(aft).toBeLessThan(FERRY.halfLen);
    expect(her.pos.h).toBeCloseTo(m.world.waterLevel + FERRY.deck, 5);
    // The camera is on the side she looks to.
    const to = Math.atan2(p.shot.eye.e - her.pos.e, p.shot.eye.n - her.pos.n);
    expect(Math.cos(to - her.yaw)).toBeGreaterThan(0.7);
    // Everyone the print stages is in the file.
    const ids = new Set([...m.guards, ...m.npcs, ...m.props].map((x) => x.id));
    for (const s of p.stage!) expect(ids.has('person' in s.who ? s.who.person : s.who.prop), JSON.stringify(s.who)).toBe(true);
  });

  it('the picture is what happens: at 22.45 she is out at the stern and the others are sitting in the saloon', () => {
    const { m, ph, to } = file(7);
    to(T_FERRY - 60);
    deliver(m);
    to(T_FERRY + 10);
    const c = FERRY_TRACK.at(m.fs);
    const rel = (p: { e: number; n: number }) => (p.e - c.e) * Math.sin(c.yaw) + (p.n - c.n) * Math.cos(c.yaw);
    const boat = ph.moment!.stage!.find((s) => 'prop' in s.who)!;
    const posed = ph.moment!.stage!.find((s) => 'person' in s.who && s.who.person === 'mother')!;
    const was = (posed.pos.e - boat.pos.e) * Math.sin(boat.yaw) + (posed.pos.n - boat.pos.n) * Math.cos(boat.yaw);
    expect(Math.abs(rel(m.mother.pos) - was)).toBeLessThan(0.15);
    for (const n of m.passengers) expect(n.anim).toBe('sit');
  });

  it('flown: the quiet way sees it for its four seconds, well before the sheet', () => {
    const f = fresh(1000);
    const ph = new Photographer(f.m).attach();
    let due = -1;
    let shown = 0;
    let first = -1;
    const step = f.p.step.bind(f.p);
    f.p.step = (c, q) => {
      step(c, q);
      const m = f.m;
      if (due < 0 && ph.shown.has(ID)) due = m.elapsed;
      // The screen's own rule (GullGame.stepPrint): no one noticing, no alert above the file's own rung, not the climax.
      const quiet = m.noticing().length === 0 && m.alert.level <= m.alert.standingLevel && !m.alert.roused && m.tension !== 2 && !(m.deadline && (m.deadlineLeft ?? 99) < 60);
      if (due >= 0 && quiet && !m.completed && shown < 4) {
        if (first < 0) first = m.elapsed;
        shown += DT;
      }
    };
    expect(theDoze(f) && intoHisHand(f) && theMoonSide(f) && theRing(f) && review(f), f.p.log.join('\n')).toBe(true);
    expect(due - T_FERRY).toBeLessThan(0.5);
    expect(first - T_FERRY).toBeLessThan(10);
    expect(shown).toBeGreaterThanOrEqual(4 - DT);
  });

  it('its words keep the house rules', () => {
    for (const w of Object.values(MOMENT_PRINTS)) {
      for (const c of [w.caption, w.kept, w.lost]) {
        expect(c.length, c).toBeLessThanOrEqual(70);
        expect(c, c).not.toMatch(/!/);
        expect(c, c).toMatch(/\.$/);
      }
      if (w.line) expect(w.line[1].length).toBeLessThan(140);
    }
  });
});

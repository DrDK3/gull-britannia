/**
 * (W-10, W-11; the sixth review) What a file says is said in order, and its last words are heard.
 *
 * The review's stranger had File 3's tin home in half a minute and then heard the file set up: the man on the tower,
 * the ring, the wall, "Home, Scrumpy", each said when the radio had room for it and its order long done; and the
 * skipper's name came after the turn. File 2's sheet came three seconds after the Order was aboard, over two of
 * Mother's lines, and every line of the Wing's was colour that a full radio dropped.
 *
 * Now a line with a `moot` test stays in the mission until the radio will read it at once (MOOT_LEAD_S), so that it can
 * still be let go; File 3 says "Received", then the skipper's name as he is taken, then whose typing put him on the
 * list; and File 2 flies home with the Wing's three last lines before its sheet (LAP). Played here by the stranger with
 * the narrator beside it, as the game has them.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { LAP } from '../../src/gull/game/m2';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { MOOT_LEAD_S } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { beat } from '../../src/gull/game/story';
import { realTown } from './realtown';
import { REVIEW_SEEDS, Stranger, layFile, readingTime } from './stranger';

const DT = 1 / 60;

function play(id: string, seed: number, cap: number) {
  const { m } = layFile(id, { seed });
  new Narrator(m).attach();
  const s = new Stranger(m);
  const done: Record<string, number> = {};
  const incidents: Record<string, number> = {};
  s.each = () => {
    for (const o of m.objectives)
      if (done[o.id] === undefined && o.state === 'done') {
        done[o.id] = m.elapsed;
        incidents[o.id] = m.alert.incidents;
      }
  };
  m.start();
  while (m.running && m.elapsed < cap) s.play(Math.min(cap, m.elapsed + 5));
  return { m, s, done, incidents };
}

const text = (id: string, n: number) => beat(id).lines[n]!.text;
const airedAt = (s: Stranger, line: string) => s.aired.find((a) => a.text === line)?.t ?? -1;

describe('a line that may be moot is not said until it will be read (W-10)', () => {
  const fresh = () => {
    const m = new Mission3(realTown(M3_WATER), 7).init();
    m.start();
    m.takeEvents();
    return m;
  };
  const stepFor = (m: Mission3, s: number, said: string[]) => {
    for (let t = 0; t < s; t += DT) {
      m.step(DT, NO_CONTROLS, false);
      for (const e of m.takeEvents()) if (e.type === 'radio') said.push(e.text);
    }
  };

  it('waits in the mission behind the opening, and goes on the air as the radio comes free', () => {
    const m = fresh();
    const said: string[] = [];
    const line = 'A line that may be moot, and is not.';
    m.say('Mother', line, 5, undefined, () => false);
    expect(m.radioHeld).toBe(1);
    // The opening is two lines, about seventeen seconds of reading: not yet at five.
    stepFor(m, 5, said);
    expect(said).not.toContain(line);
    stepFor(m, 14, said);
    expect(said).toContain(line);
    expect(MOOT_LEAD_S).toBeLessThanOrEqual(1);
  });

  it('is let go, unsaid, if it is moot by then', () => {
    const m = fresh();
    const said: string[] = [];
    let moot = false;
    const line = 'A line that may be moot, and is.';
    m.say('Mother', line, 5, undefined, () => moot);
    stepFor(m, 5, said);
    moot = true;
    stepFor(m, 20, said);
    expect(said).not.toContain(line);
    // (The file's own lines go on waiting and being said behind it: the tower's man is on the radio by now.)
    expect(said).toContain(text('m3.sorokin', 0));
  });
});

describe('File 3 is said in order (W-10)', () => {
  it('nothing sets the file up once the tin is home; then "Received", the skipper’s name, and the list', () => {
    const { m, s, done } = play('m3', REVIEW_SEEDS[0]!, 300);
    const home = done.home!;
    expect(home).toBeGreaterThan(0);
    expect(m.outcome).toBe('complete');
    // The lines that set the file up, and the one that sends the tin home: none heard after it is there.
    const setUp = [text('m3.sorokin', 0), text('m3.sorokin', 1), text('m3.wall', 0), text('m3.nets', 0), text('m3.got_tin', 0), text('m3.boat', 1), text('m3.tagged', 0), text('m3.tagged', 1)];
    for (const a of s.aired) if (a.t > home) expect(setUp, `${a.t.toFixed(1)} s: ${a.text}`).not.toContain(a.text);
    // The ending: received, the man named as he is taken, and then the turn.
    const received = airedAt(s, text('m3.home', 0));
    const named = airedAt(s, text('m3.taken', 2));
    const list = airedAt(s, text('m3.home', 1));
    expect(received).toBeGreaterThanOrEqual(home);
    expect(received - home).toBeLessThan(6);
    expect(named).toBeGreaterThan(received);
    expect(list).toBeGreaterThan(named);
    // And the turn is read before the sheet is up.
    expect(list + readingTime(text('m3.home', 1))).toBeLessThan(m.elapsed + 0.5);
    expect(s.aired.filter((a) => a.text === text('m3.home', 1))).toHaveLength(1);
  });
});

describe('File 2 flies home before its sheet (W-11)', () => {
  it('Mother’s lines are read, then Old Nelson, Mrs Wimbush and the Padre’s grace; nothing on the sheet changes', () => {
    const { m, s, done, incidents } = play('m2', REVIEW_SEEDS[0]!, 300);
    const aboard = done.deliver!;
    expect(aboard).toBeGreaterThan(0);
    expect(m.outcome).toBe('complete');
    const mother = airedAt(s, text('m2.delivered', 0));
    const wing = [0, 1, 2].map((n) => airedAt(s, text('m2.home', n)));
    expect(mother).toBeGreaterThanOrEqual(aboard);
    expect(wing[0]).toBeGreaterThan(mother + readingTime(text('m2.delivered', 0)) - 0.5);
    expect(wing[1]).toBeGreaterThan(wing[0]!);
    expect(wing[2]).toBeGreaterThan(wing[1]!);
    // The grace is read before the sheet, and the sheet is not kept waiting past the cap.
    expect(wing[2]! + readingTime(text('m2.home', 2))).toBeLessThan(m.elapsed + 0.5);
    expect(m.elapsed - aboard).toBeLessThan(LAP.cap + 3.5);
    // Nothing the flight home could do is on the sheet: no eye is on duty, and the Order is not missed.
    expect(m.guards.every((g) => g.offDuty)).toBe(true);
    expect(m.stats.theftDiscovered).toBe(false);
    expect(m.alert.incidents).toBe(incidents.deliver);
    // The Wing's last words are short enough to read in flight, and nobody shouts.
    for (const l of beat('m2.home').lines) {
      expect(l.text.length).toBeLessThanOrEqual(60);
      expect(l.text).not.toContain('!');
      expect(l.priority).not.toBe('flavour');
    }
  });
});

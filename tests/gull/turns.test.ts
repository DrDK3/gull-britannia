/**
 * (V-5, the fifth review) The story's turns wait to be read. "I've seen their list. It's in my handwriting." (File 3),
 * "Nobody sold us, Scrumpy. We were minuted." (File 5) and File 6's broadcast were said while the player steered home.
 * Now each waits (Mission.sayTurn) until the gull is on its feet or perched and the radio is quiet, or the file ends;
 * none is dropped.
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { Item } from '../../src/gull/game/items';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { M5_WATER, Mission5 } from '../../src/gull/game/m5';
import { M6_WATER, Mission6 } from '../../src/gull/game/m6';
import { T_BROADCAST, T_FERRY } from '../../src/gull/game/m6route';
import type { DropPoint, Mission } from '../../src/gull/game/mission';
import { MessageBus, momentIsUrgent, radioPriorityOf } from '../../src/gull/app/messages';
import { v3 } from '../../src/gull/game/world';
import { realTown } from './realtown';

const DT = 1 / 60;
const HANDWRITING = 'It’s in my handwriting';

/** Step, keeping every radio line said. */
function step(m: Mission, secs: number, said: string[]): void {
  for (let i = 0; i < Math.round(secs / DT); i++) {
    m.step(DT, NO_CONTROLS);
    for (const e of m.takeEvents()) if (e.type === 'radio') said.push(e.text);
  }
}

function file3(): Mission3 {
  const m = new Mission3(realTown(M3_WATER), 7).init();
  m.start();
  m.skipTutorial();
  m.lessonsSkipped = true;
  return m;
}

/** The tin home, as the nest takes it, with the gull in the air over the roofs. */
function tinHomeInFlight(m: Mission3): void {
  const g = m.gull;
  g.spawn(v3(-330, 290, 40), 0, 0);
  g.setMode(Mode.Air);
  g.launched = true;
  m.tin.take();
  (m as unknown as { onItemDelivered(i: Item): void }).onItemDelivered(m.tin);
}

/**
 * Keep the gull up, as a player steering would: 40 m, or 25 m over what is under it. (Hands off, File 6's wind takes it
 * onto the hill behind Kingswear, where the ground is above 40 m: put back at 40 m there it was on its feet, and the
 * broadcast was said to it.)
 */
function keepFlying(m: Mission): void {
  const g = m.gull;
  g.spawn(v3(g.pos.e, g.pos.n, Math.max(40, m.world.cellTop(g.pos.e, g.pos.n) + 25)), g.yaw, 0);
  g.setMode(Mode.Air);
  g.launched = true;
}

describe('the story’s turns wait to be read (V-5)', () => {
  it('File 3: the list in Mother’s handwriting waits while the gull flies, and is said once it is down and the radio quiet', () => {
    const m = file3();
    const said: string[] = [];
    tinHomeInFlight(m);
    // (ninth) As long as a player might be steering: by LAST_WORDS_3.flying the file is ending, and it is said then.
    for (let s = 0; s < 14; s++) {
      keepFlying(m);
      step(m, 1, said);
    }
    expect(m.objectiveState('home')).toBe('done');
    expect(said.some((t) => t.includes(HANDWRITING))).toBe(false);
    expect(m.turnWaiting()).toBe(true);
    // Down on the nest.
    // Down on the nest: said once the radio is quiet, or as the file ends (the tin home and the gull on the nest).
    m.gull.spawn(v3(m.home.pos.e, m.home.pos.n, m.home.pos.h + 0.35), 0, 0);
    let at = -1;
    for (let s = 0; s < 30 && at < 0; s += 1 / 60) {
      step(m, 1 / 60, said);
      if (said.some((t) => t.includes(HANDWRITING))) at = s;
    }
    expect(at).toBeGreaterThanOrEqual(0);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(said.filter((t) => t.includes(HANDWRITING))).toHaveLength(1);
    expect(m.turnWaiting()).toBe(false);
  });

  it('a turn still waiting when the file ends is said then, not dropped', () => {
    const m = file3();
    const said: string[] = [];
    tinHomeInFlight(m);
    keepFlying(m);
    step(m, 1, said);
    expect(said.some((t) => t.includes(HANDWRITING))).toBe(false);
    m.compromise(1);
    step(m, 0.1, said);
    expect(said.filter((t) => t.includes(HANDWRITING))).toHaveLength(1);
  });

  it('a turn waits for a quiet radio even with the gull on its feet', () => {
    const m = file3();
    const said: string[] = [];
    m.gull.spawn(v3(m.home.pos.e, m.home.pos.n, m.home.pos.h + 0.35), 0, 0);
    step(m, 15, said);
    m.say('mother', 'A line that takes a while to read, said just now, so that the radio is not yet quiet when the turn comes.');
    m.sayTurn(() => m.say('mother', 'TURN'));
    step(m, 2, said);
    expect(said).not.toContain('TURN');
    step(m, 30, said);
    expect(said).toContain('TURN');
    expect(m.completed).toBe(false);
  });

  /**
   * (lastfiles, D46) A turn waiting while the radio has only colour on it is said as the gull comes down: the colour
   * goes (it is in the log), and the turn is heard within 10 s, as the player reads it (the controller's message bus).
   */
  const CHATTER = [
    'Gristle here. I once followed a trawler to Brixham and back for a single herring. It was worth it.',
    'Mrs Wimbush says the weather is closing in, and that she has said so since Tuesday.',
    'Old Nelson would like it known that he can see perfectly well out of the left one.',
  ];

  /** Step the file with the controller's message bus beside it; what the bus shows on the radio, and when. */
  function withBus(m: Mission): { bus: MessageBus; shown: { t: number; text: string }[]; run: (secs: number, until?: () => boolean) => void } {
    const bus = new MessageBus();
    const shown: { t: number; text: string }[] = [];
    let last = -1;
    const run = (secs: number, until?: () => boolean) => {
      for (let i = 0; i < Math.round(secs / DT); i++) {
        m.step(DT, NO_CONTROLS);
        const batch = m.takeEvents();
        bus.now = m.elapsed;
        const urgent = momentIsUrgent(batch, m.deadlineLeft, m.completed, m.clockUrgentS);
        for (const e of batch) {
          if (e.type === 'radio') bus.radio(e.speaker, e.text, radioPriorityOf(e.priority, urgent));
          else if (e.type === 'colourOff') bus.dropColour();
        }
        bus.step(DT);
        const r = bus.view.radio;
        if (r && r.id !== last) {
          last = r.id;
          shown.push({ t: m.elapsed, text: r.text });
        }
        if (until?.()) return;
      }
    };
    return { bus, shown, run };
  }

  /** The turn waiting, the gull flying with colour on the radio, then down: seconds until the turn's line is shown. */
  function heardAfterLanding(m: Mission, turnLine: string, down: () => void): number {
    const { bus, shown, run } = withBus(m);
    expect(m.turnWaiting()).toBe(true);
    keepFlying(m);
    run(0.5);
    for (const c of CHATTER) m.say('gristle', c, 5, 'flavour');
    keepFlying(m);
    run(1);
    // Colour said, on the air or waiting behind what is.
    expect(bus.log.filter((l) => CHATTER.includes(l.text))).toHaveLength(CHATTER.length);
    down();
    const t0 = m.elapsed;
    run(30, () => shown.some((s) => s.text.includes(turnLine)));
    const at = shown.find((s) => s.text.includes(turnLine));
    expect(at, shown.map((s) => `${s.t.toFixed(1)} ${s.text}`).join('\n')).toBeTruthy();
    // The colour is still in the log.
    for (const c of CHATTER) expect(bus.log.some((l) => l.text === c)).toBe(true);
    return at!.t - t0;
  }

  it('(D46) File 3: the list in Mother’s handwriting is heard within 10 s of the gull coming down, the colour gone', () => {
    const m = file3();
    // The opening's lines read (a bus of its own here), so that only the colour is between the gull and its turn.
    m.takeEvents();
    m.radioCleared();
    tinHomeInFlight(m);
    const s = heardAfterLanding(m, 'Received.', () => m.gull.spawn(v3(m.home.pos.e, m.home.pos.n, m.home.pos.h + 0.35), 0, 0));
    expect(s).toBeLessThan(10);
  });

  it('(D46) File 5: "We were minuted" begins within 10 s of the gull coming down, the colour gone', () => {
    const m = new Mission5(realTown(M5_WATER), 7).init();
    m.start();
    m.skipTutorial();
    m.lessonsSkipped = true;
    m.takeEvents();
    m.radioCleared();
    keepFlying(m);
    m.film.take();
    (m as unknown as { onItemDelivered(i: Item, d: DropPoint): void }).onItemDelivered(m.film, m.pot);
    const pot = m.pot.pos;
    const s = heardAfterLanding(m, 'Received.', () => m.gull.spawn(v3(pot.e, pot.n, pot.h + 0.2), 0, 0));
    expect(s).toBeLessThan(10);
  });

  it('(D46) File 6: Mother’s broadcast is heard within 10 s of the gull coming down, the colour gone', () => {
    const m = new Mission6(realTown(M6_WATER), 7).init();
    m.start();
    m.skipTutorial();
    m.lessonsSkipped = true;
    const said: string[] = [];
    while (m.elapsed < T_BROADCAST + 1) {
      keepFlying(m);
      step(m, 1, said);
    }
    m.takeEvents();
    m.radioCleared();
    const office = m.perchOf('office');
    const s = heardAfterLanding(m, 'All stations', () => m.gull.spawn(v3(office.pos.e, office.pos.n, office.pos.h + 0.35), 0, 0));
    expect(s).toBeLessThan(10);
  });

  // Review 6, W-9: the stranger never came down, the ferry went without the warrant, and in the second after "That is
  // that" the radio said the broadcast, Golubev's bearing and Mother on the Committee.
  it('(W-9) File 6 lost at the ferry with the broadcast still waiting: the file’s middle is not said over its loss', () => {
    const m = new Mission6(realTown(M6_WATER), 7).init();
    m.start();
    m.skipTutorial();
    m.lessonsSkipped = true;
    const said: string[] = [];
    while (m.elapsed < T_FERRY + 10 && !m.finished) {
      keepFlying(m);
      step(m, 1, said);
    }
    expect(m.lostTo).toBe('ferry');
    expect(m.hasPlayed('m6.lost_ferry')).toBe(true);
    expect(m.turnWaiting()).toBe(false);
    for (const middle of ['m6.broadcast', 'm6.golubev', 'm6.resign']) expect(m.hasPlayed(middle), middle).toBe(false);
    expect(said.some((x) => x.includes('All stations'))).toBe(false);
    expect(said.some((x) => x.includes('That is that'))).toBe(true);
  }, 120_000);
});

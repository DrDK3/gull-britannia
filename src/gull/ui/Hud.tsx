import { useEffect, useLayoutEffect, useRef } from 'react';
import type { GameState, GullGame } from '../app/game';
import { STAND_EASY } from '../game/coach';
import { fmtTime } from '../game/mission';
import { CAST, castFor } from '../game/story';
import { windSide } from '../game/weather';
import { Keys } from './keys';
import { SightingPlate, sightingSaid } from './FieldBook';
import { OrderPlate, orderSaid } from './OrdersPaper';
import { MedalToast } from './MedalCase';
import { PrintFigure } from './Print';
import { medalById, titleOf, type Award } from '../game/medals';
import { Sign, type SignId } from './Sign';

const TONE_CLASS: Record<string, string> = { good: 'gb-good', food: 'gb-food', warn: 'gb-warn', bad: 'gb-bad', info: 'gb-info' };
/** Each tone has a sign as well as a colour (the tick is drawn: see Sign.tsx; the rest are in the typewriter). */
const TONE_SIGN: Record<string, string> = { food: '+', warn: '?', bad: '!', info: '·' };
const toneSign = (tone: string) => (tone === 'good' ? <Sign id="tick" /> : <span aria-hidden="true">{TONE_SIGN[tone]}</span>);

/** "Just a gull" and the three steps away from it: a shape and a tone for each, beside the words. */
const CONSPICUOUS: Record<string, { sign: SignId; tone: string }> = {
  'just a gull': { sign: 'ring', tone: 'good' },
  odd: { sign: 'diamond', tone: 'info' },
  conspicuous: { sign: 'triangle', tone: 'warn' },
  'very conspicuous': { sign: 'triangle-solid', tone: 'bad' },
};
/** The alert ladder's rungs above calm: a sign and a tone for each. */
const RUNGS = [
  { sign: '?', tone: 'warn' },
  { sign: '!', tone: 'bad' },
  { sign: '!!', tone: 'bad' },
];

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * The wind mark: an arrow showing which way the air is going past the gull (up the dial is ahead), its strength in
 * knots and the day's wind in words, and a gust on its way, a second or two before it reaches the gull. The gust is
 * told by a word, a sign and a heavier edge, never by colour alone.
 */
export function WindMark({ w, hidden = false }: { w: NonNullable<GameState['hud']['wind']>; hidden?: boolean }) {
  const kn = Math.round(w.kn);
  const side = windSide(w.fromRel);
  const gust = w.gustIn !== undefined;
  // In a lee the day's name would contradict the number beside it, so the plate says where the gull is instead.
  const word = w.sheltered ? 'Sheltered' : w.word;
  const say = `Wind ${kn} knots, ${word.toLowerCase()}, ${side.toLowerCase()}${gust ? `. Gust in ${Math.max(1, Math.round(w.gustIn!))} seconds` : ''}`;
  // On the quiet HUD, wind that is not worth a decision is said to a screen reader as before, and not drawn.
  if (hidden) return <div className="gb-sr" role="img" aria-label={say} data-wind-quiet="" />;
  return (
    <div className={`gb-plate gb-wind ${gust ? 'gb-wind-gusting' : ''}`} data-hud="wind" role="img" aria-label={say}>
      <span className="gb-wind-dial" aria-hidden="true">
        <i style={{ transform: `rotate(${(w.fromRel + Math.PI).toFixed(3)}rad)` }} />
      </span>
      <span className="gb-wind-text">
        <span className="gb-wind-line">
          {/* Two groups, each kept whole, so that a narrow window breaks the line between them; the dot between them
              hangs in the gap, and is cut off when the second group starts a line (it used to lead that line). */}
          <span className="gb-nw">
            <span className="gb-label">Wind</span> <b>{kn}</b> kn
          </span>{' '}
          <span className="gb-nw gb-wind-word">
            <span className="gb-wind-dot">· </span>
            {word}
          </span>
        </span>
        <span className="gb-wind-side">{side}</span>
        {gust && (
          <span className="gb-gust" data-gust={w.gustIn!.toFixed(2)}>
            <span aria-hidden="true">»</span> Gust in {Math.max(1, Math.round(w.gustIn!))} s{w.gustKn !== undefined && ` · ${Math.round(w.gustKn)} kn`}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * Angles for marks on one ring, most important first, so that no two are closer than `gap`: a mark that would land on
 * one already placed moves to the nearest free place beside it.
 */
function spread(angles: number[], gap = 0.42): number[] {
  const placed: number[] = [];
  for (const want of angles) {
    let a = want;
    for (let k = 1; k < 14 && placed.some((p) => Math.abs(wrap(p - a)) < gap); k++) a = want + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * gap;
    placed.push(a);
  }
  return placed;
}

/**
 * Who is talking, and how: Mother on the wireless, or one of the Bomber Wing in gull (subtitled; Mother hears only
 * squawking). Told by a word and the shape of the plate's edge, not by colour alone.
 */
export function channelOf(speaker: string): 'wireless' | 'gull' {
  const who = castFor(speaker);
  return who && CAST[who].side === 'wing' ? 'gull' : 'wireless';
}

export function Speaker({ name }: { name: string }) {
  return (
    <>
      <span className="gb-radio-who">{name}</span>
      {channelOf(name) === 'gull' && <span className="gb-radio-via"> (in gull)</span>}
    </>
  );
}

/**
 * On the glass the plates at the top of the middle column and the prompt at the foot share a short screen, and a tall
 * stack (the ladder, an alert, a line of Mother's and a toast) reached a three-line prompt: the `touch` suite caught the
 * toast lying on it, once in several runs. The prompt is what to do now, so what would lie on it gives way, in this
 * order and only as far as is needed: the toast, an award, the last words, the offer of a smoother picture, and last
 * of all the stamp (on the smallest glass, 667 by 375, the ladder, a stamp and four lines of Mother's do not fit over
 * a four-line prompt; the ladder still says the alert). (glass) Then the reason beside the alert, and only then Mother:
 * a warning with its count, the clock and the ladder over four lines of hers leave no room on that glass for four lines
 * of what to do. The watch itself never gives way. What gives way is put away as `.gb-sr` is (gull.css,
 * `data-gave-way`): still there for a screen reader, in the log, and back as soon as there is room.
 */
const GIVES_WAY = ['toast', 'orderdone', 'medal', 'sighting', 'debrief', 'smooth', 'stamp', 'why', 'radio'];
/** Clear glass kept between the stack and the prompt, px. */
const CLEAR_PX = 4;

/** Put away what would lie on the prompt (or run off the glass). Worked on the page as laid out, before it is painted. */
function giveWay(root: HTMLElement): void {
  // The left column first, on the shortest glass: the status over the wind reached the corner of a prompt of four lines.
  const prompted = root.querySelector<HTMLElement>('.gb-row-bottom [data-hud="prompt"]')?.getBoundingClientRect();
  const left = [root.querySelector<HTMLElement>('.gb-col-left .gb-place'), root.querySelector<HTMLElement>('.gb-col-left [data-hud="wind"]')];
  for (const p of left) if (p) delete p.dataset.gaveWay;
  const meets = (r: DOMRect) => !!prompted && r.right > prompted.left && r.bottom > prompted.top - CLEAR_PX;
  for (const p of left) {
    if (![...root.querySelectorAll<HTMLElement>('.gb-col-left > [data-hud]')].some((q) => !q.dataset.gaveWay && meets(q.getBoundingClientRect()))) break;
    if (p) p.dataset.gaveWay = '1';
  }
  const plates = [...root.querySelectorAll<HTMLElement>('.gb-col-mid [data-hud]')];
  const why = root.querySelector<HTMLElement>('.gb-col-mid .gb-alert-why');
  if (why) delete why.dataset.gaveWay;
  for (const p of plates) delete p.dataset.gaveWay;
  if (!plates.length) return;
  const prompt = root.querySelector<HTMLElement>('.gb-row-bottom [data-hud="prompt"]');
  const line = (prompt ? prompt.getBoundingClientRect().top : window.innerHeight) - CLEAR_PX;
  const foot = () => plates.reduce((b, p) => (p.dataset.gaveWay ? b : Math.max(b, p.getBoundingClientRect().bottom)), 0);
  for (const kind of GIVES_WAY) {
    if (foot() <= line) return;
    if (kind === 'why' && why) why.dataset.gaveWay = '1';
    for (const p of plates) if (p.dataset.hud === kind) p.dataset.gaveWay = '1';
  }
}

/**
 * The HUD in play. Every box has a fixed slot in one grid, so no two can meet (gull.css, "the HUD"):
 *
 *   top left      the gull: beak, payload, how it looks to a guard ("just a gull"), height and speed, and the
 *                 name of the place it is over; under it the wind mark, when the wind matters
 *   top centre    the watch: the operation's clock, a mission's cue and the alert ladder; under it the stamp (one alert or banner)
 *   top right     orders, and under them the feed of small events (one at a time, the newest)
 *   bottom        the prompt (one instruction), and under it the radio (one line)
 *   the ring      round the middle of the view: who is noticing the gull, by direction and strength
 *   the marker    a pin over the objective with its distance, or at the screen's edge pointing the way (game.ts
 *                 placeMarker puts it in place every frame)
 *
 * During File 1's flying lessons (`hud.lessons`) only the prompt and the radio are up, and the orders once the gull is
 * airborne: the gull's status, the wind and the courier's clock come in, with a fade (none under reduced motion), when
 * the lessons end. An alert or a cue is shown whenever there is one.
 *
 * The quiet HUD (the default; Settings, Display, "Full HUD" for the other): the gull's status is a line or two (beak,
 * height, place; how it looks to a guard only when that is worth saying), the orders are the one to act on, with the
 * whole bill for a few seconds when it changes or on {orders}, and the wind mark only when the wind is worth a decision.
 * What is not drawn is still there for a screen reader. Warnings and tells (the clock, the ladder, a gust, a guard's
 * tell, the pin) are the same on both.
 *
 * Boxes marked `data-hud` are the fixed ones: labels pinned to the world keep clear of them (game.ts placeAnchors), and
 * the layout test measures them.
 */
export function Hud({ game, st }: { game: GullGame; st: GameState }) {
  const h = st.hud;
  const m = st.msg;
  const flying = st.gate === 'flying';
  const label = game.label;
  const active = st.objectives.filter((o) => o.state === 'active');
  // The order to act on: what is in the bill decides (Mission.currentOrder), else the first that is not optional.
  const order = active.find((o) => o.current) ?? active.find((o) => !o.optional);
  const also = active.filter((o) => o !== order);
  const look = CONSPICUOUS[h.conspicuous.level] ?? CONSPICUOUS['just a gull']!;
  const rung = h.alert.level > 0 ? RUNGS[h.alert.level - 1] : undefined;
  const urgent = !!h.deadline && h.deadline.left < 60;
  // The radio's own keys are named while the first lines are up (after File 1's lessons, the first lines after them);
  // after that they are in the pause menu.
  const radioHelp = h.radioHelp;
  // A quiet first minute: in File 1's lessons, only the prompt and Mother, and the orders once airborne.
  const quiet = !!h.lessons;
  const showOrders = (!h.lessons || h.lessons.orders) && (!h.arriving || h.arriving.orders);
  // Just after the lessons, the plates come in one at a time (game/app arrival.ts): the status, the wind, the clock.
  const statusIn = !h.arriving || h.arriving.status;
  const windIn = !h.arriving || h.arriving.wind;
  const clockIn = !h.arriving || h.arriving.clock;
  // The quiet HUD (review 1210, S-2), unless the player asked for the full one.
  const touch = st.inputMode === 'touch';
  const calm = !st.settings.fullHud || touch;
  // The whole bill: on the full HUD always; on the quiet one on {orders}, and for a few seconds when the orders change
  // (game.ts BILL_CHANGE_S, on the mission's clock: it followed the note of the change, which lingers on a slow frame
  // clock, and stood at seven lines: review 3, T-2).
  const bill = !calm || !!h.bill;
  // (encore) With nothing open there is nothing to act on: the plate stood with a title and no order in it once the
  // orders of the day were done. It is put away, and says "Nothing outstanding" when the bill is asked for.
  const none = !order && !also.length;
  // (lead, B-33) A note of a new order stands in for the order's own line only while it is about the order in hand. The
  // notes wait their turn (messages.ts), so "New order: …" can come up after that order is done: with nothing in hand it
  // stood under the title, taller than the room over a thumb's buttons, and with another in hand it hid that one.
  const fresh = m.order?.change === 'new' && !!order && m.order.text === order.text;
  // The moment that matters (HudState.climax): on the quiet HUD only the clock, the alert, Mother, and what can be done
  // now (an action's prompt, the pin). What is put away is still read out, and every toast is in the log. The bill
  // still comes up on {orders} and for a change of orders.
  const climax = calm && !!h.climax;
  // (landfall, O-128 1c) In trouble (HudState.danger): the height, the place and the wind are put away until it has passed,
  // on the quiet HUD, and fade back in where they were. Beak, orders and what a guard makes of the gull stay.
  const trouble = calm && !!h.danger;
  const promptShown = !!m.prompt && (!climax || m.prompt.kind === 'action');
  const plainLook = h.conspicuous.level === 'just a gull' && h.conspicuous.reason === h.conspicuous.level;
  // The ring: whoever is noticing, each in a place of its own.
  const angles = spread(h.noticers.map((n) => n.rel));
  const at = (a: number) => ({ left: `${(Math.sin(a) * 20).toFixed(2)}vh`, top: `${(-Math.cos(a) * 20).toFixed(2)}vh` });
  // On the glass the foot of the picture is between two thumbs, with room for the prompt alone: Mother and the feed are
  // said at the top, in the middle column (gull.css, `.gb-touch`).
  const radio = flying && m.radio && (
    <div className={`gb-plate gb-radio gb-radio-${channelOf(m.radio.speaker)}`} key={m.radio.id} data-hud="radio" data-channel={channelOf(m.radio.speaker)} role="status">
      <Speaker name={m.radio.speaker} />: <Keys text={m.radio.text} label={label} />
      {radioHelp && !touch && (
        <span className="gb-radio-help">
          <Keys text="{repeat} again · {log} log" label={label} />
        </span>
      )}
    </div>
  );
  // On the glass, what would lie on the prompt gives way (giveWay, above): after every drawing of the HUD, and when
  // the glass is turned or resized.
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (touch && root.current) giveWay(root.current);
  });
  useEffect(() => {
    if (!touch) return undefined;
    const again = () => {
      if (root.current) giveWay(root.current);
    };
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [touch]);
  const feed = m.feed.map((t) => (
    <div key={t.id} className={climax ? 'gb-sr' : `gb-plate gb-toast ${TONE_CLASS[t.tone] ?? ''}`} data-hud={climax ? undefined : 'toast'}>
      {/* A gain already written with its plus ("+10 FOOD") is its own sign. */}
      {t.text.startsWith('+') ? null : <>{toneSign(t.tone)} </>}
      <Keys text={t.text} label={label} />
      {t.count > 1 && ` ×${t.count}`}
    </div>
  ));
  return (
    <div ref={root} className={`gb-hudroot${flying && st.print && !climax ? ' gb-printing' : ''}${climax ? ' gb-climax' : ''}`} aria-hidden={!flying}>
      <div className="gb-hudgrid">
        <div className="gb-col-left">
          {!quiet && climax && statusIn && (
            <div className="gb-sr">
              Beak: {h.beak || 'empty'}. Height {Math.round(h.height)} m.{h.place ? ` ${h.place.name}.` : ''}
            </div>
          )}
          {!quiet && !climax && statusIn && (
            <div className={`gb-plate gb-ruled gb-status gb-arrive ${calm ? 'gb-status-calm' : ''}`} data-hud="status">
              <div className="gb-beakrow">
                <span className="gb-beak gb-nw">
                  <span className="gb-label">Beak:</span> {h.beak || 'empty'}
                </span>
                {/* The payload's boxes: on the quiet HUD only once something is carried. */}
                {(!calm || h.payload > 0) && (
                  <span className="gb-payload" role="img" aria-label={`Payload ${h.payload} of ${h.maxPayload}`}>
                    {Array.from({ length: h.maxPayload }, (_, i) => (
                      <i key={i} className={i < h.payload ? 'on' : ''} />
                    ))}
                  </span>
                )}
                {calm && (
                  <span className={trouble ? 'gb-sr' : 'gb-readout gb-nw gb-arrive'}>
                    <span className="gb-label">Height</span> <b>{Math.round(h.height)}</b> m<span className="gb-sr"> · {Math.round(h.speedKmh)} km/h</span>
                  </span>
                )}
              </div>
              {/* How the gull looks to whoever thinks worst of it: the level, and the reason when there is one. */}
              {(!calm || !plainLook) && (
                <div className={`gb-chip ${TONE_CLASS[look.tone]}`} data-level={h.conspicuous.level}>
                  <Sign id={look.sign} /> {h.conspicuous.level.toUpperCase()}
                  {h.conspicuous.reason !== h.conspicuous.level && <span className="gb-reason">: {h.conspicuous.reason}</span>}
                </div>
              )}
              {calm && plainLook && <span className="gb-sr">Just a gull.</span>}
              {!calm && (
                <div className="gb-readout">
                  <span className="gb-nw">
                    <span className="gb-label">Height</span> <b>{Math.round(h.height)}</b> m
                  </span>{' '}
                  <span className="gb-nw">
                    · <b>{Math.round(h.speedKmh)}</b> km/h
                  </span>
                </div>
              )}
              {/* Where the gull is, by the name the place had in 1967 (game/places.ts). The line wraps on its plate,
                  the town whole on the next line, rather than being cut (review 3: "The Boat Float · Dartmo…"). */}
              {h.place && (
                <div className={trouble ? 'gb-sr' : 'gb-place gb-arrive'} data-place={h.place.id}>
                  <Sign id="target" /> <b>{h.place.name}</b>
                  {h.place.town && (
                    <>
                      {' '}
                      <span className="gb-place-town">· {h.place.town}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
          {h.wind && !quiet && windIn && <WindMark w={h.wind} hidden={(calm && !h.wind.worth) || climax || (trouble && h.wind.gustIn === undefined)} />}
          {/* The file's photographs: a print of someone who has just come to matter, for a few seconds, under the status
              plate (a corner no other plate uses), then it goes to the file. The live region below reads its caption. */}
          {flying && st.print && !climax && (
            <div className="gb-print-play" key={st.print.id} aria-hidden="true">
              <PrintFigure print={st.print} size="play" hud="print" />
              {st.print.line && (
                <p className="gb-plate gb-print-line" data-hud="print-line">
                  <b>{st.print.line.speaker}:</b> “{st.print.line.text}”
                </p>
              )}
            </div>
          )}
          {st.debug && (
            <div className="gb-plate gb-debug" data-hud="debug">
              {st.cameraLabel} camera · {Math.round(st.fps)} fps · {h.mode} · heading {String(Math.round(h.heading) % 360).padStart(3, '0')}° · {Math.round(h.altitude)} m clear
            </div>
          )}
        </div>
        <div className="gb-col-mid">
          {((h.deadline && !quiet && clockIn) || rung || h.cue) && (
            <div className="gb-plate gb-ruled gb-watch gb-arrive" data-hud="watch">
              {/* A mission's cue (File 2: the column between the white lines, and for how long; or how soon). The sign
                  and the words carry it as well as the colour. handoff: (firstweek) one with a tone is a danger: its class and sign. */}
              {h.cue && (
                <div className={`gb-cue ${h.cue.live ? `${h.cue.tone ? TONE_CLASS[h.cue.tone] : 'gb-good'} gb-cue-live` : ''}`} data-live={h.cue.live}>
                  <Sign id={!h.cue.live ? 'ring' : h.cue.tone ? 'warn' : 'play'} /> {h.cue.text}
                </div>
              )}
              {h.deadline && !quiet && clockIn && (
                <div className={`gb-clock ${urgent ? 'gb-urgent gb-bad' : ''}`}>
                  {urgent && <span aria-hidden="true">! </span>}
                  {h.deadline.label} {h.deadline.clock} · <b>{fmtTime(h.deadline.left)}</b>
                </div>
              )}
              {rung && (
                <div key={h.alert.level} className={`gb-ladder ${TONE_CLASS[rung.tone]}`} data-level={h.alert.level}>
                  <span aria-hidden="true">{rung.sign}</span> Alert: {h.alert.name}
                  {h.alert.why && <span className="gb-alert-why"> · {h.alert.why}</span>}
                  <span className="gb-rungs" role="img" aria-label={`Rung ${h.alert.level} of 3`}>
                    {[1, 2, 3].map((i) => (
                      <i key={i}>
                        <b style={{ width: `${i < h.alert.level ? 100 : i === h.alert.level ? Math.max(12, Math.round(h.alert.progress * 100)) : 0}%` }} />
                      </i>
                    ))}
                  </span>
                </div>
              )}
            </div>
          )}
          {/* (beats, Y-18) The last words: the job is done and the file is closing by itself. One line on a solid plate,
              read once (its words never change while it is up), gone when the sheet comes. */}
          {flying && h.debrief && (
            <div className="gb-plate gb-debrief gb-good" data-hud="debrief" role="status">
              <Sign id="tick" /> {STAND_EASY}
            </div>
          )}
          {/* (orders, O-117) An order of the day, stamped where it was done (game.ts stepOrders). */}
          {flying && st.orderUp && !m.stamp && <OrderPlate o={st.orderUp} />}
          {/* (medals, O-64) An award, one at a time, when nothing that matters more is on the screen (game.ts stepMedals). */}
          {flying && st.medal && !m.stamp && <MedalToast a={st.medal} />}
          {/* (badges, O-114) A sighting entered in the field book, in the same place and under the same rules (stepSightings). */}
          {flying && st.sighting && !st.medal && !m.stamp && <SightingPlate found={st.sighting} />}
          {m.stamp && (
            <div className={`gb-plate gb-stamp-hud ${TONE_CLASS[m.stamp.tone] ?? ''}`} key={m.stamp.id} data-hud="stamp" data-kind={m.stamp.kind} role="alert">
              {toneSign(m.stamp.tone)} {m.stamp.text}
            </div>
          )}
          {/* (review 11, C-4) The picture has been slow for ten seconds together: one plate, one press, once a visit
              (app/slowPicture.ts). On the glass it is a button. Its words never change while it is up. */}
          {flying && st.smoothOffer && (
            <div className="gb-plate gb-smooth" data-hud="smooth" role="status">
              Running badly?{' '}
              {touch ? (
                <button type="button" onClick={() => game.takeSmooth()}>
                  Smooth picture
                </button>
              ) : (
                <>
                  <Keys text="{smooth}" label={label} /> <b>Smooth picture</b>
                </>
              )}
              <span className="gb-smooth-back">Settings, Display puts it back.</span>
            </div>
          )}
          {touch && radio}
          {touch && feed}
        </div>
        <div className="gb-col-right">
          {st.objectives.length > 0 && showOrders && climax && !h.bill && (
            <ul className="gb-sr">
              {active.map((o) => (
                <li key={o.id}>
                  <Keys text={o.text} label={label} />
                </li>
              ))}
            </ul>
          )}
          {st.objectives.length > 0 && showOrders && (!climax || h.bill) && (!none || bill || !!m.order) && (
            <div className={`gb-plate gb-ruled gb-orders gb-arrive ${bill ? '' : 'gb-orders-calm'}`} data-hud="orders" data-bill={bill ? 'all' : 'one'}>
              {/* The quiet HUD: the order to act on alone, the title and the rest for a screen reader (and on {orders}). */}
              <div className={bill || !order ? 'gb-orders-title' : 'gb-sr'}>{st.operationTitle}</div>
              {/* A note of the change: on the quiet HUD only while the bill is up for it (a "Done" that outstayed it, on a
                  slow frame clock, made the one line three: review 3, t48). A new order stands in for its own line. */}
              {m.order && (bill || fresh) && (
                <div className={`gb-order-note gb-order-${m.order.change}`} key={m.order.id}>
                  <Sign id={m.order.change === 'done' ? 'tick' : m.order.change === 'failed' ? 'cross' : 'pointer'} /> {m.order.change === 'done' ? 'Done: ' : m.order.change === 'failed' ? 'Failed: ' : 'New order: '}
                  <Keys text={m.order.text} label={label} />
                </div>
              )}
              {order && !fresh && (
                <div className="gb-order">
                  <Keys text={order.text} label={label} />
                  {h.distance !== undefined && h.distance > 8 && <span className="gb-distance"> · {Math.round(h.distance)} m</span>}
                </div>
              )}
              {also.map((o) => (
                <div key={o.id} className={bill ? `gb-also ${o.optional ? 'gb-opt' : ''}` : 'gb-sr'}>
                  <Keys text={o.text} label={label} />
                </div>
              ))}
              {none && bill && !m.order && (
                <div className="gb-order-note gb-order-done">
                  <Sign id="tick" /> Nothing outstanding
                </div>
              )}
              {!bill && also.length > 0 && (
                <div className="gb-orders-more" aria-hidden="true">
                  {touch ? `+${also.length} more` : <Keys text={`+${also.length} more · {orders}`} label={label} />}
                </div>
              )}
            </div>
          )}
          {/* Free flight's survey (game/survey.ts): the count, and the nearest station not yet fixed while the pin is on. */}
          {h.survey && (
            <div className="gb-plate gb-ruled gb-orders gb-survey gb-arrive" data-hud="survey" data-survey={`${h.survey.fixed}/${h.survey.total}`}>
              <div className="gb-orders-title">
                Survey <b>{h.survey.fixed}</b> of {h.survey.total}
              </div>
              {h.survey.next ? (
                <div className="gb-order">
                  {h.survey.next}
                  {h.survey.distance !== undefined && h.survey.distance > 8 && <span className="gb-distance"> · {Math.round(h.survey.distance)} m</span>}
                </div>
              ) : (
                h.survey.fixed >= h.survey.total && (
                  <div className="gb-order-note gb-order-done">
                    <Sign id="tick" /> Form 27G complete
                  </div>
                )
              )}
            </div>
          )}
          {/* The feed: one toast, the newest (messages.ts FEED_MAX); none at the climax (they are in the log). */}
          {!touch && feed}
        </div>
        <div className="gb-row-bottom">
          {flying && m.prompt && promptShown && (
            <div className={`gb-plate gb-prompt gb-prompt-${m.prompt.kind} ${m.prompt.nudged ? 'gb-nudged' : ''}`} data-hud="prompt" data-prompt={m.prompt.id}>
              <Keys text={m.prompt.text} label={label} />
            </div>
          )}
          {!touch && radio}
        </div>
      </div>
      {/* (landfall, O-128 1c) The alert is on the screen once, on the ladder's plate; this is that plate, said once a change. */}
      <div className="gb-sr" role="alert" data-alert-said>
        {flying && rung ? `Alert: ${h.alert.name}` : ''}
      </div>
      <div className="gb-sr" role="status" aria-live="polite" data-order-said>
        {flying && st.orderUp ? orderSaid(st.orderUp) : ''}
      </div>
      <div className="gb-sr" role="status" aria-live="polite" data-medal-said>
        {flying && st.medal ? medalSaid(st.medal) : ''}
      </div>
      <div className="gb-sr" role="status" aria-live="polite" data-sighting-said>
        {flying && st.sighting ? sightingSaid(st.sighting) : ''}
      </div>
      <div className="gb-sr" role="status" aria-live="polite" data-print-said>
        {flying && st.print ? `Photograph. ${st.print.caption}${st.print.line ? ` ${st.print.line.speaker}: ${st.print.line.text}` : ''}` : ''}
      </div>
      {flying && (
        <div className="gb-ring">
          {/* Who is noticing: where from the gull's view, larger as the interest grows, "!" once he is sure. */}
          {h.noticers.map((n, i) => (
            <div key={n.id} className={`gb-mark gb-noticer ${n.alert ? 'gb-bad' : 'gb-warn'} ${n.sees ? '' : 'gb-unseen'}`} data-hud="noticer" style={{ ...at(angles[i]!), fontSize: `${(1 + 0.5 * n.strength).toFixed(2)}em` }}>
              {n.alert ? '!' : '?'}
            </div>
          ))}
        </div>
      )}
      {/* The objective's marker: a pin with the distance on its plate, or at the edge, an arrow the way to it. Told by
          its shape, a dark outline and the plate, not by its colour alone. */}
      {flying && h.distance !== undefined && (
        <div className="gb-marker" data-marker="" ref={(el) => game.setAnchor('marker', el)}>
          <div className="gb-plate gb-marker-plate">{Math.round(h.distance)} m</div>
          <svg className="gb-marker-pin" viewBox="0 0 24 34" aria-hidden="true">
            <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 7.6 10.5 20.5 10.5 20.5S22.5 19.6 22.5 12C22.5 6.2 17.8 1.5 12 1.5z" />
            <circle cx="12" cy="12" r="4.2" />
          </svg>
          <span className="gb-marker-arrow" aria-hidden="true">
            <i />
          </span>
        </div>
      )}
      {/* (landfall, O-128 1b) The thing to take, marked where it lies, over whatever hides it: a ring and a point, open while
          it is out of reach and filled when a press would take it; named only when something hides it. */}
      {flying && h.mark && (
        <div className={`gb-mark-item${h.mark.reach ? ' gb-mark-reach' : ''}`} data-mark={h.mark.reach ? 'reach' : 'near'} data-behind={h.mark.behind || undefined} ref={(el) => game.setAnchor('mark', el)}>
          {h.mark.behind && <div className="gb-plate gb-mark-name">{h.mark.name}</div>}
          <svg viewBox="0 0 24 30" aria-hidden="true">
            <path d="M12 28.5 L6.2 19 H17.8 Z" />
            <circle cx="12" cy="10.5" r="7.6" />
          </svg>
        </div>
      )}
      {st.overlays.map((o) => {
        const onStep = o.routine && o.routineStep !== undefined && o.routineStep >= 0 ? o.routine[o.routineStep] : undefined;
        const next = o.routine && onStep !== undefined ? o.routine[(o.routineStep! + 1) % o.routine.length] : undefined;
        return (
          <div key={o.id} className="gb-guard" data-label={o.id} ref={(el) => game.setAnchor(o.id, el)}>
            {o.speech && <div className="gb-speech">{o.speech}</div>}
            {o.icon && <div className={`gb-icon gb-icon-${o.icon === '!' ? 'alert' : o.icon === '?' ? 'sus' : 'busy'}`}>{o.icon}</div>}
            {o.name && (
              <div className="gb-plate gb-tagname">
                {o.name} <span>· {o.state}</span>
                <div className="gb-meter" role="img" aria-label={`Suspicion ${Math.round(o.suspicion * 100)}%`}>
                  <i style={{ width: `${Math.round(o.suspicion * 100)}%` }} />
                </div>
                {onStep !== undefined && (
                  <div className="gb-routine">
                    <span className="on">
                      {onStep} · {Math.ceil(o.stepLeft ?? 0)} s
                    </span>
                    {next !== undefined && <span>then {next}</span>}
                  </div>
                )}
                {o.watching !== undefined && (
                  <div className={`gb-window ${o.watching ? 'gb-warn' : 'gb-good'}`}>
                    <Sign id={o.watching ? 'dot' : 'ring'} /> {o.watching ? 'Watching' : 'Looking away'} · {Math.ceil(o.windowLeft ?? 0)} s
                  </div>
                )}
                {o.telling && <div className="gb-tell">About to turn: “{o.telling}”</div>}
              </div>
            )}
            {o.tag !== undefined && o.tag > 0 && (
              <div className="gb-plate gb-tagging">
                Tagging <i style={{ width: `${Math.round(Math.min(1, o.tag) * 100)}%` }} />
              </div>
            )}
          </div>
        );
      })}
      {h.drop && (
        <div className={`gb-plate gb-drop${h.drop.onTarget ? '' : ' gb-drop-hint'}`} data-label="drop" ref={(el) => game.setAnchor('drop', el)}>
          {h.drop.onTarget ? 'ON TARGET' : 'A drop lands here'}
        </div>
      )}
      {st.tension === 2 && <div className="gb-vignette" />}
    </div>
  );
}

/** (medals) What a screen reader hears when an award is shown: "Awarded: The Long Sortie, Two Minutes." */
function medalSaid(a: Award): string {
  const m = medalById(a.id);
  return m ? `${m.issuer === 'garrison' ? 'Issued by the garrison' : 'Awarded'}: ${titleOf(m, a.cls)}.` : '';
}

/**
 * (orders, O-117) Everything the player reads of the orders of the day: the paper on the title (today's three, the
 * week's, the grade and the next rung), the service record at the head of Form 7G, the stamp in play, the pause sheet's
 * page in free flight and the end sheet's line. The rules are game/orders.ts and game/service.ts; nothing here decides.
 */
import { useState, type ReactNode } from 'react';
import { SITE_URL } from '../app/config';
import type { GameState, GullGame, OrderStamp } from '../app/game';
import { dayWords, openedNow, ordersLine, recordsOf } from '../app/ordersDesk';
import { attendance, isDone, money, orderOf, ordersOpen, payFor, today, weekGot, weeklyFor, weekOf } from '../game/orders';
import { keepsakes, KEEPSAKES, nearest, pantryQuery, reckon, standing } from '../game/service';
import { Sign } from './Sign';

const days = (n: number) => (n === 1 ? '1 day' : `${n} days`);

/** A stamp's words in a red box, a little askew. */
function Stamped({ children }: { children: ReactNode }) {
  return <span className="gb-order-stamped">{children}</span>;
}

/** Today's three, each with its box: ticked and stamped, or open. */
function OrderList({ st, how }: { st: GameState; how?: boolean }) {
  return (
    <ol className="gb-paper-orders">
      {today(st.orders, st.day).map((o) => {
        const done = isDone(st.orders, st.day, o.key);
        return (
          <li key={o.key} data-order={o.key} data-done={done}>
            <span className="gb-paper-box" aria-hidden="true">
              {done && <Sign id="tick" />}
            </span>
            <span className="gb-paper-line">
              <span className="gb-sr">{done ? 'Done: ' : 'To do: '}</span>
              <b>{o.kind.title(o.param)}</b>{' '}
              {done ? <Stamped>Done</Stamped> : <span className={`gb-paper-how ${how ? '' : 'gb-paper-how-title'}`}>{o.kind.how(o.param)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Week({ st }: { st: GameState }) {
  const w = weeklyFor(weekOf(st.day));
  const done = !!st.orders.weeks[weekOf(st.day)]?.done;
  return (
    <p className="gb-paper-week" data-week={w.id}>
      <span className="gb-label">All week</span> {w.title}: {done ? 'done' : `${weekGot(st.orders, st.day)} of ${w.need}`}
    </p>
  );
}

/** The grade and the next rung, in one line. */
function Rung({ st }: { st: GameState }) {
  const s = standing(recordsOf(st));
  return (
    <p className="gb-paper-grade" data-grade={s.grade}>
      <b>{s.name}.</b> {s.next.name} in {days(s.next.at - s.days)}.
    </p>
  );
}

/** Before File 1 is closed: one quiet line, and nothing else. */
export function OrdersToCome({ st }: { st: GameState }) {
  if (ordersOpen(st.saved)) return null;
  return (
    <p className="gb-fine gb-orders-to-come" data-orders-to-come>
      Orders of the day follow File 1.
    </p>
  );
}

/** The title's paper: Section G's, typed this morning. */
export function OrdersPaper({ game, st, onRecord, back }: { game: GullGame; st: GameState; onRecord: () => void; back?: true }) {
  const all = today(st.orders, st.day);
  if (!all.length) return null;
  const left = all.filter((o) => !isDone(st.orders, st.day, o.key));
  const flown = left.some((o) => o.kind.weight < 3);
  return (
    <section className="gb-orders-paper" aria-labelledby="gb-orders-paper-h" data-orders={`${all.length - left.length}/${all.length}`}>
      <div className="gb-paper-head">
        <span>Section G</span>
        <span>{dayWords(st.day)}</span>
      </div>
      <h2 id="gb-orders-paper-h">Orders of the day</h2>
      <OrderList st={st} />
      {!left.length && <p className="gb-paper-all">All carried out. Nothing further is required of you today.</p>}
      <Week st={st} />
      <Rung st={st} />
      <div className="gb-paper-buttons">
        {flown && (
          // (Not in the gale of the last free flight: the pilot could not walk a round in one.)
          <button data-sound="begin" onClick={() => game.startOperation('free', st.weather === 'calm' ? 'calm' : 'breeze')} data-fly-orders>
            Fly them now
          </button>
        )}
        <button onClick={onRecord} data-service-record data-autofocus={back}>
          Service record
        </button>
      </div>
    </section>
  );
}

/** The pause sheet's page in free flight. */
export function OrdersPage7({ st }: { st: GameState }) {
  return (
    <div className="gb-orders-inpause">
      <OrderList st={st} how />
      {st.weather === 'gale' && <p className="gb-fine">There is a gale. The orders were written indoors. They will keep for a quieter flight today.</p>}
      <Week st={st} />
      <Rung st={st} />
    </div>
  );
}
export const hasOrders = (st: GameState): boolean => today(st.orders, st.day).length > 0;

function CopyLine({ st }: { st: GameState }) {
  const [said, setSaid] = useState<{ text: string; line?: string }>();
  const line = ordersLine(st, st.orders, st.day, SITE_URL);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(line);
      setSaid({ text: 'Copied to the clipboard.' });
    } catch {
      setSaid({ text: 'The browser would not copy it. Here it is, to copy by hand:', line });
    }
  };
  return (
    <div className="gb-share">
      <button type="button" onClick={() => void copy()} data-copy-orders>
        Copy today’s line
      </button>
      <p className="gb-share-said" role="status" aria-live="polite">
        {said?.text ?? ''}
      </p>
      {said?.line && <p className="gb-share-text">{said.line}</p>}
    </div>
  );
}

/** How many entries the ledger shows before it carries the rest forward. */
const LEDGER = 9;

/** The service record, at the head of Form 7G. */
export function ServiceRecord({ st }: { st: GameState }) {
  const r = recordsOf(st);
  const s = standing(r);
  const b = st.orders;
  const lines = reckon(r).filter((l) => l.days > 0);
  const paid = Object.keys(b.days)
    .sort((x, y) => +y - +x)
    .flatMap((d) => [...b.days[d]!.done].reverse().map((key) => ({ d: +d, key, ...payFor(+d, key) })));
  const shown = paid.slice(0, LEDGER);
  const before = b.pence - shown.reduce((a, x) => a + x.pence, 0);
  const kept = keepsakes(s, b.total);
  const at = Math.min(100, Math.round(((s.days - s.from) / (s.next.at - s.from)) * 100));
  const here = attendance(b, st.day);
  return (
    <div className="gb-service" data-service={s.days} data-grade={s.grade}>
      <section className="gb-form-file" aria-labelledby="gb-service-h">
        <h3 className="gb-h" id="gb-service-h">
          Service record
        </h3>
        <p className="gb-service-grade">
          <b>{s.name}</b> <span className="gb-fine">{s.note}</span>
        </p>
        <div className="gb-service-rule" aria-hidden="true">
          <i style={{ width: `${at}%` }} />
        </div>
        <p>
          Seniority: {days(s.days)}. Next grade: <b>{s.next.name}</b>, at {s.next.at}. {days(s.next.at - s.days)} to go.
        </p>
        <h4 className="gb-h">Nearest to hand</h4>
        <ul className="gb-service-near">
          {nearest(r, openedNow(st), st.day).map((n) => (
            <li key={n.what}>
              <span>{n.what}</span> <b>{days(n.days)}</b>
            </li>
          ))}
        </ul>
        {lines.length > 0 && (
          <>
            <h4 className="gb-h">How it is reckoned</h4>
            <table className="gb-ledger">
              <tbody>
                {lines.map((l) => (
                  <tr key={l.what}>
                    <th scope="row">{l.what}</th>
                    <td>{l.n}</td>
                    <td>{days(l.days)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
      {(b.first !== undefined || b.total > 0) && (
        <section className="gb-form-file" aria-labelledby="gb-orders-h">
          <h3 className="gb-h" id="gb-orders-h">
            Orders of the day
          </h3>
          <p>
            Carried out: {b.total}. Standing orders of the week: {b.weeksDone}. {here}
          </p>
          <p data-week-entry>
            This week’s standing order: {weeklyFor(weekOf(st.day)).title.toLowerCase()}, {weekGot(b, st.day)} of {weeklyFor(weekOf(st.day)).need}. {weeklyFor(weekOf(st.day)).how}
          </p>
          <h4 className="gb-h">Pantry ledger</h4>
          <table className="gb-ledger" data-pantry={b.pence}>
            <tbody>
              {shown.map((x) => (
                <tr key={`${x.d}:${x.key}`}>
                  <th scope="row">
                    {x.item} <span className="gb-fine">for “{orderOf(x.key)?.kind.title(orderOf(x.key)!.param)}”</span>
                  </th>
                  <td>{money(x.pence)}</td>
                </tr>
              ))}
              {before > 0 && (
                <tr>
                  <th scope="row">{shown.length ? 'Hampers, and earlier pages' : 'Earlier pages'}</th>
                  <td>{money(before)}</td>
                </tr>
              )}
              <tr className="gb-ledger-total">
                <th scope="row">Total issued</th>
                <td>{money(b.pence)}</td>
              </tr>
            </tbody>
          </table>
          <p className="gb-query">
            <span className="gb-sr">The Committee’s query: </span>
            {pantryQuery(b.pence, b.total)}
          </p>
          <CopyLine st={st} />
        </section>
      )}
      <section className="gb-form-file" aria-labelledby="gb-nest-h">
        <h3 className="gb-h" id="gb-nest-h">
          Held at the nest{' '}
          <span className="gb-fine">
            · {kept.length} of {KEEPSAKES.length}
          </span>
        </h3>
        <p className="gb-fine">The nest is on the flat roof above the South Embankment. Perch on it in free flight to inspect.</p>
        {kept.length ? (
          <ul className="gb-nest-list" data-kept={kept.length}>
            {kept.map((k) => (
              <li key={k.id}>
                <b>{k.name}.</b> {k.note}
              </li>
            ))}
          </ul>
        ) : (
          <p className="gb-fine">Straw. One thing is added with each grade, and one with every tenth order.</p>
        )}
      </section>
    </div>
  );
}

/** The stamp in play: a slip of the Section's paper, and the stamp coming down on it. */
export function OrderPlate({ o }: { o: OrderStamp }) {
  return (
    <div className="gb-plate gb-order-slip" key={o.key} data-hud="orderdone" data-order={o.key}>
      <span className="gb-order-slip-text">
        <span className="gb-label">{o.week ? 'Standing order of the week' : 'Order of the day'}</span>
        <b>{o.title}</b>
        <span className="gb-order-pay">
          {o.item}, {money(o.pence)}
        </span>
        {o.grade && <span className="gb-order-grade">Regraded: {o.grade}</span>}
        {o.nest && <span className="gb-order-grade">Left at the nest: {o.nest}</span>}
      </span>
      <Stamped>Carried out</Stamped>
    </div>
  );
}
// handoff: (firstweek) with what it has left at the nest (OrderStamp.nest).
export const orderSaid = (o: OrderStamp): string => `${o.week ? 'Standing order of the week' : 'Order of the day'} carried out: ${o.title}. ${o.item}, ${money(o.pence)}.${o.grade ? ` Regraded: ${o.grade}.` : ''}${o.nest ? ` Left at the nest: ${o.nest}.` : ''}`;

/** What the run on the end sheet carried out. */
export function RunOrders({ run }: { run: OrderStamp[] }) {
  return (
    <section className="gb-run-orders" data-run-orders={run.length}>
      <h3 className="gb-h">Orders of the day</h3>
      <ul className="gb-paper-orders">
        {run.map((o) => (
          <li key={o.key}>
            <span className="gb-paper-box" aria-hidden="true">
              <Sign id="tick" />
            </span>
            <span className="gb-paper-line">
              <b>{o.title}</b> <Stamped>Done</Stamped>
              <span className="gb-paper-how">
                Entered in the pantry ledger: {o.item.toLowerCase()}, {money(o.pence)}.{o.grade ? ` Regraded: ${o.grade}.` : ''}
                {o.nest ? ` Left at the nest: ${o.nest}.` : ''}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

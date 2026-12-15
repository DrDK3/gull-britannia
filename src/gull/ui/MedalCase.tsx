/**
 * (medals, O-64) The medal case: every medal on one sheet. Section G's are medals on ribbons, held ones drawn in full
 * with their citation and the file they were first earned in, the rest as outlines with what to do, the secret ones
 * "Classified"; the garrison's awards sit apart, as forms. Reached from the title, from the pause sheet (a page of its
 * notebook) and from the end of a file. The keyboard, the trackpad and the pad open, read and close it as they do the
 * other sheets (its body takes the focus and scrolls).
 *
 * And the two smaller views: the award on show in play (MedalToast) and the end sheet's "Honours and awards".
 */
import { OPERATIONS } from '../app/briefings';
import type { GameState } from '../app/game';
import { MEDALS, className, classCount, heldCount, medalById, titleOf, FORM_RU, type Award, type Medal, type MedalCase as Case, type RunAward } from '../game/medals';
import { Sheet } from './EndOfFile';
import { MedalFigure, RibbonBar } from './MedalArt';

/** "File 3: Low Tide", or "Free flight". */
export function placeName(op: string): string {
  if (op === 'free') return 'Free flight';
  const i = OPERATIONS.findIndex((o) => o.id === op);
  return i >= 0 ? `File ${i + 1}: ${OPERATIONS[i]!.title}` : op;
}

/** Where a medal may be earned, in words. */
function whereWords(m: Medal): string {
  if (!m.where) return 'Anywhere: any file, or free flight.';
  const files = m.where.filter((w) => w !== 'free').map((w) => `File ${OPERATIONS.findIndex((o) => o.id === w) + 1}`);
  const free = m.where.includes('free');
  const list = [...files, ...(free ? ['free flight'] : [])];
  return `${list.length > 1 ? `${list.slice(0, -1).join(', ')} or ${list.at(-1)}` : list[0]}.`.replace(/^f/, 'F');
}

/** A class, in words: "Second Class (of three)". */
function classWords(m: Medal, cls: number): string | undefined {
  const name = className(m, cls);
  if (!name) return undefined;
  const of = ['', 'one', 'two', 'three', 'four'][classCount(m)] ?? String(classCount(m));
  return `${name} (${cls} of ${of})`;
}

function MedalItem({ m, held }: { m: Medal; held: Case['held'][string] | undefined }) {
  const secret = !held && m.hint === null;
  const state = held ? 'held' : secret ? 'secret' : 'open';
  const cls = held?.cls ?? 1;
  return (
    <li className={`gb-medal gb-medal-${state}`} data-medal={m.id} data-held={held ? held.cls : 0}>
      <MedalFigure m={m} cls={cls} state={state} />
      <div className="gb-medal-text">
        {m.issuer === 'garrison' && (
          <div className="gb-form-head">
            <span lang="ru" className="gb-form-ru">
              {FORM_RU}
            </span>
            <span className="gb-form-no">{secret ? 'Form' : m.form}</span>
          </div>
        )}
        <h4 className="gb-medal-name">{secret ? 'Classified' : m.name}</h4>
        {held ? (
          <>
            {classWords(m, cls) && <p className="gb-medal-class">{classWords(m, cls)}</p>}
            <p className="gb-medal-cite">{m.citation}</p>
            <p className="gb-fine gb-medal-where">
              <span className="gb-sr">{m.issuer === 'garrison' ? 'Issued. ' : 'Awarded. '}</span>First earned: {placeName(held.first)}
              {held.raised && held.raised !== held.first ? `. Class raised: ${placeName(held.raised)}` : ''}.
            </p>
          </>
        ) : secret ? (
          <p className="gb-fine">Not yet {m.issuer === 'garrison' ? 'issued' : 'awarded'}. The particulars are withheld.</p>
        ) : (
          <>
            <p className="gb-medal-hint">
              <span className="gb-sr">Not yet {m.issuer === 'garrison' ? 'issued' : 'awarded'}. </span>
              {m.hint}
            </p>
            <p className="gb-fine gb-medal-where">To be earned: {whereWords(m)}</p>
          </>
        )}
      </div>
    </li>
  );
}

/** The whole case: Section G's medals, then the garrison's forms, with the count. */
export function MedalCaseBody({ medals }: { medals: Case }) {
  const n = heldCount(medals);
  const ours = MEDALS.filter((m) => m.issuer === 'section');
  const theirs = MEDALS.filter((m) => m.issuer === 'garrison');
  return (
    <div className="gb-medal-case" data-medal-count={n}>
      <div className="gb-stamp">Section G · Honours and awards</div>
      <h2>The medal case</h2>
      <p className="gb-medal-count">
        <b>{n}</b> of {MEDALS.length} held
      </p>
      <p className="gb-fine">Awards are made once. A class may be raised; none is withdrawn. The Committee regrets the ribbons.</p>
      <section className="gb-form-file" aria-labelledby="gb-medals-ours">
        <h3 className="gb-h" id="gb-medals-ours">
          Awarded by Section G <span className="gb-fine">· {ours.filter((m) => medals.held[m.id]).length} of {ours.length}</span>
        </h3>
        <ul className="gb-medals">
          {ours.map((m) => (
            <MedalItem key={m.id} m={m} held={medals.held[m.id]} />
          ))}
        </ul>
      </section>
      <section className="gb-form-file gb-garrison-forms" aria-labelledby="gb-medals-theirs">
        <h3 className="gb-h" id="gb-medals-theirs">
          Issued by the garrison <span className="gb-fine">· {theirs.filter((m) => medals.held[m.id]).length} of {theirs.length}</span>
        </h3>
        <p className="gb-fine">Forms received from the Kommandatura in respect of the operative, in duplicate. Filed, unanswered.</p>
        <ul className="gb-medals gb-forms">
          {theirs.map((m) => (
            <MedalItem key={m.id} m={m} held={medals.held[m.id]} />
          ))}
        </ul>
      </section>
    </div>
  );
}

/** The case as a sheet of its own (from the title and the end of a file). */
export function MedalCaseSheet({ st, onClose }: { st: GameState; onClose: () => void }) {
  return (
    <Sheet
      label="The medal case"
      className="gb-dossier gb-form7g gb-medal-sheet"
      onClose={onClose}
      body={<MedalCaseBody medals={st.medals} />}
      foot={
        <button className="gb-primary" data-autofocus onClick={onClose}>
          Close the case
        </button>
      }
    />
  );
}

/** The award on show in play: its ribbon, "Awarded" (or "Issued", the garrison's), and its name with its class. */
export function MedalToast({ a }: { a: Award }) {
  const m = medalById(a.id);
  if (!m) return null;
  return (
    <div className={`gb-plate gb-ruled gb-medal-toast ${m.issuer === 'garrison' ? 'gb-medal-toast-form' : ''}`} key={`${a.id}:${a.cls}`} data-hud="medal" data-medal={a.id}>
      <RibbonBar m={m} cls={a.cls} />
      <span className="gb-medal-toast-text">
        <span className="gb-label">{m.issuer === 'garrison' ? 'Issued' : 'Awarded'}</span>
        <b>{titleOf(m, a.cls)}</b>
      </span>
    </div>
  );
}

/** The end sheet's "Honours and awards": what this run earned, compactly, the new ones marked. */
export function RunHonours({ run, onOpen }: { run: RunAward[]; onOpen: () => void }) {
  return (
    <section className="gb-honours" data-honours={run.length}>
      <h3 className="gb-h">Honours and awards</h3>
      {run.length ? (
        <ul className="gb-honours-list">
          {run.map((a) => {
            const m = medalById(a.id)!;
            return (
              <li key={a.id} data-medal={a.id} data-fresh={a.fresh}>
                <RibbonBar m={m} cls={a.cls} height={16} />
                <span>
                  <b>{titleOf(m, a.cls)}.</b> {m.citation}
                  {a.fresh && <span className="gb-entry-new"> (new)</span>}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="gb-fine">None this time. The case is not going anywhere.</p>
      )}
      <button onClick={onOpen} data-open-medals>
        Open the medal case
      </button>
    </section>
  );
}

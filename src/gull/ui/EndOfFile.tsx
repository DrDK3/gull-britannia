/**
 * The end of a file, one screen at a time: the intercept (the other side's memorandum about what just happened, as a
 * typed carbon copy), Mother's debrief, (after the last file, an epilogue with the credits over the river), then the
 * performance review, then the next file. Every screen can be skipped,
 * and "Try again" is on every one of them: a retry is never more than one action away. A Compromised run goes the same
 * way with its own debrief, and offers "Try again" first.
 *
 * And Form 7G, the operative's personnel file: from the review and from the title menu.
 */
import { RunOrders, ServiceRecord } from './OrdersPaper';
import { GLASS_FILES } from '../app/touch';
import { useId, useRef, useState, type ReactNode } from 'react';
import { track } from '../app/analytics';
import { OPERATIONS } from '../app/briefings';
import { SITE_URL } from '../app/config';
import { campaignResult, cardFileName, fileName, shareResult, shareText } from '../app/share';
import type { GameState, GullGame } from '../app/game';
import type { File7G, FileRecord } from '../game/awards';
import { fmtTime } from '../game/mission';
import { hasSecondSitting } from '../game/operations';
import { FILE_IDS, PERSONNEL_FILE, STORY, secondOf, type PersonnelEntry } from '../game/story';
import { STATIONS, rankFor } from '../game/survey';
import { Credits } from './Credits';
import { useDialog } from './dialog';
import { PadHints } from './keys';
import { FieldBookSheet, RunBook } from './FieldBook';
import { MedalCaseSheet, RunHonours } from './MedalCase';
import { PrintFigure } from './Print';
import { SheetBody } from './SheetBody';
import { FeedbackLink, ShareRow } from './Share';

type Step = 'intercept' | 'debrief' | 'epilogue' | 'review';

/** A card that takes the screen, described by its body so that a screen reader reads it on opening. */
export function Sheet({ label, className = '', onClose, body, foot }: { label: string; className?: string; onClose?: () => void; body: ReactNode; foot: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useDialog(ref, onClose);
  return (
    <div className="gb-overlay">
      <div ref={ref} className={`gb-card gb-sheet ${className}`} role="dialog" aria-modal="true" aria-label={label} aria-describedby={id}>
        {/* The body scrolls and holds no control of its own: it takes the focus so that the keyboard can scroll it. */}
        <SheetBody id={id} label={label} focusable>
          {body}
        </SheetBody>
        <div className="gb-actions gb-sheet-foot">
          {foot}
          <PadHints back={!!onClose} />
        </div>
      </div>
    </div>
  );
}

export function EndOfFile({ game, st }: { game: GullGame; st: GameState }) {
  const r = st.results;
  const rec = st.record;
  const story = rec ? STORY[rec.file] : undefined;
  const steps: Step[] = rec ? (story?.epilogue ? ['intercept', 'debrief', 'epilogue', 'review'] : ['intercept', 'debrief', 'review']) : ['review'];
  const [at, setAt] = useState(0);
  const [form, setForm] = useState(false);
  const [cased, setCased] = useState(false);
  const [booked, setBooked] = useState(false);
  if (!r) return null;
  const step = steps[Math.min(at, steps.length - 1)]!;
  const lost = r.outcome === 'compromised';
  // (sitting, D174) The sheets of a second sitting say so, and lead back to the cabinet, not on to a file long closed.
  const again = r.sitting === 2;
  const next = () => setAt(at + 1);
  const review = () => setAt(steps.length - 1);
  const retry = (
    <button key="retry" className={lost ? 'gb-primary' : ''} data-autofocus={lost ? true : undefined} onClick={() => game.restart()}>
      Try again
    </button>
  );
  /**
   * The foot of the intercept, the debrief and the epilogue: on, skip, and try again. When the next sheet is the review,
   * "skip" would do what "on" does, so there is only the one.
   */
  const onward = (what: string) => {
    const skip =
      at + 1 < steps.length - 1 ? (
        <button key="skip" onClick={review}>
          Skip to the review
        </button>
      ) : null;
    return lost
      ? [
          retry,
          <button key="on" onClick={next}>
            {what}
          </button>,
          skip,
        ]
      : [
          <button key="on" className="gb-primary" data-autofocus onClick={next}>
            {what}
          </button>,
          skip,
          retry,
        ];
  };

  if (form) return <Form7G st={st} record={rec} onClose={() => setForm(false)} />;
  // (medals) The medal case, from the review's "Honours and awards".
  if (cased) return <MedalCaseSheet st={st} onClose={() => setCased(false)} />;
  if (booked) return <FieldBookSheet st={st} onClose={() => setBooked(false)} />;

  // The file's photographs for these sheets (game/photographs.ts): how it ended, beside the intercept; what the debrief
  // reveals, beside the debrief. Taken as the sheet comes up; "Developing" until then.
  const endPrint = rec ? st.prints.find((p) => p.id === `${rec.file}:end`) : undefined;
  const revealPrint = rec ? st.prints.find((p) => p.id === `${rec.file}:reveal`) : undefined;

  if (step === 'intercept' && rec) {
    const i = rec.intercept;
    return (
      <Sheet
        key="intercept"
        label={`Intercepted: ${rec.title}`}
        className="gb-dossier gb-carbon"
        onClose={review}
        body={
          <>
            <div className="gb-stamp">Intercepted · carbon copy{again && ' · Second sitting'}</div>
            {endPrint && <PrintFigure print={endPrint} size="sheet" tilt={1.4} />}
            <p className="gb-carbon-head">{i.heading}</p>
            <div className="gb-carbon-body">
              {i.body.map((l, k) => (
                <p key={k}>{l}</p>
              ))}
            </div>
            {i.footnote && <p className="gb-carbon-foot">{i.footnote}</p>}
          </>
        }
        foot={onward('On to the debrief')}
      />
    );
  }

  if (step === 'debrief' && rec) {
    return (
      <Sheet
        key="debrief"
        label={`Debrief: ${rec.title}`}
        className="gb-dossier"
        onClose={review}
        body={
          <>
            <div className="gb-stamp">
              {lost ? 'Debrief · compromised' : 'Debrief'}
              {again && ' · Second sitting'}
            </div>
            <h2>{rec.title}</h2>
            {revealPrint && <PrintFigure print={revealPrint} size="sheet" tilt={-1.8} />}
            <p className="gb-debrief">{rec.debrief.replace(/^DEBRIEF\.\s*/, '')}</p>
            <p className="gb-signed">{story?.signs ?? 'MOTHER, for the Committee'}</p>
          </>
        }
        foot={onward(story?.epilogue ? 'Afterwards' : 'On to the review')}
      />
    );
  }

  if (step === 'epilogue' && rec && story?.epilogue) {
    const e = story.epilogue;
    return (
      <Sheet
        key="epilogue"
        label={`Afterwards: ${rec.title}`}
        className="gb-dossier gb-epilogue"
        onClose={review}
        body={
          <>
            <div className="gb-stamp">Afterwards</div>
            <h2>{rec.title}</h2>
            {(lost ? e.compromised : e.standard).map((l, k) => (
              <p key={k} className="gb-debrief" data-epilogue-line>
                {l}
              </p>
            ))}
            <p className="gb-signed">{e.signed}</p>
            <hr />
            <Credits />
          </>
        }
        foot={onward('On to the review')}
      />
    );
  }

  const idx = OPERATIONS.findIndex((o) => o.id === r.missionId);
  // A compromised operation is not done: it opens no further file, and the first thing offered is another go.
  const nextOp = !lost && !again && idx >= 0 ? OPERATIONS.slice(idx + 1).find((o) => o.playable && !o.postscript && !o.found) : undefined;
  // (review 11, C-1) The next file wants a keyboard, and there is only a thumb: say so, and offer what a thumb can fly.
  const noKeys = !!nextOp && st.thumbsOnly && !GLASS_FILES.has(nextOp.id);
  // After the campaign's last file, its postscript: offered second, since the campaign has ended and says so first.
  // handoff: (File 9) and after that postscript, the second: each is offered by the file it follows (`after`).
  const postscript = !lost && !again && idx >= 0 && !nextOp ? OPERATIONS.find((o) => o.playable && o.postscript && o.after === r.missionId) : undefined;
  const remarks = [...(rec?.remarks.first ?? []), ...r.remarks, ...(rec?.remarks.last ?? [])];
  const share = shareResult(r, rec, SITE_URL);
  return (
    <Sheet
      key="review"
      label={`${lost ? 'Compromised' : 'Performance review'}${again ? ', second sitting' : ''}: ${r.title}`}
      className="gb-dossier gb-results"
      onClose={() => game.toTitle()}
      body={
        <>
          <div className="gb-stamp">
            {lost ? 'Compromised' : 'Performance review'}
            {again && ' · Second sitting'}
          </div>
          <h2>{r.title}</h2>
          <div className="gb-grade">
            <span className="gb-grade-letter">{r.grade}</span>
            <span>
              {r.gradeTitle}
              <br />
              <span className="gb-fine">
                {r.total} points · {fmtTime(r.time)} · highest alert: {r.alertPeak}
              </span>
            </span>
          </div>
          {/* handoff: qa. Each file's own line (story/mN.ts `lost`): File 1's dispatch and table were shown for every file. */}
          {lost && <p className="gb-approach">{(again ? secondOf(r.missionId)?.lost : STORY[r.missionId as keyof typeof STORY]?.lost) ?? 'The operation was lost. The operative was not. Nothing is filed.'}</p>}
          {!lost && r.approach && (
            <p className="gb-approach" data-approach={r.approach.id}>
              <b>Approach: {r.approach.title}.</b> {r.approach.citation}.
            </p>
          )}
          {!lost && !again && hasSecondSitting(r.missionId) && (
            <p className="gb-approach" data-again-open>
              The garrison has read the report on this file. It can be sat again: “Second sitting”, beside it in the cabinet.
            </p>
          )}
          {/* The score first, then the way out: at 960×540 the table is not under the foot. */}
          <table>
            <tbody>
              {r.lines.map(([label, pts], i) => (
                <tr key={i}>
                  <td>{label}</td>
                  <td className="gb-pts">{pts}</td>
                </tr>
              ))}
              <tr className="gb-total">
                <td>Total</td>
                <td className="gb-pts">{r.total}</td>
              </tr>
            </tbody>
          </table>
          {/* launch: the way out. A line for the clipboard and a card to save, won or lost. */}
          <ShareRow text={shareText(share)} card={() => ({ kind: 'file', result: share })} fileName={cardFileName(fileName(share))} onShared={(w) => track(w === 'copied' ? 'share-copied' : 'card-saved', { file: r.missionId })} />
          <h3 className="gb-h">Remarks of the Committee</h3>
          {remarks.map((x, i) => (
            <p key={i} className="gb-remark">
              {x}
            </p>
          ))}
          {rec ? (
            <>
              <h3 className="gb-h">Entered on Form 7G</h3>
              {lost ? (
                <p className="gb-fine">Nothing is entered for a Compromised operation.</p>
              ) : rec.awarded.length ? (
                <ul className="gb-entries" data-entries>
                  {rec.awarded.map((a) => (
                    <Entry key={a.id} a={a} />
                  ))}
                </ul>
              ) : (
                <p className="gb-fine">Nothing this time. The Committee notes the operative’s attendance.</p>
              )}
            </>
          ) : (
            r.debrief && <p className="gb-debrief">{r.debrief}</p>
          )}
          {/* (orders, O-117) Any order of the day this run carried out. */}
          {st.runOrders && <RunOrders run={st.runOrders} />}
          {/* (medals, O-64) What this run earned, the new ones marked; the whole case a button away. */}
          {st.runMedals && <RunHonours run={st.runMedals} onOpen={() => setCased(true)} />}
          {/* (badges, O-114) What this run entered in the field book, with any badge; the book a button away. */}
          {st.runBook && <RunBook run={st.runBook} onOpen={() => setBooked(true)} />}
          <FeedbackLink where="review" />
        </>
      }
      foot={
        lost ? (
          <>
            {retry}
            {rec && <button onClick={() => setForm(true)}>Form 7G</button>}
            <button onClick={() => game.toTitle()}>Back to the files</button>
          </>
        ) : (
          <>
            {noKeys ? (
              <button className="gb-primary" data-autofocus data-sound="begin" onClick={() => game.startOperation('free', 'breeze')}>
                Free flight, off duty
              </button>
            ) : nextOp ? (
              <button className="gb-primary" data-autofocus onClick={() => game.showBriefing(nextOp.id)}>
                Proceed to File {OPERATIONS.indexOf(nextOp) + 1}: {nextOp.title}
              </button>
            ) : (
              <button className="gb-primary" data-autofocus onClick={() => game.toTitle()}>
                Back to the files
              </button>
            )}
            {postscript && (
              <button data-postscript onClick={() => game.showBriefing(postscript.id)}>
                Postscript: {postscript.title}
              </button>
            )}
            {retry}
            {rec && <button onClick={() => setForm(true)}>Form 7G</button>}
            {nextOp && <button onClick={() => game.toTitle()}>Title screen</button>}
          </>
        )
      }
    />
  );
}

function Entry({ a, fresh = false }: { a: PersonnelEntry; fresh?: boolean }) {
  return (
    <li className={`gb-entry gb-entry-${a.kind}`} data-entry={a.id}>
      <span className="gb-entry-kind">{a.kind === 'citation' ? 'Citation' : 'Reprimand'}:</span> <b>{a.title}.</b> {a.text}
      {fresh && <span className="gb-entry-new"> (new)</span>}
    </li>
  );
}

/**
 * Form 7G: Section G's personnel file on the operative. The standing particulars, then a page for each file played:
 * citations and reprimands, the line the Kommandatura added to Private Borovsky's record, what was left in the pot,
 * the garrison's description of the gull, and Mother's note in her own hand.
 */
export function Form7G({ st, record, onClose }: { st: GameState; record?: FileRecord; onClose: () => void }) {
  const f: File7G = st.personnel;
  const played = FILE_IDS.filter((id) => (f.files[id]?.filed ?? 0) > 0);
  const fresh = new Set(record?.outcome === 'complete' ? record.awarded.map((a) => a.id) : []);
  return (
    <Sheet
      label="Form 7G: personnel file"
      className="gb-dossier gb-form7g"
      onClose={onClose}
      body={
        <>
          <div className="gb-stamp">{PERSONNEL_FILE.form}</div>
          {/* (orders, O-117) The service record comes first; on a stranger's form, whose record is empty, last. */}
          {st.saved.done.length > 0 && <ServiceRecord st={st} />}
          <dl className="gb-form-particulars">
            {PERSONNEL_FILE.lines.map((l) => {
              const at = l.indexOf(': ');
              return (
                <div key={l}>
                  <dt>{l.slice(0, at)}</dt>
                  <dd>{l.slice(at + 2)}</dd>
                </div>
              );
            })}
          </dl>
          {/* The survey of the occupied town (Form 27G), when begun: its count and grade; complete, a stamp. */}
          {st.survey.fixed.length > 0 && (
            <p className="gb-fine gb-form-survey" data-survey={st.survey.fixed.length}>
              {st.survey.fixed.length >= STATIONS.length && <span className="gb-stamp">Surveyor</span>} Form 27G, survey of the occupied town: {st.survey.fixed.length} of {STATIONS.length} stations fixed. Grade: {rankFor(st.survey.fixed.length)}.
            </p>
          )}
          {!st.saved.done.length && <ServiceRecord st={st} />}
          {!played.length && <p className="gb-fine">No operations on file. The Committee awaits developments.</p>}
          {played.map((id) => {
            const s = STORY[id];
            const e = f.files[id]!;
            const got = s.personnel.filter((p) => e.awards.includes(p.id));
            const cites = got.filter((p) => p.kind === 'citation');
            const reps = got.filter((p) => p.kind === 'reprimand');
            const total = s.personnel.filter((p) => p.kind === 'citation').length;
            return (
              <section key={id} className="gb-form-file" data-file={id}>
                <h3 className="gb-h">
                  File {s.number}: {s.title}
                </h3>
                <p className="gb-fine">
                  {s.district}. Filed {e.filed === 1 ? 'once' : `${e.filed} times`}. Citations on file: {cites.length} of {total}.
                </p>
                {got.length ? (
                  <ul className="gb-entries">
                    {[...cites, ...reps].map((a) => (
                      <Entry key={a.id} a={a} fresh={fresh.has(a.id)} />
                    ))}
                  </ul>
                ) : (
                  <p className="gb-fine">No citations. No reprimands. Present.</p>
                )}
                <dl className="gb-form-lines">
                  <div>
                    <dt>Record of Pte G. Borovsky, extract</dt>
                    <dd>{s.borovskyFile}</dd>
                  </div>
                  <div>
                    <dt>Left in the pot</dt>
                    <dd>{s.pot}</dd>
                  </div>
                  <div>
                    <dt>Described by the Kommandatura as</dt>
                    <dd>{s.garrisonNote}</dd>
                  </div>
                  {/* handoff: (squad) No. 4 Section's orders for the day after the file. */}
                  <div>
                    <dt>No. 4 Section, Part II Orders, extract</dt>
                    <dd>{s.sectionOrders}</dd>
                  </div>
                </dl>
                {/* The file's photographs taken this visit (they are not kept with the file when the page closes). */}
                {st.prints.some((p) => p.file === id && p.url) && (
                  <div className="gb-form-prints" data-prints={id}>
                    <h4 className="gb-h">Photographs attached (this visit only)</h4>
                    <div className="gb-print-row">
                      {st.prints
                        .filter((p) => p.file === id && p.url)
                        .map((p, k) => (
                          <PrintFigure key={p.id} print={p} size="thumb" tilt={k % 2 ? 1.2 : -1.2} />
                        ))}
                    </div>
                  </div>
                )}
                <p className="gb-hand">
                  <span className="gb-sr">Mother’s note, by hand: </span>
                  {s.mothersNote} <span className="gb-hand-sig">{s.signs ?? 'M.'}</span>
                </p>
              </section>
            );
          })}
        </>
      }
      foot={
        <>
          <button className="gb-primary" data-autofocus onClick={onClose}>
            Close the file
          </button>
          {played.length > 0 && <ShareRow card={() => ({ kind: 'campaign', result: campaignResult(f, st.saved.best, st.saved.done, SITE_URL) })} fileName={cardFileName('Form 7G')} saveLabel="Save the whole file" onShared={() => track('card-saved', { file: 'form7g' })} />}
        </>
      }
    />
  );
}

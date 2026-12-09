/**
 * Form 27G, the survey of the occupied town (game/survey.ts), on the same stationery as Form 7G: the logbook, reached
 * from the title and from free flight's pause sheet, and Mother's memoranda, which come at a third, two thirds and
 * the end. Paper, typewriter, a stamp, her hand. The keyboard, the trackpad and the pad open, read and close them as
 * they do the other sheets (the body takes the focus and scrolls).
 */
import type { GameState, GullGame } from '../app/game';
import { DISTRICTS, FORM_27G, STATIONS, rankFor, thresholds, type SurveyRecord, type Threshold } from '../game/survey';
import { Sheet } from './EndOfFile';
import { Sign } from './Sign';

/** The stations by district, fixed or not, with what Mother said of each one fixed; the rank and the memoranda. */
export function LogbookBody({ survey, campaignDone = false }: { survey: SurveyRecord; campaignDone?: boolean }) {
  const fixed = new Set(survey.fixed);
  const total = STATIONS.length;
  const n = STATIONS.filter((s) => fixed.has(s.id)).length;
  const sent = thresholds(total).filter((t) => survey.memos.includes(t.id) || n >= t.at);
  const complete = n >= total;
  return (
    <div className="gb-logbook" data-survey-count={n}>
      <div className="gb-stamp">{FORM_27G.form}</div>
      {complete && (
        <div className="gb-stamp gb-stamp-big" data-survey-complete>
          Survey complete
        </div>
      )}
      <h2>{FORM_27G.title}</h2>
      {FORM_27G.preamble.map((p) => (
        <p key={p} className="gb-fine">
          {p}
        </p>
      ))}
      {campaignDone && <p className="gb-fine">{FORM_27G.afterCampaign}</p>}
      <dl className="gb-form-particulars">
        <div>
          <dt>Surveyor</dt>
          <dd>Operative SCRUMPY</dd>
        </div>
        <div>
          <dt>Grade</dt>
          <dd data-survey-rank>{rankFor(n, total)}</dd>
        </div>
        <div>
          <dt>Stations fixed</dt>
          <dd>
            <b>{n}</b> of {total}
          </dd>
        </div>
        <div>
          <dt>Method</dt>
          <dd>{FORM_27G.method}</dd>
        </div>
        <div>
          <dt>Instruments</dt>
          <dd>{FORM_27G.instruments}</dd>
        </div>
      </dl>
      {DISTRICTS.map((d) => {
        const here = STATIONS.filter((s) => s.district === d.id);
        const got = here.filter((s) => fixed.has(s.id)).length;
        return (
          <section key={d.id} className="gb-form-file" data-district={d.id}>
            <h3 className="gb-h">
              {d.name} <span className="gb-fine">· {got} of {here.length}</span>
            </h3>
            <ul className="gb-stations">
              {here.map((s) => {
                const on = fixed.has(s.id);
                return (
                  <li key={s.id} className={on ? 'gb-station-fixed' : 'gb-station-open'} data-station={s.id} data-fixed={on}>
                    <span className="gb-station-name">
                      <Sign id={on ? 'tick' : 'ring'} /> <span className="gb-sr">{on ? 'Fixed: ' : 'Not yet fixed: '}</span>
                      <b>{s.name}</b>
                      {s.skill && <span className="gb-fine"> (takes some flying)</span>}
                    </span>
                    {on ? (
                      s.lines.map((l) => (
                        <span key={l} className="gb-station-line">
                          {l}
                        </span>
                      ))
                    ) : (
                      <span className="gb-station-line gb-fine" aria-hidden="true">
                        {FORM_27G.unfixed}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {sent.length > 0 && (
        <section className="gb-form-file">
          <h3 className="gb-h">Memoranda on file</h3>
          {sent.map((t) => (
            <Memo key={t.id} t={t} />
          ))}
        </section>
      )}
    </div>
  );
}

/** One of Mother's memoranda: typed, with her name by hand. */
function Memo({ t }: { t: Threshold }) {
  return (
    <div className="gb-memo" data-memo={t.id}>
      <p className="gb-memo-head">{FORM_27G.memoHead}</p>
      {t.memo.map((l) => (
        <p key={l}>{l}</p>
      ))}
      <p className="gb-hand">
        <span className="gb-sr">Signed by hand: </span>Mother
      </p>
    </div>
  );
}

/** The logbook as a sheet of its own (from the title screen). */
export function Logbook({ st, onClose }: { st: GameState; onClose: () => void }) {
  return (
    <Sheet
      label="Form 27G: survey of the occupied town"
      className="gb-dossier gb-form7g gb-logbook-sheet"
      onClose={onClose}
      body={<LogbookBody survey={st.survey} campaignDone={st.saved.done.includes('m6')} />}
      foot={
        <button className="gb-primary" data-autofocus onClick={onClose}>
          Close the logbook
        </button>
      }
    />
  );
}

/**
 * Mother's memorandum, at a third, two thirds and the end of the survey: the game is paused under it. The last is the
 * closing card: the stamp, the grade, and the line now on the title screen.
 */
export function MemoCard({ game, st }: { game: GullGame; st: GameState }) {
  const t = thresholds(STATIONS.length).find((x) => x.id === st.surveyMemo);
  if (!t) return null;
  const last = t.id === 'complete';
  return (
    <Sheet
      label={last ? 'The survey is complete' : 'Memorandum'}
      className={`gb-dossier gb-form7g gb-memo-card ${last ? 'gb-memo-last' : ''}`}
      onClose={() => game.closeMemo('fly')}
      body={
        <>
          <div className="gb-stamp">{last ? 'Survey complete' : 'Memorandum'}</div>
          <h2>{last ? FORM_27G.title : `Form 27G: ${t.at} of ${STATIONS.length}`}</h2>
          <Memo t={t} />
          <dl className="gb-form-particulars">
            <div>
              <dt>Grade</dt>
              <dd>{t.rank}</dd>
            </div>
          </dl>
          {last && <p className="gb-fine">{FORM_27G.titleLine}</p>}
        </>
      }
      foot={
        <>
          <button className="gb-primary" data-autofocus onClick={() => game.closeMemo('fly')}>
            {last ? 'Back to the harbour' : 'Carry on'}
          </button>
          <button onClick={() => game.closeMemo('logbook')}>Open the logbook</button>
        </>
      }
    />
  );
}

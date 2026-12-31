/**
 * The end of the exercise after File 2 (game/exercise.ts), two pages as a file's end is: the cruiser's gunnery log, an
 * extract written from what the gull did; then Section G's form, with the grade, the time, the best before it, and
 * Mother's one remark. There is nothing else on it: no points, no medal, nothing new on file but the one line.
 */
import { useState } from 'react';
import type { GameState, GullGame } from '../app/game';
import { BOOMS } from '../game/gunlane';
import { fmtTime } from '../game/mission';
import { EXERCISE, EXERCISE_FORM as F, EXERCISE_REMARK, QUALIFIED_AS, gunneryLog } from '../game/story/exercise';
import { Sheet } from './EndOfFile';

/** 0:41.3: two passes in the same second are told apart. */
const clock = (t: number): string => `${fmtTime(t)}.${Math.floor(t * 10) % 10}`;

/** `page`: the page it opens at (the tests ask for the second). */
export function ExerciseEnd({ game, st, page = 1 }: { game: GullGame; st: GameState; page?: 1 | 2 }) {
  const [turned, setTurned] = useState(page === 2);
  const x = st.results?.exercise;
  if (!x) return null;
  const again = <button onClick={() => game.restart()}>Fly it again</button>;
  if (!turned) {
    const log = gunneryLog(x.log);
    return (
      <Sheet
        key="log"
        label={`Intercepted: ${EXERCISE.title}`}
        className="gb-dossier gb-carbon"
        onClose={() => setTurned(true)}
        body={
          <>
            <div className="gb-stamp">Intercepted · carbon copy</div>
            <p className="gb-carbon-head">{log.heading}</p>
            <div className="gb-carbon-body" data-gunnery-log>
              {log.body.map((l, k) => (
                <p key={k}>{l}</p>
              ))}
            </div>
            {log.footnote && <p className="gb-carbon-foot">{log.footnote}</p>}
          </>
        }
        foot={
          <>
            <button className="gb-primary" data-autofocus onClick={() => setTurned(true)}>
              On to the form
            </button>
            {again}
          </>
        }
      />
    );
  }
  const was = st.wasQualified;
  const kept = st.saved.qualified;
  const entered = !was ? F.kept : kept && (kept.grade !== was.grade || kept.time !== was.time) ? F.better : F.notBetter;
  const rows: [string, string][] = [
    [F.rows.time, clock(x.time)],
    [F.rows.before, was ? `${clock(was.time)}. ${QUALIFIED_AS[was.grade]}` : F.noBefore],
    [F.rows.route, x.grade === 'route' ? F.offForm : F.onForm],
    [F.rows.booms, `${x.booms} of ${BOOMS.length}`],
    [F.rows.chalk, x.chalked ? String(x.chalked) : F.nil],
    [F.rows.vessel, F.vessel],
    [F.rows.examiner, F.examiner],
  ];
  return (
    <Sheet
      key="form"
      label={`${F.heading}: ${QUALIFIED_AS[x.grade]}`}
      className="gb-dossier gb-form12"
      onClose={() => game.toTitle()}
      body={
        <>
          <div className="gb-stamp">{F.stamp}</div>
          <h2>{F.heading}</h2>
          <p className="gb-qualified" data-qualified={x.grade}>
            {QUALIFIED_AS[x.grade]}
          </p>
          <table className="gb-ledger">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="gb-debrief" data-remark>
            {EXERCISE_REMARK[x.grade]}
          </p>
          <p className="gb-signed">{F.signed}</p>
          <p className="gb-fine" data-entered>
            {entered}
          </p>
        </>
      }
      foot={
        <>
          <button className="gb-primary" data-autofocus onClick={() => game.toTitle()}>
            Back to the files
          </button>
          {again}
        </>
      }
    />
  );
}

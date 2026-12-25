/**
 * The last carbon (review 11, C-8), on Form 7G's paper: the one sheet that gathers the whole, opened from the title's
 * line once File 6 is closed. Its words are the game's (game/story/lastCarbon.ts): the work done, a file a line; the
 * people as File 6 left them; and what is still in the drawer, which is where a finished player learns that one file
 * was never issued. The keyboard, the trackpad and the pad read and close it as they do the other sheets.
 */
import type { GameState } from '../app/game';
import { MEDALS, heldCount } from '../game/medals';
import { lastCarbon } from '../game/story/lastCarbon';
import { STATIONS } from '../game/survey';
import { Sheet } from './EndOfFile';

export function LastCarbon({ st, onClose }: { st: GameState; onClose: () => void }) {
  const c = lastCarbon({
    done: st.saved.done,
    best: st.saved.best,
    second: st.saved.second,
    found: st.saved.found,
    surveyed: st.survey.fixed.length,
    stations: STATIONS.length,
    medals: heldCount(st.medals),
    medalsOf: MEDALS.length,
  });
  return (
    <Sheet
      label={`${c.open}: ${c.title.toLowerCase()}`}
      className="gb-dossier gb-form7g gb-carbon"
      onClose={onClose}
      body={
        <div data-last-carbon data-drawer={c.empty ? 0 : c.drawer.length}>
          <div className="gb-stamp">{c.stamp}</div>
          <h2>{c.title}</h2>
          <p className="gb-fine">{c.preamble}</p>
          <section className="gb-form-file" data-carbon="work">
            <h3 className="gb-h">{c.workHeading}</h3>
            <dl className="gb-form-lines">
              {c.work.map((w) => (
                <div key={w.file} data-file={w.file}>
                  <dt>
                    File {w.number}
                    {w.grade && <span className="gb-carbon-grade"> · {w.grade}</span>}
                  </dt>
                  <dd>
                    <b>{w.title}.</b> {w.text}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="gb-form-file" data-carbon="persons">
            <h3 className="gb-h">{c.personsHeading}</h3>
            <dl className="gb-form-lines">
              {c.persons.map((x) => (
                <div key={x.who}>
                  <dt>{x.who}</dt>
                  <dd>{x.text}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="gb-form-file" data-carbon="drawer">
            <h3 className="gb-h">{c.drawerHeading}</h3>
            <ul className="gb-entries">
              {c.drawer.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>
          <p className="gb-fine gb-carbon-foot">{c.foot}</p>
        </div>
      }
      foot={
        <button className="gb-primary" data-autofocus onClick={onClose}>
          {c.close}
        </button>
      }
    />
  );
}

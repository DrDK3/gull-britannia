import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { track } from '../app/analytics';
import { BRIEFINGS, OPERATIONS } from '../app/briefings';
import { recordsOf } from '../app/ordersDesk';
import { papersOffered } from '../app/papers';
import { WHO_AND_SINCE } from '../app/since';
import { hasSecondSitting } from '../game/operations';
import type { GameState, GullGame, PauseTab } from '../app/game';
import type { ActionId } from '../game/actions';
import { fmtTime } from '../game/mission';
import { WEATHERS, WEATHER_IDS } from '../game/weather';
import { useDialog } from './dialog';
import { Credits } from './Credits';
import { EndOfFile, Form7G } from './EndOfFile';
import { ExerciseEnd } from './ExerciseEnd';
import { EXERCISE_ID } from '../game/exercise';
import { EXERCISE, QUALIFIED_AS } from '../game/story/exercise';
import { Hud, Speaker } from './Hud';
import { Thumbs, TurnCard } from './Thumbs';
import { hasOrders, OrdersPage7, OrdersPaper, OrdersToCome } from './OrdersPaper';
import { GLASS_FILES } from '../app/touch';
import { goWords, PAD_NOTE, TRACKPAD_NOTE } from '../app/steerWords';
import { CARBON_OPEN } from '../game/story/lastCarbon';
import { LastCarbon } from './LastCarbon';
import { Logbook, LogbookBody, MemoCard } from './Logbook';
import { FieldBookBody, FieldBookSheet } from './FieldBook';
import { MedalCaseBody, MedalCaseSheet } from './MedalCase';
import { enteredCount } from '../game/fieldbook';
import { MEDALS, heldCount } from '../game/medals';
import { SPECIES } from '../game/wildlife';
import { DecodeCard } from './Decode';
import { FORM_27G, STATIONS } from '../game/survey';
import { SettingsTabs } from './Settings';
import { FeedbackLink } from './Share';
import { Sign } from './Sign';
import { ControlsList, Keys, PadContext, PadHints } from './keys';
import { PadMenus } from './padNav';
import { SheetBody } from './SheetBody';
import { watchSounds } from './sounds';

export function App({ game }: { game: GullGame }) {
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  // (mixdown) The interface's sounds: one listener here, and no screen need know of it.
  useEffect(() => (root.current ? watchSounds(root.current, game) : undefined), [game]);
  const st = useSyncExternalStore(
    (fn) => game.subscribe(fn),
    () => game.state,
  );
  useEffect(() => {
    const el = host.current;
    if (!el || el.dataset.attached) return;
    el.dataset.attached = '1';
    void game.attach(el);
  }, [game]);
  // The gamepad on the cards: nothing polls until a pad is connected (game.ts); this only answers when it does.
  useEffect(() => {
    const menus = new PadMenus(game);
    game.padMenu = menus;
    return () => {
      menus.dispose();
      if (game.padMenu === menus) game.padMenu = undefined;
    };
  }, [game]);
  const pad = st.device === 'pad';
  // The thumbs' game (app/touch.ts): its buttons on the glass, and a card in their place while it is held upright.
  const touch = st.inputMode === 'touch';
  const turn = touch && st.upright;
  const rev = st.bindingsRev;
  // A new value whenever the bindings change (rev), so that a remapped pad's labels are drawn again.
  const padHints = useMemo(() => ({ show: pad, rev, label: (id: ActionId) => game.input.label(id, 'pad') }), [pad, rev, game]);
  const playing = st.screen === 'playing';
  const s = st.settings;
  // The player's sizes and subtitle background reach the HUD and the cards through custom properties and classes.
  const scale = { '--hud-scale': s.hudScale, '--text-scale': s.textScale, '--sub-scale': s.subtitleSize } as CSSProperties;
  return (
    <PadContext.Provider value={padHints}>
    <main ref={root} className={`gb-root gb-sub-${s.subtitleBg} ${s.reducedMotion ? 'gb-reduced' : ''} ${pad ? 'gb-pad' : ''} ${touch ? 'gb-touch' : ''}`} style={scale}>
      <div ref={host} className="gb-canvas" />
      {/* At the Ready gate there is the scene and one card: the HUD comes up with control. */}
      {playing && st.gate !== 'ready' && <Hud game={game} st={st} />}
      {playing && touch && st.gate === 'flying' && <Thumbs game={game} st={st} />}
      {playing && turn && st.gate !== 'flying' && !st.contextLost && <TurnCard game={game} />}
      {playing && !turn && st.gate === 'ready' && !st.contextLost && <ReadyGate game={game} st={st} />}
      {playing && !turn && st.gate === 'paused' && !st.contextLost && <PauseMenu game={game} st={st} />}
      {playing && st.contextLost && (
        <div className="gb-overlay" role="alert" data-pad-layer>
          <div className="gb-card">
            <div className="gb-stamp">Signal lost</div>
            <h2>The picture has gone</h2>
            <p>Your browser lost its graphics. The operation is paused and nothing has been lost. It usually comes back by itself in a moment.</p>
            <div className="gb-actions">
              <button className="gb-primary" onClick={() => location.reload()}>
                Reload the game
              </button>
            </div>
          </div>
        </div>
      )}
      {st.screen === 'title' && <Title game={game} st={st} />}
      {st.screen === 'briefing' && <BriefingCard key={st.operation} game={game} st={st} />}
      {st.screen === 'results' && st.results?.exercise && <ExerciseEnd key={`q1:${st.results.time}`} game={game} st={st} />}
      {st.screen === 'results' && st.results && !st.results.exercise && <EndOfFile key={`${st.results.missionId}:${st.results.time}`} game={game} st={st} />}
      {st.screen === 'loading' && <Loading st={st} />}
      {st.screen === 'error' && <ErrorCard st={st} />}
    </main>
    </PadContext.Provider>
  );
}

/** A card that takes the screen: a dialog for assistive technology, with the keyboard kept inside it. */
function Card({ label, view, className = '', overlay = '', onClose, adjust = false, children }: { label: string; /** Which view of a card of several this is (sounds.ts). */ view?: string; className?: string; overlay?: string; onClose?: () => void; adjust?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return (
    <div className={`gb-overlay ${overlay}`}>
      <div ref={ref} className={`gb-card ${className}`} role="dialog" aria-modal="true" aria-label={label} data-view={view}>
        {children}
        <PadHints back={!!onClose} adjust={adjust} />
      </div>
    </div>
  );
}

function Loading({ st }: { st: GameState }) {
  return (
    <div className="gb-overlay gb-loading">
      <div className="gb-card" role="status" aria-live="polite">
        <div className="gb-stamp">Section G · Most secret</div>
        <h1>Gull Britannia</h1>
        <p>{st.progress}</p>
        {/*
          A bar that moves at each stage and is otherwise still. A continuously animated one keeps the compositor busy,
          which on a machine without a graphics card nearly doubled the load (9 s to 17 s, measured).
        */}
        <div className="gb-loadbar" role="progressbar" aria-label="Loading" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(st.loaded * 100)}>
          <i style={{ width: `${Math.round(st.loaded * 100)}%` }} />
        </div>
        <p className="gb-fine">The whole town is being laid out: seconds on most computers, a minute or so on a slow one. The bar moves in a few large steps.</p>
      </div>
    </div>
  );
}

function ErrorCard({ st }: { st: GameState }) {
  return (
    <Card label="The game could not start">
      <div className="gb-stamp">Operation scrubbed</div>
      <h1>Gull Britannia</h1>
      <p className="gb-error">{st.error}</p>
      {st.issues.length > 0 && (
        <details>
          <summary>Details</summary>
          {st.issues.map((i) => (
            <p key={i} className="gb-fine">
              {i}
            </p>
          ))}
        </details>
      )}
      <div className="gb-actions">
        <button className="gb-primary" data-autofocus onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    </Card>
  );
}

/** (Exported for tests/gull/exerciseDesk.test.ts.) */
export function Title({ game, st }: { game: GullGame; st: GameState }) {
  type View = 'menu' | 'weather' | 'settings' | 'controls' | 'credits' | 'personnel' | 'logbook' | 'medals' | 'book' | 'carbon';
  const [view, setViewNow] = useState<View>('menu');
  // (medals, O-64) The page the menu came back from: its button takes the focus again, not File 1's.
  const [back, setBack] = useState<View | null>(null);
  const setView = (v: View) => {
    if (v === 'menu') setBack(view);
    setViewNow(v);
  };
  // (orders) Form 7G is opened from its own button, or from the orders' paper: the focus goes back to the one used.
  const [byPaper, setByPaper] = useState(false);
  const backTo = (v: View) => (back === v ? true : undefined);
  const done = st.saved.done;
  // (archive, D121) A file that is found, not issued (File 8), is open from the find on, and not listed before it,
  // "Unlock all operations" or not: that setting opens what is issued, and does not find anything (D138).
  const found = st.saved.found ?? [];
  const openAt = (i: number) => {
    const o = OPERATIONS[i]!;
    if (o.found) return found.includes(o.id);
    return st.settings.unlockAll || i === 0 || done.includes(o.after ?? OPERATIONS[i - 1]!.id); // handoff: (File 9) `after`: it follows File 7, not the found file
  };
  // A postscript is not listed until it is open: a fresh profile sees the campaign's six files. (finder, Y-13) Once a
  // file is found it is listed, and the postscript then has its place too, locked, so that File 8 does not follow 6.
  const anyFound = OPERATIONS.some((o) => o.found && o.playable && found.includes(o.id));
  const ops = OPERATIONS.filter((o, i) => o.playable && (!(o.postscript || o.found) || openAt(i) || (o.postscript && anyFound && o.after === 'm6')));
  // (review 11, C-1) With a finger and nothing else, a file the glass cannot finish is not offered: it says what it wants.
  const forThumb = (id: string) => !st.thumbsOnly || GLASS_FILES.has(id);
  const unlocked = (j: number) => openAt(OPERATIONS.indexOf(ops[j]!)) && forThumb(ops[j]!.id);
  const surveyed = st.survey.fixed.length;
  // (landfall, O-130) A stranger is offered the files and the harbour; the papers come with File 1 done (app/papers.ts).
  // (qualify) The exercise after File 2 is offered.
  const exam = done.includes('m2') || st.settings.unlockAll;
  const papers = papersOffered({ ...recordsOf(st), personnel: st.personnel });
  // The file to play next is the one Enter opens: File 1 for a stranger, the postscript for whoever has just closed
  // File 6, and File 1 again when there is nothing left to do.
  const nextAt = ops.findIndex((p, j) => unlocked(j) && !done.includes(p.id));
  const first = nextAt < 0 ? 0 : nextAt;
  /** One file's row on the title: its button, and before the first locked one the reason, said once. */
  const fileRow = (o: (typeof OPERATIONS)[number], i: number) => {
    const best = st.saved.best[o.id];
    const again = st.saved.second?.[o.id];
    // The file to play next: on a short screen only its line is said in full (gull.css; the rest keep theirs
    // for a screen reader), so that every file and every button is in view at 960×540.
    const next = i === nextAt;
    const open = unlocked(i);
    // A locked file is one line, its title only: the reason is said once, above the first of them.
    const firstLocked = i === ops.findIndex((_, j) => !unlocked(j));
    return (
      <Fragment key={o.id}>
        {firstLocked && (
          <p className="gb-fine gb-locked-note" id="gb-locked-note">
            {!forThumb(o.id) ? 'This file wants a keyboard. Section G has asked for longer thumbs and been refused.' : 'Finish the previous operation to open the next file.'}
          </p>
        )}
        <button className={open ? (i === first ? 'gb-primary' : '') : 'gb-locked'} data-autofocus={i === first && !back ? true : undefined} disabled={!open} aria-describedby={open ? undefined : 'gb-locked-note'} data-next={next || undefined} onClick={() => game.showBriefing(o.id)}>
          <b>
            File {OPERATIONS.indexOf(o) + 1}: {o.title}
          </b>
          {/* Every file its hook, open or not (U-17: a stranger knew only File 1 by more than its name). */}
          <span className="gb-fine"> — {o.blurb}</span>
          {best && (
            <span className="gb-best">
              <span className="gb-best-word">Best: </span>
              {best.grade}
              <span className="gb-best-points"> ({best.total})</span>
            </span>
          )}
        </button>
        {/* (sitting, D174) A file that has been closed can be sat again: beside it, with a best of its own. */}
        {done.includes(o.id) && hasSecondSitting(o.id) && forThumb(o.id) && (
          <div className="gb-again">
            <button data-again={o.id} aria-label={`File ${OPERATIONS.indexOf(o) + 1}, second sitting${again ? ` ${again.grade}: your best, ${again.total}` : ''}`} onClick={() => game.showBriefing(o.id, 2)}>
              Second sitting{again && ' '}
              {again && <span className="gb-best">{again.grade}</span>}
            </button>
          </div>
        )}
      </Fragment>
    );
  };
  if (view === 'personnel') return <Form7G st={st} onClose={() => setView('menu')} />;
  if (view === 'logbook') return <Logbook st={st} onClose={() => setView('menu')} />;
  if (view === 'medals') return <MedalCaseSheet st={st} onClose={() => setView('menu')} />;
  if (view === 'book') return <FieldBookSheet st={st} onClose={() => setView('menu')} />;
  if (view === 'carbon') return <LastCarbon st={st} onClose={() => setView('menu')} />;
  return (
    // A new view is a new card, so that the focus moves into it (to its data-autofocus control).
    <Card key={view} view={view} label="Gull Britannia" className="gb-menu" overlay="gb-title" adjust={view === 'settings'} onClose={view === 'menu' ? undefined : () => setView('menu')}>
      <div className="gb-headrow">
        <div className="gb-stamp">Section G · Most secret</div>
        <MuteButton game={game} st={st} />
      </div>
      <h1>Gull Britannia</h1>
      <p className="gb-tag">Dartmouth, Devon, 1967. The town is under occupation. The gulls are not.</p>
      {/* handoff: (landfall) the title's one line, O-128 1e. Until the campaign is closed: then the short screen's room is its last word's, and the reader knows. */}
      {view === 'menu' && !done.includes('m6') && (
        <p className="gb-tag gb-since" data-since>
          {WHO_AND_SINCE}
        </p>
      )}
      {/* (orders, O-117) Today's three, beside the folder (gull.css), and before the files for the Tab key only where they are read first. */}
      {view === 'menu' && <OrdersPaper game={game} st={st} onRecord={() => { setByPaper(true); setView('personnel'); }} back={byPaper ? backTo('personnel') : undefined} />}
      {view === 'menu' && (
        // One column on the left of the screen, the town and a gull on the rest (gull.css, game.ts titleCamera).
        <div className="gb-menu-cols">
          {/* Beside the files, not above them, on a short wide screen (gull.css): with the postscript listed, the seventh file was under the fold at 960×540. */}
          {done.includes('m6') && (
            <p className="gb-fine gb-complete" data-campaign-complete>
              The campaign is complete. Section G was dissolved at ten o’clock, by minute. The gull was not consulted, and is still here.{' '}
              {/* (review 11, C-8) The one sheet that gathers the whole, and says what is left to find. */}
              <button className="gb-carbon-open" data-last-carbon-open onClick={() => setView('carbon')} data-autofocus={backTo('carbon')}>
                {CARBON_OPEN}
              </button>
            </p>
          )}
          <div className="gb-menu-files">
            <h2 className="gb-h">Operations</h2>
            {ops.map((o, i) => (o.found ? null : fileRow(o, i)))}
            <OrdersToCome st={st} />
          </div>
          {/* (archive, File 8) The files found, not issued, in a block of their own: under the campaign's on a tall screen,
              and at the head of the second column on a short wide one (gull.css), where under seven files the row was
              cut off at the fold. In this order it is also where the Tab key goes next. */}
          {ops.some((o) => o.found) && (
            <div className="gb-menu-found">
              <h2 className="gb-h">Found in the field</h2>
              {ops.map((o, i) => (o.found ? fileRow(o, i) : null))}
            </div>
          )}
          <div className="gb-menu-more">
            {surveyed >= STATIONS.length && (
              <p className="gb-fine gb-complete" data-survey-complete>
                {FORM_27G.titleLine}
              </p>
            )}
            {/* (qualify) A folder with the files found after the campaign has no row to spare on a short screen: free flight and the exercise share one. */}
            <button className={found.length && exam ? 'gb-half-lower' : undefined} onClick={() => setView('weather')} data-autofocus={backTo('weather')}>
              <b>Free flight</b> <span className="gb-fine">— the harbour in the weather you choose{papers.includes('survey') && ', and a survey of the town for those who want one'}</span>
            </button>
            {/* (qualify) The exercise: beside the files and not among them, with File 2 done. It has no number. */}
            {exam && (
              <button data-exercise className={found.length ? 'gb-half-lower' : undefined} disabled={!forThumb(EXERCISE_ID)} onClick={() => game.showBriefing(EXERCISE_ID)}>
                <b>
                  {EXERCISE.row.split(':')[0]}
                  <span className="gb-row-rest">:{EXERCISE.row.split(':')[1]}</span>
                </b>{' '}
                <span className="gb-fine">— {EXERCISE.blurb}</span>
                {st.saved.qualified && (
                  <span className="gb-best">
                    <span className="gb-best-word">Best: </span>
                    <span className="gb-best-grade">{QUALIFIED_AS[st.saved.qualified.grade]}, </span>
                    {fmtTime(st.saved.qualified.time)}
                  </span>
                )}
              </button>
            )}
            {papers.includes('form7g') && (
              <button className="gb-half-short" onClick={() => { setByPaper(false); setView('personnel'); }} data-autofocus={byPaper ? undefined : backTo('personnel')}>
                <b>Form 7G</b> <span className="gb-fine">— the operative’s personnel file and service record</span>
              </button>
            )}
            {papers.includes('survey') && (
              <button className="gb-half-short" onClick={() => setView('logbook')} data-logbook data-autofocus={backTo('logbook')}>
                <b>Form 27G</b>{' '}
                <span className="gb-fine">
                  — the survey’s logbook: {surveyed} of {STATIONS.length} stations fixed
                </span>
              </button>
            )}
            {/* (medals, O-64; badges, O-114) The two collections side by side, and Controls, Settings and Credits three to a
                row under them: no row more than before at 960×540. */}
            {papers.includes('medals') && (
              <button className="gb-half" onClick={() => setView('medals')} data-medals data-autofocus={backTo('medals')}>
                Medal case<span className="gb-fine"> — {heldCount(st.medals)} of {MEDALS.length} held</span>
              </button>
            )}
            {papers.includes('book') && (
              <button className="gb-half" onClick={() => setView('book')} data-book data-autofocus={backTo('book')}>
                Field book<span className="gb-fine"> — {enteredCount(st.book)} of {SPECIES.length} entered</span>
              </button>
            )}
            <button className="gb-half gb-third" onClick={() => setView('controls')} data-autofocus={backTo('controls')}>
              Controls
            </button>
            <button
              className="gb-half gb-third"
              onClick={() => {
                track('settings-opened', { file: 'title' });
                setView('settings');
              }}
              data-autofocus={backTo('settings')}
            >
              Settings
            </button>
            <button className="gb-half gb-third" onClick={() => { game.creditsShown(true); setView('credits'); }} data-autofocus={backTo('credits')}>
              Credits<span className="gb-fine">, licences and privacy</span>
            </button>
            <FeedbackLink where="title" />
          </div>
          {/* The licence lines under both columns, at the folder's foot (review 3: in the right-hand column they ran off
              the foot at 540 lines). */}
          <p className="gb-fine gb-credits">
            Map data © OpenStreetMap contributors (ODbL). Terrain © Environment Agency (OGL v3). Contains modified Copernicus Sentinel data 2025. An original parody; any resemblance to real gulls is regrettable.
          </p>
        </div>
      )}
      {view === 'weather' && <WeatherChoice game={game} st={st} onBack={() => setView('menu')} />}
      {view === 'settings' && (
        <>
          <SettingsTabs game={game} st={st} top />
          <button data-autofocus onClick={() => setView('menu')}>
            Back
          </button>
        </>
      )}
      {view === 'controls' && (
        <>
          <h2 className="gb-h">Controls</h2>
          <p className="gb-fine">In flight you are told one thing at a time. This is the whole list.</p>
          <ControlsList game={game} />
          <button data-autofocus onClick={() => setView('menu')}>
            Back
          </button>
        </>
      )}
      {view === 'credits' && (
        <>
          <Credits />
          <button data-autofocus onClick={() => { game.creditsShown(false); setView('menu'); }}>
            Back
          </button>
        </>
      )}
    </Card>
  );
}

/**
 * Free flight's weather: Calm, Breeze or Gale. Each sets the wind the gull flies in, the sea, the flags and the sky
 * together (game/weather.ts). The one chosen last has the focus.
 */
function WeatherChoice({ game, st, onBack }: { game: GullGame; st: GameState; onBack: () => void }) {
  const last = st.weather ?? 'breeze';
  return (
    <>
      <h2 className="gb-h">Free flight: the weather</h2>
      <p className="gb-fine">{hasOrders(st) ? 'The harbour, today’s orders if you want them, and the survey if you do not.' : 'The harbour, no orders but a standing one: the survey, if you want it.'} The wind is the same every time you choose it.</p>
      <div className="gb-weather" role="group" aria-label="Weather">
        {WEATHER_IDS.map((id) => {
          const w = WEATHERS[id];
          return (
            <button key={id} className={`gb-weather-${id}`} data-weather={id} data-sound="begin" data-autofocus={id === last ? true : undefined} onClick={() => game.startOperation('free', id)}>
              <b>{w.name}</b> <span className="gb-weather-kn">{w.windKn} knots</span>
              <span className="gb-fine"> — {w.line}</span>
            </button>
          );
        })}
      </div>
      <button onClick={onBack}>Back</button>
    </>
  );
}

/**
 * The briefing: about 80 words (the short text and the orders), with the whole dossier behind "Read full dossier".
 * Begin stays in view in the card's foot.
 */
function BriefingCard({ game, st }: { game: GullGame; st: GameState }) {
  const [full, setFull] = useState(false);
  const b = st.briefing;
  if (!b) return null;
  const paragraphs = (text: string) =>
    text.split('\n\n').map((p, i) => (
      <p key={i}>
        <Keys text={p} label={game.label} />
      </p>
    ));
  return (
    <Card label={`Briefing: ${st.operationTitle}`} className="gb-dossier gb-sheet" onClose={() => game.toTitle()}>
      <SheetBody label={`Briefing: ${st.operationTitle}`} focusable>
        <div className="gb-stamp">{b.file}</div>
        <div className="gb-dateline">{b.dateline}</div>
        <h2>{st.operationTitle}</h2>
        <div className="gb-brief-short">{paragraphs(b.short)}</div>
        {/* How many, in words: on a short screen the list runs past the card's foot (U-17). */}
        <h3 className="gb-h">{ordersHeading(b.orders.length)}</h3>
        <ol className="gb-brief-orders">
          {b.orders.map((o) => (
            <li key={o}>
              <Keys text={o} label={game.label} />
            </li>
          ))}
        </ol>
        {/* handoff: (qualify) The exercise's memorandum is all on the card: signed, and nothing behind it. */}
        {!b.full && <p className="gb-signed">{b.signed}</p>}
        {b.full && (
          <button className="gb-more" aria-expanded={full} onClick={() => setFull(!full)}>
            {full ? 'Close full dossier' : 'Read full dossier'}
          </button>
        )}
        {full && (
          <div className="gb-brief-full">
            {paragraphs(b.full)}
            <p className="gb-signed">{b.signed}</p>
          </div>
        )}
      </SheetBody>
      <div className="gb-actions gb-sheet-foot">
        <button className="gb-primary" data-autofocus data-sound="begin" onClick={() => game.startOperation(st.operation!, undefined, st.again)}>
          Begin operation
        </button>
        <button onClick={() => game.toTitle()}>Back</button>
      </div>
    </Card>
  );
}

/**
 * Before the operation starts, and after Esc in the pause menu: the scene, and one action to take control. The slip
 * sits at the top edge of the screen, over the sky, short (review 1210, S-1): the file and where and when, the first
 * order, one row of buttons, and a line on how to steer. The gull and what the file is about are in plain view below.
 */
function ReadyGate({ game, st }: { game: GullGame; st: GameState }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref);
  const order = st.objectives.find((o) => o.state === 'active' && !o.optional)?.text ?? (st.operation === 'free' ? surveyOrder(st) : undefined);
  const file = st.operation ? BRIEFINGS[st.operation]?.file : undefined;
  const thumbs = st.thumbsOnly || st.inputMode === 'touch';
  return (
    <div className="gb-ready">
      <div ref={ref} className="gb-ready-card" role="dialog" aria-label="Ready to fly" data-pad-ready>
        {/* The file's stamp, as the dossier has it, beside its title. */}
        <div className="gb-ready-head">
          {file && <div className="gb-stamp">{file}</div>}
          <div className="gb-ready-title">
            {st.operationTitle}
            {st.again && ' · Second sitting'}
          </div>
        </div>
        {/* Where and when, as the dossier heads it: the town is named over the town itself. */}
        {st.dateline && <div className="gb-ready-dateline">{st.dateline}</div>}
        {order && (
          <div className="gb-ready-order">
            <Keys text={order} label={game.label} />
          </div>
        )}
        <div className="gb-ready-row">
          {thumbs ? (
            <button className="gb-go" data-autofocus data-pad-begin onClick={() => game.begin('touch')}>
              Tap to fly
            </button>
          ) : (
            <button className="gb-go" data-autofocus data-pad-begin onClick={() => game.begin('mouse')}>
              {goWords(st.device === 'pad', st.captureRefused > 0)}
            </button>
          )}
          {/* A tablet with a trackpad as well: the thumbs are one of its ways, not the first. */}
          {st.finger && !thumbs && GLASS_FILES.has(st.operation ?? '') && <button onClick={() => game.begin('touch')}>Thumbs</button>}
          <button onClick={() => game.begin('keys')} aria-describedby="gb-ready-how">
            Keyboard only
          </button>
          {!thumbs && (
            <button onClick={() => game.begin('trackpad')} aria-describedby="gb-ready-how">
              Trackpad
            </button>
          )}
          {/* An iPhone has no full screen to give. */}
          {(!thumbs || document.fullscreenEnabled) && <button onClick={() => void game.toggleFullscreen()}>Full screen</button>}
        </div>
        <div className="gb-ready-note" id="gb-ready-how">
          {st.captureRefused > 1
            ? 'The browser will not hand over the mouse here. Wait a second and try again, or fly with the keyboard alone.'
            : thumbs
              ? 'Left thumb, anywhere on the left: slide it to turn, lift it to fly straight. Right thumb: Flap, and Land in the air or Scout on your feet, held. Beak does what the prompt says.'
              : st.device === 'pad'
              ? <Keys text={PAD_NOTE} label={game.label} />
              : `The mouse steers. Keyboard only: the arrow keys look. ${game.input.label('pause', 'keys')} pauses. ${TRACKPAD_NOTE}`}
        </div>
        <PadHints back={false} />
      </div>
    </div>
  );
}

/** Free flight's standing order, at the Ready gate: the survey, and how far it has got. */
function surveyOrder(st: GameState): string {
  const n = st.survey.fixed.length;
  if (n >= STATIONS.length) return `Form 27G is complete: all ${STATIONS.length} stations fixed. The harbour is yours.`;
  return `Standing order, Form 27G: land on each survey station and stand still. ${n} of ${STATIONS.length} fixed.`;
}

/**
 * (review 8, Y-12) The sound's switch, beside the stamp at the head of the title's and the pause's cards: all sound off
 * or on in one press, where a stranger looks first (it was a tab of Settings). Its words say the state, so it has no
 * aria-pressed; a card never opens with the focus on it (data-aside: dialog.ts, padNav.ts).
 */
function MuteButton({ game, st }: { game: GullGame; st: GameState }) {
  return (
    <button className="gb-mute" data-aside data-mute data-sound="tick" onClick={() => game.toggleMute()}>
      {st.settings.muted ? 'Sound: off' : 'Sound: on'}
    </button>
  );
}

const PAUSE_TABS: [PauseTab, string][] = [
  ['orders', 'Orders'],
  ['controls', 'Controls'],
  ['log', 'Radio log'],
  ['medals', 'Medals'],
  ['book', 'Book'],
  ['settings', 'Settings'],
];
/** Free flight's notebook has the survey's logbook as well. */
const FREE_TABS: [PauseTab, string][] = [['survey', 'Survey'], ...PAUSE_TABS.slice(1)];

/**
 * The pause menu: resume, restart, abandon, and four pages. Orders (all of them, done and to do), Controls (the full
 * list, which the HUD no longer carries), the Radio log (everything said so far) and Settings.
 */
function PauseMenu({ game, st }: { game: GullGame; st: GameState }) {
  const [confirm, setConfirm] = useState<'restart' | 'abandon' | undefined>();
  const free = st.operation === 'free';
  const what = free ? 'free flight' : 'operation';
  // Free flight's orders are the day's, where there are any; without them its notebook opens on the survey.
  const ordered = free && hasOrders(st);
  const tabs: [PauseTab, string][] = ordered ? [['orders', 'Orders'], ...FREE_TABS] : free ? FREE_TABS : PAUSE_TABS;
  const tab = ordered ? st.pauseTab : free && st.pauseTab === 'orders' ? 'survey' : !free && st.pauseTab === 'survey' ? 'orders' : st.pauseTab;
  // Mother's memorandum on the survey comes first, over the pause sheet, until it is read.
  if (st.surveyMemo) return <MemoCard game={game} st={st} />;
  // File 7's signal from a gull, likewise: read, or put away, before anything else.
  if (st.decode) return <DecodeCard game={game} st={st} />;
  return (
    <Card label="Paused" className="gb-menu gb-pause" adjust={!confirm && tab === 'settings'} onClose={() => (confirm ? setConfirm(undefined) : game.toReady())}>
      <div className="gb-headrow">
        <div className="gb-stamp">Paused</div>
        <MuteButton game={game} st={st} />
      </div>
      <h2>{st.operationTitle}</h2>
      {!confirm && (
        <>
          <button className="gb-primary" data-autofocus onClick={() => game.resume()}>
            Resume
          </button>
          <button onClick={() => setConfirm('restart')}>Restart {what}</button>
          <button onClick={() => setConfirm('abandon')}>Abandon to the title screen</button>
          <div className="gb-tabs" role="tablist" aria-label="Notebook">
            {tabs.map(([id, name]) => (
              <button key={id} role="tab" id={`gb-tab-${id}`} aria-selected={tab === id} aria-controls="gb-tabpanel" className={tab === id ? 'on' : ''} onClick={() => game.setPauseTab(id)}>
                {name}
              </button>
            ))}
          </div>
          <div className="gb-tabpanel" id="gb-tabpanel" role="tabpanel" aria-labelledby={`gb-tab-${tab}`}>
            {tab === 'orders' && ordered && <OrdersPage7 st={st} />}
            {tab === 'orders' && !ordered && <OrdersPage game={game} st={st} />}
            {tab === 'survey' && <LogbookBody survey={st.survey} campaignDone={st.saved.done.includes('m6')} />}
            {tab === 'controls' && (
              <>
                <p className="gb-fine">In flight you are told one thing at a time. This is the whole list.</p>
                <ControlsList game={game} />
              </>
            )}
            {tab === 'log' && <RadioLog game={game} />}
            {tab === 'medals' && <MedalCaseBody medals={st.medals} />}
            {tab === 'book' && <FieldBookBody book={st.book} turning />}
            {tab === 'settings' && <SettingsTabs game={game} st={st} inPause />}
          </div>
          <FeedbackLink where="pause" />
        </>
      )}
      {confirm && (
        <div role="alertdialog" aria-label={confirm === 'restart' ? `Restart the ${what}?` : `Abandon the ${what}?`}>
          <p>{confirm === 'restart' ? `Restart the ${what} from the beginning? This run’s progress will be lost.` : `Abandon the ${what} and go back to the title screen? This run’s progress will be lost.`}</p>
          <div className="gb-actions">
            <button className="gb-primary" data-autofocus onClick={() => (confirm === 'restart' ? game.restart() : game.toTitle())}>
              {confirm === 'restart' ? 'Restart' : 'Abandon'}
            </button>
            <button onClick={() => setConfirm(undefined)}>Cancel</button>
          </div>
        </div>
      )}
    </Card>
  );
}

function OrdersPage({ game, st }: { game: GullGame; st: GameState }) {
  if (!st.objectives.length) return <p>No orders. The harbour is yours.</p>;
  return (
    <ul className="gb-orders-page">
      {st.objectives.map((o) => (
        <li key={o.id} className={`gb-op-${o.state}`}>
          <span className="gb-op-box" aria-hidden="true">
            {o.state === 'done' ? <Sign id="tick" /> : o.state === 'failed' ? <Sign id="cross" /> : ''}
          </span>
          <span>
            <span className="gb-sr">{o.state === 'done' ? 'Done: ' : o.state === 'failed' ? 'Failed: ' : 'To do: '}</span>
            <Keys text={o.text} label={game.label} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Everything said on the radio this operation, with alerts, changes of orders and the small events (the toasts, one of
 * which may have replaced another on screen) between, oldest first.
 */
function RadioLog({ game }: { game: GullGame }) {
  const log = game.messages.log;
  if (!log.length) return <p>Nothing on the radio yet.</p>;
  return (
    <ol className="gb-log">
      {log.map((l) => (
        <li key={l.id} className={`gb-log-${l.kind}`}>
          <span className="gb-log-t">{fmtTime(l.t)}</span>
          <span>
            {l.speaker && (
              <b>
                <Speaker name={l.speaker} />:{' '}
              </b>
            )}
            <Keys text={l.text} label={game.label} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** "Orders", with how many there are: "Four orders". */
function ordersHeading(n: number): string {
  const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  return n === 1 ? 'One order' : `${words[n] ?? n} orders`;
}

/**
 * File 7's walk-in: the sheet on which a signal from a gull is read (the rules are game/decode.ts, the words
 * game/story/m7decode.ts). It goes up over the pause sheet when the chips are handed over, and nothing is on the
 * clock while it is up.
 *
 * Two things to do, and then the reading. The wheel: turn it until what he tapped is Russian (it begins with tea).
 * The dumb show: each Russian word is read back to him, he shows what it means, and the player picks the scrap of the
 * phrasebook's English half that fits. Every control is a button or a slider in the sheet's foot, so the keyboard,
 * the trackpad and the pad reach them all; the picture of the wheel says nothing that the words beside it do not, and
 * it does not move by itself (nothing here is animated).
 *
 * Each of the two begins with Mother's note on a page of its own, and the work is the page after it: with the note
 * above it, the wheel and what it reads were under the fold at 960×540, where the keyboard's focus is in the foot.
 * What changes with a move (the wheel and its reading, the word and what he does, what was said) is brought into
 * view on a screen too short for the page.
 */
import { useEffect, useRef, useState } from 'react';
import type { GameState, GullGame } from '../app/game';
import { WHEEL_N, type DecodeView } from '../game/decode';
import { M7_DECODE } from '../game/story/m7decode';
import { Sheet } from './EndOfFile';
import { Sign } from './Sign';

const LETTERS = Array.from({ length: WHEEL_N }, (_, i) => String.fromCharCode(65 + i));
const STEP_DEG = 360 / WHEEL_N;

/** A point on a ring of the wheel: letter `i` of 26, clockwise from the top. */
function ringAt(i: number, r: number): { x: number; y: number } {
  const a = (i / WHEEL_N) * 2 * Math.PI;
  return { x: Math.round(Math.sin(a) * r * 100) / 100, y: Math.round(-Math.cos(a) * r * 100) / 100 };
}

/**
 * The rubbing of the wheel, on a jam-pot lid: his letters round the rim, and the rubbing inside them, turned by the
 * setting, so that under each letter he tapped is the letter it reads as.
 */
function Wheel({ setting }: { setting: number }) {
  return (
    <svg className="gb-wheel" viewBox="-112 -112 224 224" aria-hidden="true" focusable="false">
      <circle className="gb-wheel-lid" r="108" />
      <circle className="gb-wheel-rim" r="82" />
      {LETTERS.map((ch, i) => {
        const p = ringAt(i, 95);
        return (
          <text key={ch} className="gb-wheel-out" x={p.x} y={p.y} transform={`rotate(${i * STEP_DEG} ${p.x} ${p.y})`}>
            {ch}
          </text>
        );
      })}
      <g transform={`rotate(${setting * STEP_DEG})`}>
        <circle className="gb-wheel-rub" r="80" />
        {LETTERS.map((ch, i) => {
          const p = ringAt(i, 68);
          return (
            <text key={ch} className="gb-wheel-in" x={p.x} y={p.y} transform={`rotate(${i * STEP_DEG} ${p.x} ${p.y})`}>
              {ch}
            </text>
          );
        })}
        {LETTERS.map((ch, i) => {
          const a = ringAt(i + 0.5, 80);
          const b = ringAt(i + 0.5, 56);
          return <line key={ch} className="gb-wheel-tick" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
        })}
        <circle className="gb-wheel-hub" r="6" />
        <text className="gb-wheel-jam" x="0" y="-26">
          DAMSON
        </text>
        <text className="gb-wheel-jam" x="0" y="30">
          1966
        </text>
      </g>
      {/* The mark at the top: his letter over the letter it reads as. */}
      <path className="gb-wheel-mark" d="M-9 -112 9 -112 0 -101Z" />
    </svg>
  );
}

function Note({ text, signed }: { text: string; signed: string }) {
  return (
    <div className="gb-memo">
      {text.split('\n\n').map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p className="gb-hand">
        <span className="gb-sr">Signed by hand: </span>
        {signed}
      </p>
    </div>
  );
}

/** What was said last: Mother's remark, typed, or what he did, as a direction. */
function Remark({ d }: { d: DecodeView }) {
  const his = d.remark.who === 'baklanov';
  return (
    <p className={`gb-decode-remark ${his ? 'gb-decode-his' : ''}`} role="status" aria-live="polite" data-decode-remark={d.remark.who}>
      {!his && <b>Mother: </b>}
      {d.remark.text}
    </p>
  );
}

export function DecodeCard({ game, st }: { game: GullGame; st: GameState }) {
  const d = st.decode;
  const tried = d?.word?.options.filter((o) => o.tried).length ?? 0;
  const at = d ? `${d.stage}:${d.index}:${tried}` : '';
  const stage = d?.stage;
  // The stage whose note has been read (this time the sheet is up). A stage already under way when the sheet comes up
  // again (the wheel turned, a word found, a scrap tried) goes straight to its work; "Her note" has the note again.
  const [noted, setNoted] = useState<string>('');
  const [again, setAgain] = useState(false);
  const underWay = !!d && (d.stage === 'mime' ? d.index > 0 || tried > 0 : d.stage === 'wheel' && d.setting !== 0);
  const note = !!d && d.stage !== 'done' && (again || (noted !== d.stage && !underWay));
  const page = `${stage}:${note}`;
  // A step done takes its button away, and a scrap tried is struck out: the focus goes to the next thing to press.
  useEffect(() => {
    const card = document.querySelector<HTMLElement>('.gb-decode');
    if (!card) return;
    const a = document.activeElement;
    if (a instanceof HTMLElement && card.contains(a) && !(a as HTMLButtonElement).disabled) return;
    card.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [at, page]);
  // A new page is read from its top; a move on the same page brings what it changed into view.
  const moved = d ? `${d.setting}:${d.index}:${tried}:${d.remark.text}` : '';
  const shown = useRef('');
  const said = useRef('');
  const remark = d?.remark.text ?? '';
  useEffect(() => {
    const body = document.querySelector<HTMLElement>('.gb-decode .gb-sheet-body');
    if (!body) return;
    if (shown.current !== page) body.scrollTo?.(0, 0);
    else {
      // In a window too short for the whole page: what was said to the move if anything was, else what the wheel now
      // reads, else the word in hand.
      const find = (sel: string) => body.querySelector<HTMLElement>(sel);
      const what = (remark && remark !== said.current ? find('[data-decode-remark]') : null) ?? find('[data-decode-reads]') ?? find('[data-decode-live]');
      what?.scrollIntoView?.({ block: 'nearest' });
    }
    shown.current = page;
    said.current = remark;
  }, [page, moved, remark]);
  if (!d) return null;
  const close = () => game.closeDecode();
  const text = d.stage === 'wheel' ? M7_DECODE.wheel : d.stage === 'mime' ? M7_DECODE.mime : M7_DECODE.done;
  const asked = d.helped > 0 && <p className="gb-fine">Steps done by Mother: {d.helped}.</p>;
  return (
    <Sheet
      label={M7_DECODE.title}
      className={`gb-dossier gb-form7g gb-decode gb-decode-at-${d.stage}`}
      onClose={close}
      body={
        <div data-decode={d.stage} data-decode-note={note || undefined} data-decode-setting={d.setting} data-decode-index={d.index}>
          <div className="gb-stamp">{text.stamp}</div>
          <h2>{M7_DECODE.title}</h2>
          <p className="gb-decode-head">{M7_DECODE.heading}</p>
          {(note || d.stage === 'done') && <Note text={text.note} signed={text.signed} />}
          {d.stage === 'wheel' && !note && (
            <div className="gb-decode-work" data-decode-live>
              <Wheel setting={d.setting} />
              <div>
                <p className="gb-decode-label">As he tapped it</p>
                <p className="gb-decode-tape">{d.tapped}</p>
                <p className="gb-decode-label">
                  The wheel at {d.setting} of {WHEEL_N - 1}: it reads
                </p>
                <p className={`gb-decode-tape ${d.crib ? 'gb-decode-crib' : ''}`} data-decode-reads>
                  {d.crib && (
                    <>
                      <Sign id="tick" />{' '}
                    </>
                  )}
                  {d.reads}
                </p>
              </div>
            </div>
          )}
          {d.stage === 'mime' && d.word && !note && (
            <div className="gb-decode-show" data-decode-live>
              <p className="gb-decode-label">
                Word {d.index + 1} of {d.total}, read back to him
              </p>
              <p className="gb-decode-word">{d.word.ru}</p>
              <p className="gb-decode-mime">{d.word.mime}</p>
              {/* What was said to the last try, before the signal so far: on a short screen it is the tape that is cut. */}
              <Remark d={d} />
              <p className="gb-decode-label">The signal so far</p>
              <p className="gb-decode-tape">{d.reading}</p>
            </div>
          )}
          {d.stage === 'done' && (
            <>
              <p className="gb-decode-label">The signal</p>
              <p className="gb-decode-tape gb-decode-read" data-decode-reading>
                {d.reading}
              </p>
              <dl className="gb-form-particulars">
                <div>
                  <dt>From</dt>
                  <dd>{M7_DECODE.done.particulars}</dd>
                </div>
              </dl>
            </>
          )}
          {d.stage === 'wheel' && !note && <Remark d={d} />}
          {asked}
        </div>
      }
      foot={
        note ? (
          <>
            <button
              key="work"
              className="gb-primary"
              data-autofocus
              data-decode-work
              onClick={() => {
                setNoted(d.stage);
                setAgain(false);
              }}
            >
              {d.stage === 'wheel' ? M7_DECODE.wheel.go : M7_DECODE.mime.go}
            </button>
            <button key="away" onClick={close}>
              Put it away
            </button>
          </>
        ) : d.stage === 'wheel' ? (
          <>
            <label key="turn" className="gb-decode-turn">
              <span>The wheel</span>
              <input type="range" min={0} max={WHEEL_N - 1} step={1} value={d.setting} aria-valuetext={`Setting ${d.setting}. It reads: ${d.reads.split('.')[0]}`} onChange={(e) => game.decode({ turnTo: +e.target.value })} />
            </label>
            {/* Every control has its key: a control must never become another under the focus (unkeyed, "On one" became "Put it away"). */}
            <button key="back" onClick={() => game.decode({ turn: -1 })}>
              Back one
            </button>
            <button key="on" data-autofocus onClick={() => game.decode({ turn: 1 })}>
              On one
            </button>
            <button key="set" className={d.crib ? 'gb-primary' : ''} data-decode-set onClick={() => game.decode({ set: true })}>
              That is it
            </button>
            <button key="ask" data-decode-ask onClick={() => game.decode({ ask: true })}>
              Ask Mother
            </button>
            <button key="note" data-decode-note-again onClick={() => setAgain(true)}>
              Her note
            </button>
            <button key="away" onClick={close}>
              Put it away
            </button>
          </>
        ) : d.stage === 'mime' && d.word ? (
          <>
            {d.word.options.map((o, i) => (
              <button key={`${d.index}:${o.text}`} disabled={o.tried} data-decode-option={i} data-autofocus={!o.tried && d.word!.options.findIndex((x) => !x.tried) === i ? true : undefined} onClick={() => game.decode({ choose: i })}>
                {o.text}
                {o.tried && <span className="gb-sr"> (tried: no)</span>}
              </button>
            ))}
            <button key="ask" data-decode-ask onClick={() => game.decode({ ask: true })}>
              Ask Mother
            </button>
            <button key="away" onClick={close}>
              Put it away
            </button>
          </>
        ) : (
          <button key="go" className="gb-primary" data-autofocus data-decode-go onClick={close}>
            Go
          </button>
        )
      }
    />
  );
}

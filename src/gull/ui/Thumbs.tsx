/**
 * The buttons on the glass, for a finger (review 11, C-1; the rules are app/touch.ts). The left half of the picture is a
 * stick that appears under the thumb wherever it comes down; on the right are five buttons at most, Pause in the corner
 * among them, and which they are at this moment is glassButtons' to say. They are up while the thumbs are the way to fly.
 *
 * Real buttons, so that a screen reader has their names; each follows its own finger (pointer capture), so a thumb that
 * slides off its button still holds it. The plates keep off them (gull.css, `.gb-touch`), and the labels pinned to the
 * world as well (`data-hud`, game.ts measureHud).
 */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { GameState, GullGame } from '../app/game';
import { TOUCH_LABELS } from '../app/input';
import { ROLL_MS, STICK_R, followStick, touchStick } from '../app/touch';
import type { ActionId } from '../game/actions';

/** What a press by a screen reader (a click with no finger behind it) holds a held button for (ms). */
const PRESS_MS = 400;

/** When a thumb last let go of Go (ms, the page's clock): Flap pressed next keeps it (ROLL_MS). There is one glass. */
let goUpAt = -Infinity;

function Thumb({ game, id, className, does, live = true }: { game: GullGame; id: ActionId; className: string; does?: string; live?: boolean }) {
  // What went down is what comes up, whatever the button has become meanwhile.
  const held = useRef<ActionId | undefined>(undefined);
  const both = useRef(false);
  const [on, setOn] = useState<{ id: ActionId; does?: string } | undefined>();
  const down = () => {
    if (!live || held.current) return;
    held.current = id;
    setOn({ id, does });
    both.current = id === 'flap' && performance.now() - goUpAt < ROLL_MS;
    if (both.current) game.touchDown('forward');
    game.touchDown(id);
  };
  const letGo = () => {
    if (!held.current) return;
    game.touchUp(held.current);
    if (both.current) game.touchUp('forward');
    if (held.current === 'forward') goUpAt = performance.now();
    held.current = undefined;
    both.current = false;
  };
  const up = () => {
    if (!held.current) return;
    letGo();
    setOn(undefined);
  };
  // Put away while a thumb is on it (a pause, a turn): let go.
  const away = useRef(letGo);
  useEffect(() => {
    away.current = letGo;
  });
  useEffect(() => () => away.current(), []);
  // And it says so while it is held: Land held on to the roof is Land until the thumb lifts, and Scout after.
  const is = on ?? { id, does };
  return (
    <button
      type="button"
      className={`gb-thumb ${className} ${on ? 'on' : ''}`}
      tabIndex={-1}
      aria-disabled={!live || undefined}
      data-hud="thumb"
      data-touch={is.id}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        down();
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        if (e.detail !== 0) return;
        down();
        setTimeout(up, PRESS_MS);
      }}
    >
      {TOUCH_LABELS[is.id]}
      {is.does && <span className="gb-thumb-does">{is.does}</span>}
    </button>
  );
}

/** The left half: nothing to see until a thumb is down, then the stick under it. */
function Look({ game }: { game: GullGame }) {
  const finger = useRef<number | undefined>(undefined);
  const origin = useRef({ x: 0, y: 0 });
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | undefined>();
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== finger.current) return;
    const at = { x: e.clientX, y: e.clientY };
    origin.current = followStick(origin.current, at);
    const dx = at.x - origin.current.x;
    const dy = at.y - origin.current.y;
    const s = touchStick(dx, dy);
    game.touchSteer(s.x, s.y);
    setStick({ ...origin.current, dx, dy });
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== finger.current) return;
    finger.current = undefined;
    game.touchSteer(0, 0);
    setStick(undefined);
  };
  useEffect(() => () => game.touchSteer(0, 0), [game]);
  return (
    <div
      className="gb-look"
      data-touch="look"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (finger.current !== undefined) return;
        e.preventDefault();
        finger.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        origin.current = { x: e.clientX, y: e.clientY };
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onContextMenu={(e) => e.preventDefault()}
    >
      {stick && (
        <span className="gb-stick" style={{ left: stick.x - STICK_R, top: stick.y - STICK_R, width: STICK_R * 2, height: STICK_R * 2 }}>
          <i style={{ transform: `translate(${stick.dx}px, ${stick.dy}px)` }} />
        </span>
      )}
    </div>
  );
}

export function Thumbs({ game, st }: { game: GullGame; st: GameState }) {
  const { low, high, act } = st.glass;
  // A button the prompt names is ringed in the accent's colour, and thicker: a ring's weight, not its colour alone.
  const asked = (id: ActionId) => (st.msg.prompt?.text.includes(`{${id}}`) ? 'gb-thumb-live' : '');
  return (
    <div className="gb-thumbs" data-thumbs>
      <Look game={game} />
      <Thumb game={game} id="flap" className="gb-thumb-flap" />
      <Thumb game={game} id={low} className={`gb-thumb-land ${low === 'scout' ? asked(low) : ''}`} />
      <Thumb game={game} id={act.id} className={`gb-thumb-act ${act.rest ? '' : act.live ? 'gb-thumb-live' : 'gb-thumb-idle'}`} does={act.does} live={act.live} />
      {high && <Thumb game={game} id={high.id} className={`gb-thumb-high ${asked(high.id)}`} does={high.does} />}
      <Thumb game={game} id="pause" className="gb-thumb-pause" />
    </div>
  );
}

/** Upright, the thumbs' game waits: the picture is a strip a third of the width, and the thumbs have nowhere to go. */
export function TurnCard({ game }: { game: GullGame }) {
  return (
    <div className="gb-overlay gb-turn" data-turn>
      <div className="gb-card" role="dialog" aria-label="Turn it on its side">
        <div className="gb-stamp">Section G · Standing order</div>
        <h2>Turn it on its side</h2>
        <p role="status">The river is wide and this is not. The operation waits, paused, until the glass is on its side.</p>
        <p>If the picture does not turn with it, its own rotation is locked.</p>
        <div className="gb-actions">
          {/* Full screen holds it on its side by itself where the browser can (game.ts toggleFullscreen). */}
          {document.fullscreenEnabled && <button onClick={() => void game.toggleFullscreen()}>Full screen</button>}
          <button onClick={() => game.toTitle()}>Title screen</button>
        </div>
      </div>
    </div>
  );
}

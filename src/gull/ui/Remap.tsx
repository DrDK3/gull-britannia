import { useEffect, useRef, useState } from 'react';
import type { GullGame } from '../app/game';
import { actionGroups, SLOTS, type Device } from '../app/input';
import { ACTIONS, type ActionId, type ActionInfo } from '../game/actions';

const TABLE: Record<string, ActionInfo> = ACTIONS;
/** Keys a player cannot take from an action: Escape always pauses. */
const FIXED: Record<string, string> = { pause: 'Escape' };

interface Waiting {
  id: ActionId;
  device: Device;
  slot: number;
}

/** On this screen the two Shift (Ctrl, Alt) keys are told apart: both may be bound, to different things. */
const sided = (code: string, label: string) => {
  const m = /^(Shift|Control|Alt)(Left|Right)$/.exec(code);
  return m ? `${m[2]} ${label}` : label;
};

/** "flap for height" → "Flap for height". */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The remapping screen: every action, its two keyboard-and-mouse bindings and its gamepad button, each a button that
 * waits for the next key, mouse button or pad button. A clash with another action is allowed and warned of, on the
 * row, in words. Escape cancels a wait and always pauses; the steering is set by the way of flying chosen at the Ready
 * gate. Reset puts every default back.
 */
export function Remap({ game, rev }: { game: GullGame; rev: number }) {
  const im = game.input;
  const [waiting, setWaiting] = useState<Waiting | undefined>();
  const [note, setNote] = useState<{ text: string; bad: boolean } | undefined>();
  const waitRef = useRef<Waiting | undefined>(undefined);
  waitRef.current = waiting;

  // While waiting: the next key or mouse button (or pad button) is the binding. Taken in the capture phase on the
  // window, before the card's own Escape and the game's keys see it.
  useEffect(() => {
    if (!waiting) return;
    const give = (code: string) => {
      const w = waitRef.current;
      if (!w) return;
      setWaiting(undefined);
      const r = game.rebind(w.id, w.device, w.slot, code);
      const what = cap(TABLE[w.id]!.verb);
      if (!r.ok) setNote({ text: r.reason ?? 'That cannot be used.', bad: true });
      else if (r.sharedWith.length) setNote({ text: `Clash: ${im.codeLabel(code)} now does ${what.toLowerCase()} and ${r.sharedWith.map((a) => TABLE[a]!.verb).join(', ')}. Change one of them, or keep both.`, bad: true });
      else setNote({ text: `${what}: ${im.codeLabel(code)}.`, bad: false });
    };
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code === 'Escape') {
        setWaiting(undefined);
        setNote({ text: 'Left as it was.', bad: false });
        return;
      }
      const w = waitRef.current!;
      if (e.code === 'Backspace' || e.code === 'Delete') {
        setWaiting(undefined);
        const ok = game.unbind(w.id, w.device, w.slot);
        setNote(ok ? { text: `${cap(TABLE[w.id]!.verb)}: cleared.`, bad: false } : { text: 'That one stays.', bad: true });
        return;
      }
      if (w.device === 'keys') give(e.code);
    };
    const onMouse = (e: MouseEvent) => {
      if (waitRef.current?.device !== 'keys') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      give(`Mouse${e.button}`);
    };
    const noMenu = (e: Event) => e.preventDefault();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onMouse, true);
    window.addEventListener('contextmenu', noMenu, true);
    if (waiting.device === 'pad') game.padCapture = give;
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onMouse, true);
      window.removeEventListener('contextmenu', noMenu, true);
      if (game.padCapture === give) game.padCapture = undefined;
    };
  }, [waiting, game, im]);

  const slotButton = (id: ActionId, device: Device, slot: number) => {
    const codes = (device === 'pad' ? im.pad[id] : im.keys[id]) ?? [];
    const code = codes[slot];
    const fixed = device === 'keys' && code !== undefined && FIXED[id] === code;
    const on = waiting?.id === id && waiting.device === device && waiting.slot === slot;
    const name = code ? sided(code, im.codeLabel(code)) : 'none';
    const shown = on ? (device === 'pad' ? 'Press a button…' : 'Press a key…') : code ? name : '—';
    const which = device === 'pad' ? 'controller button' : `key ${slot + 1}`;
    // A slot after an empty one is offered only as the next free place.
    if (!code && slot > codes.length) return <span className="gb-remap-none" />;
    return (
      <button
        className={`gb-remap-slot ${on ? 'on' : ''}`}
        data-remap={`${id}:${device}:${slot}`}
        disabled={fixed}
        aria-pressed={on}
        aria-label={`${cap(TABLE[id]!.verb)}, ${which}: ${name}${fixed ? ', always' : ''}. ${on ? 'Waiting.' : 'Change.'}`}
        title={fixed ? 'Escape always pauses' : undefined}
        onClick={() => {
          setNote(undefined);
          setWaiting(on ? undefined : { id, device, slot });
        }}
      >
        {code && !on ? <kbd className="gb-key">{shown}</kbd> : shown}
      </button>
    );
  };

  return (
    <div className="gb-remap" data-rev={rev}>
      <p className="gb-fine">Choose a binding, then press the key, mouse button or controller button for it. Escape leaves it as it was; Delete clears it.</p>
      <div className="gb-remap-status" role="status" aria-live="polite">
        {waiting ? (
          <b>
            {waiting.device === 'pad' ? 'Press a button on the controller' : 'Press a key or a mouse button'} for “{TABLE[waiting.id]!.verb}”.
          </b>
        ) : note ? (
          <span className={note.bad ? 'gb-remap-warn' : ''}>
            {note.bad && <span aria-hidden="true">⚠ </span>}
            {note.text}
          </span>
        ) : (
          ' '
        )}
      </div>
      <table className="gb-remap-table">
        <thead>
          <tr>
            <th scope="col">Action</th>
            <th scope="col" colSpan={SLOTS}>
              Keyboard and mouse
            </th>
            <th scope="col">Controller</th>
          </tr>
        </thead>
        {actionGroups().map((g) => (
          <tbody key={g.title}>
            <tr>
              <th scope="colgroup" colSpan={SLOTS + 2} className="gb-remap-group">
                {g.title}
              </th>
            </tr>
            {g.ids.map((id) => {
              const info = TABLE[id]!;
              if (info.kind === 'axis')
                return (
                  <tr key={id}>
                    <th scope="row">{cap(info.verb)}</th>
                    <td colSpan={SLOTS + 1} className="gb-fine">
                      Mouse, arrow keys, trackpad or stick: chosen when you start flying
                    </td>
                  </tr>
                );
              const clashes = im.clashes(id);
              return (
                <tr key={id} data-action={id} className={clashes.length ? 'gb-remap-clash' : ''}>
                  <th scope="row">
                    {cap(info.verb)}
                    {clashes.length > 0 && (
                      <span className="gb-remap-warn">
                        {' '}
                        <span aria-hidden="true">⚠</span> shares a key with {clashes.map((a) => TABLE[a]!.verb).join(', ')}
                      </span>
                    )}
                  </th>
                  {Array.from({ length: SLOTS }, (_, s) => (
                    <td key={s}>{slotButton(id, 'keys', s)}</td>
                  ))}
                  <td>{slotButton(id, 'pad', 0)}</td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
      <div className="gb-row">
        <button
          onClick={() => {
            setWaiting(undefined);
            game.resetBindings();
            setNote({ text: 'Every control is back to its default.', bad: false });
          }}
        >
          Reset to defaults
        </button>
      </div>
    </div>
  );
}

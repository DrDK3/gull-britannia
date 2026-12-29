import { createContext, useContext, type ReactNode } from 'react';
import { MENU_MOVE_LABEL, MENU_SCROLL_LABEL, TOUCH_LABELS, actionGroups } from '../app/input';
import type { GullGame } from '../app/game';
import { ACTIONS, defaultLabel, isAction, type ActionId, type ActionInfo } from '../game/actions';

const TABLE: Record<string, ActionInfo> = ACTIONS;

/**
 * Text that names actions as `{action}` tokens, with each token drawn as a key cap carrying the current binding's label
 * ("Hold {flap} to take off." → Hold [Space] to take off.). All player-facing text goes through this.
 */
export function Keys({ text, label }: { text: string; label: (id: ActionId) => string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(/\{([a-zA-Z]+)\}/g)) {
    const id = m[1]!;
    if (!isAction(id)) continue;
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      <kbd key={n++} className="gb-key">
        {label(id)}
      </kbd>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** The buttons on the glass, in the order a stranger wants them (ui/Thumbs.tsx). */
const ON_THE_GLASS: readonly [ActionId, string][] = [
  ['look', 'anywhere on the left: slide to turn the view, lift to fly straight'],
  ['flap', 'hold to take off and to climb'],
  ['land', 'hold to land on what you are looking at'],
  ['scout', 'in the same place once you are down: hold to look closer, and to read a guard’s routine'],
  ['forward', 'hold to fly faster, to walk where you look, or to paddle; roll on to Flap for both at once'],
  ['interact', 'take, deliver or set down: whatever the prompt says'],
  ['eat', 'in the same place, when there is lunch in the beak'],
  ['poop', 'in the same place, on the wing, when nothing else is asked of the beak'],
  ['signal', 'in the same place, when the Wing may be called'],
  ['call', 'in the same place, when a long call would help'],
  ['pause', 'stop, with the orders and the radio log'],
];

/**
 * The full list of controls, straight from the actions table and the current bindings: every binding of every action,
 * in groups. It lives in the pause menu and on the title screen; in play the coach's prompts name one key at a time.
 */
export function ControlsList({ game }: { game: GullGame }) {
  return (
    <div className="gb-controls-list">
      {(game.state.inputMode === 'touch' || game.state.thumbsOnly) && (
        <section>
          <h3 className="gb-h">On the glass</h3>
          <dl>
            {ON_THE_GLASS.map(([id, does]) => (
              <div key={id} className="gb-control-row">
                <dt>
                  <kbd className="gb-key">{TOUCH_LABELS[id]}</kbd>
                </dt>
                <dd>{does}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {(game.state.thumbsOnly ? [] : actionGroups()).map((g) => (
        <section key={g.title}>
          <h3 className="gb-h">{g.title}</h3>
          <dl>
            {g.ids.map((id) => {
              // (the lead) Each label once: both Shift keys are bound to one action and both read "Shift" (review 8, Y-15).
              const labels = TABLE[id]!.kind === 'axis' ? ['Mouse', 'Arrow keys'] : [...new Set(game.input.bindingLabels(id, 'keys'))];
              return (
                <div key={id} className="gb-control-row">
                  <dt>
                    {labels.map((l, i) => (
                      <span key={l}>
                        {i > 0 && ' or '}
                        <kbd className="gb-key">{l}</kbd>
                      </span>
                    ))}
                  </dt>
                  <dd>{TABLE[id]!.verb}</dd>
                </div>
              );
            })}
            {g.title === 'Interface' && (
              <div className="gb-control-row">
                <dt>
                  <kbd className="gb-key">Wheel</kbd>
                </dt>
                <dd>move the camera in or out</dd>
              </div>
            )}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** Whether the pad was used last, and its labels (App provides it): the cards show the pad's prompts then. */
export const PadContext = createContext<{ show: boolean; rev?: number; label: (id: ActionId) => string }>({ show: false, label: defaultLabel });

/**
 * The pad's prompts on a card, when the pad was used last: choose, go back (where Escape would), move and, on a page
 * of settings, that left and right change a value. Labels come from the bindings, so a remapped pad shows its own.
 */
export function PadHints({ back = true, adjust = false }: { back?: boolean; adjust?: boolean }) {
  const { show, label } = useContext(PadContext);
  if (!show) return null;
  return (
    <p className="gb-padhints" data-pad-hints>
      <span>
        <kbd className="gb-key">{label('accept')}</kbd> {ACTIONS.accept.verb}
      </span>
      {back && (
        <span>
          <kbd className="gb-key">{label('cancel')}</kbd> {ACTIONS.cancel.verb}
        </span>
      )}
      <span>
        <kbd className="gb-key">{MENU_MOVE_LABEL}</kbd> {adjust ? 'move, and change a setting' : 'move'}
      </span>
      <span>
        <kbd className="gb-key">{MENU_SCROLL_LABEL}</kbd> scroll
      </span>
    </p>
  );
}

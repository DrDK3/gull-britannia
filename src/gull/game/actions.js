export const ACTIONS = {
    look: { kind: 'axis', verb: 'steer', keys: ['MouseMove', 'Arrows'] },
    forward: { kind: 'control', verb: 'flap for speed', keys: ['KeyW'] },
    back: { kind: 'control', verb: 'brake', keys: ['KeyS'] },
    left: { kind: 'control', verb: 'bank left', keys: ['KeyA'] },
    right: { kind: 'control', verb: 'bank right', keys: ['KeyD'] },
    flap: { kind: 'control', verb: 'flap for height', keys: ['Space'] },
    dive: { kind: 'control', verb: 'dive', keys: ['ShiftLeft', 'ShiftRight'] },
    land: { kind: 'control', verb: 'land', keys: ['KeyR'] },
    scout: { kind: 'control', verb: 'scout', keys: ['KeyT', 'Mouse2'] },
    poop: { kind: 'trigger', verb: 'poop', keys: ['KeyQ', 'Mouse0'] },
    interact: { kind: 'press', verb: 'snatch', keys: ['KeyE'] },
    eat: { kind: 'press', verb: 'eat', keys: ['KeyF'] },
    signal: { kind: 'press', verb: 'signal', keys: ['KeyG'] },
    call: { kind: 'press', verb: 'give the long call', keys: ['KeyY'] },
    camera: { kind: 'app', verb: 'change camera', keys: ['KeyC'] },
    pause: { kind: 'app', verb: 'pause', keys: ['Escape', 'KeyP'] },
    help: { kind: 'app', verb: 'show controls', keys: ['KeyH', 'F1'] },
    log: { kind: 'app', verb: 'read the radio log', keys: ['KeyL'] },
    repeat: { kind: 'app', verb: 'hear the last message again', keys: ['KeyV'] },
    orders: { kind: 'app', verb: 'show all the orders', keys: ['KeyO'] }, // handoff: (frontdoor) the quiet HUD calls up the full bill
    accept: { kind: 'menu', verb: 'choose', keys: ['Enter'] },
    cancel: { kind: 'menu', verb: 'go back', keys: ['Escape'] },
};
export const ACTION_IDS = Object.keys(ACTIONS);
export function isAction(id) {
    return Object.prototype.hasOwnProperty.call(ACTIONS, id);
}
const KEY_LABELS = {
    Space: 'Space',
    ShiftLeft: 'Shift',
    ShiftRight: 'Shift',
    ControlLeft: 'Ctrl',
    ControlRight: 'Ctrl',
    AltLeft: 'Alt',
    AltRight: 'Alt',
    Escape: 'Esc',
    Enter: 'Enter',
    Tab: 'Tab',
    Mouse0: 'Left mouse',
    Mouse1: 'Middle mouse',
    Mouse2: 'Right mouse',
    MouseMove: 'Mouse',
    Arrows: 'Arrow keys',
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
};
/** A binding as a player reads it: KeyW → "W", ShiftLeft → "Shift", Mouse2 → "Right mouse". */
export function keyLabel(code) {
    const known = KEY_LABELS[code];
    if (known)
        return known;
    if (code.startsWith('Key'))
        return code.slice(3);
    if (code.startsWith('Digit'))
        return code.slice(5);
    return code;
}
/** The default binding's label for an action. */
export function defaultLabel(id) {
    return keyLabel(ACTIONS[id].keys[0] ?? '');
}
/** The action ids a text refers to, in order, without repeats. */
export function actionsIn(text) {
    const out = [];
    for (const m of text.matchAll(/\{([a-zA-Z]+)\}/g)) {
        const id = m[1];
        if (isAction(id) && !out.includes(id))
            out.push(id);
    }
    return out;
}
/** Replace each `{action}` in a text with its label. Unknown names are left as written, so a typo shows. */
export function formatActions(text, label = defaultLabel) {
    return text.replace(/\{([a-zA-Z]+)\}/g, (whole, id) => (isAction(id) ? label(id) : whole));
}

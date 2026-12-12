import type { ReactNode } from 'react';

/**
 * The interface's signs, drawn rather than typed. A typed ✓, ⌖ or ▲ is not in the typewriter (Courier Prime) and comes
 * from whatever font the machine has: a different weight and size on each, and on some a blank box. These are one
 * weight, in the ink of the text beside them (currentColor), and stand on the line like a capital. They are never
 * read out: the words beside them say the same (every use is aria-hidden).
 *
 * gull.css draws three of them (tick, cross, pointer) as masks for its ::before marks, from the same figures.
 */
export type SignId = 'tick' | 'cross' | 'ring' | 'dot' | 'diamond' | 'triangle' | 'triangle-solid' | 'pointer' | 'play' | 'target' | 'warn' | 'down';

const SHAPES: Record<SignId, ReactNode> = {
  tick: <path d="M2.5 8.8 6.3 12.6 13.5 3.6" />,
  cross: <path d="M3.2 3.2 12.8 12.8M12.8 3.2 3.2 12.8" />,
  ring: <circle cx="8" cy="8" r="5" />,
  dot: <circle className="gb-sign-solid" cx="8" cy="8" r="5.6" />,
  diamond: <path d="M8 1.8 14.2 8 8 14.2 1.8 8Z" />,
  triangle: <path d="M8 2.6 14 13 2 13Z" />,
  'triangle-solid': <path className="gb-sign-solid" d="M8 1.6 15 14 1 14Z" />,
  pointer: <path className="gb-sign-solid" d="M5 3.2 12 8 5 12.8Z" />,
  play: <path className="gb-sign-solid" d="M3.6 2.2 14 8 3.6 13.8Z" />,
  target: (
    <>
      <circle cx="8" cy="8" r="3.6" />
      <path d="M8 1v3.4M8 11.6V15M1 8h3.4M11.6 8H15" />
    </>
  ),
  down: <path className="gb-sign-solid" d="M2.4 4.6 13.6 4.6 8 12.4Z" />,
  warn: (
    <>
      <path d="M8 2.2 14.6 13.6 1.4 13.6Z" />
      <path d="M8 6.4v3.2M8 11.4v0.4" />
    </>
  ),
};

export function Sign({ id }: { id: SignId }) {
  return (
    <svg className="gb-sign" data-sign={id} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {SHAPES[id]}
    </svg>
  );
}

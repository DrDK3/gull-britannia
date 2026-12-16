/**
 * (finish, V-6) The scrolling body of a sheet (the briefing, the end of a file): when there is more below than the card
 * shows, a plate at its foot says so in words and a sign, until the reader has scrolled to the end. The body scrolls
 * by wheel and trackpad, and by keyboard once it has the focus; the plate is never read out (the text it points to is
 * all there for a screen reader) and takes no clicks.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Sign } from './Sign';

/** Within this many pixels of the end, the end is in view. */
const END_PX = 4;

export function SheetBody({ children, id, label, focusable = false }: { children: ReactNode; id?: string; label?: string; focusable?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > END_PX);
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // The text can grow (the full dossier opened, a photograph developed): measure again when it does.
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
    ro?.observe(el);
    for (const c of el.children) ro?.observe(c);
    const mo = new MutationObserver(() => {
      update();
      if (ro) for (const c of el.children) ro.observe(c);
    });
    mo.observe(el, { childList: true, subtree: true });
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      ro?.disconnect();
      mo.disconnect();
    };
  }, []);
  return (
    <div ref={ref} className="gb-sheet-body" id={id} tabIndex={focusable ? 0 : undefined} role={focusable ? 'group' : undefined} aria-label={focusable ? label : undefined} data-more={more ? 'yes' : 'no'}>
      {children}
      {more && (
        <div className="gb-more-below" aria-hidden="true">
          <span className="gb-more-below-plate">
            <Sign id="down" /> More below
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * One of the file's photographs on paper (game/photographs.ts, app/darkroom.ts): a black-and-white print with a white
 * border, a little askew under a paper clip, and its typed caption strip. The caption is the print's text alternative:
 * the picture itself is not read out, the caption is (once, by whoever shows it).
 *
 * `size`: 'play' is the small print that comes on in a corner of the HUD for a few seconds; 'sheet' sits beside an
 * end sheet's text; 'thumb' is a print in the file (Form 7G). `hud` names it among the HUD's boxes (the layout suite).
 */
import type { TakenPrint } from '../app/game';

export function PrintFigure({ print, size, tilt = -1.6, hud }: { print: TakenPrint; size: 'play' | 'sheet' | 'thumb'; tilt?: number; hud?: string }) {
  return (
    <figure className={`gb-print gb-print-${size}`} data-hud={hud} data-print={print.id} data-print-kind={print.kind} style={{ ['--tilt' as string]: `${tilt}deg` }}>
      <span className="gb-print-clip" aria-hidden="true" />
      <div className="gb-print-photo">
        {print.url ? (
          <img src={print.url} alt="" width={480} height={320} decoding="async" />
        ) : (
          <span className="gb-print-wait" aria-hidden="true">
            Developing
          </span>
        )}
      </div>
      <figcaption className="gb-print-caption">{print.caption}</figcaption>
    </figure>
  );
}

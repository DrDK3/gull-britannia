/**
 * Draws a result card (app/card.ts lays it out) on a canvas, and hands it to the player as a PNG. The typed face is the
 * cards' own typewriter (the bundled Courier Prime, OFL); Mother's hand is the bundled Cedarville Cursive (OFL). Both
 * are loaded before drawing.
 */
import { CARD_H, CARD_W, layoutCampaignCard, layoutFileCard, type CardFont, type CardOp, type Measure } from '../app/card';
import type { CampaignResult, ShareResult } from '../app/share';

const FAMILY: Record<CardFont['family'], string> = {
  type: "'Courier Prime', 'Courier New', Courier, 'Liberation Mono', monospace",
  hand: "'Cedarville Cursive', 'Segoe Script', 'Bradley Hand', cursive",
};
const css = (f: CardFont) => `${f.bold ? 'bold ' : ''}${f.size}px ${FAMILY[f.family]}`;

/** The fonts the card needs, loaded (the hand is otherwise fetched only when Form 7G is first opened). */
async function fontsReady(): Promise<void> {
  try {
    await Promise.all([document.fonts.load(css({ family: 'hand', size: 30 })), document.fonts.load(css({ family: 'type', size: 20 })), document.fonts.load(css({ family: 'type', size: 20, bold: true }))]);
  } catch {
    /* drawn in the fallback faces: the layout measures whatever is used */
  }
}

function draw(ctx: CanvasRenderingContext2D, ops: CardOp[]): void {
  ctx.textBaseline = 'top';
  for (const o of ops) {
    ctx.save();
    if (o.rotate) {
      // A turned thing turns about the centre of its box (a text inside a box, about that box's centre).
      const box = o.kind === 'text' && o.inside ? ops.find((b) => b.id === o.inside) : o;
      const b = box ?? o;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      ctx.translate(cx, cy);
      ctx.rotate(o.rotate);
      ctx.translate(-cx, -cy);
    }
    if (o.kind === 'rect') {
      if (o.fill) {
        ctx.fillStyle = o.fill;
        ctx.fillRect(o.x, o.y, o.w, o.h);
      }
      if (o.stroke) {
        ctx.strokeStyle = o.stroke;
        ctx.lineWidth = o.lineWidth ?? 1;
        ctx.strokeRect(o.x, o.y, o.w, o.h);
      }
    } else {
      ctx.font = css(o.font);
      ctx.fillStyle = o.colour;
      ctx.textAlign = o.align === 'center' ? 'center' : 'left';
      const x = o.align === 'center' ? o.x + o.w / 2 : o.x;
      // The line box is 1.3 em; the glyphs sit a little below its top.
      ctx.fillText(o.text, x, o.y + Math.round(o.font.size * 0.12));
    }
    ctx.restore();
  }
}

export type CardSubject = { kind: 'file'; result: ShareResult } | { kind: 'campaign'; result: CampaignResult };

/** The card as a 1200×630 canvas, and the texts on it (for tests: window.__gull.lastCard). */
export async function drawCard(subject: CardSubject): Promise<{ canvas: HTMLCanvasElement; texts: string[] }> {
  await fontsReady();
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  // Drawn in memory, not on the graphics card: the card is read straight back as a picture, and on a slow graphics
  // card that reading would wait behind the town's frames (a minute, on a software renderer).
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('This browser cannot draw the card.');
  const measure: Measure = (t, f) => {
    ctx.font = css(f);
    return ctx.measureText(t).width;
  };
  const ops = subject.kind === 'file' ? layoutFileCard(subject.result, measure) : layoutCampaignCard(subject.result, measure);
  draw(ctx, ops);
  return { canvas, texts: ops.flatMap((o) => (o.kind === 'text' ? [o.text] : [])) };
}

/** Draw the card and download it as `name`. Resolves with what was saved (for tests), or throws. */
export async function saveCard(subject: CardSubject, name: string): Promise<{ bytes: number; width: number; height: number; texts: string[] }> {
  const { canvas, texts } = await drawCard(subject);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('The card could not be made into a picture.');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { bytes: blob.size, width: canvas.width, height: canvas.height, texts };
}

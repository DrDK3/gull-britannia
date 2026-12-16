import { describe, expect, it } from 'vitest';
import { CARD_H, CARD_MARGIN, CARD_W, layoutCampaignCard, layoutFileCard, textBoxes, wrap, type CardOp, type Measure, type RectOp } from '../../src/gull/app/card';
import { campaignResult, cardFileName, shareResult, shareText, type ShareResult } from '../../src/gull/app/share';
import { emptyFile7G, type FileRecord } from '../../src/gull/game/awards';
import type { Results } from '../../src/gull/game/mission';
import { APPROACHES } from '../../src/gull/game/scoring';
import { FILE_IDS, FOUND_FILES, STORY } from '../../src/gull/game/story';

const URL_ = 'https://drdk3.github.io/gull-britannia/';

/** Courier is 0.6 em a character; a fallback typewriter face can be wider. The hand is narrower, but not always. */
const courier: Measure = (t, f) => t.length * f.size * (f.family === 'hand' ? 0.5 : 0.6);
const wide: Measure = (t, f) => t.length * f.size * (f.family === 'hand' ? 0.62 : 0.68);

/** The longest review each file can produce: every citation, the longest approach and grade title, an hour's time. */
function worst(id: (typeof FILE_IDS)[number], outcome: 'complete' | 'compromised' = 'complete'): ShareResult {
  const s = STORY[id];
  const r = {
    missionId: id,
    title: s.title,
    lines: [],
    total: 12345,
    grade: outcome === 'compromised' ? '—' : 'A+',
    gradeTitle: outcome === 'compromised' ? 'Compromised' : 'Adequate, with Reservations',
    remarks: [],
    time: 3599,
    debrief: '',
    outcome,
    approach: outcome === 'compromised' ? undefined : APPROACHES.saboteur,
    alertPeak: 'alarmed',
  } as unknown as Results;
  const rec = { awarded: s.personnel, outcome } as unknown as FileRecord;
  return shareResult(r, rec, URL_);
}

const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Every text fits the room it was given and the card's margins, and no two things on the card overlap. */
function checkLayout(ops: CardOp[], measure: Measure, label: string): void {
  const boxes = textBoxes(ops, measure);
  for (const b of boxes) {
    expect(b.w, `${label}: "${b.id}" fits its room`).toBeLessThanOrEqual(b.room + 0.5);
    expect(b.x, `${label}: "${b.id}" left margin`).toBeGreaterThanOrEqual(CARD_MARGIN);
    expect(b.x + b.w, `${label}: "${b.id}" right margin`).toBeLessThanOrEqual(CARD_W - CARD_MARGIN);
    expect(b.y, `${label}: "${b.id}" top margin`).toBeGreaterThanOrEqual(CARD_MARGIN);
    expect(b.y + b.h, `${label}: "${b.id}" bottom margin`).toBeLessThanOrEqual(CARD_H - CARD_MARGIN);
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      expect(overlaps(boxes[i]!, boxes[j]!), `${label}: "${boxes[i]!.id}" and "${boxes[j]!.id}" do not overlap`).toBe(false);
    }
  // Boxes (the grade, the stamp, a rule) are clear of every text that is not drawn inside them. A turned box is allowed
  // the corners its turn sweeps.
  const rects = ops.filter((o): o is RectOp => o.kind === 'rect' && !o.ground);
  for (const r of rects) {
    const grow = r.rotate ? (Math.abs(Math.sin(r.rotate)) * r.w) / 2 : 0;
    const area = { x: r.x - 2, y: r.y - grow - 2, w: r.w + 4, h: r.h + 2 * grow + 4 };
    for (const b of boxes) if (b.inside !== r.id) expect(overlaps(area, b), `${label}: "${b.id}" clear of box "${r.id}"`).toBe(false);
  }
}

describe('the share line', () => {
  it('names the file, the approach and grade, the time, the best citation and the link, in the game’s voice', () => {
    const s: ShareResult = { number: 3, title: 'Low Tide', outcome: 'complete', grade: 'A+', gradeTitle: 'Distinguished Gull Cross', approach: { title: 'Ghost', citation: 'No question was ever raised' }, citations: [{ title: 'Under the Wall', text: '' }], reprimands: [], time: 402, total: 1500, note: '', signs: 'M.', url: URL_ };
    expect(shareText(s)).toBe(`Form G/17b. File 3: Low Tide. Ghost, A+, in 6:42. Cited: Under the Wall. ${URL_}`);
    expect(shareText({ ...s, citations: [] })).toContain('No citations. Present.');
  });

  it('a Compromised run is shared too, drier', () => {
    const t = shareText(worst('m1', 'compromised'));
    expect(t).toMatch(/^Form G\/17b\. File 1: .+\. Compromised at 59:59\. The operative was not\. Nothing filed\. https:/);
  });

  it('no emoji, no exclamation mark, and short enough to post', () => {
    for (const id of FILE_IDS)
      for (const o of ['complete', 'compromised'] as const) {
        const t = shareText(worst(id, o));
        expect(t).not.toMatch(/\p{Extended_Pictographic}/u);
        expect(t).not.toContain('!');
        expect(t.length).toBeLessThanOrEqual(240);
      }
  });

  it('names a saved card plainly', () => {
    expect(cardFileName('File 3: Low Tide')).toBe('gull-britannia-file-3-low-tide.png');
    expect(cardFileName('Form 7G')).toBe('gull-britannia-form-7g.png');
  });
});

describe('the result cards', () => {
  it('wraps to the room given, and ends a cut paragraph with an ellipsis', () => {
    const font = { family: 'type' as const, size: 20 };
    const lines = wrap('one two three four five six seven eight nine ten', font, 120, courier, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]!.endsWith('…')).toBe(true);
    for (const l of lines) expect(courier(l, font)).toBeLessThanOrEqual(120);
  });

  for (const [name, measure] of [
    ['Courier', courier],
    ['a wider typewriter face', wide],
  ] as const) {
    it(`every file's review fits, won or lost, with nothing overlapping (${name})`, () => {
      for (const id of FILE_IDS)
        for (const o of ['complete', 'compromised'] as const) {
          const s = worst(id, o);
          const ops = layoutFileCard(s, measure);
          checkLayout(ops, measure, `${id} ${o}`);
          const all = textBoxes(ops, measure)
            .map((b) => (ops.find((x) => x.kind === 'text' && x.id === b.id) as { text: string }).text)
            .join(' ');
          expect(all).toContain(s.grade);
          expect(all).toContain(`File ${STORY[id].number}`);
          expect(all).toContain('drdk3.github.io/gull-britannia');
          if (o === 'complete') {
            expect(all).toContain('Approach: Saboteur');
            expect(all, `${id}: at least two citations on the card`).toContain(s.citations[0]!.title);
            const shown = ops.filter((x) => x.kind === 'text' && /^cite\.\d+\.0$/.test(x.id)).length;
            expect(shown, `${id}: two or three citations`).toBeGreaterThanOrEqual(Math.min(2, s.citations.length));
            expect(all).toContain(STORY[id].mothersNote.split(' ')[0]!);
          } else {
            expect(all).toContain('NOT FILED');
            expect(all).toContain('Compromised');
          }
        }
    });

    it(`Form 7G's card fits, empty and complete (${name})`, () => {
      const empty = campaignResult(emptyFile7G(), {}, [], URL_);
      checkLayout(layoutCampaignCard(empty, measure), measure, 'Form 7G empty');
      const full = emptyFile7G();
      const best: Record<string, { total: number; grade: string }> = {};
      for (const id of FILE_IDS) {
        full.files[id] = { awards: STORY[id].personnel.map((p) => p.id), filed: 3 };
        best[id] = { total: 1500, grade: 'A+' };
      }
      const c = campaignResult(full, best, [...FILE_IDS], URL_);
      expect(c.complete).toBe(true);
      expect(c.cited).toHaveLength(3);
      const ops = layoutCampaignCard(c, measure);
      checkLayout(ops, measure, 'Form 7G complete');
      expect(ops.some((o) => o.kind === 'text' && o.text === 'CAMPAIGN COMPLETE')).toBe(true);
      // (archive) A file found, not issued, has no row.
      expect(ops.filter((o) => o.kind === 'text' && /^file\.\d$/.test(o.id))).toHaveLength(FILE_IDS.filter((id) => !FOUND_FILES.includes(id)).length);
    });
  }

  it('a run with room to spare carries the Committee’s remark, and it still fits', () => {
    const remark = 'The Committee notes that the operative was at no time anything but a gull, and wishes it minuted that it never doubted this, whatever was said in March.';
    for (const measure of [courier, wide])
      for (const id of FILE_IDS) {
        const s = { ...worst(id), remark };
        for (const v of [{ ...s, citations: s.citations.slice(0, 1) }, { ...s, citations: [] }, { ...worst(id, 'compromised'), remark }]) {
          const ops = layoutFileCard(v, measure);
          checkLayout(ops, measure, `${id} with a remark`);
          expect(ops.some((o) => o.id === 'remarks')).toBe(true);
        }
      }
  });

  it('is the same every time it is drawn', () => {
    const s = worst('m4');
    expect(JSON.stringify(layoutFileCard(s, courier))).toBe(JSON.stringify(layoutFileCard(s, courier)));
  });
});

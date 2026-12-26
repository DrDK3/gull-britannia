/**
 * (badges, O-114) The field book's drawings, from the figures in silhouettes.ts: a species in ink on the page (or its
 * outline, not yet seen), and the cloth badges: a shape by the page it belongs to, a stitched border, the figure in
 * coloured thread and the name on a band. All of it follows from the registry's row, so a new species has its art, and
 * a new rare one its badge. No image is loaded. What a drawing shows is said in words beside it, so it is hidden from a
 * screen reader.
 */
import { membersOf, pageOf, type BookSet, type PageId } from '../game/fieldbook';
import { SPECIES, speciesOf, type Species } from '../game/wildlife';
import { figure, type FigurePart, type Tone } from './silhouettes';

type Threads = Readonly<Record<Tone, string>> & { line: string };
const INK: Threads = { 0: '#f8f3e4', 0.3: '#b3ab96', 0.6: '#6d685a', 1: '#1d1c19', line: '#1d1c19' };

/** A figure's parts: its outline first, round all of it, then the parts in their tones, then the marks on it. */
function Parts({ parts, threads, edge }: { parts: readonly FigurePart[]; threads: Threads; edge: number }) {
  return (
    <>
      {parts.map((p, i) => (p.fine ? null : <path key={`o${i}`} d={p.d} fill={p.w ? 'none' : threads.line} stroke={threads.line} strokeWidth={(p.w ?? 0) + edge} strokeLinejoin="round" strokeLinecap="round" />))}
      {parts.map((p, i) => (p.w ? <path key={i} d={p.d} fill="none" stroke={threads[p.tone]} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" /> : <path key={i} d={p.d} fill={threads[p.tone]} />))}
    </>
  );
}

/** A species on its page: in ink once seen, and before that its outline alone. */
export function SpeciesFigure({ s, seen, size = 100 }: { s: Species; seen: boolean; size?: number }) {
  const parts = figure(s.id, s.kind);
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 100 80" aria-hidden="true" focusable="false" data-figure={seen ? 'ink' : 'outline'}>
      {seen ? (
        <Parts parts={parts} threads={INK} edge={2.2} />
      ) : (
        <Parts parts={parts.filter((p) => !p.fine).map((p) => ({ ...p, tone: 0 as Tone }))} threads={{ ...INK, 0: '#efe7d2', line: '#6d685a' }} edge={2} />
      )}
    </svg>
  );
}

// ------------------------------------------------------------------ the badges

/** Each page's cloth, and the shape it is cut to (in a box of 120 by 120). */
const CLOTH: Record<PageId, { ground: string; shape: string }> = {
  gulls: { ground: '#4c5a66', shape: 'M60 4 A56 56 0 1 1 59.9 4 Z' },
  town: { ground: '#7d2f27', shape: 'M8 8 L112 8 L112 66 C112 94 88 110 60 117 C32 110 8 94 8 66 Z' },
  river: { ground: '#1b5560', shape: 'M60 6 C96 6 116 28 116 60 C116 92 96 114 60 114 C24 114 4 92 4 60 C4 28 24 6 60 6 Z' },
  hills: { ground: '#435f2f', shape: 'M32 6 L88 6 L116 60 L88 114 L32 114 L4 60 Z' },
  shore: { ground: '#26406b', shape: 'M36 5 L84 5 L115 36 L115 84 L84 115 L36 115 L5 84 L5 36 Z' },
  cats: { ground: '#5d3454', shape: 'M22 5 L98 5 C108 5 115 12 115 22 L115 98 C115 108 108 115 98 115 L22 115 C12 115 5 108 5 98 L5 22 C5 12 12 5 22 5 Z' },
};
const BORDERS = ['#e2b93b', '#f0e6cc', '#d9813a', '#a9c3cf'] as const;
const CLOTH_THREADS: Threads = { 0: '#f6efda', 0.3: '#cdbd92', 0.6: '#8f7a55', 1: '#22201c', line: '#f6efda' };
/** A coat worth its own thread. (Any other is in the plain ones: a new rare species needs no line here.) */
const COATS: Readonly<Record<string, Partial<Threads>>> = {
  kingfisher: { 1: '#1f86b8', 0.3: '#e08436' },
  fox: { 0.6: '#c8642a' },
  otter: { 1: '#6b4a2f' },
  'barn-owl': { 0.3: '#d9a85a' },
  'cirl-bunting': { 0.3: '#d8c23c', 0.6: '#97683c' },
  'grey-seal': { 0.6: '#93a0a8', 1: '#3a434a' },
  peregrine: { 0.6: '#7d8ea0' },
  porpoise: { 1: '#2c3a48' },
  hedgehog: { 1: '#4d3a2a', 0.3: '#d3b286' },
  'greater-horseshoe-bat': { 0.6: '#a37a62', 1: '#54382c' },
  robin: { 1: '#cc5a28' },
  'cat-ginger': { 0.3: '#dd8c3e', 0.6: '#b06022' },
  'south-devon-cattle': { 0.3: '#b0683a', 0.6: '#8a4d2a' },
};

/** The same number for the same name, for ever. */
const pick = (id: string, n: number): number => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % n;

/** A name on two lines at most, broken near its middle. */
function lines(name: string): string[] {
  if (name.length <= 13) return [name];
  const gaps = [...name.matchAll(/ /g)].map((m) => m.index);
  if (!gaps.length) return [name];
  const at = gaps.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a));
  return [name.slice(0, at), name.slice(at + 1)];
}

function Cloth({ id, name, page, of, set, held, size, named }: { id: string; name: string; page: PageId; of: Species; set?: boolean; held: boolean; size: number; named: boolean }) {
  const { ground, shape } = CLOTH[page];
  const border = BORDERS[pick(id, BORDERS.length)]!;
  const text = lines(name);
  const h = named ? 150 : 124;
  if (!held)
    return (
      <svg width={size} height={(size * h) / 124} viewBox={`-2 -2 124 ${h}`} aria-hidden="true" focusable="false" data-badge-art="open">
        <path d={shape} fill="#efe7d2" stroke="#6d685a" strokeWidth={2.5} strokeDasharray="6 5" />
        <text x={60} y={76} textAnchor="middle" fontSize={44} fontFamily="inherit" fill="#6d685a">
          ?
        </text>
      </svg>
    );
  return (
    <svg width={size} height={(size * h) / 124} viewBox={`-2 -2 124 ${h}`} aria-hidden="true" focusable="false" data-badge-art="held">
      <path d={shape} fill={ground} stroke="#1d1c19" strokeWidth={4} strokeLinejoin="round" />
      <path d={shape} fill="none" stroke={border} strokeWidth={7} strokeLinejoin="round" transform="translate(60 60) scale(0.94) translate(-60 -60)" />
      <path d={shape} fill="none" stroke="#1d1c19" strokeOpacity={0.35} strokeWidth={7} strokeDasharray="1 2.4" transform="translate(60 60) scale(0.94) translate(-60 -60)" />
      {set && <path d={shape} fill="none" stroke={border} strokeWidth={2.5} strokeDasharray="5 3" transform="translate(60 60) scale(0.8) translate(-60 -60)" />}
      <g transform={set ? 'translate(24 31) scale(0.72)' : named ? 'translate(18 20) scale(0.84)' : 'translate(17 25) scale(0.86)'}>
        <Parts parts={figure(of.id, of.kind)} threads={{ ...CLOTH_THREADS, ...COATS[of.id] }} edge={4} />
      </g>
      {named && (
        <>
          <path d={`M-1 ${text.length > 1 ? 98 : 104} L121 ${text.length > 1 ? 98 : 104} L115 ${text.length > 1 ? 121 : 118} L121 144 L-1 144 L5 ${text.length > 1 ? 121 : 118} Z`} fill="#f6efda" stroke="#1d1c19" strokeWidth={2} strokeLinejoin="round" />
          {text.map((t, i) => (
            <text key={t} x={60} y={text.length > 1 ? 116 + i * 19 : 130} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily="inherit" fill="#1d1c19" {...(t.length > 11 ? { textLength: 104, lengthAdjust: 'spacingAndGlyphs' as const } : {})}>
              {t}
            </text>
          ))}
        </>
      )}
    </svg>
  );
}

/** A rare find's badge. */
export function RareBadge({ s, held, size = 112, named = true }: { s: Species; held: boolean; size?: number; named?: boolean }) {
  return <Cloth id={s.id} name={s.name} page={pageOf(s)} of={s} held={held} size={size} named={named} />;
}

/** The badge of a list completed. */
export function SetBadge({ set, held, size = 112, named = true }: { set: BookSet; held: boolean; size?: number; named?: boolean }) {
  const of = (set.figure ? speciesOf(set.figure) : undefined) ?? membersOf(set)[0] ?? SPECIES[0]!;
  return <Cloth id={`set-${set.id}`} name={set.name} page={pageOf(of)} of={of} set held={held} size={size} named={named} />;
}

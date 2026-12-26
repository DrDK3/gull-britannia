/**
 * (medals, O-64) The medals drawn in code: a ribbon in its stripes, a suspension bar and ring, and the medal in its
 * metal, with its emblem struck on the face; the garrison's forms as a rubber stamp. No image is loaded. A class shows
 * on the ribbon (a bar for the middle class, a rosette for the highest) and in the metal (bronze, silver, gilt).
 *
 * Three states: held (in full), open (not yet awarded: an outline, dashed), secret (a blank ribbon, hatched). The
 * drawing is decoration: what it shows is said in words beside it (the case, the sheet, the toast), so it is hidden
 * from a screen reader.
 */
import { useId } from 'react';
import { classCount, type Emblem, type Medal, type MedalShape } from '../game/medals';

export type ArtState = 'held' | 'open' | 'secret';

/** The metals, darkest first: face, edge, and the struck emblem. */
const METAL: Record<'bronze' | 'silver' | 'gilt', { face: string; light: string; edge: string; strike: string }> = {
  bronze: { face: '#a86a3c', light: '#d9a06a', edge: '#5e3516', strike: '#4a2a10' },
  silver: { face: '#aab1b8', light: '#eef1f4', edge: '#5d646b', strike: '#3d4349' },
  gilt: { face: '#c79a2b', light: '#f4dc84', edge: '#6e5210', strike: '#4f3a08' },
};

/** The metal of a class: one class is silver; of three, bronze, silver and gilt. */
function metalOf(m: Medal, cls: number): keyof typeof METAL {
  const n = classCount(m);
  if (n === 1) return 'silver';
  return cls >= n ? 'gilt' : cls >= n - 1 ? 'silver' : 'bronze';
}

/** The medal's outline about (30, 66), radius about 21. */
function shapePath(s: MedalShape): string {
  const cx = 30;
  const cy = 66;
  const poly = (n: number, r: number, turn = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = turn + (i * 2 * Math.PI) / n;
      return `${(cx + r * Math.sin(a)).toFixed(2)},${(cy - r * Math.cos(a)).toFixed(2)}`;
    }).join(' ');
  switch (s) {
    case 'oval':
      return `M30 44 C44 44 47 56 47 66 C47 77 42 89 30 89 C18 89 13 77 13 66 C13 56 16 44 30 44 Z`;
    case 'octagon':
      return `M${poly(8, 22, Math.PI / 8)}Z`;
    case 'hexagon':
      return `M${poly(6, 22.5, 0)}Z`;
    case 'lozenge':
      return `M30 42 L50 66 L30 90 L10 66 Z`;
    case 'shield':
      return `M11 46 L49 46 L49 66 C49 79 40 86 30 91 C20 86 11 79 11 66 Z`;
    case 'scallop': {
      // A disc with sixteen shallow scallops round its rim.
      const pts: string[] = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i * 2 * Math.PI) / 64;
        const r = 21 + 1.6 * Math.cos(16 * a);
        pts.push(`${(cx + r * Math.sin(a)).toFixed(2)},${(cy - r * Math.cos(a)).toFixed(2)}`);
      }
      return `M${pts.join(' ')}Z`;
    }
    default:
      return `M30 45 A21 21 0 1 1 29.99 45 Z`;
  }
}

/** What is struck on the face: strokes in a 24-unit box, drawn about the medal's middle. */
const EMBLEMS: Record<Emblem, string> = {
  gull: 'M2 13 C6 8 9 8 12 12 C15 8 18 8 22 13',
  wave: 'M2 10 C5 6 8 6 11 10 S17 14 22 10 M2 16 C5 12 8 12 11 16 S17 20 22 16',
  tower: 'M8 21 L8 7 L10 7 L10 5 L12 5 L12 7 L14 7 L14 5 L16 5 L16 7 L16 21 Z M11 21 L11 16 L13 16 L13 21',
  anchor: 'M12 3 L12 21 M8 7 L16 7 M4 14 C5 20 10 21 12 21 C14 21 19 20 20 14 M12 3 A2 2 0 1 0 12.01 3',
  wheel: 'M12 4 A8 8 0 1 0 12.01 4 M12 1 L12 23 M1 12 L23 12 M4.2 4.2 L19.8 19.8 M19.8 4.2 L4.2 19.8',
  cup: 'M4 9 L16 9 L15 17 C14 19 6 19 5 17 Z M16 11 C21 11 21 16 15.5 15.5 M3 20 L17 20',
  key: 'M7 12 A4 4 0 1 0 7.01 12 M11 12 L22 12 M18 12 L18 16 M21 12 L21 15',
  folder: 'M3 7 L9 7 L11 9 L21 9 L21 19 L3 19 Z M3 11 L21 11',
  theodolite: 'M8 6 L16 6 L16 10 L8 10 Z M12 10 L12 13 M12 13 L5 22 M12 13 L12 22 M12 13 L19 22 M16 8 L21 8',
  ship: 'M2 15 L22 15 L19 20 L5 20 Z M8 15 L8 11 L15 11 L15 15 M10 11 L10 6 L13 6 L13 11',
  rails: 'M7 2 L5 22 M17 2 L19 22 M6 6 L18 6 M5.6 11 L18.4 11 M5.3 16 L18.7 16 M5 21 L19 21',
  ticket: 'M3 7 L21 7 L21 10 A2 2 0 0 0 21 14 L21 17 L3 17 L3 14 A2 2 0 0 0 3 10 Z M8 9 L8 15',
  clock: 'M12 3 A9 9 0 1 0 12.01 3 M12 7 L12 12 L16 14',
  plumb: 'M12 1 L12 9 M12 9 L7 15 L12 22 L17 15 Z',
  crumb: 'M6 10 A2 2 0 1 0 6.01 10 M12 7 A2.5 2.5 0 1 0 12.01 7 M17 12 A2 2 0 1 0 17.01 12 M10 16 A2 2 0 1 0 10.01 16 M15 19 A1.5 1.5 0 1 0 15.01 19',
  boot: 'M7 3 L13 3 L13 14 L20 16 L20 20 L5 20 L5 14 Z',
  feather: 'M5 21 C6 12 11 5 19 3 C18 11 13 17 5 21 Z M5 21 L15 9',
  missile: 'M12 2 L15 7 L15 17 L18 21 L6 21 L9 17 L9 7 Z M9 12 L15 12 M3 22 L21 22',
  glasses: 'M6 5 L10 5 L10.5 9 L13.5 9 L14 5 L18 5 L22 16 A4 4 0 1 1 14 16 L14 13 L10 13 L10 16 A4 4 0 1 1 2 16 Z M6 14 A2 2 0 1 0 6.01 14 M18 14 A2 2 0 1 0 18.01 14',
  hat: 'M4 17 C4 15 20 15 20 17 C20 19 4 19 4 17 Z M7 16 C7 6 17 6 17 16',
};

/** The ribbon's stripes across a band `x0`..`x0 + w`. */
function Stripes({ ribbon, x0, y, w, h }: { ribbon: Medal['ribbon']; x0: number; y: number; w: number; h: number }) {
  const total = ribbon.reduce((s, [, k]) => s + k, 0);
  let x = x0;
  return (
    <>
      {ribbon.map(([c, k], i) => {
        const sw = (w * k) / total;
        const r = <rect key={i} x={x} y={y} width={sw + 0.05} height={h} fill={c} />;
        x += sw;
        return r;
      })}
    </>
  );
}

/** A class's device on the ribbon: nothing for the lowest, a bar for the middle, a rosette for the highest. */
function Device({ m, cls, cx, cy, s = 1 }: { m: Medal; cls: number; cx: number; cy: number; s?: number }) {
  const n = classCount(m);
  if (n === 1 || cls <= n - 2) return null;
  if (cls < n)
    return <rect x={cx - 8 * s} y={cy - 1.6 * s} width={16 * s} height={3.2 * s} fill="#eef1f4" stroke="#3d4349" strokeWidth={0.6 * s} />;
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return <circle key={i} cx={cx + 3 * s * Math.sin(a)} cy={cy - 3 * s * Math.cos(a)} r={2 * s} fill="#f4dc84" stroke="#6e5210" strokeWidth={0.5 * s} />;
      })}
      <circle cx={cx} cy={cy} r={1.8 * s} fill="#c79a2b" />
    </g>
  );
}

/** A medal on its ribbon (Section G), or a form's stamp (the garrison), 60 by 100 units. */
export function MedalFigure({ m, cls = 1, state, size = 72 }: { m: Medal; cls?: number; state: ArtState; size?: number }) {
  const id = useId().replace(/:/g, '');
  const w = (size * 60) / 100;
  if (m.shape === 'form') return <FormStamp m={m} state={state} size={size} />;
  if (state === 'secret')
    return (
      <svg className="gb-medal-art gb-art-secret" width={w} height={size} viewBox="0 0 60 100" aria-hidden="true" focusable="false">
        <defs>
          <pattern id={`h${id}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill="#d8cfb9" />
            <rect width="2" height="5" fill="#8d846d" />
          </pattern>
        </defs>
        <rect x="12" y="2" width="36" height="30" fill={`url(#h${id})`} stroke="#4a4538" strokeWidth="1" />
        <rect x="14" y="40" width="32" height="44" fill="#1d1c19" />
      </svg>
    );
  if (state === 'open')
    return (
      <svg className="gb-medal-art gb-art-open" width={w} height={size} viewBox="0 0 60 100" aria-hidden="true" focusable="false">
        <g fill="none" stroke="#5f5847" strokeWidth="1.4" strokeDasharray="3 2.5">
          <rect x="12" y="2" width="36" height="30" />
          <path d={shapePath(m.shape)} />
        </g>
        <path d="M18 32 L42 32 M30 32 L30 42" stroke="#5f5847" strokeWidth="1.4" fill="none" />
      </svg>
    );
  const metal = METAL[metalOf(m, cls)];
  return (
    <svg className="gb-medal-art" width={w} height={size} viewBox="0 0 60 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`g${id}`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor={metal.light} />
          <stop offset="0.6" stopColor={metal.face} />
          <stop offset="1" stopColor={metal.edge} />
        </radialGradient>
      </defs>
      {/* The ribbon, folded at its foot, with a shadow where it is folded. */}
      <Stripes ribbon={m.ribbon} x0={12} y={2} w={36} h={30} />
      <path d="M12 32 L48 32 L42 36 L18 36 Z" fill="rgba(0,0,0,0.35)" />
      <rect x="12" y="2" width="36" height="30" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="0.8" />
      <Device m={m} cls={cls} cx={30} cy={17} />
      {/* The suspender and ring. */}
      <rect x="17" y="34" width="26" height="4" rx="1" fill={metal.face} stroke={metal.edge} strokeWidth="0.8" />
      <circle cx="30" cy="42" r="3" fill="none" stroke={metal.edge} strokeWidth="1.6" />
      {/* The medal, its rim, and the emblem struck on it. */}
      <path d={shapePath(m.shape)} fill={`url(#g${id})`} stroke={metal.edge} strokeWidth="1.4" />
      <path d={shapePath(m.shape)} fill="none" stroke={metal.light} strokeWidth="0.6" transform="translate(30 66) scale(0.84) translate(-30 -66)" />
      <path d={EMBLEMS[m.emblem]} fill="none" stroke={metal.strike} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" transform="translate(18 54)" />
    </svg>
  );
}

/** The garrison's form: a rubber stamp in violet ink, at an angle; or its ring, dashed, before it is issued. */
function FormStamp({ m, state, size }: { m: Medal; state: ArtState; size: number }) {
  const s = (size * 64) / 100;
  if (state !== 'held')
    return (
      <svg className="gb-medal-art gb-form-open" width={s} height={s} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <circle cx="32" cy="32" r="27" fill="none" stroke="#5f5847" strokeWidth="1.4" strokeDasharray="3 2.5" />
        {state === 'secret' && <rect x="10" y="26" width="44" height="12" fill="#1d1c19" />}
      </svg>
    );
  return (
    <svg className="gb-medal-art gb-form-stamp" width={s} height={s} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <g transform="rotate(-14 32 32)" stroke="#4b2a7a" fill="none">
        <circle cx="32" cy="32" r="28" strokeWidth="2.4" />
        <circle cx="32" cy="32" r="23" strokeWidth="1" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i * Math.PI) / 12;
          return <path key={i} d={`M${32 + 24.5 * Math.sin(a)} ${32 - 24.5 * Math.cos(a)} L${32 + 26.5 * Math.sin(a)} ${32 - 26.5 * Math.cos(a)}`} strokeWidth="1.2" />;
        })}
        <path d={EMBLEMS[m.emblem]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" transform="translate(20 15)" />
        <path d="M17 44 L47 44" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

/** The ribbon alone, as worn on a tunic (a bar): for the toast in play. */
export function RibbonBar({ m, cls = 1, height = 22 }: { m: Medal; cls?: number; height?: number }) {
  return (
    <svg className="gb-ribbon-bar" width={(height * 64) / 22} height={height} viewBox="0 0 64 22" aria-hidden="true" focusable="false">
      <Stripes ribbon={m.ribbon} x0={1} y={1} w={62} h={20} />
      <rect x="1" y="1" width="62" height="20" fill="none" stroke="#efe8d6" strokeWidth="1.2" />
      <Device m={m} cls={cls} cx={32} cy={11} s={0.9} />
    </svg>
  );
}

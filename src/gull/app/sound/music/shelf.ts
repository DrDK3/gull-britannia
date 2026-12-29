/**
 * The score's shelf (agent overture): fetches the pieces' files, hands out their parts decoded, and lets them go.
 *
 * - Nothing is fetched until it is asked for (`want`), and nothing at all where the browser asks for data to be spared.
 * - A file is read as it comes in, and a part can be decoded as soon as its own bytes are there: a file's first section
 *   is heard while the rest of the suite is still on its way.
 * - Opus first; if the browser cannot decode the first part of it, MP3 from then on, for everything.
 * - A part's sound is kept only from a few seconds before it is played until it has been. On a small machine (`lean`) it
 *   is kept at 32 kHz.
 */
import { findMark, type Clip, type ClipPart, type Format, type Piece, type ScoreManifest } from './manifest';

/** A part ready to be played: its sound, and where in it the mark is (s). */
export interface Ready {
  buffer: AudioBuffer;
  mark: number;
}

export interface ShelfHost {
  /** Where the score's files are (a URL ending in a slash). */
  base: string;
  decode: (bytes: ArrayBuffer) => Promise<AudioBuffer>;
  fetch?: typeof fetch;
  /** The format to begin with. */
  format?: Format;
}

interface Tape {
  bytes: Uint8Array;
  have: number;
  done: boolean;
  failed?: boolean;
}

/** The rate a small machine keeps the score's sound at (Hz). */
export const LEAN_RATE = 32000;
/** Seconds before a file that would not come is asked for again; how often. */
const AGAIN_S = 12;
const TRIES = 3;

/** Whether this is a machine to spare: a telephone, or one that says it has 4 GB or less. */
export function isLean(): boolean {
  if (typeof navigator === 'undefined') return false;
  const n = navigator as { deviceMemory?: number; userAgentData?: { mobile?: boolean } };
  if (n.deviceMemory !== undefined && n.deviceMemory <= 4) return true;
  if (n.userAgentData?.mobile) return true;
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse) and (hover: none)').matches;
}

/** Whether the player has asked the browser to spare their data: the score is then not fetched. */
export const savesData = (): boolean => !!(typeof navigator !== 'undefined' && (navigator as { connection?: { saveData?: boolean } }).connection?.saveData);

/** The format to begin with: MP3 where the browser says outright that it cannot read Ogg Opus. */
export function likelyFormat(): Format {
  if (typeof Audio === 'undefined') return 'opus';
  try {
    return new Audio().canPlayType('audio/ogg; codecs="opus"') === '' ? 'mp3' : 'opus';
  } catch {
    return 'opus';
  }
}

/** How a context decodes: at its own rate, or at LEAN_RATE on a small machine. */
export function decoderFor(ctx: BaseAudioContext, lean: boolean): (bytes: ArrayBuffer) => Promise<AudioBuffer> {
  const at: BaseAudioContext = lean && typeof OfflineAudioContext !== 'undefined' && ctx.sampleRate > LEAN_RATE ? new OfflineAudioContext(2, 1, LEAN_RATE) : ctx;
  return (bytes) => at.decodeAudioData(bytes);
}

export class Shelf {
  manifest?: ScoreManifest;
  format: Format;
  /** Bytes of coded and of decoded sound held, and the most of the second there has been. */
  coded = 0;
  held = 0;
  peak = 0;
  /** The longest the main thread was kept by a part come back from the decoder (ms). */
  longestMs = 0;
  private readonly host: ShelfHost;
  private readonly tapes = new Map<string, Tape>();
  private readonly ready = new Map<string, Ready | 'coming' | 'bad'>();
  private asked = new Set<string>();
  private began?: Promise<void>;
  private shut = false;
  private tries = 0;

  constructor(host: ShelfHost) {
    this.host = host;
    this.format = host.format ?? 'opus';
  }

  private get get(): typeof fetch {
    return this.host.fetch ?? fetch.bind(globalThis);
  }

  /** Have a piece brought (the manifest first, once). */
  want(piece: string): void {
    if (this.shut || this.asked.has(piece)) return;
    this.asked.add(piece);
    void this.begin().then(() => this.bring(piece));
  }

  private begin(): Promise<void> {
    this.began ??= (async () => {
      try {
        const r = await this.get(`${this.host.base}score.json`);
        if (r.ok) this.manifest = (await r.json()) as ScoreManifest;
      } catch {
        // Not there now: asked for again below.
      }
      if (!this.manifest && !this.shut && ++this.tries < TRIES) {
        await new Promise((done) => setTimeout(done, AGAIN_S * 1000));
        this.began = undefined;
        await this.begin();
      }
    })();
    return this.began;
  }

  private async bring(piece: string, nth = 1): Promise<void> {
    const m = this.manifest;
    const file = m?.pieces[piece]?.files[this.format];
    if (!m || !file || this.shut || (this.tapes.has(file) && !this.tapes.get(file)!.failed)) return;
    const tape: Tape = { bytes: new Uint8Array(m.files[file]!.bytes), have: 0, done: false };
    this.tapes.set(file, tape);
    this.coded += tape.bytes.length;
    try {
      const r = await this.get(this.host.base + file);
      if (!r.ok) throw new Error(`${r.status}`);
      const take = (b: Uint8Array) => {
        if (tape.have + b.length > tape.bytes.length) throw new Error('longer than the manifest says');
        tape.bytes.set(b, tape.have);
        tape.have += b.length;
      };
      if (r.body?.getReader) {
        const reader = r.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done || this.shut) break;
          take(value);
        }
      } else take(new Uint8Array(await r.arrayBuffer()));
      if (!this.shut && tape.have !== tape.bytes.length) throw new Error('shorter than the manifest says');
      tape.done = true;
    } catch {
      tape.failed = true;
      this.coded -= tape.bytes.length;
      if (nth < TRIES && !this.shut) setTimeout(() => void this.bring(piece, nth + 1), AGAIN_S * 1000 * nth);
    }
  }

  /** Let a piece's file go (its music is not for this file of the game). */
  drop(piece: string): void {
    this.asked.delete(piece);
    for (const f of Object.values(this.manifest?.pieces[piece]?.files ?? {})) {
      const t = this.tapes.get(f);
      if (!t || (!t.done && !t.failed)) continue;
      if (!t.failed) this.coded -= t.bytes.length;
      this.tapes.delete(f);
    }
  }

  piece(name: string): Piece | undefined {
    return this.manifest?.pieces[name];
  }

  clip(piece: string, clip: string): Clip | undefined {
    return this.piece(piece)?.clips[clip];
  }

  /** Whether a part's own bytes have come. */
  has(piece: string, part: ClipPart): boolean {
    const f = this.piece(piece)?.files[this.format];
    const t = f ? this.tapes.get(f) : undefined;
    const [o, n] = part[this.format];
    return !!t && !t.failed && t.have >= o + n;
  }

  /** Whether the whole of a clip has come. */
  hasClip(piece: string, clip: string): boolean {
    const c = this.clip(piece, clip);
    return !!c && this.has(piece, c.parts.at(-1)!) && this.has(piece, c.parts[0]!);
  }

  /** A part, decoded; undefined until it is, and this has it seen to. */
  part(piece: string, clip: string, i: number): Ready | undefined {
    const key = `${piece}/${clip}/${i}`;
    const r = this.ready.get(key);
    if (r && typeof r === 'object') return r;
    if (r) return undefined;
    const p = this.clip(piece, clip)?.parts[i];
    if (!p || !this.has(piece, p)) return undefined;
    const [o, n] = p[this.format];
    const as = this.format;
    const bytes = this.tapes.get(this.piece(piece)!.files[as])!.bytes.slice(o, o + n).buffer;
    this.ready.set(key, 'coming');
    this.host.decode(bytes).then(
      (buffer) => {
        if (this.shut || as !== this.format || this.ready.get(key) !== 'coming') return;
        const t0 = performance.now();
        const at = findMark(buffer.getChannelData(0), buffer.sampleRate, this.manifest!.mark);
        this.longestMs = Math.max(this.longestMs, performance.now() - t0);
        this.ready.set(key, { buffer, mark: at });
        this.held += buffer.length * buffer.numberOfChannels * 4;
        this.peak = Math.max(this.peak, this.held);
      },
      () => {
        if (this.shut || as !== this.format) return;
        // It cannot be read. In Opus: this browser does not know it, and everything is fetched again as MP3.
        this.ready.set(key, 'bad');
        if (as !== 'opus') return;
        this.format = 'mp3';
        this.ready.clear();
        this.tapes.clear();
        this.coded = this.held = 0;
        for (const x of this.asked) void this.bring(x);
      },
    );
    return undefined;
  }

  /** A part has been played: its sound is let go. */
  free(piece: string, clip: string, i: number): void {
    const key = `${piece}/${clip}/${i}`;
    const r = this.ready.get(key);
    if (r && typeof r === 'object') this.held -= r.buffer.length * r.buffer.numberOfChannels * 4;
    this.ready.delete(key);
  }

  dispose(): void {
    this.shut = true;
    this.ready.clear();
    this.tapes.clear();
    this.coded = this.held = 0;
  }
}

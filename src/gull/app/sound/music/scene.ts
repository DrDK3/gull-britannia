/**
 * The bands that stand in the scene (agent overture, from the live player of agents maestro and score67): File 2's
 * parade, the balalaikas on the bandstand and the wirelesses. They are played live, bar by bar, from written notes
 * (cues.ts) rendered in a worker (renderer.ts), because they are people and things in the town and not the score:
 * a parade falters, a band is further on in its tune each time the gull comes back to it. The score's own music is
 * recorded (player.ts), and gives way to these.
 */
import { barSeconds, type Cue } from './arrange';
import { cueByName } from './catalogue';
import { TAKES } from './cues';
import { makeRenderer, type BarJob, type Renderer } from './renderer';
import { PACK_BYTES } from './recorded';
import { folkPlace, radioPlace } from '../score';
import type { MusicHost } from './player';

/**
 * (the lead, O-43, O-82) The folk ensemble's level beside the bandstand against the cue's own samples, with the music's
 * volume at full: at the default volumes about -23 LUFS at the output, over the park's ambience and under a jet. The cue
 * is plucked strings, whose peaks stand 20 dB over its level: `FOLK_KNEE` is a soft knee on the band's own stream, before
 * its gain, which folds them in (`kneeCurve`): 6 dB off the peaks and a fifth of one off the loudness.
 */
export const FOLK_DB = 13;
export const FOLK_KNEE = 0.14;
const FOLK_CAPTION_NEAR = 0.3;
export const FOLK_CAPTION = 'A balalaika band, getting faster';
/** The music's volume as the settings ship it (../../settings.ts): the band's presence is counted against it. */
const DEFAULT_MUSIC_VOL = 0.6;
/** File 2's band: its level against its cue's samples, beside it (dB, of the music's volume at full): the suite's own loudness and a little over. */
export const PARADE_DB = 8.5;
/** A caption for the same sound is not repeated within this many seconds. */
const CAPTION_GAP = 8;

/**
 * (agent score67) A wireless in the scene: its level beside it against the cues' own samples, how near it must be for
 * its caption, the band its small loudspeaker passes (Hz), what is said of each number, and how often at most (s).
 */
export const RADIO_DB = 6;
const RADIO_CAPTION_NEAR = 0.35;
export const RADIO_SPEAKER = [340, 3100] as const;
export const RADIO_CAPTIONS: Record<string, string> = {
  radio_beat: 'A wireless: a beat group, approved in error',
  radio_polka: 'A wireless: “Tractors of the Dart Valley”, by request of the garrison',
  radio_late: 'A wireless: an organ, for those at sea',
};
const RADIO_CAPTION_GAP = 90;
/** Seconds ahead a bar is asked for. */
const AHEAD_S = 2.6;
/** (the lead) A bar that comes back late plays from where the clock is in it, eased in over this (s), if at least this much of it is left (s). */
const LATE_EASE_S = 0.03;
const LATE_LEAST_S = 0.4;
/** Below this a bar's ringing tail is not kept (about −90 dB). */
const TAIL_FLOOR = 3e-5;

const gainOf = (db: number): number => Math.pow(10, db / 20);

/**
 * (the lead, O-82) A soft knee as a wave shaper's curve over -1 to 1: itself up to `knee`, and above it bent over so
 * that nothing comes out over twice the knee. Odd, and its slope is 1 at the knee, so there is no corner to hear.
 */
export function kneeCurve(knee: number, n = 4097): Float32Array<ArrayBuffer> {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (2 * i) / (n - 1) - 1;
    const a = Math.abs(x);
    out[i] = Math.sign(x) * (a <= knee ? a : knee + knee * Math.tanh((a - knee) / knee));
  }
  return out;
}

/** A bar's two channels as an AudioBuffer, its silent tail cut off. */
function toBuffer(ctx: BaseAudioContext, left: Float32Array, right: Float32Array): AudioBuffer {
  let n = left.length;
  while (n > 1 && Math.abs(left[n - 1]!) < TAIL_FLOOR && Math.abs(right[n - 1]!) < TAIL_FLOOR) n--;
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  buf.copyToChannel(left.subarray(0, n) as Float32Array<ArrayBuffer>, 0);
  buf.copyToChannel(right.subarray(0, n) as Float32Array<ArrayBuffer>, 1);
  return buf;
}

/** A cue being played, bar by bar, on a time line. */
interface Stream {
  key: string;
  cue: Cue;
  out: GainNode;
  /** Where its buffers go in, if not straight to `out` (the folk ensemble's knee). */
  in?: AudioNode;
  /** The next bar to ask for, and when it begins (context time). */
  bar: number;
  at: number;
  /** The bar at which it stops (exclusive). */
  end?: number;
  /** A filter for a bar (File 2's band in a falter). */
  filter?: (bar: number) => string | undefined;
  inFlight: number;
  sources: Set<AudioBufferSourceNode>;
  /** Set when its last bar has been asked for: the time it ends. */
  endsAt?: number;
  stopped?: boolean;
  /** Ended of itself: its gain is taken apart when its last buffer has rung out. */
  retired?: boolean;
  /** (soundstage) It comes from its place in the world, not from everywhere. */
  placed?: boolean;
}

export class SceneBands {
  /** Called with a caption's text; unset, no captions. */
  onCaption?: (text: string) => void;
  /** Whether nothing of them may be heard now (paused, or the music turned off). */
  hushed: () => boolean = () => false;
  /** Nodes alive, bytes held, the longest slice on the main thread and the longest bar (ms), bars late, recordings in. */
  live = 0;
  bytes = 0;
  peakBytes = 0;
  longestSliceMs = 0;
  longestBarMs = 0;
  late = 0;
  recorded = false;
  private host?: MusicHost;
  private renderer?: Renderer;
  private asked = false;
  private band?: Stream;
  private folk?: Stream;
  private radio?: Stream;
  /** File 2's band: how near it is, and the bars [from, to) of its stream in a falter. */
  private bandNear?: number;
  private falter: [number, number] = [-1, -1];
  private folkNear = 0;
  private radioNear = 0;
  private radioPan = 0;
  private radioNodes?: { head: BiquadFilterNode; all: AudioNode[]; pan: StereoPannerNode; placed?: boolean };
  private readonly captioned = new Map<string, number>();
  private readonly share: number;

  constructor(share: number) {
    this.share = share;
  }

  attach(host: MusicHost): void {
    this.host = host;
  }

  /** The worker is raised, and the recorded notes sent for, when a band is first to be heard. */
  private raise(): Renderer {
    if (!this.renderer) {
      this.renderer = makeRenderer(this.host!.ctx.sampleRate);
      const packs = this.host!.packs;
      if (packs && !this.asked) {
        this.asked = true;
        void this.renderer.bring(packs).then((ok) => (this.recorded = ok));
      }
    }
    return this.renderer;
  }

  private get now(): number {
    return this.host?.ctx.currentTime ?? 0;
  }

  private caption(key: string, text: string, gap: number): void {
    if (!this.onCaption || this.now - (this.captioned.get(key) ?? -1e9) < gap) return;
    this.captioned.set(key, this.now);
    this.onCaption(text);
  }

  // ------------------------------------------------------------------ what is there

  /** (agent parade2) File 2's band: how near the listener is, 0 (far: the brass at less than half) to 1; undefined, not in the scene. */
  setParade(near: number | undefined): void {
    this.bandNear = near === undefined ? undefined : Math.max(0, Math.min(1, near));
  }

  /** (the lead, O-43) The garrison's folk ensemble on the bandstand: 0 (out of earshot, or no band) to 1 (at the bandstand). */
  setFolk(near: number): void {
    const was = this.folkNear;
    this.folkNear = Math.max(0, Math.min(1, near));
    if (was < FOLK_CAPTION_NEAR && this.folkNear >= FOLK_CAPTION_NEAR) this.caption('folk', FOLK_CAPTION, CAPTION_GAP);
  }

  /** (agent score67) The nearest wireless: 0 (out of earshot) to 1 (beside it), and which side it is on (-1 to 1). */
  setWireless(near: number, pan = 0): void {
    this.radioNear = Math.max(0, Math.min(1, near));
    this.radioPan = Math.max(-1, Math.min(1, pan));
  }

  /** How present the folk band is in what is heard, 0 to 1 (its nearness squared, by the music's volume against its default). */
  folkPresent(volume: number): number {
    if (!this.folk || this.hushed()) return 0;
    return this.folkNear * this.folkNear * Math.min(1, volume / DEFAULT_MUSIC_VOL);
  }

  /** Whether File 2's band has the floor. */
  get parading(): boolean {
    return this.bandNear !== undefined;
  }

  /** How near the nearest of the others is, 0 to 1, for the score to give way to. */
  get nearest(): { folk: number; radio: number } {
    return { folk: this.folkNear, radio: this.radioNear };
  }

  /** The band stops for two bars from the next bar line, all but the bass drum (the 'band_falter' sound, m2.ts). */
  bandFalter(): void {
    const s = this.band;
    // The next bar not yet asked for is the first that can be changed.
    if (s) this.falter = [s.bar, s.bar + 2];
  }

  /** (soundstage) Whether anything is being played from a place now. */
  playsAt(key: 'bandstand' | 'parade' | 'wireless'): boolean {
    return !!(key === 'bandstand' ? this.folk : key === 'parade' ? this.band : this.radio);
  }

  // ------------------------------------------------------------------ the clock

  /** `parade`: File 2's band plays, and from when (context time). */
  schedule(now: number, parade: boolean, from: number): void {
    if (!this.host) return;
    this.scheduleParade(now, parade, from);
    this.scheduleFolk(now);
    this.scheduleRadio(now);
  }

  private scheduleParade(now: number, on: boolean, from: number): void {
    if (!on) {
      if (this.band) {
        this.stopStream(this.band, 0.5);
        this.band = undefined;
      }
      return;
    }
    if (!this.band) {
      this.band = this.stream('m2', Math.max(from, now + 0.4));
      if (!this.band) return;
      this.band.filter = (bar) => (bar >= this.falter[0] && bar < this.falter[1] ? 'falter' : undefined);
    }
    this.toStand(this.band, 'parade');
    this.band.out.gain.setTargetAtTime((gainOf(PARADE_DB) * (0.42 + 0.58 * (this.bandNear ?? 1))) / this.share, now, 0.15);
    this.feed(this.band);
  }

  /** The folk ensemble: heard by nearness, on its own clock, silent when out of earshot, paused or muted. */
  private scheduleFolk(now: number): void {
    if (!(this.folkNear > 0 && !this.hushed())) {
      if (this.folk) {
        this.stopStream(this.folk, 0.6);
        this.folk = undefined;
      }
      return;
    }
    if (!this.folk) {
      // Coming into earshot: where the performance has got to by the clock (its next bar line).
      const at = folkPlace(now + 0.4);
      this.folk = this.stream('folk', now + 0.4 + at.wait);
      if (!this.folk) return;
      this.folk.bar = at.bar;
      // (the lead, O-82) Its plucks' peaks are folded in before its gain, so that the band can be as loud as a band.
      const knee = this.host!.ctx.createWaveShaper();
      knee.curve = kneeCurve(FOLK_KNEE);
      knee.oversample = '2x';
      knee.connect(this.folk.out);
      this.folk.in = knee;
    }
    this.toStand(this.folk, 'bandstand');
    this.folk.out.gain.setTargetAtTime((gainOf(FOLK_DB) * this.folkNear * this.folkNear) / this.share, now, 0.15);
    this.feed(this.folk);
  }

  /** The wireless: heard by nearness, on its own programme, through its own small loudspeaker. */
  private scheduleRadio(now: number): void {
    if (!(this.radioNear > 0 && !this.hushed())) {
      if (this.radio) {
        this.stopStream(this.radio, 0.5);
        this.radio = undefined;
        this.dropSpeaker(0.7);
      }
      return;
    }
    if (this.radio?.endsAt !== undefined && now > this.radio.endsAt) this.radio = this.retire(this.radio);
    if (!this.radio) {
      const at = radioPlace(now + 0.4);
      const k = at.round % TAKES;
      this.radio = this.stream(k ? `${at.name}#${k}` : at.name, now + 0.4 + at.wait);
      if (!this.radio) return;
      this.radio.bar = at.bar;
      this.radio.out.disconnect();
      this.radio.out.connect(this.speaker());
    }
    const name = this.radio.key.split('#')[0]!;
    // Said as the number is heard, not in the gap before it.
    if (this.radioNear >= RADIO_CAPTION_NEAR && RADIO_CAPTIONS[name] && this.radio.sources.size) this.caption(name, RADIO_CAPTIONS[name]!, RADIO_CAPTION_GAP);
    this.radio.out.gain.setTargetAtTime((gainOf(RADIO_DB) * this.radioNear * this.radioNear) / this.share, now, 0.15);
    if (this.radioNodes) {
      // (soundstage) From where the set is, by the stage's rules; to a side only where nobody has said where that is (the board).
      const stand = this.radioNodes.placed ? undefined : this.host!.stand?.('wireless');
      if (stand) {
        this.radioNodes.pan.disconnect();
        this.radioNodes.pan.connect(stand);
        this.radioNodes.placed = true;
      }
      this.radioNodes.pan.pan.setTargetAtTime(this.radioNodes.placed ? 0 : this.radioPan * 0.8, now, 0.1);
    }
    this.feed(this.radio);
  }

  /** The set's loudspeaker: no bass, no top, a bump where the box rings, and where it stands. */
  private speaker(): AudioNode {
    if (this.radioNodes) return this.radioNodes.head;
    const { ctx, bus } = this.host!;
    const f = (type: BiquadFilterType, hz: number, q: number, gain = 0) => {
      const n = ctx.createBiquadFilter();
      n.type = type;
      n.frequency.value = hz;
      n.Q.value = q;
      n.gain.value = gain;
      return n;
    };
    const head = f('highpass', RADIO_SPEAKER[0], 0.8);
    const box = f('peaking', 900, 1.1, 5);
    const top = f('lowpass', RADIO_SPEAKER[1], 0.7);
    const pan = ctx.createStereoPanner();
    head.connect(box).connect(top).connect(pan).connect(bus);
    const all = [head, box, top, pan];
    this.live += all.length;
    this.radioNodes = { head, all, pan };
    return head;
  }

  /** Take the loudspeaker apart once what is in it has gone. */
  private dropSpeaker(after: number): void {
    const n = this.radioNodes;
    if (!n) return;
    this.radioNodes = undefined;
    setTimeout(() => {
      for (const x of n.all) x.disconnect();
      this.live -= n.all.length;
    }, after * 1000 + 300);
  }

  // ------------------------------------------------------------------ streams

  private stream(name: string, at: number): Stream | undefined {
    const cue = cueByName(name);
    if (!cue) return undefined;
    this.raise();
    const out = this.host!.ctx.createGain();
    out.gain.value = 0;
    out.connect(this.host!.bus);
    this.live++;
    return { key: name, cue, out, bar: 0, at, inFlight: 0, sources: new Set() };
  }

  /** (soundstage) Music in the world comes from its place, from the moment the place is known (audio.ts placeMusic). */
  private toStand(s: Stream, key: 'bandstand' | 'parade'): void {
    if (s.placed) return;
    const stand = this.host?.stand?.(key);
    if (!stand) return;
    s.out.disconnect();
    s.out.connect(stand);
    s.placed = true;
  }

  /** Ask for the bars of the next few seconds, and start each when it comes back. */
  private feed(s: Stream): void {
    const r = this.renderer;
    if (!r || s.stopped) return;
    const now = this.now;
    // After the tab was hidden (timers throttled) a stream is far behind: start again from now, not with a burst.
    if (s.at < now - 0.25 && s.endsAt === undefined) {
      const skip = Math.ceil((now - s.at) / barSeconds(s.cue, s.bar));
      for (let k = 0; k < skip; k++) s.at += barSeconds(s.cue, s.bar++);
    }
    while (s.at - now < AHEAD_S && s.inFlight < 3) {
      const last = s.end ?? (s.cue.loop ? Infinity : s.cue.bars);
      if (s.bar >= last) {
        s.endsAt ??= s.at;
        return;
      }
      const bar = s.bar;
      const at = s.at;
      s.bar++;
      s.at += barSeconds(s.cue, s.cue.loop ? bar % s.cue.bars : bar);
      if (this.hushed()) continue;
      const job: BarJob = { name: s.key, bar, rung: 0, filter: s.filter?.(bar) };
      s.inFlight++;
      void r.render(job).then((res) => {
        s.inFlight--;
        this.longestBarMs = Math.max(this.longestBarMs, res.ms);
        const h = this.host;
        if (!h || s.stopped) return;
        // (the lead) A bar that comes back after its bar line is played from where the clock now is in it, eased in, so a
        // hitch costs the bar's first notes and not the bar; only one that would have nothing left to play is dropped.
        let from = 0;
        if (at < h.ctx.currentTime + 0.005) {
          this.late++;
          from = h.ctx.currentTime + 0.02 - at;
          const left = res.left.length / h.ctx.sampleRate - from;
          if (left < LATE_LEAST_S) return;
          const i0 = Math.floor(from * h.ctx.sampleRate);
          const n = Math.floor(LATE_EASE_S * h.ctx.sampleRate);
          for (const c of [res.left, res.right]) for (let i = 0; i < n && i0 + i < c.length; i++) c[i0 + i] = c[i0 + i]! * (i / n);
        }
        const t0 = performance.now();
        const buf = toBuffer(h.ctx, res.left, res.right);
        this.longestSliceMs = Math.max(this.longestSliceMs, performance.now() - t0, r.longestSliceMs);
        this.startBuffer(buf, at + from, s, from);
      });
    }
  }

  private startBuffer(buf: AudioBuffer, at: number, s: Stream, from: number): void {
    const src = this.host!.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(s.in ?? s.out);
    const bytes = buf.length * buf.numberOfChannels * 4;
    this.live++;
    this.bytes += bytes;
    this.peakBytes = Math.max(this.peakBytes, this.bytes);
    s.sources.add(src);
    src.onended = () => {
      src.disconnect();
      s.sources.delete(src);
      this.live--;
      this.bytes -= bytes;
      if (s.retired && !s.stopped && !s.sources.size && !s.inFlight) {
        s.stopped = true;
        this.releaseLater(s.out, this.now);
      }
    };
    src.start(at, from);
  }

  /** A stream that ended of itself: its gain goes when its last buffer has rung out. */
  private retire(s: Stream): undefined {
    s.retired = true;
    if (!s.sources.size && !s.inFlight) this.releaseLater(s.out, this.now);
    return undefined;
  }

  private releaseLater(n: GainNode, until: number): void {
    setTimeout(
      () => {
        n.disconnect();
        this.live--;
      },
      Math.max(0, until - this.now) * 1000 + 250,
    );
  }

  /** Stop a stream: fade it over `fade` seconds and stop its buffers. */
  private stopStream(s: Stream, fade: number): void {
    if (s.stopped) return;
    s.stopped = true;
    const now = this.now;
    s.out.gain.cancelScheduledValues(now);
    s.out.gain.setTargetAtTime(0, now, fade / 4);
    for (const src of s.sources) {
      try {
        src.stop(now + fade);
      } catch {
        // already stopped
      }
    }
    this.releaseLater(s.out, now + fade + 0.1);
    const head = s.in;
    if (head) setTimeout(() => head.disconnect(), (fade + 0.1) * 1000 + 250);
  }

  /** What is sounding, and the memory held, for the player's stats. */
  playing(): string[] {
    return (
      [
        ['band', this.band],
        ['bandstand', this.folk],
        ['wireless', this.radio],
      ] as const
    )
      .filter(([, s]) => s && !s.stopped)
      .map(([k, s]) => `${k} ${s!.key} bar ${s!.bar}`);
  }

  heldBytes(): number {
    return this.bytes + (this.renderer?.cacheBytes() ?? 0) + (this.recorded ? PACK_BYTES : 0);
  }

  dispose(): void {
    this.renderer?.dispose();
  }
}

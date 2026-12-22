// The film's soundtrack, rendered offline from the game's own synthesiser, score and recipes (src/gull/app/sound/).
//
//   node node_modules/.bin/vite --port 4395 --strictPort      (the dev server: it serves the sound's modules as they are)
//   node tools/promo/sound.cjs http://127.0.0.1:4395/ <cues.json> <out.wav>
//
// Nothing is recorded and nothing is brought in: every note is the game's score (music/, by its own mix) and every effect a recipe the
// game plays (recipes.ts), through the game's own master chain. The cue sheet says when:
//   { seconds, music: [{ track, at, bars, fromBar?, tension?, gain?, fadeIn?, fadeOut? }],
//     beds:  [{ name, from, to, gain, tone?, fade?, pan? }],
//     shots: [{ name, at, gain?, rate?, pan? }] }
// Times are seconds from the film's start; a bar is the cue's own (its tempo, metre and slowing at the end).
// (agent maestro) The film was cut to the old score at ff86827: a track named here is now the new score's cue of that
// name, and 'tension' is the file's trouble figure at that rung.
// The page is the sound board's (?soundboard), which loads none of the town. Never beside another browser.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [url, cueFile, outFile] = process.argv.slice(2);
if (!url || !cueFile || !outFile) {
  console.error('usage: node tools/promo/sound.cjs <dev server url> <cues.json> <out.wav>');
  process.exit(2);
}
const RATE = 48000;

async function render(cue) {
  const { Synth, masterChain, seeded } = await import('/src/gull/app/sound/synth.ts');
  const { RECIPES, LOOPS } = await import('/src/gull/app/sound/recipes.ts');
  const { cueByName } = await import('/src/gull/app/sound/music/catalogue.ts');
  const { NoteCache, renderCue } = await import('/src/gull/app/sound/music/mix.ts');
  const { SCORE_TRIM_DB } = await import('/src/gull/app/sound/music/player.ts');
  const notes = new NoteCache(cue.rate, 256 << 20);
  const R = cue.rate;
  const ctx = new OfflineAudioContext(2, Math.ceil(cue.seconds * R), R);
  const synth = new Synth(ctx, seeded(1967));
  const master = masterChain(ctx);
  const missing = [];
  const panned = (pan) => {
    if (!pan) return master;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    p.connect(master);
    return p;
  };
  for (const m of cue.music || []) {
    const bus = ctx.createGain();
    const g = 0.5 * Math.pow(10, SCORE_TRIM_DB / 20) * (m.gain ?? 1); // the game's music bus at full volume is 0.5
    const c = cueByName(m.tension ? `tension:${m.track}` : m.track);
    if (!c) {
      missing.push(m.track);
      continue;
    }
    const st = renderCue(c, notes, { from: m.fromBar ?? 0, count: m.bars, rung: m.tension ?? 0 });
    const end = m.at + st.seconds;
    bus.gain.setValueAtTime(m.fadeIn ? 0.0001 : g, Math.max(0, m.at - 0.01));
    if (m.fadeIn) bus.gain.linearRampToValueAtTime(g, m.at + m.fadeIn);
    if (m.fadeOut) {
      bus.gain.setValueAtTime(g, end - m.fadeOut);
      bus.gain.linearRampToValueAtTime(0.0001, end);
    }
    bus.connect(master);
    const buf = ctx.createBuffer(2, st.left.length, R);
    buf.copyToChannel(st.left, 0);
    buf.copyToChannel(st.right, 1);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(bus);
    src.start(m.at);
  }
  const rand = seeded(67);
  for (const b of cue.beds || []) {
    const r = LOOPS[b.name];
    if (!r) {
      missing.push(b.name);
      continue;
    }
    const h = synth.loop(b.name, panned(b.pan), b.from);
    const fade = b.fade ?? 0.6;
    h.level.gain.setValueAtTime(0, b.from);
    h.level.gain.linearRampToValueAtTime(b.gain, b.from + fade);
    h.setTone(b.tone ?? 0.5, b.from);
    for (const k of b.keys || []) {
      // [time, gain, tone?]: the bed swells and falls as its source comes and goes
      h.level.gain.linearRampToValueAtTime(k[1], k[0]);
      if (k[2] !== undefined) h.setTone(k[2], k[0]);
    }
    for (const e of r.events ?? []) {
      const rec = RECIPES[e.name];
      if (!rec) continue;
      for (let t = b.from + e.every[0] * rand(); t < b.to - rec.len; t += e.every[0] + rand() * (e.every[1] - e.every[0])) synth.play(rec, h.input, t, 1, Math.pow(10, e.gainDb / 20));
    }
    h.stop(b.to - 0.4);
  }
  for (const s of cue.shots || []) {
    const rec = RECIPES[s.name];
    if (!rec) {
      missing.push(s.name);
      continue;
    }
    synth.play(rec, panned(s.pan), s.at, s.rate ?? 1, s.gain ?? 1);
  }
  const buf = await ctx.startRendering();
  const L = buf.getChannelData(0);
  const Rr = buf.getChannelData(1);
  let peak = 0;
  let sum = 0;
  const pcm = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) {
    const a = Math.max(-1, Math.min(1, L[i]));
    const b = Math.max(-1, Math.min(1, Rr[i]));
    peak = Math.max(peak, Math.abs(a), Math.abs(b));
    sum += a * a + b * b;
    pcm[2 * i] = Math.round(a * 32767);
    pcm[2 * i + 1] = Math.round(b * 32767);
  }
  // Loudness by the second (dBFS RMS), to check the mix without ears.
  const perSecond = [];
  for (let s = 0; s * R < L.length; s++) {
    let q = 0;
    const to = Math.min(L.length, (s + 1) * R);
    for (let i = s * R; i < to; i++) q += L[i] * L[i] + Rr[i] * Rr[i];
    const rms = Math.sqrt(q / (2 * (to - s * R)));
    perSecond.push(rms > 0 ? +(20 * Math.log10(rms)).toFixed(1) : -120);
  }
  const bytes = new Uint8Array(pcm.buffer);
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return { b64: btoa(bin), peakDb: 20 * Math.log10(peak || 1e-9), rmsDb: 10 * Math.log10(sum / (2 * L.length) || 1e-12), perSecond, missing, nodes: synth.peakAlive };
}

(async () => {
  const cue = { rate: RATE, ...JSON.parse(fs.readFileSync(path.resolve(cueFile), 'utf8')) };
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    if (!exe) throw e;
    browser = await chromium.launch({ args: ['--headless=new'], executablePath: exe });
  }
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(url + '?soundboard');
  await page.waitForFunction(() => !!window.__sound, null, { timeout: 120000 });
  const r = await page.evaluate(render, cue);
  await browser.close();
  const pcm = Buffer.from(r.b64, 'base64');
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + pcm.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 4, 28);
  head.writeUInt16LE(4, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(outFile, Buffer.concat([head, pcm]));
  console.log(JSON.stringify({ out: outFile, seconds: cue.seconds, peakDb: +r.peakDb.toFixed(2), rmsDb: +r.rmsDb.toFixed(2), nodes: r.nodes, missing: r.missing }));
  console.log('dBFS by the second:', r.perSecond.join(' '));
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});

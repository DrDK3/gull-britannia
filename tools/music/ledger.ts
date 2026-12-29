/**
 * Write docs/sound/ledger.md from the ledger in code (src/gull/app/sound/ledger.ts).
 *   npx tsx tools/music/ledger.ts          writes the page
 * tests/gull/audioLedger.test.ts fails when the page is not what this would write.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EFFECT_ROWS, INSTRUMENT_ROWS, LICENCES, PIECES, ROOM_ROWS, SHIPPED, SOURCES } from '../../src/gull/app/sound/ledger';

const row = (...c: string[]) => `| ${c.join(' | ')} |`;
const table = (head: string[], rows: string[][]) => [row(...head), row(...head.map(() => '---')), ...rows.map((r) => row(...r))].join('\n');

export function page(): string {
  const count = <T>(xs: readonly T[], f: (x: T) => boolean) => xs.filter(f).length;
  const cut = count(INSTRUMENT_ROWS, (i) => !!i.file);
  return `# The ledger of the game's audio

Written from \`src/gull/app/sound/ledger.ts\` by \`npx tsx tools/music/ledger.ts\`; do not edit it by hand. \`tests/gull/audioLedger.test.ts\` holds it to the code and to the files: every cue, instrument, family of effects, hall and shipped sound file has one line, and each file is the one whose SHA-256 is given.

**In short.** ${PIECES.length} compositions, all written for this game (${count(PIECES, (x) => x.was === 'new')} new in the score of 1967, ${count(PIECES, (x) => x.was === 'reworked')} reworked in it, ${count(PIECES, (x) => x.was === 'kept')} kept), none an old tune or an arrangement of one. ${INSTRUMENT_ROWS.length} instruments: ${INSTRUMENT_ROWS.length - cut} modelled in code, ${cut} played from recorded notes in ${count(SHIPPED, (s) => !!s.source && s.file.startsWith('public/music/'))} files, all of them CC0 1.0. ${EFFECT_ROWS.length} families of effects and ${ROOM_ROWS.length} halls, modelled in code; a few of the interface's and the orders' have a recording for a layer, CC0 1.0 as well (\`src/gull/app/sound/fx/recorded.ts\`). Nothing in the game's audio is under a share-alike or a non-commercial licence, and nothing is owed a fee.

## The music

Licence of every line: ${LICENCES.own}, but where another is given. The date is the day it was written; a piece reworked was first written on the day given and has changed since.

${table(['Name in the code', 'Title', 'Origin', 'Written', 'In the score of 1967', 'Licence'], PIECES.map((x) => [`\`${x.id}\``, x.title, x.old ?? 'original, written for this game', x.date, x.was, LICENCES[x.licence]]))}

## The recordings

${table(['Set', 'By', 'Published at', 'State', 'Licence', 'Its text, as published'], SOURCES.map((s) => [s.title, s.by, s.from, s.at, LICENCES[s.licence], `\`${s.text}\``]))}

The original files each note was cut from, by name and SHA-256, are in \`docs/sound/notes-origins.json\`.

## The sound files that go out with the game

${table(['File', 'What', 'From', 'Licence', 'SHA-256'], SHIPPED.map((s) => [`\`${s.file}\``, s.what, s.source ? SOURCES.find((x) => x.id === s.source)!.title : 'the game itself', LICENCES[s.licence], `\`${s.sha256}\``]))}

## The instruments

A model is made by the program from nothing: no recording. An instrument played from recorded notes has a model to stand in until they have come.

${table(['Name in the code', 'Instrument', 'Origin', 'Made in'], INSTRUMENT_ROWS.map((i) => [`\`${i.name}\``, i.what, i.file ? `recorded: \`${i.file}\`` : 'model', `\`${i.code}\``]))}

## The effects and the halls

All made by the program, but for the layers cut from \`public/sound/keys.wav\` and \`paper.wav\` (above). Licence: ${LICENCES.own}.

${table(['Family', 'What', 'Made in'], [...EFFECT_ROWS.map((e) => [e.id, e.what, `\`${e.code}\``]), ...ROOM_ROWS.map((r) => [`hall: ${r.id}`, r.what, `\`${r.code}\``])])}
`;
}

if (process.argv[1] && /ledger\.ts$/.test(process.argv[1])) {
  const out = join(process.cwd(), 'docs/sound/ledger.md');
  writeFileSync(out, page());
  console.log(`written ${out}`);
}

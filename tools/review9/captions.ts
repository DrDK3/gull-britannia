// Lists every sound without a caption, and every caption that several sounds share: npx tsx tools/review9/captions.ts
import { RECIPES } from '../../src/gull/app/sound/recipes';
const none: string[] = [];
const by = new Map<string, string[]>();
for (const [n, r] of Object.entries(RECIPES)) {
  if (!r.caption) none.push(`${n} (${r.group}${(r as { loop?: boolean }).loop ? ', loop' : ''})`);
  else by.set(r.caption, [...(by.get(r.caption) ?? []), n]);
}
console.log(Object.keys(RECIPES).length, 'sounds;', none.length, 'with no caption:\n ', none.join('; '));
console.log('captions:');
for (const [c, n] of by) console.log(`  "${c}": ${n.join(', ')}`);

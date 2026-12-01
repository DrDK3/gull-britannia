import { it } from 'vitest';
import { fresh, review, theSamovar } from './m4pilot';

it('dev', () => {
  const f = fresh();
  const ok = theSamovar(f) && review(f);
  console.log(ok, f.p.results?.total, f.p.results?.grade, f.p.results?.approach?.id, '\n' + f.p.log.join('\n'));
}, 120000);

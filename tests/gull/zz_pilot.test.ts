import { it } from 'vitest';
import { fresh, inWithTheStores } from './m4pilot';

it('dev', () => {
  const f = fresh();
  const ok = inWithTheStores(f);
  console.log(ok, '\n' + f.p.log.join('\n'));
}, 120000);

/**
 * (badges, O-114) The field book: every creature of the river, a page a habitat, and a page of badges. What the operative
 * has seen is drawn in ink with its note, where it was first seen and how often since; what is still to be seen is an
 * outline and, unless it is rare, where to look. Reached from the title, from the pause sheet (a page of its notebook)
 * and from the end of a file. Its pages turn by two buttons, so the keyboard, the trackpad and the pad all have them.
 *
 * And the two smaller views: a sighting's plate in play (SightingPlate) and the end sheet's line (RunBook).
 */
import { useLayoutEffect, useRef, useState } from 'react';
import type { GameState } from '../app/game';
import { badgeCount, badges, enteredCount, entryOf, isBadge, membersOf, nameOf, onPage, PAGES, SELF, SELF_NOTE, setById, SETS, type FieldBook as Book, type Found, type PageId } from '../game/fieldbook';
import { SPECIES, speciesOf, type Species } from '../game/wildlife';
import { RareBadge, SetBadge, SpeciesFigure } from './BookArt';
import { Sheet } from './EndOfFile';
import { placeName } from './MedalCase';

type BookPage = PageId | 'badges';
const LEAVES: readonly { id: BookPage; title: string }[] = [...PAGES, { id: 'badges', title: 'Badges' }];
const A_KIND: Record<Species['kind'], string> = { bird: 'a bird', mammal: 'an animal', fish: 'a fish', other: 'a small thing' };

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

function SpeciesItem({ s, book }: { s: Species; book: Book }) {
  const e = entryOf(book, s.id);
  const rare = s.rarity === 'rare';
  return (
    <li className={`gb-species ${e ? '' : 'gb-species-open'}`} data-species={s.id} data-seen={e ? 'yes' : 'no'}>
      <SpeciesFigure s={s} seen={!!e} />
      <div className="gb-species-text">
        <h4 className="gb-species-name">{e || !rare ? s.name : 'Unconfirmed.'}</h4>
        {s.id === SELF ? (
          <>
            <p>{SELF_NOTE}</p>
            <p className="gb-fine">On file from the start.{e && e.n > 0 ? ` Colleagues seen ${times(e.n)}.` : ''}</p>
          </>
        ) : e ? (
          <>
            <p>{s.note}</p>
            <p className="gb-fine">
              First seen: {placeName(e.first)}
              {e.at ? `, ${e.at}` : ''}. {e.n > 0 ? `Seen again ${times(e.n)}.` : 'Not seen since.'}
            </p>
          </>
        ) : rare ? (
          <p className="gb-sr">The outline of {A_KIND[s.kind]}. Not yet seen.</p>
        ) : (
          <p>
            <span className="gb-sr">Not yet seen. </span>
            {s.haunt}.
          </p>
        )}
      </div>
    </li>
  );
}

function BadgesPage({ book }: { book: Book }) {
  return (
    <>
      <h4 className="gb-h">Rare finds</h4>
      <ul className="gb-book-list gb-badges">
        {badges().map((s) => {
          const e = entryOf(book, s.id);
          return (
            <li key={s.id} className={`gb-species ${e ? '' : 'gb-species-open'}`} data-badge={s.id} data-held={e ? 'yes' : 'no'}>
              <RareBadge s={s} held={!!e} />
              <div className="gb-species-text">
                <h5 className="gb-species-name">{e ? s.name : 'Unconfirmed.'}</h5>
                {e ? (
                  <p className="gb-fine">
                    <span className="gb-sr">Badge held. </span>Earned: {placeName(e.first)}
                    {e.at ? `, ${e.at}` : ''}.
                  </p>
                ) : (
                  <p className="gb-sr">Badge not yet earned.</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <h4 className="gb-h">Lists completed</h4>
      <ul className="gb-book-list gb-badges">
        {SETS.map((set) => {
          const on = membersOf(set);
          const n = on.filter((s) => entryOf(book, s.id)).length;
          const op = book.sets[set.id];
          return (
            <li key={set.id} className={`gb-species ${op ? '' : 'gb-species-open'}`} data-badge={`set-${set.id}`} data-held={op ? 'yes' : 'no'}>
              <SetBadge set={set} held={!!op} />
              <div className="gb-species-text">
                <h5 className="gb-species-name">{set.name}</h5>
                <p>{set.what}</p>
                <p className="gb-fine">
                  <span className="gb-sr">{op ? 'Badge held. ' : 'Badge not yet earned. '}</span>
                  {n} of {on.length} entered.{op ? ` Earned: ${placeName(op)}.` : ''}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Turn({ at, setAt, first }: { at: number; setAt: (i: number) => void; first?: boolean }) {
  const n = LEAVES.length;
  const to = (d: number) => (at + d + n) % n;
  return (
    <>
      <button onClick={() => setAt(to(-1))} data-page-back>
        <span className="gb-sr">Previous page: </span>← {LEAVES[to(-1)]!.title}
      </button>
      <button className={first ? 'gb-primary' : ''} data-autofocus={first ? true : undefined} onClick={() => setAt(to(1))} data-page-on>
        <span className="gb-sr">Next page: </span>
        {LEAVES[to(1)]!.title} →
      </button>
    </>
  );
}

/** One page of the book under its cover. `turning`: with the buttons that turn it (the pause sheet; a sheet of its own has them at its foot). */
export function FieldBookBody({ book, turning = false, at: given }: { book: Book; turning?: boolean; at?: number }) {
  const [own, setOwn] = useState(0);
  const at = given ?? own;
  const leaf = LEAVES[at]!;
  const list = leaf.id === 'badges' ? [] : onPage(leaf.id);
  const ref = useRef<HTMLDivElement>(null);
  // A page is read from its top.
  useLayoutEffect(() => {
    const body = ref.current?.closest('.gb-sheet-body');
    if (body) body.scrollTop = 0;
  }, [at]);
  return (
    <div className="gb-book" ref={ref} data-book-page={leaf.id} data-entered={enteredCount(book)}>
      <div className="gb-stamp">Section G · Observations</div>
      <h2>The field book</h2>
      <p className="gb-medal-count">
        <b>{enteredCount(book)}</b> of {SPECIES.length} entered · <b>{badgeCount(book)}</b> of {badges().length + SETS.length} badges
      </p>
      {at === 0 && <p className="gb-fine">To enter a creature, look at it. The small ones want you closer. The Committee does not count garrison.</p>}
      {turning && (
        <div className="gb-book-turn">
          <Turn at={at} setAt={setOwn} />
        </div>
      )}
      <section aria-labelledby="gb-book-leaf">
        <div className="gb-book-head" aria-live="polite">
          <h3 className="gb-h" id="gb-book-leaf">
            {leaf.title}
          </h3>
          <span className="gb-fine">
            Page {at + 1} of {LEAVES.length}
            {leaf.id !== 'badges' && ` · ${list.filter((s) => entryOf(book, s.id)).length} of ${list.length} entered`}
          </span>
        </div>
        {leaf.id === 'badges' ? (
          <BadgesPage book={book} />
        ) : (
          <ul className="gb-book-list">
            {list.map((s) => (
              <SpeciesItem key={s.id} s={s} book={book} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** The book as a sheet of its own (from the title and the end of a file). */
export function FieldBookSheet({ st, onClose }: { st: GameState; onClose: () => void }) {
  const [at, setAt] = useState(0);
  return (
    <Sheet
      label="The field book"
      className="gb-dossier gb-form7g gb-book-sheet"
      onClose={onClose}
      body={<FieldBookBody book={st.book} at={at} />}
      foot={
        <>
          <Turn at={at} setAt={setAt} first />
          <button onClick={onClose}>Close the book</button>
        </>
      }
    />
  );
}

/** A badge, by what earned it. */
function FoundBadge({ f, size, named }: { f: Found; size: number; named?: boolean }) {
  const s = f.kind === 'species' ? speciesOf(f.id) : undefined;
  const set = f.kind === 'set' ? setById(f.id) : undefined;
  return s ? <RareBadge s={s} held size={size} named={!!named} /> : set ? <SetBadge set={set} held size={size} named={!!named} /> : null;
}

/** "Grey heron", "Grey heron and Shag", "Pigeon and 3 others". */
function several(found: readonly Found[]): string {
  const [a, b] = found;
  return found.length === 1 ? nameOf(a!) : found.length === 2 ? `${nameOf(a!)} and ${nameOf(b!)}` : `${nameOf(a!)} and ${found.length - 1} others`;
}

const heading = (found: readonly Found[]) => (found[0]!.kind === 'set' ? 'List completed' : isBadge(found[0]!) ? 'Rare find' : found.length > 1 ? 'First sightings' : 'First sighting');
const plateText = (found: readonly Found[]) => (found[0]!.kind === 'set' ? nameOf(found[0]!) : `Entered: ${several(found)}`);

/** What a screen reader hears of the plate. */
export const sightingSaid = (found: readonly Found[]): string => `${heading(found)}. ${plateText(found)}.${isBadge(found[0]!) ? ' A badge is awarded.' : ''}`;

/** A sighting in play, on a plate where an award would be: "First sighting", "Entered: Grey heron"; its badge, if it is rare. */
export function SightingPlate({ found }: { found: Found[] }) {
  const f = found[0]!;
  const s = f.kind === 'species' ? speciesOf(f.id) : undefined;
  return (
    <div className="gb-plate gb-ruled gb-sighting" key={f.id} data-hud="sighting" data-found={found.map((x) => x.id).join(' ')}>
      {isBadge(f) ? <FoundBadge f={f} size={60} /> : s ? <PlateFigure s={s} /> : null}
      <span className="gb-medal-toast-text">
        <span className="gb-label">{heading(found)}</span>
        <b>{plateText(found)}</b>
      </span>
    </div>
  );
}
/** On the dark plate the figure sits on a slip of the book's own paper. */
function PlateFigure({ s }: { s: Species }) {
  return (
    <span className="gb-sighting-slip">
      <SpeciesFigure s={s} seen size={46} />
    </span>
  );
}

/** The end sheet's line: what this run entered, with any badge earned. */
export function RunBook({ run, onOpen }: { run: { fresh: Found[]; seen: string[] }; onOpen: () => void }) {
  const kinds = run.fresh.filter((f) => f.kind === 'species');
  const sewn = run.fresh.filter(isBadge);
  return (
    <section className="gb-run-book" data-run-book={kinds.length}>
      <h3 className="gb-h">The field book</h3>
      <p>
        <b>Entered this file:</b> {kinds.length ? `${kinds.map(nameOf).join(', ')}.` : run.seen.length ? 'nothing new.' : 'nothing. The operative was looking at the garrison.'}
      </p>
      {sewn.length > 0 && (
        <>
          <p>
            <b>{sewn.length > 1 ? 'Badges' : 'Badge'} earned:</b> {sewn.map(nameOf).join('; ')}.
          </p>
          <div className="gb-run-badges">
            {sewn.map((f) => (
              <FoundBadge key={`${f.kind}-${f.id}`} f={f} size={84} named />
            ))}
          </div>
        </>
      )}
      <button onClick={onOpen} data-open-book>
        Open the field book
      </button>
    </section>
  );
}

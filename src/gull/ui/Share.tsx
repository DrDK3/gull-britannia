/**
 * The way out: "Copy result" (a line of text for the clipboard) and "Save card" (a 1200×630 picture in the style of the
 * forms), on the review; "Save the whole file" on Form 7G. What happened is said in a status line beside them.
 */
import { useState } from 'react';
import { track } from '../app/analytics';
import { FEEDBACK_URL } from '../app/config';
import { saveCard, type CardSubject } from './cardCanvas';

/** "Send feedback", where the owner has given somewhere to send it (config.ts); otherwise nothing at all. */
export function FeedbackLink({ where, className = 'gb-fine gb-feedback' }: { where: string; className?: string }) {
  if (!FEEDBACK_URL) return null;
  return (
    <p className={className}>
      <a href={FEEDBACK_URL} target="_blank" rel="noreferrer" data-feedback onClick={() => track('feedback-opened', { file: where })}>
        Send feedback
      </a>{' '}
      (opens in a new tab). Section G reads everything. Eventually.
    </p>
  );
}

type Said = { kind: 'ok' | 'fail'; text: string; fallback?: string };

export function ShareRow({ text, card, fileName, saveLabel = 'Save card', onShared }: { text?: string; card: () => CardSubject; fileName: string; saveLabel?: string; onShared?: (what: 'copied' | 'card') => void }) {
  const [said, setSaid] = useState<Said | undefined>();
  const [busy, setBusy] = useState(false);
  const copy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setSaid({ kind: 'ok', text: 'Copied to the clipboard.' });
      onShared?.('copied');
    } catch {
      setSaid({ kind: 'fail', text: 'The browser would not copy it. Here it is, to copy by hand:', fallback: text });
    }
  };
  const save = async () => {
    setBusy(true);
    try {
      const done = await saveCard(card(), fileName);
      if (window.__gull) window.__gull.lastCard = { ...done, name: fileName };
      setSaid({ kind: 'ok', text: `Saved as ${fileName}.` });
      onShared?.('card');
    } catch (e) {
      setSaid({ kind: 'fail', text: `The card could not be saved: ${(e as Error).message}` });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="gb-share">
      <div className="gb-share-row">
        {text && (
          <button type="button" onClick={() => void copy()}>
            Copy result
          </button>
        )}
        <button type="button" onClick={() => void save()} disabled={busy} data-save-card>
          {saveLabel}
        </button>
      </div>
      <p className="gb-share-said" role="status" aria-live="polite">
        {said?.text ?? ''}
      </p>
      {said?.fallback && <p className="gb-share-text">{said.fallback}</p>}
    </div>
  );
}

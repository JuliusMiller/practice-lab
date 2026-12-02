import { useEffect, useState } from 'react';
import { cleanSeed, randomSeed } from '../lib/seed.ts';

interface SeedBarProps {
  seed: string;
  onChange: (seed: string) => void;
}

/**
 * Shows the seed and lets you type one, draw a new one or copy a link that reproduces it.
 * Mount it with key={seed} so the text box resets when the seed changes.
 */
export function SeedBar({ seed, onChange }: SeedBarProps) {
  const [draft, setDraft] = useState(seed);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (message === '') return;
    const id = window.setTimeout(() => setMessage(''), 2500);
    return () => window.clearTimeout(id);
  }, [message]);

  const typed = cleanSeed(draft);

  function apply() {
    if (typed !== '' && typed !== seed) onChange(typed);
    else setDraft(seed);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage('Link copied');
    } catch {
      setMessage('Copy failed: copy the address bar instead');
    }
  }

  return (
    <form
      className="seed"
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      title="The same seed always gives the same tasks. Share the link to give someone your sets.">
      <label htmlFor="seed-input">Seed</label>
      <input
        id="seed-input"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        spellCheck={false}
        autoComplete="off"
        maxLength={32}
        aria-describedby="seed-help"
      />
      {typed !== '' && typed !== seed && <button type="submit">Use seed</button>}
      <button type="button" onClick={() => onChange(randomSeed())}>
        New seed
      </button>
      <button type="button" onClick={copyLink}>
        Copy link
      </button>
      <span className="msg" role="status">
        {message}
      </span>
      <span id="seed-help" className="sr-only">
        The same seed always gives the same tasks in the odd one out, rule grids and grid memory modules.
      </span>
    </form>
  );
}

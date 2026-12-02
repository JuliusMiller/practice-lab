/** Seeds live in the address bar (?seed=…), so a link reproduces the same tasks. */

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'; // no 0/o or 1/l, easy to read aloud
const MAX_LENGTH = 32;

export function randomSeed(length = 6): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Trims a user-typed seed to letters, digits, dash and underscore. Returns '' if nothing is left. */
export function cleanSeed(input: string): string {
  return input
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, MAX_LENGTH);
}

export function readSeedFromUrl(): string | null {
  const raw = new URLSearchParams(window.location.search).get('seed');
  const seed = raw === null ? '' : cleanSeed(raw);
  return seed === '' ? null : seed;
}

/** Puts the seed into the address bar without reloading, keeping the #module part. */
export function writeSeedToUrl(seed: string): void {
  const url = new URL(window.location.href);
  if (url.searchParams.get('seed') === seed) return;
  url.searchParams.set('seed', seed);
  window.history.replaceState(window.history.state, '', url);
}

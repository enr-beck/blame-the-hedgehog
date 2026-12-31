/* What the browser remembers. All games on GitHub Pages share one storage, so every key has a prefix. */
const PREFIX = 'blame-the-hedgehog.';

/* Whoever reads something has to check it: it may come from an older version. */
export function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null');
  } catch {
    return null;
  }
}

/* Without storage, for example in a private window, the game goes on and simply forgets. */
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {}
}

/* The same only for this tab. It survives a reload, and two tabs can play as two people. */
export function loadTab(key: string): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(PREFIX + key) ?? 'null');
  } catch {
    return null;
  }
}
export function saveTab(key: string, value: unknown) {
  try {
    sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {}
}

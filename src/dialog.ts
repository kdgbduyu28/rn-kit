// Focus and keys for dialogs drawn in the page itself. Plain DOM code behind useDialogFocus
// in a11y.ts; not an entry point of the package.

type Layer = { root: HTMLElement; onEscape: () => void };

/** Open dialogs, innermost last. Only the innermost visible one answers keys. */
const layers: Layer[] = [];

const STOPS = 'button, a[href], input, select, textarea, summary, [contenteditable="true"], [tabindex]';

// Bits of Node.compareDocumentPosition.
const PRECEDING = 2;
const FOLLOWING = 4;

const visible = (el: Element) => el.getClientRects().length > 0;

function onKey(e: KeyboardEvent): void {
  if (e.key !== 'Escape' && e.key !== 'Tab') return;
  // An input method is using the key, for example to drop a half-typed word. Safari only says so with 229.
  if (e.isComposing || e.keyCode === 229) return;
  // A dialog left open on a screen that is now hidden must not react.
  const top = [...layers].reverse().find((l) => visible(l.root));
  if (!top) return;
  const { root } = top;
  const at = document.activeElement;
  // React Native's own Modal, opened over this dialog, has its own Tab and Escape handling.
  const modal = at?.closest('[aria-modal="true"]');
  if (modal && !modal.contains(root) && !layers.some((l) => l.root === modal)) return;

  if (e.key === 'Escape') {
    e.preventDefault();
    // Holding the key down must not close a whole pile of dialogs.
    if (!e.repeat) top.onEscape();
    return;
  }

  const stops = [...root.querySelectorAll<HTMLElement>(STOPS)].filter((el) => el.tabIndex >= 0 && !el.hasAttribute('disabled') && visible(el));
  const side = e.shiftKey ? PRECEDING : FOLLOWING;
  // The browser can move on by itself while there is another stop on that side.
  if (at && root.contains(at) && stops.some((el) => at.compareDocumentPosition(el) & side)) return;
  e.preventDefault();
  (stops[e.shiftKey ? stops.length - 1 : 0] ?? root).focus();
}

/** The element, unless focusing it would do nothing. */
const usable = (el: HTMLElement | null | undefined) => (el && el !== document.body && el.isConnected ? el : null);

/**
 * Start keeping focus in `root`; the returned function stops and gives focus back.
 * `opener` had focus before the dialog was drawn, `fallback` finds a place if it is gone.
 */
export function openDialog(root: HTMLElement, opener: HTMLElement | null, onEscape: () => void, fallback: () => HTMLElement | null): () => void {
  const layer: Layer = { root, onEscape };
  // When both open at once React reports the inner dialog first, so look for ones inside this one.
  const inner = layers.findIndex((l) => root.contains(l.root));
  layers.splice(inner < 0 ? layers.length : inner, 0, layer);
  // Capture phase: react-native-web's TextInput stops keydown events from reaching the document.
  if (layers.length === 1) document.addEventListener('keydown', onKey, true);

  const now = document.activeElement as HTMLElement | null;
  const inside = root.contains(now);
  // The opener is already gone when this dialog replaced another one, which gave focus back just now.
  const from = usable(opener) ?? (inside ? null : usable(now));
  // Leave it alone if an autoFocus field took it.
  if (!inside) root.focus({ preventScroll: true });

  return () => {
    layers.splice(layers.indexOf(layer), 1);
    if (!layers.length) document.removeEventListener('keydown', onKey, true);
    const at = document.activeElement;
    // Something outside has focus already, such as a field on the next screen.
    if (at && at !== document.body && !root.contains(at)) return;
    (usable(from) ?? usable(fallback()))?.focus({ preventScroll: true });
  };
}

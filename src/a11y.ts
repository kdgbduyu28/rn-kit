import { useEffect, useRef, useState, type RefObject } from 'react';
import { Platform, type View } from 'react-native';
import { openDialog } from './dialog';

// react-native-web ignores accessibilityState, accessibilityValue and accessibilityHint, so
// state is given as aria-* props. React Native understands those too, except where noted.

/** Props for a title (Text). Level 1 names the screen, 2 a section or dialog. Phones have no levels. */
export function heading(level: 1 | 2 | 3 | 4 | 5 | 6 = 2) {
  return { accessibilityRole: 'header' as const, 'aria-level': level };
}

/** Props for a bar (View) that shows how far along something is, from 0 to 1. */
export function progress(label: string, value: number) {
  return {
    // Without this a plain View is skipped by VoiceOver and TalkBack. The web ignores it.
    accessible: true,
    accessibilityRole: 'progressbar' as const,
    accessibilityLabel: label,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    // `|| 0` is for 0 / 0, an empty total.
    'aria-valuenow': Math.round(Math.max(0, Math.min(1, value || 0)) * 100),
  };
}

type WebKeyEvent = { key: string; repeat: boolean; target: unknown; currentTarget: { click(): void }; preventDefault(): void };

// react-native-web's Pressable answers Space only for buttons; radios and checkboxes need it too.
function onKeyDown(e: WebKeyEvent): void {
  // Keys typed in something inside the option are not for the option.
  if (e.key !== ' ' || e.target !== e.currentTarget) return;
  e.preventDefault();
  // Holding Space must not flip a checkbox back and forth.
  if (!e.repeat) e.currentTarget.click();
}

/** Props for a Pressable that is one of several options: `radio` for pick-one, `checkbox` for any number. */
export function choice(kind: 'radio' | 'checkbox', on: boolean) {
  // React Native's types have no onKeyDown on Pressable, hence `object`.
  return { accessibilityRole: kind, 'aria-checked': on, ...((Platform.OS === 'web' ? { onKeyDown } : {}) as object) };
}

/** Props for a button (Pressable) that stays on or off, such as a filter chip. */
export function toggle(on: boolean) {
  // A web button takes aria-pressed, which phones don't know; aria-selected is not allowed on one.
  return { accessibilityRole: 'button' as const, ...((Platform.OS === 'web' ? { 'aria-pressed': on } : { 'aria-selected': on }) as object) };
}

/**
 * Props for text that is read out when it changes; `urgent` interrupts. Keep it mounted and
 * change its text: screen readers skip text that arrives together with its region.
 * Web and Android. iOS has no live regions, so call AccessibilityInfo.announceForAccessibility there.
 */
export function live(urgent = false) {
  return {
    role: urgent ? ('alert' as const) : ('status' as const),
    'aria-live': urgent ? ('assertive' as const) : ('polite' as const),
  };
}

/** Style for text that only screen readers should get. */
export const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden' } as const;

/**
 * Props for the outermost View of a dialog drawn in the screen itself; use with `useDialogFocus`.
 * `onEscape` here is VoiceOver's two-finger scrub, which closes things as Escape does.
 */
export function dialog(label: string, onEscape?: () => void) {
  return {
    role: 'dialog' as const,
    accessibilityLabel: label,
    'aria-modal': true,
    // React Native's View does not turn aria-modal into this itself.
    accessibilityViewIsModal: true,
    onAccessibilityEscape: onEscape,
    // So the dialog itself can take focus when it opens.
    tabIndex: -1 as const,
  };
}

const element = (ref?: RefObject<View | null>) => (ref?.current ?? null) as unknown as HTMLElement | null;

const focused = () => (Platform.OS === 'web' && typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null);

/**
 * Keyboard behavior on the web of a dialog drawn in the screen itself. Focus moves in when it
 * opens (an autoFocus field keeps it), Tab stays inside, and focus goes back when it closes.
 * With several open, only the innermost answers. Does nothing on phones.
 *
 * Call it in a component that is mounted only while the dialog is open. React Native's Modal
 * does all this already, so don't use it there.
 *
 * Escape only calls `onEscape`, also while someone is typing in a field. Whether to close, ask
 * first or do nothing is up to you: don't throw away what they typed.
 *
 * `returnTo` gets the focus if the control that opened the dialog is gone by then.
 */
export function useDialogFocus(ref: RefObject<View | null>, onEscape: () => void, returnTo?: RefObject<View | null>): void {
  // Read while rendering: by the time effects run, an autoFocus field inside has the focus.
  const [opener] = useState(focused);
  const latest = useRef({ onEscape, returnTo });
  useEffect(() => {
    latest.current = { onEscape, returnTo };
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = element(ref);
    if (!root) return;
    return openDialog(root, opener, () => latest.current.onEscape(), () => element(latest.current.returnTo));
  }, [ref, opener]);
}

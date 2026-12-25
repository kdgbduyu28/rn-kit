import type { RefObject } from 'react';
import type { View } from 'react-native';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const os = { OS: 'web' };
vi.mock('react-native', () => ({ Platform: os }));

// One render at a time is all the hook needs; `effects` run when the test says so.
let effects: (() => void | (() => void))[] = [];
vi.mock('react', () => ({
  useState: <T,>(init: () => T) => [init()],
  useRef: <T,>(current: T) => ({ current }),
  useEffect: (fn: () => void) => effects.push(fn),
}));

const stop = vi.fn();
const openDialog = vi.fn((..._: unknown[]) => stop);
vi.mock('./dialog', () => ({ openDialog }));

const { choice, dialog, heading, live, progress, toggle, useDialogFocus } = await import('./a11y');

beforeEach(() => {
  os.OS = 'web';
  effects = [];
  openDialog.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

test('heading', () => {
  expect(heading()).toEqual({ accessibilityRole: 'header', 'aria-level': 2 });
  expect(heading(1)['aria-level']).toBe(1);
});

test('progress is a whole percent, kept in range', () => {
  expect(progress('Goal', 0.456)).toEqual({
    accessible: true,
    accessibilityRole: 'progressbar',
    accessibilityLabel: 'Goal',
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': 46,
  });
  const now = (value: number) => progress('', value)['aria-valuenow'];
  expect([now(-1), now(1.5), now(0 / 0), now(1 / 0)]).toEqual([0, 100, 0, 100]);
});

type Keys = { onKeyDown(e: object): void };

function press(key: string, more: object = {}) {
  const option = { click: vi.fn() };
  const e = { key, repeat: false, target: option, currentTarget: option, preventDefault: vi.fn(), ...more };
  (choice('checkbox', false) as unknown as Keys).onKeyDown(e);
  return { clicks: option.click.mock.calls.length, taken: e.preventDefault.mock.calls.length > 0 };
}

test('choice gives its state, and answers Space on the web', () => {
  expect(choice('radio', true)).toMatchObject({ accessibilityRole: 'radio', 'aria-checked': true });
  expect(press(' ')).toEqual({ clicks: 1, taken: true });
  expect(press('Enter')).toEqual({ clicks: 0, taken: false });
});

test('choice ignores a held key and keys from something inside it', () => {
  expect(press(' ', { repeat: true })).toEqual({ clicks: 0, taken: true });
  expect(press(' ', { target: {} })).toEqual({ clicks: 0, taken: false });
});

test('choice has no key handler on phones', () => {
  os.OS = 'android';
  expect(choice('checkbox', false)).toEqual({ accessibilityRole: 'checkbox', 'aria-checked': false });
});

test('toggle is pressed on the web and selected on phones', () => {
  expect(toggle(true)).toEqual({ accessibilityRole: 'button', 'aria-pressed': true });
  os.OS = 'ios';
  expect(toggle(false)).toEqual({ accessibilityRole: 'button', 'aria-selected': false });
});

test('live', () => {
  expect(live()).toEqual({ role: 'status', 'aria-live': 'polite' });
  expect(live(true)).toEqual({ role: 'alert', 'aria-live': 'assertive' });
});

test('dialog is modal on the web and on iOS', () => {
  const close = () => {};
  expect(dialog('Cart', close)).toEqual({
    role: 'dialog',
    accessibilityLabel: 'Cart',
    'aria-modal': true,
    accessibilityViewIsModal: true,
    onAccessibilityEscape: close,
    tabIndex: -1,
  });
});

const ref = (el: object) => ({ current: el }) as unknown as RefObject<View | null>;

test('useDialogFocus passes on the opener and the way back, and cleans up', () => {
  const [root, opener, list] = [{}, {}, {}];
  vi.stubGlobal('document', { activeElement: opener });
  const onEscape = vi.fn();
  useDialogFocus(ref(root), onEscape, ref(list));
  // An autoFocus field takes the focus before effects run.
  vi.stubGlobal('document', { activeElement: {} });
  const cleanup = effects.map((run) => run()).pop();
  const [gotRoot, gotOpener, escape, fallback] = openDialog.mock.calls[0] as [object, object, () => void, () => object];
  expect(gotRoot).toBe(root);
  expect(gotOpener).toBe(opener);
  expect(fallback()).toBe(list);
  expect(onEscape).not.toHaveBeenCalled();
  escape();
  expect(onEscape).toHaveBeenCalledTimes(1);
  expect(cleanup).toBe(stop);
});

test('useDialogFocus does nothing on phones', () => {
  os.OS = 'ios';
  useDialogFocus(ref({}), () => {});
  effects.forEach((run) => run());
  expect(openDialog).not.toHaveBeenCalled();
});

import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { openDialog } from './dialog';

// Just enough of a page for openDialog, so the package needs no DOM library.
class El {
  children: El[] = [];
  parent: El | null = null;
  shown = true;
  constructor(
    public tag: string,
    public attrs: Record<string, string> = {},
    ...children: El[]
  ) {
    this.append(...children);
  }
  get tabIndex(): number {
    return 'tabindex' in this.attrs ? Number(this.attrs.tabindex) : ['button', 'a', 'input', 'select', 'textarea'].includes(this.tag) ? 0 : -1;
  }
  append(...els: El[]) {
    for (const el of els) {
      el.parent = this;
      this.children.push(el);
    }
  }
  remove() {
    if (this.contains(page.activeElement)) page.activeElement = page.body;
    this.parent?.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  }
  all(): El[] {
    return this.children.flatMap((c) => [c, ...c.all()]);
  }
  contains(el: El | null): boolean {
    return !!el && (el === this || this.contains(el.parent));
  }
  get isConnected(): boolean {
    return page.body.contains(this);
  }
  matches(selector: string): boolean {
    return selector.split(', ').some((one) => {
      const [, tag, attr, value] = /^([\w-]*)(?:\[([\w-]+)(?:="(.*)")?\])?$/.exec(one)!;
      return (!tag || tag === this.tag) && (!attr || (attr in this.attrs && (value === undefined || this.attrs[attr] === value)));
    });
  }
  closest(selector: string): El | null {
    return this.matches(selector) ? this : (this.parent?.closest(selector) ?? null);
  }
  querySelectorAll(selector: string): El[] {
    return this.all().filter((el) => el.matches(selector));
  }
  hasAttribute(name: string): boolean {
    return name in this.attrs;
  }
  getClientRects(): unknown[] {
    let el: El | null = this;
    while (el) {
      if (!el.shown) return [];
      el = el.parent;
    }
    return [{}];
  }
  compareDocumentPosition(el: El): number {
    if (el === this) return 0;
    const order = [page.body, ...page.body.all()];
    return order.indexOf(el) < order.indexOf(this) ? 2 : 4;
  }
  focus() {
    if (this.isConnected) page.activeElement = this;
  }
}

type Listener = (e: unknown) => void;
let page: { body: El; activeElement: El | null; listeners: Listener[]; addEventListener: unknown; removeEventListener: unknown };
let opened: (() => void)[] = [];

beforeEach(() => {
  const body = new El('body');
  const listeners: Listener[] = [];
  page = {
    body,
    activeElement: body,
    listeners,
    // Only the capture phase gets past react-native-web's TextInput, so nothing else counts.
    addEventListener: (type: string, fn: Listener, capture?: boolean) => {
      if (type === 'keydown' && capture) listeners.push(fn);
    },
    removeEventListener: (type: string, fn: Listener, capture?: boolean) => {
      if (type === 'keydown' && capture) listeners.splice(listeners.indexOf(fn), 1);
    },
  };
  vi.stubGlobal('document', page);
});

afterEach(() => {
  opened.reverse().forEach((close) => close());
  opened = [];
  expect(page.listeners).toEqual([]);
  vi.unstubAllGlobals();
});

const button = (attrs?: Record<string, string>) => new El('button', attrs);
const box = (...children: El[]) => new El('div', { tabindex: '-1', 'aria-modal': 'true' }, ...children);

/** Opens a dialog as the hook does. The result closes it: gone from the page first, then cleaned up. */
function open(root: El, { opener = page.activeElement, onEscape = () => {}, fallback = null }: { opener?: El | null; onEscape?: () => void; fallback?: El | null } = {}) {
  const html = (el: El | null) => el as unknown as HTMLElement | null;
  if (!root.isConnected) page.body.append(root);
  const stop = openDialog(html(root)!, html(opener), onEscape, () => html(fallback));
  opened.push(stop);
  return () => {
    opened.splice(opened.indexOf(stop), 1);
    root.remove();
    stop();
  };
}

/** Sends a key; true if the dialog took it over from the browser. */
function press(key: string, more: Record<string, unknown> = {}): boolean {
  let taken = false;
  const e = { key, shiftKey: false, repeat: false, isComposing: false, keyCode: 0, ...more, preventDefault: () => (taken = true) };
  [...page.listeners].forEach((fn) => fn(e));
  return taken;
}

test('focus moves in and goes back to the opener', () => {
  const opener = button();
  page.body.append(opener);
  opener.focus();
  const root = box(button());
  const close = open(root);
  expect(page.activeElement).toBe(root);
  close();
  expect(page.activeElement).toBe(opener);
});

test('an autoFocus field keeps the focus, and the opener still gets it back', () => {
  const opener = button();
  const field = new El('input');
  const root = box(button(), field);
  page.body.append(opener, root);
  field.focus();
  const close = open(root, { opener });
  expect(page.activeElement).toBe(field);
  close();
  expect(page.activeElement).toBe(opener);
});

test('focus goes to the fallback when the opener is gone', () => {
  const opener = button();
  const list = button();
  page.body.append(opener, list);
  opener.focus();
  const close = open(box(), { fallback: list });
  opener.remove();
  close();
  expect(page.activeElement).toBe(list);
});

test('focus that already moved on is left alone', () => {
  const opener = button();
  const next = new El('input');
  page.body.append(opener, next);
  opener.focus();
  const close = open(box());
  next.focus();
  close();
  expect(page.activeElement).toBe(next);
});

test('a dialog that replaces another gives focus back to the first opener', () => {
  const opener = button();
  page.body.append(opener);
  opener.focus();
  const inFirst = button();
  const closeFirst = open(box(inFirst));
  inFirst.focus();
  closeFirst();
  const closeSecond = open(box(), { opener: inFirst });
  closeSecond();
  expect(page.activeElement).toBe(opener);
});

test('Tab goes round inside and is left to the browser in between', () => {
  const [a, b, c] = [button(), new El('select'), button()];
  const root = box(a, b, c);
  open(root);
  expect(press('Tab')).toBe(false);
  expect(press('Tab', { shiftKey: true })).toBe(true);
  expect(page.activeElement).toBe(c);
  expect(press('Tab')).toBe(true);
  expect(page.activeElement).toBe(a);
  b.focus();
  expect(press('Tab')).toBe(false);
  expect(press('Tab', { shiftKey: true })).toBe(false);
});

test('Tab skips what cannot be focused, and counts from text between stops', () => {
  const [a, b, off, hidden] = [button(), button(), button({ disabled: '' }), button()];
  hidden.shown = false;
  const note = new El('div', { tabindex: '-1' });
  open(box(a, b, note, off, hidden));
  note.focus();
  expect(press('Tab')).toBe(true);
  expect(page.activeElement).toBe(a);
});

test('Tab brings focus back from outside, and stays put with nothing to focus', () => {
  const outside = button();
  page.body.append(outside);
  const root = box();
  open(root);
  outside.focus();
  expect(press('Tab')).toBe(true);
  expect(page.activeElement).toBe(root);
});

test('Escape tells the caller and closes nothing itself', () => {
  const onEscape = vi.fn();
  const field = new El('input');
  const root = box(field);
  open(root, { onEscape });
  field.focus();
  expect(press('Escape')).toBe(true);
  expect(onEscape).toHaveBeenCalledTimes(1);
  expect(page.activeElement).toBe(field);
  press('Escape', { repeat: true });
  expect(onEscape).toHaveBeenCalledTimes(1);
});

test('keys used by an input method are left alone', () => {
  const onEscape = vi.fn();
  open(box(), { onEscape });
  expect(press('Escape', { isComposing: true })).toBe(false);
  expect(press('Escape', { keyCode: 229 })).toBe(false);
  expect(onEscape).not.toHaveBeenCalled();
});

test('only the innermost dialog answers, then the one under it', () => {
  const [outer, inner] = [vi.fn(), vi.fn()];
  const more = button();
  open(box(more), { onEscape: outer });
  more.focus();
  const stop = button();
  const close = open(box(stop), { onEscape: inner });
  press('Escape');
  expect([outer.mock.calls.length, inner.mock.calls.length]).toEqual([0, 1]);
  // Even when a click put focus back in the outer one.
  more.focus();
  press('Tab');
  expect(page.activeElement).toBe(stop);
  close();
  expect(page.activeElement).toBe(more);
  press('Escape');
  expect(outer).toHaveBeenCalledTimes(1);
});

test('dialogs that open together: the inner one is reported first', () => {
  const [outer, inner] = [vi.fn(), vi.fn()];
  const innerRoot = box();
  const outerRoot = box(innerRoot);
  page.body.append(outerRoot);
  open(innerRoot, { onEscape: inner });
  open(outerRoot, { onEscape: outer });
  expect(page.activeElement).toBe(innerRoot);
  press('Escape');
  expect([outer.mock.calls.length, inner.mock.calls.length]).toEqual([0, 1]);
});

test('a dialog on a hidden screen, or under a React Native Modal, does not answer', () => {
  const onEscape = vi.fn();
  const root = box();
  open(root, { onEscape });
  const inModal = button();
  page.body.append(new El('div', { 'aria-modal': 'true' }, inModal));
  inModal.focus();
  expect(press('Escape')).toBe(false);
  expect(press('Tab')).toBe(false);
  root.focus();
  root.shown = false;
  expect(press('Escape')).toBe(false);
  expect(onEscape).not.toHaveBeenCalled();
});

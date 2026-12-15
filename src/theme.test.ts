import { expect, test, vi } from 'vitest';

let creates = 0;
vi.mock('react-native', () => ({
  StyleSheet: { create: <T,>(s: T) => (creates++, s) },
}));

const { createTheme } = await import('./theme');

const make = () =>
  createTheme({
    light: { bg: '#fff', text: '#000' },
    dark: { bg: '#000', text: '#fff' },
  });

test('C reads the active scheme', () => {
  const th = make();
  expect(th.C.bg).toBe('#fff');
  th.setScheme('dark');
  expect(th.getScheme()).toBe('dark');
  expect(th.C.bg).toBe('#000');
  expect(Object.keys(th.C)).toEqual(['bg', 'text']);
});

test('themed builds once per scheme, lazily', () => {
  const th = make();
  creates = 0;
  const s = th.themed(() => ({ box: { backgroundColor: th.C.bg } }));
  expect(creates).toBe(0);
  expect(s.box.backgroundColor).toBe('#fff');
  expect(s.box.backgroundColor).toBe('#fff');
  th.setScheme('dark');
  expect(s.box.backgroundColor).toBe('#000');
  th.setScheme('light');
  expect(s.box.backgroundColor).toBe('#fff');
  expect(creates).toBe(2);
});

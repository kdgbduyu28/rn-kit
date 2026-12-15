import { beforeEach, expect, test, vi } from 'vitest';

const calls: string[] = [];
const os = { OS: 'web' };
vi.mock('react-native', () => ({ Platform: os }));
vi.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning' },
  selectionAsync: () => (calls.push('selection'), Promise.resolve()),
  impactAsync: (s: string) => (calls.push(`impact:${s}`), Promise.resolve()),
  notificationAsync: (s: string) => (calls.push(`notify:${s}`), Promise.reject(new Error('no motor'))),
}));

beforeEach(() => {
  calls.length = 0;
  vi.resetModules();
});

test('does nothing on the web', async () => {
  os.OS = 'web';
  const h = await import('./haptics');
  h.tap();
  h.bump();
  h.success();
  expect(calls).toEqual([]);
});

test('fires on phones and swallows failures', async () => {
  os.OS = 'android';
  const h = await import('./haptics');
  h.tap();
  h.bump();
  h.success();
  h.warn();
  await Promise.resolve();
  expect(calls).toEqual(['selection', 'impact:medium', 'notify:success', 'notify:warning']);
});

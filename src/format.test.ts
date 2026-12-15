import { expect, test } from 'vitest';
import { peso } from './format';

test('rounds to whole pesos with separators', () => {
  expect(peso(0)).toBe('₱0');
  expect(peso(999.4)).toBe('₱999');
  expect(peso(1234.5)).toBe('₱1,235');
  expect(peso(1234567)).toBe('₱1,234,567');
});

test('puts the minus before the sign', () => {
  expect(peso(-30)).toBe('-₱30');
  expect(peso(-1500)).toBe('-₱1,500');
});

import { expect, test } from 'vitest';
import { createI18n, fill } from './i18n';

const make = () => createI18n({ Home: 'Bahay', 'Hi {name}': 'Kumusta {name}', '{n} coins': '{n} barya' });

test('english passes text through and fills placeholders', () => {
  const { t } = make();
  expect(t('Home')).toBe('Home');
  expect(t('Hi {name}', { name: 'Ana' })).toBe('Hi Ana');
});

test('filipino translates, falls back to english', () => {
  const i = make();
  i.setLang('fil');
  expect(i.getLang()).toBe('fil');
  expect(i.t('Home')).toBe('Bahay');
  expect(i.t('Hi {name}', { name: 'Ana' })).toBe('Kumusta Ana');
  expect(i.t('Brand new')).toBe('Brand new');
});

test('one baked-in number uses the {n} entry', () => {
  const i = make();
  i.setLang('fil');
  expect(i.t('1,200 coins')).toBe('1,200 barya');
  expect(i.t('5 of 6 coins')).toBe('5 of 6 coins');
});

test('instances do not share a language', () => {
  const a = make();
  const b = make();
  a.setLang('fil');
  expect(b.t('Home')).toBe('Home');
});

test('fill leaves unknown placeholders', () => {
  expect(fill('{a} {b}', { a: 1 })).toBe('1 {b}');
  expect(fill('{a}')).toBe('{a}');
});

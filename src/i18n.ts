export type Lang = 'en' | 'fil';
export type Vars = Record<string, string | number>;
/** Filipino copy keyed by the English text. */
export type Dictionary = Record<string, string>;

/** Fill `{name}` placeholders from `vars`; unknown names are left as they are. */
export function fill(text: string, vars?: Vars): string {
  return vars ? text.replace(/\{(\w+)\}/g, (m: string, k: string) => (k in vars ? String(vars[k]) : m)) : text;
}

/**
 * English / Filipino translation by English text. Untranslated strings fall back to
 * English, so new screens work before their Filipino copy is written.
 *
 * Like the theme, call `setLang` before rendering the tree; the root layout keys the
 * app on the language so every screen re-renders with it.
 */
export function createI18n(fil: Dictionary) {
  let current: Lang = 'en';

  /** Labels with one number baked in ("5 coins", "10 km") share an entry written with {n}. */
  function withNumber(text: string): string | undefined {
    const nums: string[] = [];
    const key = text.replace(/\d[\d,.]*/g, (m) => (nums.push(m), '{n}'));
    return nums.length === 1 ? fil[key]?.replace('{n}', nums[0]) : undefined;
  }

  return {
    setLang(l: Lang): void {
      current = l;
    },
    getLang(): Lang {
      return current;
    },
    t(text: string, vars?: Vars): string {
      return fill(current === 'fil' ? (fil[text] ?? withNumber(text) ?? text) : text, vars);
    },
    withNumber,
  };
}

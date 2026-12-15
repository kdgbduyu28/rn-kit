import { StyleSheet } from 'react-native';

export type Scheme = 'light' | 'dark';

/**
 * Light/dark palettes behind one object. `C.text` always reads the active scheme, and
 * `themed()` styles are built once per scheme on first use, in place of StyleSheet.create.
 *
 * Call `setScheme` before rendering the tree for the new scheme; the root layout keys
 * the app on the scheme so every screen re-renders with it.
 */
export function createTheme<P extends object>(palettes: Record<Scheme, P>) {
  let current: Scheme = 'light';

  const C = new Proxy(palettes.light, {
    get: (_, key) => palettes[current][key as keyof P],
  }) as P;

  function themed<T extends StyleSheet.NamedStyles<T>>(build: () => T): T {
    const cache: Partial<Record<Scheme, T>> = {};
    return new Proxy({} as T, {
      get: (_, key) => (cache[current] ??= StyleSheet.create(build()))[key as keyof T],
    });
  }

  return {
    C,
    themed,
    setScheme(s: Scheme): void {
      current = s;
    },
    getScheme(): Scheme {
      return current;
    },
  };
}

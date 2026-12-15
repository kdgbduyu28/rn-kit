# rn-kit

Small shared pieces for my Expo / React Native (web) apps: Pabili, Presyo, Gawain, Lipad, Abot and Kanta. They were copy-pasted between the apps; this package is the one copy.

It is TypeScript source with no build step. Metro and TypeScript read `src/` directly.

## Install

```sh
npm install "@kdgbduyu28/rn-kit@github:kdgbduyu28/rn-kit#v0.1.0"
```

In `package.json` that is `"@kdgbduyu28/rn-kit": "github:kdgbduyu28/rn-kit#v0.1.0"`. Pin a tag.

Needs an Expo SDK with package `exports` support in Metro (SDK 53 and later) and TypeScript `moduleResolution: "bundler"` (what `expo/tsconfig.base` sets). Vitest runs the source as-is; Node's own type stripping does not work inside `node_modules`.

## What's in it

| Import | What |
| --- | --- |
| `@kdgbduyu28/rn-kit/theme` | `createTheme({ light, dark })` → `{ C, themed, setScheme, getScheme }`. `C` is a Proxy that always reads the active palette; `themed(() => styles)` replaces `StyleSheet.create` and builds once per scheme. Needs `react-native`. |
| `@kdgbduyu28/rn-kit/i18n` | `createI18n(fil)` → `{ t, setLang, getLang, withNumber }`, English/Filipino by English text, `{name}` placeholders, and one-number labels ("5 coins") matched to a `{n} coins` entry. Plus `fill()`. Pure. |
| `@kdgbduyu28/rn-kit/format` | `peso(n)` → `"₱1,235"`, `"-₱30"`. Whole pesos, the same on Hermes, web and Node. Pure. |
| `@kdgbduyu28/rn-kit/haptics` | `tap`, `bump`, `success`, `warn`. Phones only, failures ignored. Needs `expo-haptics`. |
| `@kdgbduyu28/rn-kit` | theme, i18n and format together (no haptics). |

Import the pure subpaths (`/i18n`, `/format`) from code that unit tests load, so the tests don't pull in `react-native`.

## Usage

```ts
// src/theme.ts
import { createTheme } from '@kdgbduyu28/rn-kit/theme';

const light = { bg: '#F4F4F5', text: '#1F2328' };
export type Palette = typeof light;
const dark: Palette = { bg: '#0E0E11', text: '#F4F4F5' };

export const { C, themed, setScheme, getScheme } = createTheme({ light, dark });
```

```ts
// src/i18n/index.ts
import { createI18n } from '@kdgbduyu28/rn-kit/i18n';
import { fil } from './fil';

export type { Lang } from '@kdgbduyu28/rn-kit/i18n';
export const { t, setLang, getLang } = createI18n(fil);
```

The root layout calls `setScheme()` and `setLang()` while rendering and keys the tree on both, so every screen re-renders with the new colours and copy.

## Develop

```sh
npm install
npm run typecheck
npm test
```

## Licence

MIT

# rn-kit

Small shared pieces for my Expo / React Native (web) apps: Pabili, Presyo, Gawain, Lipad, Abot and Kanta. They were copy-pasted between the apps; this package is the one copy.

It is TypeScript source with no build step. Metro and TypeScript read `src/` directly.

## Install

```sh
npm install "@kdgbduyu28/rn-kit@github:kdgbduyu28/rn-kit#v0.2.0"
```

In `package.json` that is `"@kdgbduyu28/rn-kit": "github:kdgbduyu28/rn-kit#v0.2.0"`. Pin a tag.

Needs an Expo SDK with package `exports` support in Metro (SDK 53 and later) and TypeScript `moduleResolution: "bundler"` (what `expo/tsconfig.base` sets). Vitest runs the source as-is; Node's own type stripping does not work inside `node_modules`.

## What's in it

| Import | What |
| --- | --- |
| `@kdgbduyu28/rn-kit/theme` | `createTheme({ light, dark })` → `{ C, themed, setScheme, getScheme }`. `C` is a Proxy that always reads the active palette; `themed(() => styles)` replaces `StyleSheet.create` and builds once per scheme. Needs `react-native`. |
| `@kdgbduyu28/rn-kit/i18n` | `createI18n(fil)` → `{ t, setLang, getLang, withNumber }`, English/Filipino by English text, `{name}` placeholders, and one-number labels ("5 coins") matched to a `{n} coins` entry. Plus `fill()`. Pure. |
| `@kdgbduyu28/rn-kit/format` | `peso(n)` → `"₱1,235"`, `"-₱30"`. Whole pesos, the same on Hermes, web and Node. Pure. |
| `@kdgbduyu28/rn-kit/haptics` | `tap`, `bump`, `success`, `warn`. Phones only, failures ignored. Needs `expo-haptics`. |
| `@kdgbduyu28/rn-kit/a11y` | Props for headings, choices, toggles, progress bars, live text and dialogs, and `useDialogFocus`. Right on the web, iOS and Android. Needs `react` and `react-native`. |
| `@kdgbduyu28/rn-kit` | theme, i18n and format together (no haptics or a11y). |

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

## Accessibility

react-native-web ignores `accessibilityState`, `accessibilityValue` and `accessibilityHint`, so a radio button that uses them never says on the web whether it is chosen. These return props that work everywhere; spread them on the component.

| Helper | For |
| --- | --- |
| `heading(level = 2)` | A title `Text`. Level 1 names the screen. |
| `choice('radio' \| 'checkbox', on)` | A `Pressable` that is one of several options. Also makes Space work on the web. Put radios in a `View` with `accessibilityRole="radiogroup"` and a label. |
| `toggle(on)` | A button that stays on or off, such as a filter chip. |
| `progress(label, value)` | A bar; `value` is from 0 to 1. |
| `live(urgent = false)` | Text that is read out when it changes. Keep it mounted and change the text. iOS has no live regions: call `AccessibilityInfo.announceForAccessibility` there. |
| `visuallyHidden` | Style for text only screen readers get. Set a readable `color` too, since contrast checkers still see it. |
| `dialog(label, onEscape?)` | The outermost `View` of a dialog drawn in the screen itself. |
| `useDialogFocus(ref, onEscape, returnTo?)` | Its keyboard behavior on the web: focus moves in, Tab stays inside, focus goes back on close. |

```tsx
import { choice, dialog, heading, useDialogFocus } from '@kdgbduyu28/rn-kit/a11y';

// Mounted only while open: {open && <NameSheet … />}
function NameSheet({ saved, onClose }: { saved: string; onClose: () => void }) {
  const [name, setName] = useState(saved);
  const [asking, setAsking] = useState(false);
  const ref = useRef<View>(null);
  // Escape only tells you. Don't throw away what was typed.
  const onEscape = () => (name === saved ? onClose() : setAsking(true));
  useDialogFocus(ref, onEscape);
  return (
    <View ref={ref} {...dialog('Edit name', onEscape)}>
      <Text {...heading(2)}>Edit name</Text>
      <TextInput value={name} onChangeText={setName} accessibilityLabel="Name" />
      {asking && <DiscardOrKeep onDiscard={onClose} onKeep={() => setAsking(false)} />}
    </View>
  );
}
```

Good to know:

- React Native's `Modal` already does all of this on the web, so use `useDialogFocus` only for dialogs drawn in the screen's own tree. Don't draw such a dialog inside a `Modal`: one press of Escape would close both.
- Escape reaches `onEscape` from inside a `TextInput` too.
- On Android, an in-tree dialog has to handle the back button (`BackHandler`) and hide the screen behind it from TalkBack (`importantForAccessibility="no-hide-descendants"`) itself.
- Radios are separate Tab stops; the arrow keys do not move between them.

### Moving an app to it

Change the tag to `v0.2.0` in `package.json` and run `npm install`. Nothing from v0.1.0 changed, so the rest can wait.

- **Pabili**: delete `src/lib/a11y.ts` and import from `@kdgbduyu28/rn-kit/a11y`; `heading`, `choice`, `progress` and `useDialogFocus` take the same arguments. In `Sheet.tsx`, use `{...dialog(label, onClose)}` for the role, label, `aria-modal` and `tabIndex`. Escape now also works in the sheets' text fields, so decide there what happens to typed text.
- **Lipad**: in `components/ui.tsx`, replace the local `heading` and `chosen` with `heading` and `toggle` (both include the role) and use `live()` in `Announce`. `H`'s `level` becomes `1 | 2 | 3 | 4 | 5 | 6`. `Sheet` is a `Modal`; leave it.
- **Abot**: in `components/ui.tsx`, use `choice('checkbox', checked)`, `heading(2)` and `progress(label, value / 100)`; in `Announcer.tsx`, `live()`, `live(true)` and `visuallyHidden`. Keep `focus.ts`, which is about page views, not dialogs.
- **Gawain** and **Kanta**: replace `accessibilityState={{ checked }}` on checkboxes and radios with `choice()`, and `accessibilityState={{ selected }}` on chips with `toggle()`.

## Develop

```sh
npm install
npm run typecheck
npm test
```

CI runs both on every pull request. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Licence

MIT

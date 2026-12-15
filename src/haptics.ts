import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Phones only; the web has no haptics and expo-haptics would just reject.
const enabled = Platform.OS === 'ios' || Platform.OS === 'android';

/** Light tick for selections (chips, toggles). */
export function tap(): void {
  if (enabled) Haptics.selectionAsync().catch(() => {});
}

/** Medium bump for adding something (cart, list). */
export function bump(): void {
  if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function success(): void {
  if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

export function warn(): void {
  if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
}

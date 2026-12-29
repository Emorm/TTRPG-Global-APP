/**
 * Alert.alert works on Android and iOS but does nothing in a browser. showAlert keeps the same
 * signature and falls back to the browser's own dialogs on web: one confirm per choice, the
 * last-listed (main) choice first; declining all of them counts as Cancel.
 */
import { Alert, Platform, type AlertButton } from 'react-native';

export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  const choices = (buttons ?? []).filter((b) => b.style !== 'cancel');
  const cancel = (buttons ?? []).find((b) => b.style === 'cancel');
  if (choices.length === 0 || (choices.length === 1 && !cancel)) {
    window.alert(text);
    choices[0]?.onPress?.();
    return;
  }
  for (const b of [...choices].reverse()) {
    const prompt = choices.length === 1 ? text : `${text}\n\n${b.text ?? ''}?`;
    if (window.confirm(prompt)) {
      b.onPress?.();
      return;
    }
  }
  cancel?.onPress?.();
}

/**
 * Ask before doing something that changes the character (delete, remove, spend), so a tap made while
 * scrolling does nothing by accident. `yes` is the button's label.
 */
export function confirmThen(title: string, message: string, yes: string, cancel: string, onYes: () => void, destructive = true): void {
  showAlert(title, message, [
    { text: cancel, style: 'cancel' },
    { text: yes, style: destructive ? 'destructive' : 'default', onPress: onYes },
  ]);
}

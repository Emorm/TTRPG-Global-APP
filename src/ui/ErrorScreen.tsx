/**
 * Shown in place of a screen that failed to draw, instead of a blank app: what happened, Try again,
 * and a way back to the character list. Expo Router uses it as each route's ErrorBoundary.
 */
import { router, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';

import { translate, type Language, type TKey } from '@/i18n/translate';
import { useOptionalI18n } from '@/i18n';
import { Button } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

/** Outside the app's providers there is no saved language: use the device's. */
function deviceLanguage(): Language {
  const locale = Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator.language : Intl.DateTimeFormat().resolvedOptions().locale;
  return /^tr\b/i.test(locale ?? '') ? 'tr' : 'en';
}

/**
 * On the web the database lives in the browser's private file storage, which one tab at a time may
 * open: a second tab of the site is refused with NoModificationAllowedError ("No modification allowed").
 */
export function isOtherTabError(error: unknown): boolean {
  const e = error as { name?: string; message?: string } | undefined;
  return e?.name === 'NoModificationAllowedError' || /no modification allowed/i.test(String(e?.message ?? error ?? ''));
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const i18n = useOptionalI18n();
  const t = (key: TKey) => (i18n ? i18n.t(key) : translate(deviceLanguage(), key));
  const c = useColors();
  useEffect(() => {
    console.error(error);
  }, [error]);
  const otherTab = Platform.OS === 'web' && isOtherTabError(error);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: Space.lg, gap: Space.md }}>
      <Text accessibilityRole="header" style={{ color: c.text, fontSize: 22, fontWeight: '800' }}>
        {t(otherTab ? 'errorScreen.otherTabTitle' : 'errorScreen.title')}
      </Text>
      <Text style={{ color: c.text, fontSize: 16 }}>{t(otherTab ? 'errorScreen.otherTabBody' : 'errorScreen.body')}</Text>
      <View style={{ gap: Space.sm }}>
        {/* The database opens with the page, so only a reload tries it again. */}
        {otherTab ? <Button label={t('errorScreen.reload')} onPress={() => window.location.reload()} /> : <Button label={t('errorScreen.retry')} onPress={() => void retry()} />}
        <Button kind="secondary" label={t('errorScreen.home')} onPress={() => router.replace('/')} />
      </View>
      <Text selectable style={{ color: c.muted, fontSize: 12 }}>
        {String(error?.message ?? error)}
      </Text>
    </ScrollView>
  );
}

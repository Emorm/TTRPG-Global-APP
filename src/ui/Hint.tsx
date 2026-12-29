/** A short tip for new players. Hidden everywhere once hints are switched off (here or in Settings). */
import { Pressable, View } from 'react-native';

import { usePrefs } from '@/data/prefs';
import { useI18n, type TKey } from '@/i18n';

import { T } from './kit';
import { Radius, Space, useColors } from './theme';

export function Hint({ text }: { text: TKey }) {
  const { hints, setHints } = usePrefs();
  const { t } = useI18n();
  const c = useColors();
  if (!hints) return null;
  return (
    <View style={{ gap: Space.xs, padding: Space.md, borderRadius: Radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceAlt }}>
      <T style={{ fontSize: 14 }}>💡 {t(text)}</T>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => void setHints(false)}>
        <T kind="muted" style={{ fontSize: 13, textDecorationLine: 'underline' }}>
          {t('hints.hideAll')}
        </T>
      </Pressable>
    </View>
  );
}

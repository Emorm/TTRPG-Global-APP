import { NativeTabs } from 'expo-router/native-tabs';

import { useI18n } from '@/i18n';
import { useColors } from '@/ui/theme';

export default function TabsLayout() {
  const { t } = useI18n();
  const c = useColors();

  return (
    <NativeTabs backgroundColor={c.surface} indicatorColor={c.surfaceAlt} labelStyle={{ selected: { color: c.accent } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t('tabs.characters')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.2.fill" md="group" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="dice">
        <NativeTabs.Trigger.Label>{t('tabs.dice')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="dice.fill" md="casino" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="compendium">
        <NativeTabs.Trigger.Label>{t('tabs.compendium')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="book.fill" md="menu_book" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="campaigns">
        <NativeTabs.Trigger.Label>{t('tabs.campaigns')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="map.fill" md="map" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t('tabs.settings')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape.fill" md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';

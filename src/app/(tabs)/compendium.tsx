import { useI18n } from '@/i18n';
import { Card, Screen, T } from '@/ui/kit';

export default function CompendiumScreen() {
  const { t } = useI18n();
  return (
    <Screen tabs title={t('tabs.compendium')}>
      <Card>
        <T>{t('compendium.intro')}</T>
        <T kind="muted">{t('common.comingSoon')}</T>
      </Card>
    </Screen>
  );
}

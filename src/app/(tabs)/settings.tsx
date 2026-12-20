import { router } from 'expo-router';

import { useI18n, type Language } from '@/i18n';
import { Card, Chip, MenuRow, Row, Screen, T } from '@/ui/kit';

export default function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const options: { value: Language; label: string }[] = [
    { value: 'en', label: t('settings.english') },
    { value: 'tr', label: t('settings.turkish') },
  ];

  return (
    <Screen tabs title={t('tabs.settings')}>
      <Card title={t('settings.language')}>
        <Row>
          {options.map((o) => (
            <Chip key={o.value} label={o.label} selected={language === o.value} onPress={() => setLanguage(o.value)} />
          ))}
        </Row>
      </Card>
      <Card title={t('content.title')}>
        <MenuRow label={t('content.open')} detail={t('content.openHint')} onPress={() => router.push('/content')} />
      </Card>
      <Card title={t('settings.about')}>
        <T kind="muted">{t('settings.legal')}</T>
      </Card>
    </Screen>
  );
}

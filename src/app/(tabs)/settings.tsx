import { useI18n, type LanguageSetting } from '@/i18n';
import { Card, Chip, Row, Screen, T } from '@/ui/kit';

export default function SettingsScreen() {
  const { t, setting, setLanguage } = useI18n();
  const options: { value: LanguageSetting; label: string }[] = [
    { value: 'system', label: t('settings.system') },
    { value: 'en', label: t('settings.english') },
    { value: 'tr', label: t('settings.turkish') },
  ];

  return (
    <Screen tabs title={t('tabs.settings')}>
      <Card title={t('settings.language')}>
        <Row>
          {options.map((o) => (
            <Chip key={o.value} label={o.label} selected={setting === o.value} onPress={() => setLanguage(o.value)} />
          ))}
        </Row>
      </Card>
      <Card title={t('settings.about')}>
        <T kind="muted">{t('settings.legal')}</T>
      </Card>
    </Screen>
  );
}

import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { useCampaigns } from '@/data/hooks';
import { saveCampaign } from '@/db/db';
import { useI18n } from '@/i18n';
import { ALL_MODULES, newCampaign } from '@/rules';
import { Button, Card, Field, Row, Screen, T } from '@/ui/kit';

export default function CampaignsScreen() {
  const { t } = useI18n();
  const db = useSQLiteContext();
  const { data: campaigns, loaded } = useCampaigns();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  async function create() {
    const campaign = newCampaign(name.trim());
    await saveCampaign(db, campaign);
    setCreating(false);
    setName('');
    router.push(`/campaign/${campaign.id}`);
  }

  return (
    <Screen tabs title={t('tabs.campaigns')}>
      {creating ? (
        <Card title={t('campaigns.newCampaign')}>
          <Field label={t('campaigns.name')} placeholder={t('campaigns.namePlaceholder')} value={name} onChangeText={setName} autoFocus />
          <Row>
            <Button label={t('common.create')} onPress={create} disabled={!name.trim()} />
            <Button kind="secondary" label={t('common.cancel')} onPress={() => setCreating(false)} />
          </Row>
        </Card>
      ) : (
        <Button label={`+ ${t('campaigns.newCampaign')}`} onPress={() => setCreating(true)} />
      )}

      {loaded && campaigns.length === 0 && !creating ? <T kind="muted">{t('campaigns.empty')}</T> : null}

      {campaigns.map((camp) => (
        <Pressable
          key={camp.id}
          accessibilityRole="button"
          onPress={() => router.push(`/campaign/${camp.id}`)}
          style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
          <Card>
            <T kind="big">{camp.name}</T>
            <T kind="muted">
              {ALL_MODULES.filter((m) => m.locked || camp.modules.includes(m.id))
                .map((m) => t(m.nameKey))
                .join(' · ')}
            </T>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';

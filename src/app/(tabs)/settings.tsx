import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { useContent } from '@/data/content';
import { readBackupData, restoreBackup } from '@/db/db';
import { pickPackFile, shareJsonFile } from '@/editor/files';
import { useI18n, type Language } from '@/i18n';
import { backupFileName, makeBackup, readBackup } from '@/rules';
import { showAlert } from '@/ui/alert';
import { Button, Card, Chip, MenuRow, Row, Screen, T } from '@/ui/kit';

export default function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const db = useSQLiteContext();
  const content = useContent();
  const [busy, setBusy] = useState(false);
  const options: { value: Language; label: string }[] = [
    { value: 'en', label: t('settings.english') },
    { value: 'tr', label: t('settings.turkish') },
  ];

  async function saveBackup() {
    setBusy(true);
    try {
      const data = await readBackupData(db);
      await shareJsonFile(backupFileName(), makeBackup(data));
    } catch {
      showAlert(t('backup.title'), t('backup.saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    const text = await pickPackFile();
    if (text === null) return;
    const read = readBackup(text);
    if (!read.ok) return showAlert(t('backup.title'), t(read.error === 'notJson' ? 'backup.notJson' : 'backup.notBackup'));
    setBusy(true);
    try {
      const { restored, keptNewer } = await restoreBackup(db, read.data);
      const have = new Set(content.packs.map((p) => p.pack.id));
      let packs = 0;
      for (const p of read.data.packs) {
        if (have.has(p.pack.id)) continue;
        await content.savePack(p.pack, p.enabled);
        packs++;
      }
      const lines = [t('backup.restored', { count: restored })];
      if (keptNewer) lines.push(t('backup.keptNewer', { count: keptNewer }));
      if (packs) lines.push(t('backup.packs', { count: packs }));
      if (read.skipped) lines.push(t('backup.skipped', { count: read.skipped }));
      showAlert(t('backup.title'), lines.join('\n'));
    } catch {
      showAlert(t('backup.title'), t('backup.restoreFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen tabs title={t('tabs.settings')}>
      <Card title={t('settings.language')}>
        <Row>
          {options.map((o) => (
            <Chip key={o.value} label={o.label} selected={language === o.value} onPress={() => setLanguage(o.value)} />
          ))}
        </Row>
      </Card>
      <Card title={t('backup.title')}>
        <T kind="muted">{t('backup.hint')}</T>
        <Button label={t('backup.save')} disabled={busy} onPress={() => void saveBackup()} />
        <Button kind="secondary" label={t('backup.restore')} disabled={busy} onPress={() => void restore()} />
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

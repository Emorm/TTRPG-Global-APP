import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { BUILT_IN_PACKS } from '@/content';
import { useContent } from '@/data/content';
import { usePrefs } from '@/data/prefs';
import { readBackupData, restoreBackup } from '@/db/db';
import { pickPackFile, shareJsonFile } from '@/editor/files';
import { useI18n, type Language } from '@/i18n';
import { backupFileName, makeBackup, readBackup } from '@/rules';
import { showAlert } from '@/ui/alert';
import { Button, Card, Chip, MenuRow, Row, Screen, SwitchRow, T } from '@/ui/kit';

/** Built-in books that can be switched off (the 2024 core rules always stay on). */
const BOOKS = BUILT_IN_PACKS.filter((p) => p.id !== 'srd');
const is2014 = (id: string) => /2014$/.test(id);

export default function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const db = useSQLiteContext();
  const content = useContent();
  const [busy, setBusy] = useState(false);
  const [booksOpen, setBooksOpen] = useState(false);
  const { hints, setHints, expert, setExpert, gm, setGm } = usePrefs();
  const off = content.sourcesOff;
  const setBook = (id: string, on: boolean) => void content.setSourcesOff(on ? off.filter((x) => x !== id) : [...off, id]);
  const set2014 = (on: boolean) => {
    const rest = off.filter((x) => !is2014(x));
    void content.setSourcesOff(on ? rest : [...rest, ...BOOKS.map((b) => b.id).filter(is2014)]);
  };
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
      <Card title={t('settings.hints')}>
        <SwitchRow label={t('settings.hints')} value={hints} onChange={(v) => void setHints(v)} />
        <T kind="muted">{t('settings.hintsHint')}</T>
      </Card>
      <Card title={t('settings.expert')}>
        <SwitchRow label={t('settings.expert')} value={expert} onChange={(v) => void setExpert(v)} />
        <T kind="muted">{t('settings.expertHint')}</T>
      </Card>
      <Card title={t('settings.gm')}>
        <SwitchRow label={t('settings.gm')} value={gm} onChange={(v) => void setGm(v)} />
        <T kind="muted">{t('settings.gmHint')}</T>
      </Card>
      <Card title={t('settings.books')}>
        <T kind="muted">{t('settings.booksHint')}</T>
        <T>{t('settings.booksOn', { on: BOOKS.filter((b) => !off.includes(b.id)).length, total: BOOKS.length })}</T>
        <Row>
          <Chip label={t('settings.off2014')} selected={false} onPress={() => set2014(false)} />
          <Chip label={t('settings.on2014')} selected={false} onPress={() => set2014(true)} />
        </Row>
        <Button kind="secondary" label={booksOpen ? t('settings.hide') : t('settings.show')} onPress={() => setBooksOpen(!booksOpen)} />
        {booksOpen ? BOOKS.map((b) => <SwitchRow key={b.id} label={b.name} value={!off.includes(b.id)} onChange={(v) => setBook(b.id, v)} />) : null}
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
        <T>{t('settings.version', { version: Constants.expoConfig?.version ?? '?' })}</T>
        <T kind="muted">{t('settings.legal')}</T>
      </Card>
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';

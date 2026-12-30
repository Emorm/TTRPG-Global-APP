import { router, Stack } from 'expo-router';
import { useState } from 'react';

import { showAlert } from '@/ui/alert';
import { BUILT_IN_PACKS } from '@/content';
import { EDITABLE_KINDS, emptyPack, importPack, packCounts, PACK_LISTS, type PackList } from '@/content/packs';
import type { ContentPack } from '@/content/types';
import { useContent } from '@/data/content';
import { AddByName } from '@/editor/parts';
import { pickPackFile } from '@/editor/files';
import { useI18n } from '@/i18n';
import { Button, Card, MenuRow, Screen, T, Toast } from '@/ui/kit';

/** "3 Species · 1 Feats" for the lists that have something. */
export function countsLine(pack: ContentPack, t: ReturnType<typeof useI18n>['t'], lists: readonly PackList[] = PACK_LISTS): string {
  const counts = packCounts(pack);
  return lists
    .filter((k) => counts[k] > 0)
    .map((k) => `${counts[k]} ${t(`content.kinds.${k}`)}`)
    .join(' · ');
}

export default function ContentPacksScreen() {
  const { t } = useI18n();
  const { packs, savePack } = useContent();
  const [messages, setMessages] = useState<string[]>([]);
  const takenIds = packs.map((p) => p.pack.id);

  async function create(name: string) {
    const pack = emptyPack(name || t('content.defaultPackName'), takenIds);
    await savePack(pack, true);
    router.push(`/content/${pack.id}`);
  }

  async function finishImport(pack: ContentPack, issues: number) {
    await savePack(pack, true);
    setMessages([issues ? t('content.importedIssues', { name: pack.name, count: issues }) : t('content.imported', { name: pack.name })]);
    router.push(`/content/${pack.id}`);
  }

  async function importFile() {
    let text: string | null;
    try {
      text = await pickPackFile();
    } catch (e) {
      console.warn('Content pack import failed', e);
      setMessages([t('content.importError.read')]);
      return;
    }
    if (text === null) return;
    const res = importPack(text, takenIds);
    if (!res.ok) {
      setMessages([t(`content.importError.${res.error}`, { detail: res.detail ?? '' })]);
      return;
    }
    const existing = packs.find((p) => p.pack.id === res.pack.id);
    if (!existing) {
      void finishImport(res.pack, res.issues.length);
      return;
    }
    showAlert(t('content.replaceTitle', { name: existing.pack.name }), t('content.replaceBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('content.keepBoth'),
        onPress: () => {
          // Re-read without the id so the copy gets a new one (and its items the new source).
          const copy = importPack(JSON.stringify({ ...res.pack, id: '' }), takenIds);
          if (copy.ok) void finishImport(copy.pack, copy.issues.length);
        },
      },
      { text: t('content.replace'), style: 'destructive', onPress: () => void finishImport(res.pack, res.issues.length) },
    ]);
  }

  return (
    <Screen overlay={<Toast messages={messages} onHide={() => setMessages([])} />}>
      <Stack.Screen options={{ title: t('content.title') }} />
      <T kind="muted">{t('content.openHint')}</T>
      <Card title={t('content.yours')}>
        {packs.length === 0 ? <T kind="muted">{t('content.none')}</T> : null}
        {packs.map(({ pack, enabled }) => (
          <MenuRow
            key={pack.id}
            label={pack.name}
            detail={[countsLine(pack, t) || t('content.empty'), enabled ? '' : t('content.disabled')].filter(Boolean).join(' · ')}
            onPress={() => router.push(`/content/${pack.id}`)}
          />
        ))}
        <AddByName label={t('content.newPack')} onAdd={(name) => void create(name)} allowEmpty />
        <Button kind="secondary" label={t('content.import')} onPress={() => void importFile()} />
      </Card>
      <Card title={t('content.builtIn')}>
        {BUILT_IN_PACKS.map((p) => (
          <T key={p.id}>
            {p.name}
            <T kind="muted">{`  ${countsLine(p, t, EDITABLE_KINDS)}`}</T>
          </T>
        ))}
        <T kind="muted">{t('content.builtInNote')}</T>
      </Card>
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';

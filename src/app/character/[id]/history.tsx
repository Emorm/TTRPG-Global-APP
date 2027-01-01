/**
 * History & repair: undo and redo, every edit made to what the builder works out (each with Reset,
 * removed features and spells with Restore), Repair (back to exactly what the builder makes), and
 * earlier saved versions of the character to go back to.
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { CharacterMissing } from '@/ui/CharacterMissing';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useLibrary } from '@/builder/useLibrary';
import { useCharacter } from '@/data/hooks';
import { listHistory, type HistoryEntry } from '@/db/db';
import { useI18n, type TKey } from '@/i18n';
import type { Character } from '@/rules';
import { listChanges, repairCharacter, resetChange, type Change } from '@/rules/builder';
import { showAlert } from '@/ui/alert';
import { Button, Card, Row, Screen, T, Toast } from '@/ui/kit';
import { Space } from '@/ui/theme';

export default function HistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useI18n();
  const db = useSQLiteContext();
  const lib = useLibrary();
  const { character, update, undo, redo, restore, canUndo, canRedo, loaded } = useCharacter(id);
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const hide = useCallback(() => setMessages([]), []);

  useEffect(() => {
    let live = true;
    void listHistory(db, id).then((list) => {
      if (live) setEntries(list);
    });
    return () => {
      live = false;
    };
  }, [db, id, character]);

  const changes = useMemo(() => (character ? listChanges(character, lib) : []), [character, lib]);
  if (!character) return <CharacterMissing loaded={loaded} />;
  const built = !!character.build;

  const changeLabel = (x: Change): { title: string; detail: string; action: string } => {
    if (x.kind === 'stat') {
      const what = x.sub ? (x.key === 'abilities' ? t(`abilities.${x.sub}` as TKey) : t(`skills.${x.sub}` as TKey)) : t(`history.stat.${x.key}` as TKey);
      return { title: `✎ ${what}`, detail: t('history.statDetail', { value: x.value, was: x.was }), action: t('history.reset') };
    }
    return {
      title: `${x.removed ? '✕' : '✎'} ${x.name}`,
      detail: t(x.removed ? (x.kind === 'feature' ? 'history.featureRemoved' : 'history.spellRemoved') : x.kind === 'feature' ? 'history.featureEdited' : 'history.spellEdited'),
      action: x.removed ? t('history.restore') : t('history.reset'),
    };
  };

  const repair = () =>
    showAlert(t('history.repair'), t('history.repairConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('history.repair'),
        style: 'destructive',
        onPress: () => void update(repairCharacter(character, lib)).then(() => setMessages([t('history.repaired')])),
      },
    ]);

  const goBackTo = (e: HistoryEntry) =>
    showAlert(t('history.restoreVersion'), t('history.restoreConfirm', { when: when(e.savedAt) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('history.restore'), onPress: () => void restore(e.character).then(() => setMessages([t('history.restoredVersion')])) },
    ]);

  const when = (ms: number) => new Date(ms).toLocaleString(language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const summary = (c: Character) => t('history.versionSummary', { level: c.level, hp: c.hp.current, max: c.hp.max, features: c.features.length, spells: c.spells.length, items: c.inventory.length });

  return (
    <Screen overlay={<Toast messages={messages} onHide={hide} />}>
      <Stack.Screen options={{ title: t('history.title') }} />
      <T kind="muted">{t('history.intro')}</T>

      <Card title={t('history.undoTitle')}>
        <Row>
          <Button label={`↶ ${t('history.undo')}`} disabled={!canUndo} onPress={() => void undo().then((ok) => setMessages([t(ok ? 'history.undone' : 'history.nothingToUndo')]))} />
          <Button kind="secondary" label={`↷ ${t('history.redo')}`} disabled={!canRedo} onPress={() => void redo().then((ok) => ok && setMessages([t('history.redone')]))} />
        </Row>
        <T kind="muted">{t('history.undoHint')}</T>
      </Card>

      {built ? (
        <Card title={t('history.repair')}>
          <T>{t('history.repairHint')}</T>
          <Button kind="danger" label={`🛠 ${t('history.repairButton')}`} onPress={repair} />
        </Card>
      ) : null}

      {built ? (
        <Card title={t('history.changesTitle', { count: changes.length })}>
          {changes.length === 0 ? <T kind="muted">{t('history.noChanges')}</T> : null}
          {changes.map((x) => {
            const l = changeLabel(x);
            const key = x.kind === 'stat' ? `s:${x.key}:${x.sub ?? ''}` : `${x.kind}:${x.id}`;
            return (
              <Row key={key} style={{ justifyContent: 'space-between', flexWrap: 'nowrap', gap: Space.sm }}>
                <Row style={{ flex: 1, flexDirection: 'column', alignItems: 'flex-start', gap: 0 }}>
                  <T style={{ fontWeight: '700' }}>{l.title}</T>
                  <T kind="muted">{l.detail}</T>
                </Row>
                <Button kind="secondary" label={l.action} onPress={() => void update(resetChange(character, x, lib))} />
              </Row>
            );
          })}
        </Card>
      ) : null}

      <Card title={t('history.versionsTitle')}>
        <T kind="muted">{t('history.versionsHint')}</T>
        {entries.length === 0 ? <T kind="muted">{t('history.noVersions')}</T> : null}
        {entries.map((e) => (
          <Row key={e.id} style={{ justifyContent: 'space-between', flexWrap: 'nowrap', gap: Space.sm }}>
            <Row style={{ flex: 1, flexDirection: 'column', alignItems: 'flex-start', gap: 0 }}>
              <T style={{ fontWeight: '700' }}>{when(e.savedAt)}</T>
              <T kind="muted">{summary(e.character)}</T>
            </Row>
            <Button kind="secondary" label={t('history.restore')} onPress={() => goBackTo(e)} />
          </Row>
        ))}
      </Card>
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';

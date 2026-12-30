import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { useSQLiteContext } from 'expo-sqlite';

import { PREMADES } from '@/content/premades';
import { useContent } from '@/data/content';
import { useCharacters } from '@/data/hooks';
import { saveCharacter } from '@/db/db';
import { pickPackFile } from '@/editor/files';
import { readBackup } from '@/rules';
import { PREMADE_LEVELS } from '@/rules/builder';
import { showAlert } from '@/ui/alert';
import { useI18n, type TKey } from '@/i18n';
import { Button, Card, Chip, Pips, Row, Screen, T } from '@/ui/kit';
import { titleCase } from '@/ui/format';
import { PortraitBadge } from '@/sheet/Portrait';
import { Space, useColors } from '@/ui/theme';

export default function CharactersScreen() {
  const { t } = useI18n();
  const c = useColors();
  const { data: characters, loaded, reload } = useCharacters();
  const db = useSQLiteContext();
  const content = useContent();
  const [premades, setPremades] = useState(false);
  const [premadeLevel, setPremadeLevel] = useState(1);

  async function importCharacter() {
    const text = await pickPackFile();
    if (text === null) return;
    const read = readBackup(text);
    if (!read.ok || read.data.characters.length === 0) return showAlert(t('share.importTitle'), t('share.notCharacter'));
    const have = new Set(content.packs.map((p) => p.pack.id));
    let packs = 0;
    for (const p of read.data.packs) {
      if (have.has(p.pack.id)) continue;
      await content.savePack(p.pack, true);
      packs++;
    }
    for (const c of read.data.characters) await saveCharacter(db, { ...c, campaignId: undefined, updatedAt: Date.now() });
    void reload();
    const lines = read.data.characters.map((c) => t('share.imported', { name: c.name }));
    if (packs) lines.push(t('backup.packs', { count: packs }));
    showAlert(t('share.importTitle'), lines.join('\n'));
  }
  return (
    <Screen tabs title={t('tabs.characters')}>
      <Button label={`+ ${t('characters.newCharacter')}`} onPress={() => router.push('/character/build/new')} />
      <Button kind="secondary" label={`🎭 ${t('premades.open')}`} onPress={() => setPremades(!premades)} />
      {premades ? (
        <Card title={t('premades.title')}>
          <T kind="muted">{t('premades.hint')}</T>
          <T kind="label">{t('premades.level')}</T>
          <Row>
            {PREMADE_LEVELS.map((l) => (
              <Chip key={l} label={String(l)} selected={premadeLevel === l} onPress={() => setPremadeLevel(l)} />
            ))}
          </Row>
          {PREMADES.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/character/build/[id]', params: { id: 'new', premade: p.id, level: String(premadeLevel) } })}
              style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1, paddingVertical: 6 })}>
              <T style={{ fontWeight: '700', color: c.hlSpell }}>{t(`premades.${p.id}.title` as TKey)}</T>
              <T kind="muted">{t(`premades.${p.id}.pitch` as TKey)}</T>
            </Pressable>
          ))}
        </Card>
      ) : null}
      <Button kind="secondary" label={t('share.import')} onPress={() => void importCharacter()} />

      {loaded && characters.length === 0 ? <T kind="muted">{t('characters.empty')}</T> : null}

      {characters.map((ch) => (
        <Pressable
          key={ch.id}
          accessibilityRole="button"
          onPress={() => router.push(`/character/${ch.id}`)}
          style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
          <Card>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <Row style={{ flexWrap: 'nowrap', gap: Space.sm, flexShrink: 1 }}>
                <PortraitBadge ch={ch} size={40} />
                <T kind="big" style={{ flexShrink: 1 }}>
                  {ch.name}
                </T>
              </Row>
              <T kind="big" style={{ color: ch.hp.current === 0 ? c.danger : c.text }}>
                {ch.hp.current}/{ch.hp.max}
              </T>
            </Row>
            <T kind="muted">
              {t('characters.summary', { species: titleCase(ch.species), className: titleCase(ch.className), level: ch.level })}
            </T>
            {ch.exhaustion > 0 ? <Pips filled={ch.exhaustion} total={6} color={c.danger} /> : null}
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';

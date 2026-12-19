import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { useCharacters } from '@/data/hooks';
import { saveCharacter } from '@/db/db';
import { useI18n } from '@/i18n';
import { newCharacter } from '@/rules';
import { Button, Card, Field, Pips, Row, Screen, T } from '@/ui/kit';
import { titleCase } from '@/ui/format';
import { useColors } from '@/ui/theme';

export default function CharactersScreen() {
  const { t } = useI18n();
  const db = useSQLiteContext();
  const c = useColors();
  const { data: characters, loaded } = useCharacters();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [className, setClassName] = useState('');

  async function create() {
    const character = newCharacter({
      name: name.trim(),
      species: species.trim() || 'human',
      className: className.trim() || 'fighter',
    });
    await saveCharacter(db, character);
    setCreating(false);
    setName('');
    setSpecies('');
    setClassName('');
    router.push(`/character/${character.id}`);
  }

  return (
    <Screen tabs title={t('tabs.characters')}>
      {creating ? (
        <Card title={t('characters.newCharacter')}>
          <Field label={t('characters.name')} placeholder={t('characters.namePlaceholder')} value={name} onChangeText={setName} autoFocus />
          <Field label={t('characters.species')} placeholder="human" value={species} onChangeText={setSpecies} />
          <Field label={t('characters.className')} placeholder="fighter" value={className} onChangeText={setClassName} autoCapitalize="none" />
          <Row>
            <Button label={t('common.create')} onPress={create} disabled={!name.trim()} />
            <Button kind="secondary" label={t('common.cancel')} onPress={() => setCreating(false)} />
          </Row>
        </Card>
      ) : (
        <Button label={`+ ${t('characters.newCharacter')}`} onPress={() => setCreating(true)} />
      )}

      {loaded && characters.length === 0 && !creating ? <T kind="muted">{t('characters.empty')}</T> : null}

      {characters.map((ch) => (
        <Pressable
          key={ch.id}
          accessibilityRole="button"
          onPress={() => router.push(`/character/${ch.id}`)}
          style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <T kind="big">{ch.name}</T>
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

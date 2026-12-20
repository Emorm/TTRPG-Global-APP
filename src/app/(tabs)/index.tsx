import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { useCharacters } from '@/data/hooks';
import { useI18n } from '@/i18n';
import { Button, Card, Pips, Row, Screen, T } from '@/ui/kit';
import { titleCase } from '@/ui/format';
import { useColors } from '@/ui/theme';

export default function CharactersScreen() {
  const { t } = useI18n();
  const c = useColors();
  const { data: characters, loaded } = useCharacters();
  return (
    <Screen tabs title={t('tabs.characters')}>
      <Button label={`+ ${t('characters.newCharacter')}`} onPress={() => router.push('/character/build/new')} />

      {loaded && characters.length === 0 ? <T kind="muted">{t('characters.empty')}</T> : null}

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

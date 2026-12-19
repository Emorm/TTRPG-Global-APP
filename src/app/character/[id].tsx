import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable } from 'react-native';

import { useCampaigns, useCharacter } from '@/data/hooks';
import { deleteCharacter } from '@/db/db';
import { useI18n, type TKey } from '@/i18n';
import {
  ABILITIES,
  abilityModifier,
  changeExhaustion,
  canLongRest,
  changeSupplies,
  exhaustionD20Penalty,
  exhaustionSpeedPenalty,
  formatModifier,
  heal,
  hitDiceAvailable,
  isDead,
  longRest,
  longRestPlaces,
  MAX_EXHAUSTION,
  proficiencyBonus,
  rollD20,
  rollDie,
  setTempHp,
  spellAttackBonus,
  spellSaveDC,
  spendHitDie,
  takeDamage,
  type Character,
  type LongRestPlace,
  type VitalsEvent,
  type VitalsResult,
} from '@/rules';
import { titleCase } from '@/ui/format';
import { Button, Card, Chip, Field, Pips, Row, Screen, Stepper, T, Toast } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

export default function CharacterSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const c = useColors();
  const db = useSQLiteContext();
  const { character: ch, rules, loaded, update } = useCharacter(id);
  const { data: campaigns } = useCampaigns();
  const [amount, setAmount] = useState('');
  const [messages, setMessages] = useState<string[]>([]);
  const hideMessages = useCallback(() => setMessages([]), []);

  if (!ch) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        {loaded ? <T kind="muted">{t('sheet.notFound')}</T> : null}
      </Screen>
    );
  }

  function describe(e: VitalsEvent): string {
    const key = `events.${e.type}` as TKey;
    return t(key, 'level' in e ? { level: e.level } : 'left' in e ? { left: e.left } : undefined);
  }

  function apply(result: VitalsResult, extra: string[] = []) {
    void update(result.character);
    const lines = [...extra, ...result.events.map(describe)];
    if (lines.length) setMessages(lines);
  }

  const amt = Math.max(0, parseInt(amount, 10) || 0);
  const saveDC = spellSaveDC(ch);
  const spellAtk = spellAttackBonus(ch);
  const dead = isDead(ch);

  function doLongRest(place: LongRestPlace, campCheckSucceeded?: boolean) {
    const r = longRest(ch!, rules, { place, campCheckSucceeded });
    if (!r.ok) setMessages([t(`refusals.${r.reason}`)]);
    else apply(r.result);
  }

  function askCampCheck() {
    const refusal = canLongRest(ch!, rules, { place: 'camp' });
    if (refusal) {
      setMessages([t(`refusals.${refusal}`)]);
      return;
    }
    Alert.alert(t('sheet.camp'), t('sheet.campCheck'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('sheet.no'), onPress: () => doLongRest('camp', false) },
      { text: t('sheet.yes'), onPress: () => doLongRest('camp', true) },
    ]);
  }

  function rollAbility(ability: (typeof ABILITIES)[number]) {
    const mod = abilityModifier(ch!.abilities[ability]) + exhaustionD20Penalty(ch!.exhaustion);
    const r = rollD20(mod);
    setMessages([`${t(`abilities.${ability}`)}: ${r.total}  (d20 ${r.terms[0].rolls[0]} ${formatModifier(mod)})`]);
  }

  function confirmDelete() {
    Alert.alert(t('common.delete'), t('characters.deleteConfirm', { name: ch!.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteCharacter(db, ch!.id);
          router.back();
        },
      },
    ]);
  }

  const placeLabel: Record<LongRestPlace, string> = {
    standard: t('sheet.longRest'),
    haven: `${t('sheet.longRest')}: ${t('sheet.haven')}`,
    camp: `${t('sheet.longRest')}: ${t('sheet.camp')}`,
  };

  return (
    <Screen overlay={<Toast messages={messages} onHide={hideMessages} />}>
      <Stack.Screen options={{ title: ch.name }} />

      <T kind="muted">
        {t('characters.summary', { species: titleCase(ch.species), className: titleCase(ch.className), level: ch.level })}
      </T>


      <Card title={t('sheet.hitPoints')}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T kind="big" style={{ fontSize: 40, color: ch.hp.current === 0 ? c.danger : c.text }}>
            {ch.hp.current} / {ch.hp.max}
          </T>
          {ch.hp.temp > 0 ? <T kind="big" style={{ color: c.accent }}>+{ch.hp.temp} {t('sheet.temp')}</T> : null}
        </Row>
        <Field label={t('sheet.amount')} keyboardType="number-pad" value={amount} onChangeText={setAmount} placeholder="0" />
        <Row>
          <Button kind="danger" label={t('sheet.damage')} disabled={!amt} onPress={() => (apply(takeDamage(ch, amt)), setAmount(''))} />
          <Button label={t('sheet.heal')} disabled={!amt || dead} onPress={() => (apply(heal(ch, amt, rules)), setAmount(''))} />
          <Button kind="secondary" label={t('sheet.temp')} disabled={!amt} onPress={() => (apply(setTempHp(ch, amt)), setAmount(''))} />
        </Row>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          {ABILITIES.map((a) => (
            <Pressable
              key={a}
              accessibilityRole="button"
              accessibilityLabel={`${t(`abilities.${a}`)} ${ch.abilities[a]}`}
              onPress={() => rollAbility(a)}
              style={({ pressed }) => ({
                alignItems: 'center',
                minWidth: 48,
                paddingVertical: Space.sm,
                borderRadius: Radius.md,
                backgroundColor: pressed ? c.surfaceAlt : 'transparent',
              })}>
              <T kind="label">{t(`abilities.${a}`)}</T>
              <T kind="big">{formatModifier(abilityModifier(ch.abilities[a]))}</T>
              <T kind="muted">{ch.abilities[a]}</T>
            </Pressable>
          ))}
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <T kind="muted">
            {t('sheet.proficiency')} {formatModifier(proficiencyBonus(ch.level))}
          </T>
          {saveDC !== undefined ? (
            <T kind="muted">
              {t('sheet.spellSaveDC')} {saveDC} · {t('sheet.spellAttack')} {formatModifier(spellAtk!)}
            </T>
          ) : null}
        </Row>
      </Card>

      <Card title={t('sheet.hitDice')}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T kind="big">
            {hitDiceAvailable(ch)} / {ch.level} d{ch.hitDice.die}
          </T>
          <Button
            kind="secondary"
            label={t('sheet.spendHitDie')}
            disabled={hitDiceAvailable(ch) === 0 || dead}
            onPress={() => {
              const dieRoll = rollDie(ch.hitDice.die);
              const r = spendHitDie(ch, dieRoll, rules);
              if (r) apply(r, [`d${ch.hitDice.die}: ${dieRoll} ${formatModifier(abilityModifier(ch.abilities.con))}`]);
            }}
          />
        </Row>
      </Card>

      <Card title={t('sheet.exhaustion')}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pips filled={ch.exhaustion} total={MAX_EXHAUSTION} color={c.danger} />
          <Row>
            <Button kind="secondary" label="−" style={{ minWidth: 44 }} disabled={ch.exhaustion === 0} onPress={() => apply(changeExhaustion(ch, -1))} />
            <Button kind="secondary" label="+" style={{ minWidth: 44 }} disabled={dead} onPress={() => apply(changeExhaustion(ch, 1))} />
          </Row>
        </Row>
        {dead ? (
          <T style={{ color: c.danger, fontWeight: '700' }}>{t('sheet.dead')}</T>
        ) : ch.exhaustion > 0 ? (
          <T kind="muted">
            {t('sheet.exhaustionEffect', {
              d20: exhaustionD20Penalty(ch.exhaustion),
              speed: exhaustionSpeedPenalty(ch.exhaustion),
            })}
          </T>
        ) : null}
      </Card>

      {rules.supplies ? (
        <Card>
          <Stepper label={t('sheet.supplies')} value={ch.supplies} onChange={(v) => apply(changeSupplies(ch, v - ch.supplies))} />
        </Card>
      ) : null}

      <Card title={t('sheet.rests')}>
        <Button kind="secondary" label={t('sheet.shortRest')} disabled={dead} onPress={() => setMessages([t('events.shortRestHint')])} />
        {longRestPlaces(rules).map((place) => (
          <Button
            key={place}
            label={placeLabel[place]}
            disabled={dead}
            onPress={() => (place === 'camp' ? askCampCheck() : doLongRest(place))}
          />
        ))}
      </Card>

      <Card title={t('sheet.campaign')}>
        <Row>
          <Chip label={t('sheet.noCampaign')} selected={!ch.campaignId} onPress={() => update(withCampaign(ch, undefined))} />
          {campaigns.map((camp) => (
            <Chip key={camp.id} label={camp.name} selected={ch.campaignId === camp.id} onPress={() => update(withCampaign(ch, camp.id))} />
          ))}
        </Row>
      </Card>

      <Button kind="danger" label={t('common.delete')} onPress={confirmDelete} />
    </Screen>
  );
}

function withCampaign(c: Character, campaignId: string | undefined): Character {
  return { ...c, campaignId, updatedAt: Date.now() };
}

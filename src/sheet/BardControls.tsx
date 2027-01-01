import { View } from 'react-native';

import {
  bardicDie,
  creationInfo,
  dancingItem,
  fontRegainsWithSlot,
  formatModifier,
  freeTableDie,
  giveInspiration,
  giveRiders,
  inspirationFeature,
  inspirationMinutes,
  isBardicInspiration,
  isFontOfInspiration,
  isMantleOfInspiration2024,
  isSpiritTable,
  leadingEvasionTaken,
  lessonsHealerHp,
  loreholdStatue,
  mantleOfInspiration,
  nextVersatility,
  refundInspiration,
  refundsWhenFailed,
  regainInspirationWithSlot,
  rollInspiration,
  rollSpiritTable,
  roll as rollDice,
  savingThrow,
  tableRollCount,
  usedDieRiders,
  usesLeft,
  type Feature,
  type InspirationRider,
} from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

const small = { minHeight: 36, paddingHorizontal: Space.sm };

/** Features whose use and dice BardControls handles itself: the plain Use and roll buttons stay away. */
export const bardOwnsUse = (f: Feature): boolean => isBardicInspiration(f) || isMantleOfInspiration2024(f) || isSpiritTable(f);

/** Features that only add to giving or using a die: their lines show with those buttons. */
const RIDER_OF: Record<string, InspirationRider> = {
  'Combat Inspiration': 'combatInspiration',
  'Magical Inspiration': 'magicalInspiration',
  'Unfailing Inspiration': 'unfailingInspiration',
  'Mote of Potential': 'moteOfPotential',
  'Note of Potential': 'noteOfPotential',
  'Infectious Inspiration': 'infectiousInspiration',
  "Eventide's Splendor": 'shadowOfTheNewMoon',
};

const riderLines = (t: SheetContext['t'], riders: InspirationRider[]) => riders.map((r) => t(`bard.rider.${r}`));

/**
 * Bard buttons a plain Use can't do: giving and rolling Bardic Inspiration, Font of Inspiration's
 * spell slot, Mantle of Inspiration, Peerless Skill's refund, the spirit tables, Leading Evasion and
 * Countercharm saves, and the numbers of Performance of Creation, the Dancing Item and the Lorehold
 * statue. Renders nothing for other features.
 */
export function BardControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report } = ctx;
  const bi = inspirationFeature(ch);
  const biLeft = bi ? usesLeft(bi) : 0;
  const die = bardicDie(ch) ?? '';

  // Font of Inspiration (2024): any spell slot gives one use back.
  const canRegain = fontRegainsWithSlot(ch) && !!bi?.uses && bi.uses.used > 0;
  const regain = () => {
    const r = regainInspirationWithSlot(ch);
    if (!r) return report([t('bard.noSlot')]);
    save(r.character);
    report([t('bard.regained', { level: r.level, left: biLeft + 1 })]);
  };
  const regainButton = fontRegainsWithSlot(ch) ? <Button kind="secondary" label={t('bard.regainSlot')} disabled={!canRegain} onPress={regain} style={small} /> : null;

  if (isBardicInspiration(feature)) {
    const give = () =>
      confirmThen(t('turn.useTitle'), t('bard.giveAsk', { die, left: biLeft - 1 }), t('turn.use'), t('common.cancel'), () => {
        const next = giveInspiration(ch);
        if (!next) return report([t('featureUse.noneLeft', { name: feature.name })]);
        save(next);
        report([t('bard.given', { die, minutes: inspirationMinutes(ch), left: biLeft - 1 }), ...riderLines(t, giveRiders(ch))]);
      }, false);
    const rollIt = () => {
      const r = rollInspiration(ch);
      if (!r) return;
      report([t('bard.rolled', { die: r.die, roll: r.roll }), ...riderLines(t, usedDieRiders(ch))]);
    };
    return (
      <View style={{ gap: Space.xs }}>
        <T kind="muted">{t('bard.dieLine', { die, minutes: inspirationMinutes(ch) })}</T>
        <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button label={t('bard.give')} disabled={biLeft < 1} onPress={give} style={small} />
          <Button kind="secondary" label={t('bard.rollDie', { die })} onPress={rollIt} style={small} />
          {regainButton}
        </Row>
      </View>
    );
  }

  if (isFontOfInspiration(feature) && regainButton) return <Row style={{ justifyContent: 'flex-end' }}>{regainButton}</Row>;

  // Mantle of Inspiration (2024): twice the die in Temporary Hit Points for each chosen creature.
  if (isMantleOfInspiration2024(feature)) {
    const use = () =>
      confirmThen(t('turn.useTitle'), t('featureUse.spendsOther', { amount: 1, name: bi?.name ?? '', left: biLeft - 1 }), t('turn.use'), t('common.cancel'), () => {
        const r = mantleOfInspiration(ch);
        if (!r) return report([t('featureUse.noneLeft', { name: bi?.name ?? feature.name })]);
        save(r.character);
        report([t('bard.mantle', { name: feature.name, die: r.die, roll: r.roll, temp: r.temp, creatures: r.creatures })]);
      }, false);
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button label={t('bard.mantleButton', { die })} disabled={biLeft < 1} onPress={use} style={small} />
      </Row>
    );
  }

  // Peerless Skill (2024): the roll still failed, so the use comes back.
  if (refundsWhenFailed(feature)) {
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button
          kind="secondary"
          label={t('bard.refund')}
          disabled={!bi?.uses || bi.uses.used === 0}
          onPress={() => {
            save(refundInspiration(ch));
            report([t('bard.refunded', { name: feature.name, left: biLeft + 1 })]);
          }}
          style={small}
        />
      </Row>
    );
  }

  // Spirits from Beyond, Tales from Beyond: spend a use and roll on the table (twice with Mystical Connection).
  if (isSpiritTable(feature)) {
    const rollTable = (free: boolean) => {
      const r = rollSpiritTable(ch, feature, free);
      if (!r) return report([t('featureUse.noneLeft', { name: bi?.name ?? feature.name })]);
      if (!free) save(r.character);
      report([t('bard.table', { name: feature.name, rolls: r.rolls.join(', ') }), ...r.lines, ...(r.rolls.length > 1 ? [t(r.anyLine ? 'bard.tableAny' : 'bard.tablePick')] : [])]);
    };
    const count = tableRollCount(ch);
    return (
      <View style={{ gap: Space.xs }}>
        <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button
            label={t(count > 1 ? 'bard.tableTwice' : 'bard.tableRoll', { die })}
            disabled={biLeft < 1}
            onPress={() => confirmThen(t('turn.useTitle'), t('featureUse.spendsOther', { amount: 1, name: bi?.name ?? '', left: biLeft - 1 }), t('turn.use'), t('common.cancel'), () => rollTable(false), false)}
            style={small}
          />
          {freeTableDie(ch) ? <Button kind="secondary" label={t('bard.tableFree')} onPress={() => rollTable(true)} style={small} /> : null}
        </Row>
      </View>
    );
  }

  if (feature.name === 'Mystical Connection') return <T kind="muted">{t(freeTableDie(ch) ? 'bard.connectionD6' : 'bard.connectionTwice')}</T>;

  // Leading Evasion: a DEX save, no damage on a success and half on a failure.
  if (feature.name === 'Leading Evasion') {
    const roll = (success: boolean) => t(leadingEvasionTaken(success) === 'none' ? 'bard.evasionNone' : 'bard.evasionHalf');
    return (
      <View style={{ gap: Space.xs }}>
        <T kind="muted">{`${roll(true)} · ${roll(false)}`}</T>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button kind="secondary" label={t('bard.dexSave')} onPress={() => report([...rollTest(t, t('bard.dexSaveLabel'), savingThrow(ch, 'dex')), t('bard.evasionShare')])} style={small} />
        </Row>
      </View>
    );
  }

  // Countercharm (2024): the failed save against Charmed or Frightened again, with Advantage (the 2014 one is an effect).
  if (feature.name === 'Countercharm' && /\breroll/i.test(feature.description ?? '')) {
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('bard.countercharm')} onPress={() => report([...rollTest(t, t('bard.countercharmLabel'), { ...savingThrow(ch, 'wis'), mode: 'advantage' }), t('bard.countercharmOther')])} style={small} />
      </Row>
    );
  }

  if (feature.name === 'Performance of Creation' || feature.name === 'Creative Crescendo') {
    const perf = ch.features.find((f) => f.name === 'Performance of Creation');
    if (!perf) return null;
    const x = creationInfo(ch, perf);
    return <T kind="muted">{t(x.untilNextTurn ? 'bard.creationPlaytest' : x.gp ? 'bard.creation' : 'bard.creationNoLimit', { gp: x.gp ?? 0, size: t(`bard.size.${x.size}`), hours: x.hours, count: x.count })}</T>;
  }

  if (feature.name === 'Animating Performance') {
    const x = dancingItem(ch, feature);
    return <T kind="muted">{t('bard.dancingItem', { ac: x.ac, hp: x.hp, attack: formatModifier(x.attack), damage: x.damage })}</T>;
  }

  if (feature.name === 'Ancient Companion') {
    const x = loreholdStatue(ch);
    return <T kind="muted">{t('bard.statue', { ac: x.ac, acWarrior: x.acWarrior, hp: x.hp, attack: formatModifier(x.attack), damage: x.damage, temp: x.healerTemp })}</T>;
  }

  if (feature.name === 'Lessons of the Past') return <T kind="muted">{t('bard.lessons', { hp: lessonsHealerHp(ch) })}</T>;

  if (feature.name === 'Bardic Versatility') {
    const v = nextVersatility(ch);
    return <T kind="muted">{v.now ? t('bard.versatilityNow') : v.next ? t('bard.versatilityNext', { level: v.next }) : t('bard.versatilityDone')}</T>;
  }

  // Features that add to a given or used die: shown with those buttons on Bardic Inspiration.
  const rider = RIDER_OF[feature.name] ?? (/^Moon's Inspiration$/.test(feature.name) ? 'inspiredEclipse' : undefined);
  if (rider) return <T kind="muted">{t('bard.riderHint', { text: t(`bard.rider.${rider}`) })}</T>;

  // Blessing of Moonlight: 2d4 for another creature each time one fails its save against your Moonbeam.
  if (feature.name === 'Blessing of Moonlight') {
    const heal = () => {
      const r = rollDice('2d4');
      report([t('bard.moonlightHeal', { name: feature.name, total: r.total })]);
    };
    return (
      <View style={{ gap: Space.xs }}>
        <T kind="muted">{t('bard.castHint.moonlight')}</T>
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button kind="secondary" label={t('bard.moonlightButton')} onPress={heal} style={small} />
        </Row>
      </View>
    );
  }

  // Reminders the Spells tab shows after a matching cast.
  if (CAST_HINT[feature.name]) return <T kind="muted">{t(CAST_HINT[feature.name])}</T>;
  return null;
}

const CAST_HINT: Record<string, 'bard.castHint.beguiling' | 'bard.castHint.battleMagic' | 'bard.castHint.words' | 'bard.castHint.extraD6'> = {
  'Beguiling Magic': 'bard.castHint.beguiling',
  'Battle Magic': 'bard.castHint.battleMagic',
  'Words of Creation': 'bard.castHint.words',
  'Empowered Channeling': 'bard.castHint.extraD6',
  'Spiritual Focus (Empowered)': 'bard.castHint.extraD6',
};

/** The lines the Spells tab adds after a cast (Beguiling Magic's save, Empowered Channeling's d6…). */
export function bardCastLines(t: SheetContext['t'], notes: { key: string; feature: Feature; roll?: number }[], dcOf: (f: Feature) => number | undefined): string[] {
  return notes.map((n) => t(`bard.cast.${n.key as 'battleMagic'}`, { name: n.feature.name, roll: n.roll ?? 0, dc: dcOf(n.feature) ?? '—' }));
}

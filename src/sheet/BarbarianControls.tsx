import { View } from 'react-native';

import { canRelentlessRage, isRageEffect, isWildSurge, rageChoices, rageEffect, rageOption, relentlessRageDc, rollDie, savingThrow, setRageOption, applyRelentlessRage, wildSurgeLine, wildSurgeRolls, type Feature } from '@/rules';
import { Button, Chip, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

/**
 * Barbarian buttons a plain Use can't do: the choices made for the current Rage (Rage of the Wilds,
 * Storm Aura, Form of the Beast…), Relentless Rage's CON save with its rising DC, and the Wild Surge
 * table. Renders nothing for other features.
 */
export function BarbarianControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report } = ctx;

  // The Rage's choices, shown on the Rage while it is on.
  const rage = rageEffect(ch);
  if (rage && /^rage$/i.test(feature.name) && rage.id === `feature:${feature.id}`) {
    const choices = rageChoices(ch);
    if (!choices.length) return null;
    return (
      <View style={{ gap: Space.xs }}>
        <T kind="label">{t('barbarian.thisRage')}</T>
        {choices.map(({ group, options }) => {
          const picked = rageOption(rage, group);
          return (
            <Row key={group} style={{ flexWrap: 'wrap' }}>
              <T kind="muted">{t(`barbarian.group.${group}`)}</T>
              {options.map((o) => (
                <Chip
                  key={o}
                  label={t(`barbarian.option.${o as 'bear'}`)}
                  selected={picked === o}
                  onPress={() => {
                    const next = picked === o ? undefined : o;
                    save(setRageOption(ch, group, next));
                    report([next ? t('barbarian.picked', { group: t(`barbarian.group.${group}`), option: t(`barbarian.option.${next as 'bear'}`) }) : t('barbarian.cleared', { group: t(`barbarian.group.${group}`) })]);
                  }}
                />
              ))}
            </Row>
          );
        })}
      </View>
    );
  }

  // Relentless Rage: the CON save at 0 Hit Points, DC 10 and +5 each use until a rest.
  if (feature.name === 'Relentless Rage') {
    const dc = relentlessRageDc(ch);
    const ready = canRelentlessRage(ch);
    const roll = () => {
      let total = 0;
      const lines = rollTest(t, t('barbarian.relentlessSave'), savingThrow(ch, 'con'), (_n, sum) => {
        total = sum;
      });
      const r = applyRelentlessRage(ch, total);
      save(r.character);
      const down = r.character.effects?.some(isRageEffect) ? 'barbarian.relentlessDownStays' : 'barbarian.relentlessDown';
      report([...lines, r.success ? t('barbarian.relentlessUp', { name: feature.name, hp: r.hp }) : t(down, { name: feature.name, dc: r.dc })]);
    };
    return (
      <View style={{ gap: Space.xs }}>
        <T kind="muted">{t('barbarian.relentlessDc', { dc })}</T>
        {ready ? null : <T kind="muted">{t('barbarian.relentlessWhen')}</T>}
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button label={t('barbarian.relentlessRoll', { dc })} disabled={!ready} onPress={roll} />
        </Row>
      </View>
    );
  }

  // Wild Surge: roll on the table (twice with Controlled Surge).
  if (isWildSurge(feature)) {
    const surge = () => {
      const rolls = Array.from({ length: wildSurgeRolls(ch) }, () => rollDie(8));
      const lines = rolls.map((n) => t('barbarian.surge', { roll: n, text: wildSurgeLine(feature, n) ?? '' }));
      report(rolls.length > 1 ? [...lines, t('barbarian.surgePick')] : lines);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('barbarian.surgeRoll')} onPress={surge} />
      </Row>
    );
  }
  return null;
}

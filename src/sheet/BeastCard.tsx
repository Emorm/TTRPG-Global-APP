/** A Beast's stat block, compact enough to read at the table: numbers first, then traits and actions. */
import { StyleSheet, Text, View } from 'react-native';

import type { BeastDef, StatBlockEntry } from '@/content/types';
import { useI18n } from '@/i18n';
import { ABILITIES, abilityModifier, beastSpeeds, formatModifier, naturalD20, roll, rollD20 } from '@/rules';
import { RulesText } from '@/ui/RulesText';
import { TERM_STYLE, TermText, useExplain } from '@/ui/Terms';
import { Radius, Space, useColors } from '@/ui/theme';

/** "2d10 + 4 Piercing" → "2d10+4" (the dice part of a stat block's damage). */
export function damageDice(damage: string): string | undefined {
  const m = /^\s*(\d+d\d+(?:\s*[+−-]\s*\d+)?|\d+)/.exec(damage);
  return m ? m[1].replace(/\s+/g, '').replace('−', '-') : undefined;
}

export function BeastStats({ beast }: { beast: BeastDef }) {
  const { t } = useI18n();
  const c = useColors();
  const explain = useExplain();
  // Its attacks roll: the result shows in the explanation panel, so it works in the Compendium too.
  const rollHit = (e: StatBlockEntry) => {
    const r = rollD20(e.toHit ?? 0);
    const nat = naturalD20(r);
    explain({ title: `${beast.name}: ${e.name}`, text: t('beastRoll.hit', { total: r.total, d20: nat ?? '?', mod: formatModifier(e.toHit ?? 0) }) + (nat === 20 ? ` ${t('beastRoll.crit')}` : nat === 1 ? ` ${t('beastRoll.miss')}` : '') });
  };
  const rollDamage = (e: StatBlockEntry) => {
    const dice = e.damage ? damageDice(e.damage) : undefined;
    if (!dice) return;
    const r = roll(dice);
    const rolls = r.terms.flatMap((x) => x.rolls).join(', ');
    explain({ title: `${beast.name}: ${e.name}`, text: t('beastRoll.damage', { total: r.total, damage: e.damage ?? '', rolls }) });
  };
  const line = (label: string, value?: string) =>
    value ? (
      <Text style={{ color: c.text, fontSize: 14 }}>
        <Text style={{ fontWeight: '700' }}>{label} </Text>
        {value}
      </Text>
    ) : null;
  const entries = (title: string, list?: StatBlockEntry[]) =>
    list?.length ? (
      <View style={{ gap: Space.xs }}>
        <Text style={[styles.section, { color: c.accent, borderBottomColor: c.border }]}>{title}</Text>
        {list.map((e, i) => (
          <Text key={i} style={{ color: c.text, fontSize: 14, lineHeight: 20 }}>
            <Text style={{ fontWeight: '700' }}>{e.name}. </Text>
            {e.toHit !== undefined ? (
              <Text accessibilityRole="button" onPress={() => rollHit(e)} style={[{ fontWeight: '700' }, TERM_STYLE]}>{`🎲${formatModifier(e.toHit)}`}</Text>
            ) : null}
            {e.toHit !== undefined ? ' ' : null}
            {e.damage ? (
              <Text accessibilityRole="button" onPress={damageDice(e.damage) ? () => rollDamage(e) : undefined} style={[{ fontWeight: '700', color: c.danger }, damageDice(e.damage) ? TERM_STYLE : null]}>
                {e.damage}
              </Text>
            ) : null}
            {e.damage ? '. ' : null}
            <RulesText text={e.text} style={{ fontSize: 14, lineHeight: 20 }} />
          </Text>
        ))}
      </View>
    ) : null;

  return (
    <View style={{ gap: Space.sm }}>
      <View style={styles.abilities}>
        {ABILITIES.map((a) => (
          <View key={a} style={[styles.ability, { borderColor: c.border, backgroundColor: c.surface }]}>
            <Text style={{ color: c.muted, fontSize: 11, fontWeight: '700' }}>{a.toUpperCase()}</Text>
            <Text style={{ color: c.text, fontSize: 16, fontWeight: '800' }}>{formatModifier(abilityModifier(beast.abilities[a]))}</Text>
            <Text style={{ color: c.muted, fontSize: 11 }}>{beast.abilities[a]}</Text>
          </View>
        ))}
      </View>
      {line(t('wildShape.speed'), beastSpeeds(beast))}
      {line(t('wildShape.saves'), beast.saves)}
      {line(t('wildShape.skills'), beast.skills)}
      {beast.senses ? (
        <Text style={{ color: c.text, fontSize: 14 }}>
          <Text style={{ fontWeight: '700' }}>{`${t('wildShape.senses')} `}</Text>
          <TermText text={beast.senses} style={{ fontSize: 14 }} />
        </Text>
      ) : null}
      {entries(t('wildShape.traits'), beast.traits)}
      {entries(t('wildShape.actions'), beast.actions)}
      {entries(t('wildShape.bonusActions'), beast.bonusActions)}
      {entries(t('wildShape.reactions'), beast.reactions)}
    </View>
  );
}

const styles = StyleSheet.create({
  abilities: { flexDirection: 'row', gap: Space.xs },
  ability: { flex: 1, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.sm, paddingVertical: 4 },
  section: { fontSize: 13, fontWeight: '800', textTransform: 'uppercase', borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 2 },
});

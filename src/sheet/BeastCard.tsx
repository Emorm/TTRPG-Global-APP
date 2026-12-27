/** A Beast's stat block, compact enough to read at the table: numbers first, then traits and actions. */
import { StyleSheet, Text, View } from 'react-native';

import type { BeastDef, StatBlockEntry } from '@/content/types';
import { useI18n } from '@/i18n';
import { ABILITIES, abilityModifier, beastSpeeds, formatModifier } from '@/rules';
import { Radius, Space, useColors } from '@/ui/theme';

export function BeastStats({ beast }: { beast: BeastDef }) {
  const { t } = useI18n();
  const c = useColors();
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
            {e.toHit !== undefined ? <Text style={{ fontWeight: '700' }}>{`${formatModifier(e.toHit)} `}</Text> : null}
            {e.damage ? <Text style={{ fontWeight: '700', color: c.danger }}>{`${e.damage}. `}</Text> : null}
            {e.text}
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
      {line(t('wildShape.senses'), beast.senses)}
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

import { Pressable, View } from 'react-native';

import {
  ABILITIES,
  autoFailsSave,
  formatModifier,
  saveBonus,
  savingThrow,
  skillBonus,
  skillCheck,
  SKILL_LIST,
  SKILLS,
  type ProficiencyLevel,
} from '@/rules';
import { Card, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';
import { ToolsCard } from './ToolsCard';
import { useExplain } from '@/ui/Terms';

/** ○ none, ● proficient, ◆ Expertise. Shape + label, not colour alone. */
function ProfMark({ level }: { level: ProficiencyLevel }) {
  const c = useColors();
  const glyph = level === 2 ? '◆' : level === 1 ? '●' : '○';
  return <T style={{ color: level ? c.accent : c.muted, width: 20, textAlign: 'center' }}>{glyph}</T>;
}

export function RollRow({ label, sub, bonus, level, onPress, onLongPress }: { label: string; sub: string; bonus: number; level: ProficiencyLevel; onPress: () => void; onLongPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${formatModifier(bonus)}`}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: Space.sm,
        minHeight: 44,
        paddingHorizontal: Space.xs,
        backgroundColor: pressed ? c.surfaceAlt : 'transparent',
        borderRadius: 8,
      })}>
      <ProfMark level={level} />
      <View style={{ flex: 1 }}>
        <T>{label}</T>
      </View>
      <T kind="muted" style={{ width: 44 }}>
        {sub}
      </T>
      <T kind="big" style={{ fontSize: 18, minWidth: 40, textAlign: 'right' }}>
        {formatModifier(bonus)}
      </T>
    </Pressable>
  );
}

export function SavingThrows({ ctx }: { ctx: SheetContext }) {
  const { ch, t, report } = ctx;
  return (
    <Card title={t('sheet.savingThrows')}>
      {ABILITIES.map((a) => (
        <RollRow
          key={a}
          label={t(`abilityNames.${a}`)}
          sub={t(`abilities.${a}`)}
          bonus={saveBonus(ch, a)}
          level={ch.savingThrows.includes(a) ? 1 : 0}
          onPress={() => {
            const label = `${t(`abilities.${a}`)} ${t('sheet.savingThrowOne')}`;
            const fail = autoFailsSave(ch, a);
            report(fail ? [t('sheet.autoFail', { label, reason: t(`conditions.${fail}.name`) })] : rollTest(t, label, savingThrow(ch, a)));
          }}
        />
      ))}
    </Card>
  );
}

export function SkillsTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, report } = ctx;
  const explain = useExplain();
  const sortedSkills = [...SKILL_LIST].sort((a, b) => t(`skills.${a}`).localeCompare(t(`skills.${b}`)));

  return (
    <>
    <Card title={t('sheet.tabSkills')}>
      {sortedSkills.map((s) => (
        <RollRow
          key={s}
          label={t(`skills.${s}`)}
          sub={t(`abilities.${SKILLS[s]}`)}
          bonus={skillBonus(ch, s)}
          level={ch.skills[s] ?? 0}
          onPress={() => report(rollTest(t, t(`skills.${s}`), skillCheck(ch, s)))}
          onLongPress={() =>
            explain({
              title: t(`skills.${s}`),
              text: t('glossary.skillText', {
                skill: t(`skills.${s}`),
                covers: t(`print.skillHints.${s}`),
                ability: t(`abilities.${SKILLS[s]}`),
                training: t(`glossary.skillLevel.l${ch.skills[s] ?? 0}`),
              }),
            })
          }
        />
      ))}
      <T kind="muted">{t('glossary.skillsLongPress')}</T>
    </Card>
    <ToolsCard ctx={ctx} />
    </>
  );
}

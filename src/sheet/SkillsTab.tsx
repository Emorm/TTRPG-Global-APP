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
  toolCheck,
  toolEntries,
  type ProficiencyLevel,
} from '@/rules';
import { useLibrary } from '@/builder/useLibrary';
import { Card, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

/** ○ none, ● proficient, ◆ Expertise. Shape + label, not colour alone. */
function ProfMark({ level }: { level: ProficiencyLevel }) {
  const c = useColors();
  const glyph = level === 2 ? '◆' : level === 1 ? '●' : '○';
  return <T style={{ color: level ? c.accent : c.muted, width: 20, textAlign: 'center' }}>{glyph}</T>;
}

function RollRow({ label, sub, bonus, level, onPress }: { label: string; sub: string; bonus: number; level: ProficiencyLevel; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${formatModifier(bonus)}`}
      onPress={onPress}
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
            const label = `${t(`abilities.${a}`)} ${t('sheet.savingThrows')}`;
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
  const lib = useLibrary();
  const sortedSkills = [...SKILL_LIST].sort((a, b) => t(`skills.${a}`).localeCompare(t(`skills.${b}`)));
  const tools = toolEntries(ch, Object.values(lib.items).filter((d) => d.category === 'tool'));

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
        />
      ))}
    </Card>
    {tools.length ? (
      <Card title={t('tools.title')}>
        <T kind="muted">{t('tools.hint')}</T>
        {tools.map((tool) =>
          tool.ability ? (
            <RollRow
              key={tool.name}
              label={tool.name}
              sub={t(`abilities.${tool.ability}`)}
              bonus={toolCheck(ch, tool.ability).modifier}
              level={1}
              onPress={() => report(rollTest(t, tool.name, toolCheck(ch, tool.ability!)))}
            />
          ) : (
            <T key={tool.name}>{tool.name}</T>
          ),
        )}
      </Card>
    ) : null}
    </>
  );
}

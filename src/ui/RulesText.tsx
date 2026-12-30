import type { StyleProp, TextStyle } from 'react-native';
import { Text } from 'react-native';

import { highlightRules, type HighlightKind } from '@/rules';
import { glossaryId, splitTerms } from '@/rules/glossary';
import { T, type TextKind } from './kit';
import { TERM_STYLE, useExplain } from './Terms';
import { useColors, type Palette } from './theme';

const COLOR: Record<HighlightKind, keyof Palette> = { roll: 'hlRoll', action: 'hlAction', condition: 'hlCondition', damage: 'hlDamage', concentration: 'hlConcentration', healing: 'hlHealing' };
/** Bold like the docs: rolls, action types and Concentration. */
const BOLD: Partial<Record<HighlightKind, true>> = { roll: true, action: true, concentration: true };

/**
 * Rules text with rolls, actions, conditions, damage, Concentration and healing picked out in colour.
 * Game terms (conditions, action types, Advantage, Resistance, Short Rest…) can be tapped to read
 * what they mean.
 */
export function RulesText({ text, kind, style }: { text: string; kind?: TextKind; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  const explain = useExplain();
  const pieces = highlightRules(text);
  return (
    <T kind={kind} style={style}>
      {pieces.map((p, i) => {
        if (p.kind) {
          const term = glossaryId(p.text);
          return (
            <Text
              key={i}
              accessibilityRole={term ? 'link' : undefined}
              onPress={term ? () => explain(term) : undefined}
              style={[{ color: c[COLOR[p.kind]], fontWeight: BOLD[p.kind] ? '700' : '500' }, term ? TERM_STYLE : null]}>
              {p.text}
            </Text>
          );
        }
        return splitTerms(p.text).map((s, j) =>
          s.term ? (
            <Text key={`${i}-${j}`} accessibilityRole="link" onPress={() => explain(s.term!)} style={TERM_STYLE}>
              {s.text}
            </Text>
          ) : (
            s.text
          ),
        );
      })}
    </T>
  );
}

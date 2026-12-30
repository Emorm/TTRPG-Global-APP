import type { StyleProp, TextStyle } from 'react-native';
import { Text } from 'react-native';

import { highlightRules, type HighlightKind } from '@/rules';
import { T, type TextKind } from './kit';
import { useColors, type Palette } from './theme';

const COLOR: Record<HighlightKind, keyof Palette> = { roll: 'hlRoll', action: 'hlAction', condition: 'hlCondition', damage: 'hlDamage', concentration: 'hlConcentration', healing: 'hlHealing' };
/** Bold like the docs: rolls, action types and Concentration. */
const BOLD: Partial<Record<HighlightKind, true>> = { roll: true, action: true, concentration: true };

/** Rules text with rolls, actions, conditions, damage, Concentration and healing picked out in colour. */
export function RulesText({ text, kind, style }: { text: string; kind?: TextKind; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  const pieces = highlightRules(text);
  return (
    <T kind={kind} style={style}>
      {pieces.map((p, i) =>
        p.kind ? (
          <Text key={i} style={{ color: c[COLOR[p.kind]], fontWeight: BOLD[p.kind] ? '700' : '500' }}>
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </T>
  );
}

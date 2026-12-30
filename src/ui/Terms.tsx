/**
 * Tappable game terms: tap "Prone", "Bonus Action" or "Finesse" anywhere and a panel says what it
 * means. One panel for the whole app, opened through `useExplain()`.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import { Text } from 'react-native';

import { useI18n, type TKey } from '@/i18n';
import { GLOSSARY, splitTerms } from '@/rules/glossary';
import { Panel, T, type TextKind } from './kit';

/** Open the explanation of a glossary term, or of any title and text. */
type Explain = (what: string | { title: string; text: string }) => void;

const ExplainContext = createContext<Explain>(() => {});

export function ExplainProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [shown, setShown] = useState<{ title: string; text: string }>();
  const explain = useCallback<Explain>(
    (what) => {
      if (typeof what !== 'string') return setShown(what);
      const g = GLOSSARY[what];
      if (g) setShown({ title: t(g.name as TKey), text: t(g.text as TKey) });
    },
    [t],
  );
  return (
    <ExplainContext.Provider value={explain}>
      {children}
      <Panel visible={!!shown} title={shown?.title ?? ''} onClose={() => setShown(undefined)}>
        <T>{shown?.text ?? ''}</T>
      </Panel>
    </ExplainContext.Provider>
  );
}

export function useExplain(): Explain {
  return useContext(ExplainContext);
}

/** Style of a tappable term inside running text: a dotted underline, so it reads as a link. */
export const TERM_STYLE: TextStyle = { textDecorationLine: 'underline', textDecorationStyle: 'dotted' };

/**
 * Text whose game terms can be tapped. `properties` also links weapon properties and masteries (for
 * lines like "1d8 Slashing, Finesse, Light, mastery Nick").
 */
export function TermText({ text, properties, kind, style }: { text: string; properties?: boolean; kind?: TextKind; style?: StyleProp<TextStyle> }) {
  const explain = useExplain();
  const pieces = useMemo(() => splitTerms(text, properties), [text, properties]);
  return (
    <T kind={kind} style={style}>
      {pieces.map((p, i) =>
        p.term ? (
          <Text key={i} accessibilityRole="link" onPress={() => explain(p.term!)} style={TERM_STYLE}>
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </T>
  );
}

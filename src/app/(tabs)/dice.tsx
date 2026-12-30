import { useState } from 'react';
import { View } from 'react-native';

import { useI18n } from '@/i18n';
import { DiceParseError, naturalD20, roll, type RollResult } from '@/rules';
import { Button, Card, Chip, Field, Row, Screen, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

type Mode = 'normal' | 'advantage' | 'disadvantage';
const QUICK = [4, 6, 8, 10, 12, 20, 100];
const HISTORY_LIMIT = 30;

/** Turn the leading single d20 into 2d20kh1 / 2d20kl1 for advantage / disadvantage. */
function withMode(expression: string, mode: Mode): string {
  if (mode === 'normal') return expression;
  return expression.replace(/^\s*(1?)d20(?![\dk])/i, mode === 'advantage' ? '2d20kh1' : '2d20kl1');
}

function describeRoll(r: RollResult): string {
  return r.terms
    .map((t) => {
      if (t.term.kind === 'const') return `${t.term.sign < 0 ? '−' : '+'} ${t.term.value}`;
      const dice = t.rolls.map((v, i) => (t.kept.includes(i) ? String(v) : `(${v})`)).join(', ');
      return `${t.term.sign < 0 ? '− ' : ''}${t.term.count}d${t.term.sides} [${dice}]`;
    })
    .join(' ');
}

export default function DiceScreen() {
  const { t } = useI18n();
  const c = useColors();
  const [expression, setExpression] = useState('1d20');
  const [mode, setMode] = useState<Mode>('normal');
  const [history, setHistory] = useState<RollResult[]>([]);
  const [error, setError] = useState(false);

  function doRoll(expr: string) {
    try {
      const r = roll(withMode(expr, mode));
      setHistory((h) => [r, ...h].slice(0, HISTORY_LIMIT));
      setError(false);
    } catch (e) {
      if (e instanceof DiceParseError) setError(true);
      else throw e;
    }
  }

  const latest = history[0];
  const nat = latest ? naturalD20(latest) : undefined;

  return (
    <Screen tabs title={t('tabs.dice')}>
      <Card>
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: Space.xs, minHeight: 110, justifyContent: 'center' }}>
          {latest ? (
            <>
              <T kind="big" style={{ fontSize: 64, lineHeight: 72, color: nat === 20 ? c.gold : nat === 1 ? c.danger : c.text }}>
                {latest.total}
              </T>
              <T kind="muted">
                {latest.expression}: {describeRoll(latest)}
              </T>
              {latest.terms.some((x) => x.kept.length < x.rolls.length) ? <T kind="muted">{t('dice.droppedHint')}</T> : null}
              {nat === 20 ? <T style={{ color: c.gold, fontWeight: '700' }}>{t('dice.crit')}</T> : null}
              {nat === 1 ? <T style={{ color: c.danger, fontWeight: '700' }}>{t('dice.fumble')}</T> : null}
            </>
          ) : (
            <T kind="muted">d20</T>
          )}
        </View>
      </Card>

      <Row>
        {(['normal', 'advantage', 'disadvantage'] as const).map((m) => (
          <Chip key={m} label={t(`dice.${m}`)} selected={mode === m} onPress={() => setMode(m)} />
        ))}
      </Row>

      <Row>
        {QUICK.map((sides) => (
          <Button key={sides} kind="secondary" label={`d${sides}`} onPress={() => doRoll(`1d${sides}`)} style={{ minWidth: 64 }} />
        ))}
      </Row>

      <Card>
        <Field
          label={t('dice.expression')}
          placeholder={t('dice.expressionPlaceholder')}
          value={expression}
          onChangeText={setExpression}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={() => doRoll(expression)}
          returnKeyType="go"
        />
        {error ? <T style={{ color: c.danger }}>{t('dice.invalid')}</T> : null}
        <Button label={t('dice.roll')} onPress={() => doRoll(expression)} />
      </Card>

      {history.length > 1 ? (
        <Card title={t('dice.history')}>
          {history.slice(1).map((r, i) => (
            <Row key={i} style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <T kind="muted" style={{ flexShrink: 1 }}>
                {r.expression}: {describeRoll(r)}
              </T>
              <T kind="big" style={{ fontSize: 18 }}>
                {r.total}
              </T>
            </Row>
          ))}
          <Button kind="secondary" label={t('dice.clear')} onPress={() => setHistory([])} />
        </Card>
      ) : null}
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';

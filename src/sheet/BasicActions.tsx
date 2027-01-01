/** The actions everyone has (2024): what each does, the Grapple / Shove DC, and checks to roll for Hide and escaping a grapple. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { TKey } from '@/i18n';
import { attackTest, grappleDc, improvisedAttack, skillCheck } from '@/rules';
import { Button, Card, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

const ACTIONS = ['grapple', 'improvised', 'dash', 'disengage', 'dodge', 'help', 'hide', 'influence', 'ready', 'search', 'study', 'utilize', 'magic'] as const;
type Basic = (typeof ACTIONS)[number];

export function BasicActions({ ctx }: { ctx: SheetContext }) {
  const { ch, t, report } = ctx;
  const c = useColors();
  const [open, setOpen] = useState<Basic>();
  const name = (a: Basic) => (a === 'grapple' ? t('print.ref.grappleTitle') : a === 'improvised' ? t('basicActions.improvisedName') : t(`print.ref.${a}Name` as TKey));
  const improvised = improvisedAttack(ch);
  const rollImprovised = () => {
    const test = attackTest(ch, improvised);
    if (test) report(rollTest(t, t('attacks.rollHit', { name: t('basicActions.improvisedName') }), test));
  };
  const roll = (skill: 'stealth' | 'athletics' | 'acrobatics') => report(rollTest(t, t(`skills.${skill}`), skillCheck(ch, skill)));

  return (
    <Card title={t('basicActions.title')}>
      <T kind="muted">{t('basicActions.hint')}</T>
      {ACTIONS.map((a) => {
        const expanded = open === a;
        return (
          <View key={a} style={{ borderRadius: Radius.md, backgroundColor: expanded ? c.surfaceAlt : 'transparent' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => setOpen(expanded ? undefined : a)}
              style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.sm }}>
              <T style={{ fontWeight: '700' }}>{a === 'grapple' ? `${name(a)} · ${t('common.dc', { dc: grappleDc(ch) })}` : name(a)}</T>
            </Pressable>
            {expanded ? (
              <View style={{ gap: Space.xs, padding: Space.sm, paddingTop: 0 }}>
                <T>{a === 'improvised' ? t('basicActions.improvised', { bonus: improvised.bonus, damage: improvised.damage }) : t(`print.ref.${a}` as TKey)}</T>
                {a === 'improvised' ? (
                  <Row>
                    <Button kind="secondary" label={t('basicActions.rollToHit')} onPress={rollImprovised} />
                  </Row>
                ) : null}
                {a === 'grapple' ? (
                  <>
                    <T kind="muted">{t('basicActions.grappleDc', { dc: grappleDc(ch) })}</T>
                    <T kind="muted">{t('basicActions.escape')}</T>
                    <Row>
                      <Button kind="secondary" label={t('skills.athletics')} onPress={() => roll('athletics')} />
                      <Button kind="secondary" label={t('skills.acrobatics')} onPress={() => roll('acrobatics')} />
                    </Row>
                  </>
                ) : null}
                {a === 'hide' ? (
                  <Row>
                    <Button kind="secondary" label={t('skills.stealth')} onPress={() => roll('stealth')} />
                  </Row>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

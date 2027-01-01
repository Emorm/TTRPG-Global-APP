/**
 * Wizard school features on the Actions tab: the Abjurer's Arcane Ward (its Hit Points, and a spell
 * slot spent as a Bonus Action to restore it) and the Diviner's Portent dice (rolled after a Long
 * Rest, each used once in place of a D20 Test).
 */
import { slotsAvailable, spellSlots } from '@/rules/spellcasting';
import { portentDice, rollPortent, spendSlotOnWard, spendPortent, wardHp } from '@/rules/wizardSchools';
import { Button, Card, Chip, Row, T } from '@/ui/kit';

import type { SheetContext } from './context';

export function WizardSchoolCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const ward = wardHp(ch);
  const dice = portentDice(ch);
  if (!ward && !dice) return null;
  const slots = spellSlots(ch)
    .map((_, i) => i + 1)
    .filter((lvl) => slotsAvailable(ch, lvl) > 0);

  return (
    <>
      {ward ? (
        <Card title={`🛡 ${t('wizard.ward.title')}`}>
          <T kind="big">{ward.up ? `${ward.hp} / ${ward.max}` : t('wizard.ward.down')}</T>
          <T kind="muted">{ward.up ? t('wizard.ward.hint') : t('wizard.ward.raiseHint', { max: ward.max })}</T>
          {ward.up && ward.hp < ward.max && slots.length ? (
            <>
              <T kind="label">{t('wizard.ward.spendSlot')}</T>
              <Row>
                {slots.map((lvl) => (
                  <Chip
                    key={lvl}
                    label={t('wizard.ward.slotChip', { level: lvl, amount: Math.min(2 * lvl, ward.max - ward.hp) })}
                    onPress={() => {
                      const next = spendSlotOnWard(ch, lvl);
                      if (!next) return;
                      save(next);
                      report([t('wizard.ward.restored', { hp: wardHp(next)!.hp })]);
                    }}
                  />
                ))}
              </Row>
            </>
          ) : null}
        </Card>
      ) : null}
      {dice ? (
        <Card title={`🔮 ${t('wizard.portent.title')}`}>
          {ch.portent === undefined ? (
            <>
              <T kind="muted">{t('wizard.portent.rollHint', { count: dice })}</T>
              <Button label={t('wizard.portent.roll', { count: dice })} onPress={() => save(rollPortent(ch))} />
            </>
          ) : ch.portent.length ? (
            <>
              <T kind="muted">{t('wizard.portent.useHint')}</T>
              <Row>
                {ch.portent.map((n, i) => (
                  <Chip
                    key={`${i}-${n}`}
                    label={`🎲 ${n}`}
                    onPress={() => {
                      save(spendPortent(ch, i));
                      report([t('wizard.portent.used', { number: n })]);
                    }}
                  />
                ))}
              </Row>
            </>
          ) : (
            <T kind="muted">{t('wizard.portent.allUsed')}</T>
          )}
        </Card>
      ) : null}
    </>
  );
}

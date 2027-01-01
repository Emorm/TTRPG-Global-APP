import { useLibrary } from '@/builder/useLibrary';
import {
  attackTest,
  canShapeForSlot,
  cosmicOmen,
  rollDie,
  formatModifier,
  natureMagician,
  natureMagicianOptions,
  resurgenceSlots,
  slotForWildShape,
  spellAttackBonus,
  spendUses,
  usesLeft,
  wildShapeForSlot,
  wildShapePool,
  type Feature,
} from '@/rules';
import { applyBuild, setChoice } from '@/rules/builder';
import { Button, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

const small = { minHeight: 36, paddingHorizontal: Space.sm };

/**
 * Druid buttons a plain Use can't do: Wild Resurgence (a slot for a Wild Shape use, a Wild Shape use
 * for a level 1 slot), Nature Magician (Wild Shape uses into one slot), the Starry Form Archer's spell
 * attack and Oceanic Gift's second Wild Shape use. Renders nothing for other features.
 */
export function DruidControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report } = ctx;
  const pool = wildShapePool(ch);
  const lib = useLibrary();

  if (cosmicOmen(feature, 2)) {
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button
          kind="secondary"
          label={t('druid.omenRoll')}
          style={small}
          onPress={() => {
            const d6 = rollDie(6);
            const o = cosmicOmen(feature, d6)!;
            const name = t(o.omen === 'weal' ? 'druid.omenWeal' : 'druid.omenWoe');
            if (o.key && ch.build) save(applyBuild(ch, setChoice(ch.build, o.key, [o.omen]), lib));
            report([t('druid.omenRolled', { roll: d6, omen: name })]);
          }}
        />
      </Row>
    );
  }

  if (/^wild resurgence$/i.test(feature.name)) {
    const slots = resurgenceSlots(ch);
    const shapeOk = canShapeForSlot(ch);
    return (
      <>
        <T kind="muted">{t('druid.resurgenceHint')}</T>
        <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {(slots.length ? slots : [undefined]).map((o, i) => (
            <Button
              key={o ? `${o.kind}${o.level}` : i}
              kind="secondary"
              label={o ? t('druid.slotForShape', { level: o.level }) : t('druid.slotForShapeOff')}
              disabled={!o}
              style={small}
              onPress={() => {
                const next = o ? slotForWildShape(ch, o) : undefined;
                if (!next || !o) return report([t('druid.slotForShapeOff')]);
                save(next);
                report([t('druid.slotForShapeDone', { level: o.level })]);
              }}
            />
          ))}
          <Button
            kind="secondary"
            label={t('druid.shapeForSlot')}
            disabled={!shapeOk}
            style={small}
            onPress={() => {
              const next = wildShapeForSlot(ch);
              if (!next) return report([t('druid.shapeForSlotOff')]);
              save(next);
              report([t('druid.shapeForSlotDone', { left: pool ? usesLeft(pool) - 1 : 0 })]);
            }}
          />
        </Row>
      </>
    );
  }

  if (/^nature magician$/i.test(feature.name)) {
    const options = natureMagicianOptions(ch);
    return (
      <>
        {options.length ? null : <T kind="muted">{t('druid.natureMagicianOff')}</T>}
        <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {options.map((o) => (
            <Button
              key={o.level}
              kind="secondary"
              label={t('druid.natureMagician', { level: o.level, uses: o.uses })}
              style={small}
              onPress={() => {
                const next = natureMagician(ch, o.level);
                if (!next) return report([t('druid.natureMagicianOff')]);
                save(next);
                report([t('druid.natureMagicianDone', { level: o.level, uses: o.uses })]);
              }}
            />
          ))}
        </Row>
      </>
    );
  }

  // Starry Form, Archer: a ranged spell attack with the spell attack bonus (the damage is the roll button).
  if (/^starry form: archer$/i.test(feature.name)) {
    const bonus = spellAttackBonus(ch);
    if (bonus === undefined) return null;
    const info = attackTest(ch, { bonus: formatModifier(bonus) });
    return info ? (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('druid.archerAttack', { bonus: formatModifier(bonus) })} style={small} onPress={() => report(rollTest(t, t('druid.archerLabel'), info))} />
      </Row>
    ) : null;
  }

  // Oceanic Gift: Wrath of the Sea on you and an ally costs a second Wild Shape use.
  if (/^wrath of the sea$/i.test(feature.name) && ch.features.some((f) => /^oceanic gift$/i.test(f.name)) && pool) {
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button
          kind="secondary"
          label={t('druid.oceanicGift')}
          disabled={usesLeft(pool) < 1}
          style={small}
          onPress={() => {
            const next = spendUses(ch, pool.id, 1);
            if (!next) return report([t('featureUse.noneLeft', { name: pool.name })]);
            save(next);
            report([t('druid.oceanicGiftDone', { left: usesLeft(pool) - 1 })]);
          }}
        />
      </Row>
    );
  }
  return null;
}

/** The choice a spell's effect offers when cast: Enlarge or Reduce, Enhance Ability's ability, Alter Self's form. */
import type { TKey } from '@/i18n';
import { Chip, Row, T } from '@/ui/kit';
import type { SheetContext } from './context';

const ABILITY = /^(str|dex|con|int|wis|cha)$/;

export function SpellEffectOptions({ ctx, options, value, onChange }: { ctx: SheetContext; options: string[] | undefined; value: string | undefined; onChange: (v: string) => void }) {
  if (!options?.length) return null;
  const { t } = ctx;
  return (
    <>
      <T kind="label">{t('spellLines.optLabel')}</T>
      <Row>
        {options.map((o) => (
          <Chip key={o} label={ABILITY.test(o) ? t(`abilityNames.${o}` as TKey) : t(`spellLines.opt.${o}` as TKey)} selected={value === o} onPress={() => onChange(o)} />
        ))}
      </Row>
    </>
  );
}

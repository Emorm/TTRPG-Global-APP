/** Pact of the Blade: conjure a melee weapon or bond one you carry, and pick its damage type. */
import { useState } from 'react';
import { View } from 'react-native';

import { useLibrary } from '@/builder/useLibrary';
import { bondPactWeapon, conjurePactWeapon, endPact, PACT_DAMAGE_TYPES, pactWeapon, pactWeaponChoices, setPactDamage, type DamageType } from '@/rules';
import { Button, Chip, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

export const isPactOfTheBlade = (name: string) => /^pact of the blade\b/i.test(name);

export function PactWeaponControl({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const lib = useLibrary();
  const [mode, setMode] = useState<'none' | 'conjure' | 'bond'>('none');
  const [damage, setDamage] = useState<DamageType | undefined>(undefined);
  const current = pactWeapon(ch);
  const weapons = ch.inventory.filter((i) => {
    const def = (i.baseItemId && lib.items[i.baseItemId]) || (i.itemId && lib.items[i.itemId]);
    return !!def && !!def.weapon && !def.weapon.ranged && !i.pact;
  });
  const typeName = (d?: DamageType) => (d ? t(`damageTypes.${d}`) : t('pact.ownType'));
  const damageChips = (value: DamageType | undefined, onPick: (d?: DamageType) => void) => (
    <Row>
      {[undefined, ...PACT_DAMAGE_TYPES].map((d) => (
        <Chip key={d ?? 'own'} label={typeName(d)} selected={value === d} onPress={() => onPick(d)} />
      ))}
    </Row>
  );
  return (
    <View style={{ gap: Space.xs }}>
      {current ? (
        <>
          <T style={{ fontWeight: '700' }}>{t('pact.current', { name: current.name })}</T>
          {damageChips(current.pact?.damageType, (d) => save(setPactDamage(ch, d)))}
          <Button kind="secondary" label={t('pact.end')} onPress={() => save(endPact(ch))} />
        </>
      ) : (
        <T kind="muted">{t('pact.none')}</T>
      )}
      <Row>
        <Button kind={mode === 'conjure' ? 'primary' : 'secondary'} label={t('pact.conjure')} onPress={() => setMode(mode === 'conjure' ? 'none' : 'conjure')} />
        <Button kind={mode === 'bond' ? 'primary' : 'secondary'} label={t('pact.bond')} onPress={() => setMode(mode === 'bond' ? 'none' : 'bond')} />
      </Row>
      {mode !== 'none' ? (
        <>
          <T kind="label">{t('pact.damage')}</T>
          {damageChips(damage, setDamage)}
        </>
      ) : null}
      {mode === 'conjure' ? (
        <Row>
          {pactWeaponChoices(lib.items).map((d) => (
            <Chip
              key={d.id}
              label={d.name}
              onPress={() => {
                save(conjurePactWeapon(ch, d, damage));
                setMode('none');
                report([t('pact.conjured', { name: d.name })]);
              }}
            />
          ))}
        </Row>
      ) : null}
      {mode === 'bond' ? (
        weapons.length ? (
          <Row>
            {weapons.map((i) => (
              <Chip
                key={i.id}
                label={i.name}
                onPress={() => {
                  save(bondPactWeapon(ch, i.id, damage));
                  setMode('none');
                  report([t('pact.bonded', { name: i.name })]);
                }}
              />
            ))}
          </Row>
        ) : (
          <T kind="muted">{t('pact.noWeapons')}</T>
        )
      ) : null}
    </View>
  );
}

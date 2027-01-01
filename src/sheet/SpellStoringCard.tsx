/** Artificer 11: Spell-Storing Item. Store a spell in a weapon or focus and cast it from there. Rules: src/rules/spellStoring.ts. */
import { useState } from 'react';
import { View } from 'react-native';

import { useLibrary } from '@/builder/useLibrary';
import { castStoredSpell, spellStoringFeature, storableItems, storableSpells, storedSpell, storedSpellNumbers, storeSpell } from '@/rules/spellStoring';
import { usesLeft } from '@/rules/resources';
import { Button, Card, Chip, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

export function SpellStoringCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const lib = useLibrary();
  const [picking, setPicking] = useState(false);
  const [itemId, setItemId] = useState<string>();
  const [spellId, setSpellId] = useState<string>();
  const f = spellStoringFeature(ch);
  if (!f?.uses) return null;
  const stored = storedSpell(ch, lib.spells);
  const left = usesLeft(f);
  const { dc, attack } = storedSpellNumbers(ch);
  const items = storableItems(ch, lib);
  const spells = storableSpells(lib.spells);

  return (
    <Card title={t('spellStoring.title')}>
      {stored ? (
        <View style={{ gap: Space.xs }}>
          <T style={{ fontWeight: '700' }}>{t('spellStoring.stored', { spell: stored.spell.name, item: stored.item.name })}</T>
          <T kind="muted">{t('spellStoring.numbers', { left, max: f.uses.max, dc, attack: attack >= 0 ? `+${attack}` : String(attack) })}</T>
          {stored.spell.effect ? <T kind="muted">{stored.spell.effect}</T> : null}
          <Button
            label={t('spellStoring.cast')}
            disabled={left < 1}
            onPress={() => {
              const next = castStoredSpell(ch, lib.spells);
              if (!next) return;
              save(next);
              report([t('spellStoring.castReport', { spell: stored.spell.name, item: stored.item.name, dc, attack: attack >= 0 ? `+${attack}` : String(attack) }), ...(next.storedSpell ? [] : [t('spellStoring.spent')])]);
            }}
          />
        </View>
      ) : (
        <T kind="muted">{t('spellStoring.none')}</T>
      )}
      {picking ? (
        <View style={{ gap: Space.sm }}>
          <T kind="label">{t('spellStoring.pickItem')}</T>
          {items.length ? (
            <Row>
              {items.map((i) => (
                <Chip key={i.id} label={i.name} selected={i.id === itemId} onPress={() => setItemId(i.id)} />
              ))}
            </Row>
          ) : (
            <T kind="muted">{t('spellStoring.noItems')}</T>
          )}
          <T kind="label">{t('spellStoring.pickSpell')}</T>
          <Row>
            {spells.map((s) => (
              <Chip key={s.id} label={`${s.name} (${s.level})`} selected={s.id === spellId} onPress={() => setSpellId(s.id)} />
            ))}
          </Row>
          <Row>
            <Button
              label={t('spellStoring.store')}
              disabled={!itemId || !spellId}
              onPress={() => {
                const next = itemId && spellId ? storeSpell(ch, lib, itemId, spellId) : undefined;
                if (!next) return;
                save(next);
                setPicking(false);
                report([t('spellStoring.storedReport', { spell: lib.spells[spellId!].name, item: next.inventory.find((i) => i.id === itemId)!.name, count: f.uses?.max ?? 0 })]);
              }}
            />
            <Button kind="secondary" label={t('common.cancel')} onPress={() => setPicking(false)} />
          </Row>
        </View>
      ) : (
        <Button kind="secondary" label={stored ? t('spellStoring.storeAnother') : t('spellStoring.storeButton')} onPress={() => setPicking(true)} />
      )}
    </Card>
  );
}

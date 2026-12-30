import type { Language, TKey } from '@/i18n';
import { naturalD20, rollD20, type Character, type D20TestInfo, type RuleSet, type VitalsEvent, type VitalsResult } from '@/rules';
import { formatModifier } from '@/rules';

type T = (key: TKey, params?: Record<string, string | number>) => string;

/** What every sheet section gets: the character, its rules, and ways to save and to tell the player. */
export interface SheetContext {
  ch: Character;
  rules: RuleSet;
  t: T;
  language: Language;
  /** Save a new version of the character. */
  save: (next: Character) => void;
  /** Show messages in the toast. */
  report: (lines: string[]) => void;
  /** Save a rules-engine result and report its events. */
  apply: (result: VitalsResult, extra?: string[]) => void;
  /** Expert editing is on: builder features, spells and numbers can be changed. */
  expert: boolean;
  /** Undo and Redo of saved changes. */
  history: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
}

export function describeEvent(t: T, e: VitalsEvent): string {
  const key = `events.${e.type}` as TKey;
  if ('spell' in e) return t(key, { spell: e.spell, dc: 'dc' in e ? e.dc : 0 });
  if ('level' in e) return t(key, { level: e.level });
  if ('left' in e) return t(key, { left: e.left });
  if ('failures' in e) return t(key, { failures: e.failures });
  if ('successes' in e) return t(key, { successes: e.successes });
  return t(key);
}

/** Lines of a roll that can be rolled again (Heroic Inspiration): `reroll` makes the new lines. */
export type RollLines = string[] & { reroll?: () => RollLines };

/** Roll a D20 Test and describe it, e.g. "Stealth: 17" + "d20 14, (6) +3" + why it had Disadvantage. */
export function rollTest(t: T, label: string, info: D20TestInfo, onRoll?: (natural: number | undefined, total: number) => void): RollLines {
  let r = rollD20(info.modifier, info.mode, Math.random, info.dice);
  let natural = naturalD20(r);
  // Halfling Luck: a 1 is rolled again and the new roll counts.
  const lucky = info.rerollOnes && natural === 1;
  if (lucky) {
    r = rollD20(info.modifier, info.mode, Math.random, info.dice);
    natural = naturalD20(r);
  }
  // Reliable Talent and the like: a low d20 counts as the minimum.
  const raised = info.minD20 && natural !== undefined && natural < info.minD20 ? info.minD20 - natural : 0;
  if (raised) r.total += raised;
  onRoll?.(natural, r.total);
  const d20 = r.terms[0];
  const dice = d20.rolls.map((v, i) => (d20.kept.includes(i) ? String(v) : `(${v})`)).join(', ');
  const extra = (info.dice ?? []).map((d) => ` +${d}`).join('');
  const lines: RollLines = [t('sheet.rollResult', { label, total: r.total }), t('sheet.rollDetail', { dice, mod: `${formatModifier(info.modifier)}${extra}` })];
  // A roll that changes the character as it lands (a Death Saving Throw) is not offered again.
  if (!onRoll) lines.reroll = () => rollTest(t, label, info);
  if (lucky) lines.push(t('sheet.rollLucky'));
  if (raised) lines.push(t('sheet.rollRaised', { min: info.minD20! }));
  for (const m of info.reminders ?? []) {
    const vs = t(`mods.vs.${m.vs}`);
    const what = m.advantage ? t('mods.vsAdvantage', { vs }) : t('mods.vsBonus', { value: typeof m.value === 'number' ? formatModifier(m.value) : `+${m.value ?? ''}`, vs });
    lines.push(t('sheet.rollReminder', { label: m.label, what }));
  }
  for (const n of info.conditionNotes ?? []) lines.push(t(`conditionNotes.${n}`));
  if (info.mode === 'advantage' && info.advantageFrom?.length) lines.push(t('sheet.rollAdvantage', { reasons: info.advantageFrom.join(', ') }));
  const against = [...info.reasons.map((x) => t(`conditions.${x}.name`)), ...(info.disadvantageFrom ?? [])];
  if (against.length) lines.push(t('sheet.rollDisadvantage', { reasons: against.join(', ') }));
  return lines;
}

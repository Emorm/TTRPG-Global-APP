/** What a character screen shows while the character loads, or when it no longer exists. */
import { useI18n } from '@/i18n';
import { Screen, T } from '@/ui/kit';

export function CharacterMissing({ loaded }: { loaded: boolean }) {
  const { t } = useI18n();
  return <Screen>{loaded ? <T kind="muted">{t('sheet.notFound')}</T> : null}</Screen>;
}

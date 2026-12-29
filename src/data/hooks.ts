import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';

import { useContent } from '@/data/content';
import * as store from '@/db/db';
import { buildRuleSet, refreshCompanions, type Campaign, type Character, type RuleSet } from '@/rules';
import { refreshCharacter } from '@/rules/builder';

/** Loads data when the screen gains focus, so lists are fresh after editing elsewhere. */
function useFocusedQuery<T>(load: () => Promise<T>, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  const reload = useCallback(async () => {
    setData(await load());
    setLoaded(true);
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  return { data, setData, loaded, reload };
}

export function useCharacters() {
  const db = useSQLiteContext();
  return useFocusedQuery(useCallback(() => store.listCharacters(db), [db]), [] as Character[]);
}

export function useCampaigns() {
  const db = useSQLiteContext();
  return useFocusedQuery(useCallback(() => store.listCampaigns(db), [db]), [] as Campaign[]);
}

/** One character plus the rules of its campaign. `update` saves immediately and stamps `updatedAt`. */
export function useCharacter(id: string) {
  const db = useSQLiteContext();
  const query = useFocusedQuery(
    useCallback(async () => {
      const character = await store.getCharacter(db, id);
      const campaign = character?.campaignId ? await store.getCampaign(db, character.campaignId) : undefined;
      return { character, campaign };
    }, [db, id]),
    { character: undefined as Character | undefined, campaign: undefined as Campaign | undefined },
  );
  const { setData } = query;
  const { lib } = useContent();

  const update = useCallback(
    async (patch: Character) => {
      // Equipped and attuned items change AC, scores, attacks…: worked out again on every save.
      // Companions that scale with the character (a Ranger's beast) follow its level.
      const next = { ...refreshCompanions(refreshCharacter(patch, lib), lib.beasts), updatedAt: Date.now() };
      setData((prev) => ({ ...prev, character: next }));
      await store.saveCharacter(db, next);
      if (next.campaignId !== query.data.campaign?.id) {
        const campaign = next.campaignId ? await store.getCampaign(db, next.campaignId) : undefined;
        setData((prev) => ({ ...prev, campaign }));
      }
    },
    [db, setData, query.data.campaign?.id, lib],
  );

  const rules: RuleSet = buildRuleSet(query.data.campaign?.modules);
  // Shown with feature bonuses and item effects worked out from the current content.
  const stored = query.data.character;
  const character = useMemo(() => (stored ? refreshCharacter(stored, lib) : undefined), [stored, lib]);
  return { ...query.data, character, rules, loaded: query.loaded, update };
}

export function useCampaign(id: string) {
  const db = useSQLiteContext();
  const query = useFocusedQuery(useCallback(() => store.getCampaign(db, id), [db, id]), undefined as Campaign | undefined);
  const { setData } = query;
  const update = useCallback(
    async (patch: Campaign) => {
      const next = { ...patch, updatedAt: Date.now() };
      setData(next);
      await store.saveCampaign(db, next);
    },
    [db, setData],
  );
  return { campaign: query.data, loaded: query.loaded, update };
}

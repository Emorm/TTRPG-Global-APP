import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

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

/** Saves closer together than this share one History entry (typing notes, tapping HP). */
const HISTORY_GAP_MS = 5000;
const lastPushed = new Map<string, number>();
/** Versions Undo stepped back over, for Redo; any new change clears them. */
const redoStacks = new Map<string, Character[]>();

/**
 * One character plus the rules of its campaign. `update` saves immediately and stamps `updatedAt`;
 * the version it replaces goes to History, so `undo`, `redo` and `restore` can bring it back.
 */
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
  const [historyCount, setHistoryCount] = useState(0);
  const [redoCount, setRedoCount] = useState(redoStacks.get(id)?.length ?? 0);
  const stored = query.data.character;
  useEffect(() => {
    let live = true;
    void store.countHistory(db, id).then((n) => {
      if (live) setHistoryCount(n);
    });
    return () => {
      live = false;
    };
  }, [db, id, stored]);

  /** Save without touching History (Undo, Redo and Restore look after it themselves). */
  const write = useCallback(
    async (next: Character) => {
      setData((prev) => ({ ...prev, character: next }));
      await store.saveCharacter(db, next);
    },
    [db, setData],
  );

  // Saves run one after another, so a quick second tap is neither lost nor overtaken by the first.
  const writes = useRef<Promise<void>>(Promise.resolve());
  const update = useCallback(
    (patch: Character): Promise<void> => {
      // Equipped and attuned items change AC, scores, attacks…: worked out again on every save.
      // Companions that scale with the character (a Ranger's beast) follow its level.
      const next = { ...refreshCompanions(refreshCharacter(patch, lib), lib.beasts), updatedAt: Date.now() };
      // The screen shows the change at once; the next tap then starts from it.
      redoStacks.delete(next.id);
      setRedoCount(0);
      setData((prev) => ({ ...prev, character: next }));
      const job = writes.current.then(async () => {
        const before = await store.getCharacter(db, next.id);
        const now = Date.now();
        if (before && now - (lastPushed.get(next.id) ?? 0) > HISTORY_GAP_MS) {
          await store.pushHistory(db, before, now);
          lastPushed.set(next.id, now);
        }
        await store.saveCharacter(db, next);
        if (next.campaignId !== query.data.campaign?.id) {
          const campaign = next.campaignId ? await store.getCampaign(db, next.campaignId) : undefined;
          setData((prev) => ({ ...prev, campaign }));
        }
      });
      writes.current = job.catch(() => undefined);
      return job;
    },
    [db, setData, query.data.campaign?.id, lib],
  );

  /** Step back to the version before the last change. */
  const undo = useCallback(async () => {
    // Let saves still on their way land first, so Undo steps back from the latest change.
    await writes.current;
    const current = await store.getCharacter(db, id);
    const prev = await store.latestHistory(db, id);
    if (!current || !prev) return false;
    redoStacks.set(id, [...(redoStacks.get(id) ?? []), current]);
    setRedoCount(redoStacks.get(id)!.length);
    await store.deleteHistoryEntry(db, prev.id);
    lastPushed.delete(id);
    await write({ ...prev.character, updatedAt: Date.now() });
    return true;
  }, [db, id, write]);

  /** Bring back what Undo took away. */
  const redo = useCallback(async () => {
    const stack = redoStacks.get(id) ?? [];
    const next = stack.pop();
    const current = await store.getCharacter(db, id);
    if (!next || !current) return false;
    setRedoCount(stack.length);
    await store.pushHistory(db, current);
    await write({ ...next, updatedAt: Date.now() });
    return true;
  }, [db, id, write]);

  /** Go back to a version from History; the current one is kept there too. */
  const restore = useCallback(
    async (version: Character) => {
      const current = await store.getCharacter(db, id);
      if (current) await store.pushHistory(db, current);
      lastPushed.set(id, Date.now());
      redoStacks.delete(id);
      setRedoCount(0);
      await write({ ...version, updatedAt: Date.now() });
    },
    [db, id, write],
  );

  // The campaign's modules plus the optional rules this character switched on for themselves.
  const rules: RuleSet = buildRuleSet([...(query.data.campaign?.modules ?? []), ...(stored?.ruleOptions ?? [])]);
  // Shown with feature bonuses and item effects worked out from the current content.
  const character = useMemo(() => (stored ? refreshCharacter(stored, lib) : undefined), [stored, lib]);
  return { ...query.data, character, rules, loaded: query.loaded, update, undo, redo, restore, canUndo: historyCount > 0, canRedo: redoCount > 0 };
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

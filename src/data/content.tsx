/**
 * The content the builder uses: built-in packs plus the user's enabled content packs, loaded once
 * from SQLite and kept in memory. Editing a pack updates the library everywhere right away.
 */
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { BUILT_IN_PACKS } from '@/content';
import { usablePack } from '@/content/packs';
import type { ContentPack } from '@/content/types';
import * as store from '@/db/db';
import { buildLibrary, type Library } from '@/rules/builder';

interface ContentState {
  /** Built-in + enabled user packs, merged (user items replace built-in ones with the same id). */
  lib: Library;
  /** The user's packs, oldest first. */
  packs: store.StoredPack[];
  loaded: boolean;
  savePack: (pack: ContentPack, enabled?: boolean) => Promise<void>;
  deletePack: (id: string) => Promise<void>;
  setEnabled: (id: string, enabled: boolean) => Promise<void>;
}

/** Built-in content only, to tell which user items replace a built-in one. */
export const BUILT_IN_LIBRARY = buildLibrary(BUILT_IN_PACKS);

const ContentContext = createContext<ContentState>({
  lib: BUILT_IN_LIBRARY,
  packs: [],
  loaded: false,
  savePack: async () => {},
  deletePack: async () => {},
  setEnabled: async () => {},
});

export function ContentProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [packs, setPacks] = useState<store.StoredPack[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let live = true;
    void store.listContentPacks(db).then((list) => {
      if (!live) return;
      setPacks(list);
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, [db]);

  const savePack = useCallback(
    async (pack: ContentPack, enabled?: boolean) => {
      const current = packs.find((p) => p.pack.id === pack.id);
      const on = enabled ?? current?.enabled ?? true;
      setPacks((list) => {
        const entry = { pack, enabled: on, updatedAt: Date.now() };
        return list.some((p) => p.pack.id === pack.id) ? list.map((p) => (p.pack.id === pack.id ? entry : p)) : [...list, entry];
      });
      await store.saveContentPack(db, pack, on);
    },
    [db, packs],
  );

  const deletePack = useCallback(
    async (id: string) => {
      setPacks((list) => list.filter((p) => p.pack.id !== id));
      await store.deleteContentPack(db, id);
    },
    [db],
  );

  const setEnabled = useCallback(
    async (id: string, enabled: boolean) => {
      const entry = packs.find((p) => p.pack.id === id);
      if (entry) await savePack(entry.pack, enabled);
    },
    [packs, savePack],
  );

  const lib = useMemo(() => {
    const user = packs.filter((p) => p.enabled).map((p) => usablePack(p.pack));
    return user.length ? buildLibrary([...BUILT_IN_PACKS, ...user]) : BUILT_IN_LIBRARY;
  }, [packs]);

  const value = useMemo(() => ({ lib, packs, loaded, savePack, deletePack, setEnabled }), [lib, packs, loaded, savePack, deletePack, setEnabled]);
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent(): ContentState {
  return useContext(ContentContext);
}

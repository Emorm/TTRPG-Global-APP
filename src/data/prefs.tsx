/** App-wide preferences kept in SQLite: for now, whether new-player hints show. */
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import * as store from '@/db/db';

interface Prefs {
  /** Short tips for new players on the sheet and in the builder. On until switched off. */
  hints: boolean;
  setHints: (on: boolean) => Promise<void>;
  /** Expert editing: change or remove anything the builder works out. Off until switched on. */
  expert: boolean;
  setExpert: (on: boolean) => Promise<void>;
}

const PrefsContext = createContext<Prefs>({ hints: true, setHints: async () => {}, expert: false, setExpert: async () => {} });

const HINTS = 'hints';
const EXPERT = 'expert';

export function PrefsProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [hints, setOn] = useState(true);
  const [expert, setExpertOn] = useState(false);

  useEffect(() => {
    let live = true;
    void store.getSetting(db, HINTS).then((v) => {
      if (live && v !== undefined) setOn(v !== 'off');
    });
    void store.getSetting(db, EXPERT).then((v) => {
      if (live && v !== undefined) setExpertOn(v === 'on');
    });
    return () => {
      live = false;
    };
  }, [db]);

  const setHints = useCallback(
    async (on: boolean) => {
      setOn(on);
      await store.setSetting(db, HINTS, on ? 'on' : 'off');
    },
    [db],
  );

  const setExpert = useCallback(
    async (on: boolean) => {
      setExpertOn(on);
      await store.setSetting(db, EXPERT, on ? 'on' : 'off');
    },
    [db],
  );

  const value = useMemo(() => ({ hints, setHints, expert, setExpert }), [hints, setHints, expert, setExpert]);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): Prefs {
  return useContext(PrefsContext);
}

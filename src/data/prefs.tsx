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
  /** GM mode: this device belongs to the GM, who alone may change GM-only counters (the Crown's pearls). */
  gm: boolean;
  setGm: (on: boolean) => Promise<void>;
}

const PrefsContext = createContext<Prefs>({ hints: true, setHints: async () => {}, expert: false, setExpert: async () => {}, gm: false, setGm: async () => {} });

const HINTS = 'hints';
const EXPERT = 'expert';
const GM = 'gm';

export function PrefsProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [hints, setOn] = useState(true);
  const [expert, setExpertOn] = useState(false);
  const [gm, setGmOn] = useState(false);

  useEffect(() => {
    let live = true;
    void store.getSetting(db, HINTS).then((v) => {
      if (live && v !== undefined) setOn(v !== 'off');
    });
    void store.getSetting(db, EXPERT).then((v) => {
      if (live && v !== undefined) setExpertOn(v === 'on');
    });
    void store.getSetting(db, GM).then((v) => {
      if (live && v !== undefined) setGmOn(v === 'on');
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

  const setGm = useCallback(
    async (on: boolean) => {
      setGmOn(on);
      await store.setSetting(db, GM, on ? 'on' : 'off');
    },
    [db],
  );

  const value = useMemo(() => ({ hints, setHints, expert, setExpert, gm, setGm }), [hints, setHints, expert, setExpert, gm, setGm]);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): Prefs {
  return useContext(PrefsContext);
}

import { createContext, useContext, useState, useCallback, useMemo, useEffect, type ReactNode } from 'react';
import type { Spot, CatchLogEntry, GearList, GearItem, ChatMessage } from '../types';
import { storage } from '../lib/storage';
import { useAuthedFetch } from '../lib/useAuthedFetch';

interface AppStateValue {
  loading: boolean;
  loadError: string | null;

  spots: Spot[];
  addSpot: (spot: Omit<Spot, 'id' | 'createdAt'>) => Promise<void>;
  updateSpot: (id: string, spot: Omit<Spot, 'id' | 'createdAt'>) => Promise<void>;
  removeSpot: (id: string) => Promise<void>;

  activeSpotId: string | null;
  setActiveSpotId: (id: string | null) => void;
  activeSpot: Spot | null;

  // A regulations table row id (see api/regulations.ts) — not one of the
  // curated Species ids, since the picker draws from the full regs database.
  selectedSpecies: string | null;
  setSelectedSpecies: (id: string | null) => void;

  // Lives only in memory for the app's lifetime — persists across tab
  // switches (no remount) but resets on a full reload, matching a "new"
  // conversation each time the app is opened fresh.
  chatMessages: ChatMessage[];
  setChatMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;

  catchLog: CatchLogEntry[];
  addCatch: (entry: Omit<CatchLogEntry, 'id' | 'photoUrl'> & { photoDataUrl?: string }) => Promise<void>;
  removeCatch: (id: string) => Promise<void>;

  gearLists: GearList[];
  addGearList: (name: string) => Promise<void>;
  removeGearList: (id: string) => Promise<void>;
  renameGearList: (id: string, name: string) => Promise<void>;
  addGearItem: (listId: string, label: string) => Promise<void>;
  toggleGearItem: (listId: string, itemId: string) => Promise<void>;
  removeGearItem: (listId: string, itemId: string) => Promise<void>;
}

const AppStateContext = createContext<AppStateValue | null>(null);

const jsonHeaders = { 'content-type': 'application/json' };

export function AppStateProvider({ children }: { children: ReactNode }) {
  const authedFetch = useAuthedFetch();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [spots, setSpots] = useState<Spot[]>([]);
  const [activeSpotId, setActiveSpotIdState] = useState<string | null>(() =>
    storage.read(storage.keys.activeSpotId, null as string | null)
  );
  const [selectedSpecies, setSelectedSpeciesState] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [catchLog, setCatchLog] = useState<CatchLogEntry[]>([]);
  const [gearLists, setGearLists] = useState<GearList[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [spotsRes, catchLogRes, gearListsRes, userPrefsRes] = await Promise.all([
          authedFetch('/api/spots'),
          authedFetch('/api/catches'),
          authedFetch('/api/gear-lists'),
          authedFetch('/api/user-prefs'),
        ]);
        if (!spotsRes.ok || !catchLogRes.ok || !gearListsRes.ok || !userPrefsRes.ok) {
          throw new Error('One or more requests failed');
        }
        const [spotsData, catchLogData, gearListsData, userPrefsData]: [
          Spot[],
          CatchLogEntry[],
          GearList[],
          { selectedSpecies: string | null },
        ] = await Promise.all([spotsRes.json(), catchLogRes.json(), gearListsRes.json(), userPrefsRes.json()]);
        if (cancelled) return;
        setSpots(spotsData);
        setCatchLog(catchLogData);
        setGearLists(gearListsData);
        setSelectedSpeciesState(userPrefsData.selectedSpecies);
        setActiveSpotIdState((prev) => prev ?? spotsData[0]?.id ?? null);
      } catch {
        if (!cancelled) setLoadError("Couldn't load your data. Check your connection and reload.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authedFetch]);

  const addSpot: AppStateValue['addSpot'] = useCallback(
    async (spot) => {
      const res = await authedFetch('/api/spots', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(spot) });
      const created: Spot = await res.json();
      setSpots((prev) => [...prev, created]);
    },
    [authedFetch]
  );

  const updateSpot: AppStateValue['updateSpot'] = useCallback(
    async (id, spot) => {
      const res = await authedFetch(`/api/spots?id=${id}`, { method: 'PATCH', headers: jsonHeaders, body: JSON.stringify(spot) });
      const updated: Spot = await res.json();
      setSpots((prev) => prev.map((s) => (s.id === id ? updated : s)));
    },
    [authedFetch]
  );

  const removeSpot: AppStateValue['removeSpot'] = useCallback(
    async (id) => {
      await authedFetch(`/api/spots?id=${id}`, { method: 'DELETE' });
      setSpots((prev) => prev.filter((s) => s.id !== id));
      setActiveSpotIdState((prev) => (prev === id ? null : prev));
    },
    [authedFetch]
  );

  const setActiveSpotId = useCallback((id: string | null) => {
    setActiveSpotIdState(id);
    storage.write(storage.keys.activeSpotId, id);
  }, []);

  const setSelectedSpecies = useCallback(
    (s: string | null) => {
      setSelectedSpeciesState(s);
      authedFetch('/api/user-prefs', {
        method: 'PATCH',
        headers: jsonHeaders,
        body: JSON.stringify({ selectedSpecies: s }),
      }).catch(() => {
        // best-effort — local state is already updated optimistically
      });
    },
    [authedFetch]
  );

  const addCatch: AppStateValue['addCatch'] = useCallback(
    async (entry) => {
      const res = await authedFetch('/api/catches', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(entry) });
      const created: CatchLogEntry = await res.json();
      setCatchLog((prev) => [created, ...prev]);
    },
    [authedFetch]
  );

  const removeCatch: AppStateValue['removeCatch'] = useCallback(
    async (id) => {
      const res = await authedFetch(`/api/catches?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setCatchLog((prev) => prev.filter((c) => c.id !== id));
    },
    [authedFetch]
  );

  const addGearList: AppStateValue['addGearList'] = useCallback(
    async (name) => {
      const res = await authedFetch('/api/gear-lists', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ name }) });
      const created: GearList = await res.json();
      setGearLists((prev) => [...prev, created]);
    },
    [authedFetch]
  );

  const removeGearList: AppStateValue['removeGearList'] = useCallback(
    async (id) => {
      await authedFetch(`/api/gear-lists?id=${id}`, { method: 'DELETE' });
      setGearLists((prev) => prev.filter((g) => g.id !== id));
    },
    [authedFetch]
  );

  const renameGearList: AppStateValue['renameGearList'] = useCallback(
    async (id, name) => {
      await authedFetch(`/api/gear-lists?id=${id}`, { method: 'PATCH', headers: jsonHeaders, body: JSON.stringify({ name }) });
      setGearLists((prev) => prev.map((g) => (g.id === id ? { ...g, name } : g)));
    },
    [authedFetch]
  );

  const addGearItem: AppStateValue['addGearItem'] = useCallback(
    async (listId, label) => {
      const res = await authedFetch('/api/gear-items', {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({ gearListId: listId, label }),
      });
      const created: GearItem = await res.json();
      setGearLists((prev) => prev.map((g) => (g.id === listId ? { ...g, items: [...g.items, created] } : g)));
    },
    [authedFetch]
  );

  const toggleGearItem: AppStateValue['toggleGearItem'] = useCallback(
    async (listId, itemId) => {
      const res = await authedFetch(`/api/gear-items?id=${itemId}`, { method: 'PATCH' });
      const updated: GearItem = await res.json();
      setGearLists((prev) =>
        prev.map((g) => (g.id === listId ? { ...g, items: g.items.map((it) => (it.id === itemId ? updated : it)) } : g))
      );
    },
    [authedFetch]
  );

  const removeGearItem: AppStateValue['removeGearItem'] = useCallback(
    async (listId, itemId) => {
      await authedFetch(`/api/gear-items?id=${itemId}`, { method: 'DELETE' });
      setGearLists((prev) => prev.map((g) => (g.id === listId ? { ...g, items: g.items.filter((it) => it.id !== itemId) } : g)));
    },
    [authedFetch]
  );

  const activeSpot = useMemo(() => spots.find((s) => s.id === activeSpotId) ?? spots[0] ?? null, [spots, activeSpotId]);

  const value: AppStateValue = {
    loading,
    loadError,
    spots,
    addSpot,
    updateSpot,
    removeSpot,
    activeSpotId: activeSpot?.id ?? null,
    setActiveSpotId,
    activeSpot,
    selectedSpecies,
    setSelectedSpecies,
    chatMessages,
    setChatMessages,
    catchLog,
    addCatch,
    removeCatch,
    gearLists,
    addGearList,
    removeGearList,
    renameGearList,
    addGearItem,
    toggleGearItem,
    removeGearItem,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}

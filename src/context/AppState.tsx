import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react';
import type { Spot, CatchLogEntry, GearList, GearItem, Species } from '../types';
import { storage, newId } from '../lib/storage';
import { buildPresetGearLists } from '../lib/gearPresets';

const DEFAULT_SPOTS: Spot[] = [
  {
    id: newId(),
    name: 'Sample Intercoastal Dock',
    type: 'dock',
    coords: { lat: 27.9506, lon: -82.4572 },
    notes: 'Placeholder spot — edit or delete and add your real go-to spots.',
    createdAt: new Date().toISOString(),
  },
];

interface AppStateValue {
  spots: Spot[];
  addSpot: (spot: Omit<Spot, 'id' | 'createdAt'>) => void;
  updateSpot: (id: string, patch: Partial<Omit<Spot, 'id'>>) => void;
  removeSpot: (id: string) => void;

  activeSpotId: string | null;
  setActiveSpotId: (id: string | null) => void;
  activeSpot: Spot | null;

  selectedSpecies: Species | null;
  setSelectedSpecies: (s: Species | null) => void;

  catchLog: CatchLogEntry[];
  addCatch: (entry: Omit<CatchLogEntry, 'id'>) => void;
  removeCatch: (id: string) => void;

  gearLists: GearList[];
  addGearList: (name: string) => void;
  removeGearList: (id: string) => void;
  renameGearList: (id: string, name: string) => void;
  addGearItem: (listId: string, label: string) => void;
  toggleGearItem: (listId: string, itemId: string) => void;
  removeGearItem: (listId: string, itemId: string) => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [spots, setSpots] = useState<Spot[]>(() => storage.read(storage.keys.spots, DEFAULT_SPOTS));
  const [activeSpotId, setActiveSpotIdState] = useState<string | null>(() =>
    storage.read(storage.keys.activeSpotId, spots[0]?.id ?? null)
  );
  const [selectedSpecies, setSelectedSpeciesState] = useState<Species | null>(() =>
    storage.read(storage.keys.selectedSpecies, null as Species | null)
  );
  const [catchLog, setCatchLog] = useState<CatchLogEntry[]>(() => storage.read(storage.keys.catchLog, []));
  const [gearLists, setGearLists] = useState<GearList[]>(() =>
    storage.read(storage.keys.gearLists, null as GearList[] | null) ?? buildPresetGearLists()
  );

  const addSpot: AppStateValue['addSpot'] = useCallback((spot) => {
    setSpots((prev) => {
      const next = [...prev, { ...spot, id: newId(), createdAt: new Date().toISOString() }];
      storage.write(storage.keys.spots, next);
      return next;
    });
  }, []);

  const updateSpot: AppStateValue['updateSpot'] = useCallback((id, patch) => {
    setSpots((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, ...patch } : s));
      storage.write(storage.keys.spots, next);
      return next;
    });
  }, []);

  const removeSpot: AppStateValue['removeSpot'] = useCallback((id) => {
    setSpots((prev) => {
      const next = prev.filter((s) => s.id !== id);
      storage.write(storage.keys.spots, next);
      return next;
    });
    setActiveSpotIdState((prev) => (prev === id ? null : prev));
  }, []);

  const setActiveSpotId = useCallback((id: string | null) => {
    setActiveSpotIdState(id);
    storage.write(storage.keys.activeSpotId, id);
  }, []);

  const setSelectedSpecies = useCallback((s: Species | null) => {
    setSelectedSpeciesState(s);
    storage.write(storage.keys.selectedSpecies, s);
  }, []);

  const addCatch: AppStateValue['addCatch'] = useCallback((entry) => {
    setCatchLog((prev) => {
      const next = [{ ...entry, id: newId() }, ...prev];
      storage.write(storage.keys.catchLog, next);
      return next;
    });
  }, []);

  const removeCatch: AppStateValue['removeCatch'] = useCallback((id) => {
    setCatchLog((prev) => {
      const next = prev.filter((c) => c.id !== id);
      storage.write(storage.keys.catchLog, next);
      return next;
    });
  }, []);

  const addGearList: AppStateValue['addGearList'] = useCallback(
    (name) => {
      setGearLists((prev) => {
        const next = [...prev, { id: newId(), name, preset: 'custom' as const, items: [] as GearItem[] }];
        storage.write(storage.keys.gearLists, next);
        return next;
      });
    },
    []
  );

  const removeGearList: AppStateValue['removeGearList'] = useCallback((id) => {
    setGearLists((prev) => {
      const next = prev.filter((g) => g.id !== id);
      storage.write(storage.keys.gearLists, next);
      return next;
    });
  }, []);

  const renameGearList: AppStateValue['renameGearList'] = useCallback((id, name) => {
    setGearLists((prev) => {
      const next = prev.map((g) => (g.id === id ? { ...g, name } : g));
      storage.write(storage.keys.gearLists, next);
      return next;
    });
  }, []);

  const addGearItem: AppStateValue['addGearItem'] = useCallback((listId, label) => {
    setGearLists((prev) => {
      const next = prev.map((g) =>
        g.id === listId ? { ...g, items: [...g.items, { id: newId(), label, checked: false }] } : g
      );
      storage.write(storage.keys.gearLists, next);
      return next;
    });
  }, []);

  const toggleGearItem: AppStateValue['toggleGearItem'] = useCallback((listId, itemId) => {
    setGearLists((prev) => {
      const next = prev.map((g) =>
        g.id === listId
          ? { ...g, items: g.items.map((it) => (it.id === itemId ? { ...it, checked: !it.checked } : it)) }
          : g
      );
      storage.write(storage.keys.gearLists, next);
      return next;
    });
  }, []);

  const removeGearItem: AppStateValue['removeGearItem'] = useCallback((listId, itemId) => {
    setGearLists((prev) => {
      const next = prev.map((g) => (g.id === listId ? { ...g, items: g.items.filter((it) => it.id !== itemId) } : g));
      storage.write(storage.keys.gearLists, next);
      return next;
    });
  }, []);

  const activeSpot = useMemo(() => spots.find((s) => s.id === activeSpotId) ?? spots[0] ?? null, [spots, activeSpotId]);

  const value: AppStateValue = {
    spots,
    addSpot,
    updateSpot,
    removeSpot,
    activeSpotId: activeSpot?.id ?? null,
    setActiveSpotId,
    activeSpot,
    selectedSpecies,
    setSelectedSpecies,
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

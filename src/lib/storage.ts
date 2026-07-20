function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable (private browsing) — fail silently, app still works in-memory for the session
  }
}

export const storage = {
  read,
  write,
  keys: {
    spots: 'fishing:spots',
    catchLog: 'fishing:catchLog',
    gearLists: 'fishing:gearLists',
    selectedSpecies: 'fishing:selectedSpecies',
    activeSpotId: 'fishing:activeSpotId',
  },
} as const;

export function newId(): string {
  return crypto.randomUUID();
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DayRecord, GlobalSettings } from '../types';

const DB_NAME = 'healthyday-db';
const DB_VERSION = 1;
const STORE_DAYS = 'days';
const SETTINGS_KEY = 'activeday_settings_v1';

export const DEFAULT_SETTINGS: GlobalSettings = {
  profile: {
    displayName: '',
    goalType: '',
    dietType: '',
  },
  targets: {
    calories: 1900,
    protein: 140,
    steps: 6000,
    minutes: 60,
  },
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_DAYS)) {
        database.createObjectStore(STORE_DAYS, { keyPath: 'date' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function loadGlobalSettings(): { settings: GlobalSettings; hasSaved: boolean } {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { settings: DEFAULT_SETTINGS, hasSaved: false };
    const parsed = JSON.parse(raw) as Partial<GlobalSettings>;
    return {
      hasSaved: true,
      settings: {
        profile: { ...DEFAULT_SETTINGS.profile, ...parsed.profile },
        targets: {
          calories: Math.max(500, Number(parsed.targets?.calories ?? DEFAULT_SETTINGS.targets.calories)),
          protein: Math.max(10, Number(parsed.targets?.protein ?? DEFAULT_SETTINGS.targets.protein)),
          steps: Math.max(500, Number(parsed.targets?.steps ?? DEFAULT_SETTINGS.targets.steps)),
          minutes: Math.max(5, Number(parsed.targets?.minutes ?? DEFAULT_SETTINGS.targets.minutes)),
        },
      },
    };
  } catch {
    return { settings: DEFAULT_SETTINGS, hasSaved: false };
  }
}

function emptyDay(date: string): DayRecord {
  return { date, stepsToday: 0, foods: [], exercises: [] };
}

export function useIndexedDb(currentDate: string) {
  const dbRef = useRef<IDBDatabase | null>(null);
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<GlobalSettings>(() => loadGlobalSettings().settings);
  const [daysByDate, setDaysByDate] = useState<Record<string, DayRecord>>({});

  useEffect(() => {
    let active = true;
    openDatabase()
      .then(async (database) => {
        if (!active) return;
        dbRef.current = database;
        const days = await new Promise<Array<DayRecord & Partial<GlobalSettings>>>((resolve, reject) => {
          const tx = database.transaction(STORE_DAYS, 'readonly');
          const store = tx.objectStore(STORE_DAYS);
          const req = store.getAll();
          req.onsuccess = () => resolve((req.result as Array<DayRecord & Partial<GlobalSettings>>) || []);
          req.onerror = () => reject(req.error);
        });
        if (!active) return;

        const map: Record<string, DayRecord> = {};
        for (const rec of days) {
          if (!rec?.date) continue;
          map[rec.date] = {
            date: rec.date,
            stepsToday: Number(rec.stepsToday || 0),
            foods: Array.isArray(rec.foods) ? rec.foods : [],
            exercises: Array.isArray(rec.exercises) ? rec.exercises : [],
          };
        }
        setDaysByDate(map);

        // One-time migration from legacy healthyday.html records if no global settings exist
        if (!loadGlobalSettings().hasSaved && days.length > 0) {
          const sorted = [...days].sort((a, b) => (a.date < b.date ? 1 : -1));
          const withSettings = sorted.find((d) => d.targets || d.profile);
          if (withSettings) {
            const migrated: GlobalSettings = {
              profile: { ...DEFAULT_SETTINGS.profile, ...withSettings.profile },
              targets: { ...DEFAULT_SETTINGS.targets, ...withSettings.targets },
            };
            setSettings(migrated);
            try {
              localStorage.setItem(SETTINGS_KEY, JSON.stringify(migrated));
            } catch {
              // ignore
            }
          }
        }

        setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const currentDay = useMemo(
    () => daysByDate[currentDate] ?? emptyDay(currentDate),
    [daysByDate, currentDate]
  );

  const allDays = useMemo(() => Object.values(daysByDate), [daysByDate]);

  const saveDay = useCallback(async (nextDay: DayRecord) => {
    const normalized: DayRecord = {
      date: nextDay.date,
      stepsToday: Math.max(0, Number(nextDay.stepsToday || 0)),
      foods: nextDay.foods || [],
      exercises: nextDay.exercises || [],
    };
    setDaysByDate((prev) => ({ ...prev, [normalized.date]: normalized }));

    const database = dbRef.current;
    if (!database) return;
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(STORE_DAYS, 'readwrite');
      const store = tx.objectStore(STORE_DAYS);
      store.put(normalized);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }, []);

  const saveSettings = useCallback((nextSettings: GlobalSettings) => {
    const sanitized: GlobalSettings = {
      profile: {
        displayName: nextSettings.profile.displayName.trim(),
        goalType: nextSettings.profile.goalType,
        dietType: nextSettings.profile.dietType,
      },
      targets: {
        calories: Math.max(500, Number(nextSettings.targets.calories || DEFAULT_SETTINGS.targets.calories)),
        protein: Math.max(10, Number(nextSettings.targets.protein || DEFAULT_SETTINGS.targets.protein)),
        steps: Math.max(500, Number(nextSettings.targets.steps || DEFAULT_SETTINGS.targets.steps)),
        minutes: Math.max(5, Number(nextSettings.targets.minutes || DEFAULT_SETTINGS.targets.minutes)),
      },
    };
    setSettings(sanitized);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore storage errors
    }
  }, []);

  const importAllDays = useCallback(async (days: DayRecord[]) => {
    const valid = days
      .filter((d) => d && typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date))
      .map((d) => ({
        date: d.date,
        stepsToday: Math.max(0, Number(d.stepsToday || 0)),
        foods: Array.isArray(d.foods) ? d.foods : [],
        exercises: Array.isArray(d.exercises) ? d.exercises : [],
      }));
    if (valid.length === 0) return 0;

    setDaysByDate((prev) => {
      const next = { ...prev };
      for (const rec of valid) next[rec.date] = rec;
      return next;
    });

    const database = dbRef.current;
    if (database) {
      await new Promise<void>((resolve, reject) => {
        const tx = database.transaction(STORE_DAYS, 'readwrite');
        const store = tx.objectStore(STORE_DAYS);
        for (const rec of valid) store.put(rec);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
    return valid.length;
  }, []);

  return {
    ready,
    settings,
    saveSettings,
    currentDay,
    saveDay,
    importAllDays,
    allDays,
  };
}

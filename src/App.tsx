import { useEffect, useMemo, useRef, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { DietView } from './components/DietView';
import { ExerciseView } from './components/ExerciseView';
import { QuickAddModal } from './components/QuickAddModal';
import { TodayHero } from './components/TodayHero';
import { WeeklyFocus } from './components/WeeklyFocus';
import { useIndexedDb } from './hooks/useIndexedDb';
import { useTheme } from './hooks/useTheme';
import type { ActiveView, DayRecord, ExerciseEntry, FoodEntry, GlobalSettings } from './types';
import { createId, currentTimeValue, shiftDate, toDateInputValue } from './utils/format';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [currentDate, setCurrentDate] = useState(() => toDateInputValue(new Date()));
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  const { ready, settings, saveSettings, currentDay, saveDay, importAllDays, allDays } = useIndexedDb(currentDate);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 2200);
  };

  const totals = useMemo(() => {
    const calories = currentDay.foods.reduce((sum, f) => sum + Number(f.calories || 0), 0);
    const protein = currentDay.foods.reduce((sum, f) => sum + Number(f.protein || 0), 0);
    const minutes = currentDay.exercises.reduce((sum, x) => sum + Number(x.minutes || 0), 0);
    const burn = currentDay.exercises.reduce((sum, x) => sum + Number(x.burn || 0), 0);
    return { calories, protein, minutes, burn };
  }, [currentDay]);

  const persistDay = (nextDay: typeof currentDay, toastMsg?: string) => {
    saveDay(nextDay).catch(() => {
      showToast('⚠ Could not save to local storage');
    });
    if (toastMsg) showToast(toastMsg);
  };

  const handleAddFood = (entry: Omit<FoodEntry, 'id'>) => {
    const nextFood: FoodEntry = { ...entry, id: createId('food') };
    persistDay(
      {
        ...currentDay,
        foods: [nextFood, ...currentDay.foods],
      },
      `✓ Added ${entry.name} (+${entry.calories} kcal)`
    );
  };

  const handleRemoveFood = (id: string) => {
    persistDay({
      ...currentDay,
      foods: currentDay.foods.filter((f) => f.id !== id),
    });
  };

  const handleUpdateFood = (updated: FoodEntry) => {
    persistDay(
      {
        ...currentDay,
        foods: currentDay.foods.map((f) => (f.id === updated.id ? updated : f)),
      },
      `✓ Updated ${updated.name}`
    );
  };

  const handleAddExercise = (entry: Omit<ExerciseEntry, 'id'>) => {
    const nextExercise: ExerciseEntry = { ...entry, id: createId('ex') };
    persistDay(
      {
        ...currentDay,
        exercises: [nextExercise, ...currentDay.exercises],
      },
      `✓ Logged ${entry.name} (${entry.minutes}m)`
    );
  };

  const handleRemoveExercise = (id: string) => {
    persistDay({
      ...currentDay,
      exercises: currentDay.exercises.filter((x) => x.id !== id),
    });
  };

  const handleUpdateExercise = (updated: ExerciseEntry) => {
    persistDay(
      {
        ...currentDay,
        exercises: currentDay.exercises.map((x) => (x.id === updated.id ? updated : x)),
      },
      `✓ Updated ${updated.name}`
    );
  };

  const handleSaveSteps = (steps: number) => {
    const normalized = Math.max(0, steps);
    persistDay(
      {
        ...currentDay,
        stepsToday: normalized,
      },
      `✓ Steps updated (${normalized.toLocaleString()})`
    );
  };

  const handleAddSteps = (delta: number) => {
    const next = Math.max(0, (currentDay.stepsToday || 0) + delta);
    handleSaveSteps(next);
  };

  const handleResetCurrentDay = () => {
    if (!window.confirm('Reset all tracked food, exercise, and steps for this day?')) return;
    persistDay(
      {
        date: currentDate,
        stepsToday: 0,
        foods: [],
        exercises: [],
      },
      'Day cleared'
    );
  };

  const handleExportJson = () => {
    let weeklyFocus: unknown = null;
    try {
      const rawFocus = localStorage.getItem('activeday_weekly_focus_v1');
      if (rawFocus) weeklyFocus = JSON.parse(rawFocus);
    } catch {
      // ignore
    }
    const payload = {
      exportedAt: new Date().toISOString(),
      currentDate,
      settings,
      weeklyFocus,
      currentDay,
      allDays,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vitalsos-backup-${currentDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('✓ Exported JSON backup');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        settings?: GlobalSettings;
        weeklyFocus?: unknown;
        allDays?: DayRecord[];
        currentDay?: DayRecord;
      };
      if (parsed.settings?.targets && parsed.settings?.profile) {
        saveSettings(parsed.settings);
      }
      if (Array.isArray(parsed.weeklyFocus) && parsed.weeklyFocus.length === 7) {
        try {
          localStorage.setItem('activeday_weekly_focus_v1', JSON.stringify(parsed.weeklyFocus));
        } catch {
          // ignore
        }
      }
      const daysToImport = Array.isArray(parsed.allDays)
        ? parsed.allDays
        : parsed.currentDay
          ? [parsed.currentDay]
          : [];
      const count = await importAllDays(daysToImport);
      showToast(count > 0 ? `✓ Imported ${count} day${count === 1 ? '' : 's'}` : '✓ Imported settings');
    } catch {
      showToast('⚠ Invalid backup JSON file');
    }
  };

  const todayStr = toDateInputValue(new Date());

  return (
    <div className="shell">
      <a href="#main" className="sr-only">
        Skip to content
      </a>

      {/* Desktop Left Sidebar */}
      <aside className="sidebar" aria-label="Primary navigation">
        <div>
          <div className="brand">
            <div className="logo" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9-9 4.03-9 9 4.03 9 9 9Z" />
                <path d="M12 7v5l3 3" />
              </svg>
            </div>
            <div>
              <h1>VitalsOS</h1>
              <p>{settings.profile.displayName ? `Hi, ${settings.profile.displayName}` : 'Nutrition, Movement & Recovery'}</p>
            </div>
          </div>

          <nav className="sidebar-nav">
            <button
              type="button"
              className={`nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
              aria-current={activeView === 'dashboard' ? 'page' : undefined}
              onClick={() => setActiveView('dashboard')}
            >
              <span>Overview</span>
              <span className="nav-badge">{allDays.length}d</span>
            </button>
            <button
              type="button"
              className={`nav-item ${activeView === 'diet' ? 'active' : ''}`}
              aria-current={activeView === 'diet' ? 'page' : undefined}
              onClick={() => setActiveView('diet')}
            >
              <span>Diet &amp; Macros</span>
              <span className="nav-badge">{currentDay.foods.length}</span>
            </button>
            <button
              type="button"
              className={`nav-item ${activeView === 'exercise' ? 'active' : ''}`}
              aria-current={activeView === 'exercise' ? 'page' : undefined}
              onClick={() => setActiveView('exercise')}
            >
              <span>Workouts</span>
              <span className="nav-badge">{currentDay.exercises.length}</span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={() => setQuickAddOpen(true)}
          >
            + Quick log
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%' }}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? '☀ Light mode' : '☾ Dark mode'}
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main id="main" className="main-area" style={{ opacity: ready ? 1 : 0.7, transition: 'opacity 150ms ease' }}>
        {/* Mobile Header */}
        <header className="mobile-topbar">
          <div className="brand">
            <div className="logo" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9-9 4.03-9 9 4.03 9 9 9Z" />
                <path d="M12 7v5l3 3" />
              </svg>
            </div>
            <div>
              <h1>VitalsOS</h1>
              <p>Nutrition, movement &amp; recovery</p>
            </div>
          </div>
          <div className="inline">
            <button type="button" className="btn btn-primary" style={{ minHeight: '38px', padding: '0.4rem 0.9rem' }} onClick={() => setQuickAddOpen(true)}>
              + Quick
            </button>
            <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? '☀' : '☾'}
            </button>
          </div>
        </header>

        {/* Interactive Command Bar */}
        <div className="command-bar">
          <div className="date-nav">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setCurrentDate(shiftDate(currentDate, -1))}
              aria-label="Previous day"
              title="Previous day"
            >
              ‹
            </button>
            <input
              aria-label="Select date"
              type="date"
              value={currentDate}
              onChange={(e) => e.target.value && setCurrentDate(e.target.value)}
            />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setCurrentDate(shiftDate(currentDate, 1))}
              aria-label="Next day"
              title="Next day"
            >
              ›
            </button>
            {currentDate !== todayStr && (
              <button
                type="button"
                className="chip-btn"
                onClick={() => setCurrentDate(todayStr)}
              >
                Jump to Today
              </button>
            )}
          </div>

          <div className="quick-strip">
            <button
              type="button"
              className="chip-btn"
              onClick={() =>
                handleAddFood({
                  meal: 'Snack',
                  name: 'Whey protein',
                  calories: 120,
                  protein: 24,
                  time: currentTimeValue(),
                })
              }
            >
              + Whey (24g)
            </button>
            <button
              type="button"
              className="chip-btn"
              onClick={() =>
                handleAddExercise({
                  type: 'Strength',
                  name: 'Morning gym',
                  minutes: 60,
                  burn: 320,
                  intensity: 'Moderate',
                })
              }
            >
              + 60m Gym
            </button>
            <button
              type="button"
              className="chip-btn"
              onClick={() =>
                handleAddExercise({
                  type: 'Walk',
                  name: 'Brisk walk',
                  minutes: 30,
                  burn: 140,
                  intensity: 'Moderate',
                })
              }
            >
              + 30m Walk
            </button>
          </div>
        </div>

        {/* Hero Bento Grid */}
        <section className="hero-grid">
          <TodayHero
            calories={totals.calories}
            protein={totals.protein}
            minutes={totals.minutes}
            burn={totals.burn}
            stepsToday={currentDay.stepsToday}
            targets={settings.targets}
            onAddSteps={handleAddSteps}
          />
          <WeeklyFocus currentDate={currentDate} />
        </section>

        {/* Active View */}
        {activeView === 'dashboard' && (
          <DashboardView
            currentDate={currentDate}
            currentDay={currentDay}
            allDays={allDays}
            settings={settings}
            onSaveSettings={saveSettings}
            onSaveSteps={handleSaveSteps}
            onSelectDate={setCurrentDate}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onResetCurrentDay={handleResetCurrentDay}
          />
        )}

        {activeView === 'diet' && (
          <DietView
            currentDate={currentDate}
            foods={currentDay.foods}
            onAddFood={handleAddFood}
            onUpdateFood={handleUpdateFood}
            onRemoveFood={handleRemoveFood}
          />
        )}

        {activeView === 'exercise' && (
          <ExerciseView
            exercises={currentDay.exercises}
            onAddExercise={handleAddExercise}
            onUpdateExercise={handleUpdateExercise}
            onRemoveExercise={handleRemoveExercise}
          />
        )}

        <footer className="app-footer">
          <div>© 2026 Ashutosh Mishra. All rights reserved.</div>
          <div>
            Portfolio:{' '}
            <a href="https://ashutosh-m.vercel.app/" target="_blank" rel="noopener noreferrer">
              https://ashutosh-m.vercel.app/
            </a>
          </div>
        </footer>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-tabs" aria-label="Mobile tabs">
        <button
          type="button"
          className={`tab-btn ${activeView === 'dashboard' ? 'active' : ''}`}
          aria-current={activeView === 'dashboard' ? 'page' : undefined}
          onClick={() => setActiveView('dashboard')}
        >
          Overview
        </button>
        <button
          type="button"
          className={`tab-btn ${activeView === 'diet' ? 'active' : ''}`}
          aria-current={activeView === 'diet' ? 'page' : undefined}
          onClick={() => setActiveView('diet')}
        >
          Diet ({currentDay.foods.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeView === 'exercise' ? 'active' : ''}`}
          aria-current={activeView === 'exercise' ? 'page' : undefined}
          onClick={() => setActiveView('exercise')}
        >
          Workouts ({currentDay.exercises.length})
        </button>
      </nav>

      {toast && (
        <div className="floating-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onQuickAddFood={(entry) => {
          handleAddFood(entry);
          setActiveView('diet');
        }}
        onQuickAddExercise={(entry) => {
          handleAddExercise(entry);
          setActiveView('exercise');
        }}
      />
    </div>
  );
}

export default App;

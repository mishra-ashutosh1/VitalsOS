import { useEffect, useMemo, useRef, useState } from 'react';
import type { DayRecord, GlobalSettings } from '../types';
import { formatNumber, prettyDateLabel, toDateInputValue } from '../utils/format';

interface DashboardViewProps {
  currentDate: string;
  currentDay: DayRecord;
  allDays: DayRecord[];
  settings: GlobalSettings;
  onSaveSettings: (next: GlobalSettings) => void;
  onSaveSteps: (steps: number) => void;
  onSelectDate: (date: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetCurrentDay: () => void;
}

const GOAL_PRESETS = [
  { label: 'Fat loss · 1,800 kcal', goalType: 'Fat loss', calories: 1800, protein: 145, steps: 8000, minutes: 45 },
  { label: 'Maintenance · 2,200 kcal', goalType: 'Maintenance', calories: 2200, protein: 140, steps: 7000, minutes: 45 },
  { label: 'Muscle gain · 2,600 kcal', goalType: 'Muscle gain', calories: 2600, protein: 165, steps: 6000, minutes: 60 },
];

export function DashboardView({
  currentDate,
  currentDay,
  allDays,
  settings,
  onSaveSettings,
  onSaveSteps,
  onSelectDate,
  onExportJson,
  onImportJson,
  onResetCurrentDay,
}: DashboardViewProps) {
  const [profile, setProfile] = useState(settings.profile);
  const [targets, setTargets] = useState(settings.targets);
  const [stepsInput, setStepsInput] = useState(currentDay.stepsToday ? String(currentDay.stepsToday) : '');
  const [savedBanner, setSavedBanner] = useState('');
  const bannerTimerRef = useRef<number | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  const showBanner = (msg: string) => {
    setSavedBanner(msg);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setSavedBanner('');
      bannerTimerRef.current = null;
    }, 2400);
  };

  useEffect(() => {
    setProfile(settings.profile);
    setTargets(settings.targets);
  }, [settings]);

  useEffect(() => {
    setStepsInput(currentDay.stepsToday ? String(currentDay.stepsToday) : '');
  }, [currentDay.stepsToday, currentDate]);

  const multiDayStats = useMemo(() => {
    const daysWithFood = allDays.filter((d) => d.foods && d.foods.length > 0);
    const totalCal = daysWithFood.reduce(
      (sum, d) => sum + d.foods.reduce((a, f) => a + Number(f.calories || 0), 0),
      0
    );
    const totalProt = daysWithFood.reduce(
      (sum, d) => sum + d.foods.reduce((a, f) => a + Number(f.protein || 0), 0),
      0
    );
    const count = daysWithFood.length;
    return {
      loggedFoodDays: count,
      avgCalories: count > 0 ? totalCal / count : 0,
      avgProtein: count > 0 ? totalProt / count : 0,
    };
  }, [allDays]);

  const todayExerciseMinutes = currentDay.exercises.reduce((a, x) => a + Number(x.minutes || 0), 0);
  const todayExerciseBurn = currentDay.exercises.reduce((a, x) => a + Number(x.burn || 0), 0);

  const sortedHistory = useMemo(
    () => [...allDays].sort((a, b) => (a.date < b.date ? 1 : -1)),
    [allDays]
  );

  const last7DaysBars = useMemo(() => {
    const map = new Map(allDays.map((d) => [d.date, d]));
    const bars: Array<{ date: string; label: string; calories: number }> = [];
    const base = new Date(`${currentDate}T00:00:00`);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const key = toDateInputValue(d);
      const rec = map.get(key);
      const cal = rec?.foods?.reduce((s, f) => s + Number(f.calories || 0), 0) || 0;
      bars.push({
        date: key,
        label: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        calories: cal,
      });
    }
    return bars;
  }, [allDays, currentDate]);

  const maxBarCal = Math.max(targets.calories, ...last7DaysBars.map((b) => b.calories), 1);

  const handleSaveSettings = () => {
    const clampedTargets = {
      calories: Math.min(5000, Math.max(1000, Number(targets.calories || 1900))),
      protein: Math.min(300, Math.max(30, Number(targets.protein || 140))),
      steps: Math.min(30000, Math.max(1000, Number(targets.steps || 6000))),
      minutes: Math.min(240, Math.max(10, Number(targets.minutes || 60))),
    };
    setTargets(clampedTargets);
    onSaveSettings({ profile, targets: clampedTargets });
    showBanner('Saved globally');
  };

  return (
    <section aria-label="Dashboard" className="stack">
      <div className="stats-grid">
        <article className="card">
          <h3>Nutrition trend</h3>
          <p className="metric">{formatNumber(multiDayStats.avgCalories)} kcal</p>
          <p className="meta">
            {multiDayStats.loggedFoodDays > 0
              ? `Avg across ${multiDayStats.loggedFoodDays} logged day${multiDayStats.loggedFoodDays > 1 ? 's' : ''}`
              : 'No logged food days yet'}
          </p>
        </article>
        <article className="card">
          <h3>Protein trend</h3>
          <p className="metric">{formatNumber(multiDayStats.avgProtein)} g</p>
          <p className="meta">
            {multiDayStats.loggedFoodDays > 0
              ? `Avg across ${multiDayStats.loggedFoodDays} logged day${multiDayStats.loggedFoodDays > 1 ? 's' : ''}`
              : 'No logged food days yet'}
          </p>
        </article>
        <article className="card">
          <h3>Workout count</h3>
          <p className="metric">{formatNumber(currentDay.exercises.length)}</p>
          <p className="meta">Sessions logged today</p>
        </article>
        <article className="card">
          <h3>Exercise minutes</h3>
          <p className="metric">{formatNumber(todayExerciseMinutes)}m</p>
          <p className="meta">
            {todayExerciseBurn > 0 ? `${formatNumber(todayExerciseBurn)} kcal burned today` : 'Total minutes today'}
          </p>
        </article>
      </div>

      <div className="two-col">
        <article className="card">
          <div className="inline" style={{ justifyContent: 'space-between', alignItems: 'start' }}>
            <div>
              <h3>Profile &amp; targets</h3>
              <p className="meta">Saved globally across all dates. Tap a preset or customize below.</p>
            </div>
            {savedBanner && <span className="toast-msg">✓ {savedBanner}</span>}
          </div>

          <div className="inline" style={{ marginTop: '0.85rem' }}>
            {GOAL_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={`chip-btn ${profile.goalType === preset.goalType && targets.calories === preset.calories ? 'active' : ''}`}
                onClick={() => {
                  const nextProfile = { ...profile, goalType: preset.goalType };
                  const nextTargets = {
                    calories: preset.calories,
                    protein: preset.protein,
                    steps: preset.steps,
                    minutes: preset.minutes,
                  };
                  setProfile(nextProfile);
                  setTargets(nextTargets);
                  onSaveSettings({ profile: nextProfile, targets: nextTargets });
                  showBanner(`Applied ${preset.goalType}`);
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="form-grid" style={{ marginTop: '1rem' }}>
            <div>
              <label htmlFor="displayName">Name (optional)</label>
              <input
                id="displayName"
                type="text"
                placeholder="Your name"
                value={profile.displayName}
                onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="goalType">Goal</label>
              <select
                id="goalType"
                value={profile.goalType}
                onChange={(e) => setProfile({ ...profile, goalType: e.target.value })}
              >
                <option value="">Select</option>
                <option value="Fat loss">Fat loss</option>
                <option value="Muscle gain">Muscle gain</option>
                <option value="Maintenance">Maintenance</option>
                <option value="General health">General health</option>
              </select>
            </div>
            <div>
              <label htmlFor="dietType">Diet style</label>
              <select
                id="dietType"
                value={profile.dietType}
                onChange={(e) => setProfile({ ...profile, dietType: e.target.value })}
              >
                <option value="">Select</option>
                <option value="Vegetarian">Vegetarian</option>
                <option value="Vegan">Vegan</option>
                <option value="Non-vegetarian">Non-vegetarian</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="dailyCalorieTarget">Daily calorie target</label>
              <input
                id="dailyCalorieTarget"
                type="number"
                min={1000}
                max={5000}
                step={50}
                value={targets.calories}
                onChange={(e) => setTargets({ ...targets, calories: Number(e.target.value || 0) })}
              />
            </div>
            <div>
              <label htmlFor="dailyProteinTarget">Daily protein target (g)</label>
              <input
                id="dailyProteinTarget"
                type="number"
                min={30}
                max={300}
                step={5}
                value={targets.protein}
                onChange={(e) => setTargets({ ...targets, protein: Number(e.target.value || 0) })}
              />
            </div>
            <div>
              <label htmlFor="dailyStepTarget">Daily steps target</label>
              <input
                id="dailyStepTarget"
                type="number"
                min={1000}
                max={30000}
                step={500}
                value={targets.steps}
                onChange={(e) => setTargets({ ...targets, steps: Number(e.target.value || 0) })}
              />
            </div>
            <div className="full">
              <label htmlFor="defaultWorkoutTarget">Workout target (min)</label>
              <input
                id="defaultWorkoutTarget"
                type="number"
                min={10}
                max={240}
                step={5}
                value={targets.minutes}
                onChange={(e) => setTargets({ ...targets, minutes: Number(e.target.value || 0) })}
              />
            </div>
          </div>

          <div className="actions" style={{ marginTop: '1rem' }}>
            <button className="btn btn-primary" type="button" onClick={handleSaveSettings}>
              Save profile &amp; targets
            </button>
            <button className="btn btn-secondary" type="button" onClick={onExportJson}>
              Export JSON
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => importInputRef.current?.click()}
            >
              Import JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Import JSON backup"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJson(file);
                e.target.value = '';
              }}
            />
            <button className="btn btn-danger" type="button" onClick={onResetCurrentDay}>
              Reset day
            </button>
          </div>
        </article>

        <div className="stack">
          <article className="card">
            <h3>Today&apos;s steps</h3>
            <div className="inline" style={{ marginTop: '0.75rem' }}>
              <input
                id="stepsInput"
                aria-label="Today's steps"
                type="number"
                min={0}
                step={100}
                placeholder="e.g. 6000"
                style={{ flex: '1 1 140px' }}
                value={stepsInput}
                onChange={(e) => setStepsInput(e.target.value)}
              />
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  const val = Math.max(0, Number(stepsInput || 0));
                  setStepsInput(val ? String(val) : '');
                  onSaveSteps(val);
                }}
              >
                Save steps
              </button>
            </div>
          </article>

          <article className="card">
            <h3>7-Day Calorie Pulse &amp; History</h3>
            <p className="meta">Stored locally in IndexedDB. Tap a day to view or edit.</p>

            <div className="mini-bars" aria-label="7 day calorie chart">
              {last7DaysBars.map((bar) => (
                <div key={bar.date} className="mini-bar-col" title={`${prettyDateLabel(bar.date)}: ${formatNumber(bar.calories)} kcal`}>
                  <div
                    className="mini-bar-fill"
                    style={{
                      height: bar.calories === 0 ? '4px' : `${Math.max(10, (bar.calories / maxBarCal) * 100)}%`,
                      opacity: bar.calories === 0 ? 0.18 : bar.date === currentDate ? 1 : 0.55,
                    }}
                  />
                  <span className="mini-bar-label">{bar.label}</span>
                </div>
              ))}
            </div>

            <div className="history-list">
              {!sortedHistory.length ? (
                <div className="empty">
                  No history yet. Log a meal, workout, or steps to see it here.
                </div>
              ) : (
                sortedHistory.map((day) => {
                  const cal = day.foods?.reduce((acc, x) => acc + Number(x.calories || 0), 0) || 0;
                  const prot = day.foods?.reduce((acc, x) => acc + Number(x.protein || 0), 0) || 0;
                  const min = day.exercises?.reduce((acc, x) => acc + Number(x.minutes || 0), 0) || 0;
                  const isCurrent = day.date === currentDate;
                  return (
                    <div key={day.date} className={`history-entry ${isCurrent ? 'active' : ''}`}>
                      <div>
                        <strong>{prettyDateLabel(day.date)}</strong>
                        <div className="tiny">
                          {formatNumber(cal)} kcal · {formatNumber(prot)} g · {formatNumber(min)} min
                        </div>
                      </div>
                      <button
                        className="btn btn-secondary"
                        style={{ minHeight: '32px', padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
                        type="button"
                        onClick={() => onSelectDate(day.date)}
                        disabled={isCurrent}
                      >
                        {isCurrent ? 'Viewing' : 'Load'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';
import type { ExerciseEntry, IntensityType, WorkoutType } from '../types';
import { formatNumber } from '../utils/format';

interface ExerciseViewProps {
  exercises: ExerciseEntry[];
  onAddExercise: (entry: Omit<ExerciseEntry, 'id'>) => void;
  onUpdateExercise: (entry: ExerciseEntry) => void;
  onRemoveExercise: (id: string) => void;
}

const WORKOUT_TYPES: WorkoutType[] = ['Strength', 'Cardio', 'Walk'];
const DURATION_CHIPS = [15, 30, 45, 60, 90];

const EXERCISE_PRESETS: Array<{ label: string; name: string; minutes: number; type: WorkoutType; burn: number }> = [
  { label: '+ 60m Morning gym', name: 'Morning gym', minutes: 60, type: 'Strength', burn: 320 },
  { label: '+ 30m Brisk walk', name: 'Brisk walk', minutes: 30, type: 'Walk', burn: 140 },
  { label: '+ 25m HIIT / Cardio', name: 'Cardio session', minutes: 25, type: 'Cardio', burn: 240 },
];

export function ExerciseView({ exercises, onAddExercise, onUpdateExercise, onRemoveExercise }: ExerciseViewProps) {
  const [selectedWorkout, setSelectedWorkout] = useState<WorkoutType>('Strength');
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('45');
  const [burn, setBurn] = useState('');
  const [intensity, setIntensity] = useState<IntensityType>('Moderate');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ExerciseEntry | null>(null);

  const totalMinutes = exercises.reduce((sum, x) => sum + Number(x.minutes || 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(minutes);
    const burnVal = Number(burn || 0);
    if (!name.trim() || !Number.isFinite(mins) || mins <= 0 || !Number.isFinite(burnVal) || burnVal < 0) {
      return;
    }
    onAddExercise({
      type: selectedWorkout,
      name: name.trim(),
      minutes: mins,
      burn: burnVal,
      intensity,
    });
    setName('');
    setBurn('');
  };

  return (
    <section aria-label="Exercise log" className="two-col">
      <article className="card">
        <h2 className="section-title">Log exercise</h2>
        <p className="meta">Pick a workout type, tap duration, or use a 1-click preset.</p>

        <form className="stack" style={{ marginTop: '1rem' }} onSubmit={handleSubmit}>
          <div className="segmented" role="group" aria-label="Workout type">
            {WORKOUT_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={selectedWorkout === type ? 'active' : ''}
                aria-pressed={selectedWorkout === type}
                onClick={() => setSelectedWorkout(type)}
              >
                {type}
              </button>
            ))}
          </div>

          <div>
            <label>Quick duration</label>
            <div className="inline">
              {DURATION_CHIPS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`chip-btn ${Number(minutes) === mins ? 'active' : ''}`}
                  onClick={() => setMinutes(String(mins))}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div>
              <label htmlFor="exerciseName">Exercise session</label>
              <input
                id="exerciseName"
                type="text"
                required
                placeholder="e.g. Full body A"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="exerciseMinutes">Minutes</label>
              <input
                id="exerciseMinutes"
                type="number"
                min={1}
                step={5}
                required
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="exerciseCalories">Calories burned (optional)</label>
              <input
                id="exerciseCalories"
                type="number"
                min={0}
                step={1}
                placeholder="e.g. 300"
                value={burn}
                onChange={(e) => setBurn(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="exerciseIntensity">Intensity</label>
              <select
                id="exerciseIntensity"
                value={intensity}
                onChange={(e) => setIntensity(e.target.value as IntensityType)}
              >
                <option value="Easy">Easy</option>
                <option value="Moderate">Moderate</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="actions">
            <button className="btn btn-primary" type="submit">
              + Add workout
            </button>
          </div>

          <div>
            <label>Quick 1-click workouts</label>
            <div className="inline">
              {EXERCISE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="chip-btn"
                  onClick={() =>
                    onAddExercise({
                      type: preset.type,
                      name: preset.name,
                      minutes: preset.minutes,
                      burn: preset.burn,
                      intensity: 'Moderate',
                    })
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </article>

      <article className="card">
        <div className="inline" style={{ justifyContent: 'space-between', width: '100%', alignItems: 'start' }}>
          <div>
            <h3>Workout log</h3>
            <p className="meta">Consistency beats perfection.</p>
          </div>
          <div className="inline">
            <div className="pill">
              <span>{formatNumber(exercises.length)} sessions</span>
            </div>
            <div className="pill">
              <span>{formatNumber(totalMinutes)} min</span>
            </div>
          </div>
        </div>

        <div className="list">
          {!exercises.length ? (
            <div className="empty">No workouts logged for this day. Add your gym session, cardio, or walk.</div>
          ) : (
            exercises.map((item) =>
              editingId === item.id && editDraft ? (
                <article key={item.id} className="item" style={{ gridTemplateColumns: '1fr' }}>
                  <div className="form-grid">
                    <div>
                      <label htmlFor={`editExName-${item.id}`}>Session</label>
                      <input
                        id={`editExName-${item.id}`}
                        type="text"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label htmlFor={`editExType-${item.id}`}>Type</label>
                      <select
                        id={`editExType-${item.id}`}
                        value={editDraft.type}
                        onChange={(e) => setEditDraft({ ...editDraft, type: e.target.value as WorkoutType })}
                      >
                        {WORKOUT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`editExMin-${item.id}`}>Minutes</label>
                      <input
                        id={`editExMin-${item.id}`}
                        type="number"
                        min={1}
                        value={editDraft.minutes}
                        onChange={(e) => setEditDraft({ ...editDraft, minutes: Math.max(1, Number(e.target.value || 1)) })}
                      />
                    </div>
                    <div>
                      <label htmlFor={`editExBurn-${item.id}`}>Burn (kcal)</label>
                      <input
                        id={`editExBurn-${item.id}`}
                        type="number"
                        min={0}
                        value={editDraft.burn}
                        onChange={(e) => setEditDraft({ ...editDraft, burn: Math.max(0, Number(e.target.value || 0)) })}
                      />
                    </div>
                  </div>
                  <div className="actions" style={{ marginTop: '0.5rem' }}>
                    <button
                      className="btn btn-primary"
                      style={{ minHeight: '36px', padding: '0.35rem 0.9rem', fontSize: '0.8rem' }}
                      type="button"
                      onClick={() => {
                        if (!editDraft.name.trim()) return;
                        onUpdateExercise({ ...editDraft, name: editDraft.name.trim() });
                        setEditingId(null);
                        setEditDraft(null);
                      }}
                    >
                      Save
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ minHeight: '36px', padding: '0.35rem 0.9rem', fontSize: '0.8rem' }}
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditDraft(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </article>
              ) : (
                <article key={item.id} className="item">
                  <div>
                    <div className="inline" style={{ marginBottom: '0.35rem' }}>
                      <span className="pill">{item.type}</span>
                      <span className="pill">{item.intensity}</span>
                    </div>
                    <h4>{item.name}</h4>
                    <p>
                      {formatNumber(item.minutes)} minutes
                      {item.burn ? ` · ${formatNumber(item.burn)} kcal burn` : ''}
                    </p>
                  </div>
                  <div className="inline">
                    <button
                      className="btn btn-secondary"
                      style={{ minHeight: '36px', padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setEditDraft(item);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-danger"
                      style={{ minHeight: '36px', padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}
                      type="button"
                      onClick={() => onRemoveExercise(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              )
            )
          )}
        </div>
      </article>
    </section>
  );
}

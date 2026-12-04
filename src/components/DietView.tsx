import { useState } from 'react';
import type { FoodEntry, MealType } from '../types';
import { formatNumber, prettyDateLabel } from '../utils/format';

interface DietViewProps {
  currentDate: string;
  foods: FoodEntry[];
  onAddFood: (entry: Omit<FoodEntry, 'id'>) => void;
  onRemoveFood: (id: string) => void;
}

const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Dinner'];

const FOOD_PRESETS = [
  { label: '+ Whey scoop (120 kcal · 24g)', name: 'Whey protein', calories: 120, protein: 24 },
  { label: '+ Paneer meal (350 kcal · 22g)', name: 'Paneer meal', calories: 350, protein: 22 },
  { label: '+ Dal + rice (420 kcal · 16g)', name: 'Dal + rice', calories: 420, protein: 16 },
  { label: '+ Oats & curd (320 kcal · 18g)', name: 'Oats + curd', calories: 320, protein: 18 },
];

export function DietView({ currentDate, foods, onAddFood, onRemoveFood }: DietViewProps) {
  const [selectedMeal, setSelectedMeal] = useState<MealType>('Breakfast');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [time, setTime] = useState('');

  const totalCalories = foods.reduce((sum, f) => sum + Number(f.calories || 0), 0);
  const totalProtein = foods.reduce((sum, f) => sum + Number(f.protein || 0), 0);
  const dateLabel = prettyDateLabel(currentDate);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cal = Number(calories);
    const prot = Number(protein || 0);
    if (!name.trim() || calories === '' || !Number.isFinite(cal) || cal < 0 || !Number.isFinite(prot) || prot < 0) {
      return;
    }
    onAddFood({
      meal: selectedMeal,
      name: name.trim(),
      calories: cal,
      protein: prot,
      time,
    });
    setName('');
    setCalories('');
    setProtein('');
    setTime('');
  };

  return (
    <section aria-label="Diet log" className="two-col">
      <article className="card">
        <h2 className="section-title">Add food entry</h2>
        <p className="meta">Log a custom meal or tap a 1-click preset below.</p>

        <form className="stack" style={{ marginTop: '1rem' }} onSubmit={handleSubmit}>
          <div className="segmented" role="group" aria-label="Meal type">
            {MEAL_TYPES.map((meal) => (
              <button
                key={meal}
                type="button"
                className={selectedMeal === meal ? 'active' : ''}
                aria-pressed={selectedMeal === meal}
                onClick={() => setSelectedMeal(meal)}
              >
                {meal}
              </button>
            ))}
          </div>

          <div className="form-grid">
            <div>
              <label htmlFor="foodName">Food name</label>
              <input
                id="foodName"
                type="text"
                required
                placeholder="e.g. Oats + curd"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="foodCalories">Calories</label>
              <input
                id="foodCalories"
                type="number"
                min={0}
                step={1}
                required
                placeholder="e.g. 320"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="foodProtein">Protein (g)</label>
              <input
                id="foodProtein"
                type="number"
                min={0}
                step={1}
                placeholder="e.g. 22"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="foodTime">Time</label>
              <input id="foodTime" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>

          <div className="actions">
            <button className="btn btn-primary" type="submit">
              + Add food
            </button>
          </div>

          <div>
            <label>Quick 1-click presets ({selectedMeal})</label>
            <div className="inline">
              {FOOD_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="chip-btn"
                  onClick={() =>
                    onAddFood({
                      meal: selectedMeal,
                      name: preset.name,
                      calories: preset.calories,
                      protein: preset.protein,
                      time: '',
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
            <h3>Today&apos;s food log</h3>
            <p className="meta">{foods.length} item{foods.length === 1 ? '' : 's'} logged</p>
          </div>
          <div className="inline">
            <div className="pill">
              <span>{formatNumber(totalCalories)} kcal</span>
            </div>
            <div className="pill">
              <span>{formatNumber(totalProtein)}g protein</span>
            </div>
          </div>
        </div>

        <div className="list">
          {!foods.length ? (
            <div className="empty">
              No meals logged for this day. Add your first meal or tap a quick preset.
            </div>
          ) : (
            foods.map((item) => (
              <article key={item.id} className="item">
                <div>
                  <div className="inline" style={{ marginBottom: '0.35rem' }}>
                    <span className="pill">{item.meal}</span>
                    <span className="pill">{item.time || dateLabel}</span>
                  </div>
                  <h4>{item.name}</h4>
                  <p>
                    {formatNumber(item.calories)} kcal · {formatNumber(item.protein)} g protein
                  </p>
                </div>
                <button
                  className="btn btn-danger"
                  style={{ minHeight: '36px', padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}
                  type="button"
                  onClick={() => onRemoveFood(item.id)}
                >
                  Delete
                </button>
              </article>
            ))
          )}
        </div>
      </article>
    </section>
  );
}

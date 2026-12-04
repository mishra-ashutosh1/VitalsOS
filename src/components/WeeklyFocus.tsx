import { useState } from 'react';

const FOCUS_CYCLE = ['Gym', 'Cardio', 'Walk', 'Mixed', 'Rest'] as const;
type FocusType = (typeof FOCUS_CYCLE)[number];

const INITIAL_SCHEDULE: Array<{ day: string; focus: FocusType }> = [
  { day: 'Mon', focus: 'Gym' },
  { day: 'Tue', focus: 'Cardio' },
  { day: 'Wed', focus: 'Gym' },
  { day: 'Thu', focus: 'Walk' },
  { day: 'Fri', focus: 'Gym' },
  { day: 'Sat', focus: 'Mixed' },
  { day: 'Sun', focus: 'Rest' },
];

const SCHEDULE_KEY = 'activeday_weekly_focus_v1';

function loadSchedule() {
  try {
    const raw = localStorage.getItem(SCHEDULE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === 7) return parsed;
    }
  } catch {
    // ignore
  }
  return INITIAL_SCHEDULE;
}

export function WeeklyFocus({ currentDate }: { currentDate: string }) {
  const [schedule, setSchedule] = useState(loadSchedule);

  const selectedDayName = new Date(`${currentDate}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
  });

  const cycleDayFocus = (idx: number) => {
    const next = schedule.map((item, i) => {
      if (i !== idx) return item;
      const curIdx = FOCUS_CYCLE.indexOf(item.focus as FocusType);
      const nextFocus = FOCUS_CYCLE[(curIdx + 1) % FOCUS_CYCLE.length];
      return { ...item, focus: nextFocus };
    });
    setSchedule(next);
    try {
      localStorage.setItem(SCHEDULE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <aside className="card">
      <div className="inline" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="section-title">Weekly focus</h2>
        <span className="tiny">Tap any day to customize</span>
      </div>
      <div className="week-grid">
        {schedule.map((item, idx) => (
          <button
            key={item.day}
            type="button"
            className={`day-chip ${item.day === selectedDayName ? 'today' : ''}`}
            onClick={() => cycleDayFocus(idx)}
            title="Click to cycle workout focus"
          >
            <span>{item.day}</span>
            <strong>{item.focus}</strong>
          </button>
        ))}
      </div>
      <p className="note">
        Best result: keep meals simple, hit your protein target, and log something every day—even if it is just steps and a brisk walk.
      </p>
    </aside>
  );
}

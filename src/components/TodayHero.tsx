import type { Targets } from '../types';
import { formatNumber } from '../utils/format';

interface TodayHeroProps {
  calories: number;
  protein: number;
  minutes: number;
  burn: number;
  stepsToday: number;
  targets: Targets;
  onAddSteps: (delta: number) => void;
}

interface RingProps {
  value: number;
  target: number;
  color: string;
}

function ProgressRing({ value, target, color }: RingProps) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const ratio = target > 0 ? Math.min(1, Math.max(0, value / target)) : 0;
  const offset = circumference * (1 - ratio);

  return (
    <svg className="ring-svg" viewBox="0 0 52 52" aria-hidden="true">
      <circle className="ring-track" cx="26" cy="26" r={radius} />
      <circle
        className="ring-fill"
        cx="26"
        cy="26"
        r={radius}
        stroke={color}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export function TodayHero({
  calories,
  protein,
  minutes,
  burn,
  stepsToday,
  targets,
  onAddSteps,
}: TodayHeroProps) {
  const left = targets.calories - calories;
  const pct = targets.calories > 0 ? Math.max(0, Math.min(100, (calories / targets.calories) * 100)) : 0;

  return (
    <article className="card accent">
      <div className="inline" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="section-title">Today at a glance</h2>
          <p className="meta">Live macro rings, workout minutes &amp; daily movement.</p>
        </div>
        <div className="inline">
          <button
            type="button"
            className="chip-btn"
            onClick={() => onAddSteps(1000)}
            title="Add 1,000 steps"
          >
            +1k steps
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => onAddSteps(2500)}
            title="Add 2,500 steps"
          >
            +2.5k steps
          </button>
        </div>
      </div>

      <div className="summary-grid">
        <div className="ring-tile">
          <ProgressRing value={calories} target={targets.calories} color="var(--color-primary)" />
          <div className="ring-info">
            <div className="label">Calories</div>
            <div className="value">{formatNumber(calories)}</div>
            <div className="sub">of {formatNumber(targets.calories)}</div>
          </div>
        </div>

        <div className="ring-tile">
          <ProgressRing value={protein} target={targets.protein} color="var(--color-success)" />
          <div className="ring-info">
            <div className="label">Protein</div>
            <div className="value">{formatNumber(protein)}g</div>
            <div className="sub">Aim {formatNumber(targets.protein)}g+</div>
          </div>
        </div>

        <div className="ring-tile">
          <ProgressRing value={minutes} target={targets.minutes} color="var(--color-warning)" />
          <div className="ring-info">
            <div className="label">Exercise</div>
            <div className="value">{formatNumber(minutes)}m</div>
            <div className="sub">Goal {formatNumber(targets.minutes)}m</div>
          </div>
        </div>

        <div className="ring-tile">
          <ProgressRing value={stepsToday} target={targets.steps} color="var(--color-primary)" />
          <div className="ring-info">
            <div className="label">Steps</div>
            <div className="value">{formatNumber(stepsToday)}</div>
            <div className="sub">Goal {formatNumber(targets.steps)}</div>
          </div>
        </div>
      </div>

      <div className="progress-wrap">
        <div className="progress-head">
          <span>Calorie budget</span>
          <strong>
            {left >= 0 ? `${formatNumber(left)} kcal left` : `${formatNumber(Math.abs(left))} kcal over`}
            {burn > 0 ? ` · ${formatNumber(burn)} burned` : ''}
          </strong>
        </div>
        <div className="progress">
          <div className="bar" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </article>
  );
}

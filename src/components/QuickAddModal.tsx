import { useEffect } from 'react';
import type { ExerciseEntry, FoodEntry } from '../types';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  onQuickAddFood: (entry: Omit<FoodEntry, 'id'>) => void;
  onQuickAddExercise: (entry: Omit<ExerciseEntry, 'id'>) => void;
}

export function QuickAddModal({
  open,
  onClose,
  onQuickAddFood,
  onQuickAddExercise,
}: QuickAddModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="quickModalTitle">
        <div className="sheet-head">
          <h3 id="quickModalTitle">Quick add</h3>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close quick add">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="stack">
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => {
              onQuickAddFood({
                meal: 'Breakfast',
                name: 'Whey protein',
                calories: 120,
                protein: 24,
                time: '',
              });
              onClose();
            }}
          >
            Add whey scoop
          </button>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => {
              onQuickAddExercise({
                type: 'Strength',
                name: 'Morning gym',
                minutes: 60,
                burn: 0,
                intensity: 'Moderate',
              });
              onClose();
            }}
          >
            Add 60m gym
          </button>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => {
              onQuickAddExercise({
                type: 'Walk',
                name: 'Brisk walk',
                minutes: 30,
                burn: 0,
                intensity: 'Moderate',
              });
              onClose();
            }}
          >
            Add 30m walk
          </button>
        </div>
      </section>
    </div>
  );
}

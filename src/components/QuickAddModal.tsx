import { useEffect, useRef } from 'react';
import type { ExerciseEntry, FoodEntry } from '../types';
import { currentTimeValue } from '../utils/format';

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
  const firstButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    firstButtonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocused?.focus?.();
    };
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
            ref={firstButtonRef}
            className="btn btn-primary"
            type="button"
            onClick={() => {
              onQuickAddFood({
                meal: 'Snack',
                name: 'Whey protein',
                calories: 120,
                protein: 24,
                time: currentTimeValue(),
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
                burn: 320,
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
                burn: 140,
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

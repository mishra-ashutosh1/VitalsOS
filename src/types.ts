export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
export type WorkoutType = 'Strength' | 'Cardio' | 'Walk';
export type IntensityType = 'Easy' | 'Moderate' | 'Hard';
export type ActiveView = 'dashboard' | 'diet' | 'exercise';
export type Theme = 'light' | 'dark';

export interface FoodEntry {
  id: string;
  meal: MealType;
  name: string;
  calories: number;
  protein: number;
  time: string;
}

export interface ExerciseEntry {
  id: string;
  type: WorkoutType;
  name: string;
  minutes: number;
  burn: number;
  intensity: IntensityType;
}

export interface Profile {
  displayName: string;
  goalType: string;
  dietType: string;
}

export interface Targets {
  calories: number;
  protein: number;
  steps: number;
  minutes: number;
}

export interface DayRecord {
  date: string;
  stepsToday: number;
  foods: FoodEntry[];
  exercises: ExerciseEntry[];
}

export interface GlobalSettings {
  profile: Profile;
  targets: Targets;
}

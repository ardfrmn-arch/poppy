export type ActivityLevel = 'light' | 'moderate' | 'active';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type PrepMode = 'cook' | 'warteg' | 'no_cook';
export type DayKey = 'senin' | 'selasa' | 'rabu' | 'kamis' | 'jumat' | 'sabtu' | 'minggu';
export type MainTab = 'today' | 'menu' | 'sim' | 'ai' | 'progress';

export interface UserProfile {
  name: string;
  age: number;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  dailyDeficitKcal: number;
  prepPreference: PrepMode | 'mixed';
  allergies: string[];
  dailyWaterTargetMl: number;
}

export interface MenuItem {
  id: string;
  name: string;
  slot: MealSlot;
  prepMode: PrepMode;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  estPriceIdr: number;
  prepMinutes: number;
  tags: string[];
  ingredients: string[];
  tips: string;
}

export interface WeeklyPlan {
  days: Record<DayKey, Record<MealSlot, string>>;
  checkedGroceries: Record<string, boolean>;
}

export interface LoggedMeal {
  id: string;
  menuId?: string;
  name: string;
  slot: MealSlot;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  loggedAt: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  loggedMeals: LoggedMeal[];
  waterMl: number;
  workoutDone: boolean;
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface ScannedFoodResult {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  portionTip: string;
}

export interface WorkoutItem {
  id: string;
  dayKey: DayKey;
  dayLabel: string;
  title: string;
  type: 'strength' | 'cardio' | 'custom' | 'rest';
  durationMinutes: number;
  caloriesBurnedEst: number;
  description: string;
}

export interface AppState {
  hasCompletedOnboarding: boolean;
  profile: UserProfile;
  weeklyPlan: WeeklyPlan;
  dailyLogs: Record<string, DailyLog>;
  weightHistory: WeightEntry[];
  weeklyWorkoutChecks: Record<string, boolean>;
  chatHistory: ChatMessage[];
}

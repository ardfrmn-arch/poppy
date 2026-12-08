import {
  ActivityLevel,
  AppState,
  DayKey,
  MealSlot,
  MenuItem,
  UserProfile,
  WeeklyPlan,
} from '../types';
import { SEED_MENUS } from '../data/menus';

export const STORAGE_KEY = 'nutripop_state_v1';

export const DAY_KEYS: DayKey[] = [
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
  'minggu',
];

export const DAY_SHORT_LABELS: Record<DayKey, string> = {
  senin: 'Sen',
  selasa: 'Sel',
  rabu: 'Rab',
  kamis: 'Kam',
  jumat: 'Jum',
  sabtu: 'Sab',
  minggu: 'Min',
};

export const DAY_FULL_LABELS: Record<DayKey, string> = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat',
  sabtu: 'Sabtu',
  minggu: 'Minggu',
};

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Poppy',
  age: 20,
  heightCm: 158,
  startWeightKg: 62,
  currentWeightKg: 62,
  targetWeightKg: 55,
  activityLevel: 'moderate',
  dailyDeficitKcal: 400,
  prepPreference: 'mixed',
  allergies: [],
  dailyWaterTargetMl: 2250,
};

export interface NutritionMetrics {
  bmr: number;
  tdee: number;
  targetCalories: number;
  actualDeficit: number;
  weeklyLossKg: number;
  estimatedWeeks: number;
  isAtMinimumSafeFloor: boolean;
  macros: {
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

export function safeNumber(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Rumus Mifflin-St Jeor Wanita:
 * BMR = (10 * currentWeightKg) + (6.25 * heightCm) - (5 * age) - 161
 * TDEE = BMR * activityFactor
 * targetCalories = Math.max(1200, Math.round(TDEE - dailyDeficitKcal))
 */
export function calculateNutritionMetrics(profile: UserProfile): NutritionMetrics {
  const currentWeightKg = Math.max(30, safeNumber(profile.currentWeightKg, 62));
  const targetWeightKg = Math.max(30, safeNumber(profile.targetWeightKg, 55));
  const heightCm = Math.max(100, safeNumber(profile.heightCm, 158));
  const age = Math.max(12, safeNumber(profile.age, 20));
  const dailyDeficitKcal = Math.max(0, safeNumber(profile.dailyDeficitKcal, 400));
  const activityFactor = ACTIVITY_FACTORS[profile.activityLevel] ?? 1.55;

  const rawBmr = 10 * currentWeightKg + 6.25 * heightCm - 5 * age - 161;
  const bmr = Math.max(800, Math.round(rawBmr));
  const rawTdee = rawBmr * activityFactor;
  const tdee = Math.max(1200, Math.round(rawTdee));

  const unFlooredTarget = Math.round(rawTdee - dailyDeficitKcal);
  const targetCalories = Math.max(1200, unFlooredTarget);
  const isAtMinimumSafeFloor = unFlooredTarget < 1200;

  const actualDeficit = Math.max(0, Math.round(rawTdee - targetCalories));
  const weeklyLossKgRaw = (actualDeficit * 7) / 7700;
  const weeklyLossKg = Math.round(weeklyLossKgRaw * 100) / 100;

  const weightToLose = Math.max(0, currentWeightKg - targetWeightKg);
  const estimatedWeeks =
    weightToLose > 0 && weeklyLossKgRaw > 0
      ? Math.ceil(weightToLose / weeklyLossKgRaw)
      : 0;

  const proteinG = Math.round((targetCalories * 0.3) / 4);
  const carbsG = Math.round((targetCalories * 0.45) / 4);
  const fatG = Math.round((targetCalories * 0.25) / 9);

  return {
    bmr,
    tdee,
    targetCalories,
    actualDeficit,
    weeklyLossKg,
    estimatedWeeks,
    isAtMinimumSafeFloor,
    macros: {
      proteinG,
      carbsG,
      fatG,
    },
  };
}

export interface ProjectionPoint {
  week: number;
  label: string;
  dietOnlyKg: number;
  withWorkoutKg: number;
  targetKg: number;
}

export function buildWeightProjection(params: {
  currentWeightKg: number;
  targetWeightKg: number;
  actualDeficit: number;
  extraWorkoutSessionsPerWeek: number;
  caloriesPerWorkoutSession?: number;
}): {
  points: ProjectionPoint[];
  weeksDietOnly: number;
  weeksWithWorkout: number;
  weeklyLossDietOnlyKg: number;
  weeklyLossWithWorkoutKg: number;
} {
  const startKg = Math.max(30, safeNumber(params.currentWeightKg, 62));
  const targetKg = Math.max(30, safeNumber(params.targetWeightKg, 55));
  const actualDeficit = Math.max(0, safeNumber(params.actualDeficit, 400));
  const sessions = Math.max(0, safeNumber(params.extraWorkoutSessionsPerWeek, 0));
  const kcalPerSession = safeNumber(params.caloriesPerWorkoutSession, 200);

  const weeklyDeficitDiet = actualDeficit * 7;
  const weeklyDeficitWorkout = weeklyDeficitDiet + sessions * kcalPerSession;

  const weeklyLossDietOnlyKg = weeklyDeficitDiet / 7700;
  const weeklyLossWithWorkoutKg = weeklyDeficitWorkout / 7700;

  const diff = Math.max(0, startKg - targetKg);

  const weeksDietOnly =
    diff > 0 && weeklyLossDietOnlyKg > 0 ? Math.ceil(diff / weeklyLossDietOnlyKg) : 0;
  const weeksWithWorkout =
    diff > 0 && weeklyLossWithWorkoutKg > 0
      ? Math.ceil(diff / weeklyLossWithWorkoutKg)
      : 0;

  const totalWeeksToPlot = Math.min(52, Math.max(8, weeksDietOnly, weeksWithWorkout));

  const points: ProjectionPoint[] = [];
  for (let w = 0; w <= totalWeeksToPlot; w++) {
    const dietW = Math.max(targetKg, startKg - weeklyLossDietOnlyKg * w);
    const workoutW = Math.max(targetKg, startKg - weeklyLossWithWorkoutKg * w);
    points.push({
      week: w,
      label: `Mgg ${w}`,
      dietOnlyKg: Number(dietW.toFixed(2)),
      withWorkoutKg: Number(workoutW.toFixed(2)),
      targetKg: Number(targetKg.toFixed(1)),
    });
    if (dietW <= targetKg && workoutW <= targetKg && w >= 4) {
      break;
    }
  }

  return {
    points,
    weeksDietOnly,
    weeksWithWorkout,
    weeklyLossDietOnlyKg: Math.round(weeklyLossDietOnlyKg * 100) / 100,
    weeklyLossWithWorkoutKg: Math.round(weeklyLossWithWorkoutKg * 100) / 100,
  };
}

export interface CheatMealAdjustment {
  calories: number;
  briskWalkMinutes: number;
  joggingMinutes: number;
  ricePortionReduction: string;
  dailySpreadKcal: number;
}

export function calculateCheatMealAdjustment(calories: number): CheatMealAdjustment {
  const safeCal = Math.max(0, Math.round(safeNumber(calories, 0)));
  // Brisk walk burns ~5.2 kcal/min for a ~60kg woman; jogging burns ~8.5 kcal/min
  const briskWalkMinutes = Math.round(safeCal / 5.2);
  const joggingMinutes = Math.round(safeCal / 8.5);
  // 1 kepal nasi putih (~120g) = ~150 kcal
  const riceUnits = safeCal / 150;
  let ricePortionReduction = '1/2 porsi nasi';
  if (riceUnits < 0.75) {
    ricePortionReduction = '1/2 kepal nasi putih (~75 kkal)';
  } else if (riceUnits <= 1.35) {
    ricePortionReduction = '1 kepal nasi putih (~150 kkal)';
  } else if (riceUnits <= 2.1) {
    ricePortionReduction = '1,5 kepal nasi (bagi di makan siang & malam)';
  } else {
    ricePortionReduction = '1 kepal nasi hari ini + 1 kepal besok';
  }

  return {
    calories: safeCal,
    briskWalkMinutes,
    joggingMinutes,
    ricePortionReduction,
    dailySpreadKcal: Math.round(safeCal / 3),
  };
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentDayKey(): DayKey {
  const dayIndex = new Date().getDay(); // 0 = Sun, 1 = Mon ...
  const map: Record<number, DayKey> = {
    1: 'senin',
    2: 'selasa',
    3: 'rabu',
    4: 'kamis',
    5: 'jumat',
    6: 'sabtu',
    0: 'minggu',
  };
  return map[dayIndex] || 'senin';
}

function matchesAllergy(item: MenuItem, allergies: string[]): boolean {
  if (!allergies || allergies.length === 0) return false;
  const hay = `${item.name} ${item.ingredients.join(' ')}`.toLowerCase();
  return allergies.some((al) => {
    const clean = al.trim().toLowerCase();
    return clean.length > 1 && hay.includes(clean);
  });
}

/**
 * Generates a balanced 7-day meal plan tailored to the user's target calories,
 * prep preference, and allergies.
 */
export function generateWeeklyPlan(
  profile: UserProfile,
  menus: MenuItem[] = SEED_MENUS,
  randomizeSeed?: number
): WeeklyPlan {
  const metrics = calculateNutritionMetrics(profile);
  const target = metrics.targetCalories;

  // Target per slot proportions: Breakfast ~22%, Lunch ~34%, Dinner ~29%, Snack ~15%
  const slotTargets: Record<MealSlot, number> = {
    breakfast: Math.round(target * 0.22),
    lunch: Math.round(target * 0.34),
    dinner: Math.round(target * 0.29),
    snack: Math.round(target * 0.15),
  };

  const slots: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
  const days: Record<DayKey, Record<MealSlot, string>> = {
    senin: { breakfast: 'bf-01', lunch: 'ln-01', dinner: 'dn-01', snack: 'sn-01' },
    selasa: { breakfast: 'bf-02', lunch: 'ln-02', dinner: 'dn-02', snack: 'sn-02' },
    rabu: { breakfast: 'bf-03', lunch: 'ln-03', dinner: 'dn-03', snack: 'sn-03' },
    kamis: { breakfast: 'bf-04', lunch: 'ln-04', dinner: 'dn-04', snack: 'sn-04' },
    jumat: { breakfast: 'bf-05', lunch: 'ln-05', dinner: 'dn-05', snack: 'sn-05' },
    sabtu: { breakfast: 'bf-06', lunch: 'ln-06', dinner: 'dn-06', snack: 'sn-06' },
    minggu: { breakfast: 'bf-07', lunch: 'ln-07', dinner: 'dn-07', snack: 'sn-07' },
  };

  const seedOffset =
    typeof randomizeSeed === 'number'
      ? randomizeSeed
      : Math.floor(Math.random() * 100);

  DAY_KEYS.forEach((dayKey, dayIdx) => {
    slots.forEach((slot) => {
      let pool = menus.filter(
        (m) => m.slot === slot && !matchesAllergy(m, profile.allergies)
      );
      if (pool.length === 0) {
        pool = menus.filter((m) => m.slot === slot);
      }

      // Score each menu item based on calorie proximity and prep preference match
      const scored = pool.map((m, idx) => {
        const calDiff = Math.abs(m.calories - slotTargets[slot]);
        const prefBonus =
          profile.prepPreference === 'mixed' || m.prepMode === profile.prepPreference
            ? 0
            : 45;
        // Deterministic rotation across days
        const rotationNoise = ((dayIdx * 3 + idx + seedOffset) % 7) * 12;
        return {
          item: m,
          score: calDiff + prefBonus + rotationNoise,
        };
      });

      scored.sort((a, b) => a.score - b.score);
      const pickIndex = (dayIdx + seedOffset) % Math.min(5, scored.length);
      days[dayKey][slot] = scored[pickIndex]?.item.id || pool[0].id;
    });
  });

  return {
    days,
    checkedGroceries: {},
  };
}

/**
 * Finds an alternative menu for the same slot with similar calories (ideally ±70 kcal)
 */
export function findSwapMenu(
  currentMenuId: string,
  slot: MealSlot,
  profile: UserProfile,
  menus: MenuItem[] = SEED_MENUS
): MenuItem {
  const slotMenus = menus.filter((m) => m.slot === slot);
  const current = slotMenus.find((m) => m.id === currentMenuId) || slotMenus[0];
  const currentIdx = slotMenus.findIndex((m) => m.id === current.id);

  // Filter candidates within ±70 kcal and not matching allergy
  const closeCandidates = slotMenus.filter(
    (m) =>
      m.id !== current.id &&
      Math.abs(m.calories - current.calories) <= 70 &&
      !matchesAllergy(m, profile.allergies)
  );

  if (closeCandidates.length > 0) {
    // Pick the next candidate in cyclic order relative to current
    const afterCurrent = closeCandidates.find(
      (c) => slotMenus.findIndex((s) => s.id === c.id) > currentIdx
    );
    return afterCurrent || closeCandidates[0];
  }

  // Fallback to next item in slot
  const nextIndex = (currentIdx + 1) % slotMenus.length;
  return slotMenus[nextIndex];
}

export type GroceryCategory =
  | 'Protein'
  | 'Karbo & Sayur'
  | 'Buah & Camilan'
  | 'Lainnya';

export interface CategorizedGroceryItem {
  key: string;
  name: string;
  count: number;
  category: GroceryCategory;
}

export function categorizeIngredient(ingredient: string): GroceryCategory {
  const lower = ingredient.toLowerCase();
  if (
    lower.includes('ayam') ||
    lower.includes('telur') ||
    lower.includes('ikan') ||
    lower.includes('tuna') ||
    lower.includes('sapi') ||
    lower.includes('tempe') ||
    lower.includes('tahu') ||
    lower.includes('udang') ||
    lower.includes('sate')
  ) {
    return 'Protein';
  }
  if (
    lower.includes('pisang') ||
    lower.includes('pepaya') ||
    lower.includes('apel') ||
    lower.includes('pir') ||
    lower.includes('alpukat') ||
    lower.includes('edamame') ||
    lower.includes('almond') ||
    lower.includes('yogurt') ||
    lower.includes('susu') ||
    lower.includes('chia') ||
    lower.includes('stroberi') ||
    lower.includes('melon') ||
    lower.includes('kopi') ||
    lower.includes('kacang hijau')
  ) {
    return 'Buah & Camilan';
  }
  if (
    lower.includes('nasi') ||
    lower.includes('roti') ||
    lower.includes('oat') ||
    lower.includes('lontong') ||
    lower.includes('bihun') ||
    lower.includes('tortilla') ||
    lower.includes('kentang') ||
    lower.includes('ubi') ||
    lower.includes('jagung') ||
    lower.includes('bayam') ||
    lower.includes('kangkung') ||
    lower.includes('brokoli') ||
    lower.includes('wortel') ||
    lower.includes('sawi') ||
    lower.includes('buncis') ||
    lower.includes('tauge') ||
    lower.includes('timun') ||
    lower.includes('tomat') ||
    lower.includes('selada') ||
    lower.includes('jamur') ||
    lower.includes('sayur') ||
    lower.includes('capcay') ||
    lower.includes('lalapan')
  ) {
    return 'Karbo & Sayur';
  }
  return 'Lainnya';
}

export function buildGroceryListFromPlan(
  weeklyPlan: WeeklyPlan,
  menus: MenuItem[] = SEED_MENUS
): Record<GroceryCategory, CategorizedGroceryItem[]> {
  const menuMap = new Map(menus.map((m) => [m.id, m]));
  const counts = new Map<string, { name: string; count: number; category: GroceryCategory }>();

  DAY_KEYS.forEach((day) => {
    const daySlots = weeklyPlan.days[day];
    if (!daySlots) return;
    (['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).forEach((slot) => {
      const menuId = daySlots[slot];
      const item = menuMap.get(menuId);
      if (!item) return;
      item.ingredients.forEach((ing) => {
        const normalizedKey = ing.trim().toLowerCase();
        const existing = counts.get(normalizedKey);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(normalizedKey, {
            name: ing.trim(),
            count: 1,
            category: categorizeIngredient(ing),
          });
        }
      });
    });
  });

  const grouped: Record<GroceryCategory, CategorizedGroceryItem[]> = {
    Protein: [],
    'Karbo & Sayur': [],
    'Buah & Camilan': [],
    Lainnya: [],
  };

  counts.forEach((val, key) => {
    grouped[val.category].push({
      key,
      name: val.name,
      count: val.count,
      category: val.category,
    });
  });

  (Object.keys(grouped) as GroceryCategory[]).forEach((cat) => {
    grouped[cat].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  });

  return grouped;
}

export function createInitialAppState(): AppState {
  const today = getTodayDateStr();
  const d1 = new Date();
  d1.setDate(d1.getDate() - 14);
  const d2 = new Date();
  d2.setDate(d2.getDate() - 7);
  const formatD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const profile = { ...DEFAULT_USER_PROFILE };
  const weeklyPlan = generateWeeklyPlan(profile, SEED_MENUS, 1);

  return {
    hasCompletedOnboarding: false,
    profile,
    weeklyPlan,
    dailyLogs: {
      [today]: {
        date: today,
        loggedMeals: [],
        waterMl: 750,
        workoutDone: false,
      },
    },
    weightHistory: [
      { date: formatD(d1), weightKg: 62.6, waistCm: 76 },
      { date: formatD(d2), weightKg: 62.3, waistCm: 75.5 },
      { date: today, weightKg: 62.0, waistCm: 75 },
    ],
    weeklyWorkoutChecks: {
      'wo-senin': true,
      'wo-selasa': true,
    },
    chatHistory: [
      {
        id: 'welcome-msg',
        role: 'model',
        text: 'Halo Poppy! Aku asisten gizi NutriPop-mu. Kamu bisa tanya rekomendasi menu warteg, ide camilan manis rendah kalori, atau tips menyesuaikan menu sesuai sisa kalorimu hari ini.',
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

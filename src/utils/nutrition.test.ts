import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_USER_PROFILE,
  calculateNutritionMetrics,
  buildWeightProjection,
  calculateCheatMealAdjustment,
  generateWeeklyPlan,
  findSwapMenu,
  buildGroceryListFromPlan,
} from './nutrition';
import { SEED_MENUS } from '../data/menus';

test('Mifflin-St Jeor calculation for default Poppy profile is accurate', () => {
  // Poppy: Female, 20 yo, 158 cm, 62 kg, moderate (1.55), deficit 400 kcal
  // BMR = (10 * 62) + (6.25 * 158) - (5 * 20) - 161 = 620 + 987.5 - 100 - 161 = 1346.5 -> 1347
  // TDEE = 1346.5 * 1.55 = 2087.075 -> 2087
  // Target Calories = max(1200, round(2087.075 - 400)) = 1687
  const metrics = calculateNutritionMetrics(DEFAULT_USER_PROFILE);
  assert.equal(metrics.bmr, 1347);
  assert.equal(metrics.tdee, 2087);
  assert.equal(metrics.targetCalories, 1687);
  assert.equal(metrics.actualDeficit, 400);
  assert.equal(metrics.isAtMinimumSafeFloor, false);
  // Macros: Protein 30% (1687 * 0.3 / 4 = 127g), Carbs 45% (1687 * 0.45 / 4 = 190g), Fat 25% (1687 * 0.25 / 9 = 47g)
  assert.equal(metrics.macros.proteinG, 127);
  assert.equal(metrics.macros.carbsG, 190);
  assert.equal(metrics.macros.fatG, 47);
  assert.ok(metrics.weeklyLossKg > 0.35 && metrics.weeklyLossKg < 0.38);
  assert.equal(metrics.estimatedWeeks, 20);
});

test('Target calories enforces 1200 kcal safe floor when deficit is too high or TDEE is low', () => {
  const lowProfile = {
    ...DEFAULT_USER_PROFILE,
    currentWeightKg: 45,
    heightCm: 148,
    activityLevel: 'light' as const,
    dailyDeficitKcal: 600,
  };
  const metrics = calculateNutritionMetrics(lowProfile);
  assert.equal(metrics.targetCalories, 1200);
  assert.equal(metrics.isAtMinimumSafeFloor, true);
  assert.ok(metrics.actualDeficit >= 0);
});

test('SEED_MENUS contains at least 40 local Indonesian menus across all 4 slots and 3 prep modes', () => {
  assert.ok(SEED_MENUS.length >= 40, `Expected >= 40 menus, got ${SEED_MENUS.length}`);
  const slots = new Set(SEED_MENUS.map((m) => m.slot));
  assert.deepEqual(Array.from(slots).sort(), ['breakfast', 'dinner', 'lunch', 'snack']);
  const modes = new Set(SEED_MENUS.map((m) => m.prepMode));
  assert.deepEqual(Array.from(modes).sort(), ['cook', 'no_cook', 'warteg']);
});

test('Weekly plan generator & 1-Tap Swap work deterministically and aggregate groceries', () => {
  const plan = generateWeeklyPlan(DEFAULT_USER_PROFILE, SEED_MENUS, 3);
  assert.ok(plan.days.senin.breakfast);
  assert.ok(plan.days.minggu.dinner);

  const currentBreakfastId = plan.days.senin.breakfast;
  const swapped = findSwapMenu(currentBreakfastId, 'breakfast', DEFAULT_USER_PROFILE, SEED_MENUS);
  assert.notEqual(swapped.id, currentBreakfastId);
  assert.equal(swapped.slot, 'breakfast');

  const groceries = buildGroceryListFromPlan(plan, SEED_MENUS);
  const totalItems =
    groceries.Protein.length +
    groceries['Karbo & Sayur'].length +
    groceries['Buah & Camilan'].length +
    groceries.Lainnya.length;
  assert.ok(totalItems > 5);
});

test('Weight projection and cheat meal simulator handle edge cases safely without NaN', () => {
  const proj = buildWeightProjection({
    currentWeightKg: 62,
    targetWeightKg: 55,
    actualDeficit: 400,
    extraWorkoutSessionsPerWeek: 3,
  });
  assert.ok(proj.points.length > 0);
  assert.ok(proj.weeksWithWorkout <= proj.weeksDietOnly);

  const cheat = calculateCheatMealAdjustment(280);
  assert.equal(cheat.calories, 280);
  assert.ok(cheat.briskWalkMinutes > 40);
  assert.ok(cheat.joggingMinutes > 25);
});

import React, { useState } from 'react';
import {
  Droplets,
  Plus,
  Minus,
  RefreshCw,
  Check,
  UserCog,
  PlusCircle,
  Trash2,
  Sparkles,
  Clock,
  X,
} from 'lucide-react';
import {
  DailyLog,
  DayKey,
  LoggedMeal,
  MealSlot,
  MenuItem,
  UserProfile,
  WeeklyPlan,
} from '../types';
import { PREP_MODE_LABELS, SEED_MENUS, SLOT_LABELS } from '../data/menus';
import {
  DAY_FULL_LABELS,
  calculateNutritionMetrics,
  getCurrentDayKey,
  safeNumber,
} from '../utils/nutrition';

interface TabTodayProps {
  profile: UserProfile;
  weeklyPlan: WeeklyPlan;
  todayLog: DailyLog;
  hasCompletedOnboarding: boolean;
  onOpenProfileModal: () => void;
  onUpdateWater: (deltaMl: number) => void;
  onLogMeal: (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => void;
  onRemoveLoggedMeal: (loggedMealId: string) => void;
  onSwapPlanSlot: (day: DayKey, slot: MealSlot) => void;
}

export const TabToday: React.FC<TabTodayProps> = ({
  profile,
  weeklyPlan,
  todayLog,
  hasCompletedOnboarding,
  onOpenProfileModal,
  onUpdateWater,
  onLogMeal,
  onRemoveLoggedMeal,
  onSwapPlanSlot,
}) => {
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualSlot, setManualSlot] = useState<MealSlot>('lunch');
  const [manualCalories, setManualCalories] = useState('350');
  const [manualProtein, setManualProtein] = useState('20');
  const [manualCarbs, setManualCarbs] = useState('40');
  const [manualFat, setManualFat] = useState('12');

  const metrics = calculateNutritionMetrics(profile);
  const currentDayKey = getCurrentDayKey();
  const todayPlanSlots = weeklyPlan.days[currentDayKey] || weeklyPlan.days.senin;

  const consumedCalories = todayLog.loggedMeals.reduce((sum, m) => sum + m.calories, 0);
  const consumedProtein = todayLog.loggedMeals.reduce((sum, m) => sum + m.proteinG, 0);
  const consumedCarbs = todayLog.loggedMeals.reduce((sum, m) => sum + m.carbsG, 0);
  const consumedFat = todayLog.loggedMeals.reduce((sum, m) => sum + m.fatG, 0);

  const remainingCalories = metrics.targetCalories - consumedCalories;
  const calProgressPct = Math.min(
    100,
    Math.round((consumedCalories / Math.max(1, metrics.targetCalories)) * 100)
  );

  const waterTarget = Math.max(1000, profile.dailyWaterTargetMl || 2250);
  const waterProgressPct = Math.min(
    100,
    Math.round((todayLog.waterMl / waterTarget) * 100)
  );
  const glassesCount = Math.round(todayLog.waterMl / 250);
  const totalGlassesTarget = Math.round(waterTarget / 250);

  // SVG Ring calculation
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, calProgressPct) / 100) * circumference;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) return;
    onLogMeal({
      name: manualName.trim(),
      slot: manualSlot,
      calories: Math.max(0, Math.round(safeNumber(manualCalories, 0))),
      proteinG: Math.max(0, Math.round(safeNumber(manualProtein, 0))),
      carbsG: Math.max(0, Math.round(safeNumber(manualCarbs, 0))),
      fatG: Math.max(0, Math.round(safeNumber(manualFat, 0))),
    });
    setManualName('');
    setIsManualModalOpen(false);
  };

  const slots: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
  const menuMap = new Map<string, MenuItem>(SEED_MENUS.map((m) => [m.id, m]));

  return (
    <div className="space-y-4 pb-6">
      {/* Header Sapaan */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <p className="text-xs font-medium text-[#64748B]">
            Jadwal {DAY_FULL_LABELS[currentDayKey]} · Target Defisit -{metrics.actualDeficit} kkal
          </p>
          <h1 className="text-xl font-bold text-[#1A202C] tracking-tight">
            Halo, {profile.name}!
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenProfileModal}
          aria-label="Edit Profil"
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs text-xs font-semibold text-[#1A202C] hover:border-[#2E7D5B] flex items-center gap-1.5 transition-colors"
        >
          <UserCog className="w-4 h-4 text-[#2E7D5B]" />
          <span>Profil</span>
        </button>
      </div>

      {/* Onboarding Banner if first time */}
      {!hasCompletedOnboarding && (
        <div className="rounded-2xl bg-[#E8F3EE] p-4 border border-[#2E7D5B]/20 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#2E7D5B]">
              Profil Default Poppy Aktif ({profile.currentWeightKg} kg → {profile.targetWeightKg} kg)
            </p>
            <p className="text-xs text-[#1A202C] mt-0.5">
              Klik tombol di samping jika kamu ingin menyesuaikan berat badan, tinggi, atau preferensi makanmu.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProfileModal}
            className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold hover:bg-[#25664A] transition-colors"
          >
            Sesuaikan
          </button>
        </div>
      )}

      {/* Kartu Ringkasan Kalori & Makro */}
      <section
        aria-label="Ringkasan Kalori Harian"
        className="rounded-2xl bg-white p-5 shadow-xs border border-slate-100"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-medium text-[#64748B]">
              Sisa Kuota Kalori Hari Ini
            </span>
            <div className="text-3xl font-bold text-[#1A202C] tabular-nums tracking-tight">
              {remainingCalories >= 0 ? (
                <>
                  {remainingCalories}{' '}
                  <span className="text-sm font-medium text-[#64748B]">kkal tersisa</span>
                </>
              ) : (
                <span className="text-[#D97742]">
                  +{Math.abs(remainingCalories)}{' '}
                  <span className="text-sm font-medium">kkal di atas target</span>
                </span>
              )}
            </div>
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#64748B] tabular-nums pt-0.5">
              <span className="whitespace-nowrap">Terpakai: {consumedCalories} kkal</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Target: {metrics.targetCalories} kkal</span>
            </div>
          </div>

          {/* Progress Ring */}
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 92 92">
              <circle
                cx="46"
                cy="46"
                r={radius}
                fill="none"
                stroke="#E8F3EE"
                strokeWidth="8"
              />
              <circle
                cx="46"
                cy="46"
                r={radius}
                fill="none"
                stroke={remainingCalories >= 0 ? '#2E7D5B' : '#D97742'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
              <span className="text-sm font-bold text-[#1A202C]">{calProgressPct}%</span>
              <span className="text-[10px] text-[#64748B]">Terpenuhi</span>
            </div>
          </div>
        </div>

        {/* 3 Progress Bars Makro */}
        <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100">
          {/* Protein */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#1A202C]">Protein</span>
              <span className="text-[#64748B] tabular-nums">
                {consumedProtein}/{metrics.macros.proteinG}g
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D97742] transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((consumedProtein / Math.max(1, metrics.macros.proteinG)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>

          {/* Karbo */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#1A202C]">Karbo</span>
              <span className="text-[#64748B] tabular-nums">
                {consumedCarbs}/{metrics.macros.carbsG}g
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2E7D5B] transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((consumedCarbs / Math.max(1, metrics.macros.carbsG)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>

          {/* Lemak */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#1A202C]">Lemak</span>
              <span className="text-[#64748B] tabular-nums">
                {consumedFat}/{metrics.macros.fatG}g
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4A6FA5] transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((consumedFat / Math.max(1, metrics.macros.fatG)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Tracker Hidrasi */}
      <section
        aria-label="Tracker Air Minum"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#4A6FA5]/10 text-[#4A6FA5] flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#1A202C] truncate">Hidrasi Air Minum</h2>
              <p className="text-xs text-[#64748B] tabular-nums">
                {todayLog.waterMl} / {waterTarget} ml ({glassesCount}/{totalGlassesTarget} gelas)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateWater(-250)}
              disabled={todayLog.waterMl <= 0}
              aria-label="Kurangi 250 ml air"
              className="min-h-[44px] px-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B] hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 tabular-nums whitespace-nowrap shrink-0 transition-colors"
            >
              <Minus className="w-3.5 h-3.5 shrink-0" />
              <span>250 ml</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateWater(250)}
              aria-label="Tambah 250 ml air"
              className="min-h-[44px] px-3 rounded-xl bg-[#4A6FA5] text-white text-xs font-semibold hover:bg-[#3d5d8c] flex items-center gap-1 tabular-nums whitespace-nowrap shrink-0 transition-colors shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>250 ml</span>
            </button>
          </div>
        </div>

        {/* Visual Glass Indicators & Progress Bar */}
        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden mb-2.5">
          <div
            className="h-full rounded-full bg-[#4A6FA5] transition-all duration-300"
            style={{ width: `${waterProgressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-1">
          {Array.from({ length: Math.min(10, totalGlassesTarget) }).map((_, idx) => {
            const filled = idx < glassesCount;
            return (
              <div
                key={idx}
                className={`h-2 flex-1 rounded-sm transition-colors ${
                  filled ? 'bg-[#4A6FA5]' : 'bg-slate-200/70'
                }`}
              />
            );
          })}
        </div>
      </section>

      {/* Rencana Makan Hari Ini (4 Slot) */}
      <section aria-label="Rencana Makan Hari Ini" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1A202C]">Rencana Makan Hari Ini</h2>
            <p className="text-xs text-[#64748B]">
              1-tap catat menu yang sudah dimakan atau tukar jika ingin opsi lain
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsManualModalOpen(true)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#E8F3EE] text-[#2E7D5B] text-xs font-semibold hover:bg-[#d7ebe1] flex items-center gap-1.5 transition-colors shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Log Manual</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {slots.map((slot) => {
            const menuId = todayPlanSlots[slot];
            const item = menuMap.get(menuId) || SEED_MENUS.find((m) => m.slot === slot)!;
            const matchingLogged = todayLog.loggedMeals.find(
              (l) => l.menuId === item.id || (l.slot === slot && l.name === item.name)
            );
            const isEaten = Boolean(matchingLogged);

            return (
              <div
                key={slot}
                className={`rounded-2xl bg-white p-4 shadow-xs border transition-colors ${
                  isEaten ? 'border-[#2E7D5B]/40 bg-[#F8FAF8]' : 'border-slate-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span className="font-semibold text-[#2E7D5B]">
                        {SLOT_LABELS[slot]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{PREP_MODE_LABELS[item.prepMode]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Rp{item.estPriceIdr.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#1A202C] leading-snug">
                      {item.name}
                    </h3>
                    <div className="flex items-center flex-wrap gap-2 text-xs text-[#64748B] tabular-nums">
                      <span className="font-semibold text-[#1A202C]">
                        {item.calories} kkal
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#D97742] font-medium">
                        P: {item.proteinG}g
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>K: {item.carbsG}g</span>
                      <span aria-hidden="true">·</span>
                      <span>L: {item.fatG}g</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSwapPlanSlot(currentDayKey, slot)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B] hover:text-[#1A202C] hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Tukar</span>
                  </button>

                  {isEaten && matchingLogged ? (
                    <button
                      type="button"
                      onClick={() => onRemoveLoggedMeal(matchingLogged.id)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E8F3EE] text-[#2E7D5B] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#d6eadf] transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Tercatat (Batalkan)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onLogMeal({
                          menuId: item.id,
                          name: item.name,
                          slot,
                          calories: item.calories,
                          proteinG: item.proteinG,
                          carbsG: item.carbsG,
                          fatG: item.fatG,
                        })
                      }
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#25664A] transition-colors shadow-2xs"
                    >
                      <Check className="w-4 h-4" />
                      <span>Sudah Dimakan</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daftar Makanan yang Sudah Dicatat Hari Ini */}
      <section
        aria-label="Catatan Makanan Hari Ini"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1A202C]">
            Log Makanan Hari Ini ({todayLog.loggedMeals.length})
          </h2>
          <span className="text-xs font-semibold text-[#2E7D5B] tabular-nums">
            Total {consumedCalories} kkal
          </span>
        </div>

        {todayLog.loggedMeals.length === 0 ? (
          <p className="text-xs text-[#64748B] py-2">
            Belum ada makanan yang dicatat hari ini. Klik tombol &ldquo;Sudah Dimakan&rdquo; di atas atau tambah log manual.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {todayLog.loggedMeals.map((meal) => (
              <div
                key={meal.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1A202C] truncate">
                    {meal.name}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] tabular-nums">
                    <span>{SLOT_LABELS[meal.slot]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#1A202C]">
                      {meal.calories} kkal
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>P: {meal.proteinG}g</span>
                    <span>K: {meal.carbsG}g</span>
                    <span>L: {meal.fatG}g</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveLoggedMeal(meal.id)}
                  aria-label={`Hapus ${meal.name} dari log`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#64748B] hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal Tambah Log Manual Cepat */}
      {isManualModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-log-title"
        >
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="manual-log-title" className="text-base font-bold text-[#1A202C]">
                Tambah Log Makanan Manual
              </h3>
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                aria-label="Tutup modal log manual"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                  Nama Makanan / Minuman
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Nasi Padang Ayam Bakar Tanpa Kuah"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#1A202C] focus:outline-none focus:border-[#2E7D5B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                  Waktu Makan
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {slots.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setManualSlot(s)}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                        manualSlot === s
                          ? 'bg-[#E8F3EE] border-[#2E7D5B] text-[#2E7D5B]'
                          : 'border-slate-200 text-[#64748B]'
                      }`}
                    >
                      {SLOT_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                    Kalori (kkal)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={3000}
                    required
                    value={manualCalories}
                    onChange={(e) => setManualCalories(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#2E7D5B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={300}
                    value={manualProtein}
                    onChange={(e) => setManualProtein(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#2E7D5B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                    Karbohidrat (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={400}
                    value={manualCarbs}
                    onChange={(e) => setManualCarbs(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#2E7D5B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                    Lemak (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={manualFat}
                    onChange={(e) => setManualFat(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#2E7D5B]"
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold hover:bg-[#25664A]"
                >
                  Simpan ke Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

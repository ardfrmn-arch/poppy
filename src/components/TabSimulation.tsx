import React, { useState } from 'react';
import {
  Check,
  ShieldCheck,
  Flame,
  Footprints,
  UtensilsCrossed,
  Calendar,
  TrendingDown,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActivityLevel, UserProfile } from '../types';
import { CHEAT_MEAL_PRESETS } from '../data/education';
import {
  buildWeightProjection,
  calculateCheatMealAdjustment,
  calculateNutritionMetrics,
  safeNumber,
} from '../utils/nutrition';

interface TabSimulationProps {
  profile: UserProfile;
  onApplyToProfile: (updated: Partial<UserProfile>) => void;
}

export const TabSimulation: React.FC<TabSimulationProps> = ({
  profile,
  onApplyToProfile,
}) => {
  const [simCurrentWeight, setSimCurrentWeight] = useState(profile.currentWeightKg);
  const [simTargetWeight, setSimTargetWeight] = useState(profile.targetWeightKg);
  const [simHeight, setSimHeight] = useState(profile.heightCm);
  const [simAge, setSimAge] = useState(profile.age);
  const [simDeficit, setSimDeficit] = useState(profile.dailyDeficitKcal);
  const [simActivity, setSimActivity] = useState<ActivityLevel>(profile.activityLevel);
  const [extraWorkouts, setExtraWorkouts] = useState(3);
  const [appliedToast, setAppliedToast] = useState(false);

  // Cheat meal simulator state
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    CHEAT_MEAL_PRESETS[0].id
  );
  const [customCalories, setCustomCalories] = useState<string>(
    String(CHEAT_MEAL_PRESETS[0].calories)
  );

  const simProfile: UserProfile = {
    ...profile,
    currentWeightKg: simCurrentWeight,
    targetWeightKg: simTargetWeight,
    heightCm: simHeight,
    age: simAge,
    dailyDeficitKcal: simDeficit,
    activityLevel: simActivity,
  };

  const simMetrics = calculateNutritionMetrics(simProfile);
  const projection = buildWeightProjection({
    currentWeightKg: simCurrentWeight,
    targetWeightKg: simTargetWeight,
    actualDeficit: simMetrics.actualDeficit,
    extraWorkoutSessionsPerWeek: extraWorkouts,
    caloriesPerWorkoutSession: 200,
  });

  // Estimated target date
  const activeWeeks =
    extraWorkouts > 0 ? projection.weeksWithWorkout : projection.weeksDietOnly;
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + activeWeeks * 7);
  const targetDateFormatted = targetDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const handleApply = () => {
    onApplyToProfile({
      currentWeightKg: simCurrentWeight,
      targetWeightKg: simTargetWeight,
      heightCm: simHeight,
      age: simAge,
      dailyDeficitKcal: simDeficit,
      activityLevel: simActivity,
    });
    setAppliedToast(true);
    setTimeout(() => setAppliedToast(false), 2000);
  };

  const cheatAdjustment = calculateCheatMealAdjustment(safeNumber(customCalories, 280));

  return (
    <div className="space-y-4 pb-6">
      <div className="pt-1">
        <h1 className="text-xl font-bold text-[#1A202C] tracking-tight">
          Simulasi Diet & What-If Engine
        </h1>
        <p className="text-xs text-[#64748B]">
          Geser slider untuk melihat dampak defisit kalori dan olahraga secara real-time
        </p>
      </div>

      {/* KPI Strip */}
      <section
        aria-label="Ringkasan Hasil Simulasi"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3"
      >
        <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
          <div className="rounded-xl bg-[#F8FAF8] p-2.5">
            <p className="text-[11px] text-[#64748B]">Target Kalori</p>
            <p className="text-base font-bold text-[#2E7D5B]">
              {simMetrics.targetCalories}{' '}
              <span className="text-[11px] font-normal">kkal</span>
            </p>
            <p className="text-[10px] text-[#64748B]">TDEE {simMetrics.tdee}</p>
          </div>

          <div className="rounded-xl bg-[#F8FAF8] p-2.5">
            <p className="text-[11px] text-[#64748B]">Estimasi Durasi</p>
            <p className="text-base font-bold text-[#1A202C]">
              {activeWeeks > 0 ? `${activeWeeks} mgg` : 'Tercapai'}
            </p>
            <p className="text-[10px] text-[#64748B] truncate">
              {activeWeeks > 0 ? `~${targetDateFormatted}` : 'Pertahankan'}
            </p>
          </div>

          <div className="rounded-xl bg-[#F8FAF8] p-2.5">
            <p className="text-[11px] text-[#64748B]">Laju Turun</p>
            <p className="text-base font-bold text-[#D97742]">
              -
              {extraWorkouts > 0
                ? projection.weeklyLossWithWorkoutKg
                : projection.weeklyLossDietOnlyKg}{' '}
              <span className="text-[11px] font-normal">kg/mgg</span>
            </p>
            <p className="text-[10px] text-[#64748B]">
              Defisit -{simMetrics.actualDeficit}
            </p>
          </div>
        </div>

        {simMetrics.isAtMinimumSafeFloor && (
          <div className="rounded-xl bg-[#D97742]/10 px-3 py-2 flex items-center gap-2 text-xs text-[#D97742] font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Kalori otomatis dijaga pada batas aman minimal 1.200 kkal/hari untuk kesehatan hormon & energi.
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handleApply}
          className="w-full min-h-[44px] rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold hover:bg-[#25664A] flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
        >
          <Check className="w-4 h-4" />
          <span>
            {appliedToast
              ? 'Berhasil Diterapkan ke Profil Poppy!'
              : 'Terapkan ke Profil Saya'}
          </span>
        </button>
      </section>

      {/* Kontrol Slider Real-Time */}
      <section
        aria-label="Kontrol Slider Simulasi"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-4"
      >
        <h2 className="text-sm font-bold text-[#1A202C]">Parameter Tubuh & Defisit</h2>

        {/* BB Sekarang & Target BB */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="sim-current-weight" className="font-semibold text-[#1A202C]">
                BB Sekarang
              </label>
              <span className="font-bold text-[#2E7D5B] tabular-nums">
                {simCurrentWeight} kg
              </span>
            </div>
            <input
              id="sim-current-weight"
              type="range"
              min={40}
              max={100}
              step={0.5}
              value={simCurrentWeight}
              onChange={(e) => setSimCurrentWeight(Number(e.target.value))}
              className="w-full accent-[#2E7D5B]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="sim-target-weight" className="font-semibold text-[#1A202C]">
                Target BB
              </label>
              <span className="font-bold text-[#2E7D5B] tabular-nums">
                {simTargetWeight} kg
              </span>
            </div>
            <input
              id="sim-target-weight"
              type="range"
              min={38}
              max={95}
              step={0.5}
              value={simTargetWeight}
              onChange={(e) => setSimTargetWeight(Number(e.target.value))}
              className="w-full accent-[#2E7D5B]"
            />
          </div>
        </div>

        {/* Tinggi Badan & Usia */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="sim-height" className="font-semibold text-[#1A202C]">
                Tinggi Badan
              </label>
              <span className="font-bold text-[#1A202C] tabular-nums">
                {simHeight} cm
              </span>
            </div>
            <input
              id="sim-height"
              type="range"
              min={140}
              max={185}
              step={1}
              value={simHeight}
              onChange={(e) => setSimHeight(Number(e.target.value))}
              className="w-full accent-[#2E7D5B]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="sim-age" className="font-semibold text-[#1A202C]">
                Usia
              </label>
              <span className="font-bold text-[#1A202C] tabular-nums">
                {simAge} tahun
              </span>
            </div>
            <input
              id="sim-age"
              type="range"
              min={16}
              max={45}
              step={1}
              value={simAge}
              onChange={(e) => setSimAge(Number(e.target.value))}
              className="w-full accent-[#2E7D5B]"
            />
          </div>
        </div>

        {/* Defisit Harian */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="sim-deficit" className="font-semibold text-[#1A202C]">
              Defisit Kalori Harian
            </label>
            <span className="font-bold text-[#D97742] tabular-nums">
              -{simDeficit} kkal/hari
            </span>
          </div>
          <input
            id="sim-deficit"
            type="range"
            min={200}
            max={600}
            step={50}
            value={simDeficit}
            onChange={(e) => setSimDeficit(Number(e.target.value))}
            className="w-full accent-[#D97742]"
          />
          <div className="flex justify-between text-[11px] text-[#64748B] tabular-nums">
            <span>200 kkal</span>
            <span>400 kkal</span>
            <span>600 kkal</span>
          </div>
        </div>

        {/* Tingkat Aktivitas (Segmented Buttons) */}
        <div>
          <span className="block text-xs font-semibold text-[#1A202C] mb-1.5">
            Tingkat Aktivitas Harian
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'Ringan' },
                { id: 'moderate', label: 'Sedang' },
                { id: 'active', label: 'Aktif' },
              ] as const
            ).map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => setSimActivity(act.id)}
                className={`min-h-[40px] rounded-xl text-xs font-semibold border transition-colors ${
                  simActivity === act.id
                    ? 'bg-[#E8F3EE] border-[#2E7D5B] text-[#2E7D5B]'
                    : 'bg-white border-slate-200 text-[#64748B]'
                }`}
              >
                {act.label}
              </button>
            ))}
          </div>
        </div>

        {/* Olahraga Tambahan */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="sim-workouts" className="font-semibold text-[#1A202C]">
              Olahraga Tambahan (~200 kkal/sesi)
            </label>
            <span className="font-bold text-[#4A6FA5] tabular-nums">
              {extraWorkouts} sesi/minggu
            </span>
          </div>
          <input
            id="sim-workouts"
            type="range"
            min={0}
            max={6}
            step={1}
            value={extraWorkouts}
            onChange={(e) => setExtraWorkouts(Number(e.target.value))}
            className="w-full accent-[#4A6FA5]"
          />
          <div className="flex justify-between text-[11px] text-[#64748B] tabular-nums">
            <span>0 sesi</span>
            <span>3 sesi/mgg</span>
            <span>6 sesi/mgg</span>
          </div>
        </div>
      </section>

      {/* Grafik Proyeksi Berat Badan (Recharts LineChart) */}
      <section
        aria-label="Grafik Proyeksi Berat Badan"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#1A202C]">
              Kurva Proyeksi Penurunan Berat Badan
            </h2>
            <p className="text-xs text-[#64748B] tabular-nums">
              Defisit Makan ({projection.weeksDietOnly} mgg) vs. +Olahraga ({projection.weeksWithWorkout} mgg)
            </p>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={projection.points}
              margin={{ top: 8, right: 10, left: -18, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={['dataMin - 1', 'dataMax + 1']}
                tick={{ fontSize: 11, fill: '#64748B' }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="monotone"
                dataKey="dietOnlyKg"
                name="Defisit Makan Saja"
                stroke="#D97742"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="withWorkoutKg"
                name="Defisit + Olahraga"
                stroke="#2E7D5B"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Simulator "Tukar Kalori / Cheat Meal" */}
      <section
        aria-label="Simulator Tukar Kalori Cheat Meal"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3.5"
      >
        <div>
          <h2 className="text-sm font-bold text-[#1A202C]">
            Simulator &ldquo;Tukar Kalori / Cheat Meal&rdquo;
          </h2>
          <p className="text-xs text-[#64748B]">
            Lagi pengen jajan? Cek cara menyeimbangkannya tanpa rasa bersalah
          </p>
        </div>

        {/* Preset Cheat Meal Chips */}
        <div className="flex flex-wrap gap-1.5">
          {CHEAT_MEAL_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSelectedPresetId(preset.id);
                  setCustomCalories(String(preset.calories));
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors text-left ${
                  active
                    ? 'bg-[#E8F3EE] border-[#2E7D5B] text-[#2E7D5B] font-semibold'
                    : 'bg-white border-slate-200 text-[#64748B]'
                }`}
              >
                {preset.name} ({preset.calories} kkal)
              </button>
            );
          })}
        </div>

        {/* Custom Calorie Input */}
        <div className="flex items-center justify-between gap-3 bg-[#F8FAF8] p-3 rounded-xl">
          <label
            htmlFor="cheat-custom-kcal"
            className="text-xs font-semibold text-[#1A202C]"
          >
            Atau input kalori camilan custom:
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="cheat-custom-kcal"
              type="number"
              min={50}
              max={2000}
              step={10}
              value={customCalories}
              onChange={(e) => {
                setSelectedPresetId('custom');
                setCustomCalories(e.target.value);
              }}
              className="w-24 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold text-[#1A202C] text-right tabular-nums focus:outline-none focus:border-[#2E7D5B]"
            />
            <span className="text-xs text-[#64748B]">kkal</span>
          </div>
        </div>

        {/* Output Ekuivalen Penyesuaian Praktis */}
        <div className="grid grid-cols-3 gap-2.5 tabular-nums">
          <div className="rounded-xl bg-[#E8F3EE]/70 p-3 space-y-1">
            <div className="flex items-center gap-1 text-[#2E7D5B] text-xs font-bold">
              <Footprints className="w-3.5 h-3.5" />
              <span>Jalan Cepat</span>
            </div>
            <p className="text-base font-bold text-[#1A202C]">
              {cheatAdjustment.briskWalkMinutes} mnt
            </p>
            <p className="text-[11px] text-[#64748B]">Santai sore hari</p>
          </div>

          <div className="rounded-xl bg-[#D97742]/10 p-3 space-y-1">
            <div className="flex items-center gap-1 text-[#D97742] text-xs font-bold">
              <Flame className="w-3.5 h-3.5" />
              <span>Jogging</span>
            </div>
            <p className="text-base font-bold text-[#1A202C]">
              {cheatAdjustment.joggingMinutes} mnt
            </p>
            <p className="text-[11px] text-[#64748B]">Lari ringan</p>
          </div>

          <div className="rounded-xl bg-[#4A6FA5]/10 p-3 space-y-1">
            <div className="flex items-center gap-1 text-[#4A6FA5] text-xs font-bold">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Porsi Nasi</span>
            </div>
            <p className="text-xs font-bold text-[#1A202C] leading-snug">
              Kurangi {cheatAdjustment.ricePortionReduction}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

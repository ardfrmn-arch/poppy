import React, { useState } from 'react';
import { X, Check, ShieldCheck, Sparkles } from 'lucide-react';
import { ActivityLevel, PrepMode, UserProfile } from '../types';
import { calculateNutritionMetrics, safeNumber } from '../utils/nutrition';

interface OnboardingModalProps {
  isOpen: boolean;
  isInitialOnboarding: boolean;
  profile: UserProfile;
  onSave: (updated: UserProfile, regeneratePlan: boolean) => void;
  onClose: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  isInitialOnboarding,
  profile,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(profile.name || 'Poppy');
  const [age, setAge] = useState(String(profile.age));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [startWeightKg, setStartWeightKg] = useState(String(profile.startWeightKg));
  const [currentWeightKg, setCurrentWeightKg] = useState(String(profile.currentWeightKg));
  const [targetWeightKg, setTargetWeightKg] = useState(String(profile.targetWeightKg));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [dailyDeficitKcal, setDailyDeficitKcal] = useState(profile.dailyDeficitKcal);
  const [prepPreference, setPrepPreference] = useState<PrepMode | 'mixed'>(
    profile.prepPreference
  );
  const [allergiesText, setAllergiesText] = useState(profile.allergies.join(', '));
  const [dailyWaterTargetMl, setDailyWaterTargetMl] = useState(
    String(profile.dailyWaterTargetMl)
  );
  const [regeneratePlan, setRegeneratePlan] = useState(true);

  if (!isOpen) return null;

  const draftProfile: UserProfile = {
    name: name.trim() || 'Poppy',
    age: Math.min(75, Math.max(15, safeNumber(age, 20))),
    heightCm: Math.min(200, Math.max(130, safeNumber(heightCm, 158))),
    startWeightKg: Math.min(150, Math.max(35, safeNumber(startWeightKg, 62))),
    currentWeightKg: Math.min(150, Math.max(35, safeNumber(currentWeightKg, 62))),
    targetWeightKg: Math.min(120, Math.max(35, safeNumber(targetWeightKg, 55))),
    activityLevel,
    dailyDeficitKcal: Math.min(700, Math.max(200, safeNumber(dailyDeficitKcal, 400))),
    prepPreference,
    allergies: allergiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    dailyWaterTargetMl: Math.min(4000, Math.max(1250, safeNumber(dailyWaterTargetMl, 2250))),
  };

  const previewMetrics = calculateNutritionMetrics(draftProfile);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draftProfile, regeneratePlan);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-[#F8FAF8]">
          <div>
            <span className="text-xs font-medium text-[#2E7D5B]">
              {isInitialOnboarding ? 'Selamat Datang di NutriPop' : 'Pengaturan Profil Diet'}
            </span>
            <h2 id="onboarding-modal-title" className="text-lg font-bold text-[#1A202C]">
              {isInitialOnboarding
                ? 'Sesuaikan Profil Tubuh Poppy'
                : 'Edit Profil & Target Gizi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal profil"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          {/* Preview Banner */}
          <div className="rounded-2xl bg-[#E8F3EE] p-4 border border-[#2E7D5B]/15">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#2E7D5B]">
                  Target Kalori Harian Aman
                </p>
                <p className="text-2xl font-bold text-[#1A202C] tabular-nums">
                  {previewMetrics.targetCalories} kkal
                  <span className="text-xs font-normal text-[#64748B] ml-1.5">
                    (TDEE {previewMetrics.tdee} kkal)
                  </span>
                </p>
              </div>
              <div className="text-right tabular-nums">
                <p className="text-xs text-[#64748B]">Estimasi Target</p>
                <p className="text-sm font-semibold text-[#2E7D5B]">
                  {previewMetrics.estimatedWeeks > 0
                    ? `~${previewMetrics.estimatedWeeks} minggu`
                    : 'Target Tercapai'}
                </p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-3 text-xs text-[#1A202C] tabular-nums">
              <span>Protein: {previewMetrics.macros.proteinG}g</span>
              <span aria-hidden="true">·</span>
              <span>Karbo: {previewMetrics.macros.carbsG}g</span>
              <span aria-hidden="true">·</span>
              <span>Lemak: {previewMetrics.macros.fatG}g</span>
            </div>
            {previewMetrics.isAtMinimumSafeFloor && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[#D97742] font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Dijaga otomatis pada batas aman minimal wanita 1.200 kkal/hari.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                Nama Panggilan
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#1A202C] focus:outline-none focus:border-[#2E7D5B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                Usia (tahun)
              </label>
              <input
                type="number"
                min={15}
                max={75}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#1A202C] tabular-nums focus:outline-none focus:border-[#2E7D5B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                Tinggi (cm)
              </label>
              <input
                type="number"
                min={130}
                max={200}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#1A202C] tabular-nums focus:outline-none focus:border-[#2E7D5B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                BB Awal (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min={35}
                max={150}
                value={startWeightKg}
                onChange={(e) => setStartWeightKg(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#1A202C] tabular-nums focus:outline-none focus:border-[#2E7D5B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                BB Saat Ini
              </label>
              <input
                type="number"
                step="0.1"
                min={35}
                max={150}
                value={currentWeightKg}
                onChange={(e) => setCurrentWeightKg(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#1A202C] tabular-nums focus:outline-none focus:border-[#2E7D5B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                Target BB (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min={35}
                max={120}
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#1A202C] tabular-nums focus:outline-none focus:border-[#2E7D5B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                Target Air (ml/hari)
              </label>
              <input
                type="number"
                step={250}
                min={1250}
                max={4000}
                value={dailyWaterTargetMl}
                onChange={(e) => setDailyWaterTargetMl(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#1A202C] tabular-nums focus:outline-none focus:border-[#2E7D5B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A202C] mb-1.5">
              Tingkat Aktivitas Harian
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', label: 'Ringan', desc: '1.375x' },
                  { id: 'moderate', label: 'Sedang', desc: '1.55x' },
                  { id: 'active', label: 'Aktif', desc: '1.725x' },
                ] as const
              ).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setActivityLevel(act.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                    activityLevel === act.id
                      ? 'bg-[#E8F3EE] border-[#2E7D5B] text-[#2E7D5B]'
                      : 'bg-white border-slate-200 text-[#64748B] hover:text-[#1A202C]'
                  }`}
                >
                  <div>{act.label}</div>
                  <div className="text-[11px] font-normal opacity-80 tabular-nums">
                    {act.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#1A202C]">
                Defisit Kalori Harian
              </label>
              <span className="text-xs font-bold text-[#2E7D5B] tabular-nums">
                -{dailyDeficitKcal} kkal/hari
              </span>
            </div>
            <input
              type="range"
              min={200}
              max={600}
              step={50}
              value={dailyDeficitKcal}
              onChange={(e) => setDailyDeficitKcal(Number(e.target.value))}
              className="w-full accent-[#2E7D5B]"
            />
            <div className="flex justify-between text-[11px] text-[#64748B] tabular-nums">
              <span>200 (Santai)</span>
              <span>400 (Ideal)</span>
              <span>600 (Cepat)</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A202C] mb-1.5">
              Preferensi Persiapan Makan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'mixed', label: 'Campuran (Fleksibel)' },
                  { id: 'warteg', label: 'Beli Warteg / Luar' },
                  { id: 'cook', label: 'Masak Cepat <15 mnt' },
                  { id: 'no_cook', label: 'Tanpa Kompor' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setPrepPreference(mode.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors ${
                    prepPreference === mode.id
                      ? 'bg-[#E8F3EE] border-[#2E7D5B] text-[#2E7D5B] font-semibold'
                      : 'bg-white border-slate-200 text-[#64748B]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A202C] mb-1">
              Alergi / Pantangan (pisahkan koma, opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: udang, kacang"
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#1A202C] focus:outline-none focus:border-[#2E7D5B]"
            />
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={regeneratePlan}
              onChange={(e) => setRegeneratePlan(e.target.checked)}
              className="w-4 h-4 rounded accent-[#2E7D5B]"
            />
            <span className="text-xs text-[#64748B]">
              Sesuaikan otomatis jadwal menu 7 hari dengan profil baru ini
            </span>
          </label>

          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B] hover:bg-slate-50 transition-colors"
            >
              Nanti Saja
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#25664A] transition-colors shadow-xs"
            >
              <Check className="w-4 h-4" />
              Simpan Profil
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

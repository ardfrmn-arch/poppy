import React, { useState } from 'react';
import {
  Scale,
  Plus,
  CheckSquare,
  Square,
  Download,
  Upload,
  RotateCcw,
  UserCog,
  Check,
  AlertTriangle,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppState, UserProfile, WeightEntry } from '../types';
import { WEEKLY_WORKOUT_PLAN } from '../data/education';
import { getTodayDateStr, safeNumber } from '../utils/nutrition';

interface TabProgressProps {
  profile: UserProfile;
  weightHistory: WeightEntry[];
  weeklyWorkoutChecks: Record<string, boolean>;
  fullState: AppState;
  onAddWeightEntry: (entry: WeightEntry) => void;
  onToggleWorkoutCheck: (workoutId: string) => void;
  onOpenProfileModal: () => void;
  onImportState: (imported: AppState) => void;
  onResetDefault: () => void;
}

export const TabProgress: React.FC<TabProgressProps> = ({
  profile,
  weightHistory,
  weeklyWorkoutChecks,
  fullState,
  onAddWeightEntry,
  onToggleWorkoutCheck,
  onOpenProfileModal,
  onImportState,
  onResetDefault,
}) => {
  const [dateInput, setDateInput] = useState(getTodayDateStr());
  const [weightInput, setWeightInput] = useState(String(profile.currentWeightKg));
  const [waistInput, setWaistInput] = useState('75');
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const sortedHistory = [...weightHistory].sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight =
    sortedHistory.length > 0
      ? sortedHistory[sortedHistory.length - 1].weightKg
      : profile.currentWeightKg;

  const deltaFromStart = Number((latestWeight - profile.startWeightKg).toFixed(1));
  const remainingToTarget = Number(
    Math.max(0, latestWeight - profile.targetWeightKg).toFixed(1)
  );

  const chartData = sortedHistory.map((item) => ({
    dateLabel: item.date.slice(5), // MM-DD
    weightKg: item.weightKg,
    waistCm: item.waistCm,
  }));

  const handleAddWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = safeNumber(weightInput, profile.currentWeightKg);
    if (w < 30 || w > 180) return;
    const waistVal = waistInput.trim() ? safeNumber(waistInput, 0) : undefined;
    onAddWeightEntry({
      date: dateInput || getTodayDateStr(),
      weightKg: Number(w.toFixed(1)),
      waistCm: waistVal && waistVal > 30 ? Number(waistVal.toFixed(1)) : undefined,
    });
  };

  const completedWorkoutsCount = WEEKLY_WORKOUT_PLAN.filter(
    (w) => weeklyWorkoutChecks[w.id]
  ).length;

  const handleExportJson = () => {
    const jsonString = JSON.stringify(fullState, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nutripop_backup_${getTodayDateStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (parsed && parsed.profile && parsed.weeklyPlan) {
          onImportState(parsed);
          setImportMessage('Data berhasil diimpor dan dipulihkan!');
          setTimeout(() => setImportMessage(null), 3000);
        } else {
          setImportMessage('Format file JSON tidak sesuai dengan struktur NutriPop.');
        }
      } catch {
        setImportMessage('Gagal membaca file JSON. Pastikan file backup valid.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="pt-1">
        <h1 className="text-xl font-bold text-[#1A202C] tracking-tight">
          Progres Berat Badan & Evaluasi
        </h1>
        <p className="text-xs text-[#64748B]">
          Pantau tren mingguan, jadwal olahraga rutin, dan backup data lokalmu
        </p>
      </div>

      {/* Ringkasan Tren Berat Badan */}
      <section
        aria-label="Ringkasan Berat Badan"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3"
      >
        <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
          <div className="rounded-xl bg-[#F8FAF8] p-2.5">
            <p className="text-[11px] text-[#64748B]">BB Saat Ini</p>
            <p className="text-base font-bold text-[#1A202C]">{latestWeight} kg</p>
            <p className="text-[10px] text-[#64748B]">Awal {profile.startWeightKg} kg</p>
          </div>

          <div className="rounded-xl bg-[#E8F3EE] p-2.5">
            <p className="text-[11px] text-[#2E7D5B]">Perubahan Total</p>
            <p className="text-base font-bold text-[#2E7D5B]">
              {deltaFromStart <= 0 ? `${deltaFromStart} kg` : `+${deltaFromStart} kg`}
            </p>
            <p className="text-[10px] text-[#2E7D5B]">Dari BB awal</p>
          </div>

          <div className="rounded-xl bg-[#F8FAF8] p-2.5">
            <p className="text-[11px] text-[#64748B]">Menuju Target</p>
            <p className="text-base font-bold text-[#D97742]">
              {remainingToTarget} kg
            </p>
            <p className="text-[10px] text-[#64748B]">Target {profile.targetWeightKg} kg</p>
          </div>
        </div>

        {/* Grafik Garis Recharts */}
        <div className="h-52 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -18, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis
                domain={[
                  Math.min(profile.targetWeightKg - 1, latestWeight - 2),
                  Math.max(profile.startWeightKg + 1, latestWeight + 1),
                ]}
                tick={{ fontSize: 11, fill: '#64748B' }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  fontSize: '12px',
                }}
              />
              <ReferenceLine
                y={profile.targetWeightKg}
                stroke="#D97742"
                strokeDasharray="4 4"
                label={{
                  value: `Target ${profile.targetWeightKg}kg`,
                  position: 'insideBottomRight',
                  fill: '#D97742',
                  fontSize: 10,
                }}
              />
              <Line
                type="monotone"
                dataKey="weightKg"
                name="Berat Badan (kg)"
                stroke="#2E7D5B"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#2E7D5B' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Form Input Berat Badan & Lingkar Pinggang */}
        <form
          onSubmit={handleAddWeight}
          className="pt-3 border-t border-slate-100 space-y-2.5"
        >
          <p className="text-xs font-bold text-[#1A202C]">
            Catat Timbangan Baru
          </p>
          <div className="grid grid-cols-3 gap-2 items-end">
            <div>
              <label className="block text-[11px] text-[#64748B] mb-1 whitespace-nowrap truncate">
                Tanggal
              </label>
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-[#1A202C] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#64748B] mb-1 whitespace-nowrap truncate">
                Berat Badan (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min={35}
                max={150}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold text-[#1A202C] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#64748B] mb-1 whitespace-nowrap truncate">
                Pinggang (cm)
              </label>
              <input
                type="number"
                step="0.5"
                min={45}
                max={140}
                value={waistInput}
                onChange={(e) => setWaistInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-[#1A202C] tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold hover:bg-[#25664A] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan Catatan Berat Badan</span>
          </button>
        </form>
      </section>

      {/* Checklist Olahraga Mingguan */}
      <section
        aria-label="Checklist Olahraga Mingguan"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#1A202C]">
              Checklist Olahraga Mingguan
            </h2>
            <p className="text-xs text-[#64748B]">
              Kombinasi latihan kekuatan bodyweight & kardio jalan cepat
            </p>
          </div>
          <span className="text-xs font-bold text-[#2E7D5B] tabular-nums">
            {completedWorkoutsCount}/{WEEKLY_WORKOUT_PLAN.length} selesai
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {WEEKLY_WORKOUT_PLAN.map((wo) => {
            const checked = Boolean(weeklyWorkoutChecks[wo.id]);
            return (
              <button
                key={wo.id}
                type="button"
                onClick={() => onToggleWorkoutCheck(wo.id)}
                className="w-full py-3 flex items-start justify-between gap-3 text-left"
              >
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5">
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-[#2E7D5B]" />
                    ) : (
                      <Square className="w-4 h-4 text-[#64748B]" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-bold text-[#2E7D5B]">{wo.dayLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          checked ? 'line-through text-[#64748B]' : 'text-[#1A202C]'
                        }`}
                      >
                        {wo.title}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">{wo.description}</p>
                  </div>
                </div>
                {wo.durationMinutes > 0 && (
                  <span className="text-[11px] font-medium text-[#64748B] tabular-nums shrink-0">
                    {wo.durationMinutes} mnt
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Pengaturan Profil & Backup Data JSON */}
      <section
        aria-label="Pengaturan Profil dan Backup Data"
        className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3"
      >
        <div>
          <h2 className="text-sm font-bold text-[#1A202C]">
            Pengaturan Profil & Backup Data Lokal
          </h2>
          <p className="text-xs text-[#64748B]">
            Semua data tersimpan otomatis di perangkatmu. Ekspor ke JSON kapan saja untuk cadangan.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenProfileModal}
          className="w-full min-h-[44px] rounded-xl bg-[#E8F3EE] text-[#2E7D5B] text-xs font-semibold hover:bg-[#d8ece2] flex items-center justify-center gap-2 transition-colors"
        >
          <UserCog className="w-4 h-4" />
          <span>Edit Profil Lengkap ({profile.name})</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#1A202C] hover:bg-slate-50 flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4 text-[#2E7D5B]" />
            <span>Ekspor JSON</span>
          </button>

          <label className="min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#1A202C] hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-[#4A6FA5]" />
            <span>Impor JSON</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>
        </div>

        {importMessage && (
          <p className="text-xs font-medium text-[#2E7D5B] bg-[#E8F3EE] px-3 py-2 rounded-xl">
            {importMessage}
          </p>
        )}

        {!showResetConfirm ? (
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="w-full min-h-[44px] rounded-xl border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Data ke Default Awal</span>
          </button>
        ) : (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Yakin ingin mereset seluruh catatan ke profil awal Poppy?</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 min-h-[40px] rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#64748B]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDefault();
                  setShowResetConfirm(false);
                }}
                className="flex-1 min-h-[40px] rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Ya, Reset Sekarang
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

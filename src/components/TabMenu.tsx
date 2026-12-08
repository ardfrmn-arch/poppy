import React, { useState } from 'react';
import {
  Search,
  RefreshCw,
  Shuffle,
  CheckSquare,
  Square,
  RotateCcw,
  Plus,
  Clock,
  Wallet,
  X,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  DayKey,
  LoggedMeal,
  MealSlot,
  MenuItem,
  PrepMode,
  UserProfile,
  WeeklyPlan,
} from '../types';
import { PREP_MODE_LABELS, SEED_MENUS, SLOT_LABELS } from '../data/menus';
import {
  DAY_FULL_LABELS,
  DAY_KEYS,
  DAY_SHORT_LABELS,
  GroceryCategory,
  buildGroceryListFromPlan,
  calculateNutritionMetrics,
  getCurrentDayKey,
} from '../utils/nutrition';

interface TabMenuProps {
  profile: UserProfile;
  weeklyPlan: WeeklyPlan;
  onSwapPlanSlot: (day: DayKey, slot: MealSlot) => void;
  onRegeneratePlan: () => void;
  onToggleGrocery: (key: string) => void;
  onResetGroceries: () => void;
  onLogMealToToday: (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => void;
}

type MenuSubTab = 'schedule' | 'catalog' | 'groceries';

export const TabMenu: React.FC<TabMenuProps> = ({
  profile,
  weeklyPlan,
  onSwapPlanSlot,
  onRegeneratePlan,
  onToggleGrocery,
  onResetGroceries,
  onLogMealToToday,
}) => {
  const [subTab, setSubTab] = useState<MenuSubTab>('schedule');
  const [selectedDay, setSelectedDay] = useState<DayKey>(getCurrentDayKey());

  // Catalog filters
  const [searchQuery, setSearchQuery] = useState('');
  const [slotFilter, setSlotFilter] = useState<MealSlot | 'all'>('all');
  const [modeFilter, setModeFilter] = useState<PrepMode | 'all'>('all');
  const [tagFilter, setTagFilter] = useState<'all' | 'Tinggi Protein' | 'Hemat <Rp15rb'>('all');
  const [selectedMenuDetail, setSelectedMenuDetail] = useState<MenuItem | null>(null);
  const [justLoggedId, setJustLoggedId] = useState<string | null>(null);

  const metrics = calculateNutritionMetrics(profile);
  const menuMap = new Map<string, MenuItem>(SEED_MENUS.map((m) => [m.id, m]));
  const slots: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

  const dayPlan = weeklyPlan.days[selectedDay] || weeklyPlan.days.senin;
  const dayMenus = slots.map(
    (s) => menuMap.get(dayPlan[s]) || SEED_MENUS.find((m) => m.slot === s)!
  );

  const dayTotalCal = dayMenus.reduce((acc, m) => acc + m.calories, 0);
  const dayTotalProtein = dayMenus.reduce((acc, m) => acc + m.proteinG, 0);
  const dayTotalCarbs = dayMenus.reduce((acc, m) => acc + m.carbsG, 0);
  const dayTotalFat = dayMenus.reduce((acc, m) => acc + m.fatG, 0);
  const dayTotalCost = dayMenus.reduce((acc, m) => acc + m.estPriceIdr, 0);

  // Filtered catalog menus
  const filteredMenus = SEED_MENUS.filter((item) => {
    if (slotFilter !== 'all' && item.slot !== slotFilter) return false;
    if (modeFilter !== 'all' && item.prepMode !== modeFilter) return false;
    if (tagFilter !== 'all' && !item.tags.includes(tagFilter)) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const inName = item.name.toLowerCase().includes(q);
      const inIng = item.ingredients.some((i) => i.toLowerCase().includes(q));
      if (!inName && !inIng) return false;
    }
    return true;
  });

  // Groceries
  const groupedGroceries = buildGroceryListFromPlan(weeklyPlan, SEED_MENUS);
  const categories: GroceryCategory[] = [
    'Protein',
    'Karbo & Sayur',
    'Buah & Camilan',
    'Lainnya',
  ];
  const allGroceryKeys = categories.flatMap((c) => groupedGroceries[c].map((i) => i.key));
  const checkedCount = allGroceryKeys.filter((k) => weeklyPlan.checkedGroceries[k]).length;

  const handleQuickLogFromCatalog = (item: MenuItem) => {
    onLogMealToToday({
      menuId: item.id,
      name: item.name,
      slot: item.slot,
      calories: item.calories,
      proteinG: item.proteinG,
      carbsG: item.carbsG,
      fatG: item.fatG,
    });
    setJustLoggedId(item.id);
    setTimeout(() => setJustLoggedId(null), 1800);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="pt-1">
        <h1 className="text-xl font-bold text-[#1A202C] tracking-tight">
          Perencana & Katalog Menu Lokal
        </h1>
        <p className="text-xs text-[#64748B]">
          {SEED_MENUS.length} pilihan menu Indonesia: masak cepat, warteg, dan tanpa kompor
        </p>
      </div>

      {/* Sub-Tab Selector */}
      <div
        role="tablist"
        aria-label="Sub-tab Menu"
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-200/70"
      >
        {(
          [
            { id: 'schedule', label: 'Jadwal 7 Hari' },
            { id: 'catalog', label: `Katalog (${SEED_MENUS.length})` },
            { id: 'groceries', label: `Belanja (${checkedCount}/${allGroceryKeys.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={subTab === tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white text-[#2E7D5B] shadow-2xs'
                : 'text-[#64748B] hover:text-[#1A202C]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: JADWAL 7 HARI */}
      {subTab === 'schedule' && (
        <div className="space-y-3.5">
          {/* Pemilih Hari (Sen-Min) */}
          <div className="grid grid-cols-7 gap-1.5">
            {DAY_KEYS.map((day) => {
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors flex flex-col items-center justify-center ${
                    active
                      ? 'bg-[#2E7D5B] text-white shadow-2xs'
                      : 'bg-white border border-slate-200/80 text-[#64748B] hover:text-[#1A202C]'
                  }`}
                >
                  <span>{DAY_SHORT_LABELS[day]}</span>
                </button>
              );
            })}
          </div>

          {/* Ringkasan Total Hari Terpilih + Acak Ulang */}
          <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#2E7D5B]">
                Total Rencana {DAY_FULL_LABELS[selectedDay]}
              </p>
              <p className="text-lg font-bold text-[#1A202C] tabular-nums">
                {dayTotalCal} kkal{' '}
                <span className="text-xs font-normal text-[#64748B]">
                  / target {metrics.targetCalories} kkal
                </span>
              </p>
              <div className="flex items-center flex-wrap gap-2 text-xs text-[#64748B] tabular-nums mt-1">
                <span className="text-[#D97742] font-medium">P: {dayTotalProtein}g</span>
                <span aria-hidden="true">·</span>
                <span>K: {dayTotalCarbs}g</span>
                <span aria-hidden="true">·</span>
                <span>L: {dayTotalFat}g</span>
                <span aria-hidden="true">·</span>
                <span>Est. Rp{dayTotalCost.toLocaleString('id-ID')}/hari</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onRegeneratePlan}
              className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#E8F3EE] text-[#2E7D5B] text-xs font-semibold hover:bg-[#d8ece2] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" />
              <span>Acak Ulang Jadwal</span>
            </button>
          </div>

          {/* 4 Kartu Slot */}
          <div className="space-y-2.5">
            {slots.map((slot) => {
              const menuId = dayPlan[slot];
              const item = menuMap.get(menuId) || SEED_MENUS.find((m) => m.slot === slot)!;
              return (
                <div
                  key={slot}
                  className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs text-[#64748B]">
                        <span className="font-semibold text-[#2E7D5B] whitespace-nowrap">
                          {SLOT_LABELS[slot]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">{PREP_MODE_LABELS[item.prepMode]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums whitespace-nowrap">
                          {item.prepMinutes} mnt · Rp{item.estPriceIdr.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMenuDetail(item)}
                        className="text-left text-sm font-bold text-[#1A202C] hover:text-[#2E7D5B] transition-colors"
                      >
                        {item.name}
                      </button>
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#64748B] tabular-nums">
                        <span className="font-semibold text-[#1A202C] whitespace-nowrap">
                          {item.calories} kkal
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#D97742] font-medium whitespace-nowrap">
                          P: {item.proteinG}g
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">K: {item.carbsG}g</span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">L: {item.fatG}g</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSwapPlanSlot(selectedDay, slot)}
                      aria-label={`Tukar menu ${SLOT_LABELS[slot]}`}
                      className="shrink-0 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#2E7D5B] hover:bg-[#E8F3EE] flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      <span>Tukar Menu</span>
                    </button>
                  </div>

                  <p className="text-xs text-[#64748B] bg-[#F8FAF8] rounded-xl px-3 py-2">
                    Tips: {item.tips}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: KATALOG MENU */}
      {subTab === 'catalog' && (
        <div className="space-y-3.5">
          {/* Pencarian Teks */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu atau bahan (misal: ayam, tempe, telur, soto)..."
              className="w-full rounded-2xl bg-white border border-slate-200 pl-10 pr-4 py-3 text-xs text-[#1A202C] focus:outline-none focus:border-[#2E7D5B]"
            />
          </div>

          {/* Filter Slot */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  { id: 'all', label: 'Semua Waktu' },
                  { id: 'breakfast', label: 'Sarapan' },
                  { id: 'lunch', label: 'Siang' },
                  { id: 'dinner', label: 'Malam' },
                  { id: 'snack', label: 'Camilan' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlotFilter(s.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    slotFilter === s.id
                      ? 'bg-[#2E7D5B] text-white'
                      : 'bg-white border border-slate-200 text-[#64748B]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Filter Mode & Tag */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  { id: 'all', label: 'Semua Mode' },
                  { id: 'cook', label: 'Masak Cepat' },
                  { id: 'warteg', label: 'Warteg' },
                  { id: 'no_cook', label: 'Tanpa Kompor' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModeFilter(m.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    modeFilter === m.id
                      ? 'bg-[#E8F3EE] border border-[#2E7D5B] text-[#2E7D5B] font-semibold'
                      : 'bg-white border border-slate-200 text-[#64748B]'
                  }`}
                >
                  {m.label}
                </button>
              ))}

              {(
                [
                  { id: 'Tinggi Protein', label: 'Tinggi Protein' },
                  { id: 'Hemat <Rp15rb', label: 'Hemat <Rp15rb' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTagFilter(tagFilter === t.id ? 'all' : t.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    tagFilter === t.id
                      ? 'bg-[#D97742]/15 border border-[#D97742] text-[#D97742] font-semibold'
                      : 'bg-white border border-slate-200 text-[#64748B]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-[#64748B] tabular-nums">
            Menampilkan {filteredMenus.length} dari {SEED_MENUS.length} menu lokal
          </p>

          <div className="space-y-2.5">
            {filteredMenus.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedMenuDetail(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedMenuDetail(item);
                  }
                }}
                className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 hover:border-[#2E7D5B]/50 transition-colors cursor-pointer space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center flex-wrap gap-1.5 text-xs text-[#64748B]">
                      <span className="font-semibold text-[#2E7D5B]">
                        {SLOT_LABELS[item.slot]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{PREP_MODE_LABELS[item.prepMode]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {item.prepMinutes} mnt · Rp{item.estPriceIdr.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#1A202C]">{item.name}</h3>
                  </div>

                  <span className="text-sm font-bold text-[#2E7D5B] tabular-nums shrink-0">
                    {item.calories} kkal
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2 text-xs text-[#64748B] tabular-nums">
                    <span className="text-[#D97742] font-medium">P: {item.proteinG}g</span>
                    <span aria-hidden="true">·</span>
                    <span>K: {item.carbsG}g</span>
                    <span aria-hidden="true">·</span>
                    <span>L: {item.fatG}g</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickLogFromCatalog(item);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#E8F3EE] text-[#2E7D5B] text-xs font-semibold hover:bg-[#d5eadf] flex items-center gap-1 transition-colors"
                  >
                    {justLoggedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Tercatat!</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Catat Hari Ini</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CHECKLIST BELANJA MINGGUAN */}
      {subTab === 'groceries' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#1A202C]">
                Daftar Belanja 7 Hari Aktif
              </h2>
              <p className="text-xs text-[#64748B] tabular-nums">
                {checkedCount} dari {allGroceryKeys.length} bahan sudah tersedia / dibeli
              </p>
            </div>
            <button
              type="button"
              onClick={onResetGroceries}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B] hover:text-[#1A202C] hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Centang</span>
            </button>
          </div>

          {categories.map((cat) => {
            const items = groupedGroceries[cat];
            if (items.length === 0) return null;
            return (
              <div
                key={cat}
                className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#2E7D5B]">{cat}</h3>
                  <span className="text-xs text-[#64748B] tabular-nums">
                    {items.length} item
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {items.map((ing) => {
                    const isChecked = Boolean(weeklyPlan.checkedGroceries[ing.key]);
                    return (
                      <button
                        key={ing.key}
                        type="button"
                        onClick={() => onToggleGrocery(ing.key)}
                        className="w-full min-h-[44px] py-2 flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-[#2E7D5B] shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-[#64748B] shrink-0" />
                          )}
                          <span
                            className={`text-xs ${
                              isChecked
                                ? 'line-through text-[#64748B]'
                                : 'text-[#1A202C] font-medium'
                            }`}
                          >
                            {ing.name}
                          </span>
                        </div>
                        {ing.count > 1 && (
                          <span className="text-xs text-[#64748B] tabular-nums shrink-0">
                            {ing.count}x jadwal
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Detail Menu */}
      {selectedMenuDetail && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="menu-detail-title"
        >
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl p-5 space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#2E7D5B] font-semibold">
                  <span>{SLOT_LABELS[selectedMenuDetail.slot]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{PREP_MODE_LABELS[selectedMenuDetail.prepMode]}</span>
                </div>
                <h3
                  id="menu-detail-title"
                  className="text-base font-bold text-[#1A202C] mt-0.5"
                >
                  {selectedMenuDetail.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMenuDetail(null)}
                aria-label="Tutup detail menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Makro & Estimasi */}
            <div className="grid grid-cols-4 gap-2 text-center bg-[#F8FAF8] p-3 rounded-2xl tabular-nums">
              <div>
                <p className="text-[11px] text-[#64748B]">Kalori</p>
                <p className="text-sm font-bold text-[#1A202C]">
                  {selectedMenuDetail.calories} kkal
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Protein</p>
                <p className="text-sm font-bold text-[#D97742]">
                  {selectedMenuDetail.proteinG}g
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Karbo</p>
                <p className="text-sm font-bold text-[#2E7D5B]">
                  {selectedMenuDetail.carbsG}g
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Lemak</p>
                <p className="text-sm font-bold text-[#4A6FA5]">
                  {selectedMenuDetail.fatG}g
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-[#64748B] tabular-nums">
              <span className="flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-[#2E7D5B]" />
                Estimasi Rp{selectedMenuDetail.estPriceIdr.toLocaleString('id-ID')}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#2E7D5B]" />
                Persiapan ~{selectedMenuDetail.prepMinutes} menit
              </span>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#1A202C] mb-1.5">
                Komposisi & Bahan:
              </h4>
              <ul className="space-y-1 text-xs text-[#64748B] list-disc list-inside">
                {selectedMenuDetail.ingredients.map((ing, i) => (
                  <li key={i}>{ing}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-[#E8F3EE] p-3.5 text-xs text-[#1A202C]">
              <span className="font-bold text-[#2E7D5B]">Tips Diet Praktis: </span>
              {selectedMenuDetail.tips}
            </div>

            <div className="pt-1 flex gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedMenuDetail(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  handleQuickLogFromCatalog(selectedMenuDetail);
                  setSelectedMenuDetail(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold hover:bg-[#25664A] flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Catat ke Hari Ini</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Home,
  Utensils,
  Sliders,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  AppState,
  ChatMessage,
  DailyLog,
  DayKey,
  LoggedMeal,
  MainTab,
  MealSlot,
  UserProfile,
  WeightEntry,
} from './types';
import { SEED_MENUS } from './data/menus';
import {
  STORAGE_KEY,
  createInitialAppState,
  findSwapMenu,
  generateWeeklyPlan,
  getTodayDateStr,
} from './utils/nutrition';
import { OnboardingModal } from './components/OnboardingModal';
import { TabToday } from './components/TabToday';
import { TabMenu } from './components/TabMenu';
import { TabSimulation } from './components/TabSimulation';
import { TabAiInfo } from './components/TabAiInfo';
import { TabProgress } from './components/TabProgress';

function loadStateFromStorage(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const initial = createInitialAppState();
    return {
      hasCompletedOnboarding: Boolean(parsed.hasCompletedOnboarding),
      profile: { ...initial.profile, ...(parsed.profile || {}) },
      weeklyPlan: parsed.weeklyPlan?.days ? parsed.weeklyPlan : initial.weeklyPlan,
      dailyLogs: parsed.dailyLogs || initial.dailyLogs,
      weightHistory:
        Array.isArray(parsed.weightHistory) && parsed.weightHistory.length > 0
          ? parsed.weightHistory
          : initial.weightHistory,
      weeklyWorkoutChecks: parsed.weeklyWorkoutChecks || initial.weeklyWorkoutChecks,
      chatHistory:
        Array.isArray(parsed.chatHistory) && parsed.chatHistory.length > 0
          ? parsed.chatHistory
          : initial.chatHistory,
    };
  } catch {
    return createInitialAppState();
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadStateFromStorage());
  const [activeTab, setActiveTab] = useState<MainTab>('today');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return false;
    }
    const loaded = loadStateFromStorage();
    return !loaded.hasCompletedOnboarding;
  });

  // Save automatically to localStorage on every state update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted storage environments
    }
  }, [state]);

  const todayStr = getTodayDateStr();
  const todayLog: DailyLog = state.dailyLogs[todayStr] || {
    date: todayStr,
    loggedMeals: [],
    waterMl: 0,
    workoutDone: false,
  };

  const handleSaveProfile = (updatedProfile: UserProfile, regeneratePlan: boolean) => {
    setState((prev) => {
      const nextPlan = regeneratePlan
        ? generateWeeklyPlan(updatedProfile, SEED_MENUS)
        : prev.weeklyPlan;
      return {
        ...prev,
        hasCompletedOnboarding: true,
        profile: updatedProfile,
        weeklyPlan: nextPlan,
      };
    });
    setIsProfileModalOpen(false);
  };

  const handleUpdateWater = (deltaMl: number) => {
    setState((prev) => {
      const currentLog = prev.dailyLogs[todayStr] || {
        date: todayStr,
        loggedMeals: [],
        waterMl: 0,
        workoutDone: false,
      };
      const nextWater = Math.max(0, Math.min(5000, currentLog.waterMl + deltaMl));
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [todayStr]: {
            ...currentLog,
            waterMl: nextWater,
          },
        },
      };
    });
  };

  const handleLogMealToToday = (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => {
    setState((prev) => {
      const currentLog = prev.dailyLogs[todayStr] || {
        date: todayStr,
        loggedMeals: [],
        waterMl: 0,
        workoutDone: false,
      };
      const newEntry: LoggedMeal = {
        ...meal,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        loggedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [todayStr]: {
            ...currentLog,
            loggedMeals: [...currentLog.loggedMeals, newEntry],
          },
        },
      };
    });
  };

  const handleRemoveLoggedMeal = (loggedMealId: string) => {
    setState((prev) => {
      const currentLog = prev.dailyLogs[todayStr];
      if (!currentLog) return prev;
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [todayStr]: {
            ...currentLog,
            loggedMeals: currentLog.loggedMeals.filter((m) => m.id !== loggedMealId),
          },
        },
      };
    });
  };

  const handleSwapPlanSlot = (day: DayKey, slot: MealSlot) => {
    setState((prev) => {
      const currentMenuId = prev.weeklyPlan.days[day]?.[slot] || 'bf-01';
      const replacement = findSwapMenu(currentMenuId, slot, prev.profile, SEED_MENUS);
      return {
        ...prev,
        weeklyPlan: {
          ...prev.weeklyPlan,
          days: {
            ...prev.weeklyPlan.days,
            [day]: {
              ...prev.weeklyPlan.days[day],
              [slot]: replacement.id,
            },
          },
        },
      };
    });
  };

  const handleRegeneratePlan = () => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: generateWeeklyPlan(prev.profile, SEED_MENUS),
    }));
  };

  const handleToggleGrocery = (key: string) => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: {
        ...prev.weeklyPlan,
        checkedGroceries: {
          ...prev.weeklyPlan.checkedGroceries,
          [key]: !prev.weeklyPlan.checkedGroceries[key],
        },
      },
    }));
  };

  const handleResetGroceries = () => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: {
        ...prev.weeklyPlan,
        checkedGroceries: {},
      },
    }));
  };

  const handleApplySimulationToProfile = (partialProfile: Partial<UserProfile>) => {
    setState((prev) => {
      const nextProfile = { ...prev.profile, ...partialProfile };
      return {
        ...prev,
        hasCompletedOnboarding: true,
        profile: nextProfile,
      };
    });
  };

  const handleAppendChatMessage = (msg: ChatMessage) => {
    setState((prev) => ({
      ...prev,
      chatHistory: [...prev.chatHistory, msg],
    }));
  };

  const handleAddWeightEntry = (entry: WeightEntry) => {
    setState((prev) => {
      const filtered = prev.weightHistory.filter((w) => w.date !== entry.date);
      const nextHistory = [...filtered, entry].sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      return {
        ...prev,
        profile: {
          ...prev.profile,
          currentWeightKg: entry.weightKg,
        },
        weightHistory: nextHistory,
      };
    });
  };

  const handleToggleWorkoutCheck = (workoutId: string) => {
    setState((prev) => ({
      ...prev,
      weeklyWorkoutChecks: {
        ...prev.weeklyWorkoutChecks,
        [workoutId]: !prev.weeklyWorkoutChecks[workoutId],
      },
    }));
  };

  const handleImportState = (imported: AppState) => {
    setState({
      ...imported,
      hasCompletedOnboarding: true,
    });
  };

  const handleResetDefault = () => {
    const fresh = createInitialAppState();
    setState(fresh);
  };

  const navItems: Array<{
    id: MainTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'today', label: 'Hari Ini', icon: Home },
    { id: 'menu', label: 'Menu', icon: Utensils },
    { id: 'sim', label: 'Simulasi', icon: Sliders },
    { id: 'ai', label: 'AI & Info', icon: Sparkles },
    { id: 'progress', label: 'Progres', icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#1A202C] flex flex-col items-center">
      {/* Mobile-First Container (max-w-md mx-auto di desktop) */}
      <div className="w-full max-w-md mx-auto min-h-screen flex flex-col bg-[#F8FAF8] sm:shadow-sm sm:border-x sm:border-slate-200/60 pb-20">
        {/* Top Brand Bar */}
        <header className="sticky top-0 z-30 bg-[#F8FAF8]/95 backdrop-blur-md px-4 py-3 border-b border-slate-200/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#2E7D5B] text-white font-bold text-xs flex items-center justify-center">
              NP
            </div>
            <span className="text-base font-bold tracking-tight text-[#1A202C]">
              NutriPop
            </span>
          </div>

          <span className="text-xs font-medium text-[#64748B] tabular-nums">
            Target {state.profile.targetWeightKg} kg
          </span>
        </header>

        {/* Active Tab View */}
        <main className="flex-1 px-4 pt-3">
          {activeTab === 'today' && (
            <TabToday
              profile={state.profile}
              weeklyPlan={state.weeklyPlan}
              todayLog={todayLog}
              hasCompletedOnboarding={state.hasCompletedOnboarding}
              onOpenProfileModal={() => setIsProfileModalOpen(true)}
              onUpdateWater={handleUpdateWater}
              onLogMeal={handleLogMealToToday}
              onRemoveLoggedMeal={handleRemoveLoggedMeal}
              onSwapPlanSlot={handleSwapPlanSlot}
            />
          )}

          {activeTab === 'menu' && (
            <TabMenu
              profile={state.profile}
              weeklyPlan={state.weeklyPlan}
              onSwapPlanSlot={handleSwapPlanSlot}
              onRegeneratePlan={handleRegeneratePlan}
              onToggleGrocery={handleToggleGrocery}
              onResetGroceries={handleResetGroceries}
              onLogMealToToday={handleLogMealToToday}
            />
          )}

          {activeTab === 'sim' && (
            <TabSimulation
              profile={state.profile}
              onApplyToProfile={handleApplySimulationToProfile}
            />
          )}

          {activeTab === 'ai' && (
            <TabAiInfo
              profile={state.profile}
              todayLog={todayLog}
              chatHistory={state.chatHistory}
              onAppendChatMessage={handleAppendChatMessage}
              onLogMealToToday={handleLogMealToToday}
            />
          )}

          {activeTab === 'progress' && (
            <TabProgress
              profile={state.profile}
              weightHistory={state.weightHistory}
              weeklyWorkoutChecks={state.weeklyWorkoutChecks}
              fullState={state}
              onAddWeightEntry={handleAddWeightEntry}
              onToggleWorkoutCheck={handleToggleWorkoutCheck}
              onOpenProfileModal={() => setIsProfileModalOpen(true)}
              onImportState={handleImportState}
              onResetDefault={handleResetDefault}
            />
          )}
        </main>
      </div>

      {/* Fixed Bottom Navigation Bar (5 Tabs) */}
      <nav
        aria-label="Navigasi Utama NutriPop"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80"
      >
        <div className="max-w-md mx-auto grid grid-cols-5 items-center h-16 px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors ${
                  active
                    ? 'text-[#2E7D5B] bg-[#E8F3EE]/80 font-bold'
                    : 'text-[#64748B] hover:text-[#1A202C] font-medium'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] tracking-tight mt-0.5 whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Onboarding & Edit Profile Modal */}
      <OnboardingModal
        isOpen={isProfileModalOpen}
        isInitialOnboarding={!state.hasCompletedOnboarding}
        profile={state.profile}
        onSave={handleSaveProfile}
        onClose={() => {
          setState((prev) => ({ ...prev, hasCompletedOnboarding: true }));
          setIsProfileModalOpen(false);
        }}
      />
    </div>
  );
}

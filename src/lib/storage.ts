import type { AppState, DailyRecord, Settings } from '@/types';
import { STORAGE_KEY, WEEKDAY_TASKS, WEEKEND_TASKS, DEFAULT_REWARDS } from './constants';

export function getDefaultSettings(): Settings {
  return {
    studyStartDate: new Date().toISOString().slice(0, 10),
    currentPhase: 1,
    autoDetectWeekend: true,
    weekdayTaskCoins: Object.fromEntries(WEEKDAY_TASKS.map(t => [t.id, t.defaultCoins])),
    weekendTaskCoins: Object.fromEntries(WEEKEND_TASKS.map(t => [t.id, t.defaultCoins])),
    rewards: DEFAULT_REWARDS,
  };
}

function getInitialState(): AppState {
  return {
    totalCoins: 0,
    streak: 0,
    maxStreak: 0,
    totalXP: 0,
    earnedBadges: [],
    revivalTickets: 1,
    usedRevivalDates: [],
    settings: getDefaultSettings(),
    dailyRecords: {},
    scoreRecords: [],
    rewardRedemptions: [],
  };
}

export function loadState(): AppState {
  if (typeof window === 'undefined') return getInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const initial = getInitialState();
    return {
      ...initial,
      ...parsed,
      settings: { ...initial.settings, ...parsed.settings },
    };
  } catch {
    return getInitialState();
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    console.error('Failed to save state');
  }
}

export function resetState(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

export function getTodayString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function getEmptyDailyRecord(date: string): DailyRecord {
  return {
    date,
    completedTaskIds: [],
    taskMemos: {},
    taskCompletionTimes: {},
    studyMemo: '',
    achievements: '',
    improvements: '',
    concentration: 3,
    mood: 3,
    coinsEarned: 0,
    dailyBonusAwarded: false,
    streakBonusAwarded: 0,
    manualOverride: null,
  };
}

export function getDailyRecord(state: AppState, date: string): DailyRecord {
  return state.dailyRecords[date] ?? getEmptyDailyRecord(date);
}

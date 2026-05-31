import type { AppState, Task } from '@/types';
import {
  WEEKDAY_TASKS,
  WEEKEND_TASKS,
  DAILY_BONUS,
  STREAK_BONUS_3,
  STREAK_BONUS_7,
  STREAK_BONUS_30,
} from './constants';
import { getDailyRecord, getEmptyDailyRecord, getTodayString } from './storage';

export function isWeekendDate(dateStr: string): boolean {
  const d = new Date(dateStr + 'T12:00:00');
  const day = d.getDay();
  return day === 0 || day === 6;
}

export function getTasksForDay(state: AppState, date: string): Task[] {
  const record = getDailyRecord(state, date);
  if (record.manualOverride === 'weekday') return WEEKDAY_TASKS;
  if (record.manualOverride === 'weekend') return WEEKEND_TASKS;
  if (!state.settings.autoDetectWeekend) return WEEKDAY_TASKS;
  return isWeekendDate(date) ? WEEKEND_TASKS : WEEKDAY_TASKS;
}

export function getTaskCoins(state: AppState, task: Task): number {
  const coinsMap =
    task.type === 'weekday'
      ? state.settings.weekdayTaskCoins
      : state.settings.weekendTaskCoins;
  return coinsMap[task.id] ?? task.defaultCoins;
}

export function getCompletionRate(state: AppState, date: string): number {
  const tasks = getTasksForDay(state, date);
  const record = getDailyRecord(state, date);
  if (tasks.length === 0) return 0;
  const completed = tasks.filter(t => record.completedTaskIds.includes(t.id)).length;
  return Math.round((completed / tasks.length) * 100);
}

export function isAllCompleted(state: AppState, date: string): boolean {
  const tasks = getTasksForDay(state, date);
  if (tasks.length === 0) return false;
  const record = getDailyRecord(state, date);
  return tasks.every(t => record.completedTaskIds.includes(t.id));
}

export function calculateStreak(state: AppState): number {
  const today = getTodayString();
  const revivedDates = state.usedRevivalDates ?? [];
  const startOffset = (isAllCompleted(state, today) || revivedDates.includes(today)) ? 0 : 1;
  let streak = 0;

  for (let i = startOffset; i < 366; i++) {
    const d = new Date(today + 'T12:00:00');
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (isAllCompleted(state, dateStr) || revivedDates.includes(dateStr)) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function getStreakBonus(streak: number): number {
  if (streak > 0 && streak % 30 === 0) return STREAK_BONUS_30;
  if (streak > 0 && streak % 7 === 0) return STREAK_BONUS_7;
  if (streak > 0 && streak % 3 === 0) return STREAK_BONUS_3;
  return 0;
}

export function recalculateTotalCoins(state: AppState): number {
  let total = 0;
  for (const [date, record] of Object.entries(state.dailyRecords)) {
    const tasks = getTasksForDay(state, date);
    for (const task of tasks) {
      if (record.completedTaskIds.includes(task.id)) {
        total += getTaskCoins(state, task);
      }
    }
    if (record.dailyBonusAwarded) total += DAILY_BONUS;
    total += record.streakBonusAwarded;
  }
  for (const r of state.rewardRedemptions) {
    total -= r.coins;
  }
  return Math.max(0, total);
}

export function toggleTask(state: AppState, date: string, taskId: string): AppState {
  const record = getDailyRecord(state, date);
  const tasks = getTasksForDay(state, date);
  const task = tasks.find(t => t.id === taskId);
  if (!task) return state;

  const isCompleting = !record.completedTaskIds.includes(taskId);
  let newCompletedIds: string[];
  let newCompletionTimes: Record<string, string>;

  if (isCompleting) {
    newCompletedIds = [...record.completedTaskIds, taskId];
    newCompletionTimes = {
      ...record.taskCompletionTimes,
      [taskId]: new Date().toISOString(),
    };
  } else {
    newCompletedIds = record.completedTaskIds.filter(id => id !== taskId);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [taskId]: _removed, ...restTimes } = record.taskCompletionTimes;
    newCompletionTimes = restTimes;
  }

  const allComplete = tasks.every(t => newCompletedIds.includes(t.id));
  const dailyBonusAwarded = allComplete;

  let streakBonusAwarded = 0;
  if (allComplete) {
    const tempRecord = {
      ...getEmptyDailyRecord(date),
      ...record,
      completedTaskIds: newCompletedIds,
      taskCompletionTimes: newCompletionTimes,
      dailyBonusAwarded: true,
      streakBonusAwarded: 0,
    };
    const tempState: AppState = {
      ...state,
      dailyRecords: { ...state.dailyRecords, [date]: tempRecord },
    };
    const streak = calculateStreak(tempState);
    streakBonusAwarded = getStreakBonus(streak);
  }

  let taskCoins = 0;
  for (const t of tasks) {
    if (newCompletedIds.includes(t.id)) {
      taskCoins += getTaskCoins(state, t);
    }
  }
  const coinsEarned =
    taskCoins + (dailyBonusAwarded ? DAILY_BONUS : 0) + streakBonusAwarded;

  const newRecord = {
    ...record,
    completedTaskIds: newCompletedIds,
    taskCompletionTimes: newCompletionTimes,
    dailyBonusAwarded,
    streakBonusAwarded,
    coinsEarned,
  };

  const newState: AppState = {
    ...state,
    dailyRecords: { ...state.dailyRecords, [date]: newRecord },
  };

  const newStreak = calculateStreak(newState);
  const newMaxStreak = Math.max(state.maxStreak, newStreak);
  const newTotalCoins = recalculateTotalCoins(newState);

  return {
    ...newState,
    streak: newStreak,
    maxStreak: newMaxStreak,
    totalCoins: newTotalCoins,
  };
}

export function updateTaskMemo(
  state: AppState,
  date: string,
  taskId: string,
  memo: string
): AppState {
  const record = getDailyRecord(state, date);
  const newRecord = {
    ...record,
    taskMemos: { ...record.taskMemos, [taskId]: memo },
  };
  return {
    ...state,
    dailyRecords: { ...state.dailyRecords, [date]: newRecord },
  };
}

export function updateDailyRecord(
  state: AppState,
  date: string,
  fields: Partial<{ studyMemo: string; achievements: string; improvements: string; concentration: number; mood: number }>
): AppState {
  const record = getDailyRecord(state, date);
  const newRecord = { ...record, ...fields };
  return {
    ...state,
    dailyRecords: { ...state.dailyRecords, [date]: newRecord },
  };
}

export function getMonthlyStudyDays(state: AppState): number {
  const now = new Date();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return Object.keys(state.dailyRecords).filter(date => {
    if (!date.startsWith(prefix)) return false;
    return (state.dailyRecords[date].completedTaskIds.length ?? 0) > 0;
  }).length;
}

export function getDailyCoinsBreakdown(
  state: AppState,
  date: string
): { taskCoins: number; dailyBonus: number; streakBonus: number; total: number } {
  const record = getDailyRecord(state, date);
  const tasks = getTasksForDay(state, date);
  let taskCoins = 0;
  for (const task of tasks) {
    if (record.completedTaskIds.includes(task.id)) {
      taskCoins += getTaskCoins(state, task);
    }
  }
  const dailyBonus = record.dailyBonusAwarded ? DAILY_BONUS : 0;
  const streakBonus = record.streakBonusAwarded;
  return { taskCoins, dailyBonus, streakBonus, total: taskCoins + dailyBonus + streakBonus };
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  });
}

export function formatTime(isoStr: string): string {
  return new Date(isoStr).toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

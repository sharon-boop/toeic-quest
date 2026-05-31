import type { AppState } from '@/types';
import { getTodayString } from './storage';
import { toggleTask, calculateStreak, isAllCompleted } from './utils';

// XP formula: total XP to reach level N = (N-1)*N*20
// Inverse: level = floor((1 + sqrt(1 + xp/5)) / 2)
export function getLevelFromXP(xp: number): number {
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + xp / 5)) / 2));
}

export function getXPForLevel(level: number): number {
  return (level - 1) * level * 20;
}

export function getLevelProgress(xp: number): {
  level: number;
  currentLevelXP: number;
  nextLevelXP: number;
  progress: number;
} {
  const level = getLevelFromXP(xp);
  const currentLevelXP = getXPForLevel(level);
  const nextLevelXP = getXPForLevel(level + 1);
  const range = nextLevelXP - currentLevelXP;
  const progress = range > 0 ? Math.min(100, Math.round(((xp - currentLevelXP) / range) * 100)) : 100;
  return { level, currentLevelXP, nextLevelXP, progress };
}

const TITLES: [number, string][] = [
  [50, 'TOEIC Master Candidate'],
  [30, 'TOEIC800挑戦者'],
  [20, 'Part7攻略者'],
  [10, 'Listening強化兵'],
  [5, 'TOEIC修行中'],
  [1, '英語学習者'],
];

export function getTitle(level: number): string {
  for (const [minLevel, title] of TITLES) {
    if (level >= minLevel) return title;
  }
  return '英語学習者';
}

export const BADGE_INFO: Record<string, { label: string; emoji: string; description: string }> = {
  'first-complete': { label: '初完走',    emoji: '🌟', description: '初めて全タスク完了' },
  'streak-3':       { label: '3日連続',   emoji: '🔥', description: '3日連続達成' },
  'streak-7':       { label: '7日連続',   emoji: '🏅', description: '7日連続達成' },
  'streak-30':      { label: '30日連続',  emoji: '💎', description: '30日連続達成' },
  'streak-100':     { label: '100日連続', emoji: '👑', description: '100日連続達成' },
  'level-5':        { label: 'Lv.5到達',  emoji: '⚡', description: 'レベル5達成' },
  'level-10':       { label: 'Lv.10到達', emoji: '🎯', description: 'レベル10達成' },
  'level-20':       { label: 'Lv.20到達', emoji: '🚀', description: 'レベル20達成' },
  'level-30':       { label: 'Lv.30到達', emoji: '🏆', description: 'レベル30達成' },
};

export function recalculateTotalXP(state: AppState): number {
  let xp = 0;
  for (const record of Object.values(state.dailyRecords)) {
    xp += record.completedTaskIds.length * 10;
    if (record.dailyBonusAwarded) xp += 20;
  }
  return xp;
}

function checkNewBadges(state: AppState, streak: number, level: number): string[] {
  const earned = state.earnedBadges ?? [];
  const today = getTodayString();
  const isComplete = isAllCompleted(state, today);
  const newBadges: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !earned.includes(id) && !newBadges.includes(id)) newBadges.push(id);
  };

  check('first-complete', isComplete);
  check('streak-3',   streak >= 3);
  check('streak-7',   streak >= 7);
  check('streak-30',  streak >= 30);
  check('streak-100', streak >= 100);
  check('level-5',    level >= 5);
  check('level-10',   level >= 10);
  check('level-20',   level >= 20);
  check('level-30',   level >= 30);

  return newBadges;
}

export function toggleTaskWithGameEffects(
  state: AppState,
  date: string,
  taskId: string,
): {
  state: AppState;
  effects: { newBadges: string[]; leveledUp: boolean; newLevel: number; prevLevel: number };
} {
  const prevLevel = getLevelFromXP(state.totalXP ?? 0);
  const baseNewState = toggleTask(state, date, taskId);

  const newXP = recalculateTotalXP(baseNewState);
  const newLevel = getLevelFromXP(newXP);
  const newStreak = baseNewState.streak;

  const stateWithXP: AppState = { ...baseNewState, totalXP: newXP };
  const newBadges = checkNewBadges(stateWithXP, newStreak, newLevel);

  const finalState: AppState = {
    ...stateWithXP,
    earnedBadges: [...(state.earnedBadges ?? []), ...newBadges],
  };

  return {
    state: finalState,
    effects: { newBadges, leveledUp: newLevel > prevLevel, newLevel, prevLevel },
  };
}

export function useRevivalTicket(state: AppState, date: string): AppState | null {
  if ((state.revivalTickets ?? 0) <= 0) return null;
  const usedDates = state.usedRevivalDates ?? [];
  if (usedDates.includes(date)) return null;

  const newState: AppState = {
    ...state,
    revivalTickets: (state.revivalTickets ?? 1) - 1,
    usedRevivalDates: [...usedDates, date],
  };

  const newStreak = calculateStreak(newState);
  return {
    ...newState,
    streak: newStreak,
    maxStreak: Math.max(newState.maxStreak, newStreak),
  };
}

export interface Task {
  id: string;
  name: string;
  duration: number;
  defaultCoins: number;
  type: 'weekday' | 'weekend';
}

export interface DailyRecord {
  date: string;
  completedTaskIds: string[];
  taskMemos: Record<string, string>;
  taskCompletionTimes: Record<string, string>;
  studyMemo: string;
  achievements: string;
  improvements: string;
  concentration: number;
  mood: number;
  coinsEarned: number;
  dailyBonusAwarded: boolean;
  streakBonusAwarded: number;
  manualOverride: 'weekday' | 'weekend' | null;
}

export interface ScoreRecord {
  id: string;
  date: string;
  listening: number;
  reading: number;
  total: number;
  memo: string;
}

export interface RewardItem {
  id: string;
  name: string;
  coins: number;
}

export interface RewardRedemption {
  id: string;
  rewardName: string;
  coins: number;
  redeemedAt: string;
}

export interface Settings {
  studyStartDate: string;
  currentPhase: number;
  autoDetectWeekend: boolean;
  weekdayTaskCoins: Record<string, number>;
  weekendTaskCoins: Record<string, number>;
  rewards: RewardItem[];
}

export interface AppState {
  totalCoins: number;
  streak: number;
  maxStreak: number;
  totalXP: number;
  earnedBadges: string[];
  revivalTickets: number;
  usedRevivalDates: string[];
  settings: Settings;
  dailyRecords: Record<string, DailyRecord>;
  scoreRecords: ScoreRecord[];
  rewardRedemptions: RewardRedemption[];
}

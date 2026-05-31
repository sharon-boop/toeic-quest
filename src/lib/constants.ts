import type { Task, RewardItem } from '@/types';

export const WEEKDAY_TASKS: Task[] = [
  { id: 'wday-1', name: '金のフレーズ', duration: 20, defaultCoins: 10, type: 'weekday' },
  { id: 'wday-2', name: 'スタディサプリ講義・文法', duration: 30, defaultCoins: 15, type: 'weekday' },
  { id: 'wday-3', name: 'Part5またはPart7演習', duration: 30, defaultCoins: 15, type: 'weekday' },
  { id: 'wday-4', name: 'Listening音読・シャドーイング', duration: 30, defaultCoins: 20, type: 'weekday' },
  { id: 'wday-5', name: '復習メモ', duration: 10, defaultCoins: 10, type: 'weekday' },
];

export const WEEKEND_TASKS: Task[] = [
  { id: 'wend-1', name: '模試または公式問題集', duration: 120, defaultCoins: 40, type: 'weekend' },
  { id: 'wend-2', name: '復習', duration: 90, defaultCoins: 30, type: 'weekend' },
  { id: 'wend-3', name: '音読・シャドーイング', duration: 30, defaultCoins: 20, type: 'weekend' },
  { id: 'wend-4', name: '単語', duration: 20, defaultCoins: 10, type: 'weekend' },
];

export const DEFAULT_REWARDS: RewardItem[] = [
  { id: 'r1', name: 'コンビニコーヒー', coins: 100 },
  { id: 'r2', name: '好きなお菓子', coins: 200 },
  { id: 'r3', name: 'カフェで勉強', coins: 500 },
  { id: 'r4', name: '服を買う資金にする', coins: 1000 },
  { id: 'r5', name: '少し高めの外食', coins: 2000 },
  { id: 'r6', name: '旅行・大きめの買い物貯金', coins: 5000 },
];

export const PHASES = [
  { month: 1, title: '基礎固め', description: '基礎英文法・単語・リスニングの土台作り' },
  { month: 2, title: 'Part1・2・5攻略', description: 'Part1・Part2・Part5を得点源にする' },
  { month: 3, title: '全パート攻略', description: 'Part3・Part4・Part6・Part7に入る' },
  { month: 4, title: '本番形式演習', description: '公式問題集で本番形式に慣れる' },
  { month: 5, title: '模試演習', description: '時間配分と模試演習' },
  { month: 6, title: '最終調整', description: '本番調整と弱点潰し' },
];

export const MOTIVATIONAL_MESSAGES = [
  '今日の小さな積み上げが800点につながる',
  'まずは20分だけでいい',
  '完璧より継続',
  'Listening 440 / Reading 360 を取りに行く',
  '今日の1タスクが半年後の自信になる',
  '継続こそが最大の武器',
  '昨日より1%成長すれば、半年後は全然違う',
  '800点は今日のあなたが作る',
];

export const DAILY_BONUS = 30;
export const STREAK_BONUS_3 = 50;
export const STREAK_BONUS_7 = 150;
export const STREAK_BONUS_30 = 1000;
export const STORAGE_KEY = 'toeic-quest-v1';

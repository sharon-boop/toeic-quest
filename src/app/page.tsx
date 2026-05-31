'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import type { AppState } from '@/types';
import { loadState, saveState, getTodayString, getDailyRecord } from '@/lib/storage';
import {
  getTasksForDay,
  getCompletionRate,
  getMonthlyStudyDays,
  getDailyCoinsBreakdown,
  isWeekendDate,
  formatDate,
  getTaskCoins,
} from '@/lib/utils';
import { PHASES, MOTIVATIONAL_MESSAGES } from '@/lib/constants';
import {
  getLevelProgress,
  getTitle,
  BADGE_INFO,
  useRevivalTicket,
} from '@/lib/gamification';
import ProgressBar from '@/components/ProgressBar';

function Spinner() {
  return (
    <div className="flex items-center justify-center h-screen bg-white">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

export default function DashboardPage() {
  const [state, setState] = useState<AppState | null>(null);

  useEffect(() => {
    setState(loadState());
  }, []);

  if (!state) return <Spinner />;

  const today = getTodayString();
  const yesterday = (() => {
    const d = new Date(today + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();
  const dayBeforeYesterday = (() => {
    const d = new Date(today + 'T12:00:00');
    d.setDate(d.getDate() - 2);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  const completionRate = getCompletionRate(state, today);
  const { total: todayCoins } = getDailyCoinsBreakdown(state, today);
  const tasks = getTasksForDay(state, today);
  const record = getDailyRecord(state, today);
  const phase = PHASES.find(p => p.month === state.settings.currentPhase) ?? PHASES[0];
  const monthlyDays = getMonthlyStudyDays(state);

  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  const motivMsg = MOTIVATIONAL_MESSAGES[dayOfYear % MOTIVATIONAL_MESSAGES.length];

  const xp = state.totalXP ?? 0;
  const { level, nextLevelXP, currentLevelXP, progress: xpProgress } = getLevelProgress(xp);
  const title = getTitle(level);
  const xpToNext = nextLevelXP - xp;

  const latestScore = state.scoreRecords.length > 0
    ? [...state.scoreRecords].sort((a, b) => b.date.localeCompare(a.date))[0]
    : null;
  const toeicProgress = latestScore ? Math.min(100, Math.round((latestScore.total / 800) * 100)) : 0;

  const earnedBadges = state.earnedBadges ?? [];

  // Revival ticket logic: show if we have a ticket, yesterday is not complete, not already revived, day before yesterday is complete
  const usedRevivalDates = state.usedRevivalDates ?? [];
  const canRevive =
    (state.revivalTickets ?? 0) > 0 &&
    getCompletionRate(state, today) < 100 &&
    !usedRevivalDates.includes(yesterday) &&
    (() => {
      const yesterdayRecord = getDailyRecord(state, yesterday);
      const yesterdayTasks = getTasksForDay(state, yesterday);
      return yesterdayTasks.length > 0 && yesterdayRecord.completedTaskIds.length < yesterdayTasks.length;
    })() &&
    (() => {
      const dayBeforeRecord = getDailyRecord(state, dayBeforeYesterday);
      const dayBeforeTasks = getTasksForDay(state, dayBeforeYesterday);
      return dayBeforeTasks.every(t => dayBeforeRecord.completedTaskIds.includes(t.id));
    })();

  const handleRevive = () => {
    const newState = useRevivalTicket(state, yesterday);
    if (!newState) return;
    setState(newState);
    saveState(newState);
  };

  return (
    <div className="p-4 space-y-4 animate-fade-up">
      {/* Header */}
      <div className="pt-3 pb-1">
        <p className="text-xs text-gray-400">{formatDate(today)}</p>
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="text-blue-600">TOEIC</span>
          <span className="text-gray-800"> Quest</span>
        </h1>
        <p className="text-sm text-blue-500 italic mt-1">"{motivMsg}"</p>
      </div>

      {/* Level / XP Card */}
      <div className="bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-4 text-white shadow-md">
        <div className="flex justify-between items-start mb-3">
          <div>
            <p className="text-xs opacity-70 uppercase tracking-widest">レベル</p>
            <p className="text-4xl font-black leading-none mt-0.5">{level}</p>
            <p className="text-sm font-semibold opacity-90 mt-1">{title}</p>
          </div>
          <div className="text-right">
            <p className="text-xs opacity-70">総XP</p>
            <p className="text-xl font-bold">{xp.toLocaleString()}</p>
            <p className="text-xs opacity-70 mt-0.5">次まで {xpToNext} XP</p>
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs opacity-70 mb-1">
            <span>Lv.{level}</span>
            <span>{xpProgress}%</span>
            <span>Lv.{level + 1}</span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-2.5">
            <div
              className="bg-white rounded-full h-2.5 transition-all duration-500"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
          <p className="text-xs opacity-60 mt-1 text-right">
            {xp - currentLevelXP} / {nextLevelXP - currentLevelXP} XP
          </p>
        </div>
      </div>

      {/* Target Score Banner */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl p-4 text-white shadow-md">
        <div className="flex justify-between items-center mb-3">
          <div>
            <p className="text-xs opacity-70 uppercase tracking-widest">目標スコア</p>
            <p className="text-5xl font-black mt-0.5">800</p>
            <p className="text-xs opacity-70 mt-1">L: 440 &nbsp;/&nbsp; R: 360</p>
          </div>
          <div className="text-right">
            <p className="text-xs opacity-70">現在フェーズ</p>
            <p className="text-2xl font-bold">{state.settings.currentPhase}か月目</p>
            <p className="text-xs opacity-80 mt-0.5">{phase.title}</p>
            <p className="text-[10px] opacity-60 mt-0.5">{phase.description}</p>
          </div>
        </div>
        {/* TOEIC 800 Progress */}
        <div>
          <div className="flex justify-between text-xs opacity-70 mb-1">
            <span>TOEIC 800達成まで</span>
            <span>
              {latestScore ? `最新: ${latestScore.total}点` : 'スコア未登録'}
            </span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-2.5">
            <div
              className="bg-yellow-400 rounded-full h-2.5 transition-all duration-500"
              style={{ width: `${toeicProgress}%` }}
            />
          </div>
          <p className="text-xs opacity-60 mt-1 text-right">{toeicProgress}%</p>
        </div>
      </div>

      {/* Today's Progress */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold text-gray-700 text-sm">今日の達成率</h2>
          <span
            className={`text-2xl font-black ${
              completionRate === 100
                ? 'text-green-500'
                : completionRate >= 50
                ? 'text-yellow-500'
                : 'text-blue-600'
            }`}
          >
            {completionRate}%
          </span>
        </div>
        <ProgressBar value={completionRate} />
        <p className="text-xs text-gray-400 mt-1.5 text-right">
          {record.completedTaskIds.length}/{tasks.length} タスク完了
        </p>
        {completionRate === 100 && (
          <div className="mt-2 text-center text-green-600 font-semibold text-sm bg-green-50 rounded-xl py-2">
            🎉 全タスク完了！素晴らしい！
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon="🪙" label="今日獲得" value={`${todayCoins}`} color="text-yellow-500" />
        <StatCard icon="🪙" label="総コイン" value={state.totalCoins.toLocaleString()} color="text-yellow-500" />
        <StatCard icon="🔥" label="連続達成" value={`${state.streak}日`} color="text-orange-500" />
        <StatCard icon="📅" label="今月の学習" value={`${monthlyDays}日`} color="text-blue-600" />
      </div>

      {/* Max Streak */}
      <div className="bg-white rounded-xl px-4 py-3 shadow-sm border border-gray-100 flex justify-between items-center">
        <span className="text-sm text-gray-600">最高連続達成</span>
        <span className="font-bold text-orange-500">🏆 {state.maxStreak}日</span>
      </div>

      {/* Badges */}
      {earnedBadges.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="font-semibold text-gray-700 text-sm mb-3">獲得バッジ</h2>
          <div className="flex flex-wrap gap-2">
            {earnedBadges.map(id => {
              const info = BADGE_INFO[id];
              if (!info) return null;
              return (
                <div
                  key={id}
                  className="flex items-center gap-1.5 bg-yellow-50 border border-yellow-200 rounded-full px-3 py-1.5"
                  title={info.description}
                >
                  <span className="text-base">{info.emoji}</span>
                  <span className="text-xs font-semibold text-yellow-700">{info.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Revival Ticket */}
      {(state.revivalTickets ?? 0) > 0 && (
        <div className="bg-white rounded-xl px-4 py-3 shadow-sm border border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎟️</span>
            <div>
              <p className="text-sm font-semibold text-gray-700">復活チケット</p>
              <p className="text-xs text-gray-400">昨日のストリークを救済できます</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-full">
              残{state.revivalTickets}枚
            </span>
            {canRevive && (
              <button
                onClick={handleRevive}
                className="bg-purple-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg active:bg-purple-700 transition-colors"
              >
                使用する
              </button>
            )}
          </div>
        </div>
      )}

      {/* Today's Tasks */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold text-gray-700 text-sm">今日のタスク</h2>
          <span className="text-xs text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">
            {isWeekendDate(today) ? '休日メニュー' : '平日メニュー'}
          </span>
        </div>
        <div className="space-y-2">
          {tasks.map(task => {
            const isCompleted = record.completedTaskIds.includes(task.id);
            const coins = getTaskCoins(state, task);
            return (
              <div
                key={task.id}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  isCompleted ? 'bg-green-50' : 'bg-gray-50'
                }`}
              >
                <span className="text-base">{isCompleted ? '✅' : '⬜'}</span>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium truncate ${
                      isCompleted ? 'line-through text-gray-400' : 'text-gray-700'
                    }`}
                  >
                    {task.name}
                  </p>
                  <p className="text-xs text-gray-400">{task.duration}分</p>
                </div>
                <span className="text-xs font-semibold text-yellow-600 whitespace-nowrap">
                  🪙{coins}
                </span>
              </div>
            );
          })}
        </div>
        <Link
          href="/routine"
          className="block w-full text-center mt-3 bg-blue-600 text-white py-3 rounded-xl text-sm font-semibold hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm"
        >
          ルーティンを開く →
        </Link>
      </div>

      {/* Phase Roadmap */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <h2 className="font-semibold text-gray-700 text-sm mb-3">6か月ロードマップ</h2>
        <div className="space-y-2">
          {PHASES.map(p => (
            <div
              key={p.month}
              className={`flex items-start gap-3 p-2.5 rounded-xl transition-all ${
                p.month === state.settings.currentPhase
                  ? 'bg-blue-50 border border-blue-200'
                  : p.month < state.settings.currentPhase
                  ? 'opacity-40'
                  : ''
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                  p.month < state.settings.currentPhase
                    ? 'bg-green-500 text-white'
                    : p.month === state.settings.currentPhase
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-500'
                }`}
              >
                {p.month < state.settings.currentPhase ? '✓' : p.month}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">{p.title}</p>
                <p className="text-xs text-gray-500 leading-tight">{p.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="h-2" />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100">
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`text-xl font-bold mt-0.5 ${color}`}>
        {icon} {value}
      </p>
    </div>
  );
}

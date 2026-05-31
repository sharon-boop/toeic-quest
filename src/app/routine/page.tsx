'use client';

import { useState, useEffect } from 'react';
import type { AppState } from '@/types';
import { loadState, saveState, getTodayString, getDailyRecord } from '@/lib/storage';
import {
  getTasksForDay,
  getCompletionRate,
  getTaskCoins,
  updateTaskMemo,
  updateDailyRecord,
  getDailyCoinsBreakdown,
  isWeekendDate,
  formatDate,
  formatTime,
  isAllCompleted,
} from '@/lib/utils';
import { toggleTaskWithGameEffects, BADGE_INFO } from '@/lib/gamification';
import { DAILY_BONUS } from '@/lib/constants';
import TaskCard from '@/components/TaskCard';
import ProgressBar from '@/components/ProgressBar';
import Confetti from '@/components/Confetti';

type CoinAnim = { id: number; label: string; coins: number };
type Toast = { id: number; message: string; type: 'level' | 'badge' | 'streak' };

function Spinner() {
  return (
    <div className="flex items-center justify-center h-screen bg-white">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

export default function RoutinePage() {
  const [state, setState] = useState<AppState | null>(null);
  const [coinAnims, setCoinAnims] = useState<CoinAnim[]>([]);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    setState(loadState());
  }, []);

  if (!state) return <Spinner />;

  const today = getTodayString();
  const record = getDailyRecord(state, today);
  const tasks = getTasksForDay(state, today);
  const completionRate = getCompletionRate(state, today);
  const { total: todayCoins } = getDailyCoinsBreakdown(state, today);

  const addCoinAnim = (coins: number, label: string) => {
    const id = Date.now() + Math.random();
    setCoinAnims(prev => [...prev, { id, coins, label }]);
    setTimeout(() => setCoinAnims(prev => prev.filter(a => a.id !== id)), 1500);
  };

  const addToast = (message: string, type: Toast['type']) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  };

  const handleToggle = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const wasCompleted = record.completedTaskIds.includes(taskId);
    const prevAllComplete = isAllCompleted(state, today);
    const coins = getTaskCoins(state, task);

    const { state: newState, effects } = toggleTaskWithGameEffects(state, today, taskId);

    if (!wasCompleted) {
      addCoinAnim(coins, task.name);
      const newAllComplete = isAllCompleted(newState, today);
      if (!prevAllComplete && newAllComplete) {
        setTimeout(() => {
          addCoinAnim(DAILY_BONUS, 'デイリーボーナス！');
          const newRecord = newState.dailyRecords[today];
          if (newRecord?.streakBonusAwarded > 0) {
            setTimeout(() => {
              addCoinAnim(newRecord.streakBonusAwarded, `🔥${newState.streak}日連続ボーナス！`);
            }, 500);
          }
          setShowCelebration(true);
          setShowConfetti(true);
          setTimeout(() => {
            setShowCelebration(false);
            setShowConfetti(false);
          }, 4000);
        }, 300);
      }

      // Game effects
      if (effects.leveledUp) {
        setTimeout(() => {
          addToast(`🎉 レベルアップ！ Lv.${effects.newLevel} に到達！`, 'level');
        }, 800);
      }
      for (const badgeId of effects.newBadges) {
        const info = BADGE_INFO[badgeId];
        if (info) {
          setTimeout(() => {
            addToast(`${info.emoji} バッジ獲得：${info.label}`, 'badge');
          }, 1200);
        }
      }
    }

    setState(newState);
    saveState(newState);
  };

  const handleMemoChange = (taskId: string, memo: string) => {
    const newState = updateTaskMemo(state, today, taskId, memo);
    setState(newState);
    saveState(newState);
  };

  const handleOverride = (override: 'weekday' | 'weekend' | null) => {
    const existingRecord = getDailyRecord(state, today);
    const newRecord = { ...existingRecord, manualOverride: override };
    const newState = {
      ...state,
      dailyRecords: { ...state.dailyRecords, [today]: newRecord },
    };
    setState(newState);
    saveState(newState);
  };

  type RecordFields = Parameters<typeof updateDailyRecord>[2];
  const handleRecordField = (fields: RecordFields) => {
    const newState = updateDailyRecord(state, today, fields);
    setState(newState);
    saveState(newState);
  };

  const currentMenu = (() => {
    if (record.manualOverride === 'weekday') return '平日メニュー（手動）';
    if (record.manualOverride === 'weekend') return '休日メニュー（手動）';
    if (state.settings.autoDetectWeekend && isWeekendDate(today)) return '休日メニュー（自動）';
    return '平日メニュー（自動）';
  })();

  return (
    <div className="p-4 space-y-4">
      {/* Confetti */}
      <Confetti active={showConfetti} />

      {/* Coin float animations */}
      {coinAnims.map(anim => (
        <div
          key={anim.id}
          className="fixed top-1/3 left-1/2 z-50 pointer-events-none animate-coin-float"
        >
          <div className="bg-yellow-400 text-white text-base font-bold px-4 py-2 rounded-full shadow-lg whitespace-nowrap">
            +{anim.coins} 🪙 {anim.label}
          </div>
        </div>
      ))}

      {/* Toasts */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none w-72">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`text-white text-sm font-bold px-4 py-3 rounded-2xl shadow-xl text-center animate-bounce-in ${
              toast.type === 'level'
                ? 'bg-violet-600'
                : toast.type === 'badge'
                ? 'bg-yellow-500'
                : 'bg-orange-500'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>

      {/* Celebration */}
      {showCelebration && (
        <div className="fixed inset-0 flex items-center justify-center z-40 pointer-events-none">
          <div className="bg-green-500 text-white text-xl font-bold px-8 py-5 rounded-2xl shadow-2xl animate-bounce-in text-center">
            🎉 全タスク完了！<br />
            <span className="text-sm font-normal opacity-90">
              デイリーボーナス +{DAILY_BONUS}コイン獲得！
            </span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="pt-3">
        <h1 className="text-xl font-bold text-gray-900">今日のルーティン</h1>
        <p className="text-xs text-gray-400 mt-0.5">{formatDate(today)}</p>
      </div>

      {/* Progress card */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">達成率</span>
          <span
            className={`text-xl font-black ${
              completionRate === 100 ? 'text-green-500' : completionRate >= 50 ? 'text-yellow-500' : 'text-blue-600'
            }`}
          >
            {completionRate}%
          </span>
        </div>
        <ProgressBar value={completionRate} />
        <div className="flex justify-between text-xs text-gray-400 mt-1.5">
          <span>
            {record.completedTaskIds.length}/{tasks.length} タスク完了
          </span>
          <span>今日 🪙{todayCoins}</span>
        </div>
      </div>

      {/* Menu Toggle */}
      <div>
        <p className="text-xs text-gray-400 mb-2 text-center">{currentMenu}</p>
        <div className="flex gap-2">
          <button
            onClick={() => handleOverride('weekday')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
              record.manualOverride === 'weekday'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-600'
            }`}
          >
            📖 平日
          </button>
          <button
            onClick={() => handleOverride(null)}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
              record.manualOverride === null
                ? 'bg-gray-700 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-500'
            }`}
          >
            自動
          </button>
          <button
            onClick={() => handleOverride('weekend')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95 ${
              record.manualOverride === 'weekend'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-600'
            }`}
          >
            📚 休日
          </button>
        </div>
      </div>

      {/* Task list */}
      <div className="space-y-3">
        {tasks.map(task => {
          const coins = getTaskCoins(state, task);
          const isCompleted = record.completedTaskIds.includes(task.id);
          const completionTime = record.taskCompletionTimes[task.id]
            ? formatTime(record.taskCompletionTimes[task.id])
            : undefined;
          const memo = record.taskMemos[task.id] ?? '';

          return (
            <TaskCard
              key={task.id}
              task={task}
              coins={coins}
              isCompleted={isCompleted}
              completionTime={completionTime}
              memo={memo}
              onToggle={() => handleToggle(task.id)}
              onMemoChange={m => handleMemoChange(task.id, m)}
            />
          );
        })}
      </div>

      {/* Daily Record */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-4">
        <h2 className="font-semibold text-gray-800">📝 今日の学習記録</h2>

        <Field label="今日の勉強メモ">
          <textarea
            value={record.studyMemo}
            onChange={e => handleRecordField({ studyMemo: e.target.value })}
            placeholder="今日勉強したこと、覚えた単語など..."
            className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-none focus:outline-none focus:border-blue-400 text-gray-700 placeholder-gray-300 bg-gray-50"
            rows={3}
          />
        </Field>

        <Field label="今日できたこと ✓">
          <textarea
            value={record.achievements}
            onChange={e => handleRecordField({ achievements: e.target.value })}
            placeholder="例：Part5の時制問題が解けるようになった"
            className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-none focus:outline-none focus:border-blue-400 text-gray-700 placeholder-gray-300 bg-gray-50"
            rows={2}
          />
        </Field>

        <Field label="明日の改善点 →">
          <textarea
            value={record.improvements}
            onChange={e => handleRecordField({ improvements: e.target.value })}
            placeholder="例：シャドーイングの速度を上げる"
            className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-none focus:outline-none focus:border-blue-400 text-gray-700 placeholder-gray-300 bg-gray-50"
            rows={2}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-gray-600 mb-2">集中度 🧠</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  onClick={() => handleRecordField({ concentration: n })}
                  className={`flex-1 h-9 rounded-lg text-sm font-semibold transition-all active:scale-90 ${
                    n <= record.concentration
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-600 mb-2">気分 😊</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  onClick={() => handleRecordField({ mood: n })}
                  className={`flex-1 h-9 rounded-lg text-sm font-semibold transition-all active:scale-90 ${
                    n <= record.mood
                      ? 'bg-purple-500 text-white'
                      : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="h-2" />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-600 mb-1.5">{label}</p>
      {children}
    </div>
  );
}

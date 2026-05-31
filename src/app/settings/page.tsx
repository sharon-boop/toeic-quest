'use client';

import { useState, useEffect } from 'react';
import type { AppState, RewardItem } from '@/types';
import { loadState, saveState, resetState, getDefaultSettings } from '@/lib/storage';
import { WEEKDAY_TASKS, WEEKEND_TASKS, PHASES } from '@/lib/constants';
import { recalculateTotalCoins } from '@/lib/utils';

function Spinner() {
  return (
    <div className="flex items-center justify-center h-screen bg-white">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

export default function SettingsPage() {
  const [state, setState] = useState<AppState | null>(null);
  const [newReward, setNewReward] = useState({ name: '', coins: '' });
  const [showRewardForm, setShowRewardForm] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setState(loadState());
  }, []);

  if (!state) return <Spinner />;

  const update = (newState: AppState) => {
    setState(newState);
    saveState(newState);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1500);
  };

  const setSetting = <K extends keyof typeof state.settings>(
    key: K,
    value: (typeof state.settings)[K]
  ) => {
    update({ ...state, settings: { ...state.settings, [key]: value } });
  };

  const setWeekdayCoins = (taskId: string, coins: number) => {
    const newSettings = {
      ...state.settings,
      weekdayTaskCoins: { ...state.settings.weekdayTaskCoins, [taskId]: coins },
    };
    const ns = { ...state, settings: newSettings };
    ns.totalCoins = recalculateTotalCoins(ns);
    update(ns);
  };

  const setWeekendCoins = (taskId: string, coins: number) => {
    const newSettings = {
      ...state.settings,
      weekendTaskCoins: { ...state.settings.weekendTaskCoins, [taskId]: coins },
    };
    const ns = { ...state, settings: newSettings };
    ns.totalCoins = recalculateTotalCoins(ns);
    update(ns);
  };

  const addReward = () => {
    if (!newReward.name.trim() || !newReward.coins) return;
    const reward: RewardItem = {
      id: Date.now().toString(),
      name: newReward.name.trim(),
      coins: parseInt(newReward.coins) || 0,
    };
    setSetting('rewards', [...state.settings.rewards, reward]);
    setNewReward({ name: '', coins: '' });
    setShowRewardForm(false);
  };

  const deleteReward = (id: string) => {
    setSetting('rewards', state.settings.rewards.filter(r => r.id !== id));
  };

  const handleReset = () => {
    if (!confirm('すべてのデータをリセットしますか？\nコイン・記録・進捗がすべて消えます。この操作は取り消せません。'))
      return;
    resetState();
    window.location.href = '/';
  };

  const handleResetSettings = () => {
    if (!confirm('設定を初期値に戻しますか？')) return;
    const ns = { ...state, settings: getDefaultSettings() };
    ns.totalCoins = recalculateTotalCoins(ns);
    update(ns);
  };

  return (
    <div className="p-4 space-y-6">
      {savedToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-gray-800 text-white text-sm px-4 py-2 rounded-xl shadow-lg animate-bounce-in">
          ✓ 保存しました
        </div>
      )}

      <div className="pt-3">
        <h1 className="text-xl font-bold text-gray-900">設定</h1>
      </div>

      {/* Study Settings */}
      <Section title="学習設定">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1.5">学習開始日</label>
            <input
              type="date"
              value={state.settings.studyStartDate}
              onChange={e => setSetting('studyStartDate', e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-600 block mb-2">現在の学習フェーズ</label>
            <div className="grid grid-cols-3 gap-2">
              {PHASES.map(phase => (
                <button
                  key={phase.month}
                  onClick={() => setSetting('currentPhase', phase.month)}
                  className={`py-2.5 rounded-xl text-xs font-semibold transition-all active:scale-95 ${
                    state.settings.currentPhase === phase.month
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {phase.month}か月目
                  <br />
                  <span className="text-[9px] opacity-75">{phase.title}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-700">週末自動判定</p>
              <p className="text-xs text-gray-400 mt-0.5">土日は休日メニューを自動で表示</p>
            </div>
            <button
              onClick={() => setSetting('autoDetectWeekend', !state.settings.autoDetectWeekend)}
              className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
                state.settings.autoDetectWeekend ? 'bg-blue-500' : 'bg-gray-300'
              }`}
            >
              <div
                className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all duration-200 ${
                  state.settings.autoDetectWeekend ? 'left-6' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </Section>

      {/* Weekday Task Coins */}
      <Section title="平日タスク コイン設定">
        <div className="space-y-3">
          {WEEKDAY_TASKS.map(task => (
            <div key={task.id} className="flex items-center gap-3">
              <span className="text-sm text-gray-700 flex-1 min-w-0 truncate">{task.name}</span>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className="text-xs text-gray-400">🪙</span>
                <input
                  type="number"
                  value={state.settings.weekdayTaskCoins[task.id] ?? task.defaultCoins}
                  onChange={e => setWeekdayCoins(task.id, Math.max(0, parseInt(e.target.value) || 0))}
                  min="0"
                  max="999"
                  className="w-16 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:border-blue-400"
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Weekend Task Coins */}
      <Section title="休日タスク コイン設定">
        <div className="space-y-3">
          {WEEKEND_TASKS.map(task => (
            <div key={task.id} className="flex items-center gap-3">
              <span className="text-sm text-gray-700 flex-1 min-w-0 truncate">{task.name}</span>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className="text-xs text-gray-400">🪙</span>
                <input
                  type="number"
                  value={state.settings.weekendTaskCoins[task.id] ?? task.defaultCoins}
                  onChange={e => setWeekendCoins(task.id, Math.max(0, parseInt(e.target.value) || 0))}
                  min="0"
                  max="999"
                  className="w-16 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:border-blue-400"
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Rewards */}
      <Section
        title="報酬リスト"
        action={
          <button
            onClick={() => setShowRewardForm(!showRewardForm)}
            className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-xl hover:bg-blue-700 transition-colors"
          >
            + 追加
          </button>
        }
      >
        {showRewardForm && (
          <div className="bg-blue-50 rounded-xl p-3 space-y-2 mb-3 border border-blue-200">
            <input
              type="text"
              value={newReward.name}
              onChange={e => setNewReward(f => ({ ...f, name: e.target.value }))}
              placeholder="報酬名（例：スタバでご褒美）"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
            />
            <div className="flex gap-2">
              <input
                type="number"
                value={newReward.coins}
                onChange={e => setNewReward(f => ({ ...f, coins: e.target.value }))}
                placeholder="必要コイン数"
                min="1"
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
              />
              <button
                onClick={addReward}
                className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                追加
              </button>
            </div>
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-gray-100">
          {state.settings.rewards.map((reward, i) => (
            <div
              key={reward.id}
              className={`flex items-center gap-3 px-3 py-3 bg-white ${
                i > 0 ? 'border-t border-gray-50' : ''
              }`}
            >
              <span className="text-sm font-medium text-gray-700 flex-1">{reward.name}</span>
              <span className="text-sm text-yellow-600 font-semibold">
                🪙{reward.coins.toLocaleString()}
              </span>
              <button
                onClick={() => deleteReward(reward.id)}
                className="text-gray-300 hover:text-red-400 transition-colors text-xl w-7 h-7 flex items-center justify-center"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </Section>

      {/* Data Management */}
      <Section title="データ管理">
        <div className="space-y-3">
          <button
            onClick={handleResetSettings}
            className="w-full py-3 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            設定を初期値に戻す
          </button>
          <button
            onClick={handleReset}
            className="w-full py-3 bg-red-50 border border-red-200 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-100 transition-colors"
          >
            ⚠️ 全データをリセット
          </button>
          <p className="text-xs text-gray-400 text-center">
            データリセットは取り消せません。ご注意ください。
          </p>
        </div>
      </Section>

      {/* App Info */}
      <div className="text-center text-xs text-gray-400 pb-2">
        <p className="font-semibold text-gray-600">TOEIC Quest</p>
        <p>800点達成まで、一緒に頑張ろう 🎯</p>
      </div>

      <div className="h-2" />
    </div>
  );
}

function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider">{title}</h2>
        {action}
      </div>
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">{children}</div>
    </section>
  );
}

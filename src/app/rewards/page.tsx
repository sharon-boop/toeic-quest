'use client';

import { useState, useEffect } from 'react';
import type { AppState, RewardRedemption } from '@/types';
import { loadState, saveState } from '@/lib/storage';
import { recalculateTotalCoins } from '@/lib/utils';

function Spinner() {
  return (
    <div className="flex items-center justify-center h-screen bg-white">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

export default function RewardsPage() {
  const [state, setState] = useState<AppState | null>(null);
  const [animatingId, setAnimatingId] = useState<string | null>(null);
  const [redeemed, setRedeemed] = useState<string | null>(null);

  useEffect(() => {
    setState(loadState());
  }, []);

  if (!state) return <Spinner />;

  const handleRedeem = (rewardId: string) => {
    const reward = state.settings.rewards.find(r => r.id === rewardId);
    if (!reward || state.totalCoins < reward.coins) return;

    const redemption: RewardRedemption = {
      id: Date.now().toString(),
      rewardName: reward.name,
      coins: reward.coins,
      redeemedAt: new Date().toISOString(),
    };
    const newState: AppState = {
      ...state,
      rewardRedemptions: [redemption, ...state.rewardRedemptions],
    };
    newState.totalCoins = recalculateTotalCoins(newState);
    setState(newState);
    saveState(newState);

    setAnimatingId(rewardId);
    setRedeemed(reward.name);
    setTimeout(() => setAnimatingId(null), 800);
    setTimeout(() => setRedeemed(null), 2500);
  };

  return (
    <div className="p-4 space-y-4">
      {/* Redeem toast */}
      {redeemed && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-green-500 text-white px-5 py-3 rounded-2xl shadow-lg text-sm font-semibold animate-bounce-in whitespace-nowrap">
          🎁 {redeemed} と交換しました！
        </div>
      )}

      <div className="pt-3">
        <h1 className="text-xl font-bold text-gray-900">報酬交換</h1>
      </div>

      {/* Coin Balance */}
      <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl p-5 text-white text-center shadow-lg">
        <p className="text-xs uppercase tracking-widest opacity-80">現在のコイン残高</p>
        <p className="text-5xl font-black mt-1">
          🪙 {state.totalCoins.toLocaleString()}
        </p>
        <p className="text-xs opacity-75 mt-2">コインを貯めて自分へのご褒美に交換しよう！</p>
      </div>

      {/* Reward list */}
      <div className="space-y-3">
        <h2 className="font-semibold text-gray-700 text-sm">ご褒美リスト</h2>
        {state.settings.rewards.map(reward => {
          const canAfford = state.totalCoins >= reward.coins;
          const isAnimating = animatingId === reward.id;
          return (
            <div
              key={reward.id}
              className={`bg-white rounded-2xl p-4 shadow-sm border transition-all duration-200 ${
                isAnimating
                  ? 'border-yellow-400 bg-yellow-50 scale-[1.02] shadow-md'
                  : 'border-gray-100'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 text-sm">{reward.name}</p>
                  <p className="text-sm font-bold text-yellow-600 mt-0.5">
                    🪙 {reward.coins.toLocaleString()}
                  </p>
                  {!canAfford && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      あと {(reward.coins - state.totalCoins).toLocaleString()} コイン必要
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleRedeem(reward.id)}
                  disabled={!canAfford}
                  className={`px-4 py-2.5 rounded-xl font-semibold text-sm transition-all active:scale-90 flex-shrink-0 ${
                    canAfford
                      ? 'bg-yellow-400 text-white hover:bg-yellow-500 shadow-sm'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {canAfford ? '交換する' : '不足'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Redemption history */}
      {state.rewardRedemptions.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold text-gray-700 text-sm">交換履歴</h2>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {state.rewardRedemptions.slice(0, 20).map((r, i) => (
              <div
                key={r.id}
                className={`flex items-center justify-between px-4 py-3 ${
                  i > 0 ? 'border-t border-gray-50' : ''
                }`}
              >
                <div>
                  <p className="text-sm font-medium text-gray-700">{r.rewardName}</p>
                  <p className="text-xs text-gray-400">
                    {new Date(r.redeemedAt).toLocaleDateString('ja-JP', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span className="text-sm text-yellow-600 font-semibold">
                  -🪙{r.coins.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="h-2" />
    </div>
  );
}

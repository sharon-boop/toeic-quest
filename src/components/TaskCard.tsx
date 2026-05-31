'use client';

import { useState } from 'react';
import type { Task } from '@/types';

interface TaskCardProps {
  task: Task;
  coins: number;
  isCompleted: boolean;
  completionTime?: string;
  memo: string;
  onToggle: () => void;
  onMemoChange: (memo: string) => void;
}

export default function TaskCard({
  task,
  coins,
  isCompleted,
  completionTime,
  memo,
  onToggle,
  onMemoChange,
}: TaskCardProps) {
  const [showMemo, setShowMemo] = useState(false);

  return (
    <div
      className={`rounded-2xl border transition-all duration-200 ${
        isCompleted ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'
      }`}
    >
      <div className="p-4 flex items-center gap-3">
        <button
          onClick={onToggle}
          className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 text-xl transition-all active:scale-90 shadow-sm ${
            isCompleted
              ? 'bg-green-500 text-white shadow-green-200'
              : 'bg-gray-100 text-gray-300 hover:bg-gray-200'
          }`}
        >
          {isCompleted ? '✓' : '○'}
        </button>

        <div className="flex-1 min-w-0">
          <p
            className={`font-medium text-sm leading-tight ${
              isCompleted ? 'line-through text-gray-400' : 'text-gray-800'
            }`}
          >
            {task.name}
          </p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-gray-400">⏱ {task.duration}分</span>
            {completionTime && (
              <span className="text-xs text-green-500 font-medium">✓ {completionTime}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-sm font-bold text-yellow-600">🪙{coins}</span>
          <button
            onClick={() => setShowMemo(!showMemo)}
            className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm transition-colors ${
              memo
                ? 'bg-blue-100 text-blue-600'
                : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
            }`}
            title="メモ"
          >
            {memo ? '📝' : '✏️'}
          </button>
        </div>
      </div>

      {showMemo && (
        <div className="px-4 pb-4">
          <textarea
            value={memo}
            onChange={e => onMemoChange(e.target.value)}
            placeholder="学習メモ・気づきを入力..."
            className="w-full text-sm border border-gray-200 rounded-xl p-3 resize-none focus:outline-none focus:border-blue-400 text-gray-700 placeholder-gray-300 bg-gray-50"
            rows={2}
          />
        </div>
      )}
    </div>
  );
}

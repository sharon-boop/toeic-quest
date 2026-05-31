'use client';

import { useState, useEffect } from 'react';
import type { AppState } from '@/types';
import { loadState, getDailyRecord } from '@/lib/storage';
import { getCompletionRate, getTasksForDay, getDailyCoinsBreakdown, formatDate } from '@/lib/utils';

function Spinner() {
  return (
    <div className="flex items-center justify-center h-screen bg-white">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

export default function CalendarPage() {
  const [state, setState] = useState<AppState | null>(null);
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    setState(loadState());
  }, []);

  if (!state) return <Spinner />;

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = (() => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
  })();

  const toDateStr = (y: number, m: number, d: number) =>
    `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const days: (string | null)[] = [
    ...Array(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toDateStr(year, month, i + 1)),
  ];

  const getDayStyle = (dateStr: string) => {
    if (dateStr > today) return 'text-gray-300 cursor-default';
    const record = state.dailyRecords[dateStr];
    const hasActivity = (record?.completedTaskIds.length ?? 0) > 0;
    if (!hasActivity) return 'text-gray-400 bg-gray-50';
    const rate = getCompletionRate(state, dateStr);
    if (rate === 100) return 'text-green-700 bg-green-100 font-bold';
    if (rate >= 50) return 'text-yellow-700 bg-yellow-100 font-bold';
    return 'text-red-700 bg-red-100 font-bold';
  };

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  return (
    <div className="p-4 space-y-4">
      <div className="pt-3">
        <h1 className="text-xl font-bold text-gray-900">学習カレンダー</h1>
      </div>

      {/* Month nav */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center justify-between">
        <button onClick={prevMonth} className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors flex items-center justify-center text-gray-600 font-bold">
          ‹
        </button>
        <h2 className="font-bold text-gray-800 text-base">
          {year}年{month + 1}月
        </h2>
        <button onClick={nextMonth} className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors flex items-center justify-center text-gray-600 font-bold">
          ›
        </button>
      </div>

      {/* Legend */}
      <div className="flex gap-3 text-xs text-gray-500 flex-wrap">
        {[
          { color: 'bg-green-100 text-green-700', label: '100%達成' },
          { color: 'bg-yellow-100 text-yellow-700', label: '50%以上' },
          { color: 'bg-red-100 text-red-700', label: '50%未満' },
          { color: 'bg-gray-50 text-gray-400', label: '未学習' },
        ].map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1">
            <span className={`w-4 h-4 rounded ${color} flex items-center justify-center text-[10px] font-bold`}>
              {label === '100%達成' ? '✓' : label === '50%以上' ? '△' : label === '50%未満' ? '▲' : '—'}
            </span>
            {label}
          </span>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="grid grid-cols-7 mb-2">
          {['日', '月', '火', '水', '木', '金', '土'].map((d, i) => (
            <div
              key={d}
              className={`text-center text-xs font-semibold py-1 ${
                i === 0 ? 'text-red-500' : i === 6 ? 'text-blue-500' : 'text-gray-500'
              }`}
            >
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((dateStr, i) => {
            if (!dateStr) return <div key={`e-${i}`} />;
            const dayNum = parseInt(dateStr.split('-')[2]);
            const isFuture = dateStr > today;
            const isSelected = selectedDate === dateStr;
            const isToday = dateStr === today;
            const style = getDayStyle(dateStr);

            return (
              <button
                key={dateStr}
                disabled={isFuture}
                onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                className={`aspect-square rounded-xl flex items-center justify-center text-sm transition-all
                  ${style}
                  ${isToday ? 'ring-2 ring-blue-500 ring-offset-1' : ''}
                  ${isSelected ? 'ring-2 ring-blue-400 scale-110 shadow-md' : ''}
                  ${!isFuture ? 'hover:opacity-80 active:scale-95' : ''}
                `}
              >
                {dayNum}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected day details */}
      {selectedDate && <DayDetail state={state} date={selectedDate} />}

      <div className="h-2" />
    </div>
  );
}

function DayDetail({ state, date }: { state: AppState; date: string }) {
  const record = getDailyRecord(state, date);
  const tasks = getTasksForDay(state, date);
  const rate = getCompletionRate(state, date);
  const { total: coins } = getDailyCoinsBreakdown(state, date);

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3 animate-fade-up">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-800 text-sm">{formatDate(date)}</h3>
        <div className="flex items-center gap-2">
          <span
            className={`font-bold text-sm ${
              rate === 100 ? 'text-green-500' : rate >= 50 ? 'text-yellow-500' : 'text-red-500'
            }`}
          >
            {rate}%
          </span>
          <span className="text-xs text-yellow-600">🪙{coins}</span>
        </div>
      </div>

      <div className="space-y-1.5">
        {tasks.map(task => {
          const isCompleted = record.completedTaskIds.includes(task.id);
          const time = record.taskCompletionTimes[task.id];
          const memo = record.taskMemos[task.id];
          return (
            <div
              key={task.id}
              className={`rounded-xl px-3 py-2 text-sm flex items-center gap-2 ${
                isCompleted ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'
              }`}
            >
              <span className="flex-shrink-0">{isCompleted ? '✅' : '⬜'}</span>
              <span className="flex-1 min-w-0">
                {task.name}
                {memo && <span className="ml-1 text-xs text-gray-400">— {memo}</span>}
              </span>
              {time && (
                <span className="text-xs text-gray-400 flex-shrink-0">
                  {new Date(time).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {record.studyMemo && (
        <div className="bg-blue-50 rounded-xl p-3">
          <p className="text-xs font-semibold text-blue-600 mb-1">📝 勉強メモ</p>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{record.studyMemo}</p>
        </div>
      )}

      {(record.achievements || record.improvements) && (
        <div className="grid grid-cols-2 gap-2">
          {record.achievements && (
            <div className="bg-green-50 rounded-xl p-2.5">
              <p className="text-xs font-semibold text-green-700 mb-1">✓ できたこと</p>
              <p className="text-xs text-gray-600">{record.achievements}</p>
            </div>
          )}
          {record.improvements && (
            <div className="bg-orange-50 rounded-xl p-2.5">
              <p className="text-xs font-semibold text-orange-700 mb-1">→ 改善点</p>
              <p className="text-xs text-gray-600">{record.improvements}</p>
            </div>
          )}
        </div>
      )}

      {(record.concentration !== 3 || record.mood !== 3) && (
        <div className="flex gap-4 text-sm">
          <span className="text-gray-500">
            集中度 🧠 <span className="font-semibold text-blue-600">{record.concentration}/5</span>
          </span>
          <span className="text-gray-500">
            気分 😊 <span className="font-semibold text-purple-600">{record.mood}/5</span>
          </span>
        </div>
      )}
    </div>
  );
}

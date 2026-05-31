'use client';

import { useState, useEffect } from 'react';
import type { AppState, ScoreRecord } from '@/types';
import { loadState, saveState } from '@/lib/storage';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

function Spinner() {
  return (
    <div className="flex items-center justify-center h-screen bg-white">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

type FormState = { date: string; listening: string; reading: string; memo: string };

export default function ScoresPage() {
  const [state, setState] = useState<AppState | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>({
    date: new Date().toISOString().slice(0, 10),
    listening: '',
    reading: '',
    memo: '',
  });

  useEffect(() => {
    setState(loadState());
  }, []);

  if (!state) return <Spinner />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const listening = parseInt(form.listening) || 0;
    const reading = parseInt(form.reading) || 0;
    const record: ScoreRecord = {
      id: Date.now().toString(),
      date: form.date,
      listening,
      reading,
      total: listening + reading,
      memo: form.memo,
    };
    const sorted = [...state.scoreRecords, record].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const newState: AppState = { ...state, scoreRecords: sorted };
    setState(newState);
    saveState(newState);
    setShowForm(false);
    setForm({ date: new Date().toISOString().slice(0, 10), listening: '', reading: '', memo: '' });
  };

  const handleDelete = (id: string) => {
    if (!confirm('このスコアを削除しますか？')) return;
    const newState: AppState = {
      ...state,
      scoreRecords: state.scoreRecords.filter(r => r.id !== id),
    };
    setState(newState);
    saveState(newState);
  };

  const chartData = state.scoreRecords.map(r => ({
    date: r.date.slice(5),
    合計: r.total,
    L: r.listening,
    R: r.reading,
  }));

  const calcPreviewTotal =
    (parseInt(form.listening) || 0) + (parseInt(form.reading) || 0);

  return (
    <div className="p-4 space-y-4">
      <div className="pt-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">スコア記録</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm"
        >
          + 記録追加
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3 animate-fade-up"
        >
          <h2 className="font-semibold text-gray-800">スコアを記録</h2>

          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">日付</label>
            <input
              type="date"
              value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">
                Listening（目標440）
              </label>
              <input
                type="number"
                value={form.listening}
                onChange={e => setForm(f => ({ ...f, listening: e.target.value }))}
                placeholder="5〜495"
                min="5"
                max="495"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">
                Reading（目標360）
              </label>
              <input
                type="number"
                value={form.reading}
                onChange={e => setForm(f => ({ ...f, reading: e.target.value }))}
                placeholder="5〜495"
                min="5"
                max="495"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400"
                required
              />
            </div>
          </div>

          {form.listening && form.reading && (
            <div
              className={`text-center font-bold text-lg rounded-xl py-2 ${
                calcPreviewTotal >= 800
                  ? 'bg-green-50 text-green-600'
                  : 'bg-blue-50 text-blue-600'
              }`}
            >
              合計: {calcPreviewTotal} 点
              {calcPreviewTotal >= 800 && ' 🎉 目標達成！'}
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">メモ</label>
            <textarea
              value={form.memo}
              onChange={e => setForm(f => ({ ...f, memo: e.target.value }))}
              placeholder="感想、弱点、気づきなど..."
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-400 resize-none bg-gray-50"
              rows={2}
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="flex-1 py-3 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors"
            >
              保存する
            </button>
          </div>
        </form>
      )}

      {/* Chart */}
      {state.scoreRecords.length >= 2 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="font-semibold text-gray-800 text-sm mb-3">スコア推移グラフ</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 990]} tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', fontSize: '12px', border: '1px solid #e5e7eb' }}
              />
              <ReferenceLine y={800} stroke="#3B82F6" strokeDasharray="4 4" label={{ value: '目標800', fontSize: 10, fill: '#3B82F6' }} />
              <ReferenceLine y={440} stroke="#10B981" strokeDasharray="4 4" />
              <ReferenceLine y={360} stroke="#F59E0B" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="合計" stroke="#3B82F6" strokeWidth={2.5} dot={{ r: 4, fill: '#3B82F6' }} />
              <Line type="monotone" dataKey="L" stroke="#10B981" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="R" stroke="#F59E0B" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 flex-wrap">
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-0.5 bg-blue-500 rounded" />
              合計(目標800)
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-0.5 bg-green-500 rounded" />
              L(目標440)
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-0.5 bg-yellow-500 rounded" />
              R(目標360)
            </span>
          </div>
        </div>
      )}

      {/* Score list */}
      {state.scoreRecords.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-5xl mb-3">📊</p>
          <p className="font-medium text-gray-600">スコアが記録されていません</p>
          <p className="text-sm mt-1">模試や本番の結果を記録しよう！</p>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-700 text-sm">スコア一覧</h2>
          {[...state.scoreRecords].reverse().map(record => (
            <div key={record.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-400 mb-1.5">
                    {new Date(record.date + 'T12:00:00').toLocaleDateString('ja-JP', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                  <div className="flex items-end gap-4">
                    <div>
                      <p className="text-xs text-gray-500">合計</p>
                      <p
                        className={`text-3xl font-black ${
                          record.total >= 800
                            ? 'text-green-500'
                            : record.total >= 600
                            ? 'text-blue-600'
                            : 'text-gray-700'
                        }`}
                      >
                        {record.total}
                      </p>
                    </div>
                    <div className="pb-0.5">
                      <p className="text-xs text-gray-400">L: <span className="font-bold text-green-600">{record.listening}</span></p>
                      <p className="text-xs text-gray-400">R: <span className="font-bold text-yellow-600">{record.reading}</span></p>
                    </div>
                    {record.total >= 800 && (
                      <span className="pb-0.5 bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-semibold self-end">
                        🎉 目標達成
                      </span>
                    )}
                  </div>
                  {record.memo && (
                    <p className="text-xs text-gray-500 mt-2 leading-relaxed">{record.memo}</p>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(record.id)}
                  className="text-gray-200 hover:text-red-400 transition-colors text-xl p-1 flex-shrink-0"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="h-2" />
    </div>
  );
}

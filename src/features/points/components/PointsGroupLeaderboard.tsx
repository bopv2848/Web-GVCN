import React from 'react';
import type { GroupPointsSummary } from '../services/pointsService';
import { cn } from '../../../utils/cn';

const RANK_MEDALS = ['🥇', '🥈', '🥉', '🎗️'];

export interface PointsGroupLeaderboardProps {
  groupSummaries: GroupPointsSummary[];
  leaderboardPeriod: 'week' | 'all';
  activeWeekNumber: number;
  onChangePeriod: (period: 'week' | 'all') => void;
}

export const PointsGroupLeaderboard: React.FC<PointsGroupLeaderboardProps> = ({
  groupSummaries,
  leaderboardPeriod,
  activeWeekNumber,
  onChangePeriod,
}) => {
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-sm font-black text-slate-850 uppercase tracking-wider flex items-center gap-2">
            <span>🏆 Bảng Xếp Hạng Thi Đua 4 Tổ</span>
          </h3>

          {/* Bộ chuyển đổi thời gian: Tuần này / Cả học kỳ */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => onChangePeriod('week')}
              className={cn(
                'px-3 py-1 text-xs font-black rounded-lg transition-all flex items-center gap-1.5 cursor-pointer',
                leaderboardPeriod === 'week'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <span>📅 Xem điểm Tuần {activeWeekNumber}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangePeriod('all')}
              className={cn(
                'px-3 py-1 text-xs font-black rounded-lg transition-all flex items-center gap-1.5 cursor-pointer',
                leaderboardPeriod === 'all'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <span>🏆 Xem điểm Cả học kỳ</span>
            </button>
          </div>
        </div>

        <span className="text-xs font-bold text-slate-400">
          {leaderboardPeriod === 'week'
            ? `Điểm tích lũy trong Tuần ${activeWeekNumber}`
            : 'Điểm tổng tích lũy toàn bộ học kỳ'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {groupSummaries.map((g, idx) => (
          <div
            key={g.id}
            className={`p-4 rounded-3xl border transition-all ${
              idx === 0
                ? 'bg-gradient-to-br from-amber-50 to-amber-100/60 border-amber-300 shadow-sm'
                : 'bg-white border-slate-200/80 shadow-2xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xl sm:text-2xl font-black text-slate-850">
                {RANK_MEDALS[idx] || '🎗️'} Hạng {g.rank}
              </span>
              <span className="px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-700">
                {g.name}
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <span className="text-2xl sm:text-3xl font-black text-slate-850">
                  {g.totalPoints > 0 ? `+${g.totalPoints}` : g.totalPoints}
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-500 ml-1">điểm</span>
              </div>
              <div className="text-amber-500 font-black text-sm sm:text-base">
                ⭐ {g.totalStars} sao
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

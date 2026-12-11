import React from 'react';
import type { PointTransaction } from '../../../types/points';
import type { Student, Group } from '../../../types/student';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';
import { cn } from '../../../utils/cn';
import { formatTransactionAcademicTime } from '../../../utils/academicWeekUtils';

export interface PointsLedgerSectionProps {
  isLoading: boolean;
  transactions: PointTransaction[];
  filteredTransactions: PointTransaction[];
  totalFilteredPoints: number;
  students: Student[];
  groups: Group[];
  highlightedTxId: string | null;
  currentAcademicWeekNumber: number;
  filterWeek: 'all' | 'this_week' | 'last_week' | 'today';
  setFilterWeek: (val: 'all' | 'this_week' | 'last_week' | 'today') => void;
  filterDay: 'all' | '2' | '3' | '4' | '5' | '6';
  setFilterDay: (val: 'all' | '2' | '3' | '4' | '5' | '6') => void;
  filterSpecificWeek: string;
  setFilterSpecificWeek: (val: string) => void;
  filterGroup: string;
  setFilterGroup: (val: string) => void;
  filterType: 'all' | 'add' | 'subtract' | 'reversal';
  setFilterType: (val: 'all' | 'add' | 'subtract' | 'reversal') => void;
  filterCreator: 'all' | 'bancansu' | 'gvcn';
  setFilterCreator: (val: 'all' | 'bancansu' | 'gvcn') => void;
  searchKeyword: string;
  setSearchKeyword: (val: string) => void;
  creatorCounts: { bcs: number; gvcn: number; total: number };
  isFilterActive: boolean;
  isBcsTransaction: (tx: PointTransaction) => boolean;
  canReverse: boolean;
  onRequestReverse: (tx: PointTransaction) => void;
}

export const PointsLedgerSection: React.FC<PointsLedgerSectionProps> = ({
  isLoading,
  transactions,
  filteredTransactions,
  totalFilteredPoints,
  students,
  groups,
  highlightedTxId,
  currentAcademicWeekNumber,
  filterWeek,
  setFilterWeek,
  filterDay,
  setFilterDay,
  filterSpecificWeek,
  setFilterSpecificWeek,
  filterGroup,
  setFilterGroup,
  filterType,
  setFilterType,
  filterCreator,
  setFilterCreator,
  searchKeyword,
  setSearchKeyword,
  creatorCounts,
  isFilterActive,
  isBcsTransaction,
  canReverse,
  onRequestReverse,
}) => {
  const handleResetFilters = (defaultWeek: 'this_week' | 'all') => {
    setFilterWeek(defaultWeek);
    setFilterDay('all');
    setFilterSpecificWeek('all');
    setFilterGroup('all');
    setFilterType('all');
    setFilterCreator('all');
    setSearchKeyword('');
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-black text-slate-850 uppercase tracking-wider">
            📜 Nhật Ký Giao Dịch Sổ Cái Thời Gian Thực (Append-only Ledger)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Ghi nhận đầy đủ thời gian, người chấm và lý do; hoàn tác minh bạch không xóa lịch sử
          </p>
        </div>
        <span className="text-xs font-bold text-slate-500">
          {transactions.length} giao dịch gần nhất
        </span>
      </div>

      {/* Thanh công cụ lọc đa năng (Tuần, Tổ, Loại điểm, Tìm kiếm) */}
      <div className="bg-slate-50/80 p-3.5 md:p-4 rounded-2xl border border-slate-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Lọc theo thời gian (Tuần / Hôm nay) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-xs font-bold text-slate-500 shrink-0">⏱️ Thời gian:</span>
            {[
              { id: 'this_week', label: '📅 Tuần này' },
              { id: 'last_week', label: '🗓️ Tuần trước' },
              { id: 'today', label: '⚡ Hôm nay' },
              { id: 'all', label: '🌐 Tất cả' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setFilterWeek(tab.id as 'all' | 'this_week' | 'last_week' | 'today');
                  if (tab.id !== 'all') {
                    setFilterSpecificWeek('all');
                  }
                }}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
                  filterWeek === tab.id && filterSpecificWeek === 'all'
                    ? 'bg-primary text-white shadow-xs font-black'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                )}
              >
                {tab.label}
              </button>
            ))}

            {/* Bộ chọn Tuần học chi tiết */}
            <select
              value={filterSpecificWeek}
              onChange={(e) => {
                setFilterSpecificWeek(e.target.value);
                if (e.target.value !== 'all') {
                  setFilterWeek('all');
                }
              }}
              className={cn(
                'px-2.5 py-1.5 rounded-xl border text-xs font-bold shadow-2xs outline-none cursor-pointer',
                filterSpecificWeek !== 'all'
                  ? 'bg-sky-50 border-sky-300 text-sky-900 font-black'
                  : 'bg-white border-slate-200/80 text-slate-600'
              )}
              title="Chọn tuần học cụ thể trong năm học"
            >
              <option value="all">📚 Tất cả các tuần</option>
              {Array.from({ length: 35 }, (_, idx) => idx + 1).map((w) => (
                <option key={w} value={w}>
                  Tuần {w} {w === currentAcademicWeekNumber ? '(Hiện tại)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Ô tìm kiếm học sinh / lý do */}
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="🔍 Tìm tên học sinh, lý do..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 pr-7 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-accent font-medium"
            />
            {searchKeyword && (
              <button
                onClick={() => setSearchKeyword('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                title="Xóa tìm kiếm"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-slate-200/70">
          {/* Lọc theo Tổ */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">👥 Tổ:</span>
            <select
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer"
            >
              <option value="all">Tất cả các tổ</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Lọc theo Loại điểm */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">🏷️ Loại điểm:</span>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | 'add' | 'subtract' | 'reversal')}
              className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer"
            >
              <option value="all">Tất cả điểm</option>
              <option value="add">➕ Chỉ điểm cộng (+)</option>
              <option value="subtract">➖ Chỉ điểm trừ (-)</option>
              <option value="reversal">↩️ Chỉ hoàn tác</option>
            </select>
          </div>

          {/* Lọc theo Người thực hiện (Ban Cán Sự vs GVCN) */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">👤 Người chấm:</span>
            <div className="inline-flex p-0.5 bg-slate-200/70 rounded-xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setFilterCreator('all')}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  filterCreator === 'all'
                    ? 'bg-white text-slate-850 shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                Tất cả ({creatorCounts.total})
              </button>
              <button
                type="button"
                onClick={() => setFilterCreator('bancansu')}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1',
                  filterCreator === 'bancansu'
                    ? 'bg-blue-600 text-white shadow-xs font-black'
                    : 'text-blue-700 hover:bg-blue-50/80'
                )}
                title="Chỉ xem các lượt điểm do Ban Cán Sự lớp chấm để duyệt lại tính công tâm"
              >
                <span>⭐ Ban Cán Sự</span>
                <span
                  className={cn(
                    'text-[10px] px-1.5 py-0.2 rounded-full font-black',
                    filterCreator === 'bancansu'
                      ? 'bg-blue-800 text-white'
                      : 'bg-blue-100 text-blue-800'
                  )}
                >
                  {creatorCounts.bcs}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFilterCreator('gvcn')}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1',
                  filterCreator === 'gvcn'
                    ? 'bg-slate-800 text-white shadow-xs font-black'
                    : 'text-slate-700 hover:bg-slate-100'
                )}
                title="Chỉ xem các lượt điểm do GVCN chấm"
              >
                <span>👨‍🏫 GVCN</span>
                <span
                  className={cn(
                    'text-[10px] px-1.5 py-0.2 rounded-full font-black',
                    filterCreator === 'gvcn'
                      ? 'bg-slate-950 text-white'
                      : 'bg-slate-100 text-slate-700'
                  )}
                >
                  {creatorCounts.gvcn}
                </span>
              </button>
            </div>
          </div>

          {/* Lọc theo Thứ trong tuần (Thứ 2 đến Thứ 6) */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">📆 Thứ:</span>
            <div className="inline-flex p-0.5 bg-slate-200/70 rounded-xl border border-slate-200/80">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: '2', label: 'T2' },
                { id: '3', label: 'T3' },
                { id: '4', label: 'T4' },
                { id: '5', label: 'T5' },
                { id: '6', label: 'T6' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterDay(tab.id as 'all' | '2' | '3' | '4' | '5' | '6')}
                  className={cn(
                    'px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer',
                    filterDay === tab.id
                      ? 'bg-blue-600 text-white shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                  title={tab.id === 'all' ? 'Tất cả các thứ' : `Chỉ xem giao dịch vào Thứ ${tab.id}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Thống kê kết quả & Nút đặt lại */}
          <div className="ml-auto flex items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/80">
              Hiển thị: <strong className="text-slate-900">{filteredTransactions.length}</strong> giao dịch
              {filteredTransactions.length > 0 && (
                <span className="ml-1.5 text-slate-600 font-semibold">
                  (Tổng: {totalFilteredPoints > 0 ? `+${totalFilteredPoints}` : totalFilteredPoints}đ)
                </span>
              )}
            </span>

            {isFilterActive && (
              <button
                onClick={() => handleResetFilters('this_week')}
                className="px-2.5 py-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                title="Đặt lại toàn bộ bộ lọc"
              >
                🔄 Đặt lại
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Banner hỗ trợ rà soát công tâm khi lọc điểm Ban Cán Sự */}
      {filterCreator === 'bancansu' && (
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">⭐</span>
            <div>
              <p className="font-bold text-blue-950">
                Chế độ kiểm duyệt: Đang hiển thị {filteredTransactions.length} lượt chấm do Ban Cán Sự lớp thực hiện
              </p>
              <p className="text-blue-700 text-[11px] mt-0.5">
                Thầy/Cô rà soát tính công tâm trước khi xếp loại tuần. Bấm nút <strong>↩️ Hoàn tác</strong> nếu học sinh chấm sai hoặc chưa chuẩn xác.
              </p>
            </div>
          </div>
          <button
            onClick={() => setFilterCreator('all')}
            className="text-blue-700 hover:text-blue-900 underline font-bold text-xs shrink-0 ml-3 cursor-pointer"
          >
            Hiển thị tất cả
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="py-12 text-center">
          <LoadingSpinner size="md" text="Đang đồng bộ sổ cái thi đua từ Supabase..." />
        </div>
      ) : transactions.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-xs">
          <span className="text-3xl block mb-2">⭐</span>
          Chưa có giao dịch thi đua nào. Thầy hãy bấm nút &quot;⭐ Chấm điểm thi đua&quot; ở menu để bắt đầu!
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="py-10 text-center text-slate-500 text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-6">
          <span className="text-3xl block mb-2">🔍</span>
          <p className="font-bold text-slate-700 mb-1">Không tìm thấy giao dịch nào phù hợp với bộ lọc</p>
          <p className="text-slate-400 mb-3">Thầy thử thay đổi tuần, tổ hoặc từ khóa tìm kiếm</p>
          <button
            onClick={() => handleResetFilters('all')}
            className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-xs hover:bg-slate-100 cursor-pointer shadow-2xs"
          >
            Xem tất cả giao dịch
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredTransactions.map((tx) => {
            const isHighlight = highlightedTxId === tx.id;
            const isPositive = tx.points >= 0;
            const isReversal = Boolean(tx.reversalOfId) || tx.reason.includes('[HOÀN TÁC]');
            const studentInfo = students.find((s) => s.id === tx.studentId);
            const groupName = tx.groupName || studentInfo?.groupName;
            const timeInfo = formatTransactionAcademicTime(tx.occurredAt);

            return (
              <div
                key={tx.id}
                className={`py-3.5 px-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all ${
                  isHighlight
                    ? 'bg-amber-100/90 ring-2 ring-amber-400 shadow-md animate-pulse'
                    : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                      isReversal
                        ? 'bg-slate-100 text-slate-750'
                        : isPositive
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {isReversal ? '↩️' : isPositive ? '➕' : '➖'}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs sm:text-sm text-slate-850">
                        {tx.studentName}
                      </span>
                      {groupName && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                          {groupName}
                        </span>
                      )}

                      {isBcsTransaction(tx) ? (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1"
                          title={`Chấm bởi: ${tx.createdBy}`}
                        >
                          <span>⭐</span>
                          <span>
                            {tx.createdBy.includes('(')
                              ? tx.createdBy.split('(')[0].trim()
                              : tx.createdBy || 'Ban Cán Sự'}
                          </span>
                        </span>
                      ) : (
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-1"
                          title={`Chấm bởi: ${tx.createdBy}`}
                        >
                          <span>👨‍🏫</span>
                          <span>GVCN</span>
                        </span>
                      )}

                      <span
                        className="text-[10px] font-black px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 flex items-center gap-1 shadow-2xs"
                        title={timeInfo.fullDisplay}
                      >
                        <span>🗓️</span>
                        <span>{timeInfo.badgeLabel}</span>
                      </span>
                      <span className="text-[10px] sm:text-xs text-slate-400 font-medium">
                        {timeInfo.timeStr} • {timeInfo.dateStr}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
                      {tx.reason}
                      {tx.note && <span className="text-slate-400 ml-1">({tx.note})</span>}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <div className="text-right">
                    <span
                      className={`text-sm sm:text-base font-black ${
                        isPositive ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isPositive ? `+${tx.points}` : tx.points}đ
                    </span>
                    {tx.stars !== 0 && (
                      <span className="text-amber-500 text-xs sm:text-sm font-bold ml-1.5">
                        ⭐ {tx.stars > 0 ? `+${tx.stars}` : tx.stars}
                      </span>
                    )}
                  </div>

                  {canReverse && !isReversal && (
                    <button
                      onClick={() => onRequestReverse(tx)}
                      className="px-2.5 py-1 text-xs font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Hoàn tác giao dịch này và gửi phản hồi cho Ban cán sự"
                    >
                      ↩️ Hoàn tác
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

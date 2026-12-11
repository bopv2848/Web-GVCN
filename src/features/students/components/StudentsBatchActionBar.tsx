import React from 'react';

interface StudentsBatchActionBarProps {
  selectedCount: number;
  filteredCount: number;
  isBatchUpdating: boolean;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onBatchUpdateBoarding: (targetType: 'Ngoại trú' | 'Bán trú' | 'Nội trú') => void;
}

export const StudentsBatchActionBar: React.FC<StudentsBatchActionBarProps> = ({
  selectedCount,
  filteredCount,
  isBatchUpdating,
  onToggleSelectAll,
  onClearSelection,
  onBatchUpdateBoarding,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div className="sticky top-2 z-30 bg-slate-900/95 backdrop-blur-md text-white p-3.5 md:p-4 rounded-2xl shadow-xl border border-slate-700 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-black bg-primary px-3 py-1.5 rounded-xl shadow-xs">
          Đã chọn {selectedCount}/{filteredCount} em
        </span>
        <button
          type="button"
          onClick={onToggleSelectAll}
          className="text-xs text-slate-300 hover:text-white underline font-semibold transition-colors cursor-pointer"
        >
          {selectedCount === filteredCount ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
        </button>
        <button
          type="button"
          onClick={onClearSelection}
          className="text-xs text-rose-300 hover:text-rose-200 font-semibold transition-colors cursor-pointer"
        >
          Hủy chọn
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-300 mr-1 hidden sm:inline">
          Chuyển lưu trú nhanh:
        </span>
        <button
          type="button"
          disabled={isBatchUpdating}
          onClick={() => onBatchUpdateBoarding('Ngoại trú')}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-black transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          title="Chuyển toàn bộ các em đã chọn sang Ngoại trú"
        >
          <span>🚶</span>
          <span>Chuyển Ngoại trú</span>
        </button>
        <button
          type="button"
          disabled={isBatchUpdating}
          onClick={() => onBatchUpdateBoarding('Bán trú')}
          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-95 text-white text-xs font-black transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          title="Chuyển toàn bộ các em đã chọn sang Bán trú"
        >
          <span>🍲</span>
          <span>Chuyển Bán trú</span>
        </button>
        <button
          type="button"
          disabled={isBatchUpdating}
          onClick={() => onBatchUpdateBoarding('Nội trú')}
          className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-black transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          title="Chuyển toàn bộ các em đã chọn sang Nội trú"
        >
          <span>🛏️</span>
          <span>Chuyển Nội trú</span>
        </button>
      </div>
    </div>
  );
};

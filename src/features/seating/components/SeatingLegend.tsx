import React, { useState } from 'react';

interface SeatingLegendProps {
  isMedicalMode: boolean;
  onToggleMedicalMode: () => void;
  totalSick: number;
  totalClusters: number;
  totalAtRisk: number;
  onOpenClusterModal: () => void;
  defaultCollapsed?: boolean;
}

export const SeatingLegend: React.FC<SeatingLegendProps> = ({
  isMedicalMode,
  onToggleMedicalMode,
  totalSick,
  totalClusters,
  totalAtRisk,
  onOpenClusterModal,
  defaultCollapsed = false,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('web_gvcn_medical_legend_collapsed');
      if (saved !== null) {
        return saved === 'true';
      }
    } catch {
      // ignore
    }
    return defaultCollapsed;
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('web_gvcn_medical_legend_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Chế độ Thu Gọn thành 1 dòng nhỏ gọn giúp sơ đồ bàn ghế được đẩy lên cao, dễ nhìn thấy ngay
  if (isCollapsed) {
    return (
      <div
        data-testid="medical-legend-collapsed"
        className="bg-white px-3.5 py-2 md:px-4 md:py-2.5 rounded-2xl border border-slate-200/80 shadow-xs print:hidden transition-all duration-200"
      >
        <div className="flex items-center justify-between gap-2.5 flex-wrap">
          {/* Cụm công tắc & tiêu đề ngắn */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onToggleMedicalMode}
              title={isMedicalMode ? 'Tắt chế độ giám sát y tế' : 'Bật chế độ giám sát y tế'}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                isMedicalMode ? 'bg-rose-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  isMedicalMode ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={toggleCollapse}
              className="text-left flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer truncate"
              title="Nhấn để mở rộng chi tiết và bảng chú thích"
            >
              <span className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5 truncate">
                <span>🩺 Giám Sát Y Tế & Dịch Bệnh</span>
              </span>
              {isMedicalMode ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 animate-pulse shrink-0">
                  Đang Bật
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 shrink-0">
                  Đang Tắt
                </span>
              )}
            </button>

            {/* Chỉ số vắn tắt trên 1 dòng khi đang bật chế độ y tế */}
            {isMedicalMode && (
              <div className="hidden sm:flex items-center gap-2 text-[11px] font-bold text-slate-600 pl-1 border-l border-slate-200">
                {totalSick > 0 && (
                  <span className="text-rose-700 flex items-center gap-0.5">
                    <span>🔴</span> {totalSick} ốm
                  </span>
                )}
                {totalClusters > 0 && (
                  <span className="text-rose-900 bg-rose-100 px-1.5 py-0.5 rounded text-[10px] font-black">
                    🚨 {totalClusters} cụm
                  </span>
                )}
                {totalAtRisk > 0 && (
                  <span className="text-amber-700 flex items-center gap-0.5">
                    <span>⚠️</span> {totalAtRisk} cạnh ca ốm
                  </span>
                )}
                {totalSick === 0 && totalClusters === 0 && totalAtRisk === 0 && (
                  <span className="text-emerald-700 font-medium">Lớp an toàn (0 ca ốm)</span>
                )}
              </div>
            )}
          </div>

          {/* Nút hành động cụm và nút mở rộng */}
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {isMedicalMode && totalClusters > 0 && (
              <button
                type="button"
                onClick={onOpenClusterModal}
                className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-[11px] font-black hover:bg-rose-100 transition-all cursor-pointer shadow-2xs animate-pulse"
                title={`Phát hiện ${totalClusters} cụm lây nhiễm - Nhấn để xem giải pháp`}
              >
                <span>🚨 {totalClusters} Cụm</span>
                <span className="underline hidden md:inline">Chi tiết &gt;</span>
              </button>
            )}

            <button
              type="button"
              data-testid="toggle-collapse-medical-legend"
              onClick={toggleCollapse}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200/60 transition-all cursor-pointer shadow-2xs"
              title="Mở rộng khối giám sát y tế và bảng chú thích"
            >
              <span>Mở rộng</span>
              <span className="text-[10px]">▾</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Chế độ Mở Rộng đầy đủ
  return (
    <div
      data-testid="medical-legend-expanded"
      className="bg-white p-3.5 sm:p-4 md:p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3.5 print:hidden transition-all duration-200"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Tiêu đề & Công tắc bật tắt chế độ giám sát y tế */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMedicalMode}
            title={isMedicalMode ? 'Tắt chế độ giám sát y tế' : 'Bật chế độ giám sát y tế'}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              isMedicalMode ? 'bg-rose-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                isMedicalMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>

          <div>
            <span className="text-xs font-black text-slate-850 uppercase tracking-wide flex items-center gap-1.5 flex-wrap">
              <span>🩺 Chế Độ Giám Sát Y Tế & Dịch Bệnh</span>
              {isMedicalMode ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 animate-pulse">
                  Đang Bật
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                  Đang Tắt
                </span>
              )}
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {isMedicalMode
                ? 'Đang hiển thị chấm đỏ ca ốm và khoanh vùng Cụm lây nhiễm liền kề trên sơ đồ lớp'
                : 'Bật để quét các vị trí bàn học có học sinh nghỉ ốm sốt và học sinh có nguy cơ lây nhiễm'}
            </p>
          </div>
        </div>

        {/* Cụm hành động bên phải: Cảnh báo cụm + Nút Thu gọn */}
        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          {isMedicalMode && totalClusters > 0 && (
            <button
              type="button"
              onClick={onOpenClusterModal}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-black hover:bg-rose-100 transition-all cursor-pointer shadow-xs animate-pulse"
            >
              <span>🚨 Phát hiện {totalClusters} Cụm Lây Nhiễm!</span>
              <span className="underline text-[11px]">Xem giải pháp &gt;</span>
            </button>
          )}

          <button
            type="button"
            data-testid="toggle-collapse-medical-legend"
            onClick={toggleCollapse}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200/60 transition-all cursor-pointer shadow-2xs"
            title="Thu gọn khối giám sát y tế thành 1 dòng nhỏ gọn"
          >
            <span>Thu gọn</span>
            <span className="text-[10px]">▴</span>
          </button>
        </div>
      </div>

      {/* Bảng chú thích màu sắc & ký hiệu */}
      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-slate-100 border border-slate-300"></span>
          <span className="text-slate-600 font-semibold">Chỗ ngồi bình thường</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping"></span>
          <span className="text-rose-700 font-bold">
            🔴 Đang nghỉ ốm sốt ({totalSick} em)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-black text-[9px]">
            🚨 CỤM LÂY NHIỄM
          </span>
          <span className="text-rose-900 font-bold">
            ({totalClusters} cụm bàn)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-400"></span>
          <span className="text-amber-800 font-bold">
            ⚠️ Ngồi cạnh F0 ({totalAtRisk} em)
          </span>
        </div>
      </div>
    </div>
  );
};

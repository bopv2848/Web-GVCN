import React from 'react';
import type { SeatingPrintCustomHeader } from '../hooks/useSeatingPrintConfig';

interface SeatingPrintStyleSectionProps {
  headerConfig: SeatingPrintCustomHeader;
  onUpdateHeaderConfig: (partial: Partial<SeatingPrintCustomHeader>) => void;
}

export const SeatingPrintStyleSection: React.FC<SeatingPrintStyleSectionProps> = ({
  headerConfig,
  onUpdateHeaderConfig,
}) => {
  return (
    <>
      {/* Bộ chuyển đổi chế độ in: Màu rực rỡ vs Đen trắng tương phản cao */}
      <div className="space-y-2">
        <label className="block text-xs font-black uppercase tracking-wider text-slate-700 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span>🎨</span>
            <span>Chế Độ Màu Bản In (Tối ưu theo máy in):</span>
          </span>
          <span className="text-[10.5px] font-semibold text-slate-500 normal-case">
            {headerConfig.colorMode === 'monochrome'
              ? 'Đang chọn: Laser Đen Trắng'
              : 'Đang chọn: Phun Màu'}
          </span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => onUpdateHeaderConfig({ colorMode: 'color' })}
            className={`p-3 rounded-xl text-left transition-all flex items-start gap-2.5 cursor-pointer ${
              headerConfig.colorMode !== 'monochrome'
                ? 'bg-white text-slate-900 border-2 border-blue-500 shadow-xs'
                : 'bg-transparent text-slate-600 hover:bg-slate-200/60 border-2 border-transparent'
            }`}
          >
            <span className="text-2xl shrink-0">🌈</span>
            <div className="space-y-0.5">
              <div className="font-black text-xs flex items-center gap-1.5">
                <span>In Màu Rực Rỡ</span>
                {headerConfig.colorMode !== 'monochrome' && (
                  <span className="px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-800 text-[10px] font-black">
                    Mặc định
                  </span>
                )}
              </div>
              <p className="text-[10.5px] text-slate-500 leading-snug">
                Dành cho máy in màu <strong>Epson / HP Ink Tank</strong>: phân tổ xanh - lục - cam -
                hồng, huy hiệu ban cán sự đa sắc rực rỡ.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateHeaderConfig({ colorMode: 'monochrome' })}
            className={`p-3 rounded-xl text-left transition-all flex items-start gap-2.5 cursor-pointer ${
              headerConfig.colorMode === 'monochrome'
                ? 'bg-slate-950 text-white border-2 border-slate-950 shadow-xs'
                : 'bg-transparent text-slate-600 hover:bg-slate-200/60 border-2 border-transparent'
            }`}
          >
            <span className="text-2xl shrink-0">🖨️</span>
            <div className="space-y-0.5">
              <div className="font-black text-xs flex items-center gap-1.5">
                <span>In Đen Trắng Nét Đậm</span>
                {headerConfig.colorMode === 'monochrome' && (
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[10px] font-black">
                    Đang bật
                  </span>
                )}
              </div>
              <p
                className={`text-[10.5px] leading-snug ${
                  headerConfig.colorMode === 'monochrome' ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                Dành cho máy in laser <strong>Canon LBP2900 / LaserJet</strong>: nền trắng tinh
                khiết, viền đen nét đậm đôi, không lem xám bẩn giấy.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Tùy chỉnh Phông chữ & Kiểu hiển thị tên học sinh */}
      <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/90 space-y-3">
        <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <span>🖋️</span>
          <span>Cỡ Chữ & Kiểu Hiển Thị Tên Học Sinh (Times New Roman)</span>
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Cỡ chữ tên học sinh:
            </label>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
              {([12, 13, 14] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onUpdateHeaderConfig({ fontSize: sz })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-black transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                    (headerConfig.fontSize || 14) === sz
                      ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{sz}pt</span>
                  <span className="text-[9px] font-semibold opacity-70">
                    {sz === 14 ? 'Chuẩn rõ' : sz === 13 ? 'Vừa vặn' : 'Lớp đông'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Kiểu chữ họ tên:
            </label>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => onUpdateHeaderConfig({ nameCase: 'default' })}
                className={`py-1.5 px-2 rounded-lg text-xs font-black transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                  (headerConfig.nameCase || 'default') === 'default'
                    ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Chữ Thường</span>
                <span className="text-[9px] font-semibold opacity-70">Nguyễn Văn An</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateHeaderConfig({ nameCase: 'uppercase' })}
                className={`py-1.5 px-2 rounded-lg text-xs font-black transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                  headerConfig.nameCase === 'uppercase'
                    ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>VIẾT HOA</span>
                <span className="text-[9px] font-semibold opacity-70">NGUYỄN VĂN AN</span>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <span className="text-base shrink-0 mt-0.5">📐</span>
            <div>
              <p className="text-xs font-bold text-slate-850">
                Tự động co nhỏ 1 cỡ (Auto Font-Fit) nếu tên dài hơn 4 từ
              </p>
              <p className="text-[11px] text-slate-500 leading-snug">
                Học sinh có tên dài (5-6 từ) sẽ tự động giảm từ {headerConfig.fontSize || 14}pt
                xuống {(headerConfig.fontSize || 14) - 1}pt để giữ ô bàn học luôn cân đối, không
                chiếm quá 2 dòng.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              aria-label="Tự động co nhỏ 1 cỡ cho tên dài"
              checked={headerConfig.autoFitLongNames !== false}
              onChange={(e) => onUpdateHeaderConfig({ autoFitLongNames: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
          </label>
        </div>
      </div>
    </>
  );
};

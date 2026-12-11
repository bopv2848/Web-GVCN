import React from 'react';
import { Button } from '../../../components/common/Button';

interface PresentationHudSidebarProps {
  viewMode: '2d' | '3d';
  onToggleViewMode: (mode: '2d' | '3d') => void;
  onResetView?: () => void;
  isSplitMode?: boolean;
  onToggleSplitMode?: () => void;
  isRemoteConnected?: boolean;
  onOpenRemotePairing?: () => void;
  soundSettings: { isMuted: boolean; volume: number };
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
  zoomLevel: number;
  onZoomChange: (zoom: number) => void;
  onResetZoom: () => void;
  onFitScreen: () => void;
  isLargeText?: boolean;
  onToggleLargeText?: () => void;
  onExitFullscreen: () => void;
}

export const PresentationHudSidebar: React.FC<PresentationHudSidebarProps> = ({
  viewMode,
  onToggleViewMode,
  onResetView,
  isSplitMode,
  onToggleSplitMode,
  isRemoteConnected,
  onOpenRemotePairing,
  soundSettings,
  onToggleMute,
  onVolumeChange,
  zoomLevel,
  onZoomChange,
  onResetZoom,
  onFitScreen,
  isLargeText,
  onToggleLargeText,
  onExitFullscreen,
}) => {
  return (
    <aside
      aria-label="Thanh công cụ điều khiển hệ thống"
      className="fixed left-3 top-1/2 -translate-y-1/2 z-50 bg-slate-900/95 border border-slate-700/80 rounded-2xl p-2 shadow-2xl backdrop-blur-md text-white flex flex-col items-center gap-2 select-none animate-fade-in w-16"
    >
      {/* Nhóm 1: Chế độ hiển thị 3D / 2D & Toàn cảnh */}
      <div className="flex flex-col gap-1 w-full">
        <div className="flex items-center gap-1 bg-slate-950/70 p-0.5 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => onToggleViewMode('3d')}
            className={`flex-1 py-1 rounded-lg text-xs font-black transition-all cursor-pointer text-center ${
              viewMode === '3d'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Chế độ phòng học 3D trực quan"
          >
            3D
          </button>
          <button
            type="button"
            onClick={() => onToggleViewMode('2d')}
            className={`flex-1 py-1 rounded-lg text-xs font-black transition-all cursor-pointer text-center ${
              viewMode === '2d'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Chế độ sơ đồ mặt phẳng 2D chuẩn in"
          >
            2D
          </button>
        </div>
        {viewMode === '3d' && onResetView && (
          <button
            type="button"
            onClick={onResetView}
            className="w-full py-1 px-1 rounded-lg text-[10px] font-black transition-all cursor-pointer bg-slate-800 text-amber-300 hover:text-white hover:bg-slate-700 flex items-center justify-center gap-0.5 border border-slate-700"
            title="Đưa góc nhìn camera quay trở lại bao quát toàn cảnh lớp học"
          >
            <span>👁️</span>
            <span className="text-[9px]">Toàn cảnh</span>
          </button>
        )}
      </div>

      <div className="w-full border-t border-slate-700/80" />

      {/* Nhóm 2: Bảng Phụ & Điện thoại Remote */}
      <div className="flex flex-col gap-1.5 w-full">
        {onToggleSplitMode && (
          <button
            type="button"
            onClick={onToggleSplitMode}
            className={`w-full py-1.5 px-1 rounded-xl text-[10px] font-black transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer border ${
              isSplitMode
                ? 'bg-sky-500 text-white border-sky-400 shadow-sm'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-white'
            }`}
            title="Bật/Tắt cột tiện ích sinh hoạt lớp (Ghi chú dặn dò & Lịch sử bốc thăm)"
          >
            <span className="text-xs">◫</span>
            <span className="text-[9px] whitespace-nowrap leading-tight text-center">
              {isSplitMode ? 'Bảng Phụ: BẬT' : 'Bảng Phụ'}
            </span>
          </button>
        )}

        {onOpenRemotePairing && (
          <button
            type="button"
            onClick={onOpenRemotePairing}
            className={`w-full py-1.5 px-1 rounded-xl text-[10px] font-black transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer border ${
              isRemoteConnected
                ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500 shadow-sm'
            }`}
            title="Quét mã QR để điều khiển bốc thăm, đếm ngược từ điện thoại của Thầy"
          >
            <span className="text-xs">📱</span>
            <span className="text-[9px] whitespace-nowrap leading-tight text-center">
              {isRemoteConnected ? '🟢 Điện Thoại' : 'Điện Thoại'}
            </span>
          </button>
        )}
      </div>

      <div className="w-full border-t border-slate-700/80" />

      {/* Nhóm 3: Âm lượng */}
      <div className="flex flex-col items-center gap-1 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700/80 w-full">
        <button
          type="button"
          onClick={onToggleMute}
          className="text-slate-300 hover:text-white cursor-pointer transition-transform hover:scale-110 flex items-center justify-center text-sm"
          title={
            soundSettings.isMuted
              ? 'Bật âm thanh (Đang tắt tiếng)'
              : `Tắt âm nhanh (Âm lượng: ${Math.round(soundSettings.volume * 100)}%)`
          }
          aria-label={soundSettings.isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        >
          {soundSettings.isMuted || soundSettings.volume === 0
            ? '🔇'
            : soundSettings.volume < 0.5
            ? '🔉'
            : '🔊'}
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={soundSettings.isMuted ? 0 : soundSettings.volume}
          onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
          className="w-11 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-400"
          title={`Điều chỉnh âm lượng: ${Math.round((soundSettings.isMuted ? 0 : soundSettings.volume) * 100)}%`}
          aria-label="Thanh điều chỉnh âm lượng"
        />
        <span className="text-[9px] font-mono font-bold text-slate-400">
          {soundSettings.isMuted ? '0%' : `${Math.round(soundSettings.volume * 100)}%`}
        </span>
      </div>

      {/* Nhóm 4: Zoom & Vừa khít */}
      <div className="flex flex-col items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/80 gap-0.5 w-full">
        <button
          type="button"
          onClick={() => onZoomChange(Math.min(130, zoomLevel + 10))}
          className="w-full py-0.5 flex items-center justify-center rounded text-slate-300 hover:text-white hover:bg-slate-700 font-black cursor-pointer text-xs"
          title="Phóng to sơ đồ"
        >
          +
        </button>
        <button
          type="button"
          onClick={onResetZoom}
          className="text-[9.5px] font-mono font-bold text-amber-300 hover:underline cursor-pointer py-0.5"
          title="Bấm để đưa về 100%"
        >
          {zoomLevel}%
        </button>
        <button
          type="button"
          onClick={() => onZoomChange(Math.max(50, zoomLevel - 10))}
          className="w-full py-0.5 flex items-center justify-center rounded text-slate-300 hover:text-white hover:bg-slate-700 font-black cursor-pointer text-xs"
          title="Thu nhỏ sơ đồ"
        >
          −
        </button>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onFitScreen}
        className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white text-[9.5px] font-bold py-1 px-1 h-auto rounded-xl w-full justify-center flex items-center gap-1"
        title="Tự động thu phóng để toàn bộ sơ đồ vừa vặn với kích thước màn hình Tivi/Máy chiếu"
      >
        <span>🎯</span>
        <span className="whitespace-nowrap">Vừa Khít</span>
      </Button>

      {onToggleLargeText && (
        <button
          type="button"
          onClick={onToggleLargeText}
          className={`border text-[9.5px] font-black py-1 px-1 rounded-xl w-full justify-center flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
            isLargeText
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 shadow-sm'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
          }`}
          title={
            isLargeText
              ? 'Đang BẬT Chữ Siêu To Rõ cho máy chiếu/học sinh ngồi xa (Bấm để chuyển về cỡ chữ chuẩn)'
              : 'BẬT Chữ Siêu To Rõ (Phóng to họ tên học sinh giúp các em ngồi ở xa nhìn rõ)'
          }
        >
          <span className="text-xs">🔤</span>
          <span className="text-[8.5px] whitespace-nowrap leading-tight text-center">
            {isLargeText ? 'Chữ Siêu To' : 'Cỡ Chữ'}
          </span>
        </button>
      )}

      <div className="w-full border-t border-slate-700/80" />

      <Button
        type="button"
        variant="danger"
        size="sm"
        onClick={onExitFullscreen}
        className="text-[9.5px] font-black py-1.5 px-1 h-auto rounded-xl shadow-md shadow-rose-600/30 flex flex-col items-center justify-center gap-0.5 cursor-pointer w-full"
        title="Bấm hoặc nhấn phím ESC để quay về giao diện bình thường"
      >
        <span className="text-xs">✕</span>
        <span className="whitespace-nowrap leading-tight">Thu Nhỏ (ESC)</span>
      </Button>
    </aside>
  );
};

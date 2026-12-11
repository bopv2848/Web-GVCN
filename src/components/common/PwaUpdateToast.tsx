import React, { useEffect, useState } from 'react';
import {
  PWA_UPDATE_AVAILABLE_EVENT,
  applyPwaUpdate,
} from '../../services/serviceWorkerRegistration';

export const PwaUpdateToast: React.FC = () => {
  const [isVisible, setIsVisible] = useState<boolean>(false);

  useEffect(() => {
    const handleUpdateAvailable = () => {
      setIsVisible(true);
    };

    window.addEventListener(PWA_UPDATE_AVAILABLE_EVENT, handleUpdateAvailable);
    return () => {
      window.removeEventListener(PWA_UPDATE_AVAILABLE_EVENT, handleUpdateAvailable);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pwa-update-toast"
      className="fixed bottom-4 right-4 z-[60] max-w-sm w-[calc(100vw-2rem)] bg-slate-900 text-white rounded-2xl shadow-2xl border border-emerald-500/40 p-3.5 flex items-center gap-3 animate-slide-up print:hidden"
    >
      <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-lg shrink-0">
        ✨
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs sm:text-sm font-black text-white leading-tight">
          Đã có phiên bản Web-GVCN mới
        </p>
        <p className="text-[11px] text-slate-300 mt-0.5">
          Bấm cập nhật để sử dụng bản mới nhất ngay.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={applyPwaUpdate}
          className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-colors cursor-pointer whitespace-nowrap"
        >
          Cập nhật
        </button>
        <button
          type="button"
          onClick={() => setIsVisible(false)}
          aria-label="Đóng thông báo cập nhật"
          className="w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

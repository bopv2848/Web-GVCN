import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaInstallButtonProps {
  className?: string;
  variant?: 'sidebar' | 'drawer' | 'compact';
}

export const PwaInstallButton: React.FC<PwaInstallButtonProps> = ({
  className = '',
  variant = 'sidebar',
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [isIosDevice, setIsIosDevice] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isStandalone =
        (typeof window.matchMedia === 'function' &&
          window.matchMedia('(display-mode: standalone)').matches) ||
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window.navigator as any).standalone === true;
      setIsInstalled(isStandalone);
      setIsIosDevice(/iPad|iPhone|iPod/.test(window.navigator.userAgent));
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    setShowGuideModal(true);
  };

  if (isInstalled) {
    return (
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-bold ${className}`}
      >
        <span className="text-sm">✓</span>
        <span className="truncate">Đã cài App PWA</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleInstallClick}
        className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-98 ${
          variant === 'sidebar'
            ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/30 hover:from-amber-500/30 hover:to-amber-600/40 text-amber-200 border border-amber-400/40 hover:border-amber-300 hover:text-white shadow-[0_0_12px_rgba(251,191,36,0.15)]'
            : 'bg-primary text-white hover:bg-secondary'
        } ${className}`}
        title="Cài đặt Web-GVCN ra màn hình chính để mở toàn màn hình tiện lợi"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-base shrink-0 animate-bounce">📲</span>
          <div className="text-left min-w-0">
            <p className="font-extrabold truncate leading-tight">Cài đặt ứng dụng</p>
            <p className="text-[10px] opacity-80 truncate">Mở nhanh không cần duyệt web</p>
          </div>
        </div>
        <span className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase bg-amber-400 text-slate-950 shrink-0">
          PWA
        </span>
      </button>

      <Modal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        title="Cài đặt Web-GVCN như ứng dụng"
        size="md"
      >
        <div data-testid="pwa-install-guide-modal" className="space-y-4 text-slate-700">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <img
              src="/icons/icon-192.png"
              alt="Logo Trường THCS Tân Hải"
              className="w-12 h-12 rounded-full shrink-0 border border-slate-200 bg-white"
            />
            <div className="min-w-0">
              <p className="text-sm font-black text-slate-900">Web-GVCN • THCS Tân Hải</p>
              <p className="text-xs text-slate-500">
                Mở toàn màn hình gọn gàng, truy cập nhanh ngay từ màn hình chính.
              </p>
            </div>
          </div>

          {isIosDevice ? (
            <div className="space-y-2.5 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200">
              <p className="text-xs font-black text-amber-900 uppercase tracking-wide">
                Hướng dẫn trên iPhone / iPad (Safari)
              </p>
              <ol className="text-xs sm:text-sm space-y-2 list-decimal list-inside text-slate-700 leading-relaxed">
                <li>
                  Bấm biểu tượng <strong>Chia sẻ (Share) ⎋</strong> ở thanh dưới cùng của Safari.
                </li>
                <li>
                  Cuộn xuống và chọn <strong>&quot;Thêm vào MH chính&quot; (Add to Home Screen)</strong>.
                </li>
                <li>
                  Bấm <strong>Thêm (Add)</strong> ở góc trên bên phải để hoàn tất.
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                <p className="text-xs font-black text-emerald-900 uppercase tracking-wide">
                  💻 Trên máy tính (Chrome / Microsoft Edge)
                </p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  Nhấn biểu tượng <strong>Cài đặt (⊕ hoặc màn hình có mũi tên)</strong> ở góc phải thanh địa chỉ URL, sau đó chọn <strong>Cài đặt (Install)</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-1.5">
                <p className="text-xs font-black text-sky-900 uppercase tracking-wide">
                  📱 Trên điện thoại Android (Chrome)
                </p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  Bấm menu <strong>3 chấm (⋮)</strong> ở góc trên bên phải → chọn{' '}
                  <strong>&quot;Cài đặt ứng dụng&quot;</strong> hoặc{' '}
                  <strong>&quot;Thêm vào màn hình chính&quot;</strong>.
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | 'full';
  children: React.ReactNode;
  hideOnPrint?: boolean;
  className?: string;
  allowFullscreen?: boolean;
  defaultFullscreen?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  size = 'md',
  children,
  hideOnPrint = false,
  className = '',
  allowFullscreen = false,
  defaultFullscreen = false,
}) => {
  // Nhận diện màn hình laptop nhỏ (13–14 inch, chiều rộng < 1440px)
  const isSmallLaptop = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth > 0 && window.innerWidth < 1440;
  };

  const getInitialFullscreen = React.useCallback((): boolean => {
    if (!allowFullscreen) return false;
    // Nếu màn hình laptop nhỏ 13–14 inch (< 1440px), tự động đặt Cửa sổ tiêu chuẩn để không bị tràn viền
    if (isSmallLaptop()) {
      return false;
    }
    return defaultFullscreen;
  }, [allowFullscreen, defaultFullscreen]);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(getInitialFullscreen);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const touchStartY = useRef<number | null>(null);
  const dragStartRef = useRef<{ startX: number; startY: number; posX: number; posY: number }>({
    startX: 0,
    startY: 0,
    posX: 0,
    posY: 0,
  });
  const justDraggedRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setIsFullscreen(getInitialFullscreen());
      setDragPosition({ x: 0, y: 0 });
    } else {
      document.body.style.overflow = '';
      setDragPosition({ x: 0, y: 0 });
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, getInitialFullscreen]);

  // Lắng nghe sự kiện kéo rê chuột toàn cục khi người dùng giữ chuột trên Header
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - dragStartRef.current.startX;
      const deltaY = e.clientY - dragStartRef.current.startY;

      if (Math.hypot(deltaX, deltaY) > 4) {
        justDraggedRef.current = true;
      }

      let newX = dragStartRef.current.posX + deltaX;
      let newY = dragStartRef.current.posY + deltaY;

      // Giới hạn biên an toàn để cửa sổ không bị kéo văng mất khỏi màn hình
      const maxLimitX = typeof window !== 'undefined' ? Math.max(100, (window.innerWidth - 300) / 2) : 500;
      const maxLimitY = typeof window !== 'undefined' ? Math.max(100, (window.innerHeight - 200) / 2) : 400;

      newX = Math.max(-maxLimitX, Math.min(maxLimitX, newX));
      newY = Math.max(-maxLimitY, Math.min(maxLimitY, newY));

      setDragPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setTimeout(() => {
        justDraggedRef.current = false;
      }, 50);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
    xl: 'sm:max-w-2xl',
    '2xl': 'sm:max-w-3xl',
    '3xl': 'sm:max-w-4xl',
    '4xl': 'sm:max-w-5xl',
    '5xl': 'sm:max-w-6xl',
    '6xl': 'sm:max-w-7xl',
    full: 'w-full sm:max-w-[96vw] md:max-w-[calc(100vw-18rem)] lg:max-w-[1520px]',
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current !== null) {
      const touchEndY = e.changedTouches[0].clientY;
      const deltaY = touchEndY - touchStartY.current;
      // Vuốt xuống > 70px trên thanh kéo/header để đóng modal trên di động
      if (deltaY > 70) {
        onClose();
      }
      touchStartY.current = null;
    }
  };

  // Bắt đầu kéo rê chuột trên Header khi ở chế độ Cửa sổ tiêu chuẩn
  const handleMouseDown = (e: React.MouseEvent) => {
    if (isFullscreen || e.button !== 0) return;

    // Không kích hoạt kéo rê khi nhấn vào button, input hoặc các phần tử điều khiển
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea')) {
      return;
    }

    // Chỉ áp dụng kéo rê trên máy tính / desktop (>= 640px)
    if (typeof window !== 'undefined' && window.innerWidth < 640) return;

    setIsDragging(true);
    justDraggedRef.current = false;
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      posX: dragPosition.x,
      posY: dragPosition.y,
    };
  };

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => {
      const next = !prev;
      if (next) {
        // Khi phóng to thì đưa tọa độ kéo về 0 để căn chuẩn vào giữa toàn màn hình
        setDragPosition({ x: 0, y: 0 });
      }
      return next;
    });
  };

  const appliedSizeClass = isFullscreen
    ? 'w-full sm:max-w-[96vw] md:max-w-[calc(100vw-17.5rem)] lg:max-w-[1520px]'
    : sizeClasses[size === 'full' ? '3xl' : size];

  const isShifted = !isFullscreen && (dragPosition.x !== 0 || dragPosition.y !== 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-print-hidden={hideOnPrint ? 'true' : undefined}
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-2 md:p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in overflow-y-auto ${
        hideOnPrint ? 'print:!hidden print:hidden' : ''
      } ${className}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !justDraggedRef.current) onClose();
      }}
    >
      <div
        data-testid="modal-container"
        style={
          isShifted
            ? { transform: `translate3d(${dragPosition.x}px, ${dragPosition.y}px, 0)` }
            : undefined
        }
        className={`bg-white rounded-t-3xl sm:rounded-3xl rounded-b-none sm:rounded-b-3xl w-full max-w-full ${appliedSizeClass} ${
          isFullscreen
            ? 'h-[95vh] max-h-[95vh] sm:h-[94vh]'
            : 'h-[92vh] max-h-[92vh] sm:h-auto sm:max-h-[90vh]'
        } flex flex-col shadow-2xl border-t sm:border border-slate-200 my-0 sm:my-auto animate-slide-up overflow-hidden ${
          isDragging ? 'transition-none select-none' : 'transition-all duration-300 ease-in-out'
        }`}
      >
        {/* Mobile Drag Handle: Thanh kéo vuốt cảm ứng cho điện thoại */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="pt-2.5 pb-1 sm:hidden flex justify-center cursor-grab active:cursor-grabbing shrink-0 bg-white"
          data-testid="mobile-drag-handle"
          title="Kéo vuốt xuống để đóng"
        >
          <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
        </div>

        {/* Modal Header cố định ở đầu - Cho phép kéo rê chuột khi ở Cửa sổ tiêu chuẩn */}
        <div
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          data-testid="modal-header"
          className={`flex items-center justify-between px-5 py-3 sm:py-4 md:px-6 md:py-4 border-b border-slate-100 shrink-0 bg-white select-none ${
            !isFullscreen
              ? 'sm:cursor-grab active:sm:cursor-grabbing hover:bg-slate-50/50 transition-colors'
              : ''
          }`}
          title={
            !isFullscreen
              ? 'Nhấn giữ chuột vào đây để kéo di chuyển cửa sổ sang trái/phải'
              : undefined
          }
        >
          <div className="flex items-center gap-2.5">
            {/* Biểu tượng chỉ báo kéo rê tiện ích trên máy tính */}
            {!isFullscreen && (
              <span
                className="hidden sm:inline-flex items-center justify-center text-slate-300 hover:text-slate-500 transition-colors"
                title="Nhấn giữ để di chuyển cửa sổ"
                aria-hidden="true"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M5 3.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0 4.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm-1.5 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm6.5-10.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0 4.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm-1.5 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm6.5-10.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0 4.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm-1.5 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
                </svg>
              </span>
            )}

            <h2 className="text-base md:text-lg font-black text-slate-850 tracking-tight">
              {title}
            </h2>

            {allowFullscreen && (
              <span
                className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border transition-all ${
                  isFullscreen
                    ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-2xs'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <span>{isFullscreen ? '⛶' : '🗗'}</span>
                <span>{isFullscreen ? 'Toàn không gian làm việc' : 'Cửa sổ tiêu chuẩn'}</span>
              </span>
            )}

            {/* Nút bấm 1 chạm đưa về chính giữa khi Thầy đã kéo lệch */}
            {isShifted && (
              <button
                type="button"
                data-testid="modal-reset-position"
                onClick={() => setDragPosition({ x: 0, y: 0 })}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200 transition-all cursor-pointer shadow-2xs animate-fade-in"
                title="Đưa cửa sổ về lại chính giữa màn hình"
              >
                <span>↺</span>
                <span>Căn giữa</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {allowFullscreen && (
              <button
                type="button"
                data-testid="modal-fullscreen-toggle"
                onClick={toggleFullscreen}
                className={`w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all cursor-pointer shrink-0 border active:scale-90 ${
                  isFullscreen
                    ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                }`}
                title={
                  isFullscreen
                    ? 'Thu nhỏ cửa sổ về dạng tiêu chuẩn (Có thể kéo rê để xem dữ liệu phía dưới)'
                    : 'Phóng to bằng toàn bộ khung làm việc'
                }
                aria-label={isFullscreen ? 'Thu nhỏ' : 'Phóng to'}
              >
                {isFullscreen ? '🗗' : '⛶'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold transition-all cursor-pointer shrink-0"
              aria-label="Đóng"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Modal Body cuộn mượt mà với khoảng cách an toàn cạnh dưới */}
        <div className="p-4 sm:p-5 md:p-6 overflow-y-auto flex-1 overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
};

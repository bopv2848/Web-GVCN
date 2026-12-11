import { useState, useRef, useEffect, useCallback, type RefObject } from 'react';
import { showToast } from '../../../services/feedbackService';

interface VendorFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

interface VendorFullscreenDocument extends Document {
  webkitExitFullscreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
}

const getScreenZoomKey = (isPresentation: boolean) => {
  if (typeof window === 'undefined') return 'gvcn_seating_zoom_level';
  const resolution = `${window.screen?.width || window.innerWidth}x${window.screen?.height || window.innerHeight}`;
  return isPresentation
    ? `gvcn_seating_zoom_presentation_${resolution}`
    : `gvcn_seating_zoom_normal_${resolution}`;
};

interface UseSeatingViewportParams {
  containerRef: RefObject<HTMLDivElement | null>;
  totalRows: number;
}

export const useSeatingViewport = ({ containerRef, totalRows }: UseSeatingViewportParams) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [zoomLevel, setZoomLevel] = useState<number>(() => {
    try {
      if (typeof window !== 'undefined') {
        const savedByScreen = localStorage.getItem(getScreenZoomKey(false));
        if (savedByScreen) {
          const parsed = parseInt(savedByScreen, 10);
          if (parsed >= 50 && parsed <= 130) return parsed;
        }
      }
      const saved = localStorage.getItem('gvcn_seating_zoom_level');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (parsed >= 50 && parsed <= 130) return parsed;
      }
    } catch {
      // ignore
    }
    return 100;
  });

  const handleZoomChange = useCallback(
    (level: number) => {
      const clamped = Math.max(50, Math.min(130, Math.round(level)));
      setZoomLevel(clamped);
      try {
        localStorage.setItem(getScreenZoomKey(isFullscreen), String(clamped));
        localStorage.setItem('gvcn_seating_zoom_level', String(clamped));
      } catch {
        // ignore
      }
    },
    [isFullscreen]
  );

  const [isLargeTextMode, setIsLargeTextMode] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('gvcn_seating_large_text');
        if (saved !== null) return saved === 'true';
      }
    } catch {
      // ignore
    }
    return true;
  });

  const [benchPosition, setBenchPosition] = useState<'right' | 'bottom'>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('gvcn_seating_bench_position');
        if (saved === 'bottom' || saved === 'right') return saved;
      }
    } catch {
      // ignore
    }
    return 'right';
  });

  const [isSplitMode, setIsSplitMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('web_gvcn_seating_split_mode') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleBenchPosition = useCallback(() => {
    setBenchPosition((prev) => {
      const next = prev === 'right' ? 'bottom' : 'right';
      try {
        localStorage.setItem('gvcn_seating_bench_position', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleToggleSplitMode = useCallback(() => {
    setIsSplitMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('web_gvcn_seating_split_mode', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleToggleLargeText = useCallback(() => {
    setIsLargeTextMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('gvcn_seating_large_text', String(next));
      } catch {
        // ignore
      }
      showToast(
        next
          ? '🔤 Đã BẬT Chữ Siêu To (Phóng to họ tên học sinh rõ nét)'
          : '🔤 Đã chuyển về Cỡ Chữ Chuẩn',
        'info',
        { durationMs: 3000 }
      );
      return next;
    });
  }, []);

  const handleFitScreen = useCallback(() => {
    if (typeof window !== 'undefined') {
      const estimatedHeight = totalRows * 140 + 200;
      const availableHeight = Math.max(400, window.innerHeight - (isFullscreen ? 100 : 220));
      const calculatedZoom = Math.round((availableHeight / estimatedHeight) * 100);
      const optimalZoom = Math.max(55, Math.min(isFullscreen ? 120 : 85, calculatedZoom));
      handleZoomChange(optimalZoom);
    } else {
      handleZoomChange(70);
    }
  }, [totalRows, isFullscreen, handleZoomChange]);

  const handleFitScreenRef = useRef(handleFitScreen);
  handleFitScreenRef.current = handleFitScreen;

  const handleToggleFullscreen = useCallback(() => {
    const doc = document as VendorFullscreenDocument;
    if (!document.fullscreenElement) {
      const el = document.documentElement as VendorFullscreenElement;
      if (el.requestFullscreen) {
        el.requestFullscreen().catch((err) => console.error('Lỗi bật Fullscreen:', err));
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      } else if (el.msRequestFullscreen) {
        el.msRequestFullscreen();
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch((err) => console.error('Lỗi thoát Fullscreen:', err));
    } else if (doc.webkitExitFullscreen) {
      doc.webkitExitFullscreen();
    } else if (doc.msExitFullscreen) {
      doc.msExitFullscreen();
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const step = e.deltaY < 0 ? 4 : -4;
        setZoomLevel((prev) => {
          const next = Math.max(50, Math.min(130, prev + step));
          try {
            localStorage.setItem(getScreenZoomKey(isFullscreen), String(next));
            localStorage.setItem('gvcn_seating_zoom_level', String(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [containerRef, isFullscreen]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as VendorFullscreenDocument;
      const isNowFullscreen = !!(
        document.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement
      );
      setIsFullscreen(isNowFullscreen);

      try {
        const savedZoom = localStorage.getItem(getScreenZoomKey(isNowFullscreen));
        if (savedZoom) {
          const parsed = parseInt(savedZoom, 10);
          if (parsed >= 50 && parsed <= 130) {
            setZoomLevel(parsed);
            return;
          }
        }
      } catch {
        // ignore
      }

      if (isNowFullscreen) {
        setTimeout(() => handleFitScreenRef.current(), 150);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, [totalRows]);

  const handleResetView = useCallback(() => {
    const boardEl = document.getElementById('classroom-3d-board');
    if (boardEl && typeof boardEl.scrollIntoView === 'function') {
      boardEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      return;
    }
    const zoomContainer =
      document.querySelector('.seating-zoom-container') || document.querySelector('.overflow-y-auto');
    if (zoomContainer) {
      zoomContainer.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return {
    zoomLevel,
    handleZoomChange,
    handleFitScreen,
    isFullscreen,
    handleToggleFullscreen,
    isLargeTextMode,
    handleToggleLargeText,
    benchPosition,
    handleToggleBenchPosition,
    isSplitMode,
    setIsSplitMode,
    handleToggleSplitMode,
    handleResetView,
  };
};

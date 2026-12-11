import React, { useState, useMemo, useRef, useEffect, useCallback, Suspense, lazy } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useSeatingManagement } from '../hooks/useSeatingManagement';
import { useSeatingRandomPicker, type SeatingPickMode } from '../hooks/useSeatingRandomPicker';
import { useSeatingRemoteDeck } from '../hooks/useSeatingRemoteDeck';
import { useClassroomElementsConfig } from '../hooks/useClassroomElementsConfig';
import { useSeatingPrintConfig } from '../hooks/useSeatingPrintConfig';
import { SeatingToolbar } from '../components/SeatingToolbar';
import { SeatingLegend } from '../components/SeatingLegend';
import { SeatingGrid } from '../components/SeatingGrid';
import { FloatingSwapActionBar } from '../components/FloatingSwapActionBar';
import { SeatingModalsHost } from '../components/SeatingModalsHost';
import { showToast } from '../../../services/feedbackService';

const WaitingBenchDrawer = lazy(() => import('../components/WaitingBenchDrawer').then((m) => ({ default: m.WaitingBenchDrawer })));
const PresentationHud = lazy(() => import('../components/PresentationHud').then((m) => ({ default: m.PresentationHud })));
const PresentationSidePanel = lazy(() => import('../components/PresentationSidePanel').then((m) => ({ default: m.PresentationSidePanel })));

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

export const SeatingPage: React.FC = () => {
  const { currentClass, user } = useAuth();
  const classId = currentClass?.id || '66666666-6666-6666-6666-666666666666';

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isTimerWidgetOpen, setIsTimerWidgetOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { config: elementsConfig, updateConfig: updateElementsConfig } =
    useClassroomElementsConfig(classId);

  const [viewMode, setViewMode] = useState<'2d' | '3d'>(() => {
    try {
      const saved = localStorage.getItem('gvcn_seating_view_mode') as '2d' | '3d';
      if (saved === '2d' || saved === '3d') return saved;
      if (typeof window !== 'undefined' && window.innerWidth < 768) return '2d';
      return '3d';
    } catch {
      return '2d';
    }
  });

  const handleToggleViewMode = useCallback((mode: '2d' | '3d') => {
    setViewMode(mode);
    try {
      localStorage.setItem('gvcn_seating_view_mode', mode);
    } catch {
      // ignore
    }
  }, []);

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

  const handleToggleLargeText = () => {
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
  };

  const seating = useSeatingManagement(classId, viewMode);
  const { setSelectedSourceSeat } = seating;

  useEffect(() => {
    setSelectedSourceSeat(null);
  }, [viewMode, setSelectedSourceSeat]);

  const totalStudentsCount = seating.allClassStudents.length;
  const femaleStudentsCount = useMemo(
    () => seating.allClassStudents.filter((s) => s.gender === 'Nữ').length,
    [seating.allClassStudents]
  );

  const handleFitScreen = useCallback(() => {
    if (typeof window !== 'undefined') {
      const estimatedHeight = seating.totalRows * 140 + 200;
      const availableHeight = Math.max(400, window.innerHeight - (isFullscreen ? 100 : 220));
      const calculatedZoom = Math.round((availableHeight / estimatedHeight) * 100);
      const optimalZoom = Math.max(55, Math.min(isFullscreen ? 120 : 85, calculatedZoom));
      handleZoomChange(optimalZoom);
    } else {
      handleZoomChange(70);
    }
  }, [seating.totalRows, isFullscreen, handleZoomChange]);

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
  }, [isFullscreen]);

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
  }, [seating.totalRows]);

  // Cầu nối giữa Remote Deck và Random Picker (tránh phụ thuộc vòng)
  const triggerSpinBridgeRef = useRef<(mode: SeatingPickMode) => void>(() => {});

  const remoteDeck = useSeatingRemoteDeck({
    classId,
    allClassStudents: seating.allClassStudents,
    onTriggerSpin: (mode) => triggerSpinBridgeRef.current(mode),
    onToggleViewMode: handleToggleViewMode,
    onToggleFullscreen: handleToggleFullscreen,
    onOpenTimer: () => setIsTimerWidgetOpen(true),
  });

  const picker = useSeatingRandomPicker({
    classId,
    aisles: seating.aisles,
    totalRows: seating.totalRows,
    assignmentGrid: seating.assignmentGrid,
    allClassStudents: seating.allClassStudents,
    remoteChannelRef: remoteDeck.remoteChannelRef,
  });

  triggerSpinBridgeRef.current = picker.handleStartRandomPick;

  const handleResetView = () => {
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
  };

  // Phím tắt bàn phím cho giáo viên: F (Fullscreen), R (Bốc thăm), T (Đếm giờ), S (Bảng phụ)
  const pickerRef = useRef(picker);
  pickerRef.current = picker;
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        void pickerRef.current.handleStartRandomPick(pickerRef.current.pickMode);
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setIsTimerWidgetOpen((prev) => !prev);
      } else if ((e.key === 's' || e.key === 'S') && isFullscreen) {
        e.preventDefault();
        handleToggleSplitMode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, handleToggleFullscreen, handleToggleSplitMode]);

  const { headerConfig, updateHeaderConfig, resetHeaderConfig } = useSeatingPrintConfig({
    currentClass,
    userFullName: user?.fullName,
    userPhone: user?.phone,
    isRotationEnabled: seating.isRotationEnabled,
    activeWeekMode: seating.activeWeekMode,
    schoolWeekNumber: seating.schoolWeekInfo.weekNumber,
  });

  const handleExportPdf = async () => {
    const printEl = document.getElementById('seating-print-layout');
    if (!printEl) {
      showToast('Không tìm thấy sơ đồ lớp để xuất PDF', 'warning');
      return;
    }

    setIsExportingPdf(true);
    try {
      const cleanName = (headerConfig.className || '6A6').replace(/^lớp\s+/i, '').replace(/\s+/g, '_');
      const dateStr = new Date().toISOString().slice(0, 10);
      const { pdfExportService } = await import('../../reports/services/pdfExportService');
      await pdfExportService.exportToPdf(printEl, {
        fileName: `So_Do_Cho_Ngoi_${cleanName}_${dateStr}.pdf`,
        orientation: 'landscape',
      });
    } catch (err) {
      console.error('Lỗi xuất PDF sơ đồ lớp:', err);
      showToast(
        'Có lỗi xảy ra khi xuất PDF. Thầy có thể dùng nút IN SƠ ĐỒ LỚP A4 và chọn "Lưu dưới dạng PDF" của trình duyệt.',
        'error'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`transition-all ${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-950 overflow-hidden w-screen h-screen flex flex-row'
          : 'space-y-6'
      }`}
    >
      {isFullscreen && (
        <Suspense fallback={null}>
          <PresentationHud
            cleanClassName={(currentClass?.name || '6A6').replace(/^lớp\s+/i, '').trim()}
            viewMode={viewMode}
            onToggleViewMode={handleToggleViewMode}
            zoomLevel={zoomLevel}
            onZoomChange={handleZoomChange}
            onFitScreen={handleFitScreen}
            onResetZoom={() => handleZoomChange(100)}
            onExitFullscreen={handleToggleFullscreen}
            isSpinning={picker.isSpinning}
            onStartSpin={picker.handleStartRandomPick}
            isTimerOpen={isTimerWidgetOpen}
            onToggleTimer={() => setIsTimerWidgetOpen((prev) => !prev)}
            isSplitMode={isSplitMode}
            onToggleSplitMode={handleToggleSplitMode}
            filterGroup={picker.filterGroup}
            onFilterGroupChange={picker.setFilterGroup}
            filterGender={picker.filterGender}
            onFilterGenderChange={picker.setFilterGender}
            excludeCalled={picker.excludeCalled}
            onToggleExcludeCalled={() => picker.setExcludeCalled((prev) => !prev)}
            autoResetOnModeChange={picker.autoResetOnModeChange}
            onToggleAutoResetOnModeChange={picker.handleToggleAutoResetOnModeChange}
            eligibleCount={
              picker.pickMode === 'battle'
                ? picker.eligibleBattles.length
                : picker.pickMode === 'group4'
                ? picker.eligibleGroups.length
                : picker.pickMode === 'pair'
                ? picker.eligiblePairs.length
                : picker.eligibleSeats.length
            }
            eligibleSingleCount={picker.eligibleSeats.length}
            eligiblePairCount={picker.eligiblePairs.length}
            eligibleGroup4Count={picker.eligibleGroups.length}
            eligibleBattleCount={picker.eligibleBattles.length}
            pickMode={picker.pickMode}
            onPickModeChange={picker.handlePickModeChange}
            groupsList={picker.groupsList}
            isRemoteConnected={remoteDeck.isRemoteConnected}
            onOpenRemotePairing={() => remoteDeck.setIsRemoteModalOpen(true)}
            calledCount={picker.calledStudentIds.size}
            onClearSpinHistory={picker.handleClearSpinHistory}
            onOpenCalledDrawer={() => picker.setIsCalledDrawerOpen(true)}
            onResetView={handleResetView}
            isLargeText={isLargeTextMode}
            onToggleLargeText={handleToggleLargeText}
          />
        </Suspense>
      )}

      {/* Cột chính chứa sơ đồ lớp học */}
      <div
        className={`flex-1 min-w-0 h-full ${
          isFullscreen ? 'overflow-y-auto pl-20 pr-2 sm:pr-4 pt-14 pb-16 space-y-4 bg-white' : 'space-y-6'
        }`}
      >
        <FloatingSwapActionBar
          selectedSourceSeat={seating.selectedSourceSeat}
          onCancel={() => seating.setSelectedSourceSeat(null)}
        />

        <SeatingToolbar
          isMedicalMode={seating.isMedicalMode}
          medicalAnalysis={seating.medicalAnalysis}
          isRotationEnabled={seating.isRotationEnabled}
          schoolWeekInfo={seating.schoolWeekInfo}
          schoolYearStartDate={seating.schoolYearStartDate}
          activeWeekMode={seating.activeWeekMode}
          isSavingWeek={seating.isSavingWeek}
          canUndo={seating.canUndo}
          undoActionDescription={seating.undoActionDescription}
          hasAssignments={seating.assignments.length > 0}
          presetsCount={seating.presets.length}
          onOpenPresetsModal={() => seating.setIsPresetsModalOpen(true)}
          totalRows={seating.totalRows}
          totalCols={seating.totalCols}
          onOpenLayoutConfigModal={() => seating.setIsLayoutConfigModalOpen(true)}
          onToggleRotation={seating.handleToggleRotation}
          onSelectWeekMode={seating.setActiveWeekMode}
          onOpenStartDateModal={() => seating.setIsStartDateModalOpen(true)}
          onOpenClusterModal={() => seating.setIsClusterModalOpen(true)}
          onResetLayout={seating.handleResetLayout}
          onClearLayout={seating.handleClearLayout}
          onUndo={seating.handleUndo}
          onSaveCurrentWeekAsBase={seating.handleSaveCurrentWeekAsBase}
          onOpenPrintModal={() => setIsPrintModalOpen(true)}
          viewMode={viewMode}
          onToggleViewMode={handleToggleViewMode}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          zoomLevel={zoomLevel}
          onZoomChange={handleZoomChange}
          onFitScreen={handleFitScreen}
          onResetZoom={() => handleZoomChange(100)}
          isRemoteConnected={remoteDeck.isRemoteConnected}
          onOpenRemotePairing={() => remoteDeck.setIsRemoteModalOpen(true)}
        />

        <SeatingLegend
          isMedicalMode={seating.isMedicalMode}
          onToggleMedicalMode={() => seating.setIsMedicalMode((prev) => !prev)}
          totalSick={seating.medicalAnalysis.totalSickInSeats}
          totalClusters={seating.medicalAnalysis.clusters.length}
          totalAtRisk={seating.medicalAnalysis.atRiskNeighborStudentIds.size}
          onOpenClusterModal={() => seating.setIsClusterModalOpen(true)}
        />

        <div
          className={`w-full ${
            benchPosition === 'right' ? 'flex flex-col xl:flex-row items-start gap-3 xl:gap-4' : 'space-y-6'
          }`}
        >
          <div className="flex-1 min-w-0 w-full overflow-hidden">
            <SeatingGrid
              isLoading={seating.isLoading}
              viewMode={viewMode}
              zoomLevel={zoomLevel}
              isFullscreen={isFullscreen}
              isLargeTextMode={isLargeTextMode}
              highlightedSeatKey={picker.highlightedSeatKey}
              winnerSeatKey={picker.winnerSeatKey}
              onResetView={handleResetView}
              schoolName={currentClass?.schoolName || 'TRƯỜNG THCS TÂN HẢI'}
              className={currentClass?.name || 'LỚP 6A6'}
              logoUrl={currentClass?.logoUrl}
              customHeader={headerConfig}
              totalStudentsCount={totalStudentsCount}
              femaleStudentsCount={femaleStudentsCount}
              isRotationEnabled={seating.isRotationEnabled}
              activeWeekMode={seating.activeWeekMode}
              schoolWeekInfo={seating.schoolWeekInfo}
              totalRows={seating.totalRows}
              aisles={seating.aisles}
              assignmentGrid={seating.assignmentGrid}
              assignmentGrid2D={seating.assignmentGrid2D}
              medicalAnalysis={seating.medicalAnalysis}
              clusterDeskKeys={seating.clusterDeskKeys}
              sickReasonMap={seating.sickReasonMap}
              isMedicalMode={seating.isMedicalMode}
              selectedSourceSeat={seating.selectedSourceSeat}
              draggedSeat={seating.draggedSeat}
              dragOverPos={seating.dragOverPos}
              elementsConfig={elementsConfig}
              onUpdateElementsConfig={updateElementsConfig}
              onDragStart={seating.handleDragStart}
              onDragOver={seating.handleDragOver}
              onDragLeave={seating.handleDragLeave}
              onDrop={seating.handleDrop}
              onSeatClick={(r, c, assignment) => {
                if (
                  assignment?.student &&
                  seating.isMedicalMode &&
                  (seating.medicalAnalysis.sickStudentIds.has(assignment.student.id) ||
                    seating.medicalAnalysis.atRiskNeighborStudentIds.has(assignment.student.id))
                ) {
                  seating.setSelectedStudent(assignment.student);
                }
                seating.handleSeatClick(r, c, assignment);
              }}
              classId={classId}
              calledStudentIds={picker.calledStudentIds}
            />
          </div>

          <div
            className={
              benchPosition === 'right'
                ? 'w-full xl:w-60 2xl:w-64 shrink-0 xl:sticky xl:top-4 z-20'
                : 'w-full'
            }
          >
            <Suspense fallback={null}>
              <WaitingBenchDrawer
                position={benchPosition}
                onTogglePosition={handleToggleBenchPosition}
                unassignedStudents={seating.unassignedStudents}
                selectedBenchStudent={seating.selectedBenchStudent}
                onSelectBenchStudent={seating.setSelectedBenchStudent}
                onDragStartBenchStudent={(_e, s) => seating.setDraggedBenchStudent(s)}
                onDropOnBench={seating.handleDropOnBench}
                onAutoSeatRemaining={seating.handleAutoSeatRemaining}
                emptySeatCount={seating.emptySeatCount}
              />
            </Suspense>
          </div>
        </div>
      </div>

      {isFullscreen && isSplitMode && (
        <Suspense fallback={null}>
          <PresentationSidePanel
            classId={classId}
            classNameTitle={currentClass?.name || 'Lớp Học'}
            spinHistory={picker.spinHistory}
            onClearHistory={() => picker.setSpinHistory([])}
            onClose={() => setIsSplitMode(false)}
            isOpen={isSplitMode}
          />
        </Suspense>
      )}

      <SeatingModalsHost
        classNameTitle={currentClass?.name || 'LỚP 6A6'}
        schoolNameTitle={currentClass?.schoolName || 'TRƯỜNG THCS TÂN HẢI'}
        logoUrl={currentClass?.logoUrl}
        userPhone={user?.phone}
        selectedStudent={seating.selectedStudent}
        onCloseSelectedStudent={() => seating.setSelectedStudent(null)}
        medicalAnalysis={seating.medicalAnalysis}
        sickReasonMap={seating.sickReasonMap}
        isClusterModalOpen={seating.isClusterModalOpen}
        onCloseClusterModal={() => seating.setIsClusterModalOpen(false)}
        epidemicAlert={seating.epidemicAlert}
        isMedicalReportOpen={seating.isMedicalReportOpen}
        onOpenMedicalReport={() => seating.setIsMedicalReportOpen(true)}
        onCloseMedicalReport={() => seating.setIsMedicalReportOpen(false)}
        isStartDateModalOpen={seating.isStartDateModalOpen}
        onCloseStartDateModal={() => seating.setIsStartDateModalOpen(false)}
        schoolYearStartDate={seating.schoolYearStartDate}
        onSaveStartDate={seating.handleSaveStartDate}
        isPresetsModalOpen={seating.isPresetsModalOpen}
        onClosePresetsModal={() => seating.setIsPresetsModalOpen(false)}
        presets={seating.presets}
        assignments={seating.assignments}
        elementsConfig={elementsConfig}
        onSaveCurrentAsPreset={seating.handleSaveCurrentAsPreset}
        onApplyPreset={(preset) => {
          seating.handleApplyPreset(preset);
          if (preset.elementsConfig) {
            updateElementsConfig(preset.elementsConfig);
          }
        }}
        onDeletePreset={seating.handleDeletePreset}
        onUpdatePreset={seating.handleUpdatePreset}
        isLayoutConfigModalOpen={seating.isLayoutConfigModalOpen}
        onCloseLayoutConfigModal={() => seating.setIsLayoutConfigModalOpen(false)}
        totalRows={seating.totalRows}
        totalCols={seating.totalCols}
        totalStudentsCount={totalStudentsCount}
        femaleStudentsCount={femaleStudentsCount}
        onUpdateLayoutDimensions={seating.handleUpdateLayoutDimensions}
        onUpdateElementsConfig={updateElementsConfig}
        isPrintModalOpen={isPrintModalOpen}
        onClosePrintModal={() => setIsPrintModalOpen(false)}
        headerConfig={headerConfig}
        onUpdateHeaderConfig={updateHeaderConfig}
        onResetHeaderConfig={resetHeaderConfig}
        onExportPdf={handleExportPdf}
        isExportingPdf={isExportingPdf}
        isTimerWidgetOpen={isTimerWidgetOpen}
        onCloseTimerWidget={() => setIsTimerWidgetOpen(false)}
        timerExternalAction={remoteDeck.timerExternalAction}
        onTimerStateChange={remoteDeck.handleTimerStateChange}
        isWinnerModalOpen={picker.isWinnerModalOpen}
        winnerStudent={picker.winnerStudent}
        onSpinAgain={picker.handleStartRandomPick}
        onAwardPoints={picker.handleAwardPoints}
        onAssignTask={picker.handleAssignTask}
        onCloseWinnerModal={() => {
          picker.setIsWinnerModalOpen(false);
          picker.setWinnerSeatKey(null);
          picker.setHighlightedSeatKey(null);
        }}
        isBattleModalOpen={picker.isBattleModalOpen}
        currentBattle={picker.currentBattle}
        onAwardBattlePoints={picker.handleAwardBattlePoints}
        onAssignBattleTask={picker.handleAssignBattleTask}
        onCloseBattleModal={() => {
          picker.setIsBattleModalOpen(false);
          picker.setWinnerSeatKey(null);
          picker.setHighlightedSeatKey(null);
        }}
        isRemoteModalOpen={remoteDeck.isRemoteModalOpen}
        onCloseRemoteModal={() => remoteDeck.setIsRemoteModalOpen(false)}
        remoteSession={remoteDeck.remoteSession}
        isRemoteConnected={remoteDeck.isRemoteConnected}
        connectedDeviceName={remoteDeck.connectedDeviceName}
        isCalledDrawerOpen={picker.isCalledDrawerOpen}
        onCloseCalledDrawer={() => picker.setIsCalledDrawerOpen(false)}
        spinHistory={picker.spinHistory}
        onRemoveHistoryItem={picker.handleRemoveFromSpinHistory}
        onClearHistory={picker.handleClearSpinHistory}
        onAwardCalledStudentPoints={picker.handleAwardCalledStudentPoints}
      />
    </div>
  );
};

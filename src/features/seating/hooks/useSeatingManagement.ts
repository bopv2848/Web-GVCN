import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { seatingService } from '../services/seatingService';
import { studentService } from '../../students/services/studentService';
import { attendanceService } from '../../attendance/services/attendanceService';
import { showToast, inferToastVariant } from '../../../services/feedbackService';
import {
  buildAisleDefinitions,
  writeCachedAssignments,
  persistModeAssignments,
  loadInitial2DAnd3DAssignments,
} from '../utils/seatingLayoutHelpers';
import { useSeatingPresets } from './useSeatingPresets';
import { useSeatingBench } from './useSeatingBench';
import { useSeatingLayoutActions } from './useSeatingLayoutActions';
import type {
  SeatLayout,
  SeatAssignmentWithStudent,
  SeatingMedicalAnalysis,
} from '../../../types/seating';
import type { EpidemicAlert } from '../../../types/attendance';
import type { Student } from '../../../types/student';

export interface SourceSeatInfo {
  assignment: SeatAssignmentWithStudent;
  rowIndex: number;
  colIndex: number;
}

export const useSeatingManagement = (
  classId: string,
  viewMode: '2d' | '3d' = '2d'
) => {
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [schoolYearStartDate, setSchoolYearStartDate] = useState<string>(() => {
    return localStorage.getItem(`school_year_start_date_${classId}`) || '2026-09-01';
  });
  const [isStartDateModalOpen, setIsStartDateModalOpen] = useState<boolean>(false);

  const schoolWeekInfo = useMemo(
    () => seatingService.getCurrentSchoolWeek(schoolYearStartDate),
    [schoolYearStartDate]
  );

  const [layout, setLayout] = useState<SeatLayout | null>(null);
  const [assignments2D, setAssignments2D] = useState<SeatAssignmentWithStudent[]>([]);
  const [assignments3D, setAssignments3D] = useState<SeatAssignmentWithStudent[]>([]);

  const assignments = useMemo(
    () => (viewMode === '3d' ? assignments3D : assignments2D),
    [viewMode, assignments3D, assignments2D]
  );

  const [isRotationEnabled, setIsRotationEnabled] = useState<boolean>(() => {
    return localStorage.getItem(`seating_rotation_enabled_${classId}`) === 'true';
  });

  const [activeWeekMode, setActiveWeekMode] = useState<'odd' | 'even'>(schoolWeekInfo.mode);
  const [isSavingWeek, setIsSavingWeek] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isMedicalMode, setIsMedicalMode] = useState<boolean>(true);
  const [epidemicAlert, setEpidemicAlert] = useState<EpidemicAlert | null>(null);
  const [isClusterModalOpen, setIsClusterModalOpen] = useState<boolean>(false);
  const [isMedicalReportOpen, setIsMedicalReportOpen] = useState<boolean>(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(`seating_rotation_enabled_${classId}`);
    setIsRotationEnabled(saved === 'true');
    const savedDate = localStorage.getItem(`school_year_start_date_${classId}`);
    if (savedDate) setSchoolYearStartDate(savedDate);
  }, [classId]);

  const [selectedSourceSeat, setSelectedSourceSeat] = useState<SourceSeatInfo | null>(null);
  const [draggedSeat, setDraggedSeat] = useState<SourceSeatInfo | null>(null);
  const [dragOverPos, setDragOverPos] = useState<{ r: number; c: number } | null>(null);

  const [undoSnapshot, setUndoSnapshot] = useState<SeatAssignmentWithStudent[] | null>(null);
  const [undoActionDescription, setUndoActionDescription] = useState<string | null>(null);

  const [allClassStudents, setAllClassStudents] = useState<Student[]>([]);
  const [isLayoutConfigModalOpen, setIsLayoutConfigModalOpen] = useState(false);

  const handleUndoRef = useRef<() => Promise<void>>(async () => {});

  // Hợp nhất toàn bộ thông báo về hệ thống showToast() dùng chung (kèm nút Hoàn tác nếu cần)
  const notifyToast = useCallback(
    (msg: string | null, duration = 3500, withUndo = false) => {
      if (!msg) return;
      showToast(msg, inferToastVariant(msg), {
        durationMs: duration,
        action: withUndo
          ? {
              label: '↩️ Hoàn tác ngay',
              onClick: () => {
                void handleUndoRef.current();
              },
            }
          : undefined,
      });
    },
    []
  );

  const setToastMessage = useCallback(
    (msg: string | null, duration = 3500) => {
      notifyToast(msg, duration, false);
    },
    [notifyToast]
  );

  const pushUndoSnapshot = useCallback(
    (snapshot: SeatAssignmentWithStudent[], description: string) => {
      setUndoSnapshot(snapshot);
      setUndoActionDescription(description);
    },
    []
  );

  const {
    presets,
    isPresetsModalOpen,
    setIsPresetsModalOpen,
    syncPresetsFromCloud,
    handleSaveCurrentAsPreset,
    handleApplyPreset,
    handleDeletePreset,
    handleUpdatePreset,
  } = useSeatingPresets({
    classId,
    viewMode,
    layout,
    assignments,
    assignments2D,
    assignments3D,
    allClassStudents,
    setAssignments2D,
    setAssignments3D,
    setActiveWeekMode,
    setIsLoading,
    pushUndoSnapshot,
    notifyToast,
  });

  // 1. Tải sơ đồ chỗ ngồi & dữ liệu y tế dịch bệnh
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentLayout = await seatingService.getOrCreateClassLayout(classId);
      setLayout(currentLayout);

      const isClassCleared = localStorage.getItem(`gvcn_class_cleared_${classId}`) === 'true';
      const students = await studentService.getStudents(classId);
      setAllClassStudents(students);
      syncPresetsFromCloud();

      if (isClassCleared || students.length === 0) {
        setAllClassStudents([]);
        setAssignments2D([]);
        setAssignments3D([]);
        localStorage.removeItem(`seating_assignments_${classId}`);
        localStorage.removeItem(`seating_assignments_3d_${classId}`);
        const cloudConfig = await seatingService.getClassSeatingConfig(classId);
        setIsRotationEnabled(cloudConfig.rotationEnabled);
        setSchoolYearStartDate(cloudConfig.schoolYearStartDate);
        setEpidemicAlert(null);
        return;
      }

      const { assignments2D: assigns2D, assignments3D: assigns3D } =
        await loadInitial2DAnd3DAssignments({
          classId,
          layoutId: currentLayout.id,
          students,
        });
      setAssignments2D(assigns2D);
      setAssignments3D(assigns3D);

      const cloudConfig = await seatingService.getClassSeatingConfig(classId);
      setIsRotationEnabled(cloudConfig.rotationEnabled);
      setSchoolYearStartDate(cloudConfig.schoolYearStartDate);

      const alert = await attendanceService.checkEpidemicAlert(classId, todayStr);
      setEpidemicAlert(alert);
      if (alert.sickStudentCount >= 1) setIsMedicalMode(true);
    } catch (err) {
      console.error('Lỗi nạp sơ đồ lớp:', err);
    } finally {
      setIsLoading(false);
    }
  }, [classId, todayStr, syncPresetsFromCloud]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleSeatingReset = (e: Event) => {
      const customEvt = e as CustomEvent<{ classId?: string }>;
      if (!customEvt.detail?.classId || customEvt.detail.classId === classId) {
        setAssignments2D([]);
        setAssignments3D([]);
        localStorage.removeItem(`seating_assignments_${classId}`);
        localStorage.removeItem(`seating_assignments_3d_${classId}`);
      }
    };
    window.addEventListener('gvcn:seating-reset', handleSeatingReset);
    return () => window.removeEventListener('gvcn:seating-reset', handleSeatingReset);
  }, [classId]);

  const displayedAssignments = useMemo(() => {
    if (isRotationEnabled && activeWeekMode === 'even') {
      return seatingService.rotateAssignments(assignments, layout?.cols || 8);
    }
    return assignments;
  }, [assignments, isRotationEnabled, activeWeekMode, layout?.cols]);

  const medicalAnalysis: SeatingMedicalAnalysis = useMemo(() => {
    const sickIds = new Set<string>(epidemicAlert?.sickStudents.map((s) => s.studentId) || []);
    return seatingService.analyzeInfectionClusters(displayedAssignments, sickIds);
  }, [displayedAssignments, epidemicAlert]);

  const sickReasonMap = useMemo(() => {
    const map = new Map<string, string>();
    epidemicAlert?.sickStudents.forEach((st) => {
      map.set(st.studentId, st.reasons.join(', '));
    });
    return map;
  }, [epidemicAlert]);

  const assignmentGrid = useMemo(() => {
    const map = new Map<string, SeatAssignmentWithStudent>();
    displayedAssignments.forEach((a) => map.set(`${a.rowIndex}_${a.colIndex}`, a));
    return map;
  }, [displayedAssignments]);

  const assignmentGrid2D = useMemo(() => {
    const assignsToUse =
      isRotationEnabled && activeWeekMode === 'even'
        ? seatingService.rotateAssignments(assignments2D, layout?.cols || 8)
        : assignments2D;
    const map = new Map<string, SeatAssignmentWithStudent>();
    assignsToUse.forEach((a) => map.set(`${a.rowIndex}_${a.colIndex}`, a));
    return map;
  }, [assignments2D, isRotationEnabled, activeWeekMode, layout?.cols]);

  const clusterDeskKeys = useMemo(() => {
    const set = new Set<string>();
    medicalAnalysis.clusters.forEach((c) => {
      c.sickStudentIds.forEach((sid) => {
        const a = displayedAssignments.find((asg) => asg.studentId === sid);
        if (a) set.add(`${a.rowIndex}_${Math.floor(a.colIndex / 2)}`);
      });
    });
    return set;
  }, [medicalAnalysis.clusters, displayedAssignments]);

  const executeSwapOrMove = async (
    source: SourceSeatInfo,
    targetRow: number,
    targetCol: number,
    targetAssignment?: SeatAssignmentWithStudent
  ) => {
    if (source.rowIndex === targetRow && source.colIndex === targetCol) return;
    if (!layout) return;

    const sourceName = source.assignment.student?.fullName || 'Học sinh';
    const targetName = targetAssignment?.student?.fullName;
    const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
    const modeTag = viewMode.toUpperCase();
    const otherTag = viewMode === '3d' ? '2D' : '3D';

    pushUndoSnapshot(
      [...currentAssigns],
      targetName
        ? `[${modeTag}] đổi chỗ em ${sourceName} ↔ ${targetName}`
        : `[${modeTag}] chuyển em ${sourceName} sang Bàn ${targetRow + 1}`
    );

    const nextAssignments = currentAssigns.map((a) => {
      if (a.id === source.assignment.id) return { ...a, rowIndex: targetRow, colIndex: targetCol };
      if (targetAssignment && a.id === targetAssignment.id) {
        return { ...a, rowIndex: source.rowIndex, colIndex: source.colIndex };
      }
      return a;
    });

    if (viewMode === '3d') {
      setAssignments3D(nextAssignments);
      await persistModeAssignments({
        classId,
        layoutId: layout.id,
        viewMode: '3d',
        assignments: nextAssignments,
        contextLabel: 'đổi chỗ',
      });
    } else {
      setAssignments2D(nextAssignments);
      writeCachedAssignments(`seating_assignments_${classId}`, nextAssignments);
      try {
        await seatingService.swapOrMoveSeats(
          layout.id,
          source.assignment,
          targetRow,
          targetCol,
          targetAssignment
        );
      } catch (err) {
        console.warn('Lưu vị trí 2D lên Supabase lỗi, đã lưu cục bộ:', err);
      }
    }

    const msg = targetName
      ? `🔄 [Sơ đồ ${modeTag}] Đã đổi chỗ ${sourceName} ↔ ${targetName}! (Sơ đồ ${otherTag} được giữ nguyên)`
      : `➡️ [Sơ đồ ${modeTag}] Đã chuyển ${sourceName} sang Bàn ${targetRow + 1}! (Sơ đồ ${otherTag} được giữ nguyên)`;
    notifyToast(msg, 4000, true);
  };

  const {
    unassignedStudents,
    emptySeatCount,
    selectedBenchStudent,
    setSelectedBenchStudent,
    draggedBenchStudent,
    setDraggedBenchStudent,
    handleAssignBenchStudent,
    handleVacateSeat,
    handleAutoSeatRemaining,
    handleDropOnBench,
  } = useSeatingBench({
    classId,
    viewMode,
    layout,
    assignments,
    assignments2D,
    assignments3D,
    allClassStudents,
    draggedSeat,
    setDraggedSeat,
    setAssignments2D,
    setAssignments3D,
    pushUndoSnapshot,
    notifyToast,
  });

  const handleSeatClick = (r: number, c: number, assignment?: SeatAssignmentWithStudent) => {
    if (isRotationEnabled && activeWeekMode === 'even') {
      notifyToast('💡 Thầy đang xem trước Tuần Chẵn. Bấm "Lưu Sơ Đồ Này Lên Supabase" nếu muốn chỉnh sửa từng vị trí!');
      return;
    }

    if (selectedBenchStudent) {
      const studentToSeat = selectedBenchStudent;
      setSelectedBenchStudent(null);
      handleAssignBenchStudent(studentToSeat, r, c);
      return;
    }

    if (!selectedSourceSeat) {
      if (assignment?.student) {
        setSelectedSourceSeat({ assignment, rowIndex: r, colIndex: c });
      }
      return;
    }

    if (selectedSourceSeat.rowIndex === r && selectedSourceSeat.colIndex === c) {
      setSelectedSourceSeat(null);
      return;
    }

    const source = selectedSourceSeat;
    setSelectedSourceSeat(null);
    executeSwapOrMove(source, r, c, assignment);
  };

  const handleDragStart = (
    e: React.DragEvent,
    assignment: SeatAssignmentWithStudent,
    r: number,
    c: number
  ) => {
    if (isRotationEnabled && activeWeekMode === 'even') {
      e.preventDefault();
      notifyToast('💡 Thầy đang xem trước Tuần Chẵn. Bấm "Lưu Sơ Đồ Này Lên Supabase" nếu muốn kéo thả đổi chỗ!');
      return;
    }
    e.dataTransfer.setData('text/plain', assignment.id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedSeat({ assignment, rowIndex: r, colIndex: c });
  };

  const handleDragOver = (e: React.DragEvent, r: number, c: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverPos?.r !== r || dragOverPos?.c !== c) setDragOverPos({ r, c });
  };

  const handleDragLeave = (e: React.DragEvent, r: number, c: number) => {
    e.preventDefault();
    if (dragOverPos?.r === r && dragOverPos?.c === c) setDragOverPos(null);
  };

  const handleDrop = (
    e: React.DragEvent,
    targetRow: number,
    targetCol: number,
    targetAssignment?: SeatAssignmentWithStudent
  ) => {
    e.preventDefault();
    setDragOverPos(null);

    if (draggedBenchStudent) {
      const student = draggedBenchStudent;
      setDraggedBenchStudent(null);
      handleAssignBenchStudent(student, targetRow, targetCol);
      return;
    }
    if (!draggedSeat) return;

    const source = draggedSeat;
    setDraggedSeat(null);
    executeSwapOrMove(source, targetRow, targetCol, targetAssignment);
  };

  const handleToggleRotation = async (enabled: boolean) => {
    setIsRotationEnabled(enabled);
    if (!enabled) {
      setActiveWeekMode('odd');
      notifyToast('📌 Đã tắt tính năng: Lưu chế độ Chỗ ngồi Cố định lên Cloud!');
    } else {
      notifyToast('🔄 Đã mở tính năng: Lưu chế độ Đảo Dãy Tuần Chẵn/Lẻ lên Cloud!');
    }
    try {
      await seatingService.updateSeatingRotationConfig(classId, enabled);
    } catch (err) {
      console.error('Lỗi lưu cấu hình xoay chỗ ngồi lên Supabase Cloud:', err);
    }
  };

  const handleSaveStartDate = async (newStartDate: string) => {
    setSchoolYearStartDate(newStartDate);
    const newWeek = seatingService.getCurrentSchoolWeek(newStartDate);
    setActiveWeekMode(newWeek.mode);
    notifyToast(
      `✅ Đã lưu ngày bắt đầu năm học (${newStartDate}) lên Cloud! Tuần học hiện tại là: Tuần ${newWeek.weekNumber} (${
        newWeek.mode === 'odd' ? 'Tuần Lẻ' : 'Tuần Chẵn'
      }).`
    );
    try {
      await seatingService.updateClassSeatingConfig(classId, { schoolYearStartDate: newStartDate });
    } catch (err) {
      console.error('Lỗi lưu ngày bắt đầu năm học lên Cloud:', err);
    }
  };

  const {
    handleResetLayout,
    handleClearLayout,
    handleSaveCurrentWeekAsBase,
    handleUpdateLayoutDimensions,
    handleSync3DFrom2D,
    handleSync2DFrom3D,
  } = useSeatingLayoutActions({
    classId,
    viewMode,
    layout,
    setLayout,
    assignments2D,
    assignments3D,
    displayedAssignments,
    setAssignments2D,
    setAssignments3D,
    setActiveWeekMode,
    setIsLoading,
    setIsSavingWeek,
    pushUndoSnapshot,
    notifyToast,
  });

  const handleUndo = useCallback(async () => {
    if (!undoSnapshot || !layout) return;
    setIsLoading(true);
    const snapshotToRestore = undoSnapshot;
    const desc = undoActionDescription || 'thao tác vừa thực hiện';

    try {
      if (viewMode === '3d') setAssignments3D(snapshotToRestore);
      else setAssignments2D(snapshotToRestore);

      await persistModeAssignments({
        classId,
        layoutId: layout.id,
        viewMode,
        assignments: snapshotToRestore,
        contextLabel: 'hoàn tác sơ đồ',
      });

      setUndoSnapshot(null);
      setUndoActionDescription(null);
      notifyToast(`✅ Đã hoàn tác thành công (${desc})!`);
    } catch (err) {
      console.error('Lỗi khi hoàn tác sơ đồ:', err);
      notifyToast('❌ Không thể hoàn tác sơ đồ. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  }, [undoSnapshot, layout, undoActionDescription, viewMode, classId, notifyToast]);

  useEffect(() => {
    handleUndoRef.current = handleUndo;
  }, [handleUndo]);

  const totalCols = layout?.cols || 8;
  const aislesCount = totalCols === 6 ? 3 : 4;
  const aisles = useMemo(
    () => buildAisleDefinitions(aislesCount, isRotationEnabled, activeWeekMode),
    [aislesCount, isRotationEnabled, activeWeekMode]
  );
  const totalRows = layout?.rows || 6;

  return {
    schoolYearStartDate,
    isStartDateModalOpen,
    setIsStartDateModalOpen,
    schoolWeekInfo,
    layout,
    assignments,
    isRotationEnabled,
    activeWeekMode,
    setActiveWeekMode,
    isSavingWeek,
    isLoading,
    isMedicalMode,
    setIsMedicalMode,
    epidemicAlert,
    isClusterModalOpen,
    setIsClusterModalOpen,
    isMedicalReportOpen,
    setIsMedicalReportOpen,
    selectedStudent,
    setSelectedStudent,
    selectedSourceSeat,
    setSelectedSourceSeat,
    draggedSeat,
    dragOverPos,
    toastMessage: null as string | null,
    setToastMessage,
    displayedAssignments,
    medicalAnalysis,
    sickReasonMap,
    assignmentGrid,
    clusterDeskKeys,
    aisles,
    totalRows,
    totalCols,
    allClassStudents,
    handleSeatClick,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleToggleRotation,
    handleSaveStartDate,
    handleResetLayout,
    handleClearLayout,
    handleSaveCurrentWeekAsBase,
    canUndo: !!undoSnapshot,
    undoActionDescription,
    handleUndo,
    unassignedStudents,
    emptySeatCount,
    selectedBenchStudent,
    setSelectedBenchStudent,
    draggedBenchStudent,
    setDraggedBenchStudent,
    handleAssignBenchStudent,
    handleVacateSeat,
    handleAutoSeatRemaining,
    handleDropOnBench,
    presets,
    isPresetsModalOpen,
    setIsPresetsModalOpen,
    handleSaveCurrentAsPreset,
    handleApplyPreset,
    handleDeletePreset,
    handleUpdatePreset,
    isLayoutConfigModalOpen,
    setIsLayoutConfigModalOpen,
    handleUpdateLayoutDimensions,
    assignments2D,
    assignments3D,
    assignmentGrid2D,
    handleSync3DFrom2D,
    handleSync2DFrom3D,
  };
};

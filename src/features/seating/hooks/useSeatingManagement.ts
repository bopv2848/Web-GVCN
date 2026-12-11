import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { seatingService } from '../services/seatingService';
import { studentService } from '../../students/services/studentService';
import { attendanceService } from '../../attendance/services/attendanceService';
import { confirmDialog, showToast, inferToastVariant } from '../../../services/feedbackService';
import {
  buildAisleDefinitions,
  normalizeAssignmentsWithStudents,
  readCachedAssignments,
  writeCachedAssignments,
  persistModeAssignments,
} from '../utils/seatingLayoutHelpers';
import { useSeatingPresets } from './useSeatingPresets';
import { useSeatingBench } from './useSeatingBench';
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

      const studentMap = new Map<string, Student>(students.map((s) => [s.id, s]));

      // Tải sơ đồ 2D
      let assigns2D = await seatingService.getSeatAssignmentsWithStudents(currentLayout.id, classId);
      if (!assigns2D || assigns2D.length === 0 || !assigns2D.some((a) => !!a.student)) {
        const cached2D = readCachedAssignments(`seating_assignments_${classId}`);
        if (cached2D) assigns2D = cached2D;
      }
      assigns2D = normalizeAssignmentsWithStudents(assigns2D, studentMap);
      if (assigns2D.length === 0 || !assigns2D.some((a) => !!a.student)) {
        assigns2D = await seatingService.seedDefaultAssignments(currentLayout.id, students);
      }
      setAssignments2D(assigns2D);
      writeCachedAssignments(`seating_assignments_${classId}`, assigns2D);

      // Tải sơ đồ 3D độc lập (Ưu tiên Cloud, dự phòng LocalStorage)
      let assigns3D = await seatingService.getSeatAssignments3DWithStudents(
        currentLayout.id,
        classId
      );
      if (!assigns3D || assigns3D.length === 0 || !assigns3D.some((a) => !!a.student)) {
        const cached3D = readCachedAssignments(`seating_assignments_3d_${classId}`, studentMap);
        if (cached3D) assigns3D = cached3D;
      }
      assigns3D = normalizeAssignmentsWithStudents(assigns3D, studentMap);
      if ((assigns3D.length === 0 || !assigns3D.some((a) => !!a.student)) && assigns2D.length > 0) {
        assigns3D = assigns2D.map((a) => ({
          ...a,
          id: a.id.includes('_3d') ? a.id : `${a.id}_3d`,
        }));
        seatingService.saveAllAssignments3D(currentLayout.id, assigns3D).catch(() => {});
      }
      setAssignments3D(assigns3D);
      writeCachedAssignments(`seating_assignments_3d_${classId}`, assigns3D);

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

  const handleResetLayout = async () => {
    if (!layout) return;
    const students = await studentService.getStudents(classId);
    const confirmMsg =
      students.length === 0
        ? `Lớp hiện chưa có học sinh. Thầy có chắc chắn muốn làm mới toàn bộ lưới sơ đồ bàn học trống [Sơ đồ ${viewMode.toUpperCase()}]?`
        : `Thầy có chắc chắn muốn sắp xếp lại chỗ ngồi ${students.length} học sinh theo 4 Tổ cho [Sơ đồ ${viewMode.toUpperCase()}]?`;
    if (!(await confirmDialog(confirmMsg))) return;

    setIsLoading(true);
    try {
      const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
      if (currentAssigns.length > 0) {
        pushUndoSnapshot([...currentAssigns], `[${viewMode.toUpperCase()}] sắp xếp lại 4 Tổ`);
      }

      if (students.length === 0) {
        if (viewMode === '3d') {
          setAssignments3D([]);
          await persistModeAssignments({
            classId,
            layoutId: layout.id,
            viewMode: '3d',
            assignments: [],
            contextLabel: 'làm trống 3D',
          });
        } else {
          await seatingService.clearClassAssignments(classId, layout.id);
          setAssignments2D([]);
          localStorage.removeItem(`seating_assignments_${classId}`);
        }
        setActiveWeekMode('odd');
        notifyToast(`✅ [Sơ đồ ${viewMode.toUpperCase()}] Đã làm mới lưới sơ đồ bàn học trống!`);
        return;
      }

      const defaultAssigns = await seatingService.seedDefaultAssignments(layout.id, students);
      if (viewMode === '3d') {
        const assigns3D = defaultAssigns.map((a) => ({
          ...a,
          id: a.id.includes('_3d') ? a.id : `${a.id}_3d`,
        }));
        setAssignments3D(assigns3D);
        await persistModeAssignments({
          classId,
          layoutId: layout.id,
          viewMode: '3d',
          assignments: assigns3D,
          contextLabel: 'đặt lại sơ đồ 3D',
        });
      } else {
        setAssignments2D(defaultAssigns);
        writeCachedAssignments(`seating_assignments_${classId}`, defaultAssigns);
      }

      setActiveWeekMode('odd');
      const otherTag = viewMode === '3d' ? '2D' : '3D';
      notifyToast(
        `✅ [Sơ đồ ${viewMode.toUpperCase()}] Đã sắp xếp lại ${students.length} học sinh theo 4 Tổ! (Sơ đồ ${otherTag} được giữ nguyên)`,
        4500,
        true
      );
    } catch (err) {
      console.error('Lỗi sắp xếp lại chỗ ngồi:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearLayout = async () => {
    if (!layout) return;
    const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
    if (currentAssigns.length === 0) {
      notifyToast(`ℹ️ Sơ đồ bàn học [${viewMode.toUpperCase()}] hiện đã ở trạng thái trống!`);
      return;
    }

    const confirmed = await confirmDialog(
      `Thầy có chắc chắn muốn làm trống toàn bộ Sơ đồ ${viewMode.toUpperCase()}? Tất cả các bàn sẽ trở thành ghế trống (Sơ đồ ${viewMode === '3d' ? '2D' : '3D'} và danh sách học sinh vẫn được bảo toàn nguyên vẹn).`
    );
    if (!confirmed) return;

    setIsLoading(true);
    try {
      pushUndoSnapshot([...currentAssigns], `[${viewMode.toUpperCase()}] làm trống sơ đồ`);
      if (viewMode === '3d') {
        setAssignments3D([]);
        await persistModeAssignments({
          classId,
          layoutId: layout.id,
          viewMode: '3d',
          assignments: [],
          contextLabel: 'làm trống 3D',
        });
      } else {
        await seatingService.clearClassAssignments(classId, layout.id);
        setAssignments2D([]);
        localStorage.removeItem(`seating_assignments_${classId}`);
      }
      setActiveWeekMode('odd');
      notifyToast(`🧹 Đã làm trống sơ đồ [${viewMode.toUpperCase()}]!`, 4500, true);
    } catch (err) {
      console.error('Lỗi khi làm trống sơ đồ:', err);
      notifyToast('❌ Không thể làm trống sơ đồ. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  };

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

  const handleSaveCurrentWeekAsBase = async () => {
    if (!layout) return;
    const confirmed = await confirmDialog({
      title: 'Lưu sơ đồ chính thức',
      message: `Thầy có chắc chắn muốn lưu sơ đồ dãy bàn Tuần Chẵn làm vị trí chính thức cho [Sơ đồ ${viewMode.toUpperCase()}]?`,
      confirmLabel: 'Lưu làm chính thức',
      variant: 'default',
    });
    if (!confirmed) return;

    setIsSavingWeek(true);
    try {
      if (viewMode === '3d') setAssignments3D(displayedAssignments);
      else setAssignments2D(displayedAssignments);

      await persistModeAssignments({
        classId,
        layoutId: layout.id,
        viewMode,
        assignments: displayedAssignments,
        contextLabel: 'lưu sơ đồ tuần mới',
      });

      setActiveWeekMode('odd');
      notifyToast(
        `✅ Đã lưu sơ đồ Tuần Chẵn làm vị trí chính thức cho [Sơ đồ ${viewMode.toUpperCase()}]!`
      );
    } catch (err) {
      console.error('Lỗi lưu sơ đồ tuần mới:', err);
      notifyToast('❌ Không thể lưu sơ đồ. Vui lòng thử lại!');
    } finally {
      setIsSavingWeek(false);
    }
  };

  const handleUpdateLayoutDimensions = async (newRows: number, newCols: number) => {
    if (!layout) return;
    setIsLoading(true);
    try {
      const updated = await seatingService.updateClassLayout(layout.id, classId, newRows, newCols);
      setLayout(updated);

      const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
      pushUndoSnapshot([...currentAssigns], `cấu hình phòng học ${newCols / 2} Dãy • ${newRows} Bàn`);

      const validAssigns2D = assignments2D.filter((a) => a.rowIndex < newRows && a.colIndex < newCols);
      const validAssigns3D = assignments3D.filter((a) => a.rowIndex < newRows && a.colIndex < newCols);
      setAssignments2D(validAssigns2D);
      setAssignments3D(validAssigns3D);

      await Promise.all([
        persistModeAssignments({
          classId,
          layoutId: updated.id,
          viewMode: '2d',
          assignments: validAssigns2D,
          contextLabel: 'cập nhật kích thước 2D',
        }),
        persistModeAssignments({
          classId,
          layoutId: updated.id,
          viewMode: '3d',
          assignments: validAssigns3D,
          contextLabel: 'cập nhật kích thước 3D',
        }),
      ]);

      notifyToast(
        `✅ Đã lưu cấu hình phòng học: ${newCols / 2} Dãy • ${newRows} Bàn (${newCols * newRows} chỗ ngồi)!`
      );
    } catch (err) {
      console.error('Lỗi khi cập nhật kích thước phòng học:', err);
      notifyToast('❌ Không thể cập nhật phòng học. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSync3DFrom2D = async () => {
    if (!layout) return;
    const copy = assignments2D.map((a) => ({
      ...a,
      id: a.id.includes('_3d') ? a.id : `${a.id}_3d`,
    }));
    pushUndoSnapshot([...assignments3D], 'đồng bộ 3D từ 2D');
    setAssignments3D(copy);
    await persistModeAssignments({
      classId,
      layoutId: layout.id,
      viewMode: '3d',
      assignments: copy,
      contextLabel: 'đồng bộ 3D từ 2D',
    });
    notifyToast(
      '📋 Đã sao chép vị trí học sinh từ Sơ đồ 2D sang Sơ đồ 3D (Đã đồng bộ lên Cloud)!',
      4000,
      true
    );
  };

  const handleSync2DFrom3D = async () => {
    if (!layout) return;
    const copy = assignments3D.map((a) => ({
      ...a,
      id: a.id.replace('_3d', ''),
    }));
    pushUndoSnapshot([...assignments2D], 'đồng bộ 2D từ 3D');
    setAssignments2D(copy);
    await persistModeAssignments({
      classId,
      layoutId: layout.id,
      viewMode: '2d',
      assignments: copy,
      contextLabel: 'đồng bộ 2D từ 3D',
    });
    notifyToast('📋 Đã sao chép vị trí học sinh từ Sơ đồ 3D sang Sơ đồ 2D!', 4000, true);
  };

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

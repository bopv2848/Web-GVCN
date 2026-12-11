import { useState, useMemo } from 'react';
import { persistModeAssignments } from '../utils/seatingLayoutHelpers';
import type { SeatLayout, SeatAssignmentWithStudent } from '../../../types/seating';
import type { Student } from '../../../types/student';
import type { SourceSeatInfo } from './useSeatingManagement';

interface UseSeatingBenchParams {
  classId: string;
  viewMode: '2d' | '3d';
  layout: SeatLayout | null;
  assignments: SeatAssignmentWithStudent[];
  assignments2D: SeatAssignmentWithStudent[];
  assignments3D: SeatAssignmentWithStudent[];
  allClassStudents: Student[];
  draggedSeat: SourceSeatInfo | null;
  setDraggedSeat: (seat: SourceSeatInfo | null) => void;
  setAssignments2D: (val: SeatAssignmentWithStudent[]) => void;
  setAssignments3D: (val: SeatAssignmentWithStudent[]) => void;
  pushUndoSnapshot: (snapshot: SeatAssignmentWithStudent[], description: string) => void;
  notifyToast: (msg: string, duration?: number, withUndo?: boolean) => void;
}

export const useSeatingBench = ({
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
}: UseSeatingBenchParams) => {
  const [selectedBenchStudent, setSelectedBenchStudent] = useState<Student | null>(null);
  const [draggedBenchStudent, setDraggedBenchStudent] = useState<Student | null>(null);

  const unassignedStudents = useMemo(() => {
    const seatedStudentIds = new Set(assignments.map((a) => a.studentId));
    return allClassStudents.filter((s) => !seatedStudentIds.has(s.id));
  }, [allClassStudents, assignments]);

  const emptySeatCount = useMemo(() => {
    const totalDesks = (layout?.rows || 6) * (layout?.cols || 8);
    return Math.max(0, totalDesks - assignments.length);
  }, [layout?.rows, layout?.cols, assignments.length]);

  const handleAssignBenchStudent = async (student: Student, targetRow: number, targetCol: number) => {
    if (!layout) return;

    const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
    pushUndoSnapshot(
      [...currentAssigns],
      `[${viewMode.toUpperCase()}] xếp em ${student.fullName} vào Bàn ${targetRow + 1}`
    );

    const existingAtTarget = currentAssigns.find(
      (a) => a.rowIndex === targetRow && a.colIndex === targetCol
    );
    const newAssignment: SeatAssignmentWithStudent = {
      id: existingAtTarget
        ? existingAtTarget.id
        : `asg-${viewMode}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      layoutId: layout.id,
      studentId: student.id,
      rowIndex: targetRow,
      colIndex: targetCol,
      isHidden: false,
      student,
      createdAt: new Date().toISOString(),
    };

    const nextAssignments = [
      ...currentAssigns.filter((a) => !(a.rowIndex === targetRow && a.colIndex === targetCol)),
      newAssignment,
    ];

    if (viewMode === '3d') setAssignments3D(nextAssignments);
    else setAssignments2D(nextAssignments);

    await persistModeAssignments({
      classId,
      layoutId: layout.id,
      viewMode,
      assignments: nextAssignments,
      contextLabel: 'xếp chỗ từ ghế chờ',
    });

    setSelectedBenchStudent(null);
    setDraggedBenchStudent(null);
    notifyToast(
      `✅ Đã xếp em ${student.fullName} vào Bàn ${targetRow + 1} (Cột ${targetCol + 1}) [${viewMode.toUpperCase()}]!`,
      4000,
      true
    );
  };

  const handleVacateSeat = async (assignment: SeatAssignmentWithStudent) => {
    if (!layout) return;
    const studentName = assignment.student?.fullName || 'Học sinh';
    const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;

    pushUndoSnapshot([...currentAssigns], `[${viewMode.toUpperCase()}] gỡ em ${studentName} về ghế chờ`);
    const nextAssignments = currentAssigns.filter((a) => a.id !== assignment.id);

    if (viewMode === '3d') setAssignments3D(nextAssignments);
    else setAssignments2D(nextAssignments);

    await persistModeAssignments({
      classId,
      layoutId: layout.id,
      viewMode,
      assignments: nextAssignments,
      contextLabel: 'gỡ chỗ ngồi',
    });

    notifyToast(
      `↩️ Đã chuyển em ${studentName} về danh sách chờ xếp chỗ [${viewMode.toUpperCase()}]!`,
      4000,
      true
    );
  };

  const handleAutoSeatRemaining = async () => {
    if (!layout || unassignedStudents.length === 0) return;

    const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
    const occupiedKeys = new Set(currentAssigns.map((a) => `${a.rowIndex}_${a.colIndex}`));
    const emptySpots: Array<{ r: number; c: number }> = [];

    for (let r = 0; r < (layout.rows || 6); r++) {
      for (let c = 0; c < (layout.cols || 8); c++) {
        if (!occupiedKeys.has(`${r}_${c}`)) emptySpots.push({ r, c });
      }
    }

    if (emptySpots.length === 0) {
      notifyToast('⚠️ Lớp học đã kín chỗ, không còn ô bàn trống nào!');
      return;
    }

    pushUndoSnapshot([...currentAssigns], `[${viewMode.toUpperCase()}] điền nhanh vào ghế trống`);
    const toSeatCount = Math.min(unassignedStudents.length, emptySpots.length);
    const newAssignedList: SeatAssignmentWithStudent[] = Array.from({ length: toSeatCount }, (_, i) => ({
      id: `asg-${viewMode}-fill-${Date.now()}-${i}-${unassignedStudents[i].id}`,
      layoutId: layout.id,
      studentId: unassignedStudents[i].id,
      rowIndex: emptySpots[i].r,
      colIndex: emptySpots[i].c,
      isHidden: false,
      student: unassignedStudents[i],
      createdAt: new Date().toISOString(),
    }));

    const nextAssignments = [...currentAssigns, ...newAssignedList];
    if (viewMode === '3d') setAssignments3D(nextAssignments);
    else setAssignments2D(nextAssignments);

    await persistModeAssignments({
      classId,
      layoutId: layout.id,
      viewMode,
      assignments: nextAssignments,
      contextLabel: 'điền nhanh chỗ ngồi',
    });

    notifyToast(
      `⚡ Đã tự động xếp ${toSeatCount} học sinh vào các ô bàn trống [${viewMode.toUpperCase()}]!`,
      4000,
      true
    );
  };

  const handleDropOnBench = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedSeat) {
      void handleVacateSeat(draggedSeat.assignment);
      setDraggedSeat(null);
    }
  };

  return {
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
  };
};

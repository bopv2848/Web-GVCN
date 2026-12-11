import { seatingService } from '../services/seatingService';
import type { SeatAssignmentWithStudent } from '../../../types/seating';
import type { Student } from '../../../types/student';

export interface AisleDefinition {
  name: string;
  pairIndex: number;
  cols: [number, number];
  subTitle: string;
}

export function buildAisleDefinitions(
  aislesCount: number,
  isRotationEnabled: boolean,
  activeWeekMode: 'odd' | 'even'
): AisleDefinition[] {
  if (aislesCount === 3) {
    if (isRotationEnabled && activeWeekMode === 'even') {
      return [
        { name: 'TỔ 3', pairIndex: 0, cols: [0, 1], subTitle: '(Cửa sổ)' },
        { name: 'TỔ 1', pairIndex: 1, cols: [2, 3], subTitle: '(Giữa)' },
        { name: 'TỔ 2', pairIndex: 2, cols: [4, 5], subTitle: '(Hành lang)' },
      ];
    }
    return [
      { name: 'TỔ 1', pairIndex: 0, cols: [0, 1], subTitle: '(Cửa sổ)' },
      { name: 'TỔ 2', pairIndex: 1, cols: [2, 3], subTitle: '(Giữa)' },
      { name: 'TỔ 3', pairIndex: 2, cols: [4, 5], subTitle: '(Hành lang)' },
    ];
  }

  if (isRotationEnabled && activeWeekMode === 'even') {
    return [
      { name: 'TỔ 3', pairIndex: 0, cols: [0, 1], subTitle: '(Cửa sổ)' },
      { name: 'TỔ 4', pairIndex: 1, cols: [2, 3], subTitle: '(Giữa trái)' },
      { name: 'TỔ 1', pairIndex: 2, cols: [4, 5], subTitle: '(Giữa phải)' },
      { name: 'TỔ 2', pairIndex: 3, cols: [6, 7], subTitle: '(Hành lang)' },
    ];
  }
  return [
    { name: 'TỔ 4', pairIndex: 0, cols: [0, 1], subTitle: '(Cửa sổ)' },
    { name: 'TỔ 3', pairIndex: 1, cols: [2, 3], subTitle: '(Giữa trái)' },
    { name: 'TỔ 2', pairIndex: 2, cols: [4, 5], subTitle: '(Giữa phải)' },
    { name: 'TỔ 1', pairIndex: 3, cols: [6, 7], subTitle: '(Hành lang)' },
  ];
}

export function normalizeAssignmentsWithStudents(
  assignments: SeatAssignmentWithStudent[] | null | undefined,
  studentMap: Map<string, Student>
): SeatAssignmentWithStudent[] {
  return (assignments || [])
    .filter((a) => studentMap.has(a.studentId))
    .map((a) => ({
      ...a,
      student: studentMap.get(a.studentId) || a.student,
    }));
}

export function readCachedAssignments(
  storageKey: string,
  studentMap?: Map<string, Student>
): SeatAssignmentWithStudent[] | null {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return null;
  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    if (studentMap) {
      return normalizeAssignmentsWithStudents(parsed as SeatAssignmentWithStudent[], studentMap);
    }
    return (parsed as SeatAssignmentWithStudent[]).some((a) => !!a.student)
      ? (parsed as SeatAssignmentWithStudent[])
      : null;
  } catch {
    return null;
  }
}

export function writeCachedAssignments(
  storageKey: string,
  assignments: SeatAssignmentWithStudent[]
): void {
  if (assignments.length > 0) {
    localStorage.setItem(storageKey, JSON.stringify(assignments));
  } else {
    localStorage.removeItem(storageKey);
  }
}

export async function persistModeAssignments(params: {
  classId: string;
  layoutId: string;
  viewMode: '2d' | '3d';
  assignments: SeatAssignmentWithStudent[];
  contextLabel: string;
}): Promise<void> {
  const { classId, layoutId, viewMode, assignments, contextLabel } = params;
  const storageKey =
    viewMode === '3d' ? `seating_assignments_3d_${classId}` : `seating_assignments_${classId}`;

  writeCachedAssignments(storageKey, assignments);

  try {
    if (viewMode === '3d') {
      await seatingService.saveAllAssignments3D(layoutId, assignments);
    } else {
      await seatingService.saveAllAssignments(layoutId, assignments);
    }
  } catch (err) {
    console.warn(`Lỗi lưu ${contextLabel} [${viewMode.toUpperCase()}]:`, err);
  }
}

export async function loadInitial2DAnd3DAssignments(params: {
  classId: string;
  layoutId: string;
  students: Student[];
}): Promise<{
  assignments2D: SeatAssignmentWithStudent[];
  assignments3D: SeatAssignmentWithStudent[];
}> {
  const { classId, layoutId, students } = params;
  const studentMap = new Map<string, Student>(students.map((s) => [s.id, s]));

  // Tải sơ đồ 2D (Ưu tiên Cloud, dự phòng LocalStorage, sau cùng tự gieo mặc định)
  let assigns2D = await seatingService.getSeatAssignmentsWithStudents(layoutId, classId);
  if (!assigns2D || assigns2D.length === 0 || !assigns2D.some((a) => !!a.student)) {
    const cached2D = readCachedAssignments(`seating_assignments_${classId}`);
    if (cached2D) assigns2D = cached2D;
  }
  assigns2D = normalizeAssignmentsWithStudents(assigns2D, studentMap);
  if (assigns2D.length === 0 || !assigns2D.some((a) => !!a.student)) {
    assigns2D = await seatingService.seedDefaultAssignments(layoutId, students);
  }
  writeCachedAssignments(`seating_assignments_${classId}`, assigns2D);

  // Tải sơ đồ 3D độc lập (Ưu tiên Cloud, dự phòng LocalStorage, khởi tạo bản sao từ 2D nếu trống)
  let assigns3D = await seatingService.getSeatAssignments3DWithStudents(layoutId, classId);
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
    seatingService.saveAllAssignments3D(layoutId, assigns3D).catch(() => {});
  }
  writeCachedAssignments(`seating_assignments_3d_${classId}`, assigns3D);

  return { assignments2D: assigns2D, assignments3D: assigns3D };
}

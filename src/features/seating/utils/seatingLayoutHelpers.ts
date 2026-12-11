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

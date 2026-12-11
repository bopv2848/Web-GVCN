import { supabase } from '../../../services/supabaseClient';
import type { Student, Group } from '../../../types/student';
import type { StudentFormData } from '../schemas/studentSchema';
import { sortVietnameseList } from '../../../utils/vietnameseNameSort';
import { sandboxService } from '../../sandbox/services/sandboxService';
import type { UserRole } from '../../../types/auth';
import type {
  BatchImportStudentItem,
  ImportResult,
  ReorderPreviewItem,
} from './studentService';

export interface StudentBatchGateway {
  deleteAllStudents: (
    classId: string,
    roleContext?: { role?: UserRole; membershipRole?: UserRole } | UserRole
  ) => Promise<{ count: number }>;
  getGroups: (classId: string) => Promise<Group[]>;
  getStudents: (classId: string) => Promise<Student[]>;
  updateStudent: (studentId: string, data: Partial<StudentFormData>) => Promise<Student>;
  createStudent: (classId: string, data: StudentFormData) => Promise<Student>;
}

/**
 * Nhập hàng loạt danh sách học sinh từ Excel / CSV với chiến lược xử lý trùng lặp
 */
export async function batchImportStudents(
  gateway: StudentBatchGateway,
  classId: string,
  items: BatchImportStudentItem[],
  strategy: 'skip' | 'update' = 'skip',
  clearExistingBeforeImport = false,
  roleContext?: { role?: UserRole; membershipRole?: UserRole } | UserRole
): Promise<ImportResult> {
  if (clearExistingBeforeImport) {
    await gateway.deleteAllStudents(classId, roleContext);
  }

  try {
    localStorage.removeItem(`gvcn_class_cleared_${classId}`);
  } catch {
    // ignore
  }

  const result: ImportResult = {
    total: items.length,
    inserted: 0,
    updated: 0,
    skipped: 0,
    errors: [],
  };

  const existingGroups = await gateway.getGroups(classId);
  const groupMap = new Map<string, string>();
  existingGroups.forEach((g) => groupMap.set(g.name.toLowerCase().trim(), g.id));

  const currentStudents = await gateway.getStudents(classId);
  const studentMap = new Map<string, Student>();
  currentStudents.forEach((s) => studentMap.set(s.fullName.toLowerCase().trim(), s));

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const rowNum = i + 1;

    try {
      if (!item.fullName || item.fullName.trim().length < 2) {
        result.errors.push({ row: rowNum, reason: 'Tên học sinh không hợp lệ' });
        continue;
      }

      const normalizedName = item.fullName.toLowerCase().trim();
      const existing = studentMap.get(normalizedName);

      let targetGroupId: string | null = null;
      if (item.groupName) {
        targetGroupId = groupMap.get(item.groupName.toLowerCase().trim()) || null;
      }

      const payload: StudentFormData = {
        fullName: item.fullName,
        gender: item.gender,
        birthDate: item.birthDate,
        groupId: targetGroupId,
        classRole: item.classRole || 'Thành viên',
        boardingType:
          (item.boardingType as 'Bán trú' | 'Ngoại trú' | 'Nội trú') || 'Ngoại trú',
        goals: item.goals || '',
        talents: item.talents || '',
      };

      if (existing) {
        if (strategy === 'skip') {
          result.skipped++;
          continue;
        }
        await gateway.updateStudent(existing.id, payload);
        result.updated++;
      } else {
        await gateway.createStudent(classId, payload);
        result.inserted++;
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      result.errors.push({ row: rowNum, reason: error.message || 'Lỗi cơ sở dữ liệu' });
    }
  }

  return result;
}

/**
 * Tạo bản xem trước việc đánh lại STT và chuẩn hóa mã học sinh theo bảng chữ cái tiếng Việt
 */
export function previewReorderStudents(
  students: Student[],
  className?: string
): ReorderPreviewItem[] {
  if (!students || students.length === 0) return [];

  const oldIndexMap = new Map<string, number>();
  students.forEach((s, idx) => {
    oldIndexMap.set(s.id, idx + 1);
  });

  const sorted = sortVietnameseList(students, (s) => s.fullName);

  const rawClass = (className || '6A6').trim();
  let cleanClassName = rawClass
    .replace(/^(?:l[ớo]p|class)\s*/i, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  if (!cleanClassName) {
    cleanClassName = '6A6';
  }

  return sorted.map((student, newIdx) => {
    const newIndex = newIdx + 1;
    const oldIndex = oldIndexMap.get(student.id) || newIndex;
    const oldCode = student.code || '';
    const newCode = `${cleanClassName}${String(newIndex).padStart(2, '0')}`;
    const hasChanged = oldIndex !== newIndex || oldCode !== newCode;

    return {
      id: student.id,
      fullName: student.fullName,
      groupName: student.groupName,
      oldCode,
      newCode,
      oldIndex,
      newIndex,
      hasChanged,
    };
  });
}

/**
 * Áp dụng đánh lại STT và cập nhật mã học sinh vào cơ sở dữ liệu
 */
export async function applyReorderStudents(
  classId: string,
  previewItems: ReorderPreviewItem[]
): Promise<{ count: number }> {
  const changedItems = previewItems.filter((i) => i.hasChanged);

  if (sandboxService.isSandboxActive()) {
    changedItems.forEach((item) => {
      sandboxService.updateStudent(item.id, { code: item.newCode });
    });
    return { count: changedItems.length };
  }

  if (changedItems.length > 0) {
    const updatePromises = changedItems.map((item) =>
      supabase
        .from('students')
        .update({
          code: item.newCode,
          updated_at: new Date().toISOString(),
        })
        .eq('id', item.id)
    );

    const results = await Promise.all(updatePromises);
    const errors = results.filter((r) => r.error);
    if (errors.length > 0) {
      console.warn(`Lỗi khi cập nhật ${errors.length} mã học sinh:`, errors[0].error);
    }
  }

  try {
    localStorage.removeItem(`gvcn_students_${classId}`);
  } catch {
    // Bỏ qua lỗi truy cập LocalStorage
  }

  return { count: changedItems.length };
}

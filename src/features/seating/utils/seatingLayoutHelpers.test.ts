import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  buildAisleDefinitions,
  normalizeAssignmentsWithStudents,
  readCachedAssignments,
  writeCachedAssignments,
  persistModeAssignments,
} from './seatingLayoutHelpers';
import { seatingService } from '../services/seatingService';
import type { SeatAssignmentWithStudent } from '../../../types/seating';
import type { Student } from '../../../types/student';

vi.mock('../services/seatingService', () => ({
  seatingService: {
    saveAllAssignments: vi.fn().mockResolvedValue(true),
    saveAllAssignments3D: vi.fn().mockResolvedValue(true),
  },
}));

const createStudent = (id: string, fullName: string): Student => ({
  id,
  classId: 'class-6a6',
  fullName,
  gender: 'Nam',
  classRole: 'Thành viên',
  points: 10,
  stars: 1,
  groupName: 'Tổ 1',
  groupColorClass: 'text-sky-600',
});

const createAssignment = (id: string, student: Student, row = 0, col = 0): SeatAssignmentWithStudent => ({
  id,
  layoutId: 'layout-1',
  studentId: student.id,
  rowIndex: row,
  colIndex: col,
  isHidden: false,
  student,
});

describe('seatingLayoutHelpers', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('buildAisleDefinitions', () => {
    it('trả về 4 dãy mặc định (TỔ 4 -> TỔ 1) khi ở chế độ cố định hoặc tuần lẻ', () => {
      const aisles = buildAisleDefinitions(4, false, 'odd');
      expect(aisles.map((a) => a.name)).toEqual(['TỔ 4', 'TỔ 3', 'TỔ 2', 'TỔ 1']);
      expect(aisles.map((a) => a.cols)).toEqual([
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
      ]);
    });

    it('đảo thứ tự 4 dãy khi bật xoay vòng và ở tuần chẵn', () => {
      const aisles = buildAisleDefinitions(4, true, 'even');
      expect(aisles.map((a) => a.name)).toEqual(['TỔ 3', 'TỔ 4', 'TỔ 1', 'TỔ 2']);
    });

    it('hỗ trợ cấu hình 3 dãy ở cả tuần lẻ và tuần chẵn', () => {
      const oddAisles = buildAisleDefinitions(3, true, 'odd');
      const evenAisles = buildAisleDefinitions(3, true, 'even');

      expect(oddAisles.map((a) => a.name)).toEqual(['TỔ 1', 'TỔ 2', 'TỔ 3']);
      expect(evenAisles.map((a) => a.name)).toEqual(['TỔ 3', 'TỔ 1', 'TỔ 2']);
    });
  });

  describe('normalizeAssignmentsWithStudents', () => {
    it('lọc bỏ học sinh đã bị xóa và cập nhật thông tin học sinh mới nhất từ studentMap', () => {
      const staleStudent = createStudent('st-1', 'Tên Cũ');
      const freshStudent = createStudent('st-1', 'Nguyễn Văn An');
      const removedStudent = createStudent('st-removed', 'Đã Chuyển Trường');
      const studentMap = new Map<string, Student>([['st-1', freshStudent]]);

      const result = normalizeAssignmentsWithStudents(
        [createAssignment('a1', staleStudent, 0, 0), createAssignment('a2', removedStudent, 0, 1)],
        studentMap
      );

      expect(result).toHaveLength(1);
      expect(result[0].student?.fullName).toBe('Nguyễn Văn An');
    });
  });

  describe('readCachedAssignments & writeCachedAssignments', () => {
    it('lưu, đọc và xóa cache LocalStorage an toàn (kể cả khi JSON lỗi)', () => {
      const s1 = createStudent('st-1', 'Lê Ngọc Anh');
      const list = [createAssignment('a1', s1, 1, 2)];

      writeCachedAssignments('test_cache_key', list);
      expect(readCachedAssignments('test_cache_key')).toHaveLength(1);

      writeCachedAssignments('test_cache_key', []);
      expect(localStorage.getItem('test_cache_key')).toBeNull();
      expect(readCachedAssignments('test_cache_key')).toBeNull();

      localStorage.setItem('test_cache_key', '{broken-json');
      expect(readCachedAssignments('test_cache_key')).toBeNull();
    });
  });

  describe('persistModeAssignments', () => {
    it('lưu đúng kênh 2D và 3D độc lập cả LocalStorage lẫn Supabase Service', async () => {
      const s1 = createStudent('st-1', 'Đỗ Bảo An');
      const assigns2D = [createAssignment('a1', s1, 0, 0)];
      const assigns3D = [createAssignment('a1_3d', s1, 2, 3)];

      await persistModeAssignments({
        classId: 'class-6a6',
        layoutId: 'layout-1',
        viewMode: '2d',
        assignments: assigns2D,
        contextLabel: 'test 2D',
      });

      expect(seatingService.saveAllAssignments).toHaveBeenCalledWith('layout-1', assigns2D);
      expect(seatingService.saveAllAssignments3D).not.toHaveBeenCalled();
      expect(localStorage.getItem('seating_assignments_class-6a6')).toBeTruthy();

      await persistModeAssignments({
        classId: 'class-6a6',
        layoutId: 'layout-1',
        viewMode: '3d',
        assignments: assigns3D,
        contextLabel: 'test 3D',
      });

      expect(seatingService.saveAllAssignments3D).toHaveBeenCalledWith('layout-1', assigns3D);
      expect(localStorage.getItem('seating_assignments_3d_class-6a6')).toBeTruthy();
    });
  });
});

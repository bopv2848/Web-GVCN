import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  getCurrentSchoolWeek,
  rotateColIndex,
  rotateAssignments,
  analyzeInfectionClusters,
} from './seatingRotationAndMedicalService';
import type { SeatAssignmentWithStudent } from '../../../types/seating';
import type { Student } from '../../../types/student';

const makeStudent = (id: string, fullName: string): Student => ({
  id,
  classId: 'class-6a6',
  fullName,
  gender: 'Nam',
  classRole: 'Thành viên',
  points: 0,
  stars: 0,
  groupName: 'Tổ 1',
  groupColorClass: 'text-sky-600',
});

const makeSeat = (
  id: string,
  student: Student,
  rowIndex: number,
  colIndex: number
): SeatAssignmentWithStudent => ({
  id,
  layoutId: 'layout-1',
  studentId: student.id,
  rowIndex,
  colIndex,
  isHidden: false,
  student,
});

describe('seatingRotationAndMedicalService', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('getCurrentSchoolWeek', () => {
    it('tính đúng tuần 1 (odd) và tuần 2 (even) theo ngày bắt đầu năm học tùy chỉnh', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-09-03T10:00:00'));
      expect(getCurrentSchoolWeek('2026-09-01')).toEqual({
        weekNumber: 1,
        mode: 'odd',
        startDate: '2026-09-01',
      });

      vi.setSystemTime(new Date('2026-09-10T10:00:00'));
      expect(getCurrentSchoolWeek('2026-09-01')).toEqual({
        weekNumber: 2,
        mode: 'even',
        startDate: '2026-09-01',
      });
    });

    it('dùng ngày mặc định 2026-09-01 khi truyền chuỗi ngày không hợp lệ', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-09-01T08:00:00'));
      const res = getCurrentSchoolWeek('invalid-date');
      expect(res.startDate).toBe('2026-09-01');
      expect(res.weekNumber).toBe(1);
    });
  });

  describe('rotateColIndex & rotateAssignments', () => {
    it('đổi cặp dãy chính xác cho cấu hình 4 dãy (8 cột): (0,1)<->(2,3) và (4,5)<->(6,7)', () => {
      expect([0, 1, 2, 3, 4, 5, 6, 7].map((c) => rotateColIndex(c, 8))).toEqual([
        2, 3, 0, 1, 6, 7, 4, 5,
      ]);
    });

    it('xoay vòng 3 dãy (6 cột): Dãy 1 -> Dãy 2 -> Dãy 3 -> Dãy 1', () => {
      expect([0, 1, 2, 3, 4, 5].map((c) => rotateColIndex(c, 6))).toEqual([2, 3, 4, 5, 0, 1]);
    });

    it('giữ nguyên dữ liệu học sinh khi xoay toàn bộ mảng assignments', () => {
      const s1 = makeStudent('s1', 'An');
      const rotated = rotateAssignments([makeSeat('a1', s1, 2, 0)], 8);
      expect(rotated[0].rowIndex).toBe(2);
      expect(rotated[0].colIndex).toBe(2);
      expect(rotated[0].student?.fullName).toBe('An');
    });
  });

  describe('analyzeInfectionClusters', () => {
    it('phát hiện cụm lây nhiễm mức high (2 bạn cùng bàn) và đánh dấu nguy cơ bàn trước/sau', () => {
      const sA = makeStudent('a', 'An');
      const sB = makeStudent('b', 'Bình');
      const sFront = makeStudent('front', 'Cường');
      const sBack = makeStudent('back', 'Dung');

      const assignments = [
        makeSeat('1', sFront, 0, 0),
        makeSeat('2', sA, 1, 0),
        makeSeat('3', sB, 1, 1),
        makeSeat('4', sBack, 2, 1),
      ];

      const analysis = analyzeInfectionClusters(assignments, new Set(['a', 'b']));

      expect(analysis.totalSickInSeats).toBe(2);
      expect(analysis.clusters).toHaveLength(1);
      expect(analysis.clusters[0].riskLevel).toBe('high');
      expect(analysis.clusters[0].deskLabel).toBe('Tổ 4 - Bàn 2');
      expect(analysis.atRiskNeighborStudentIds.has('front')).toBe(true);
      expect(analysis.atRiskNeighborStudentIds.has('back')).toBe(true);
    });

    it('phát hiện cụm lây nhiễm mức medium theo hàng dọc (bàn trước - bàn sau cùng cột)', () => {
      const s1 = makeStudent('s1', 'Em 1');
      const s2 = makeStudent('s2', 'Em 2');
      const sPartner = makeStudent('p1', 'Bạn Cùng Bàn');

      const assignments = [
        makeSeat('1', s1, 0, 2),
        makeSeat('2', s2, 1, 2),
        makeSeat('3', sPartner, 0, 3),
      ];

      const analysis = analyzeInfectionClusters(assignments, new Set(['s1', 's2']));

      expect(analysis.clusters).toHaveLength(1);
      expect(analysis.clusters[0].riskLevel).toBe('medium');
      expect(analysis.clusters[0].deskLabel).toContain('Tổ 3');
      expect(analysis.atRiskNeighborStudentIds.has('p1')).toBe(true);
    });
  });
});

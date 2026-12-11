import { describe, it, expect } from 'vitest';
import {
  buildOccupiedSeats,
  buildOccupiedPairs,
  buildOccupiedGroups,
  buildOccupiedBattles,
  filterEligibleSeats,
  filterEligiblePairs,
  filterEligibleGroups,
  filterEligibleBattles,
} from './seatingRandomPickerUtils';
import type { AisleDefinition } from './seatingLayoutHelpers';
import type { SeatAssignmentWithStudent } from '../../../types/seating';
import type { Student } from '../../../types/student';

const makeStudent = (
  id: string,
  fullName: string,
  gender: 'Nam' | 'Nữ',
  groupName: string
): Student => ({
  id,
  classId: 'class-6a6',
  fullName,
  gender,
  groupName,
  classRole: 'Thành viên',
  points: 0,
  stars: 0,
  groupColorClass: 'text-sky-600',
});

const makeAssign = (student: Student, rowIndex: number, colIndex: number): SeatAssignmentWithStudent => ({
  id: `asg-${student.id}`,
  layoutId: 'layout-1',
  studentId: student.id,
  rowIndex,
  colIndex,
  isHidden: false,
  student,
});

describe('seatingRandomPickerUtils', () => {
  const aisles: AisleDefinition[] = [
    { name: 'TỔ 1', pairIndex: 0, cols: [0, 1], subTitle: '(Cửa sổ)' },
    { name: 'TỔ 2', pairIndex: 1, cols: [2, 3], subTitle: '(Giữa)' },
  ];

  const st1 = makeStudent('st-1', 'Đỗ Bảo An', 'Nam', 'Tổ 1');
  const st2 = makeStudent('st-2', 'Lê Ngọc Anh', 'Nữ', 'Tổ 1');
  const st3 = makeStudent('st-3', 'Trần Minh Tâm', 'Nam', 'Tổ 1');
  const st4 = makeStudent('st-4', 'Phạm Thị Dung', 'Nữ', 'Tổ 2');
  const st5 = makeStudent('st-5', 'Nguyễn Lê Đăng', 'Nam', 'Tổ 2');

  const grid = new Map<string, SeatAssignmentWithStudent>([
    ['0_0', makeAssign(st1, 0, 0)],
    ['0_1', makeAssign(st2, 0, 1)],
    ['1_0', makeAssign(st3, 1, 0)],
    ['0_2', makeAssign(st4, 0, 2)],
    ['0_3', makeAssign(st5, 0, 3)],
  ]);

  it('xây dựng chính xác danh sách chỗ đơn, cặp đôi, nhóm 4 và cặp đấu đối kháng 2 dãy', () => {
    const seats = buildOccupiedSeats(aisles, 2, grid);
    expect(seats).toHaveLength(5);

    const pairs = buildOccupiedPairs(aisles, 2, grid);
    expect(pairs).toHaveLength(2);
    expect(pairs[0].aisleName).toBe('TỔ 1');
    expect(pairs[1].aisleName).toBe('TỔ 2');

    const groups = buildOccupiedGroups(aisles, 2, grid);
    expect(groups).toHaveLength(2);
    expect(groups[0].students.map((s) => s.id)).toEqual(['st-1', 'st-2', 'st-3']);
    expect(groups[1].students.map((s) => s.id)).toEqual(['st-4', 'st-5']);

    const battles = buildOccupiedBattles(pairs);
    expect(battles).toHaveLength(1);
    expect(battles[0].teamA.aisleName).toBe('TỔ 1');
    expect(battles[0].teamB.aisleName).toBe('TỔ 2');
  });

  it('lọc đúng chỗ đơn theo Tổ, Giới tính và loại trừ học sinh đã gọi', () => {
    const seats = buildOccupiedSeats(aisles, 2, grid);

    const filtered = filterEligibleSeats(seats, {
      filterGroup: 'Tổ 1',
      filterGender: 'Nam',
      excludeCalled: true,
      calledStudentIds: new Set(['st-1']),
    });

    expect(filtered.map((s) => s.student.id)).toEqual(['st-3']);
  });

  it('chỉ loại trừ cặp đôi, nhóm 4 hoặc trận đối kháng khi TẤT CẢ thành viên đều đã được gọi', () => {
    const pairs = buildOccupiedPairs(aisles, 2, grid);
    const groups = buildOccupiedGroups(aisles, 2, grid);
    const battles = buildOccupiedBattles(pairs);

    // Gọi cả st-1 và st-2 -> cặp đôi bàn 1 Tổ 1 bị loại, còn cặp Tổ 2
    const remainingPairs = filterEligiblePairs(pairs, {
      filterGroup: 'all',
      filterGender: 'all',
      excludeCalled: true,
      calledStudentIds: new Set(['st-1', 'st-2']),
    });
    expect(remainingPairs).toHaveLength(1);
    expect(remainingPairs[0].aisleName).toBe('TỔ 2');

    // Nhóm 4 Tổ 1 vẫn còn st-3 chưa gọi -> vẫn giữ lại cả 2 nhóm
    const remainingGroups = filterEligibleGroups(groups, {
      filterGroup: 'all',
      filterGender: 'all',
      excludeCalled: true,
      calledStudentIds: new Set(['st-1', 'st-2']),
    });
    expect(remainingGroups).toHaveLength(2);

    // Trận đối kháng chỉ bị loại khi CẢ hai phe đều đã gọi hết
    const blockedBattles = filterEligibleBattles(battles, {
      filterGroup: 'all',
      filterGender: 'all',
      excludeCalled: true,
      calledStudentIds: new Set(['st-1', 'st-2', 'st-4', 'st-5']),
    });
    expect(blockedBattles).toHaveLength(0);
  });
});

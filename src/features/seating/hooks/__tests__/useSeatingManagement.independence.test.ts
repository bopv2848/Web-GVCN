import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useSeatingManagement } from '../useSeatingManagement';
import { seatingService } from '../../services/seatingService';
import { studentService } from '../../../students/services/studentService';
import type { Student } from '../../../../types/student';
import type { SeatLayout } from '../../../../types/seating';

vi.mock('../../services/seatingService', () => ({
  seatingService: {
    getCurrentSchoolWeek: vi.fn(() => ({ weekNumber: 2, mode: 'odd' })),
    getOrCreateClassLayout: vi.fn(),
    getSeatAssignmentsWithStudents: vi.fn(),
    getSeatAssignments3DWithStudents: vi.fn().mockResolvedValue([]),
    seedDefaultAssignments: vi.fn(),
    saveAllAssignments: vi.fn().mockResolvedValue(undefined),
    saveAllAssignments3D: vi.fn().mockResolvedValue(undefined),
    swapOrMoveSeats: vi.fn().mockResolvedValue(undefined),
    clearClassAssignments: vi.fn().mockResolvedValue(undefined),
    getClassSeatingConfig: vi.fn().mockResolvedValue({
      rotationEnabled: false,
      schoolYearStartDate: '2026-09-01',
    }),
    analyzeInfectionClusters: vi.fn(() => ({
      clusters: [],
      sickStudentIds: new Set(),
      atRiskNeighborStudentIds: new Set(),
      totalSickInSeats: 0,
      isolationNeeded: false,
    })),
    rotateAssignments: vi.fn((a) => a),
  },
}));

vi.mock('../../../students/services/studentService', () => ({
  studentService: {
    getStudents: vi.fn(),
  },
}));

vi.mock('../../../attendance/services/attendanceService', () => ({
  attendanceService: {
    checkEpidemicAlert: vi.fn().mockResolvedValue({
      sickStudentCount: 0,
      sickStudents: [],
    }),
  },
}));

describe('useSeatingManagement - 2D & 3D Independence Tests', () => {
  const classId = 'test-class-123';
  const mockLayout: SeatLayout = {
    id: 'lay-test',
    classId,
    layoutName: 'Sơ đồ 6 hàng x 8 cột',
    rows: 6,
    cols: 8,
    isCurrent: true,
    createdAt: '2026-09-01',
  };

  const mockStudents: Student[] = [
    { id: 's1', fullName: 'Nguyễn Văn An', gender: 'Nam', groupName: 'Tổ 1' } as Student,
    { id: 's2', fullName: 'Trần Thị Bích', gender: 'Nữ', groupName: 'Tổ 1' } as Student,
    { id: 's3', fullName: 'Lê Hoàng Cường', gender: 'Nam', groupName: 'Tổ 2' } as Student,
  ];

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    vi.mocked(seatingService.getOrCreateClassLayout).mockResolvedValue(mockLayout);
    vi.mocked(studentService.getStudents).mockResolvedValue(mockStudents);
    vi.mocked(seatingService.getSeatAssignmentsWithStudents).mockResolvedValue([
      {
        id: 'asg-1',
        layoutId: mockLayout.id,
        studentId: 's1',
        rowIndex: 0,
        colIndex: 0,
        isHidden: false,
        student: mockStudents[0],
      },
      {
        id: 'asg-2',
        layoutId: mockLayout.id,
        studentId: 's2',
        rowIndex: 0,
        colIndex: 1,
        isHidden: false,
        student: mockStudents[1],
      },
    ]);
  });

  it('khởi tạo sơ đồ 3D độc lập từ bản sao của 2D khi lần đầu truy cập', async () => {
    const { result } = renderHook(() => useSeatingManagement(classId, '3d'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.assignments.length).toBe(2);
    expect(result.current.assignments2D.length).toBe(2);
    expect(result.current.assignments3D.length).toBe(2);
    // ID của bản 3D được gắn hậu tố _3d
    expect(result.current.assignments3D[0].id).toContain('_3d');

    // Kiểm tra đã lưu 2 key tách biệt trong LocalStorage
    expect(localStorage.getItem(`seating_assignments_${classId}`)).toBeTruthy();
    expect(localStorage.getItem(`seating_assignments_3d_${classId}`)).toBeTruthy();
  });

  it('khi đổi chỗ học sinh trong sơ đồ 3D, vị trí trong sơ đồ 2D hoàn toàn không bị ảnh hưởng', async () => {
    const { result, rerender } = renderHook(
      ({ mode }: { mode: '2d' | '3d' }) => useSeatingManagement(classId, mode),
      { initialProps: { mode: '3d' } }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Ban đầu cả 2D và 3D s1 ở ô (0, 0), s2 ở ô (0, 1)
    expect(result.current.assignments[0].rowIndex).toBe(0);
    expect(result.current.assignments[0].colIndex).toBe(0);

    // Thực hiện hoán đổi vị trí trong 3D: Chuyển s1 từ (0, 0) sang ô bàn (2, 4)
    await act(async () => {
      // Giả lập click chọn nguồn s1 (0, 0) trong 3D
      result.current.handleSeatClick(0, 0, result.current.assignments3D[0]);
    });
    await act(async () => {
      result.current.handleSeatClick(2, 4, undefined);
    });

    // Kiểm tra trong 3D: s1 đã dời sang ô (2, 4)
    const movedIn3D = result.current.assignments3D.find((a) => a.studentId === 's1');
    expect(movedIn3D?.rowIndex).toBe(2);
    expect(movedIn3D?.colIndex).toBe(4);

    // KIỂM TRA QUAN TRỌNG: Trong 2D, s1 VẪN Ở NGUYÊN VỊ TRÍ CŨ (0, 0)
    const intactIn2D = result.current.assignments2D.find((a) => a.studentId === 's1');
    expect(intactIn2D?.rowIndex).toBe(0);
    expect(intactIn2D?.colIndex).toBe(0);

    // Chuyển viewMode sang 2D để xác nhận view 2D hiển thị đúng vị trí cũ
    rerender({ mode: '2d' });
    expect(result.current.assignments.find((a) => a.studentId === 's1')?.rowIndex).toBe(0);
    expect(result.current.assignments.find((a) => a.studentId === 's1')?.colIndex).toBe(0);
  });

  it('khi đổi chỗ học sinh trong sơ đồ 2D, vị trí trong sơ đồ 3D hoàn toàn không bị ảnh hưởng', async () => {
    const { result, rerender } = renderHook(
      ({ mode }: { mode: '2d' | '3d' }) => useSeatingManagement(classId, mode),
      { initialProps: { mode: '2d' } }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Thực hiện hoán đổi s1 và s2 trong 2D: s1 (0,0) <-> s2 (0,1)
    await act(async () => {
      result.current.handleSeatClick(0, 0, result.current.assignments2D[0]);
    });
    await act(async () => {
      result.current.handleSeatClick(0, 1, result.current.assignments2D[1]);
    });

    // Trong 2D: s1 giờ ở (0, 1) và s2 ở (0, 0)
    const s1In2D = result.current.assignments2D.find((a) => a.studentId === 's1');
    const s2In2D = result.current.assignments2D.find((a) => a.studentId === 's2');
    expect(s1In2D?.rowIndex).toBe(0);
    expect(s1In2D?.colIndex).toBe(1);
    expect(s2In2D?.rowIndex).toBe(0);
    expect(s2In2D?.colIndex).toBe(0);

    // KIỂM TRA QUAN TRỌNG: Trong 3D, s1 VẪN Ở NGUYÊN (0, 0) và s2 Ở (0, 1)
    const s1In3D = result.current.assignments3D.find((a) => a.studentId === 's1');
    const s2In3D = result.current.assignments3D.find((a) => a.studentId === 's2');
    expect(s1In3D?.rowIndex).toBe(0);
    expect(s1In3D?.colIndex).toBe(0);
    expect(s2In3D?.rowIndex).toBe(0);
    expect(s2In3D?.colIndex).toBe(1);

    // Chuyển viewMode sang 3D để xác nhận
    rerender({ mode: '3d' });
    expect(result.current.assignments.find((a) => a.studentId === 's1')?.colIndex).toBe(0);
  });

  it('sao chép chủ động vị trí 2D sang 3D qua handleSync3DFrom2D', async () => {
    const { result } = renderHook(() => useSeatingManagement(classId, '3d'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Thay đổi vị trí 3D trước
    await act(async () => {
      result.current.handleSeatClick(0, 0, result.current.assignments3D[0]);
    });
    await act(async () => {
      result.current.handleSeatClick(3, 3, undefined);
    });

    expect(result.current.assignments3D.find((a) => a.studentId === 's1')?.rowIndex).toBe(3);

    // Gọi đồng bộ từ 2D sang 3D
    await act(async () => {
      await result.current.handleSync3DFrom2D();
    });

    // Giờ s1 trong 3D đã được đặt lại khớp với 2D (0, 0)
    expect(result.current.assignments3D.find((a) => a.studentId === 's1')?.rowIndex).toBe(0);
    expect(result.current.assignments3D.find((a) => a.studentId === 's1')?.colIndex).toBe(0);
  });
});

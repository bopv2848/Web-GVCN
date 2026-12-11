import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useSeatingManagement } from '../useSeatingManagement';
import { seatingService } from '../../services/seatingService';
import { studentService } from '../../../students/services/studentService';
import type { Student } from '../../../../types/student';
import type { SeatLayout, SeatAssignmentWithStudent } from '../../../../types/seating';

vi.mock('../../services/seatingService', () => ({
  seatingService: {
    getCurrentSchoolWeek: vi.fn(() => ({ weekNumber: 2, mode: 'odd' })),
    getOrCreateClassLayout: vi.fn(),
    getSeatAssignmentsWithStudents: vi.fn(),
    getSeatAssignments3DWithStudents: vi.fn(),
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

describe('useSeatingManagement - 3D Supabase Cloud Sync Tests', () => {
  const classId = 'test-class-cloud-3d';
  const mockLayout: SeatLayout = {
    id: 'lay-cloud-3d',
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
  ];

  const mock2DAssignments: SeatAssignmentWithStudent[] = [
    {
      id: 'asg-2d-1',
      layoutId: mockLayout.id,
      studentId: 's1',
      rowIndex: 0,
      colIndex: 0,
      isHidden: false,
      student: mockStudents[0],
    },
    {
      id: 'asg-2d-2',
      layoutId: mockLayout.id,
      studentId: 's2',
      rowIndex: 0,
      colIndex: 1,
      isHidden: false,
      student: mockStudents[1],
    },
  ];

  const mock3DCloudAssignments: SeatAssignmentWithStudent[] = [
    {
      id: 'asg-3d-cloud-1',
      layoutId: mockLayout.id,
      studentId: 's1',
      rowIndex: 5,
      colIndex: 7, // Trong 3D xếp ở góc khác
      isHidden: false,
      student: mockStudents[0],
    },
    {
      id: 'asg-3d-cloud-2',
      layoutId: mockLayout.id,
      studentId: 's2',
      rowIndex: 5,
      colIndex: 6,
      isHidden: false,
      student: mockStudents[1],
    },
  ];

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    vi.mocked(seatingService.getOrCreateClassLayout).mockResolvedValue(mockLayout);
    vi.mocked(studentService.getStudents).mockResolvedValue(mockStudents);
    vi.mocked(seatingService.getSeatAssignmentsWithStudents).mockResolvedValue(mock2DAssignments);
  });

  it('tải trực tiếp sơ đồ 3D từ Supabase Cloud khi có dữ liệu', async () => {
    vi.mocked(seatingService.getSeatAssignments3DWithStudents).mockResolvedValue(mock3DCloudAssignments);

    const { result } = renderHook(() => useSeatingManagement(classId, '3d'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(seatingService.getSeatAssignments3DWithStudents).toHaveBeenCalledWith(mockLayout.id, classId);
    expect(result.current.assignments3D.length).toBe(2);
    // Vị trí đúng theo dữ liệu Cloud 3D
    const s1In3D = result.current.assignments3D.find((a) => a.studentId === 's1');
    expect(s1In3D?.rowIndex).toBe(5);
    expect(s1In3D?.colIndex).toBe(7);

    // Đồng thời được đồng bộ xuống LocalStorage làm cache offline
    const cached = localStorage.getItem(`seating_assignments_3d_${classId}`);
    expect(cached).toBeTruthy();
    expect((JSON.parse(cached!) as SeatAssignmentWithStudent[]).some((a) => a.rowIndex === 5 && a.colIndex === 7)).toBe(true);
  });

  it('tự động fallback về LocalStorage khi Cloud 3D trống hoặc gặp sự cố', async () => {
    vi.mocked(seatingService.getSeatAssignments3DWithStudents).mockResolvedValue([]);
    // Giả lập LocalStorage có sẵn sơ đồ 3D đã lưu trước đó
    const local3DData: SeatAssignmentWithStudent[] = [
      {
        id: 'asg-3d-local-1',
        layoutId: mockLayout.id,
        studentId: 's1',
        rowIndex: 3,
        colIndex: 3,
        isHidden: false,
        student: mockStudents[0],
      },
    ];
    localStorage.setItem(`seating_assignments_3d_${classId}`, JSON.stringify(local3DData));

    const { result } = renderHook(() => useSeatingManagement(classId, '3d'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.assignments3D.length).toBe(1);
    expect(result.current.assignments3D[0].rowIndex).toBe(3);
    expect(result.current.assignments3D[0].colIndex).toBe(3);
  });

  it('gọi saveAllAssignments3D lên Cloud khi thực hiện đổi chỗ trong Sơ đồ 3D', async () => {
    vi.mocked(seatingService.getSeatAssignments3DWithStudents).mockResolvedValue(mock3DCloudAssignments);

    const { result } = renderHook(() => useSeatingManagement(classId, '3d'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Thực hiện đổi chỗ s1 sang ô (2, 2)
    await act(async () => {
      result.current.handleSeatClick(5, 7, result.current.assignments3D[0]);
    });
    await act(async () => {
      result.current.handleSeatClick(2, 2, undefined);
    });

    // Xác nhận đã gọi lưu lên Supabase Cloud qua saveAllAssignments3D
    expect(seatingService.saveAllAssignments3D).toHaveBeenCalledWith(
      mockLayout.id,
      expect.arrayContaining([
        expect.objectContaining({ studentId: 's1', rowIndex: 2, colIndex: 2 }),
      ])
    );
  });

  it('sao chép 2D sang 3D qua handleSync3DFrom2D sẽ đồng bộ ngay lên Supabase Cloud', async () => {
    vi.mocked(seatingService.getSeatAssignments3DWithStudents).mockResolvedValue(mock3DCloudAssignments);

    const { result } = renderHook(() => useSeatingManagement(classId, '3d'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.handleSync3DFrom2D();
    });

    expect(seatingService.saveAllAssignments3D).toHaveBeenCalledWith(
      mockLayout.id,
      expect.arrayContaining([
        expect.objectContaining({ studentId: 's1', rowIndex: 0, colIndex: 0 }),
      ])
    );
  });
});

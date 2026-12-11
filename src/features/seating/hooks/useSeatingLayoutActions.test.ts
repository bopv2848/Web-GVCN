import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSeatingLayoutActions } from './useSeatingLayoutActions';
import { seatingService } from '../services/seatingService';
import { studentService } from '../../students/services/studentService';
import { confirmDialog } from '../../../services/feedbackService';
import type { SeatLayout, SeatAssignmentWithStudent } from '../../../types/seating';
import type { Student } from '../../../types/student';

vi.mock('../services/seatingService', () => ({
  seatingService: {
    clearClassAssignments: vi.fn().mockResolvedValue(undefined),
    seedDefaultAssignments: vi.fn().mockResolvedValue([]),
    updateClassLayout: vi.fn(),
    saveAllAssignments: vi.fn().mockResolvedValue(true),
    saveAllAssignments3D: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock('../../students/services/studentService', () => ({
  studentService: {
    getStudents: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../../../services/feedbackService', () => ({
  confirmDialog: vi.fn().mockResolvedValue(true),
}));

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

const makeAssignment = (
  id: string,
  student: Student,
  rowIndex = 0,
  colIndex = 0
): SeatAssignmentWithStudent => ({
  id,
  layoutId: 'layout-1',
  studentId: student.id,
  rowIndex,
  colIndex,
  isHidden: false,
  student,
});

const baseLayout: SeatLayout = {
  id: 'layout-1',
  classId: 'class-6a6',
  layoutName: 'Sơ đồ 6A6',
  rows: 6,
  cols: 8,
  isCurrent: true,
};

describe('useSeatingLayoutActions', () => {
  const s1 = makeStudent('st-1', 'Nguyễn Văn An');
  const s2 = makeStudent('st-2', 'Lê Ngọc Anh');
  const a2d = [makeAssignment('seat-1', s1, 0, 0), makeAssignment('seat-2', s2, 5, 7)];
  const a3d = [makeAssignment('seat-1_3d', s1, 1, 1), makeAssignment('seat-2_3d', s2, 5, 7)];

  const createParams = (overrides: Partial<Parameters<typeof useSeatingLayoutActions>[0]> = {}) => ({
    classId: 'class-6a6',
    viewMode: '2d' as const,
    layout: baseLayout,
    setLayout: vi.fn(),
    assignments2D: a2d,
    assignments3D: a3d,
    displayedAssignments: a2d,
    setAssignments2D: vi.fn(),
    setAssignments3D: vi.fn(),
    setActiveWeekMode: vi.fn(),
    setIsLoading: vi.fn(),
    setIsSavingWeek: vi.fn(),
    pushUndoSnapshot: vi.fn(),
    notifyToast: vi.fn(),
    ...overrides,
  });

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(confirmDialog).mockResolvedValue(true);
  });

  describe('handleSync3DFrom2D & handleSync2DFrom3D', () => {
    it('sao chép 2D sang 3D có hậu tố _3d (không nhân đôi _3d) và đẩy snapshot Undo cho 3D', async () => {
      const params = createParams({
        assignments2D: [
          makeAssignment('seat-1', s1, 0, 0),
          makeAssignment('seat-already_3d', s2, 0, 1),
        ],
      });
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleSync3DFrom2D();
      });

      expect(params.pushUndoSnapshot).toHaveBeenCalledWith(a3d, 'đồng bộ 3D từ 2D');
      expect(params.setAssignments3D).toHaveBeenCalledWith([
        expect.objectContaining({ id: 'seat-1_3d', studentId: 'st-1' }),
        expect.objectContaining({ id: 'seat-already_3d', studentId: 'st-2' }),
      ]);
      expect(seatingService.saveAllAssignments3D).toHaveBeenCalledTimes(1);
      expect(seatingService.saveAllAssignments).not.toHaveBeenCalled();
      expect(params.notifyToast).toHaveBeenCalledWith(
        expect.stringContaining('Sơ đồ 2D sang Sơ đồ 3D'),
        4000,
        true
      );
    });

    it('sao chép 3D sang 2D và loại bỏ hậu tố _3d, đẩy snapshot Undo cho 2D', async () => {
      const params = createParams();
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleSync2DFrom3D();
      });

      expect(params.pushUndoSnapshot).toHaveBeenCalledWith(a2d, 'đồng bộ 2D từ 3D');
      expect(params.setAssignments2D).toHaveBeenCalledWith([
        expect.objectContaining({ id: 'seat-1', studentId: 'st-1' }),
        expect.objectContaining({ id: 'seat-2', studentId: 'st-2' }),
      ]);
      expect(seatingService.saveAllAssignments).toHaveBeenCalledTimes(1);
      expect(seatingService.saveAllAssignments3D).not.toHaveBeenCalled();
    });
  });

  describe('handleResetLayout', () => {
    it('dừng lại không làm gì khi giáo viên bấm Hủy xác nhận', async () => {
      vi.mocked(confirmDialog).mockResolvedValueOnce(false);
      vi.mocked(studentService.getStudents).mockResolvedValueOnce([s1]);
      const params = createParams();
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleResetLayout();
      });

      expect(seatingService.seedDefaultAssignments).not.toHaveBeenCalled();
      expect(params.setAssignments2D).not.toHaveBeenCalled();
    });

    it('sắp xếp lại 3D độc lập mà không chạm vào state/cache của 2D', async () => {
      vi.mocked(studentService.getStudents).mockResolvedValueOnce([s1]);
      vi.mocked(seatingService.seedDefaultAssignments).mockResolvedValueOnce([
        makeAssignment('new-1', s1, 0, 0),
      ]);
      const params = createParams({ viewMode: '3d' });
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleResetLayout();
      });

      expect(params.pushUndoSnapshot).toHaveBeenCalledWith(a3d, '[3D] sắp xếp lại 4 Tổ');
      expect(params.setAssignments3D).toHaveBeenCalledWith([
        expect.objectContaining({ id: 'new-1_3d' }),
      ]);
      expect(params.setAssignments2D).not.toHaveBeenCalled();
      expect(seatingService.saveAllAssignments3D).toHaveBeenCalledTimes(1);
      expect(params.setActiveWeekMode).toHaveBeenCalledWith('odd');
    });

    it('làm trống lưới khi lớp chưa có học sinh ở chế độ 2D', async () => {
      vi.mocked(studentService.getStudents).mockResolvedValueOnce([]);
      localStorage.setItem('seating_assignments_class-6a6', '[]');
      const params = createParams({ viewMode: '2d' });
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleResetLayout();
      });

      expect(seatingService.clearClassAssignments).toHaveBeenCalledWith('class-6a6', 'layout-1');
      expect(params.setAssignments2D).toHaveBeenCalledWith([]);
      expect(localStorage.getItem('seating_assignments_class-6a6')).toBeNull();
    });
  });

  describe('handleClearLayout', () => {
    it('thông báo ngay nếu sơ đồ hiện tại đã trống mà không mở hộp thoại xác nhận', async () => {
      const params = createParams({ assignments2D: [] });
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleClearLayout();
      });

      expect(confirmDialog).not.toHaveBeenCalled();
      expect(params.notifyToast).toHaveBeenCalledWith(expect.stringContaining('trạng thái trống'));
    });

    it('xóa sạch sơ đồ 2D sau khi xác nhận và lưu snapshot để Undo', async () => {
      const params = createParams({ viewMode: '2d' });
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleClearLayout();
      });

      expect(params.pushUndoSnapshot).toHaveBeenCalledWith(a2d, '[2D] làm trống sơ đồ');
      expect(seatingService.clearClassAssignments).toHaveBeenCalledWith('class-6a6', 'layout-1');
      expect(params.setAssignments2D).toHaveBeenCalledWith([]);
      expect(params.setAssignments3D).not.toHaveBeenCalled();
    });
  });

  describe('handleSaveCurrentWeekAsBase', () => {
    it('lưu sơ đồ tuần chẵn đang hiển thị làm vị trí chính thức cho 2D và quay về chế độ odd', async () => {
      const rotated = [makeAssignment('seat-1', s1, 0, 2)];
      const params = createParams({ viewMode: '2d', displayedAssignments: rotated });
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleSaveCurrentWeekAsBase();
      });

      expect(params.setIsSavingWeek).toHaveBeenNthCalledWith(1, true);
      expect(params.setAssignments2D).toHaveBeenCalledWith(rotated);
      expect(seatingService.saveAllAssignments).toHaveBeenCalledWith('layout-1', rotated);
      expect(params.setActiveWeekMode).toHaveBeenCalledWith('odd');
      expect(params.setIsSavingWeek).toHaveBeenLastCalledWith(false);
    });
  });

  describe('handleUpdateLayoutDimensions', () => {
    it('cập nhật kích thước phòng học và lọc bỏ ghế vượt biên cho cả 2D lẫn 3D', async () => {
      const updatedLayout: SeatLayout = { ...baseLayout, rows: 4, cols: 6 };
      vi.mocked(seatingService.updateClassLayout).mockResolvedValueOnce(updatedLayout);
      const params = createParams();
      const { result } = renderHook(() => useSeatingLayoutActions(params));

      await act(async () => {
        await result.current.handleUpdateLayoutDimensions(4, 6);
      });

      expect(params.setLayout).toHaveBeenCalledWith(updatedLayout);
      // seat-2 ở (5, 7) vượt biên 4x6 phải bị lọc bỏ, giữ lại seat-1 ở (0, 0) và (1, 1)
      expect(params.setAssignments2D).toHaveBeenCalledWith([a2d[0]]);
      expect(params.setAssignments3D).toHaveBeenCalledWith([a3d[0]]);
      expect(seatingService.saveAllAssignments).toHaveBeenCalledWith('layout-1', [a2d[0]]);
      expect(seatingService.saveAllAssignments3D).toHaveBeenCalledWith('layout-1', [a3d[0]]);
    });
  });
});

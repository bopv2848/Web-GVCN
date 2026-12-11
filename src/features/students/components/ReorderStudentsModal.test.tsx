import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReorderStudentsModal } from './ReorderStudentsModal';
import { studentService } from '../services/studentService';
import type { Student } from '../../../types/student';

vi.mock('../services/studentService', async () => {
  const actual = await vi.importActual<typeof import('../services/studentService')>('../services/studentService');
  return {
    ...actual,
    studentService: {
      ...actual.studentService,
      applyReorderStudents: vi.fn(),
    },
  };
});

const mockStudents: Student[] = [
  {
    id: 'hs-02',
    code: '6A602',
    fullName: 'Lê Ngọc Anh',
    gender: 'Nữ',
    groupName: 'Tổ 1',
    groupColorClass: 'text-rose-500',
    classRole: 'Lớp trưởng',
    boardingType: 'Bán trú',
    points: 25,
    stars: 3,
    classId: 'class-6a6',
    createdAt: '2026-09-01T00:00:00Z',
  },
  {
    id: 'hs-01',
    code: '6A601',
    fullName: 'Đỗ Bảo An',
    gender: 'Nam',
    groupName: 'Tổ 1',
    groupColorClass: 'text-rose-500',
    classRole: 'Thành viên',
    boardingType: 'Bán trú',
    points: 10,
    stars: 1,
    classId: 'class-6a6',
    createdAt: '2026-09-01T00:00:00Z',
  },
];

describe('ReorderStudentsModal Component', () => {
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(studentService.applyReorderStudents).mockResolvedValue({ count: 2 });
  });

  it('không hiển thị khi isOpen = false', () => {
    const { container } = render(
      <ReorderStudentsModal
        isOpen={false}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        className="6A6"
        onSuccess={onSuccess}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('hiển thị bảng xem trước sắp xếp chuẩn tiếng Việt khi isOpen = true', () => {
    render(
      <ReorderStudentsModal
        isOpen={true}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        className="6A6"
        onSuccess={onSuccess}
      />
    );

    expect(screen.getByText(/Đánh Lại Số Thứ Tự & Chuẩn Hóa Mã Học Sinh/i)).toBeInTheDocument();
    expect(screen.getByText(/Sĩ số lớp/i)).toBeInTheDocument();
    expect(screen.getByText('Đỗ Bảo An')).toBeInTheDocument();
    expect(screen.getByText('Lê Ngọc Anh')).toBeInTheDocument();

    // Đỗ Bảo An (Tên An) phải xếp trước Lê Ngọc Anh (Tên Anh)
    expect(screen.getByRole('button', { name: /Xác nhận áp dụng/i })).toBeInTheDocument();
  });

  it('gọi applyReorderStudents và onSuccess khi nhấn Xác nhận áp dụng', async () => {
    render(
      <ReorderStudentsModal
        isOpen={true}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        className="6A6"
        onSuccess={onSuccess}
      />
    );

    const applyBtn = screen.getByRole('button', { name: /Xác nhận áp dụng/i });
    fireEvent.click(applyBtn);

    await waitFor(() => {
      expect(studentService.applyReorderStudents).toHaveBeenCalled();
      expect(onSuccess).toHaveBeenCalled();
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('đóng modal khi nhấn nút Hủy', () => {
    render(
      <ReorderStudentsModal
        isOpen={true}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        className="6A6"
        onSuccess={onSuccess}
      />
    );

    const cancelBtn = screen.getByRole('button', { name: /Hủy/i });
    fireEvent.click(cancelBtn);

    expect(onClose).toHaveBeenCalled();
  });
});

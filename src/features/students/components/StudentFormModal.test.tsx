import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { StudentFormModal } from './StudentFormModal';
import { CLASS_ROLES, normalizeRoleToOption } from '../utils/roleUtils';
import type { Student, Group } from '../../../types/student';
import * as feedbackService from '../../../services/feedbackService';

const mockGroups: Group[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    classId: 'test-class-id',
    name: 'Tổ 1',
    colorClass: 'text-blue-500',
    orderIndex: 1,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    classId: 'test-class-id',
    name: 'Tổ 2',
    colorClass: 'text-emerald-500',
    orderIndex: 2,
  },
];

const mockStudent: Student = {
  id: 'stu-1',
  classId: 'test-class-id',
  fullName: 'Đỗ Bảo An',
  gender: 'Nam',
  birthDate: '2015-07-15',
  groupId: '11111111-1111-1111-1111-111111111111',
  groupName: 'Tổ 1',
  groupColorClass: 'text-blue-500',
  points: 10,
  stars: 5,
  classRole: 'Thành viên',
  boardingType: 'Bán trú',
  goals: 'Học sinh xuất sắc',
  talents: 'Cầu lông',
};

describe('StudentFormModal Component Tests', () => {
  it('định nghĩa đầy đủ 8 chức vụ theo yêu cầu', () => {
    expect(CLASS_ROLES).toEqual([
      'Thành viên',
      'Lớp trưởng (LT)',
      'Lớp phó học tập (PHT)',
      'Lớp phó văn thể (PVT)',
      'Lớp phó lao động (PLĐ)',
      'Tổ trưởng (TT)',
      'Tổ phó (TP)',
      'Cờ đỏ (CĐ)',
    ]);
  });

  describe('normalizeRoleToOption', () => {
    it('chuẩn hóa chính xác các chức vụ về định dạng có viết tắt', () => {
      expect(normalizeRoleToOption('Lớp trưởng')).toBe('Lớp trưởng (LT)');
      expect(normalizeRoleToOption('lt')).toBe('Lớp trưởng (LT)');
      expect(normalizeRoleToOption('Lớp phó học tập')).toBe('Lớp phó học tập (PHT)');
      expect(normalizeRoleToOption('Phó học tập')).toBe('Lớp phó học tập (PHT)');
      expect(normalizeRoleToOption('pht')).toBe('Lớp phó học tập (PHT)');
      expect(normalizeRoleToOption('Lớp phó văn thể')).toBe('Lớp phó văn thể (PVT)');
      expect(normalizeRoleToOption('Phó văn thể mỹ')).toBe('Lớp phó văn thể (PVT)');
      expect(normalizeRoleToOption('pvt')).toBe('Lớp phó văn thể (PVT)');
      expect(normalizeRoleToOption('Lớp phó lao động')).toBe('Lớp phó lao động (PLĐ)');
      expect(normalizeRoleToOption('plđ')).toBe('Lớp phó lao động (PLĐ)');
      expect(normalizeRoleToOption('Tổ trưởng')).toBe('Tổ trưởng (TT)');
      expect(normalizeRoleToOption('tt')).toBe('Tổ trưởng (TT)');
      expect(normalizeRoleToOption('Tổ phó')).toBe('Tổ phó (TP)');
      expect(normalizeRoleToOption('tp')).toBe('Tổ phó (TP)');
      expect(normalizeRoleToOption('Cờ đỏ')).toBe('Cờ đỏ (CĐ)');
      expect(normalizeRoleToOption('Sao đỏ')).toBe('Cờ đỏ (CĐ)');
      expect(normalizeRoleToOption('cđ')).toBe('Cờ đỏ (CĐ)');
      expect(normalizeRoleToOption('Thành viên')).toBe('Thành viên');
      expect(normalizeRoleToOption('')).toBe('Thành viên');
      expect(normalizeRoleToOption(undefined)).toBe('Thành viên');
      expect(normalizeRoleToOption('Thủ quỹ')).toBe('Thủ quỹ');
    });
  });

  it('hiển thị đầy đủ tất cả các chức vụ trong danh sách lựa chọn (select dropdown)', () => {
    render(
      <StudentFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        student={mockStudent}
        groups={mockGroups}
        classId="test-class-id"
      />
    );

    const select = screen.getByDisplayValue('Thành viên') as HTMLSelectElement;
    expect(select).toBeInTheDocument();

    const options = Array.from(select.options).map((opt) => opt.value);
    expect(options).toContain('Thành viên');
    expect(options).toContain('Lớp trưởng (LT)');
    expect(options).toContain('Lớp phó học tập (PHT)');
    expect(options).toContain('Lớp phó văn thể (PVT)');
    expect(options).toContain('Lớp phó lao động (PLĐ)');
    expect(options).toContain('Tổ trưởng (TT)');
    expect(options).toContain('Tổ phó (TP)');
    expect(options).toContain('Cờ đỏ (CĐ)');
  });

  it('tự động chuyển đổi chức vụ cũ "Lớp trưởng" thành "Lớp trưởng (LT)" khi mở modal chỉnh sửa', () => {
    const studentWithOldRole = {
      ...mockStudent,
      classRole: 'Lớp trưởng',
    };

    render(
      <StudentFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        student={studentWithOldRole}
        groups={mockGroups}
        classId="test-class-id"
      />
    );

    const select = screen.getByDisplayValue('Lớp trưởng (LT)') as HTMLSelectElement;
    expect(select).toBeInTheDocument();
    expect(select.value).toBe('Lớp trưởng (LT)');
  });

  it('cho phép chọn chức vụ mới và gửi dữ liệu chuẩn xác khi submit form', async () => {
    const handleSubmit = vi.fn();
    const handleClose = vi.fn();

    render(
      <StudentFormModal
        isOpen={true}
        onClose={handleClose}
        onSubmit={handleSubmit}
        student={mockStudent}
        groups={mockGroups}
        classId="test-class-id"
      />
    );

    const select = screen.getByDisplayValue('Thành viên') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'Lớp phó văn thể (PVT)' } });
    expect(select.value).toBe('Lớp phó văn thể (PVT)');

    const submitBtn = screen.getByRole('button', { name: /lưu thay đổi/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          classRole: 'Lớp phó văn thể (PVT)',
        })
      );
      expect(handleClose).toHaveBeenCalled();
    });
  });

  it('hiển thị cảnh báo và hỏi xác nhận khi gán chức vụ Lớp trưởng (LT) đã có người giữ', async () => {
    const existingLeader: Student = {
      ...mockStudent,
      id: 'stu-existing-leader',
      fullName: 'Lê Ngọc Anh',
      classRole: 'Lớp trưởng (LT)',
    };

    const confirmSpy = vi.spyOn(feedbackService, 'confirmDialog').mockResolvedValue(true);
    const handleSubmit = vi.fn();

    render(
      <StudentFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        student={mockStudent}
        groups={mockGroups}
        allStudents={[mockStudent, existingLeader]}
        classId="test-class-id"
      />
    );

    const select = screen.getByDisplayValue('Thành viên') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'Lớp trưởng (LT)' } });

    // Hiển thị thông báo cảnh báo inline
    expect(screen.getByText(/Em/i)).toBeInTheDocument();
    expect(screen.getByText(/Lê Ngọc Anh/i)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /lưu thay đổi/i });
    fireEvent.click(submitBtn);

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          classRole: 'Lớp trưởng (LT)',
        })
      );
    });

    confirmSpy.mockRestore();
  });

  it('hủy bỏ việc lưu khi người dùng bấm Hủy trên hộp thoại xác nhận trùng lặp', async () => {
    const existingLeader: Student = {
      ...mockStudent,
      id: 'stu-existing-leader',
      fullName: 'Lê Ngọc Anh',
      classRole: 'Lớp trưởng (LT)',
    };

    const confirmSpy = vi.spyOn(feedbackService, 'confirmDialog').mockResolvedValue(false);
    const handleSubmit = vi.fn();

    render(
      <StudentFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        student={mockStudent}
        groups={mockGroups}
        allStudents={[mockStudent, existingLeader]}
        classId="test-class-id"
      />
    );

    const select = screen.getByDisplayValue('Thành viên') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'Lớp trưởng (LT)' } });

    const submitBtn = screen.getByRole('button', { name: /lưu thay đổi/i });
    fireEvent.click(submitBtn);

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(handleSubmit).not.toHaveBeenCalled();

    confirmSpy.mockRestore();
  });

  it('cho phép lớp học có 2 Lớp phó học tập (PHT) mà không cảnh báo hay xung đột', async () => {
    const existingPht: Student = {
      ...mockStudent,
      id: 'stu-pht-1',
      fullName: 'Trương Khả Hân',
      classRole: 'Lớp phó học tập (PHT)',
    };

    const confirmSpy = vi.spyOn(feedbackService, 'confirmDialog');
    const handleSubmit = vi.fn();

    render(
      <StudentFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        student={mockStudent}
        groups={mockGroups}
        allStudents={[mockStudent, existingPht]}
        classId="test-class-id"
      />
    );

    const select = screen.getByDisplayValue('Thành viên') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'Lớp phó học tập (PHT)' } });

    // Hiển thị thông báo hướng dẫn màu xanh cho bạn thứ 2, KHÔNG hiển thị cảnh báo lỗi màu vàng (⚠️)
    expect(screen.getByText(/Lớp hiện đã có 1 Lớp phó học tập/i)).toBeInTheDocument();
    expect(screen.queryByText(/Khi lưu, hệ thống sẽ tự động chuyển em ấy về làm/i)).not.toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /lưu thay đổi/i });
    fireEvent.click(submitBtn);

    // Không cần hỏi popup confirm vì vẫn trong quota 2 bạn
    expect(confirmSpy).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          classRole: 'Lớp phó học tập (PHT)',
        })
      );
    });

    confirmSpy.mockRestore();
  });

  it('chỉ cảnh báo xung đột chức vụ PHT khi lớp đã có đủ 2 Lớp phó học tập', async () => {
    const pht1: Student = {
      ...mockStudent,
      id: 'stu-pht-1',
      fullName: 'Trương Khả Hân',
      classRole: 'Lớp phó học tập (PHT)',
    };
    const pht2: Student = {
      ...mockStudent,
      id: 'stu-pht-2',
      fullName: 'Huỳnh Huyền Nhiên',
      classRole: 'Lớp phó học tập (PHT)',
    };

    const confirmSpy = vi.spyOn(feedbackService, 'confirmDialog').mockResolvedValue(true);
    const handleSubmit = vi.fn();

    render(
      <StudentFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        student={mockStudent}
        groups={mockGroups}
        allStudents={[mockStudent, pht1, pht2]}
        classId="test-class-id"
      />
    );

    const select = screen.getByDisplayValue('Thành viên') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'Lớp phó học tập (PHT)' } });

    // Hiển thị cảnh báo đã đủ 2 bạn
    expect(screen.getByText(/Lớp đã đủ tối đa 2 bạn giữ vai trò này/i)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /lưu thay đổi/i });
    fireEvent.click(submitBtn);

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          classRole: 'Lớp phó học tập (PHT)',
        })
      );
    });

    confirmSpy.mockRestore();
  });

  it('mặc định hình thức lưu trú là Ngoại trú khi tạo mới học sinh', async () => {
    const handleSubmit = vi.fn();

    render(
      <StudentFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        student={null}
        groups={mockGroups}
        classId="test-class-id"
      />
    );

    const ngoaiTruRadio = screen.getByLabelText(/Ngoại trú/i) as HTMLInputElement;
    const banTruRadio = screen.getByLabelText(/Bán trú/i) as HTMLInputElement;
    const noiTruRadio = screen.getByLabelText(/Nội trú/i) as HTMLInputElement;

    expect(ngoaiTruRadio.checked).toBe(true);
    expect(banTruRadio.checked).toBe(false);
    expect(noiTruRadio.checked).toBe(false);

    // Điền tên hợp lệ và submit
    const nameInput = screen.getByPlaceholderText(/Nguyễn Văn An/i);
    fireEvent.change(nameInput, { target: { value: 'Nguyễn Văn Mới' } });

    const submitBtn = screen.getByRole('button', { name: /thêm vào lớp/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          boardingType: 'Ngoại trú',
        })
      );
    });
  });
});

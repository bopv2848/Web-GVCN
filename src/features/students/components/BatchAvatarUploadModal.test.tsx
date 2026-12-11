import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BatchAvatarUploadModal } from './BatchAvatarUploadModal';
import { storageService } from '../../../services/storageService';
import { studentService } from '../services/studentService';
import type { Student } from '../../../types/student';

vi.mock('../../../services/storageService', () => ({
  storageService: {
    uploadStudentAvatar: vi.fn(),
  },
}));

vi.mock('../services/studentService', () => ({
  studentService: {
    updateStudentAvatar: vi.fn(),
  },
}));

const mockStudents: Student[] = [
  {
    id: 'hs-01',
    code: 'HS01',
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
  {
    id: 'hs-02',
    code: 'HS02',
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
];

describe('BatchAvatarUploadModal', () => {
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(storageService.uploadStudentAvatar).mockResolvedValue('https://example.com/avatar.webp');
    vi.mocked(studentService.updateStudentAvatar).mockResolvedValue(true);
    global.URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('không hiển thị khi isOpen = false', () => {
    const { container } = render(
      <BatchAvatarUploadModal
        isOpen={false}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        onSuccess={onSuccess}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('hiển thị giao diện kéo thả khi isOpen = true', () => {
    render(
      <BatchAvatarUploadModal
        isOpen={true}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        onSuccess={onSuccess}
      />
    );

    expect(screen.getByText(/Khớp & Tải Ảnh Thẻ Học Sinh Hàng Loạt/i)).toBeInTheDocument();
    expect(screen.getByText(/Kéo và thả thư mục ảnh/i)).toBeInTheDocument();
    expect(screen.getByText(/Chọn nhiều tệp ảnh/i)).toBeInTheDocument();
    expect(screen.getByText(/Chọn cả thư mục/i)).toBeInTheDocument();
  });

  it('cho phép nạp file và tự động nhận diện STT học sinh', async () => {
    render(
      <BatchAvatarUploadModal
        isOpen={true}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        onSuccess={onSuccess}
      />
    );

    const fileInputs = document.querySelectorAll('input[type="file"]');
    const multiFileInput = fileInputs[0] as HTMLInputElement;

    const file1 = new File(['dummy-content-1'], '01.jpg', { type: 'image/jpeg' });
    const file2 = new File(['dummy-content-2'], '02.jpg', { type: 'image/jpeg' });

    fireEvent.change(multiFileInput, {
      target: { files: [file1, file2] },
    });

    await waitFor(() => {
      expect(screen.getByTitle('01.jpg')).toBeInTheDocument();
      expect(screen.getByTitle('02.jpg')).toBeInTheDocument();
    });
  });

  it('xử lý quá trình tải lên và kích hoạt onSuccess khi hoàn tất', async () => {
    render(
      <BatchAvatarUploadModal
        isOpen={true}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        onSuccess={onSuccess}
      />
    );

    const fileInputs = document.querySelectorAll('input[type="file"]');
    const multiFileInput = fileInputs[0] as HTMLInputElement;

    const file1 = new File(['dummy-content-1'], '01.jpg', { type: 'image/jpeg' });

    fireEvent.change(multiFileInput, {
      target: { files: [file1] },
    });

    await waitFor(() => {
      expect(screen.getByTitle('01.jpg')).toBeInTheDocument();
    });

    const submitBtn = screen.getByRole('button', { name: /Nén WebP & Cập nhật/i });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(storageService.uploadStudentAvatar).toHaveBeenCalledWith(
        file1,
        'class-6a6',
        'hs-01',
        undefined
      );
      expect(studentService.updateStudentAvatar).toHaveBeenCalledWith('hs-01', 'https://example.com/avatar.webp');
      expect(onSuccess).toHaveBeenCalled();
    });
  });

  it('cho phép mở modal tinh chỉnh khung cắt và áp dụng khung tay', async () => {
    render(
      <BatchAvatarUploadModal
        isOpen={true}
        onClose={onClose}
        students={mockStudents}
        classId="class-6a6"
        onSuccess={onSuccess}
      />
    );

    const fileInputs = document.querySelectorAll('input[type="file"]');
    const multiFileInput = fileInputs[0] as HTMLInputElement;
    const file1 = new File(['dummy-content-1'], '01.jpg', { type: 'image/jpeg' });

    fireEvent.change(multiFileInput, {
      target: { files: [file1] },
    });

    await waitFor(() => {
      expect(screen.getByTitle('01.jpg')).toBeInTheDocument();
    });

    const cropButton = screen.getByTitle(/Xem và chỉnh lại khung cắt chân dung 1:1/i);
    expect(cropButton).toBeInTheDocument();

    fireEvent.click(cropButton);

    // Modal tinh chỉnh phải hiện ra
    expect(screen.getByText(/Căn Chỉnh Khung Ảnh Thẻ/i)).toBeInTheDocument();

    // Bấm áp dụng
    const applyBtn = screen.getByRole('button', { name: /Áp dụng khung này/i });
    fireEvent.click(applyBtn);

    // Modal con đóng lại và hiển thị nhãn "Đã chỉnh khung tay"
    await waitFor(() => {
      expect(screen.getByText(/✏️ Đã chỉnh khung tay/i)).toBeInTheDocument();
    });
  });
});

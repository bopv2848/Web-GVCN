import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AvatarCropModal } from './AvatarCropModal';

describe('AvatarCropModal Component', () => {
  const onClose = vi.fn();
  const onApplyCrop = vi.fn();
  const dummyFile = new File(['mock-image-data'], '01.jpg', { type: 'image/jpeg' });

  beforeEach(() => {
    vi.clearAllMocks();
    global.URL.createObjectURL = vi.fn(() => 'blob:mock-image-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  it('không hiển thị khi isOpen = false', () => {
    const { container } = render(
      <AvatarCropModal
        isOpen={false}
        onClose={onClose}
        imageFile={dummyFile}
        onApplyCrop={onApplyCrop}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('hiển thị đầy đủ tên học sinh và các nút điều khiển khi isOpen = true', () => {
    render(
      <AvatarCropModal
        isOpen={true}
        onClose={onClose}
        imageFile={dummyFile}
        studentName="Đỗ Bảo An"
        onApplyCrop={onApplyCrop}
      />
    );

    expect(screen.getByText(/Căn Chỉnh Khung Ảnh Thẻ • Đỗ Bảo An/i)).toBeInTheDocument();
    expect(screen.getByText(/🔍 Thu phóng:/i)).toBeInTheDocument();
    expect(screen.getByText(/Tự căn lại mặt/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Áp dụng khung này/i })).toBeInTheDocument();
  });

  it('kích hoạt onApplyCrop khi nhấn nút Áp dụng khung này', () => {
    render(
      <AvatarCropModal
        isOpen={true}
        onClose={onClose}
        imageFile={dummyFile}
        studentName="Đỗ Bảo An"
        initialCropBox={{ x: 50, y: 50, width: 200, height: 200 }}
        onApplyCrop={onApplyCrop}
      />
    );

    const applyBtn = screen.getByRole('button', { name: /Áp dụng khung này/i });
    fireEvent.click(applyBtn);

    expect(onApplyCrop).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('cho phép thay đổi thanh trượt thu phóng khung cắt', () => {
    render(
      <AvatarCropModal
        isOpen={true}
        onClose={onClose}
        imageFile={dummyFile}
        studentName="Đỗ Bảo An"
        initialCropBox={{ x: 0, y: 0, width: 200, height: 200 }}
        onApplyCrop={onApplyCrop}
      />
    );

    const zoomSlider = screen.getByRole('slider');
    fireEvent.change(zoomSlider, { target: { value: '250' } });

    expect(screen.getByText(/250px/i)).toBeInTheDocument();
  });
});

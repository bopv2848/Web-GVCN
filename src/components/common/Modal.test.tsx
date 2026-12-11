import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal Component Tests', () => {
  it('không hiển thị khi isOpen là false', () => {
    const { container } = render(
      <Modal isOpen={false} onClose={() => {}} title="Tiêu đề test">
        <p>Nội dung modal</p>
      </Modal>
    );
    expect(container.firstChild).toBeNull();
  });

  it('hiển thị tiêu đề, nội dung và thanh kéo vuốt di động khi isOpen là true', () => {
    render(
      <Modal isOpen={true} onClose={() => {}} title="Bảng Thông Báo 6A6" size="lg">
        <p>Nội dung kiểm thử</p>
      </Modal>
    );

    expect(screen.getByText('Bảng Thông Báo 6A6')).toBeInTheDocument();
    expect(screen.getByText('Nội dung kiểm thử')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-drag-handle')).toBeInTheDocument();
  });

  it('gọi hàm onClose khi người dùng nhấn nút đóng ✕', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Tiêu đề test">
        <p>Nội dung</p>
      </Modal>
    );

    const closeBtn = screen.getByRole('button', { name: /Đóng/i });
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('gọi hàm onClose khi người dùng nhấp ra ngoài nền mờ (backdrop)', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Tiêu đề test">
        <p>Nội dung</p>
      </Modal>
    );

    const backdrop = screen.getByRole('dialog');
    fireEvent.click(backdrop);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('hỗ trợ thao tác vuốt kéo xuống trên thanh kéo di động để đóng modal', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Bảng Trượt Bottom Sheet">
        <p>Nội dung</p>
      </Modal>
    );

    const dragHandle = screen.getByTestId('mobile-drag-handle');

    // Giả lập cử chỉ vuốt kéo xuống 90px (> 70px ngưỡng đóng)
    fireEvent.touchStart(dragHandle, {
      touches: [{ clientY: 100 }],
    });
    fireEvent.touchEnd(dragHandle, {
      changedTouches: [{ clientY: 190 }],
    });

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('thêm thuộc tính ẩn khi in và lớp print:hidden khi hideOnPrint là true', () => {
    render(
      <Modal isOpen={true} onClose={() => {}} title="Modal ẩn khi in" hideOnPrint={true} className="custom-test-class">
        <p>Nội dung</p>
      </Modal>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('data-print-hidden', 'true');
    expect(dialog.className).toContain('print:hidden');
    expect(dialog.className).toContain('custom-test-class');
  });

  it('hỗ trợ nút thu phóng 1 chạm chuyển đổi giữa toàn không gian làm việc và cửa sổ tiêu chuẩn trên màn hình lớn', () => {
    // Giả lập màn hình Desktop lớn (1920px)
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1920 });

    render(
      <Modal
        isOpen={true}
        onClose={() => {}}
        title="Bảng Chấm Điểm Nề Nếp"
        size="full"
        allowFullscreen={true}
        defaultFullscreen={true}
      >
        <p>Nội dung chấm điểm</p>
      </Modal>
    );

    // Mặc định trên màn hình lớn là toàn không gian làm việc
    expect(screen.getByText('Toàn không gian làm việc')).toBeInTheDocument();
    const toggleBtn = screen.getByTestId('modal-fullscreen-toggle');
    expect(toggleBtn).toHaveTextContent('🗗');

    // Bấm nút thu nhỏ
    fireEvent.click(toggleBtn);
    expect(screen.getByText('Cửa sổ tiêu chuẩn')).toBeInTheDocument();
    expect(toggleBtn).toHaveTextContent('⛶');

    // Bấm nút phóng to lại
    fireEvent.click(toggleBtn);
    expect(screen.getByText('Toàn không gian làm việc')).toBeInTheDocument();
    expect(toggleBtn).toHaveTextContent('🗗');
  });

  it('tự động chuyển về Cửa sổ tiêu chuẩn trên màn hình laptop nhỏ 13-14 inch (< 1440px) để chống tràn viền', () => {
    // Giả lập màn hình laptop 13-14 inch (1366px)
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1366 });

    render(
      <Modal
        isOpen={true}
        onClose={() => {}}
        title="Bảng Chấm Điểm Laptop"
        size="full"
        allowFullscreen={true}
        defaultFullscreen={true}
      >
        <p>Nội dung laptop</p>
      </Modal>
    );

    // Dù defaultFullscreen=true, trên màn hình 1366px hệ thống vẫn tự động chọn Cửa sổ tiêu chuẩn
    expect(screen.getByText('Cửa sổ tiêu chuẩn')).toBeInTheDocument();
    const toggleBtn = screen.getByTestId('modal-fullscreen-toggle');
    expect(toggleBtn).toHaveTextContent('⛶');
  });

  it('cho phép kéo rê chuột (Draggable) trên Header khi ở Cửa sổ tiêu chuẩn và có nút căn giữa đưa về vị trí ban đầu', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1920 });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 1080 });

    render(
      <Modal
        isOpen={true}
        onClose={() => {}}
        title="Bảng Kéo Rê"
        size="full"
        allowFullscreen={true}
        defaultFullscreen={false}
      >
        <p>Nội dung có thể kéo</p>
      </Modal>
    );

    const header = screen.getByTestId('modal-header');
    const container = screen.getByTestId('modal-container');

    // Ban đầu chưa kéo, không có transform translate
    expect(container.style.transform).toBe('');
    expect(screen.queryByTestId('modal-reset-position')).not.toBeInTheDocument();

    // Nhấn giữ chuột trái trên header và kéo chuột sang phải 150px, xuống 60px
    fireEvent.mouseDown(header, { clientX: 200, clientY: 200, button: 0 });
    fireEvent.mouseMove(window, { clientX: 350, clientY: 260 });
    fireEvent.mouseUp(window);

    // Đã được dịch chuyển
    expect(container.style.transform).toContain('translate3d(150px, 60px, 0)');

    // Nút "Căn giữa" ↺ xuất hiện
    const resetBtn = screen.getByTestId('modal-reset-position');
    expect(resetBtn).toBeInTheDocument();

    // Bấm nút Căn giữa để khôi phục vị trí
    fireEvent.click(resetBtn);
    expect(container.style.transform).toBe('');
    expect(screen.queryByTestId('modal-reset-position')).not.toBeInTheDocument();
  });
});


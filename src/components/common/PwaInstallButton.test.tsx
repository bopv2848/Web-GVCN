import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { PwaInstallButton } from './PwaInstallButton';

describe('PwaInstallButton', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hiển thị nút Cài đặt ứng dụng khi chưa cài đặt', () => {
    render(<PwaInstallButton variant="sidebar" />);
    expect(screen.getByText(/Cài đặt ứng dụng/i)).toBeInTheDocument();
    expect(screen.getByText(/PWA/i)).toBeInTheDocument();
  });

  it('mở hộp thoại hướng dẫn đẹp thay vì alert() khi trình duyệt chưa có beforeinstallprompt', () => {
    const alertSpy = vi.fn();
    vi.stubGlobal('alert', alertSpy);

    render(<PwaInstallButton variant="sidebar" />);
    fireEvent.click(screen.getByRole('button', { name: /Cài đặt ứng dụng/i }));

    expect(alertSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('pwa-install-guide-modal')).toBeInTheDocument();
    expect(screen.getByText(/Trên máy tính \(Chrome \/ Microsoft Edge\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Đã hiểu/i }));
    expect(screen.queryByTestId('pwa-install-guide-modal')).not.toBeInTheDocument();
  });

  it('hiển thị trạng thái Đã cài App PWA khi đang chạy ở chế độ standalone', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('standalone'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    render(<PwaInstallButton variant="sidebar" />);
    expect(screen.getByText(/Đã cài App PWA/i)).toBeInTheDocument();
  });
});

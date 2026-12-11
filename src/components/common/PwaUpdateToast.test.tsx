import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PwaUpdateToast } from './PwaUpdateToast';
import * as swReg from '../../services/serviceWorkerRegistration';

describe('PwaUpdateToast', () => {
  it('ẩn mặc định và chỉ hiển thị khi có sự kiện phiên bản mới từ Service Worker', () => {
    render(<PwaUpdateToast />);

    expect(screen.queryByTestId('pwa-update-toast')).not.toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new CustomEvent(swReg.PWA_UPDATE_AVAILABLE_EVENT));
    });

    expect(screen.getByTestId('pwa-update-toast')).toBeInTheDocument();
    expect(screen.getByText(/Đã có phiên bản Web-GVCN mới/i)).toBeInTheDocument();
  });

  it('gọi applyPwaUpdate khi bấm nút Cập nhật và đóng khi bấm nút X', () => {
    const applySpy = vi.spyOn(swReg, 'applyPwaUpdate').mockImplementation(() => {});

    render(<PwaUpdateToast />);

    act(() => {
      window.dispatchEvent(new CustomEvent(swReg.PWA_UPDATE_AVAILABLE_EVENT));
    });

    fireEvent.click(screen.getByRole('button', { name: /^Cập nhật$/i }));
    expect(applySpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Đóng thông báo cập nhật/i }));
    expect(screen.queryByTestId('pwa-update-toast')).not.toBeInTheDocument();

    applySpy.mockRestore();
  });
});

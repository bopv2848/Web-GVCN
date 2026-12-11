import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { FeedbackHost } from './FeedbackHost';
import { showToast, confirmDialog, promptDialog } from '../../services/feedbackService';

describe('FeedbackHost & feedbackService', () => {
  it('hiển thị và cho phép đóng Toast thông báo lỗi', () => {
    render(<FeedbackHost />);

    act(() => {
      showToast('Không thể xuất file PDF.', 'error');
    });

    expect(screen.getByTestId('feedback-toast-error')).toBeInTheDocument();
    expect(screen.getByText('Không thể xuất file PDF.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
    expect(screen.queryByTestId('feedback-toast-error')).not.toBeInTheDocument();
  });

  it('trả về true khi bấm xác nhận và false khi bấm hủy trong confirmDialog', async () => {
    render(<FeedbackHost />);

    let resultPromise!: Promise<boolean>;
    act(() => {
      resultPromise = confirmDialog('Thầy có chắc chắn muốn xóa bản ghi này?');
    });

    expect(screen.getByTestId('feedback-modal-confirm')).toBeInTheDocument();
    expect(screen.getByText('Thầy có chắc chắn muốn xóa bản ghi này?')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('feedback-dialog-confirm'));
    expect(await resultPromise).toBe(true);
    expect(screen.queryByTestId('feedback-modal-confirm')).not.toBeInTheDocument();

    let cancelPromise!: Promise<boolean>;
    act(() => {
      cancelPromise = confirmDialog('Xác nhận thao tác thứ hai?');
    });

    fireEvent.click(screen.getByTestId('feedback-dialog-cancel'));
    expect(await cancelPromise).toBe(false);
  });

  it('trả về giá trị nhập vào hoặc null khi hủy trong promptDialog', async () => {
    render(<FeedbackHost />);

    let promptPromise!: Promise<string | null>;
    act(() => {
      promptPromise = promptDialog({
        message: 'Nhập tên mẫu dặn dò:',
        defaultValue: 'Mẫu mặc định',
      });
    });

    const input = screen.getByTestId('feedback-prompt-input');
    fireEvent.change(input, { target: { value: 'Mẫu Dặn Dò 6A6' } });
    fireEvent.click(screen.getByTestId('feedback-dialog-confirm'));

    expect(await promptPromise).toBe('Mẫu Dặn Dò 6A6');

    let cancelPrompt!: Promise<string | null>;
    act(() => {
      cancelPrompt = promptDialog('Nhập lại tên:');
    });
    fireEvent.click(screen.getByTestId('feedback-dialog-cancel'));
    expect(await cancelPrompt).toBeNull();
  });
});

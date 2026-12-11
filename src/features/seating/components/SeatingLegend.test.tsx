import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SeatingLegend } from './SeatingLegend';

describe('SeatingLegend Component - Thu gọn / Mở rộng khối Dịch bệnh', () => {
  const defaultProps = {
    isMedicalMode: false,
    onToggleMedicalMode: vi.fn(),
    totalSick: 2,
    totalClusters: 1,
    totalAtRisk: 3,
    onOpenClusterModal: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('mặc định hiển thị đầy đủ (expanded) và có nút "Thu gọn"', () => {
    render(<SeatingLegend {...defaultProps} />);

    expect(screen.getByTestId('medical-legend-expanded')).toBeInTheDocument();
    expect(screen.getByText('Chỗ ngồi bình thường')).toBeInTheDocument();

    const toggleBtn = screen.getByTestId('toggle-collapse-medical-legend');
    expect(toggleBtn).toHaveTextContent('Thu gọn');
  });

  it('bấm "Thu gọn" chuyển thành 1 dòng nhỏ gọn và có nút "Mở rộng"', () => {
    render(<SeatingLegend {...defaultProps} />);

    const toggleBtn = screen.getByTestId('toggle-collapse-medical-legend');
    fireEvent.click(toggleBtn);

    // Kiểm tra đã chuyển sang giao diện thu gọn
    expect(screen.getByTestId('medical-legend-collapsed')).toBeInTheDocument();
    expect(screen.queryByText('Chỗ ngồi bình thường')).not.toBeInTheDocument();
    expect(screen.getByTestId('toggle-collapse-medical-legend')).toHaveTextContent('Mở rộng');
    expect(localStorage.getItem('web_gvcn_medical_legend_collapsed')).toBe('true');
  });

  it('bấm "Mở rộng" từ trạng thái thu gọn sẽ hiển thị lại đầy đủ bảng chú thích', () => {
    localStorage.setItem('web_gvcn_medical_legend_collapsed', 'true');
    render(<SeatingLegend {...defaultProps} />);

    expect(screen.getByTestId('medical-legend-collapsed')).toBeInTheDocument();

    const expandBtn = screen.getByTestId('toggle-collapse-medical-legend');
    fireEvent.click(expandBtn);

    expect(screen.getByTestId('medical-legend-expanded')).toBeInTheDocument();
    expect(screen.getByText('Chỗ ngồi bình thường')).toBeInTheDocument();
    expect(localStorage.getItem('web_gvcn_medical_legend_collapsed')).toBe('false');
  });

  it('vẫn cho phép bật/tắt chế độ giám sát y tế khi đang ở trạng thái thu gọn', () => {
    const onToggleMock = vi.fn();
    render(
      <SeatingLegend
        {...defaultProps}
        defaultCollapsed={true}
        onToggleMedicalMode={onToggleMock}
      />
    );

    expect(screen.getByTestId('medical-legend-collapsed')).toBeInTheDocument();

    // Bấm công tắc bật/tắt chế độ y tế
    const switchBtn = screen.getByTitle('Bật chế độ giám sát y tế');
    fireEvent.click(switchBtn);

    expect(onToggleMock).toHaveBeenCalledTimes(1);
  });

  it('hiển thị chỉ số tóm tắt và cảnh báo cụm lây nhiễm trên 1 dòng khi thu gọn', () => {
    const onOpenClusterMock = vi.fn();
    render(
      <SeatingLegend
        {...defaultProps}
        isMedicalMode={true}
        defaultCollapsed={true}
        onOpenClusterModal={onOpenClusterMock}
      />
    );

    // Kiểm tra các chỉ số tóm tắt xuất hiện trên dòng thu gọn
    expect(screen.getByText('Đang Bật')).toBeInTheDocument();
    expect(screen.getByText(/2 ốm/)).toBeInTheDocument();
    expect(screen.getByText(/1 cụm/)).toBeInTheDocument();
    expect(screen.getByText(/3 cạnh ca ốm/)).toBeInTheDocument();

    // Nút cảnh báo cụm lây nhanh
    const clusterBtn = screen.getByTitle(/Phát hiện 1 cụm lây nhiễm/);
    fireEvent.click(clusterBtn);
    expect(onOpenClusterMock).toHaveBeenCalledTimes(1);
  });
});
